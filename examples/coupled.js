import {WebGPURenderer,MeshStandardNodeMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {piece} from 'geolojs'
import {geometry} from 'geolojs/three'
import {positionWorld,normalWorld,wgslFn,positionWorldDirection} from 'three/tsl'
import {Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,Mesh,
  DoubleSide,PlaneGeometry,Raycaster,Vector3} from 'three'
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
  let sun=normalize(vec3f(-.48,1.,-.8));
  let q=d.xz/max(.13,d.y+.18)*1.6;
  let mass=cloud(q)+.48*cloud(q*2.7)+.21*cloud(q*6.9);
  let skyColor=mix(vec3f(.42,.56,.64),vec3f(.14,.37,.61),smoothstep(.0,.85,d.y));
  let soft=mix(skyColor,vec3f(.88,.9,.88),smoothstep(.61,1.26,mass));
  return soft+pow(max(0.,dot(d,sun)),9.)*vec3f(.81,.71,.46);
}
fn cloud(q:vec2f)->f32{
  let f=smoothstep(vec2f(0),vec2f(1),fract(q));
  let v=dot(floor(q),vec2f(11.,89.))+vec4f(0,11,89,100);
  let b=fract(v*.19831);
  let c=fract(b*(b+12.56)*29.);
  return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);
}`)(positionWorldDirection)
scene.add(new HemisphereLight(0xe4f6ff,0x6d806b,1.45))
const sun=new DirectionalLight(0xfff0da,3.8)
sun.position.set(-.48,1,-.8)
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
function riverBed(x,z){
  ray.ray.origin.set(x,5,z)
  const hit=ray.intersectObjects(obstacles,false)[0]
  return Math.max(spill.crest(x),hit?.point.y??-Infinity)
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
const mineral=wgslFn(`
fn cliff(p:vec3f,n:vec3f)->vec3f{
  let a=grain(p*3.)+.45*grain(p*12.)+.22*grain(p*42.)+.13*grain(p*153.);
  let grainy=grain(p*222.+a);
  let moss=smoothstep(.86,1.34,a+.47*n.y+.24*grainy-.12*abs(p.y-2.));
  let base=vec3f(.146,.141,.129)*(.16+a*.57+.49*grainy);
  return mix(base,vec3f(.056,.079,.023)*a,moss)*(.63+.37*smoothstep(.0,1.4,p.y));
}
fn grain(p:vec3f)->f32{
  let i=floor(p);let f=smoothstep(vec3f(0),vec3f(1),fract(p));
  var v=0.;
  for(var j=0;j<8;j++){
    let b=vec3f(f32(j&1),f32((j>>1)&1),f32(j>>2));
    let w=mix(1.-f,f,b);
    let r=vec3u(vec3i(i+b));
    var h=r.x*126883u+r.y*19260817u+r.z*734123u;
    h=(h^(h>>13u))*1274126177u;
    v+=w.x*w.y*w.z*f32(h>>8u)/16777216.;
  }
  return v;
}`)
const stone=new MeshStandardNodeMaterial({side:DoubleSide})
stone.colorNode=fall.receiver(mineral(positionWorld,normalWorld))
const wet=wgslFn(`
fn moisture(p:vec3f)->f32{
  let d=length((p-vec3f(0.,.42,.84))*vec3f(.37,.52,.56));
  return 1.-smoothstep(.66,1.35,d);
}`)(positionWorld)
stone.roughnessNode=wet.mul(-.53).add(.77)
stone.colorNode=stone.colorNode.mul(wet.mul(-.54).add(1))
const blocks=[]
let serial=0
function rock(x,y,z,a,b,c,round=false){
  const g=geometry(piece({rock:'basalt',kind:round?'boulder':'slab',seed:369+serial++,size:[2*a,2*b,2*c],segments:24}))
  const vertices=g.attributes.position
  for(let i=0;i<vertices.count;i++){
    const u=vertices.getX(i),v=vertices.getY(i),w=vertices.getZ(i)
    const cut=.041*Math.sin(7*u+4*w+v+serial)*Math.cos(3*v+5*w-u)+.012*Math.cos(23*w+21*u-19*v+serial)
    vertices.setXYZ(i,u+cut,v+cut*.6,w+cut)
  }
  g.computeVertexNormals()
  blocks.push(g.translate(x,y,z))
}
rock(0,-1.1,1,7,.4,7)
rock(0,1,-1.8,2.6,1.8,1.52)
for(let j=-5;j<=5;j++)rock(j*.57,.04,5.64,.71,.3+.2*Math.cos(j*11),.56,true)
const ledge=new PlaneGeometry(4.2,3.2,112,12)
ledge.rotateX(-Math.PI/2)
const positions=ledge.attributes.position
for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i)-1.6
  positions.setXYZ(i,x,spill.crest(x)-.012,z+spill.lipZ(x))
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
fn floorColor(p:vec3f)->vec3f{
  let q=p.xz*26.;
  let i=floor(q);let f=fract(q);
  var d=2.;var hue=0.;
  for(var z=-1;z<=1;z++){
    for(var x=-1;x<=1;x++){
      let o=vec2f(f32(x),f32(z));
      let h=fract((i+o)*vec2f(.3183,.2471));
      let r=fract(h*(h.yx+7.13)*29.3);
      let dist=length(o+r-f);
      if(dist<d){d=dist;hue=r.x;}
    }
  }
  return mix(vec3f(.094,.067,.033),vec3f(.27,.204,.123),hue)*(.4+.6*(1.-smoothstep(.06,.68,d)));
}`)(positionWorld)
scene.add(new Mesh(ledge,gravel),new Mesh(face,stone))
for(let j=0;j<6;j++)for(let i=-3;i<=3;i++)
  rock(i*.73+.19*Math.sin(j*4),.28+j*.48,-.41,.63,.36,.48+.14*Math.sin(i*9+j))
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
  rock(side*2.08,3.04,-.96,.51,.56,1.31)
  rock(side*2.08,3.07,-2.14,.42,.48,1.12,true)
  rock(side*1.78,1.13-side*.07,.65,.65,.24,.55)
  rock(side*1.51,.46,.54,.52,.33,.79,true)
}
for(let j=-4;j<=4;j++)rock(j*1.5,.8,7.2,1.41,2.18+.58*Math.cos(j*2.7),1.18)
scene.add(new Mesh(mergeGeometries(blocks),stone))
for(const block of blocks)block.dispose()
const cameras={
  lip:[1.45,4.22,-1.47,-.05,3.12,-.2],
  side:[1.22,1.46,5.68,0,1.47,.65],
  pool:[-.81,.67,3.62,0,.47,.93]
}
function draw(t,name){
  const c=cameras[name]
  camera.position.set(c[0],c[1],c[2])
  camera.lookAt(c[3],c[4],c[5])
  fall.update(t,camera)
  renderer.render(scene,camera)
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
