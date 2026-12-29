import {WebGPURenderer,MeshStandardNodeMaterial} from 'three/webgpu'
import {color,positionWorld} from 'three/tsl'
import {Scene,PerspectiveCamera,Color,HemisphereLight,DirectionalLight,Mesh,
  DoubleSide,PlaneGeometry,BoxGeometry,IcosahedronGeometry} from 'three'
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
rock(0,.22,-1.77,2.1,.89,1.52)
for(let j=-5;j<=5;j++)rock(j*.57,.04,5.64,.71,.3+.2*Math.cos(j*11),.56,true)
const ledge=new PlaneGeometry(4.2,3.2,112,12)
ledge.rotateX(-Math.PI/2)
const positions=ledge.attributes.position
for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i)-1.6
  positions.setXYZ(i,x,spill.crest(x)-.012,z)
}
ledge.computeVertexNormals()
const face=new PlaneGeometry(4.2,1.8,112,1)
const wall=face.attributes.position
for(let i=0;i<wall.count;i++){
  const x=wall.getX(i)
  wall.setXYZ(i,x,spill.crest(x)-.012+(wall.getY(i)>0?0:-1.8),-.003)
}
face.computeVertexNormals()
const stone=new MeshStandardNodeMaterial({side:DoubleSide})
stone.colorNode=fall.receiver(color(0x655e51))
scene.add(new Mesh(ledge,stone),new Mesh(face,stone))
for(let i=-9;i<=9;i++){
  const x=i*.225
  rock(x,.22,-.43,.33,1.14+.09*Math.sin(i*7),.43+.06*Math.cos(i*13),true)
}
rock(1.12,1.18,-.21,.31,.31,.19,true)
for(const s of stones)rock(...s,true)
for(const side of [-1,1])for(let i=-6;i<9;i++)
  rock(side*(2.61+.16*Math.cos(i*5)),.04,i*.64,.77,
    .63+.25*Math.sin(i*4+side)+Math.max(0,1.12-i*.48),.82,true)
const cameras={
  lip:[1.12,2.18,-1.32,.08,1.36,-.31],
  side:[1.58,1.33,3.42,0,.76,.35],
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
window.measure=fall.measure
window.stats=[renderer.backend.device.adapterInfo?.isFallbackAdapter,fall.bufferBytes,fall.atlas.image.width,fall.atlas.image.height]
if(!params.has('film')){
  const view=params.get('camera')||'side'
  let time=0,last=performance.now()
  document.addEventListener('visibilitychange',()=>{last=performance.now()})
  renderer.setAnimationLoop(now=>{
    if(!document.hidden)time+=Math.max(0,now-last)/1000
    last=now
    window.frame(time,view)
  })
}
