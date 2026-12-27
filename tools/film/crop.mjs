// Fixed-record streaming crop for a tracked headland shot. No simulation imports.
import {openSync, closeSync, readSync, writeSync, fstatSync, readFileSync, writeFileSync,
  mkdirSync, renameSync, createReadStream, createWriteStream, statSync, rmSync, mkdtempSync} from 'node:fs'
import {join, dirname, resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {createGzip} from 'node:zlib'

const [film,impact,out]=process.argv.slice(2)
if(!out)throw Error('Usage: node tools/film/crop.mjs <film.wwf> <impact.wwa> <out dir>')
const meta=JSON.parse(readFileSync(join(dirname(film),'scene.json')))
const shot=JSON.parse(readFileSync(new URL('../../examples/dawn.json',import.meta.url))).outside
const f=openSync(film,'r'), a=openSync(impact,'r')
function read(fd,b,pos){
  for(let i=0;i<b.length;){
    const n=readSync(fd,b,i,b.length-i,pos+i)
    if(!n)throw Error('Truncated input')
    i+=n
  }
  return b
}
function write(fd,b,pos=null){
  for(let i=0;i<b.length;)i+=writeSync(fd,b,i,b.length-i,pos===null?null:pos+i)
}
function scan(fd,start,count,size,visit,dest){
  const block=Buffer.allocUnsafe(16384*size)
  let kept=0
  for(let n=0;n<count;n+=16384){
    const b=read(fd,block.subarray(0,Math.min(16384,count-n)*size),start+n*size)
    let end=0
    for(let i=0;i<b.length;i+=size){
      if(!visit(b,i,n+i/size))continue
      if(end!==i)b.copyWithin(end,i,i+size)
      end+=size
    }
    if(dest!==undefined)write(dest,b.subarray(0,end))
    kept+=end/size
  }
  return kept
}
const h=read(f,Buffer.alloc(64),0),g=read(a,Buffer.alloc(64),0)
const [frame,nv,nt,np,r,ox,oy]=Array.from({length:7},(_,i)=>h.readInt32LE(4+4*i))
const bins=g.readUInt32LE(8), drops=g.readUInt32LE(12), labelled=g.toString('ascii',48,52)==='ID32'
const faces=64+32*nv, points=faces+12*nt, particles=64+16*bins
if(h.toString('ascii',0,4)!=='WWF1'||g.toString('ascii',0,4)!=='WWA4'||
   !meta.track?.slope||meta.r!==r||g.readUInt32LE(4)!==frame||g.readUInt32LE(28)!==r||
   g.readUInt32LE(36)!==(meta.seed>>>0)||g.readInt32LE(40)!==ox||g.readInt32LE(44)!==oy||
   fstatSync(f).size!==points+32*np||fstatSync(a).size!==particles+drops*(labelled?20:16))
  throw Error('Expected matching tracked WWF1 and WWA4 frames and scene.json')

// track_pose, vertical sensor, 16:9. Guard the shoulder, shutter and
// reconstruction neighbourhood around the left half of the image.
const line=(frame-meta.track.intercept)/meta.track.slope
const shift=.355*frame-3-ox/r
const [ex,ez,side]=shot.eye, [ax,az,aimSide]=shot.aim
const ey=-Math.min(15,Math.max(2,line))+oy/r-1.2-side
const dx=ax-ex,dy=side-aimSide,dz=az-ez,H=Math.hypot(dx,dy),L=Math.hypot(H,dz)
const slope=Math.tan(shot.fov*Math.PI/360)
function inside(x,y,z){
  if(x< -1.6+shift||x>3.85+shift+6.25||z<1.58)return false
  const u=x-ex-shift,v=y-ey,w=z-ez
  const along=(u*dx+v*dy)/H, right=(u*dy-v*dx)/H
  const half=(along*H+w*dz)/L*slope
  return right>=-half*16/9-.32 && right<=half*.15+.32 && Math.abs((w*H-along*dz)/L)<=half+.32
}
function xyz(b,i){return inside(b.readFloatLE(i),b.readFloatLE(i+4),b.readFloatLE(i+8))}
const name=String(frame).padStart(5,'0')
if([film,impact].some(p=>resolve(dirname(p))===resolve(out)))throw Error('Use a separate output directory')
mkdirSync(out,{recursive:true})
const tmp=mkdtempSync(join(out,'.crop-'))
function mesh(){
  const fd=openSync(join(tmp,name+'.wwf'),'wx')
  write(fd,h)
  const map=new Uint32Array(nv)
  scan(f,64,nv,32,(b,i,k)=>{map[k]=+xyz(b,i)})
  // Include all corners of straddling triangles without flooding the mesh.
  function triangle(b,i){
    const x=b.readUInt32LE(i),y=b.readUInt32LE(i+4),z=b.readUInt32LE(i+8)
    if(Math.max(x,y,z)>=nv)throw Error('Invalid triangle')
    for(const k of [x,y,z])map[k]|=4
    if((map[x]|map[y]|map[z])&1){
      map[x]|=2
      map[y]|=2
      map[z]|=2
    }
  }
  scan(f,faces,nt,12,triangle)
  let count=0
  // Retain a coarse closed continuation for refraction rays. Discarding
  // the back and bottom faces exposes the sky through the water.
  const cells=new Map()
  scan(f,64,nv,32,(b,i,k)=>{
    if(!map[k])return false
    if(!(map[k]&3)){
      const key=[0,4,8].map(j=>Math.floor(b.readFloatLE(i+j)*4)).join(',')
      if(cells.has(key)){
        map[k]=cells.get(key)
        return false
      }
      cells.set(key,count+1)
    }
    map[k]=++count
    return true
  },fd)
  const triangles=scan(f,faces,nt,12,(b,i)=>{
    const x=map[b.readUInt32LE(i)],y=map[b.readUInt32LE(i+4)],z=map[b.readUInt32LE(i+8)]
    if(x===y||x===z||y===z)return false
    b.writeUInt32LE(x-1,i);b.writeUInt32LE(y-1,i+4);b.writeUInt32LE(z-1,i+8)
    return true
  },fd)
  if(!triangles)throw Error('Empty headland crop')
  h.writeUInt32LE(count,8)
  h.writeUInt32LE(triangles,12)
  h.writeUInt32LE(scan(f,points,np,32,xyz,fd),16)
  write(fd,h,0)
  closeSync(fd)
}
function water(){
  const fd=openSync(join(tmp,name+'.wwa'),'wx')
  write(fd,g)
  const keep=new Uint8Array(drops)
  const cells=scan(a,64,bins,16,(b,i)=>{
    const k=b.readUInt32LE(i)
    return inside((k%400+.5)/20-10,-(Math.floor(k/80000)+.5)/20,(Math.floor(k/400)%200+.5)/20)
  },fd)
  const n=scan(a,particles,drops,16,(b,i,k)=>keep[k]=+inside(
    b.readUInt16LE(i)/3000-10,-b.readUInt16LE(i+4)/3000,b.readUInt16LE(i+2)/3000),fd)
  if(labelled)scan(a,particles+16*drops,drops,4,(_,i,k)=>keep[k],fd)
  g.writeUInt32LE(cells,8);g.writeUInt32LE(n,12)
  write(fd,g,0)
  closeSync(fd)
}
try{
  mesh()
  water()
  const files=[name+'.wwf',name+'.wwa']
  for(const file of files){
    const p=join(tmp,file)
    await pipeline(createReadStream(p),createGzip({level:9}),createWriteStream(p+'.gz'))
    const bytes=statSync(p+'.gz').size
    console.log(file,statSync(p).size,'bytes, gzip',bytes)
    if(bytes>=45000000)throw Error('Crop exceeds 45 MB. Refusing to thin the visible region.')
  }
  writeFileSync(join(tmp,'scene.json'),JSON.stringify({...meta,first:frame,last:frame}))
  for(const file of [...files,...files.map(p=>p+'.gz'),'scene.json'])renameSync(join(tmp,file),join(out,file))
}finally{
  closeSync(f);closeSync(a)
  rmSync(tmp,{recursive:true,force:true})
}
