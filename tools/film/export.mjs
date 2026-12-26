import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {readFoamFrame} from '../../src/foam-cache.js'
import {reconstruct} from '../../src/foam-surface.js'
import {face} from '../../examples/inlet.js'
import {random} from '../../src/swash/beach.js'

const [input,out,from='0',to]=process.argv.slice(2)
if(!input||!out)throw Error('Usage: node tools/film/export.mjs CACHE OUTPUT [FIRST LAST]')
const meta=JSON.parse(readFileSync(join(input,'index.json')))
const first=Number(from),last=Number(to??meta.frames-1)
if(!Number.isInteger(first)||!Number.isInteger(last)||first<0||last>=meta.frames||first>last)
  throw RangeError('Invalid inclusive frame range')
mkdirSync(out,{recursive:true})
const net=reconstruct(meta.res,true)
const profile=new Float32Array(421*161)
for(let j=0;j<161;j++)for(let i=0;i<421;i++)profile[j*421+i]=face(i/140-1.5,j/100-.6)
writeFileSync(join(out,'profile.f32'),profile)
writeFileSync(join(out,'scene.json'),JSON.stringify({...meta,first,last,format:'WFP1'}))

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

const limit=140000,points=new Float32Array((limit+4096)*9)
const next=new Int32Array(limit),head=new Map()
const pitch=.021
const hash=(a,b,c)=>a+256*(b+128*c)
let count=0
// Project each candidate to the actual volume. Prevent disks or residual
// air on dry stone from becoming detached sphere geometry.
function place(x,y,z,radius,age,kind,source,frame,depth){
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
    const s=(74-rho)/(R*l)-(done?depth/Math.sqrt(l):0)
    x+=gx*s;y+=gy*s;z+=gz*s
    if(done)break
    if(pass===4)return
  }
  if(z<face(x,y)+radius*.5||y<-.11||count>=limit)return
  const a=Math.floor(x/pitch),b=Math.floor(y/pitch),c=Math.floor(z/pitch)
  for(let k=c-1;k<=c+1;k++)for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
    for(let q=head.get(hash(i,j,k))??-1;q>=0;q=next[q]){
      const p=9*q
      if((x-points[p])**2+(y-points[p+2])**2+(z+points[p+1])**2<(radius+points[p+3])**2)return
    }
  }
  const key=hash(a,b,c),p=count*9
  next[count]=head.get(key)??-1
  head.set(key,count++)
  points[p]=x;points[p+1]=-z;points[p+2]=y;points[p+3]=radius
  const motion=frame.airMotion
  if(motion){
    points[p+4]=motion[source]/32;points[p+5]=-motion[source+2]/32;points[p+6]=motion[source+1]/32
  }else velocity(x,y,z,points,p+4)
  points[p+7]=age;points[p+8]=kind
}
function pack(frame){
  head.clear()
  count=0
  const cells=frame.bubbles
  // Pass one preserves the resolved air population. Pass two fills
  // interstices by rejection sampling, with more layers in young foam.
  for(let pass=0;pass<2;pass++)for(let i=0;i<cells.length;i+=4){
    const x=cells[i]/32767.5-1,y=cells[i+1]/65535-.4,z=cells[i+2]/32767.5-.5
    const radius=(cells[i+3]&1023)*.00001
    const age=(cells[i+3]>>10)/63
    if(!pass){
      place(x,y,z,radius,age,radius<.00115?1:0,i,frame,radius*.34)
      continue
    }
    const rand=random(meta.seed^Math.imul(frame.frame-(frame.airMotion?.[i+3]??0),0x535f)^Math.imul(cells[i+3]&1023,0x7331))
    const trials=Math.max(8,Math.round(250*(20/r)**2))*(1-age)**1.3
    for(let j=0;j<trials;j++){
      const rad=.00053+.00176*rand()**1.65
      const spread=.025+.046*(1-age)
      place(x+(rand()-.5)*spread*1.35,y+(rand()-.5)*spread*.52,z+(rand()-.5)*spread,
        rad,age,rad<.0018?1:0,i,frame,rad*.79+rand()**2*.0041*(1-age))
    }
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

for(let i=first;i<=last;i++){
  const name=String(i).padStart(5,'0')
  const raw=gunzipSync(readFileSync(join(input,name+'.wfc')))
  const frame=readFoamFrame(Uint8Array.from(raw).buffer)
  if(frame.frame!==i||frame.res!==r)throw Error('Cache mismatch')
  const indices=net.build(frame),vertices=net.vertices
  flow(frame)
  const air=pack(frame)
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
