import {Scene,PerspectiveCamera,WebGPURenderer,Color,FogExp2} from 'three/webgpu'
import {createBarrel} from '../src/barrel.js'

const params=new URLSearchParams(location.search)
const view=params.get('view')??'outside'
const renderer=new WebGPURenderer({forceWebGL:params.has('gl'),antialias:true,preserveDrawingBuffer:true})
document.body.appendChild(renderer.domElement)
await renderer.init()
const scene=new Scene(),camera=new PerspectiveCamera(43,1,.04,180)
scene.background=new Color(0x75b9e2)
scene.fog=new FogExp2(0xc9e6ef,.023)
const start=performance.now()
const wave=createBarrel({quality:params.get('quality')??'realtime'})
console.log('Build ms',performance.now()-start,renderer.backend.constructor.name)
scene.add(wave.group)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
function render(t){
  if(view==='tube'){
    camera.position.set(-3,1.28,1.53)
    camera.lookAt(6,1.65,1.6)
  }else{
    camera.position.set(5,1.7,11)
    camera.lookAt(0,1.54,1)
  }
  wave.update(t+(view==='collapse'?1.42:0))
  renderer.render(scene,camera)
}
if(params.has('frame')){
  render(Number(params.get('frame')))
  console.log(renderer.info.render.triangles,renderer.info.render.drawCalls)
  window.draw=t=>{render(t);return renderer.domElement.toDataURL()}
}else{
  const epoch=performance.now()
  renderer.setAnimationLoop(()=>render((performance.now()-epoch)/1000))
}
