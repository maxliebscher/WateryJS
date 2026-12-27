import {player} from './foam-player.js'
import {texture,screenUV} from 'three/tsl'
import {reconstruct} from '../src/foam-surface.js'
import {inletLight} from './inlet-light.js'
import * as T from 'three/webgpu'
import {readFoamFrame} from '../src/foam-cache.js'
import {fbm} from '../src/swash/beach.js'
import {coveGeometry,coveCamera} from './foam-cove.js'
import {contacts,contactSpray} from './foam-spray.js'
import {face} from './inlet.js'

const cove=document.body.hasAttribute('data-cove')
const params=new URLSearchParams(location.search),view=params.get('view')||(cove?'gap':'rock')
const sample=new URL('../wet-foam',location.href).href
let base=params.get('cache')||(view==='bay'?'/test-results/bay/r40':cove?'/test-results/cove/r40':sample)
let indexResponse=await fetch(base+'/index.json')
if(!indexResponse.ok||!indexResponse.headers.get('content-type')?.includes('json')){
  if(params.has('cache')||params.has('frame')||base===sample){
    document.body.textContent='Missing foam cache at '+base+'. See docs/foam-film.md for bake commands.'
    throw Error('Missing foam cache')
  }
  const note=document.createElement('aside')
  note.className='notice'
  note.textContent='Showing the inlet sample. Local mesh bake unavailable.'
  document.body.append(note)
  base=sample
  indexResponse=await fetch(base+'/index.json')
}
const meta=await indexResponse.json()
const lite=params.get('quality')==='lite'
// Some software WebGPU devices accept the scene then lose the device
// on the first submit. Keep hardware adapters on the native path.
const adapter=params.has('gl')?null:await navigator.gpu?.requestAdapter().catch(()=>null)
const forceWebGL=!adapter||adapter.info?.isFallbackAdapter===true
const renderer=new T.WebGPURenderer({forceWebGL,antialias:!lite})
await renderer.init()
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.02,30)
camera.position.set(-.168,.408,1.33)
camera.lookAt(-.279,.082,.265)
if(view==='raft-close'||params.has('close')){
  camera.position.set(.18,.32,.86)
  camera.lookAt(.19,.09,.28)
}else if(view==='eye'||view==='far'){
  camera.position.set(.4,1.7,view==='eye'?3:5.7)
  camera.lookAt(0,0,.5)
}
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const scale=lite?Math.min(1,960/innerWidth,640/innerHeight):1
  renderer.setSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),false)
  renderer.domElement.style.cssText='width:100%;height:100vh'
}
resize()
addEventListener('resize',resize)
const sun=new T.DirectionalLight(0xfff5e1,2.4)
sun.position.set(-.83,.37,.1)
scene.add(sun,new T.HemisphereLight(0xcce8ff,0x697077,.75))
const rock=meta.mesh?await coveGeometry(base):new T.PlaneGeometry(3,2,lite?210:420,lite?120:240),rp=rock.attributes.position
if(!meta.mesh)for(let i=0;i<rp.count;i++){
  const x=rp.getX(i),y=rp.getY(i),z=face(x,y)
  const chip=fbm(44,x*19+z*13,y*21-z*8,3)
  const seam=Math.abs(y-.46*x+.075+.017*Math.sin(x*23)+chip*.015)
  rp.setZ(i,z+.023*(chip-.5)-.019*Math.exp(-seam*162))
}
rock.computeVertexNormals()
const cliff=new T.Mesh(rock,new T.MeshStandardMaterial({color:0xbababa}))
scene.add(cliff)
const film=['preview','film'].includes(params.get('quality'))
// Resolve four deterministic subpixels from this exact simulation time.
// Bound the intermediate target for large captures.
const capture=film&&params.has('frame')&&params.get('samples')!=='1'
const output=capture?new T.RenderTarget(1,1,{type:T.HalfFloatType}):null
const resolve=capture?new T.QuadMesh(new T.MeshBasicNodeMaterial()):null
if(capture)resolve.material.colorNode=texture(output.texture,screenUV)
const net=reconstruct(meta.res,film,!!meta.mesh),g=new T.BufferGeometry()
g.setAttribute('position',new T.BufferAttribute(net.position,3))
g.setAttribute('normal',new T.BufferAttribute(net.normal,3))
g.setIndex(new T.BufferAttribute(net.indices,1))
const ocean=new T.Mesh(g,new T.MeshStandardMaterial({color:0xababab,roughness:.26,side:T.DoubleSide}))
ocean.frustumCulled=false
scene.add(ocean)
const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,lite?0:1),new T.MeshStandardMaterial({color:0xb9d7df,roughness:.12}),4096)
spray.frustumCulled=false
spray.visible=view!=="foam-only"
scene.add(spray)
const mask=view==='foam-only'
scene.background=new T.Color(mask?0:0x06161a)
const shade=view==='clay'?null:inletLight({cliff,ocean,meta,film,mask,net,lite})
const matrix=new T.Matrix4()
const sources=contacts(rock,meta.res)
const cast=mask||view==='clay'?null:contactSpray(scene,meta.metresPerUnit||1,lite)
const fans=[]
async function load(i){
  const response=await fetch(base+'/'+String(i).padStart(5,'0')+'.wfc')
  if(!response.ok)throw Error('Missing frame '+i)
  const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const frame=readFoamFrame(data)
  if(frame.res!==meta.res||frame.frame!==i)throw Error('Cache mismatch')
  if(meta.mesh)frame.wet=new Uint8Array(await (await fetch(base+'/'+String(i).padStart(5,'0')+'.wet')).arrayBuffer())
  return frame
}
function draw(frame){
  if(meta.mesh){
    coveCamera(camera,view,frame.frame,meta.metresPerUnit)
    for(let i=0;i<frame.wet.length;i++)rock.attributes.moisture.array[i]=frame.wet[i]/255
    rock.attributes.moisture.needsUpdate=true
  }
  g.setDrawRange(0,net.build(frame,meta.volume))
  shade?.(frame,renderer,camera)
  cast?.(fans,camera,frame.frame)
  spray.count=net.dropCount
  for(let i=0;i<spray.count;i++){
    const p=i*4,d=net.drops,r=Math.min(d[p+3],.00115/(meta.metresPerUnit||1))
    spray.setMatrixAt(i,matrix.makeScale(r,1.65*r,r).setPosition(d[p],d[p+1],d[p+2]))
  }
  spray.instanceMatrix.needsUpdate=true
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.index.needsUpdate=true
  const supersample=capture&&innerWidth<=4096&&innerHeight<=2160
  if(supersample){
    output.setSize(innerWidth*2,innerHeight*2)
    renderer.setRenderTarget(output)
  }
  renderer.render(scene,camera)
  if(supersample){
    renderer.setRenderTarget(null)
    resolve.render(renderer)
  }
}
// Keep a bounded lookahead on long bakes. A fixed frame seek never
// depends on completing playback or retaining the whole simulation.
const pending=new Map()
function read(i){
  if(!pending.has(i))pending.set(i,load(i))
  return pending.get(i)
}
async function show(i){
  if(cast)for(let j=Math.max(0,i-5);j<i;j++)read(j)
  const frame=await read(i)
  fans.length=0
  if(cast){
    for(let j=i;j>Math.max(0,i-5);j--){
      const current=await read(j)
      current.contacts??=sources(current,await read(j-1))
      fans.push(current.contacts)
    }
  }
  draw(frame)
  for(const key of pending.keys())if(key<i-5||key>i+8)pending.delete(key)
}
window.renderAt=async t=>{
  const i=Math.max(0,Math.min(meta.frames-1,Math.floor(t*24+.0001)))
  await show(i)
}
await window.renderAt(Number(params.get('frame')||0))
window.ready=true
console.log(renderer.backend.isWebGPUBackend?'webgpu':'webgl2',renderer.info.render.drawCalls,renderer.info.render.triangles)
if(!params.has('frame')){
  const lookahead=meta.res>60?3:8
  function buffer(i){
    for(let j=i+1;j<=i+lookahead&&j<meta.frames;j++)read(j)
  }
  buffer(0)
  await Promise.all(pending.values())
  player(meta.frames,show,buffer,lite)
}
