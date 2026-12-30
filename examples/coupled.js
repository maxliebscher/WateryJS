import {WebGPURenderer,MeshStandardNodeMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createPlantGeometry,createSurfaceField,getSurfaceData} from 'weedsjs/geometry'
import {piece,fractureData,outcrop} from 'geolojs'
import {geometry} from 'geolojs/three'
import {uniform,attribute,positionLocal,texture,texture3D,vec3,vec4,bumpMap,positionWorld,normalWorld,wgslFn,positionWorldDirection} from 'three/tsl'
import {Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,Mesh,
  DoubleSide,BufferGeometry,BufferAttribute,DataTexture,Data3DTexture,LinearFilter,RepeatWrapping,RedFormat,PlaneGeometry,Raycaster,Vector3} from 'three'
import {filmPass} from './coupled-pass.js'
import {createSpillway} from '../src/plunge.js'
import {createCoupledCascade} from '../src/coupled.js'

const params=new URLSearchParams(location.search)
const renderer=new WebGPURenderer({antialias:false})
const w=Number(params.get('width'))||1920
renderer.setSize(w,w*9/16)
document.body.append(renderer.domElement)
const scene=new Scene(),camera=new PerspectiveCamera(49,16/9,.02,60)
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
  // Flare the buried foot into the gravel. The same vertices are
  // raycast by the flow solver and rasterized through the shallow film.
  const v=g.attributes.position
  for(let j=0;j<v.count;j++){
    const depth=Math.max(0,Math.min(.31,3.32-y-v.getY(j)))
    const apron=depth*depth*3.7
    v.setX(j,v.getX(j)*(1+apron/a))
    v.setZ(j,v.getZ(j)*(1+apron/c))
  }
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
await renderer.init()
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
// Sample a volume on the sky dome to avoid seams and latitude bands.
const skyOctave=f=>texture3D(volume,positionWorldDirection.mul(f/64)).r
scene.backgroundNode=wgslFn(`
fn evening(d:vec3f,c:vec4f)->vec3f{
  let light=normalize(vec3f(-1.32,.82,.59));
  // Valley walls frame directions just below horizontal at the crest.
  // Keep the distant haze and cloud bank continuous through that horizon.
  let mu=clamp(dot(d,light),-1.,1.);
  // Single scattering in a finite atmospheric layer. The optical
  // thickness of the molecular term varies as wavelength to the -4.
  let height=max(.0,d.y+.13);
  let path=inverseSqrt(.008+height*height);
  let molecular=.094*pow(vec3f(550.)/vec3f(670.,550.,455.),vec3f(4.));
  let aerosol=vec3f(.047);
  let extinction=molecular+aerosol;
  let g=.74;
  let phase=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
  let source=molecular*(.75+.75*mu*mu)+aerosol*phase;
  let direct=exp(-extinction/light.y);
  let sky=.7*direct*(1.-exp(-extinction*path))*source/extinction+vec3f(.064,.087,.11);
  let mass=dot(c,vec4f(.48,.29,.16,.07));
  let vapor=smoothstep(.39,.64,mass);
  let silver=smoothstep(.4,.61,mass)*(1.-smoothstep(.51,.68,mass));
  let cloud=mix(vec3f(.254,.292,.355),vec3f(.97,.83,.68),
    clamp(.28+.62*silver+.34*(c.y-.5)+.22*mu,0.,1.));
  return mix(sky,cloud,vapor);
}`)(positionWorldDirection,vec4(skyOctave(9.7),skyOctave(23.6),skyOctave(55.3),skyOctave(127.7)))
const mineral=wgslFn(`
fn cliff(p:vec3f,n:vec3f,tones:vec4f)->vec3f{
  let a=dot(tones,vec4f(1.,.45,.22,.13));
  let grainy=tones.w;
  let damp=1.-smoothstep(.76,2.44,abs(p.z-.6)+.28*abs(p.y-1.5));
  let apron=1.-smoothstep(.25,1.18,abs(p.y-.68+.53*(tones.x-.5)));
  let moss=damp*apron*(.32+.68*apron)*smoothstep(.72,1.17,a+.49*n.y+.15*grainy+.32*apron);
  let base=vec3f(.146,.141,.129)*(.16+a*.57+.49*grainy);
  return mix(base,vec3f(.051,.101,.017)*a,moss)*(.63+.37*smoothstep(.0,1.4,p.y));
}
`)
const stone=new MeshStandardNodeMaterial()
const tones=vec4(grain(3.13),grain(11.9),grain(43.7),grain(167.3))
stone.colorNode=mineral(positionWorld,normalWorld,tones)
const wet=wgslFn(`
fn moisture(p:vec3f,streak:f32)->f32{
  let d=length((p-vec3f(0.,.42,.84))*vec3f(.37,.52,.56));
  let spray=1.-smoothstep(.58,1.34,d);
  let rim=1.-smoothstep(3.29,3.35,p.y+.068*(streak-.5));
  let upper=rim*smoothstep(2.84,3.06,p.y)*(1.-smoothstep(.02,.23,p.z));
  let seep=1.-smoothstep(.31,.41,p.y-.29*streak-.57*spray);
  let film=(1.-smoothstep(1.43,2.24,abs(p.x)+.21*streak))*
    (1.-smoothstep(.72,1.58,abs(p.z-.47)))*(1.-smoothstep(2.84,3.28,p.y));
  return max(film,max(upper,max(seep,spray*(.45+.55*streak))));
}`)(positionWorld,texture3D(volume,positionWorld.mul(vec3(.144,.019,.117))).r.mul(.7).add(grain(31).mul(.3)))
// Broad glints on rough fractured faces, tight reflections on wet planes.
// Vertical faces drain in rivulets. Their unresolved slopes broaden
// the solar lobe, while a continuous film stays glossy on top.
const draining=normalWorld.y.smoothstep(.35,.91).oneMinus()
  .mul(positionWorld.y.smoothstep(1.38,1.9).oneMinus())
stone.roughnessNode=wet.mul(-.61).add(.88).max(draining.mul(.74))
stone.colorNode=stone.colorNode.mul(wet.mul(-.69).add(1))
// The same fracture field cuts the colour and perturbs the reflected light.
const cracks=new DataTexture(fractureData(512,517),512,512)
cracks.wrapS=cracks.wrapT=RepeatWrapping
cracks.minFilter=cracks.magFilter=LinearFilter
cracks.needsUpdate=true
const relief=texture(cracks,positionWorld.xy.add(positionWorld.z.mul(.69)).mul(.64))
const seams=wgslFn(`
fn bedding(p:vec3f,rough:f32,chips:f32)->f32{
  let depth=dot(p,vec3f(.53,3.8,-.81));
  let h=depth+.27*sin(1.7*depth)+.35*rough+.06*chips;
  let fracture=.56+.44*sin(17.2*floor(h)+p.x+.73*p.z);
  let seam=abs(fract(h)-.5);
  let shallow=abs(fract(h*3.17+.18*rough)-.5);
  return (1.-smoothstep(.0,.089,seam))*fracture*smoothstep(.15,.55,rough)*(.25+.75*chips)+
    .16*(1.-smoothstep(.0,.11,shallow))*rough;
}`)(positionWorld,tones.x,grain(27.5))
stone.colorNode=stone.colorNode.mul(seams.mul(-.61).add(1))
stone.colorNode=stone.colorNode.mul(relief.r.mul(-.69).add(1).add(relief.g.mul(.34)))
stone.normalNode=bumpMap(relief.g.sub(relief.r).sub(seams).add(grain(57).mul(.52)),wet.mul(-.64).add(.89))
const blocks=[],tufts=[],shelves=[]
let serial=0
function rock(x,y,z,a,b,c,round=false){
  const bank=Math.abs(x)>1.65 && z>=-.1 && z<2.8 && y<3.6
  const segments=bank?32:a<.45||z<-.5||z>3.1||y>3.6?16:24
  const g=geometry(piece({rock:'basalt',kind:round?'boulder':'slab',seed:369+serial++,size:[2*a,2*b,2*c],lod:'near',weathering:.32,segments}))
  const vertices=g.attributes.position
  for(let i=0;i<vertices.count;i++){
    const u=vertices.getX(i),v=vertices.getY(i),w=vertices.getZ(i)
    const cut=.041*Math.sin(7*u+4*w+v+serial)*Math.cos(3*v+5*w-u)+.012*Math.cos(23*w+21*u-19*v+serial)
    const q=13*u+21*w+9*v+serial
    const split=Math.abs(Math.sin(q+1.6*Math.cos(12*v-7*w)))
    const ledge=cut+(bank ? .27:1)*(.029*(split-.6)-.038*Math.exp(-19*split))
    // Cut into both exposed faces at bedding joints.
    const h=.53*(x+u)+3.8*(y+v)-.81*(z+w)+.04*Math.sin(13*u+17*w)
    const layer=h+.27*Math.sin(1.7*h)+.17
    const notch=round?0:(bank ? .024 : .059)*Math.exp(-9*Math.abs(layer-Math.floor(layer)-.5))
    vertices.setXYZ(i,u+ledge-Math.tanh(7*u)*notch,v+cut*.48,w+ledge-Math.tanh(7*w)*notch)
  }
  if(bank){
    // Smooth only short edges. The large bedding breaks keep their form.
    const index=g.index.array,sum=new Float32Array(4*vertices.count)
    for(let i=0;i<index.length;i++){
      const k=index[i],other=index[i%3===2?i-2:i+1]
      sum[4*k]+=vertices.getX(other)
      sum[4*k+1]+=vertices.getY(other)
      sum[4*k+2]+=vertices.getZ(other)
      sum[4*k+3]++
    }
    for(let i=0;i<vertices.count;i++){
      const count=sum[4*i+3]
      if(!count)continue
      for(let j=0;j<3;j++){
        const d=sum[4*i+j]/count-vertices.array[3*i+j]
        vertices.array[3*i+j]+=.57*Math.max(-.057,Math.min(.057,d))
      }
    }
  }
  g.computeVertexNormals()
  blocks.push(g.translate(x,y,z))
  if(y>.05&&y<1.6&&z>.25&&z<2.5&&Math.abs(x)>1.5&&Math.abs(x)<2.35){
    const carpet=createSurfaceField({geometry:g,spacing:.055,seed:337+serial,species:'cushionMoss',
      coverage:.62,habitatAt:(x,y,z,n)=>({density:n.y>.19&&y>.31&&Math.abs(x)>1.59?.83:.015,moisture:.79})})
    const data=getSurfaceData(carpet,{lod:'mid'})
    const {position,root}=data.attributes
    for(let i=0;i<position.length;i++)position[i]=root[i]+.47*(position[i]-root[i])
    const patch=new BufferGeometry().setIndex(new BufferAttribute(data.index,1))
    for(const key of ['position','normal','color','layer'])
      patch.setAttribute(key,new BufferAttribute(data.attributes[key],key==='layer'?4:3))
    tufts.push(patch)
  }
}
rock(0,-1.1,1,7,.4,7)
rock(0,.68,-1.8,2.6,1.42,1.52)
for(let j=-5;j<=5;j++)rock(j*.57,.04,5.64,.71,.3+.2*Math.cos(j*11),.56,true)
const ledge=new PlaneGeometry(4.8,3.8,144,72)
ledge.rotateX(-Math.PI/2)
const positions=ledge.attributes.position
for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i)-1.9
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
}`)(tones)
scene.add(new Mesh(ledge,gravel),new Mesh(face,stone))
for(let j=0;j<6;j++)for(let i=-3;i<=3;i++)
  rock(i*.73+.19*Math.sin(j*4),.28+j*.436,-.41,.63,.36,.48+.14*Math.sin(i*9+j))
// Match the gravel normal at the buried intersection. Blending albedo
// alone leaves a sharp line where a steep boulder meets a sunlit bed.
for(const obstacle of obstacles){
  const {position,normal}=obstacle.geometry.attributes
  const n=new Vector3(),slope=new Vector3()
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),h=position.getY(i)-channel(x,z)
    if(h>.15)continue
    slope.set(channel(x-.01,z)-channel(x+.01,z),.02,channel(x,z-.01)-channel(x,z+.01)).normalize()
    const f=Math.max(0,h/.15)
    n.fromBufferAttribute(normal,i).lerp(slope,1-f*f*(3-2*f)).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  blocks.push(obstacle.geometry)
  obstacle.material.dispose()
}
for(const side of [-1,1]){
  for(let i=-4;i<5;i++)for(let j=0;j<5;j++){
    const slope=3.05-i*.69+j*.17
    rock(side*(2.83+.23*Math.cos(i*7+j)),j*slope*.24,i*.86,.93,.21+slope*.16,.98)
  }
  for(let i=0;i<9;i++){
    const scale=.18+.19*Math.sin(i*17)**2
    rock(side*(2.18+.28*Math.sin(i*7)),.15+.09*Math.sin(i*5),i*.36,scale,.17,scale*.86,true)
  }
  // Match a detached block to its own cut face. Open the joint toward
  // the stream without moving the procedural boulders at the crest.
  const wall=outcrop({rock:'granite',form:'wall',cut:true,lod:'mid',seed:574,
    detach:{source:[0,1.8,1.15],size:[1.4,1.4,1.7]}})
  for(const part of [wall,wall.detached]){
    const g=geometry(part)
    if(part===wall.detached)g.rotateX(.067).translate(.046,-.093,.24)
    g.scale(.39,.73,.46).rotateY(-side*1.63).rotateZ(side*.072)
      .translate(side*2.88,.17,2.52)
    g.computeVertexNormals()
    blocks.push(g)
  }
  rock(side*1.96,.084,2.29,.34,.23,.49,true)
  rock(side*1.91,.042,1.08,.44,.28,.61,true)
  rock(side*1.89,3.23,-.16,.47,.42,.49,true)
  rock(side*2.08,3.04,-.96,.51,.56,1.31)
  rock(side*2.08,3.07,-2.14,.42,.48,1.12,true)
  rock(side*1.78,1.13-side*.07,.72,.65,.24,.62)
  shelves.push(new Mesh(blocks.at(-1),stone))
  rock(side*1.51,.46,.46,.52,.33,.65,true)
}
// Screen the upstream end and the far corner of the crest from grazing views.
rock(-1.88,3.18,-.34,.62,.49,.59)
rock(-.89,3.22,-3.04,1.44,.59,.48)
rock(.96,3.28,-3.18,1.13,.77,.62)
for(let j=-4;j<=4;j++)rock(j*1.5,.8,7.2,1.41,2.18+.58*Math.cos(j*2.7),1.18)
// Back the undercut shelf. Otherwise the horizontal slot exposes a
// rectangular strip of spray through the front face from water level.
rock(1.59,.795,.68,.53,.26,.40)
// Sample only the existing contact surfaces at startup. A running
// envelope lets a stream bridge a recess without passing through stone.
const faces=[]
for(const block of blocks){
  block.computeBoundingBox()
  const b=block.boundingBox
  if(b.max.z>.6&&b.min.z<1.7&&b.min.y<1.7&&b.max.y>.12)faces.push(new Mesh(block,stone))
}
const probe=new Raycaster(new Vector3(),new Vector3(0,0,-1),0,1.18)
function profile(x,y){
  probe.ray.origin.set(x,y,1.76)
  return probe.intersectObjects(faces,false)[0]?.point.z??.6
}
// Follow the cross-section of the actual shelf under each launch
// lane. Keep the probes local so a far bank cannot pull the jet forward.
const ledges=[]
const lanes=Math.ceil(spill.width/.075-1e-8),pitch=spill.width/lanes
for(let i=0;i<lanes;i++){
  const x=spill.centre+(i+.5)*pitch-spill.width/2
  if(Math.abs(x)<.94)continue
  let top=0,front=0
  for(let j=0;j<=32;j++){
    const z=.31+j*.035
    // Include a half-cell footprint where a lane straddles the rock.
    ray.ray.origin.set(x+Math.sign(x)*.48*pitch,2,z)
    const hit=ray.intersectObjects(shelves,false)[0]
    if(!hit)continue
    top=Math.max(top,hit.point.y)
    front=z
  }
  if(front>.65)ledges.push({left:x-.49*pitch,right:x+.49*pitch,top:top+.032,front:front+.045,profile})
}
const fall=await createCoupledCascade({renderer,spill,quality:params.get('quality')||'high',bed:()=>-.7,riverBed,
  ledges,
  inflow:t=>.84+.37*Math.sin(t*2.7)})
if(!fall.object)throw Error('This capture requires WebGPU')
scene.add(fall.object)
// Below the shallow reach blend the submerged part of the stones into
// the same gravel as the bed, instead of exposing a cut material edge.
const submerged=positionWorld.y.smoothstep(3.069,3.225).oneMinus()
  .mul(positionWorld.y.smoothstep(2.92,3.01))
  .mul(positionWorld.z.smoothstep(-.19,.04).oneMinus())
  .mul(positionWorld.x.abs().smoothstep(1.76,2.1).oneMinus())
stone.roughnessNode=submerged.mix(stone.roughnessNode,.72)
stone.colorNode=submerged.mix(stone.colorNode,gravel.colorNode)
const canyon=new Mesh(mergeGeometries(blocks),stone)
scene.add(canyon)
const moss=new MeshStandardNodeMaterial({vertexColors:true,alphaTest:.35,color:0x87988a,roughness:.92})
moss.opacityNode=attribute('layer','vec4').x.mul(grain(125).mul(.57).add(.64))
moss.normalNode=bumpMap(grain(171),.29)
scene.add(new Mesh(mergeGeometries(tufts),moss))
for(const g of tufts)g.dispose()
// Locate exposed crevices on the actual bank, keeping the roots embedded.
const fronds=[],wind=uniform(0)
for(const side of [-1,1])for(let i=0;i<11;i++){
  const z=.23+i*.259+.113*Math.cos(i*17+side)
  ray.ray.origin.set(side*1.35,1.37+.74*Math.sin(i*2.7+side),z)
  ray.ray.direction.set(side,-.62,0).normalize()
  const contact=ray.intersectObject(canyon,false).find(hit=>hit.point.y>.12&&Math.abs(hit.point.x)>1.63)
  if(!contact)continue
  for(let j=0;j<3;j++){
    const g=createPlantGeometry('ostrichFern',{variant:(i+j)%3,lod:'stand'})
    const size=(.132+.162*Math.cos(i*1.71+side)**2)*(1-.18*j)
    g.scale(size,size,size).rotateY(7*i+2.35*j).rotateZ(side*(.33+.31*j))
    const pos=g.attributes.position,weight=new Float32Array(pos.count)
    for(let k=0;k<weight.length;k++)
      weight[k]=Math.min(1,Math.hypot(pos.getX(k),pos.getY(k),pos.getZ(k))/.34)**2
    g.setAttribute('flex',new BufferAttribute(weight,1))
    fronds.push(g.translate(contact.point.x+.035*side,contact.point.y-.03,z+.038*j))
  }
}
if(fronds.length){
  const leaves=new MeshStandardNodeMaterial({side:DoubleSide,vertexColors:true,color:0xb0b075,roughness:.7})
  leaves.positionNode=wgslFn(`
fn draft(p:vec3f,w:f32,t:f32)->vec3f{
  let gust=sin(4.1*t-3.*p.z+1.6*p.x)+.31*sin(11.*t-7.*p.z+p.y*8.);
  return p+w*gust*vec3f(.007*sign(p.x),-.008,.021);
}`)(positionLocal,attribute('flex','float'),wind)
  scene.add(new Mesh(mergeGeometries(fronds),leaves))
  for(const g of fronds)g.dispose()
}
for(const block of blocks)block.dispose()
const cameras={
  lip:[1.16,4.14,-1.54,-.05,3.15,-.29],
  side:[1.22,1.46,5.68,0,1.47,.65],
  pool:[-.81,.67,3.62,0,.47,.93]
}
const render=filmPass(renderer,scene,camera,fall.object,w,w*9/16,params.get('quality'),canyon,sun,fall.receiver)
function draw(t,name){
  const c=cameras[name]
  camera.position.set(c[0],c[1],c[2])
  camera.lookAt(c[3],c[4],c[5])
  wind.value=t
  fall.update(t,camera)
  render()
}
window.profile=async samples=>{
  const {benchmark}=await import('./coupled-timer.js')
  return benchmark(renderer,draw,samples,params.has('quick')?1:3,fall)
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
