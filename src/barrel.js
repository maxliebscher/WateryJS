import {createDrops} from './barrel-drops.js'
import {Data3DTexture,Group,Mesh,BoxGeometry,LinearFilter} from 'three/webgpu'
import {uniform} from 'three/tsl'
import {waterMaterial} from './barrel-material.js'

export function indexBarrel(buffer){
  const data=new DataView(buffer)
  if(data.getUint32(0)!==0x57424331)throw Error('Invalid WBC1 signature')
  const r=data.getUint32(4,true),first=data.getUint32(8,true),count=data.getUint32(12,true)
  if(r<2||r>48||!count||count>(buffer.byteLength-16)/8)throw Error('Invalid barrel dimensions')
  let pos=16
  const frames=[]
  for(let i=0;i<count;i++){
    const length=data.getUint32(pos,true),origin=data.getInt16(pos+4,true),lateral=data.getInt16(pos+6,true)
    frames.push({origin,lateral,chunk:new Uint8Array(buffer,pos+8,length)})
    pos+=length+8
  }
  if(pos!==buffer.byteLength)throw Error('Invalid barrel length')
  return {r,first,frames}
}

export async function decodeBarrel(frame,r){
  const stream=new Blob([frame.chunk]).stream().pipeThrough(new DecompressionStream('gzip'))
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
  const n=20*8*12*r**3*4
  if(bytes.length<n||(bytes.length-n)%6||bytes.length>n+6*65535)throw Error('Invalid volume payload')
  return {volume:bytes.subarray(0,n),drops:bytes.subarray(n),origin:frame.origin,lateral:frame.lateral}
}

export function createBarrel({cache,quality='realtime'}){
  if(!['film','realtime'].includes(quality))throw RangeError('Invalid quality')
  const {r,frames,first}=indexBarrel(cache)
  const map=new Data3DTexture(null,20*r,8*r,12*r)
  map.minFilter=map.magFilter=LinearFilter
  const clock=uniform(0),lateral=uniform(0)
  const material=waterMaterial(map,quality==='film',r,clock,lateral)
  const box=new BoxGeometry(20,8,12)
  const group=new Group(),volume=new Mesh(box,material)
  volume.position.set(0,4,6)
  const spray=createDrops(map,quality==='film')
  group.add(volume,spray.mesh)
  function update(frame){
    spray.update(frame.drops)
    map.image.data=frame.volume
    map.needsUpdate=true
    clock.value=frame.origin/r
    lateral.value=frame.lateral/r
  }
  function dispose(){spray.dispose();map.dispose();material.dispose();box.dispose()}
  return {group,update,dispose,first,resolution:r,count:frames.length,decode:i=>decodeBarrel(frames[i],r)}
}
