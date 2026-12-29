import {WebGPURenderer,MeshStandardNodeMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createPlantGeometry} from 'weedsjs/geometry'
import {piece,fractureData} from 'geolojs'
import {geometry} from 'geolojs/three'
import {texture,texture3D,vec4,bumpMap,positionWorld,normalWorld,wgslFn,positionWorldDirection} from 'three/tsl'
import {Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,Mesh,
  DoubleSide,DataTexture,Data3DTexture,LinearFilter,RepeatWrapping,RedFormat,PlaneGeometry,Raycaster,Vector3} from 'three'
import {filmPass} from './coupled-pass.js'
import {createSpillway} from '../src/plunge.js'
import {createCoupledCascade} from '../src/coupled.js'

const params=new URLSearchParams(location.search)
const renderer=new WebGPURenderer({antialias:false})
const w=Number(params.get('width'))||1920
renderer.setSize(w,w*9/16)
document.body.append(renderer.domElement)
const scene=new Scene(),camera=new PerspectiveCamera(49,16/9,.02,60)
scene.backgroundNode=wgslFn(`
fn sky(d:vec3f)->vec3f{
  let sun=normalize(vec3f(-1.32,.82,.59));
  let q=vec2f(3.2*d.x+2.6*d.z,7.3*d.y+.89*d.z);
  let mass=cloud(q)+.48*cloud(q*2.7)+.21*cloud(q*6.9);
  let skyColor=mix(vec3f(.79,.56,.36),vec3f(.086,.235,.42),smoothstep(-.16,.54,d.y));
  let soft=mix(skyColor,vec3f(.97,.795,.604),smoothstep(.61,1.26,mass)*smoothstep(-.28,.21,d.y));
  return soft+pow(max(0.,dot(d,sun)),9.)*vec3f(.81,.71,.46);
}
fn cloud(q:vec2f)->f32{
  let f=smoothstep(vec2f(0),vec2f(1),fract(q));
  let v=dot(floor(q),vec2f(11.,89.))+vec4f(0,11,89,100);
  let b=fract(v*.19831);
  let c=fract(b*(b+12.56)*29.);
  return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);
}`)(positionWorldDirection)
scene.add(new HemisphereLight(0xcce3ff,0x68735e,1.2))
const sun=new DirectionalLight(0xffd6a1,3.45)
sun.position.set(-1.32,.82,.59)
scene.add(sun)
const spill=createSpillway({centre:0,width:4.2,start:0,stage:3.25,lip:x=>.067*Math.sin(x*5)+.043*Math.sin(13*x)})
const stones=[[-.54,3.08,-1.2,.38,.55,.49],[.84,3.09,-.64,.27,.39,.33]]
// Sample the same stone triangles that meet the water in the image.
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
const obstacles=stones.map(([x,y,z,a,b,c],i)=>{
  const g=geometry(piece({rock:'basalt',kind:'boulder',seed:984+i,size:[2*a,2*b,2*c],segments:24}))
  g.translate(x,y,z)
  g.computeVertexNormals()
  return new Mesh(g)
})
// The high teeth are local to the crest. Carrying them up the full
// reach creates lengthwise dry strips through the shallows.
function channel(x,z){
  const u=Math.min(1,Math.max(0,(spill.lipZ(x)-z)/.47))
  const bed=3.022+.021*Math.sin(x*11+z*4)+.013*Math.sin(23*z-7*x)
  return spill.crest(x)+(bed-spill.crest(x))*u*u*(3-2*u)
}
function riverBed(x,z){
  ray.ray.origin.set(x,5,z)
  const hit=ray.intersectObjects(obstacles,false)[0]
  return Math.max(channel(x,z),hit?.point.y??-Infinity)
}
const fall=await createCoupledCascade({renderer,spill,quality:params.get('quality')||'high',bed:()=>-.7,riverBed,
  ledges:[{left:-2.1,right:-1.22,top:1.41,front:1.04},{left:1.21,right:2.1,top:1.27,front:1.05}],
  inflow:t=>.84+.37*Math.sin(t*2.7)})
if(!fall.object)throw Error('This capture requires WebGPU')
scene.add(fall.object)
if(params.has('film')){
  renderer.backend.device.addEventListener('uncapturederror',event=>{
    window.captureError=event.error.message
  })
}
// A single deterministic 256 KiB noise volume. World-space sampling
// avoids UV seams and hardware trilinear filtering replaces 8 corner hashes.
const values=new Uint8Array(64**3)
let random=2171
for(let i=0;i<values.length;i++){
  random^=random<<13;random^=random>>>17;random^=random<<5
  values[i]=random>>>24
}
const volume=new Data3DTexture(values,64,64,64)
volume.format=RedFormat
volume.wrapS=volume.wrapT=volume.wrapR=RepeatWrapping
volume.minFilter=volume.magFilter=LinearFilter
volume.needsUpdate=true
const grain=scale=>texture3D(volume,positionWorld.mul(scale/64)).r
const mineral=wgslFn(`
fn cliff(p:vec3f,n:vec3f,tones:vec4f)->vec3f{
  let a=dot(tones,vec4f(1.,.45,.22,.13));
  let grainy=tones.w;
  let damp=1.-smoothstep(.76,2.44,abs(p.z-.6)+.28*abs(p.y-1.5));
  let moss=damp*smoothstep(.86,1.36,a+.47*n.y+.24*grainy-.12*abs(p.y-2.));
  let base=vec3f(.146,.141,.129)*(.16+a*.57+.49*grainy);
  return mix(base,vec3f(.056,.079,.023)*a,moss)*(.63+.37*smoothstep(.0,1.4,p.y));
}
`)
const stone=new MeshStandardNodeMaterial()
stone.colorNode=fall.receiver(mineral(positionWorld,normalWorld,vec4(grain(3.13),grain(11.9),grain(43.7),grain(167.3))))
const wet=wgslFn(`
fn moisture(p:vec3f)->f32{
  let d=length((p-vec3f(0.,.42,.84))*vec3f(.37,.52,.56));
  return 1.-smoothstep(.66,1.35,d);
}`)(positionWorld)
stone.roughnessNode=wet.mul(-.31).add(.82)
stone.colorNode=stone.colorNode.mul(wet.mul(-.54).add(1))
// The same fracture field cuts the colour and perturbs the reflected light.
const cracks=new DataTexture(fractureData(512,517),512,512)
cracks.wrapS=cracks.wrapT=RepeatWrapping
cracks.minFilter=cracks.magFilter=LinearFilter
cracks.needsUpdate=true
const relief=texture(cracks,positionWorld.xy.add(positionWorld.z.mul(.69)).mul(.46))
stone.colorNode=stone.colorNode.mul(relief.r.mul(-.69).add(1).add(relief.g.mul(.34)))
stone.normalNode=bumpMap(relief.g.sub(relief.r).add(grain(57).mul(.36)),.42)
const blocks=[]
let serial=0
function rock(x,y,z,a,b,c,round=false){
  const g=geometry(piece({rock:'basalt',kind:round?'boulder':'slab',seed:369+serial++,size:[2*a,2*b,2*c],lod:'near',weathering:.76,segments:a<.45||z<-.5||z>3.1||y>3.6?16:24}))
  const vertices=g.attributes.position
  for(let i=0;i<vertices.count;i++){
    const u=vertices.getX(i),v=vertices.getY(i),w=vertices.getZ(i)
    const cut=.041*Math.sin(7*u+4*w+v+serial)*Math.cos(3*v+5*w-u)+.012*Math.cos(23*w+21*u-19*v+serial)
    const q=13*u+21*w+9*v+serial
    const split=Math.abs(Math.sin(q+1.6*Math.cos(12*v-7*w)))
    const ledge=cut+.029*(split-.6)-.038*Math.exp(-19*split)
    vertices.setXYZ(i,u+ledge,v+cut*.6,w+ledge)
  }
  g.computeVertexNormals()
  blocks.push(g.translate(x,y,z))
}
rock(0,-1.1,1,7,.4,7)
rock(0,.68,-1.8,2.6,1.42,1.52)
for(let j=-5;j<=5;j++)rock(j*.57,.04,5.64,.71,.3+.2*Math.cos(j*11),.56,true)
const ledge=new PlaneGeometry(4.2,3.2,112,48)
ledge.rotateX(-Math.PI/2)
const positions=ledge.attributes.position
for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i)-1.6
  positions.setXYZ(i,x,channel(x,z+spill.lipZ(x))-.014,z+spill.lipZ(x))
}
ledge.computeVertexNormals()
const face=new PlaneGeometry(4.2,3.6,112,1)
const wall=face.attributes.position
for(let i=0;i<wall.count;i++){
  const x=wall.getX(i)
  wall.setXYZ(i,x,spill.crest(x)-.012+(wall.getY(i)>0?0:-3.6),spill.lipZ(x)-.003)
}
face.computeVertexNormals()
// A granular bed stays visible through the shallow upper reach.
const gravel=new MeshStandardNodeMaterial({roughness:.72})
gravel.colorNode=wgslFn(`
fn floorColor(tones:vec4f)->vec3f{
  let hue=dot(tones,vec4f(.41,.19,.3,.1));
  let base=mix(vec3f(.041,.032,.014),vec3f(.155,.119,.052),smoothstep(.2,.83,hue));
  return base*(.59+.69*tones.z+.17*tones.w);
}`)(vec4(grain(4.3),grain(18.9),grain(65.7),grain(181.3)))
scene.add(new Mesh(ledge,gravel),new Mesh(face,stone))
for(let j=0;j<6;j++)for(let i=-3;i<=3;i++)
  rock(i*.73+.19*Math.sin(j*4),.28+j*.436,-.41,.63,.36,.48+.14*Math.sin(i*9+j))
for(const obstacle of obstacles){blocks.push(obstacle.geometry);obstacle.material.dispose()}
for(const side of [-1,1]){
  for(let i=-4;i<5;i++)for(let j=0;j<5;j++){
    const slope=3.05-i*.69+j*.17
    rock(side*(2.83+.23*Math.cos(i*7+j)),j*slope*.24,i*.86,.93,.21+slope*.16,.98)
  }
  for(let i=0;i<9;i++){
    const scale=.18+.19*Math.sin(i*17)**2
    rock(side*(2.18+.28*Math.sin(i*7)),.15+.09*Math.sin(i*5),i*.36,scale,.17,scale*.86,true)
  }
  rock(side*1.89,3.23,-.16,.47,.42,.49,true)
  rock(side*2.08,3.04,-.96,.51,.56,1.31)
  rock(side*2.08,3.07,-2.14,.42,.48,1.12,true)
  rock(side*1.78,1.13-side*.07,.65,.65,.24,.55)
  rock(side*1.51,.46,.54,.52,.33,.79,true)
}
// Screen the upstream end and the far corner of the crest from grazing views.
rock(-1.88,3.18,-.34,.62,.49,.59)
rock(-.89,3.22,-3.04,1.44,.59,.48)
rock(.96,3.28,-3.18,1.13,.77,.62)
for(let j=-4;j<=4;j++)rock(j*1.5,.8,7.2,1.41,2.18+.58*Math.cos(j*2.7),1.18)
const canyon=new Mesh(mergeGeometries(blocks),stone)
scene.add(canyon)
// Locate exposed crevices on the actual bank, keeping the roots embedded.
const fronds=[]
for(const side of [-1,1])for(let i=0;i<11;i++){
  const z=.23+i*.259+.113*Math.cos(i*17+side)
  ray.ray.origin.set(side*1.35,1.37+.74*Math.sin(i*2.7+side),z)
  ray.ray.direction.set(side,-.62,0).normalize()
  const contact=ray.intersectObject(canyon,false).find(hit=>hit.point.y>.12&&Math.abs(hit.point.x)>1.63)
  if(!contact)continue
  const g=createPlantGeometry('ostrichFern',{variant:i%3,lod:'stand'})
  const size=.124+.161*Math.cos(i*1.71+side)**2
  g.scale(size,size,size).rotateY(7*i).rotateZ(side*.52)
  fronds.push(g.translate(contact.point.x+.035*side,contact.point.y-.03,z))
}
if(fronds.length){
  const leaves=new MeshStandardNodeMaterial({side:DoubleSide,vertexColors:true,color:0xb0b075,roughness:.7})
  scene.add(new Mesh(mergeGeometries(fronds),leaves))
  for(const g of fronds)g.dispose()
}
for(const block of blocks)block.dispose()
const cameras={
  lip:[1.16,4.14,-1.54,-.05,3.15,-.29],
  side:[1.22,1.46,5.68,0,1.47,.65],
  pool:[-.81,.67,3.62,0,.47,.93]
}
const render=filmPass(renderer,scene,camera,fall.object,w,w*9/16,params.get('quality'),canyon,sun)
function draw(t,name){
  const c=cameras[name]
  camera.position.set(c[0],c[1],c[2])
  camera.lookAt(c[3],c[4],c[5])
  fall.update(t,camera)
  render()
}
window.profile=async samples=>{
  const {benchmark}=await import('./coupled-timer.js')
  return benchmark(renderer,draw,samples,params.has('quick')?1:3)
}
window.frame=(t,name)=>{
  draw(t,name)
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
