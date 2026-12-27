import {readMesh,distanceGrid,surfaceFilm} from './mesh.mjs'
import {rockFilm} from '../../examples/rock-film.js'
import {markerWriter} from './markers.mjs'
import {Worker,isMainThread,workerData} from 'node:worker_threads'
import {writeSync,mkdirSync,existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {serialize,deserialize} from 'node:v8'
import {gzipSync} from 'node:zlib'
import {parseArgs} from 'node:util'
import {face} from '../../examples/inlet.js'
import {entrain} from './air.mjs'
import {liquid} from './liquid.mjs'

if(isMainThread){
  const {values}=parseArgs({options:{
    res:{type:'string',default:'20'},seed:{type:'string',default:'6138'},
    frames:{type:'string',default:'48'},out:{type:'string',default:'test-results/bakes/inlet'},
    mesh:{type:'string'},resume:{type:'boolean'}
  }})
  const res=Number(values.res),seed=Number(values.seed),frames=Number(values.frames)
  if(![res,seed,frames].every(Number.isSafeInteger)||res<12||res>128||frames<1||frames>99999)
    throw new RangeError('Expected integer resolution 12–128, seed and 1–99999 frames')
  new Worker(new URL(import.meta.url),{workerData:{res,seed,frames,mesh:values.mesh,out:values.out,resume:values.resume}})
}else{
  const {res:resolution,seed,frames,out,resume}=workerData
  const checkpoint=join(out,'checkpoint.bin')
  mkdirSync(out,{recursive:true})
  const atomic=(file,data)=>{
    writeFileSync(file+'.part',data)
    renameSync(file+'.part',file)
  }
  const scene=workerData.mesh?readMesh(workerData.mesh):null
  const scale=scene?.metresPerUnit??1,res=resolution*scale
  if(![1,2].includes(scale)||res>128)throw Error('Use 1 or 2 metres per unit and at most 128 cells per unit')
  const mesh=scene?distanceGrid(scene.bodies,Math.max(48,res)):null
  if(mesh){
    mesh.scale=scale
    mesh.swell=scene.swell
  }
  const wet=scene?surfaceFilm(scene.bodies,res):null
  const sim=liquid(res,seed,mesh),steps=Math.ceil(res/5),dt=1/(24*steps)
  const air=entrain(sim,res,seed)
  const packed=new Uint16Array(air.capacity*4)
  const motion=Buffer.alloc(air.capacity*4),airMotion=new Int8Array(motion.buffer,motion.byteOffset,motion.length)
  const high=new Float32Array(211)
  const film=rockFilm()
  const arrays=[film.height,high,...air.arrays,...sim.positions,...sim.speeds,sim.crest]
  if(wet)arrays.push(wet.height)
  const version=mesh?10:9,markers=markerWriter(sim,res)
  const warmup=mesh?.swell?2*mesh.swell.period:scale===2?180:128
  let start=-warmup
  if(resume){
    const state=deserialize(readFileSync(checkpoint))
    if(state.res!==res||state.seed!==seed||state.version!==version)throw Error('Checkpoint mismatch')
    if(scene&&!scene.bytes.equals(readFileSync(join(out,'scene.wgm'))))throw Error('Geometry mismatch')
    start=state.next
    for(let i=0;i<arrays.length;i++)arrays[i].set(state.arrays[i])
  }else if(existsSync(checkpoint))throw Error('Choose a new directory or pass --resume')

  if(scene&&!resume)atomic(join(out,'scene.wgm'),scene.bytes)
  for(let frame=start;frame<frames;frame++){
    if(frame===0)sim.crest.fill(0)
    for(let s=0;s<steps;s++){
      sim.step(dt,((frame+warmup)*steps+s)*dt)
      air.step(dt)
    }
    sim.occupancy()
    if(frame<0){
      const density=Buffer.alloc(sim.density.length)
      for(let i=0;i<density.length;i++)density[i]=Math.min(255,Math.round(sim.density[i]*192))
      if(wet)wet.step(density)
      else film.step(density,res)
      if((frame+1)%12===0||frame===-1){
        atomic(checkpoint,serialize({version,res,seed,arrays,next:frame+1}))
        writeSync(1,JSON.stringify({frame,...sim.metrics(),seconds:performance.now()/1000})+"\n")
      }
      continue
    }
    const bubbles=air.encode(packed,airMotion),markerCount=markers()
    const bytes=Buffer.alloc(228+film.height.length+sim.density.length+12*bubbles+markerCount*9)
    bytes.writeUInt32LE(bubbles,12)
    Buffer.from(packed.buffer,0,bubbles*8).copy(bytes,16+sim.density.length)
    // Retain a decaying high-water mark with each frame for random seeks.
    const offset=16+sim.density.length+8*bubbles
    if(!mesh)for(let i=0;i<high.length;i++){
      const x=i/70-1.5,a=1+Math.floor((x+1)*res)
      let y=Math.max(0,high[i]-.004)
      if(a>0&&a<sim.n-1)for(let j=res;j>=1;j--){
        const level=(j-.5)/res-.4
        const c=1+Math.floor((face(x,level)+.5)*res)
        if(sim.density[a+sim.n*j+sim.slab*(c+1)]>.38){y=Math.max(y,level);break}
      }
      high[i]=y
      bytes[offset+i]=Math.round(y*400)
    }
    const markerStart=offset+212+film.height.length
    markers(bytes,markerStart,markerStart+markerCount*8)
    motion.copy(bytes,markerStart+markerCount*9,0,bubbles*4)
    bytes.write('WFC4')
    bytes.writeUInt16LE(res,4)
    bytes.writeUInt16LE(24,6)
    bytes.writeUInt32LE(frame,8)
    let filled=0
    for(let i=0;i<sim.density.length;i++){
      const d=sim.density[i]
      bytes[i+16]=Math.min(255,Math.round(d*192))
      if(d>.45)filled++
    }
    if(wet)wet.step(bytes.subarray(16,16+sim.density.length))
    else film.step(bytes.subarray(16,16+sim.density.length),res)
    film.write(bytes,offset+212)
    const file=String(frame).padStart(5,'0')+'.wfc'
    if(wet)atomic(join(out,file.slice(0,5)+".wet"),wet.bytes)
    atomic(join(out,file),gzipSync(bytes,{level:5}))
    const metrics={frame,bubbles,...sim.metrics(),filled:filled/res**3,seconds:performance.now()/1000,rss:process.memoryUsage().rss}
    writeSync(1,JSON.stringify(metrics)+"\n")

    if((frame+1)%12===0||frame===frames-1||frame===0){
      atomic(checkpoint,serialize({version,res,seed,arrays,next:frame+1}))
      atomic(join(out,'index.json'),JSON.stringify({metresPerUnit:scene?.metresPerUnit,mesh:mesh?.r,version,res,seed,frames:frame+1,fps:24,warmup,volume:sim.count/(8*res**3)}))
    }
  }
}
