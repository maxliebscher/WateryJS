import { saltPan } from './salt-pan.js'
import { striders } from './striders.js'
import { pondReflection } from './pond-reflection.js'
import { tarn, vessel } from './vessel.js'
import { depth } from './depth.js'
import { rock } from './stone-pool.js'
import { createSurfaceFilm } from '../src/living/film.js'
import { firstGrowth, glasshouse, litter, pondCover } from './glasshouse.js'
import * as T from 'three'
import { createDuckweed } from '../src/living/layers.js'
const params=new URLSearchParams(location.search), view=params.get('view')||'pond'
const quality=params.get('quality')||'high'
const Renderer=params.has('webgpu')?(await import('three/webgpu')).WebGPURenderer:T.WebGLRenderer
const renderer=new Renderer({antialias:quality==='high'}), scene=new T.Scene()
if(renderer.isWebGPURenderer) await renderer.init()
renderer.domElement.dataset.backend=renderer.backend?.isWebGPUBackend?'webgpu':'webgl2'
document.body.append(renderer.domElement)
const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.01,40)
camera.position.set(0,view==='eye'?.23:1.22,2.1)
camera.lookAt(0,0,0)
let layer,reflect,insects
if(view==='deep'||view==='spring'){
  layer=depth(scene,camera,view==='spring',quality==='low')
}else
if(view==='rock'||view==='salt'){
  if(view==='rock') camera.position.set(.58,1.79,1.53)
  else camera.position.set(0,3.24,.65)
  camera.lookAt(0,0,0)
  layer=view==='salt'?saltPan(scene,quality==='low',camera):rock(scene,quality)
}else
if(view==='film'||view==='pollen'){
  if(view==='pollen') reflect=vessel(scene,camera,true)
  else {
    camera.position.set(.13,2.68,.37)
    tarn(scene)
    scene.fog=new T.FogExp2(0x102326,.124)
  }
  camera.lookAt(0,0,0)
  if(view==='pollen') scene.background=new T.Color(0x502704)
  layer=createSurfaceFilm({quality,seed:view==='film'?83:437,warm:view==='pollen'})
}else{
  const cover=pondCover(quality)
  const first=firstGrowth(scene,cover)
  const dents=[]
  litter(scene,{dent(...args){dents.push(args)}},cover.sunlight)
  renderer.setSize(innerWidth,innerHeight)
  renderer.render(scene,camera)
  renderer.domElement.dataset.stage='canopy'
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  scene.remove(first.mesh)
  first.dispose()
  scene.background.dispose()
  const mirror=glasshouse(scene,quality)
  layer=createDuckweed(cover)
  for(const dent of dents) layer.dent(...dent)
  reflect=pondReflection(renderer,scene,camera,mirror,layer.mesh,quality==='low')
  insects=striders(scene)
}
scene.add(layer.mesh)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
let last=0, surge=0
function frame(t){
  const dt=Math.min(.05,(t-last)/1000)
  surge+=dt
  if(view==="rock" && surge>14){
    layer.surge(.175+.04*Math.sin(t*.001),2.4)
    surge=0
  }
  layer.update(dt)
  insects?.(dt)
  reflect?.(dt)
  last=t
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
frame(0)
renderer.domElement.dataset.stage='ready'
const ray=new T.Raycaster(), pointer=new T.Vector2(), hit=new T.Vector3()
const plane=new T.Plane(new T.Vector3(0,1,0),0)
function disturb(e){
  pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  ray.setFromCamera(pointer,camera)
  if(ray.ray.intersectPlane(plane,hit)) layer.touch?.(hit.x,hit.z)
}
addEventListener('pointerdown',disturb)
addEventListener('pointermove',e=>{ if(e.buttons) disturb(e) })
