import {WebGPURenderer,MeshStandardNodeMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createPlantGeometry,createSurfaceField,getSurfaceData} from 'weedsjs/geometry'
import {waterRocks,fractureData} from 'geolojs'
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
// Erosion cuts back the plan line at the same stations that lower the
// hydraulic sill. Leave narrow shoulders at the two banks.
const cuts=[[-1.58,.17,.105],[-.96,.29,.135],[-.18,.15,.087],[.43,.31,.149],[1.19,.28,.138],[1.65,.145,.084]]
function incision(x){
  let depth=0
  for(const [center,width,drop] of cuts){
    const u=(x-center)/width
    depth+=drop*Math.exp(-u*u)
  }
  return depth
}
const spill=createSpillway({centre:0,width:4.2,start:0,stage:3.25,
  lip:x=>.083*Math.sin(4.3*x)+.045*Math.sin(11*x)-.76*incision(x),
  sill:x=>3.094+.062*Math.sin(7.7*x)+.032*Math.cos(16*x)-incision(x)
    +.101*Math.exp(-(((x+.56)/.15)**2))-.065*Math.exp(-(((x-.87)/.22)**2))
    +.21*Math.min(1,Math.max(0,(Math.abs(x)-1.55)/.54))**2})
const stones=[[-.54,3.1,-1.2,.39,.5,.5],[.84,3.04,-.64,.31,.38,.38]]
// Sample the same stone triangles that meet the water in the image.
const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
// Both builders return indexed cells. Preserve the joints of each range,
// including duplicated vertices on the two sides of a fracture.
const site=place=>waterRocks({place,seed:463,lod:'mid'}).site.cells[0]
const gorge=site('gorge'),shore=site('coast')
const cobbles=shore.ranges.filter(r=>r.id.startsWith('pocket/')).sort((a,b)=>b.vertices-a.vertices)
function section(cell,id){
  const r=typeof id==='string'?cell.ranges.find(r=>r.id===id):id
  const g=new BufferGeometry()
  const xyz=cell.positions.slice(3*r.vertex,3*(r.vertex+r.vertices))
  g.setAttribute('position',new BufferAttribute(xyz,3))
  // Keep the original material coordinates when a slab is moved.
  const source=cell.rockPositions??cell.positions
  g.setAttribute('strata',new BufferAttribute(source.slice(3*r.vertex,3*(r.vertex+r.vertices)),3))
  let indices=cell.indices.slice(r.start,r.start+r.count).map(i=>i-r.vertex)
  // The study continues far beyond the cameras and the shadow map.
  if(cell===gorge&&id==='face'){
    let count=0
    for(let k=0;k<indices.length;k+=3){
      const a=indices[k],b=indices[k+1],c=indices[k+2]
      if(Math.min(xyz[3*a+2],xyz[3*b+2],xyz[3*c+2])>36)continue
      indices[count++]=a;indices[count++]=b;indices[count++]=c
    }
    indices=indices.subarray(0,count)
  }
  g.setIndex(new BufferAttribute(indices,1))
  g.computeVertexNormals()
  return g
}
function fit(g,x,y,z,a,b,c){
  g.center()
  const size=g.boundingBox.getSize(new Vector3())
  return g.scale(2*a/size.x,2*b/size.y,2*c/size.z).translate(x,y,z)
}
const pebble=(i,...bounds)=>fit(section(shore,cobbles[i]).rotateY(i*2.39),...bounds)
// Bisect each shared edge once. Interpolate the two tangent planes
// at its midpoint so the outline rounds too. Keep the source bedding.
function worn(g){
  const pos=g.attributes.position,n=g.attributes.normal
  const xyz=Array.from(pos.array),rock=Array.from(g.attributes.strata.array)
  const edges=new Map(),index=[]
  const a=new Vector3(),b=new Vector3(),delta=new Vector3(),start=new Vector3()
  function midpoint(i,j){
    const key=Math.min(i,j)*pos.count+Math.max(i,j)
    if(edges.has(key))return edges.get(key)
    const m=xyz.length/3
    edges.set(key,m)
    a.fromBufferAttribute(n,i)
    b.fromBufferAttribute(n,j)
    delta.fromBufferAttribute(pos,j).sub(start.fromBufferAttribute(pos,i))
    a.multiplyScalar(-.125*a.dot(delta))
    b.multiplyScalar(.125*b.dot(delta))
    for(let k=0;k<3;k++){
      xyz.push(.5*(xyz[3*i+k]+xyz[3*j+k])+a.getComponent(k)+b.getComponent(k))
      rock.push(.5*(rock[3*i+k]+rock[3*j+k]))
    }
    return m
  }
  const ids=g.index.array
  for(let k=0;k<ids.length;k+=3){
    const i=ids[k],j=ids[k+1],l=ids[k+2]
    const u=midpoint(i,j),v=midpoint(j,l),w=midpoint(l,i)
    index.push(i,u,w,u,j,v,w,v,l,u,v,w)
  }
  const result=new BufferGeometry().setIndex(index)
  result.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3))
  result.setAttribute('strata',new BufferAttribute(new Float32Array(rock),3))
  result.computeVertexNormals()
  g.dispose()
  return result
}
const obstacles=stones.map((bounds,i)=>new Mesh(worn(worn(pebble(i?9:10,...bounds)))))
// The high teeth are local to the crest. Carrying them up the full
// reach creates lengthwise dry strips through the shallows.
function channel(x,z){
  const u=Math.min(1,Math.max(0,(spill.lipZ(x)-z)/.58))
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
  let moss=(1.-smoothstep(1.91,2.52,abs(p.x)))*damp*apron*(.32+.68*apron)*smoothstep(.72,1.17,a+.49*n.y+.15*grainy+.32*apron);
  let base=vec3f(.146,.141,.129)*(.16+a*.57+.49*grainy);
  return mix(base,vec3f(.051,.101,.017)*a,moss)*(.63+.37*smoothstep(.0,1.4,p.y));
}
`)
const stone=new MeshStandardNodeMaterial({side:DoubleSide})
const tones=vec4(grain(3.13),grain(11.9),grain(43.7),grain(167.3))
stone.colorNode=mineral(positionWorld,normalWorld,tones)
const wet=wgslFn(`
fn moisture(p:vec3f,streak:f32)->f32{
  let d=length((p-vec3f(0.,.42,.84))*vec3f(.37,.52,.56));
  let spray=1.-smoothstep(.58,1.34,d);
  let rim=1.-smoothstep(3.321,3.373,p.y+.075*(streak-.5)+.031*p.z);
  let upper=rim*smoothstep(2.84,3.18,p.y)*(1.-smoothstep(.02,.23,p.z));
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
const strata=attribute('strata','vec3')
const relief=texture(cracks,strata.xy.add(strata.z.mul(.69)).mul(.38))
const seams=wgslFn(`
fn bedding(p:vec3f,rough:f32,chips:f32)->f32{
  let depth=dot(p,vec3f(-.061,1.14,.017));
  let h=depth+.27*sin(1.7*depth)+.35*rough+.06*chips;
  let fracture=.56+.44*sin(17.2*floor(h)+p.x+.73*p.z);
  let seam=abs(fract(h)-.5);
  let shallow=abs(fract(h*3.17+.18*rough)-.5);
  return (1.-smoothstep(.0,.089,seam))*fracture*smoothstep(.15,.55,rough)*(.25+.75*chips)+
    .16*(1.-smoothstep(.0,.11,shallow))*rough;
}`)(strata,tones.x,grain(27.5))
stone.colorNode=stone.colorNode.mul(seams.mul(-.61).add(1))
stone.colorNode=stone.colorNode.mul(relief.r.mul(-.69).add(1).add(relief.g.mul(.34)))
stone.normalNode=bumpMap(relief.g.sub(relief.r).sub(seams).add(grain(57).mul(.52)),wet.mul(-.28).add(.41))
const blocks=[],tufts=[],shelves=[]
const walls=section(gorge,'face').scale(.399,.275,.52).translate(0,0,-5.3)
const backing=section(shore,'face').scale(.24,.17,.22).translate(0,-.8,-2.12)
const floor=new PlaneGeometry(32,28).rotateX(-Math.PI/2).translate(0,-.7,1.9)
floor.deleteAttribute('uv')
floor.setAttribute('strata',floor.attributes.position.clone())
const farWall=section(shore,'face').scale(.23,.24,.31).rotateY(Math.PI).translate(0,-.81,8.48)
blocks.push(walls,backing,floor,farWall)
const banks=[]
function bank(index,...bounds){
  const g=pebble(index,...bounds)
  blocks.push(g)
  banks.push(new Mesh(g,stone))
}
function grow(g,serial){
  const carpet=createSurfaceField({geometry:g,spacing:.055,seed:337+serial,species:'cushionMoss',
    coverage:.46,habitatAt:(x,y,z,n)=>({density:n.y>.19&&y>.31&&Math.abs(x)>1.59&&Math.abs(x)<2.13?.72:0,moisture:.79})})
  const data=getSurfaceData(carpet,{lod:'mid'})
  const {position,root}=data.attributes
  for(let i=0;i<position.length;i++)position[i]=root[i]+.47*(position[i]-root[i])
  const patch=new BufferGeometry().setIndex(new BufferAttribute(data.index,1))
  for(const key of ['position','normal','color','layer'])
    patch.setAttribute(key,new BufferAttribute(data.attributes[key],key==='layer'?4:3))
  if(data.index.length)tufts.push(patch)
}
const ledge=new PlaneGeometry(4.8,3.8,144,72)
ledge.rotateX(-Math.PI/2)
const positions=ledge.attributes.position
for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i)-1.9
  positions.setXYZ(i,x,channel(x,z+spill.lipZ(x))-.014,z+spill.lipZ(x))
}
ledge.computeVertexNormals()
const face=new PlaneGeometry(4.2,3.6,112,9)
const wall=face.attributes.position
for(let i=0;i<wall.count;i++){
  const x=wall.getX(i)
  const h=1.8-wall.getY(i)
  // Start flush with the bed. Recess the fractured face below the
  // launch so no projection intrudes into the computed free flight.
  const wear=(1-Math.exp(-h*4))*(.15+.069*Math.sin(5*x+3*h)+.047*Math.cos(11*x-h))
  wall.setXYZ(i,x,spill.crest(x)-.012-h,spill.lipZ(x)-.003-wear)
}
face.computeVertexNormals()
face.setAttribute('strata',wall.clone())
// A granular bed stays visible through the shallow upper reach.
const gravel=new MeshStandardNodeMaterial({roughness:.72})
gravel.colorNode=wgslFn(`
fn floorColor(tones:vec4f)->vec3f{
  let hue=dot(tones,vec4f(.41,.19,.3,.1));
  let base=mix(vec3f(.041,.032,.014),vec3f(.155,.119,.052),smoothstep(.2,.83,hue));
  return base*(.59+.69*tones.z+.17*tones.w);
}`)(tones)
scene.add(new Mesh(ledge,gravel),new Mesh(face,stone))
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
  const slab=fit(section(gorge,'slab/'+side).rotateY(Math.PI/2),side*1.72,1.14-side*.07,.97,.66,.21,.61)
  shelves.push(new Mesh(slab,stone))
  blocks.push(slab)
  grow(slab,side)
  const foot=fit(section(gorge,'slab/'+side).rotateY(1.59),side*1.98,.37,.71,.81,.8,.69)
  banks.push(new Mesh(foot,stone))
  blocks.push(foot)
  for(let i=0;i<8;i++){
    const scale=.34+.14*Math.cos(i*3+side)
    bank(12+i*2+(side+1)/2,side*(2.08+.085*Math.sin(5*i)),.017,i*.58,scale,.22+scale*.35,.49)
  }
  // A staggered bank supports the lip without a vertical cut face.
  for(let j=0;j<3;j++){
    const spur=worn(pebble(48+3*side+j,side*(2.44+.18*Math.sin(side+2*j)),
      1.52+.74*j+.076*side,.18-.18*j-.12*side,.78+.068*side,.79-.085*j,.91))
    blocks.push(spur)
    obstacles.push(new Mesh(spur,stone))
  }
}
// Screen the upstream limit and the far bank.
blocks.push(pebble(3,-.89,3.22,-3.04,1.44,.59,.48),pebble(4,.96,3.28,-3.18,1.13,.77,.62))
for(let j=-4;j<=4;j++)bank(41+j,j*.59,.01,5.63,.65,.38,.55)
function basinBed(x,z){
  if(Math.abs(x)<1.16&&z<5.05)return -.7
  ray.ray.origin.set(x,1.29,z)
  return Math.max(-.7,ray.intersectObjects(banks,false)[0]?.point.y??-.7)
}
// Sample only the existing contact surfaces at startup. A running
// envelope lets a stream bridge a recess without passing through stone.
const faces=[]
for(const block of blocks){
  block.computeBoundingBox()
  if(block===walls||block===backing||block===farWall)continue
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
  let top=0,front=0,rim=0
  for(let j=0;j<=39;j++){
    const z=.31+j*.035
    // Retain the last wet elevation separately from the top of the slab.
    ray.ray.origin.set(x,2,z)
    const hit=ray.intersectObjects(shelves,false)[0]
    if(!hit)continue
    top=Math.max(top,hit.point.y)
    rim=hit.point.y
    front=z
  }
  if(front>.65)ledges.push({left:x-.49*pitch,right:x+.49*pitch,top:top+.009,rim:rim+.009,front:front+.014,profile})
}
const fall=await createCoupledCascade({renderer,spill,quality:params.get('quality')||'high',bed:basinBed,riverBed,
  ledges,
  inflow:t=>.84+.37*Math.sin(t*2.7)})
if(!fall.object)throw Error('This capture requires WebGPU')
scene.add(fall.object)
// Below the shallow reach blend the submerged part of the stones into
// the same gravel as the bed, instead of exposing a cut material edge.
const submerged=positionWorld.y.smoothstep(3.042,3.157).oneMinus()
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
if(tufts.length)scene.add(new Mesh(mergeGeometries(tufts),moss))
for(const g of tufts)g.dispose()
// Locate exposed crevices on the actual bank, keeping the roots embedded.
const fronds=[],wind=uniform(0)
for(const side of [-1,1]){
  const cracks=[]
  ray.ray.direction.set(side,0,0)
  function distance(y,z){
    ray.ray.origin.set(side*1.48,y,z)
    return ray.intersectObject(canyon,false)[0]?.distance??Infinity
  }
  for(let i=0;i<25;i++){
    const z=.23+(i%5)*.51+.08*Math.cos(i*17+side)
    const y=.42+Math.floor(i/5)*.39+.14*Math.sin(i+side)
    const d=distance(y,z)
    if(d>1.16)continue
    const ledge=d-distance(y-.13,z)
    const joint=d-Math.min(distance(y+.13,z),distance(y,z+.12))
    if(ledge>.012&&joint>.009)cracks.push({x:side*(1.48+d),y,z,score:Math.min(ledge,joint)})
  }
  cracks.sort((a,b)=>b.score-a.score)
  for(const [i,root] of cracks.slice(0,3).entries()){
    const g=createPlantGeometry('ostrichFern',{variant:(i+1+side)%3,lod:'stand'})
    const size=.16+.18*Math.cos(4.3*root.z+root.y)**2
    g.scale(size,size,size).rotateY(7*root.y+2.35*root.z).rotateZ(side*(.21+.34*i))
    const pos=g.attributes.position,weight=new Float32Array(pos.count)
    for(let k=0;k<weight.length;k++)
      weight[k]=Math.min(1,Math.hypot(pos.getX(k),pos.getY(k),pos.getZ(k))/.34)**2
    g.setAttribute('flex',new BufferAttribute(weight,1))
    fronds.push(g.translate(root.x+side*.009,root.y-.008,root.z))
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
