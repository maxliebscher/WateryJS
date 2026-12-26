import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {parseArgs} from 'node:util'
import {mkdirSync,writeFileSync,renameSync,readFileSync,existsSync} from 'node:fs'
import {timber,shot} from '../../demo/ice/timber.js'
import {makeWaterGrain} from '../../src/microstructure.js'

// Forward splat a uniform bundle through the slope field. Periodic boundaries
// conserve flux even when multiple incoming rays land in the same footprint.
function focus(n,seed,depth){
  const size=Math.min(n,1024),grain=makeWaterGrain(seed,size)
  const field=new Float32Array(n*n),mask=n-1
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=4*(Math.floor(j*size/n)*size+Math.floor(i*size/n))
    const offset=depth*n*.000009
    const x=i+(grain[k]-128)*offset,y=j+(grain[k+1]-128)*offset
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
    field[(b&mask)*n+(a&mask)]+=(1-u)*(1-v)
    field[(b&mask)*n+((a+1)&mask)]+=u*(1-v)
    field[((b+1)&mask)*n+(a&mask)]+=(1-u)*v
    field[((b+1)&mask)*n+((a+1)&mask)]+=u*v
  }
  const flux=field.reduce((a,b)=>a+b,0)/field.length
  if(Math.abs(flux-1)>1e-6)throw Error('Light loss')
  console.log({depth,flux})
  return Uint8Array.from(field,x=>Math.min(255,Math.round(96*x)))
}

if(!isMainThread){
  const {n,seed,d}=workerData,bytes=focus(n,seed,d)
  parentPort.postMessage(bytes,[bytes.buffer])
}else{
  const {values}=parseArgs({options:{res:{type:'string'},seed:{type:'string'},out:{type:'string'},resume:{type:'boolean'}}})
  const n=Number(values.res??256),seed=Number(values.seed??6138),out=values.out??'test-results/ice'
  if(!Number.isInteger(seed)||![128,256,512,1024,2048].includes(n))throw RangeError('Invalid bake')
  mkdirSync(out,{recursive:true})
  const start=performance.now(),key='WIC1-'+seed+'-'+n
  function save(path,data){
    writeFileSync(path+'.tmp',data)
    renameSync(path+'.tmp',path)
  }
  const layers=await Promise.all([1,3,7].map(d=>new Promise((resolve,reject)=>{
    const file=out+'/'+key+'-'+d+'.raw'
    if(values.resume&&existsSync(file)){
      const data=readFileSync(file)
      if(data.length===n*n)return resolve(data)
    }
    const w=new Worker(new URL(import.meta.url),{workerData:{n,seed,d}})
    w.on('error',reject).on('message',data=>{save(file,data);resolve(data)})
  })))
  const views={}
  for(const name of ['down','trunks','shore','glide','far']){
    views[name]=Array.from({length:name==='glide'?144:1},(_,i)=>shot(name,i/24))
  }
  const meta={format:'WIC1',seed,n,views,...timber(seed)}
  save(out+'/light.bin',Buffer.concat(layers))
  save(out+'/scene.json',JSON.stringify(meta,(_,x)=>typeof x==='number'?+x.toFixed(6):x))
  console.log(Math.round(performance.now()-start),'ms',process.resourceUsage().maxRSS,'KiB')
}
