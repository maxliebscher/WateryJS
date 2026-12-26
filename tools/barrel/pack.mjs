import {fineSurface,previewVolume} from './surface.mjs'
import {readFileSync,writeFileSync,appendFileSync,renameSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {reconstruction} from './reconstruct.mjs'

const [directory,file,first='30',last='78']=process.argv.slice(2)
if(!file||!Number.isInteger(+first)||!Number.isInteger(+last)||+first<24||+last<+first)
  throw Error("Usage: node tools/barrel/pack.mjs directory output.wbc firstFrame lastFrame")
const {r,seed,version,width=16}=JSON.parse(readFileSync(directory+'/config.json'))
if(version!==2)throw Error("Incompatible checkpoint version")
const preview=process.argv.includes('--preview'),scale=preview?1:2
const reconstruct=reconstruction(r,seed,width)
const refine=fineSurface(r,width)
const temp=file+'.part'
const header=Buffer.alloc(16)
header.write('WBC1')
header.writeUInt32LE(scale*r,4)
header.writeUInt32LE(+first,8)
header.writeUInt32LE(+last-first+1,12)
writeFileSync(temp,header)
for(let f=24;f<=+last;f++){
  const raw=readFileSync(directory+'/'+f+'.raw')
  const p=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
  const {bytes,spray,origin,lateral,active,mass}=reconstruct(p,f)
  if(f<+first)continue
  const volume=refine(p,bytes,mass,origin,lateral)
  const chunk=preview?
    gzipSync(Buffer.concat([previewVolume(volume,r,bytes),spray.subarray(0,7200)]),{level:9}):
    gzipSync(Buffer.concat([volume,spray]),{level:2})
  const info=Buffer.alloc(8)
  info.writeUInt32LE(chunk.length)
  info.writeInt16LE(scale*origin,4)
  info.writeInt16LE(scale*lateral,6)
  appendFileSync(temp,info)
  appendFileSync(temp,chunk)
  if(f%4===0)console.log(f,active,chunk.length)
}
renameSync(temp,file)
