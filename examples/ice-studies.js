import {positionWorldDirection,vec2,vec3,mix,texture} from 'three/tsl'
import {createWaterGrain} from '../src/microstructure.js'
import * as T from 'three/webgpu'
import {createSeasonalIce} from '../src/ice/index.js'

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
const tier=document.createElement('a'),link=new URL(location.href)
if(quality==='light')link.searchParams.delete('light')
else link.searchParams.set('light','')
tier.href=link
tier.textContent=quality==='light'?'Use high quality':'Use light quality'
document.querySelector('footer').append(tier)
const ice=await createSeasonalIce({kind,quality,brash:view==='brash'})
const s=ice.size,camera=new T.PerspectiveCamera(42,1,s*.001,s*100)
const width=ice.segments>1?1.12*s:s*30
const geometry=kind==='vessel'?new T.RingGeometry(0,width*.5,ice.segments,ice.segments/2)
  :new T.PlaneGeometry(width,width,ice.segments,ice.segments)
const sheet=new T.Mesh(geometry,ice.material)
sheet.rotation.x=-Math.PI/2
scene.add(sheet)
if(ice.margin)sheet.add(new T.Mesh(ice.margin,ice.material))
scene.background=new T.Color(.48,.62,.7)
const angle=params.get('angle')
const grazing=view==='grazing'||angle==='low',height=grazing?.057:kind==='lake'?.43:kind==='vessel'?.515:.68
if(grazing){
  const dir=positionWorldDirection.normalize(),x=dir.x
  const sun=dir.dot(vec3(-.25,.153,-.956).normalize()).clamp()
  const ridgeNoise=createWaterGrain(781)
  const relief=k=>texture(ridgeNoise,vec2(x.mul(k),.5)).b.sub(.5)
  const ridge=relief(.18).mul(.052).add(relief(.9).mul(.017)).add(.018)
  const trees=relief(6).mul(.044).add(relief(2.4).mul(.018))
  const sky=mix(vec3(.64,.62,.56),vec3(.17,.33,.51),dir.y.mul(2.7).clamp())
  scene.backgroundNode=mix(vec3(.075,.111,.13),sky,dir.y.sub(ridge).sub(trees).smoothstep(-.002,.002))
    .add(vec3(1,.71,.39).mul(sun.pow(85).mul(.64).add(sun.pow(2900).mul(4))))
}
camera.position.set(0,height*s,(grazing?.53:kind==='lake'?.13:.001)*s)
if(angle==='low'&&kind!=='lake')camera.position.set(0,.044*s,(kind==='aerial'?.13:kind==='vessel'?.30:.20)*s)
if(angle==='close')camera.position.set(0,.188*s,.065*s)
camera.lookAt(0,0,0)
function draw(){renderer.render(scene,camera)}
function sizeCanvas(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
const input=document.querySelector('input'),u=ice.controls,h=u.thickness.value
let frame=0
if(params.has('age'))input.value=params.get('age')
function age(){
  cancelAnimationFrame(frame)
  const t=input.valueAsNumber/100
  u.thickness.value=h*(.04+1.48*t)
  u.age.value=t;u.snow.value=t*.54;u.cracks.value=t
  ice.reset()
  draw()
}
function syncLinks(){
  for(const a of document.links){
    const url=new URL(a.href)
    url.searchParams.set('age',input.value)
    a.href=url
  }
}
if(kind==='puddle'){
  document.querySelector('span').textContent='· Click to step'
  const ray=new T.Raycaster(),point=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0))
  let start=0
  function advance(time){
    const t=(time-start)*.001
    ice.update(t)
    draw()
    if(t<1)frame=requestAnimationFrame(advance)
  }
  renderer.domElement.onclick=e=>{
    ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
    if(!ray.ray.intersectPlane(plane,point))return
    cancelAnimationFrame(frame)
    ice.step(point.x,point.z)
    start=performance.now()
    frame=requestAnimationFrame(advance)
  }
}
input.oninput=age
input.onchange=syncLinks
window.onresize=()=>{sizeCanvas();draw()}
syncLinks();sizeCanvas();age()
document.body.dataset.ready='true'
