import {Scene,PerspectiveCamera,WebGPURenderer,Vector3} from 'three/webgpu'
import {createReefLife} from '../src/reef-life.js'

const query=new URLSearchParams(location.search)
const light=query.get('quality')==='light'
const renderer=new WebGPURenderer({forceWebGL:query.get('gpu')!=='1',antialias:!light})
await renderer.init()
document.body.append(renderer.domElement)
const scene=new Scene(), camera=new PerspectiveCamera(58,1,.025,60)
const progressive=!query.has('time')&&!light&&typeof Worker!=='undefined'
const life=createReefLife({light,preview:progressive})
scene.add(life.group)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth*(light?.75:1),innerHeight*(light?.75:1),false)
}
resize()
addEventListener('resize',resize)
const views=['Thorns','Garden','Roots','Grass','Dive']
let mode,start
const buttons=views.map((name,i)=>{
  const button=document.createElement('button')
  button.textContent=name
  button.onclick=()=>{
    select(i)
    if(query.has('time'))draw(+query.get('time'))
  }
  document.querySelector('nav').append(button)
  return button
})
function select(i){
  mode=i
  start=performance.now()
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
}
select(Math.max(0,views.findIndex(v=>v.toLowerCase()===query.get('view'))))
const target=new Vector3()
function draw(t){
  const x=mode===4?7.5-7.5*Math.cos(t*.096):mode*5
  const lift=Math.exp(-((x-10)**2)/3)
  const garden=Math.exp(-((x-5)**2)/2)
  const z=1.45+lift*.91+garden*.54
  const eyeX=x+.38*lift
  const wave=.022*Math.sin(eyeX*2.7+t*.93+z*1.9)+.004*Math.sin(z*8.6-t*1.47-eyeX*4.2)
  camera.position.set(eyeX,1.05+garden*.23+lift*(1.027+wave),z)
  target.set(x-.03*lift,.35+garden*.18+.69*lift-.34*Math.exp(-((x-15)**2)/2),-.5)
  camera.lookAt(target)
  life.update(t)
  renderer.render(scene,camera)
}
if(progressive){
  // Let the first frame reach the compositor before starting the fine pass.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const worker=new Worker(new URL('./reef-detail.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      life.refine(data)
      worker.terminate()
      performance.mark('reef-detail-ready')
    }
    worker.onerror=()=>{
      worker.terminate()
      const full=createReefLife()
      life.refine(full.detail())
      full.dispose()
    }
    worker.postMessage(null)
  }))
}
if(query.has('time')){
  draw(+query.get('time'))
}else renderer.setAnimationLoop(now=>draw((now-start)*.001))
