import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,openSync,closeSync,writeSync} from 'node:fs'
import {join} from 'node:path'
import {rawFrame} from '../barrel/raw.mjs'
import {reconstruction} from '../barrel/reconstruct.mjs'
import {whitewater} from './whitewater.mjs'

const [input,out,start='47',end='76',limit='8000000']=process.argv.slice(2)
const first=+start,last=+end,capacity=+limit
if(!out||![first,last,capacity].every(Number.isInteger)||first<24||last<first||last>80||capacity<1||capacity>20000000)
  throw Error('Usage: node tools/film/impact.mjs rawDir exportDir first last particleLimit')
const meta=JSON.parse(readFileSync(join(input,'config.json')))
const {r,width=16,seed}=meta
if(meta.version!==2||!Number.isInteger(r)||r<2||r>24)throw Error('Invalid raw config')
mkdirSync(out,{recursive:true})
const manifest=join(out,'impact.json')
const identity=JSON.stringify({...meta,capacity,pass:2})
if(existsSync(manifest)&&readFileSync(manifest,'utf8')!==identity)throw Error('Different impact run in directory')
writeFileSync(manifest,identity)
const pilot=reconstruction(r,seed,width,false,true)
const spray=whitewater(meta,capacity)
const checkpoint=join(out,'impact.state')
function atomic(path,arrays){
  const fd=openSync(path+'.part','w')
  try{
    for(const a of arrays){
      const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
      for(let i=0;i<b.length;)i+=writeSync(fd,b,i,b.length-i)
    }
  }finally{closeSync(fd)}
  renameSync(path+'.part',path)
}
let begin=24
if(existsSync(checkpoint)){
  const b=readFileSync(checkpoint)
  const pending=b.readUInt32LE(4)+1
  if(b.toString('ascii',0,4)!=='WWS1'||pending<25||pending>81)throw Error('Invalid state')
  let resume=pending<=last+1
  for(let f=first;f<pending&&resume;f++)resume=existsSync(join(out,String(f).padStart(5,'0')+'.wwa'))
  if(resume){
    begin=pending
    let pos=16
    for(const h of pilot.history){
      h.set(new Float32Array(b.buffer,b.byteOffset+pos,h.length))
      pos+=h.byteLength
    }
    const count=b.readUInt32LE(12)
    if(pos+count*40!==b.length)throw Error('Incomplete checkpoint')
    spray.restore(new Float32Array(b.buffer,b.byteOffset+pos,count*10),b.readUInt32LE(8))
  }
}

// Reduce the full population into sparse 6.25 cm optical mass samples.
// Retain a stable subset of large drops for explicit motion-blurred geometry.
const bins=new Float32Array(320*160*192)
const dense=new Float32Array(bins.length)
const drops=new Float32Array(8*240000)
const histogram=new Uint32Array(4096)
const voxels=new Float32Array(3*bins.length)
function exportFrame(f,field){
  const p=spray.particles,counts=new Uint32Array(3)
  bins.fill(0);dense.fill(0)
  // Radius is invariant through compaction and exact after checkpoint I/O.
  // Stable thinning avoids resampling distant drops on every frame.
  const bits=new Uint32Array(p.buffer,p.byteOffset,p.length)
  // Choose an order-independent threshold before packing. Filling the
  // buffer in birth order alone would exclude the newest impact jets.
  histogram.fill(0)
  function priority(i){
    const hash=Math.imul(bits[i+6]^seed,0x9e3779b1)>>>0
    return (hash>>>20)/(1+Math.min(1,p[i+9]/3))|0
  }
  for(let i=0;i<p.length;i+=10){
    if(p[i+8]===0&&p[i+6]>=.0014)histogram[priority(i)]++
  }
  let threshold=0,available=drops.length/8
  while(threshold<histogram.length&&histogram[threshold]<=available)
    available-=histogram[threshold++]
  let n=0
  for(let i=0;i<p.length;i+=10){
    const x=p[i]-field.origin/r,y=p[i+1]-3,z=p[i+2]-field.lateral/r
    if(x<0||x>=20||y<0||y>=10||z<0||z>=12)continue
    const type=p[i+8]
    counts[type]++
    const fade=Math.min(1,6*p[i+7],z*.72,(12-z)*.72,p[i+2]*2,(width-p[i+2])*2)
    const radius=p[i+6]
    const id=(x*16|0)+320*((y*16|0)+160*(z*16|0))
    const optical=Math.min(4,radius*1000)
    // Keep entrained liquid and short-lived ejected ropes separate from
    // dilute airborne spray. Only the former displaces the glass surface.
    const weight=fade*optical
    const jet=Math.min(1,p[i+9]/3)
    const core=type===2?.56:type===1?1:jet
    dense[id]+=weight*core
    if(type===0)bins[id]+=weight*(1-core)
    if(type!==0||radius<.0014)continue
    if(priority(i)>=threshold)continue
    const j=n
    drops[j]=x-10;drops[j+1]=-z;drops[j+2]=y;drops[j+3]=radius*Math.sqrt(fade)
    drops[j+4]=p[i+3];drops[j+5]=-p[i+5];drops[j+6]=p[i+4];drops[j+7]=0
    n+=8
  }
  let m=0
  for(let i=0;i<bins.length;i++)if(bins[i]+dense[i]>0){
    voxels[m++]=i
    voxels[m++]=bins[i]*8000000/capacity
    voxels[m++]=dense[i]*8000000/capacity
  }
  const header=Buffer.alloc(64)
  header.write('WWA2')
  for(const [i,x] of [f,m/3,n/8,...counts,r,capacity,seed>>>0].entries())header.writeUInt32LE(x,4+i*4)
  header.writeInt32LE(field.origin,40);header.writeInt32LE(field.lateral,44)
  atomic(join(out,String(f).padStart(5,'0')+'.wwa'),[header,voxels.subarray(0,m),drops.subarray(0,n)])
  return Array.from(counts)
}
for(let f=begin;f<=last;f++){
  const field=pilot(rawFrame(join(input,f+'.raw')),f)
  const stats=spray.advance(field,f)
  const counts=f>=first?exportFrame(f,field):[]
  if(f%8===0||f===last){
    const header=Buffer.alloc(16)
    header.write('WWS1');header.writeUInt32LE(f,4)
    header.writeUInt32LE(spray.state,8);header.writeUInt32LE(stats.count,12)
    atomic(checkpoint,[header,...pilot.history,spray.particles])
  }
  console.log(f,stats.count,stats.born,stats.expired,...counts,process.uptime().toFixed(2),process.resourceUsage().maxRSS)
}
