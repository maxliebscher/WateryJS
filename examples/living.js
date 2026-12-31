import { saltPan } from './salt-pan.js'
import { striders } from './striders.js'
import { pondReflection } from './pond-reflection.js'
import { tarn, vessel } from './vessel.js'
import { depth } from './depth.js'
import { createSurfaceFilm } from '../src/living/film.js'
import { firstGrowth, glasshouse, litter, pondCover } from './glasshouse.js'
import * as T from 'three'
import { duckweedAtlas, movingCarpet } from '../src/living/layers.js'
import { compileTogether } from '../src/pipelines.js'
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
let layer,reflect,insects,previewFrames=0
const ray=new T.Raycaster(), pointer=new T.Vector2(), hit=new T.Vector3()
const plane=new T.Plane(new T.Vector3(0,1,0),0)
function disturb(e){
  pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  ray.setFromCamera(pointer,camera)
  if(ray.ray.intersectPlane(plane,hit) && layer?.touch){
    previewFrames=5
    layer.touch(hit.x,hit.z)
  }
}
addEventListener('pointerdown',disturb)
addEventListener('pointermove',e=>{ if(e.buttons) disturb(e) })
if(view==='deep'||view==='spring'){
  layer=depth(scene,camera,view==='spring',quality==='low')
}else
if(view==='salt'){
  camera.position.set(0,3.24,.65)
  camera.lookAt(0,0,0)
  layer=saltPan(scene,quality==='low',camera)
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
  const low=quality==='low'
  layer=movingCarpet(firstGrowth(scene,cover),low?80:160)
  const backing=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({color:0x102710}))
  backing.rotation.x=-Math.PI/2
  backing.position.y=-.018
  scene.add(backing)
  // The first carpet already uses the final grid and pointer handlers.
  // Limit initial fill cost while the fine blades are being scattered.
  const scale=Math.min(1,768/innerWidth)
  renderer.setSize(innerWidth*scale,innerHeight*scale,false)
  renderer.domElement.style.width='100vw'
  renderer.domElement.style.height='100vh'
  renderer.render(scene,camera)
  renderer.domElement.dataset.stage='interactive'
  const work=duckweedAtlas(cover)
  let result, previous=performance.now()
  // Most of every second frame goes into the picture that follows.
  async function spread(work,shown=true) {
    do {
      const now=await new Promise(resolve=>requestAnimationFrame(resolve))
      if(shown && previewFrames>0){
        previewFrames--
        layer.update(Math.max(0,Math.min(.05,(now-previous)/1000)))
        renderer.render(scene,camera)
      }
      previous=now
      const start=performance.now()
      do result=work.next()
      while(!result.done && performance.now()-start<14)
    }while(!result.done)
    return result.value
  }
  const fine=await spread(work)
  scene.remove(backing)
  backing.geometry.dispose()
  backing.material.dispose()
  scene.background.dispose()
  // The scene is incomplete from here on. The last preview stays up.
  let mirror
  await spread(function*(){
    litter(scene,layer,cover.sunlight)
    yield
    layer.refine(fine)
    yield
    mirror=yield* glasshouse(scene,quality)
    yield
    insects=striders(scene)
  }(),false)
  reflect=pondReflection(renderer,scene,camera,mirror,layer.mesh,quality==='low')
  if(renderer.backend?.isWebGPUBackend){
    // Compile the mirror and the view while the preview is still up.
    await new Promise(next=>setTimeout(next))
    await compileTogether(renderer,scene,()=>reflect(0))
    await renderer.compileAsync(scene,camera)
  }
}
if(!layer.mesh.parent) scene.add(layer.mesh)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
let last=0,first=true
function frame(t){
  const dt=Math.min(.05,(t-last)/1000)
  layer.update(dt)
  insects?.(dt)
  // The insects have their places now. Capture them, not the compile pass.
  reflect?.(dt,first)
  first=false
  last=t
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
frame(0)
renderer.domElement.dataset.stage='ready'
