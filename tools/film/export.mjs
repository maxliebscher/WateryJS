import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {readFoamFrame} from '../../src/foam-cache.js'
import {reconstruct} from '../../src/foam-surface.js'
import {distanceGrid,readMesh} from '../foam/mesh.mjs'
import {face} from '../../examples/inlet.js'
import {areaHistory} from './area.mjs'
import {charts} from './raft.mjs'
const transport=charts()

const [input,out,from='0',to]=process.argv.slice(2)
if(!input||!out)throw Error('Usage: node tools/film/export.mjs CACHE OUTPUT [FIRST LAST]')
const meta=JSON.parse(readFileSync(join(input,'index.json')))
const first=Number(from),last=Number(to??meta.frames-1)
if(!Number.isInteger(first)||!Number.isInteger(last)||first<0||last>=meta.frames||first>last)
  throw RangeError('Invalid inclusive frame range')
mkdirSync(out,{recursive:true})
const net=reconstruct(meta.res,true,!!meta.mesh)
const scene=meta.mesh?readMesh(join(input,'scene.wgm')):null
const mesh=scene?distanceGrid(scene.bodies,meta.mesh):null
if(mesh){
  writeFileSync(join(out,'scene.wgm'),scene.bytes)
  writeFileSync(join(out,'distance.f32'),mesh.distance)
}else{
  const profile=new Float32Array(421*161)
  for(let j=0;j<161;j++)for(let i=0;i<421;i++)profile[j*421+i]=face(i/140-1.5,j/100-.6)
  writeFileSync(join(out,'profile.f32'),profile)
}
writeFileSync(join(out,'scene.json'),JSON.stringify({...meta,first,last,format:'WFP1',fields:'WFS2'}))

// Transfer marker velocities to a cell-centred grid, then interpolate
// at the reconstructed vertices. The old density-only format has no motion.
const r=meta.res,n=2*r+2,slab=n*(r+2),grid=new Float32Array(4*n*slab)
function flow(frame){
  grid.fill(0)
  const m=frame.markers
  for(let i=0;i<m.length;i+=4){
    const a=1+Math.floor(m[i]*2*r/65535),b=1+Math.floor(m[i+1]*r/65535),c=1+Math.floor(m[i+2]*2*r/65535)
    const p=(a+b*n+c*slab)*4
    grid[p]+=(m[i+3]<<24>>24)/32
    grid[p+1]+=(frame.vertical?.[i/4]??0)/32
    grid[p+2]+=(m[i+3]<<16>>24)/32
    grid[p+3]++
  }
}
function velocity(x,y,z,data,k){
  const a=(x+1)*r+.5,b=(y+.4)*r+.5,c=(z+.5)*r+.5
  const p=(a|0)+(b|0)*n+(c|0)*slab
  let vx=0,vy=0,vz=0,w=0
  for(let i=0;i<8;i++){
    const q=(p+(i&1)+(i&2?n:0)+(i&4?slab:0))*4
    const weight=(i&1?a%1:1-a%1)*(i&2?b%1:1-b%1)*(i&4?c%1:1-c%1)
    vx+=grid[q]*weight;vy+=grid[q+1]*weight;vz+=grid[q+2]*weight
    w+=grid[q+3]*weight
  }
  data[k]=vx/(w||1);data[k+1]=-vz/(w||1);data[k+2]=vy/(w||1)
}

let points=new Float32Array(0)
let count=0
// Resolve air mass on the same isosurface. Contributions add even when
// the centres coincide after projection from different depths.
function place(x,y,z,radius,age){
  const R=net.r,N=2*R+2,S=N*(R+2),f=net.field
  for(let pass=0;pass<5;pass++){
    const a=(x+1)*R+.5,b=(y+.4)*R+.5,c=(z+.5)*R+.5
    if(a<1||b<1||c<1||a>=N-1||b>=R+1||c>=N-1)return
    const p=(a|0)+(b|0)*N+(c|0)*S
    let rho=0,gx=0,gy=0,gz=0
    for(let i=0;i<8;i++){
      const d=f[p+(i&1)+(i&2?N:0)+(i&4?S:0)]
      const u=i&1?a%1:1-a%1,v=i&2?b%1:1-b%1,w=i&4?c%1:1-c%1
      rho+=u*v*w*d
      gx+=(i&1?1:-1)*v*w*d;gy+=(i&2?1:-1)*u*w*d;gz+=(i&4?1:-1)*u*v*d
    }
    const l=gx*gx+gy*gy+gz*gz
    if(l<100||rho<7||rho>181)return
    const done=Math.abs(74-rho)<2
    const s=(74-rho)/(R*l)
    x+=gx*s;y+=gy*s;z+=gz*s
    if(done)break
    if(pass===4)return
  }
  if((mesh?mesh.at(x,y,z)<radius*.5:z<face(x,y)+radius*.5)||y<-.11)return
  const p=count++*9
  points[p]=x;points[p+1]=-z;points[p+2]=y;points[p+3]=radius
  velocity(x,y,z,points,p+4)
  points[p+7]=age;points[p+8]=0
}
function pack(frame){
  count=0
  const cells=frame.bubbles
  const size=9*(cells.length/4+net.dropCount)
  if(points.length<size)points=new Float32Array(size)
  // The field interpolates the simulated air directly. Never scatter
  // extra point clusters or draw the source particles as geometry.
  for(let i=0;i<cells.length;i+=4){
    const x=cells[i]/32767.5-1,y=cells[i+1]/65535-.4,z=cells[i+2]/32767.5-.5
    const radius=(cells[i+3]&1023)*.00001
    const age=frame.airMotion?Math.min(1,frame.airMotion[i+3]/24):(cells[i+3]>>10)/63
    place(x,y,z,radius,age)
  }
  const air=count
  for(let i=0;i<net.dropCount;i++){
    const d=i*4,p=9*count++,v=net.drops
    points[p]=v[d];points[p+1]=-v[d+2];points[p+2]=v[d+1];points[p+3]=v[d+3]
    velocity(v[d],v[d+1],v[d+2],points,p+4)
    points[p+7]=0;points[p+8]=2
  }
  return air
}

// Rebuild the footprint history on seeks so split exports match a full run.
const constrain=areaHistory(r)
for(let i=0;i<=last;i++){
  const name=String(i).padStart(5,'0')
  const raw=gunzipSync(readFileSync(join(input,name+'.wfc')))
  const frame=readFoamFrame(Uint8Array.from(raw).buffer)
  if(frame.frame!==i||frame.res!==r)throw Error('Cache mismatch')
  transport.record(frame)
  const indices=net.build(frame,meta.volume),vertices=net.vertices
  flow(frame)
  const air=pack(frame)
  const field=transport.fields(frame,net,points,air)
  // More exposed perimeter in a boulder field feeds many overlapping
  // impact packets into the same lee. Drain the older layers first.
  if(mesh)for(let p=0;p<field.length;p+=9)field[p]*=1-.66*field[p+1]
  constrain(net.position,net.indices.subarray(0,indices),field,velocity)
  if(i<first)continue
  if(mesh)writeFileSync(join(out,name+'.wet'),readFileSync(join(input,name+'.wet')))
  // Resolve sparse air separately from the connected sheet. Keep physical
  // radii and projected centres, rejecting the submerged side of folds.
  const bins=new Map()
  const key=(x,y,z)=>Math.floor(x*25)+128*(Math.floor(y*25)+128*Math.floor(z*25))
  for(let j=0;j<vertices;j++){
    const p=j*3,k=key(net.position[p],net.position[p+1],net.position[p+2])
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(j)
  }
  for(let j=0;j<air*9;j+=9){
    const x=points[j],y=points[j+2],z=-points[j+1],radius=points[j+3]
    if(radius<.0015||radius>.006)continue
    let best=.04**2,id=-1
    const base=key(x,y,z)
    for(let c=-1;c<=1;c++)for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
      const list=bins.get(base+a+128*(b+128*c))
      if(list)for(const l of list){
        const d=(x-net.position[3*l])**2+(y-net.position[3*l+1])**2+(z-net.position[3*l+2])**2
        if(d<best){best=d;id=l}
      }
    }
    if(id>=0&&net.normal[id*3+1]>.6&&field[id*9+2]<.18&&field[id*9+2]>-1.6){
      const p=3*id,n=net.normal
      const lift=(net.position[p]-x)*n[p]+(net.position[p+1]-y)*n[p+1]+(net.position[p+2]-z)*n[p+2]-.26*radius
      points[j]+=lift*n[p];points[j+1]-=lift*n[p+2];points[j+2]+=lift*n[p+1]
      points[j+8]=1
    }
  }
  writeFileSync(join(out,name+".wfs"),field)
  const bytes=Buffer.alloc(32+24*vertices+4*indices+36*count+20480)
  bytes.write('WFP1')
  for(const [j,value] of [i,vertices,indices/3,count,24,r,meta.seed].entries())bytes.writeUInt32LE(value>>>0,4+j*4)
  const data=new Float32Array(bytes.buffer,bytes.byteOffset+32,vertices*6)
  for(let j=0;j<vertices;j++){
    const x=net.position[j*3],y=net.position[j*3+1],z=net.position[j*3+2],k=j*6
    data[k]=x;data[k+1]=-z;data[k+2]=y
    velocity(x,y,z,data,k+3)
  }
  const start=32+24*vertices
  bytes.set(new Uint8Array(net.indices.buffer,0,indices*4),start)
  bytes.set(new Uint8Array(points.buffer,0,count*36),start+indices*4)
  if(frame.film)bytes.set(frame.film,bytes.length-20480)
  const file=join(out,name+'.wfp')
  writeFileSync(file+'.part',bytes)
  renameSync(file+'.part',file)
  console.log({frame:i,vertices,triangles:indices/3,air,drops:count-air})
}
