import {WebGPURenderer,MeshStandardNodeMaterial} from 'three/webgpu'
import {color,positionWorld} from 'three/tsl'
import {Scene,PerspectiveCamera,Color,HemisphereLight,DirectionalLight,Mesh,
  BoxGeometry,IcosahedronGeometry} from 'three'
import {createSpillway} from '../src/plunge.js'
import {createCoupledCascade} from '../src/coupled.js'

const params=new URLSearchParams(location.search)
const renderer=new WebGPURenderer({antialias:true})
const w=Number(params.get('width'))||1920
renderer.setSize(w,w*9/16)
document.body.append(renderer.domElement)
const scene=new Scene(),camera=new PerspectiveCamera(49,16/9,.02,60)
scene.background=new Color(0xbfd2d6)
scene.add(new HemisphereLight(0xe4f6ff,0x897755,1.7))
const sun=new DirectionalLight(0xfff0da,2.4)
sun.position.set(-.48,1,-.28)
scene.add(sun)
const spill=createSpillway({centre:0,width:4.2,start:0,stage:1.55,lip:()=>0})
const stones=[[-.54,1.35,-1.2,.38,.55,.49],[.84,1.32,-.64,.27,.39,.33]]
function riverBed(x,z){
  let y=spill.crest(x)
  for(const [a,b,c,u,v,w] of stones){
    const t=1-((x-a)/u)**2-((z-c)/w)**2
    if(t>0)y=Math.max(y,b+v*Math.sqrt(t))
  }
  return y
}
const fall=await createCoupledCascade({renderer,spill,bed:()=>-.7,riverBed,
  inflow:t=>.84+.37*Math.sin(t*2.7)})
if(!fall.object)throw Error('This capture requires WebGPU')
scene.add(fall.object)
function rock(x,y,z,a,b,c,round=false){
  const m=new MeshStandardNodeMaterial()
  m.colorNode=fall.receiver(color(0x786f60))
  const mesh=new Mesh(round?new IcosahedronGeometry(1,2):new BoxGeometry(2,2,2),m)
  mesh.scale.set(a,b,c)
  mesh.position.set(x,y,z)
  scene.add(mesh)
}
rock(0,-.8,1,6,.1,6)
for(let i=0;i<56;i++){
  const x=(i-27.5)*.075
  rock(x,.3,-1.55,.038,spill.crest(x)-.3,1.55)
}
for(const s of stones)rock(...s,true)
for(const side of [-1,1])for(let i=-6;i<9;i++)
  rock(side*2.55,.04,i*.64,.7,.92+Math.max(0,1.1-i*.45),.77,true)
const cameras={
  lip:[1.45,2.45,-1.8,0,1.34,.1],
  side:[2,1.25,3.55,0,.76,.35],
  pool:[-.98,.38,2.67,0,.21,.56]
}
window.frame=(t,name)=>{
  const c=cameras[name]
  camera.position.set(c[0],c[1],c[2])
  camera.lookAt(c[3],c[4],c[5])
  fall.update(t,camera)
  renderer.render(scene,camera)
  if(params.has('film'))return renderer.domElement.toDataURL('image/png').split(',')[1]
}
window.stats=[fall.bufferBytes,fall.atlas.image.width,fall.atlas.image.height]
if(!params.has('film')){
  const start=performance.now()
  renderer.setAnimationLoop(()=>window.frame((performance.now()-start)/1000,params.get('camera')||'side'))
}
