import {positionWorld,cameraPosition,mix,vec3} from 'three/tsl'
import {Scene,PerspectiveCamera,WebGPURenderer,FogExp2} from 'three/webgpu'
import {createBarrel} from '../src/barrel.js'

const params=new URLSearchParams(location.search)
const view=params.get('view')??'outside'
const renderer=new WebGPURenderer({forceWebGL:params.has('gl'),antialias:true,preserveDrawingBuffer:true})
document.body.appendChild(renderer.domElement)
await renderer.init()
const scene=new Scene(),camera=new PerspectiveCamera(43,1,.04,180)
const horizon=positionWorld.sub(cameraPosition).normalize().y.smoothstep(0,.46)
scene.backgroundNode=mix(vec3(.71,.86,.97),vec3(.076,.35,.68),horizon)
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
  if(view==='far'){
    camera.position.set(6,4,29)
    camera.lookAt(0,1.7,1)
  }else if(view==='tube'){
    camera.position.set(-6,1.28,1.28)
    camera.lookAt(6,1.75,1.92)
  }else if(view==='sheet'){
    camera.position.set(1,1.7,8)
    camera.lookAt(0,1.55,2)
  }else{
    camera.position.set(5,1.7,13)
    camera.lookAt(0,2.1,1)
  }
  wave.update(t+(view==='collapse'?1.42:view==='sheet'?1.6:0))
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
