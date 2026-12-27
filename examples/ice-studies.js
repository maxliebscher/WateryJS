import * as T from 'three/webgpu'
import {createSeasonalIce} from '../src/ice/index.js'
import {landscape} from './ice-land.js'

const params=new URLSearchParams(location.search),views=['Lake','Grazing','Puddle','Vessel','Aerial','Brash']
const view=params.get('view')||'lake',kind=view==='grazing'?'lake':view==='brash'?'aerial':view
for(const name of views){
  const a=document.createElement('a'),url=new URL(location.href)
  url.searchParams.set('view',name.toLowerCase())
  a.textContent=name;a.href=url
  if(view===name.toLowerCase())a.setAttribute('aria-current','page')
  document.querySelector('header').append(a)
}
const renderer=new T.WebGPURenderer({forceWebGL:params.has('gl')})
await renderer.init()
document.body.append(renderer.domElement)
const scene=new T.Scene(),quality=params.has('light')?'light':'high'
const field=landscape(kind,view,quality)
const ice=await createSeasonalIce({kind,quality,...field})
const s=ice.size,camera=new T.PerspectiveCamera(42,1,s*.001,s*100)
const sheet=new T.Mesh(new T.PlaneGeometry(s*30,s*30),ice.material)
sheet.rotation.x=-Math.PI/2
scene.add(sheet)
scene.background=new T.Color(.48,.62,.7)
const grazing=view==='grazing',height=grazing?.075:kind==='lake'?.43:kind==='vessel'?.46:.68
camera.position.set(0,height*s,(grazing?.53:kind==='lake'?.13:.001)*s)
camera.lookAt(0,0,0)
function draw(){renderer.render(scene,camera)}
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight);draw()
}
const input=document.querySelector('input'),u=ice.controls,h=u.thickness.value
function age(){
  const t=input.valueAsNumber/100
  u.thickness.value=h*(.04+1.48*t)
  u.age.value=t;u.snow.value=t*.54;u.cracks.value=t
  ice.step(0,0,0)
  draw()
}
if(kind==='puddle'){
  document.querySelector('span').textContent='· Click to step'
  const ray=new T.Raycaster(),point=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0))
  renderer.domElement.onclick=e=>{
    ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
    ray.ray.intersectPlane(plane,point)
    ice.step(point.x,point.z,1)
    draw()
  }
}
input.oninput=age
window.onresize=resize
age();resize()
document.body.dataset.ready='true'
