import {Scene,PerspectiveCamera,WebGPURenderer} from 'three/webgpu'
import {createBarrel} from '../src/barrel.js'

const params=new URLSearchParams(location.search)
const view=params.get('view')??'outside'
const renderer=new WebGPURenderer({forceWebGL:params.has('gl'),preserveDrawingBuffer:true})
document.body.appendChild(renderer.domElement)
await renderer.init()
const scene=new Scene(),camera=new PerspectiveCamera(48,1,.02,100)
const url=params.get('cache')??new URL('./barrel.wbc',import.meta.url)
const wave=createBarrel({cache:await (await fetch(url)).arrayBuffer(),quality:params.get('quality')??'realtime'})
scene.add(wave.group)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
const start={outside:47,tube:52,collapse:57,sheet:61}[view]??39
if(view==='tube'){
  camera.position.set(2.15,2.85,9)
  camera.lookAt(2.39,3.35,1)
}else if(view==='sheet'){
  camera.position.set(6.1,2.88,10)
  camera.lookAt(2,2.8,8)
}else{
  camera.position.set(9.5,3.45,8.75)
  camera.lookAt(1,3.72,6.1)
}
async function render(t){
  const i=Math.max(0,Math.min(wave.count-1,start-wave.first+Math.round(t*24)))
  wave.update(await wave.decode(i))
  renderer.render(scene,camera)
}
if(params.has('frame')){
  await render(Number(params.get('frame')))
  window.draw=async t=>{await render(t);return renderer.domElement.toDataURL()}
}else{
  const epoch=performance.now()
  async function play(){
    const t=(performance.now()-epoch)/1000
    await render(t)
    if(t*24+start<wave.first+wave.count-1)requestAnimationFrame(play)
  }
  play()
}
