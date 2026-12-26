import {readFileSync,writeFileSync,appendFileSync,renameSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {reconstruction} from './reconstruct.mjs'

const [directory,file,first='30',last='78']=process.argv.slice(2)
if(!file||!Number.isInteger(+first)||!Number.isInteger(+last)||+first<24||+last<+first)
  throw Error("Usage: node tools/barrel/pack.mjs directory output.wbc firstFrame lastFrame")
const {r,seed,version}=JSON.parse(readFileSync(directory+'/config.json'))
if(version!==2)throw Error("Incompatible checkpoint version")
const reconstruct=reconstruction(r,seed)
const temp=file+'.part'
const header=Buffer.alloc(16)
header.write('WBC1')
header.writeUInt32LE(r,4)
header.writeUInt32LE(+first,8)
header.writeUInt32LE(+last-first+1,12)
writeFileSync(temp,header)
for(let f=24;f<=+last;f++){
  const raw=readFileSync(directory+'/'+f+'.raw')
  const {bytes,spray,origin,lateral,active}=reconstruct(new Float32Array(raw.buffer,raw.byteOffset,raw.length/4),f)
  if(f<+first)continue
  const chunk=gzipSync(Buffer.concat([bytes,spray]))
  const info=Buffer.alloc(8)
  info.writeUInt32LE(chunk.length)
  info.writeInt16LE(origin,4)
  info.writeInt16LE(lateral,6)
  appendFileSync(temp,info)
  appendFileSync(temp,chunk)
  if(f%4===0)console.log(f,active,chunk.length)
}
renameSync(temp,file)
