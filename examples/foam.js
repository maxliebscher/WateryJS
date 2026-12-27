import {texture,screenUV} from 'three/tsl'
import {reconstruct} from '../src/foam-surface.js'
import {inletLight} from './inlet-light.js'
import * as T from 'three/webgpu'
import {readFoamFrame} from '../src/foam-cache.js'
import {fbm} from '../src/swash/beach.js'
import {coveGeometry,coveCamera} from './foam-cove.js'
import {face} from './inlet.js'

const cove=document.body.hasAttribute('data-cove')
const params=new URLSearchParams(location.search),view=params.get('view')||(cove?'gap':'rock')
const base=params.get('cache')||(view==='bay'?'/test-results/bay/r40':cove?'/test-results/cove/r40':new URL('../wet-foam',location.href).href)
const indexResponse=await fetch(base+'/index.json')
if(cove&&!indexResponse.headers.get('content-type')?.includes('json')){
  document.body.style.color='white'
  document.body.textContent='Bake the cove first. See docs/foam-film.md for commands.'
  throw Error('Missing cove cache')
}
const meta=await indexResponse.json()
const renderer=new T.WebGPURenderer({forceWebGL:params.has('gl'),antialias:true})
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
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
const sun=new T.DirectionalLight(0xfff5e1,2.4)
sun.position.set(-.83,.37,.1)
scene.add(sun,new T.HemisphereLight(0xcce8ff,0x697077,.75))
const rock=meta.mesh?await coveGeometry(base):new T.PlaneGeometry(3,2,420,240),rp=rock.attributes.position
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
const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xb9d7df,roughness:.12}),4096)
spray.frustumCulled=false
spray.visible=view!=="foam-only"
scene.add(spray)
const mask=view==='foam-only'
scene.background=new T.Color(mask?0:0x06161a)
const shade=view==='clay'?null:inletLight({cliff,ocean,meta,film,mask,net})
const matrix=new T.Matrix4()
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
window.renderAt=async t=>{
  const i=Math.max(0,Math.min(meta.frames-1,Math.floor(t*24+.0001)))
  draw(await read(i))
  pending.delete(i)
}
await window.renderAt(Number(params.get('frame')||0))
window.ready=true
console.log(renderer.backend.isWebGPUBackend?'webgpu':'webgl2',renderer.info.render.drawCalls,renderer.info.render.triangles)
if(!params.has('frame')){
  const lookahead=meta.res>60?3:8
  let next=1
  function buffer(){
    while(next<meta.frames&&pending.size<lookahead)read(next++)
  }
  buffer()
  await Promise.all(pending.values())
  const start=performance.now()
  let last=0
  async function play(){
    const i=Math.min(meta.frames-1,Math.floor((performance.now()-start)*.024))
    if(i>last){
      draw(await read(i))
      for(let j=last+1;j<=i;j++)pending.delete(j)
      last=i
      next=Math.max(next,i+1)
      buffer()
    }
    if(i<meta.frames-1)requestAnimationFrame(play)
  }
  requestAnimationFrame(play)
}
