import * as T from 'three'
import { createDuckweed } from '../src/living/layers.js'
const params=new URLSearchParams(location.search), view=params.get('view')||'pond'
const quality=params.get('quality')||'high'
const renderer=new T.WebGLRenderer({antialias:true}), scene=new T.Scene()
document.body.append(renderer.domElement)
const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.01,40)
camera.position.set(0,view==='eye'?.23:1.55,2.7)
camera.lookAt(0,0,0)
const layer=createDuckweed({quality})
scene.add(layer.mesh)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
let last=0
function frame(t){
  layer.update(Math.min(.05,(t-last)/1000))
  last=t
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
frame(0)
