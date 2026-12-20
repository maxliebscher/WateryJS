// Pack ice on the open sea: plates, leads, pancakes, brash and ridges. The
// picture is a function of time, `freeze` and `melt`; contact between floes is
// solved from the drift at that instant, so nothing has to be replayed.
import {BatchedMesh,BufferAttribute,BufferGeometry,Color,DoubleSide,DynamicDrawUsage,Group,InstancedBufferAttribute,InstancedMesh,Matrix4,
  MeshBasicMaterial,OrthographicCamera,Scene} from 'three'
import {mulberry32} from '../offshore/random.js'
import {createNoise,ease,floeSolid,floeTop,looseIce,partition} from './floes.js'
import {heaveAt,packHeave,packInside} from './pack-field.js'
import {seaTransport} from '../offshore/ocean-shader.js'
import {shaderPair} from '../offshore/dialect.js'

const TAU=Math.PI*2
const clamp=(x,a,b)=>x<a?a:x>b?b:x
const mix=(a,b,t)=>a+(b-a)*t
const unit=v=>Number.isFinite(v)&&v>=0&&v<=1

function solid(position,ice,index){
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(position),3))
  g.setAttribute('ice',new BufferAttribute(new Float32Array(ice),4))
  if(index)g.setIndex(index)
  g.computeVertexNormals()
  return g
}
// Rounds of soft ice that rubbed against each other until their rims stood up.
function pancake(seed,outline){
  const random=mulberry32(seed),M=32,p=[],ice=[],index=[]
  const lobes=[random()*TAU,random()*TAU,random()*TAU]
  // Only rubbed sections roll up. Between them the edge falls away, so a
  // passing wave can flood the centre without leaving a ring in mid-water.
  const rings=[[.48,.058,.39],[.73,.054,.53],[.87,.047,.75],[.96,.028,.7],[1,-.005,.24],[.97,-.074,0],[.70,-.21,0]]
  p.push(0,.061,0);ice.push(.54,.16,.34,.31)
  for(let k=1;k<=rings.length;k++)for(let i=0;i<M;i++){
    const [r,y,snow]=rings[k-1]
    const a=i/M*TAU,w=1+.12*Math.sin(2*a+lobes[0])+.08*Math.sin(3*a+lobes[1])+.045*Math.sin(7*a+lobes[2])
    const scrape=ease(.1,1,.46+.43*Math.sin(2*a+lobes[1])+.26*Math.cos(5*a+lobes[2])+.16*Math.sin(9*a+lobes[0]))
    const lip=k===3||k===4?.057:k===2||k===5?.016:0
    p.push(Math.cos(a)*r*w,y+lip*scrape,Math.sin(a)*r*w)
    if(k===5&&i%2===0)outline.push(Math.cos(a)*r*w,Math.sin(a)*r*w)
    ice.push(.54,k>2&&k<6?.24:.16,snow*mix(1,.51+.6*scrape,r),k>5?.8:.31)
    const b=(i+1)%M,n=1+(k-1)*M,o=n-M
    if(k===1)index.push(0,n+b,n+i)
    else index.push(o+i,o+b,n+i,o+b,n+b,n+i)
  }
  const keel=p.length/3,last=keel-M
  p.push(0,-.24,0);ice.push(.54,.16,0,.8)
  for(let i=0;i<M;i++)index.push(last+i,last+(i+1)%M,keel)
  return solid(p,ice,index)
}
// Brash shears through the thinner side of an inclined sheet. The chip,
// shoulder and keel share the same plane, even where one edge tapers out.
function shard(seed,tall=.5,snow=.6){
  const random=mulberry32(seed*7919),M=9+Math.floor(random()*3),p=[],ice=[]
  const skew=random()-.5,lean=random()*TAU,body=Math.max(.16,tall*.8)
  const A=[],B=[],C=[]
  for(let i=0;i<M;i++){
    const a=(i+.44*(random()-.5))/M*TAU,r=mix(.59,1.04,random())
    const z=.64*r*Math.sin(a),x=1.22*r*Math.cos(a)+skew*z
    const slope=.19*x-.14*z,h=.61+.27*Math.cos(a-lean)+.21*random()
    const at=(s,d)=>[x*s,tall*(slope*s+d*h),z*s]
    A.push(at(.61+.34*random(),.23+.24*random()))
    B.push(at(1,.025+.075*random()))
    C.push(at(.58+.32*random(),-.41-.21*random()))
  }
  const tri=(a,b,c,s,w)=>{p.push(...a,...b,...c);for(let i=0;i<3;i++)ice.push(body,w,s,.25)}
  const up=[0,.47*tall,0],down=[0,-.55*tall,0]
  for(let i=0;i<M;i++){
    const j=(i+1)%M
    tri(up,A[j],A[i],snow,.15)
    tri(A[i],A[j],B[i],snow*.5,.3);tri(A[j],B[j],B[i],snow*.5,.3)
    tri(B[i],B[j],C[i],0,.16);tri(B[j],C[j],C[i],0,.16)
    tri(down,C[i],C[j],0,.1)
  }
  return solid(p,ice)
}
// A peeled sheet riding up over a neighbouring floe. Its two fractured
// edges follow different paths. The upper one is scalloped by lost chips,
// exposing a narrow clear lip between the snow and the weathered underside.
function raft(seed){
  const random=mulberry32(seed),n=14,cols=[0,.063,.34,.68,.94,1],w=cols.length
  const p=[],ice=[],index=[],rim=[],offset=(n+1)*w
  const skew=random()-.5,ridge=.24+.54*random(),notch=.09+.17*random(),phase=TAU*random()
  const stations=Array.from({length:n+1},(_,i)=>{
    const t=i/n,s=Math.sin(Math.PI*t),dent=notch*(1-ease(.0,.13,Math.abs(t-ridge)))
    const a=-.09-(.28+.32*random())*s**.67+dent+.13*skew*(t-.5)
    const b=.06+(.21+.21*random())*s**.91
    return {a,b,t,x:1.9*(t-.5)+.036*(random()-.5),thickness:.063+.067*random(),chip:random()}
  })
  for(const top of [true,false])for(const [i,s] of stations.entries())for(const [j,v] of cols.entries()){
    const z=mix(s.a,s.b,v),x=s.x+z*skew
    const exposed=j===0||j===w-1||i===0||i===n
    const curl=.035*Math.cos(4*s.t+phase)-.065*z+.022*(s.chip-.5)
    const y=curl+s.thickness*(top?(exposed?.13:.54):-.48)+.011*(random()-.5)
    const snow=top&&!exposed?.5+.33*s.chip+.11*Math.cos(6*v+phase):0
    const id=p.length/3
    p.push(x,y,z);ice.push(.25+2.9*s.thickness,.13+.27*s.chip,snow,top?.16:.58)
    if(i&&j){
      const a=id-w-1,b=id-1,c=id-w
      if(top)index.push(a,c,b,b,c,id)
      else index.push(a,b,c,b,id,c)
    }
  }
  for(let i=0;i<=n;i++)rim.push(i*w)
  for(let j=1;j<w;j++)rim.push(n*w+j)
  for(let i=n-1;i>=0;i--)rim.push(i*w+w-1)
  for(let j=w-2;j>0;j--)rim.push(j)
  // Split normals at the fracture. Reuse positions on both lips exactly.
  for(let i=0;i<rim.length;i++){
    const a=rim[i],b=rim[(i+1)%rim.length],k=p.length/3
    for(const id of [a,b,a+offset,b+offset]){
      p.push(p[id*3],p[id*3+1],p[id*3+2]);ice.push(.38,.09,0,.37)
    }
    index.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  return solid(p,ice,index)
}
const code=sd=>clamp((sd+5)/8,0,1)
// Flat stand-ins for the map: height is the signed distance, so the depth test
// keeps the nearest floe and its data.
function stamp(points,halo,depth,shelf,inset=3,profile=null){
  const n=points.length/2,p=[],c=[],index=[]
  let last=0
  const put=(x,z,sd)=>{p.push(x,code(sd),z);c.push(code(sd),clamp(depth/4,0,1),clamp(shelf/2,0,1))}
  for(let i=0;i<n;i++){
    const x=points[2*i],z=points[2*i+1],h=(i+n-1)%n,j=(i+1)%n
    if(profile){depth=profile[2*i];shelf=profile[2*i+1]}
    let nx=points[2*j+1]-points[2*h+1],nz=points[2*h]-points[2*j]
    const l=Math.hypot(nx,nz)||1,r=Math.hypot(x,z)||1;nx/=l;nz/=l
    if(nx*x+nz*z<0){nx=-nx;nz=-nz}
    put(x+nx*halo,z+nz*halo,-halo)
    put(x,z,0)
    const rim=Math.min(inset,r*.8)
    // Young rounds and brash can wash under a swell. Exaggerating their
    // inradius would cut a rigid hole in the water over every small piece.
    put(x*(1-rim/r),z*(1-rim/r),rim)
    last=Math.max(last,rim)
  }
  put(0,0,last)
  for(let i=0;i<n;i++){
    const a=3*i,b=3*((i+1)%n)
    index.push(a,b,a+1,b,b+1,a+1,a+1,b+1,a+2,b+1,b+2,a+2,a+2,b+2,3*n)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(p),3))
  g.setAttribute('color',new BufferAttribute(new Float32Array(c),3))
  g.setIndex(index)
  return g
}
function batch(geometries,material,name){
  let v=0,i=0
  for(const g of geometries){v+=g.attributes.position.count;i+=g.index.count}
  // A 16 bit index would be widened by WebGPU after the first draw was planned.
  const mesh=new BatchedMesh(geometries.length,Math.max(v,65536),i,material)
  for(const g of geometries){mesh.addInstance(mesh.addGeometry(g));g.dispose()}
  mesh.name=name;mesh.sortObjects=false;mesh.frustumCulled=false
  return mesh
}

// The camera can look along a lead and see solid keels next to open water.
// A constant fog colour on the keels would reveal the distant edge of the
// pack. Borrow the sea's live uniforms and attenuate before tone mapping.
async function lightKeels(material,{sun,volume,time}){
  const path=shaderPair(`
fn iceWaterPath(rgb:vec3f,delta:vec3f,sun:vec4f,volume:vec4f,clock:vec4f)->vec3f{
  if(clock.z>=.0){return rgb;}
  let d:f32=max(length(delta),.001);
  let col:vec3f=seaTransport(delta/d,d,rgb,-clock.z,volume,sun);
  return mix(rgb,col,smoothstep(.0,.08,-clock.z));
}`,seaTransport)
  if(material.isNodeMaterial){
    const {positionWorld,cameraPosition,output,uniform,vec4,wgslFn}=await import('three/tsl')
    const tint=wgslFn(path.wgsl)(output.rgb,positionWorld.sub(cameraPosition),uniform(sun),uniform(volume),uniform(time))
    material.outputNode=vec4(tint,output.a)
  }else{
    const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-keels'
    material.onBeforeCompile=shader=>{
      compile(shader)
      Object.assign(shader.uniforms,{keelSun:{value:sun},keelVolume:{value:volume},keelTime:{value:time}})
      shader.fragmentShader='uniform vec4 keelSun,keelVolume,keelTime;\n'+path.glsl+'\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`outgoingLight=iceWaterPath(outgoingLight,-vViewPosition*mat3(viewMatrix),keelSun,keelVolume,keelTime);
  #include <opaque_fragment>`)
    }
  }
}

export async function createPackIce({renderer,sea,material,seed=6138,extent=[300,240],position=[0,0],
  concentration=.82,thickness=1.9,size=19,edge={},wind=[.85,-.53],pieces=1,swell=null}={}){
  if(!sea?.pack||!sea.probes)throw TypeError('Expected createOpenSea({ ice: true, physicsGrid: 64 })')
  const [width,depth]=extent
  if(![seed,width,depth,...position,concentration,thickness,size,...wind,pieces].every(Number.isFinite)||
    width<20||depth<20||width>1200||depth>1200||concentration<=0||concentration>1||
    thickness<=0||thickness>8||size<4||size>Math.min(width,depth)/3||pieces<0||pieces>3||!Math.hypot(...wind))
    throw RangeError('Invalid pack ice')
  // Mass answers late, so a swell overtops the rim that faces it. A wave seen
  // a little further along its way is that wave a moment ago, and needs no
  // second transform.
  const ahead=[0,0]
  if(swell){
    const l=9.81*swell.period/TAU*.4/Math.hypot(...swell.heading??[])
    if(!(l>0&&l<1e3)||swell.heading.length!==2)throw new RangeError('Invalid swell')
    ahead[0]=swell.heading[0]*l;ahead[1]=swell.heading[1]*l
  }
  const breeze=wind.map(v=>v/Math.hypot(...wind))
  // Direction into the ice, distance of its border from the origin.
  const border=edge?{heading:[0,-1],offset:-position[1]-depth/2+30,waviness:7,...edge}:{heading:[0,-1],offset:-1e6,waviness:0}
  const turn=Math.hypot(...border.heading)
  const {packRect,packEdge,packState}=sea.pack.uniforms,target=sea.pack.target
  const rim={x:border.heading[0]/turn,y:border.heading[1]/turn,z:border.offset,w:border.waviness}
  const plan=partition({seed,width,depth,x:position[0],z:position[1],size,edge:rim,concentration})
  const noise=createNoise(seed^991)
  const floes=plan.floes.map(f=>floeSolid(f,{thickness,noise,wind:breeze,detail:packInside(f.x,f.z,rim)<size*1.6?1.5:1}))
  if(!floes.length)throw RangeError('Pack ice extent holds no floe')
  // Nothing is claimed before the plan holds: a refused call leaves no trace.
  const own=!material
  if(own){
    const {createIceMaterial}=await import('./solid.js')
    material=await createIceMaterial({renderer,seed,leak:.24,frost:.21,wind:breeze,
      tint:[.115,.55,.68],depth:.81,cracks:.24,scale:2.05,sky:.57,crag:4.7})
    if(sea.pack.medium)await lightKeels(material,sea.pack.medium)
  }
  packEdge.set(rim.x,rim.y,rim.z,rim.w)
  const object=new Group(),flats=new Scene(),random=mulberry32(seed^0xB10C)
  object.name='Pack ice'
  flats.background=new Color(0,0,0)

  const plates=batch(floes.map(f=>{
    const g=new BufferGeometry(),s=f.states[0]
    g.setAttribute('position',new BufferAttribute(s.position.slice(),3))
    g.setAttribute('normal',new BufferAttribute(s.normal.slice(),3))
    g.setAttribute('ice',new BufferAttribute(s.ice.slice(),4))
    g.setIndex(new BufferAttribute(f.index,1))
    return g
  }),material,'Ice floes')
  plates.castShadow=plates.receiveShadow=true
  const chart=new MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:DoubleSide})
  const contour=s=>floes.map(f=>{
    const {radius:R,profile}=f.states[s],p=[]
    for(let i=0;i<f.segments;i++){const a=i/f.segments*TAU;p.push(Math.cos(a)*R[i],Math.sin(a)*R[i])}
    return stamp(p,5,f.draught,0,3,profile)
  })
  const outlines=batch(contour(0),chart,'Floe map')
  flats.add(outlines)

  const area=width*depth
  const rounds=looseIce(plan,{seed:seed^51,count:Math.round(Math.min(5200,area*.052)*pieces),radius:[.45,2.1],edge:packEdge,beyond:9})
  const chips=looseIce(plan,{seed:seed^52,count:Math.round(Math.min(2600,area*.034)*pieces),radius:[.10,.62],edge:packEdge,beyond:17,spread:1.15})
  // Rubble: old ridges across the largest plates, new ones along tight seams.
  const blocks=[]
  function heap(floe,x0,z0,x1,z1,height,grown){
    const f=floes[floe],l=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/l,uz=(z1-z0)/l,bend=(random()-.5)*l*.22,count=Math.round(l*(grown?2.6:2.9))
    for(let n=0;n<count;n++){
      const s=random(),q=(random()+random()-1),arch=Math.sin(Math.PI*s)**.45,w=height*1.5*arch
      const off=q*w+bend*Math.sin(Math.PI*s)+.5*noise(s*l/3+floe,3)
      const x=mix(x0,x1,s)-uz*off,z=mix(z0,z1,s)+ux*off
      const tall=height*arch*(1-Math.abs(q))*(.55+.6*Math.abs(noise(s*l/4,floe+.5)))
      const big=mix(.34,1.45,random()**1.8)*clamp(height,.5,1.2)
      const base=floeTop(f,x,z)
      if(base===null&&!grown)continue
      const lift=tall*random()**.7,yaw=Math.atan2(ux,uz)+(random()-.5)*3
      const tilt=(q<0?-1:1)*mix(.1,.95,random()**1.4),roll=(random()-.5)*.8
      // The short fragments need a foot in the snow even on a tall ridge.
      const reach=big*(.052+mix(.30,.55,random())*Math.abs(Math.sin(tilt))+.43*Math.abs(roll))
      const rise=Math.min(lift,reach),inLead=base===null
      const y=inLead?0:base+rise
      const lean=inLead?.54:1
      blocks.push({floe,x,z,y,inLead,size:big,yaw,tilt:tilt*lean,roll:roll*lean,grown:grown?mix(.66,.86,random()):0})
    }
  }
  for(const [i,f] of floes.entries()){
    const near=f.size>size*.24&&packInside(f.x,f.z,packEdge)<size*1.4
    if(!near&&f.size<size*.62||random()>.62)continue
    const a=random()*TAU,R=f.states[0].radius,at=b=>R[Math.floor(((b/TAU%1+1)%1)*f.segments)%f.segments]*.90
    const b=a+Math.PI*mix(.72,1.28,random())
    heap(i,Math.cos(a)*at(a),Math.sin(a)*at(a),Math.cos(b)*at(b),Math.sin(b)*at(b),mix(.55,1.25,random())*(near?.7:1),false)
  }
  for(const s of plan.pairs){
    if(s.gap>1.5||s.length<size*.25||random()>.34)continue
    const f=floes[s.a]
    heap(s.a,s.p[0]-f.x,s.p[1]-f.z,s.q[0]-f.x,s.q[1]-f.z,mix(.4,.95,random()),true)
  }
  // Rafted slabs: pieces of a broken rim pushed up on end, most of them where
  // the swell works on the outer floes.
  const slabs=[],landmarks=[]
  for(const [i,f] of floes.entries()){
    const deep=packInside(f.x,f.z,packEdge)
    if(f.size<3.2||random()>(deep<24?.6:.13))continue
    const a=random()*TAU,R=f.states[0].radius[Math.floor(a/TAU*f.segments)]*.74,big=clamp(f.size*.36,1,2.3)
    const face=random()*TAU,n=3+Math.floor(random()*3)
    let high=0
    for(let k=0;k<=n;k++){
      const s=big*(k===0?1:mix(.4,.8,random())),flat=k===n,tilt=flat?mix(.12,.26,random()):mix(.3,.66,random())
      const x=Math.cos(a)*R+(k?(random()-.5)*big*1.5:0),z=Math.sin(a)*R+(k?(random()-.5)*big*1.5:0),base=floeTop(f,x,z)
      if(base===null)continue
      const rise=s*(flat?.017:.11*Math.sin(tilt)),y=base+rise
      slabs.push({floe:i,x,z,y,size:s*.86,yaw:face+(random()-.5)*.9,tilt:tilt*.86,roll:(random()-.5)*.24,grown:0})
      high=Math.max(high,y+s*.53*Math.sin(tilt))
    }
    landmarks.push({x:f.x+Math.cos(a)*R,z:f.z+Math.sin(a)*R,height:high,inside:deep})
  }
  function swarm(geometries,list,name,kind){
    // Visible instances are packed in a different order as the camera moves.
    // Carry the piece's original key alongside its matrix, never its slot.
    for(let i=0;i<list.length;i++)list[i].variant=i+1
    const parts=Math.max(geometries.length,Math.ceil(list.length/1000))
    const sets=Array.from({length:parts},(_,k)=>{
      const source=geometries[k%geometries.length],own=list.filter((_,i)=>i%parts===k)
      const g=k<geometries.length?source:source.clone()
      const variant=new InstancedBufferAttribute(new Float32Array(Math.max(1,own.length)),1)
      g.setAttribute('iceVariant',variant.setUsage(DynamicDrawUsage))
      const mesh=new InstancedMesh(g,material,Math.max(1,own.length))
      mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.count=0
      object.add(mesh)
      return {mesh,own,variant}
    })
    return {sets,kind}
  }
  const rims=[[],[],[]]
  const pads=swarm(rims.map((rim,i)=>pancake(seed+1+i,rim)),rounds,'Pancake ice')
  // Fit the waterline to the same lobes as the young ice. Retain the
  // orientation when visible instances change slots during camera motion.
  for(const [i,set] of pads.sets.entries()){
    const rim=stamp(rims[i%rims.length],.40,.46,.046,.44)
    const map=set.map=new InstancedMesh(rim,chart,Math.max(1,set.own.length))
    map.frustumCulled=false;map.name='Pancake map';map.instanceMatrix.setUsage(DynamicDrawUsage)
    flats.add(map)
  }
  const brash=swarm([shard(seed%97+1,.34),shard(seed%97+2,.46),shard(seed%97+3,.26)],chips,'Brash ice')
  const rubble=swarm([shard(seed%89+4,.17,.95),shard(seed%89+5,.23,.8),shard(seed%89+6,.16,.9)],blocks,'Pressure ridges')
  const raised=swarm(Array.from({length:6},(_,i)=>raft(seed+157*i)),slabs,'Upturned slabs')
  object.add(plates)
  const circle=[]
  for(let i=0;i<12;i++)circle.push(Math.cos(i/12*TAU),Math.sin(i/12*TAU))
  const capacity=chips.length+blocks.reduce((n,b)=>n+Number(b.inLead),0)
  const dots=new InstancedMesh(stamp(circle,.5,.55,.095,.5),chart,Math.max(1,capacity))
  const floater=new Color(1,1,1),thin=new Color(1,.32,1)
  dots.setColorAt(0,floater);dots.instanceColor.setUsage(DynamicDrawUsage)
  dots.frustumCulled=false
  flats.add(dots)

  const pixels=Math.max(...extent)>340?3072:2048
  target.setSize(Math.round(pixels*Math.min(1,width/depth)),Math.round(pixels*Math.min(1,depth/width)))
  const flip=renderer.isWebGPURenderer?-1:1
  packRect.set(position[0],position[1],1/width,-flip/depth)
  const above=new OrthographicCamera(-width/2,width/2,depth/2,-depth/2,.1,4)
  above.position.set(position[0],2,position[1]);above.rotation.x=-Math.PI/2;above.updateMatrixWorld()

  // Rest grid of the long waves for the thousands of small pieces.
  const cell=sea.probes.length/sea.probes.n,nx=Math.ceil((width+16)/cell)+1,nz=Math.ceil((depth+16)/cell)+1
  const x0=position[0]-width/2-8,z0=position[1]-depth/2-8
  const lift=new Float32Array(nx*nz*3),ride={},share=new Float32Array(nx*nz),deep=new Float32Array(nx*nz)
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)deep[j*nx+i]=packInside(x0+i*cell,z0+j*cell,packEdge)
  let shared=''
  const spot=[0,0,0,0,0],filled=new Uint32Array(nx*nz)
  let fill=0
  // Nodes are worked out when the first piece near them asks.
  function node(i,j){
    const k=j*nx+i
    if(filled[k]===fill)return
    filled[k]=fill
    const h=share[k]
    sea.probes.ride(x0+i*cell,z0+j*cell,now,ride)
    lift[3*k]=ride.dx*h;lift[3*k+1]=ride.y*h;lift[3*k+2]=ride.dz*h
  }
  function surface(x,z){
    const u=clamp((x-x0)/cell,0,nx-1.001),v=clamp((z-z0)/cell,0,nz-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=3*(j*nx+i)
    node(i,j);node(i+1,j);node(i,j+1);node(i+1,j+1)
    for(let c=0;c<3;c++)spot[c]=mix(mix(lift[p+c],lift[p+3+c],a),mix(lift[p+3*nx+c],lift[p+3*nx+3+c],a),b)
    spot[3]=mix(lift[p+4]-lift[p+1],lift[p+3*nx+4]-lift[p+3*nx+1],b)/cell
    spot[4]=mix(lift[p+3*nx+1]-lift[p+1],lift[p+3*nx+4]-lift[p+4],a)/cell
    return spot
  }
  const count=floes.length,pose=floes.map(()=>({x:0,z:0,yaw:0,scale:1,dx:0,dy:0,dz:0,sx:0,sz:0,matrix:new Matrix4()}))
  const push=new Float64Array(count*2)
  let now=NaN,freeze=NaN,melt=NaN,gains='',disposed=false,version=0,shape=0
  const alive=()=>{if(disposed)throw Error('Pack ice disposed')}

  // Rigid pose on a sloping sea: up vector, heading, uniform spread.
  function place(m,x,y,z,sx,sz,yaw,s,sy=1){
    const l=1/Math.hypot(sx,1,sz),ux=-sx*l,uy=l,uz=-sz*l,c=Math.cos(yaw),q=Math.sin(yaw)
    const k=c*ux-q*uz
    let ax=c-k*ux,ay=-k*uy,az=-q-k*uz
    const h=1/Math.hypot(ax,ay,az);ax*=h;ay*=h;az*=h
    const bx=ay*uz-az*uy,by=az*ux-ax*uz,bz=ax*uy-ay*ux
    const e=m.elements??m,o=m.offset??0
    e[o]=ax*s;e[o+1]=ay*s;e[o+2]=az*s;e[o+3]=0
    e[o+4]=ux*sy;e[o+5]=uy*sy;e[o+6]=uz*sy;e[o+7]=0
    e[o+8]=bx*s;e[o+9]=by*s;e[o+10]=bz*s;e[o+11]=0
    e[o+12]=x;e[o+13]=y;e[o+14]=z;e[o+15]=1
  }
  function solve(t,f,m){
    const key=sea.probes.windGain+':'+sea.probes.swellGain
    if(t===now&&f===freeze&&m===melt&&key===gains)return false
    now=t;freeze=f;melt=m;gains=key
    packState.set(f,m,thickness*.2+.12,mix(.42,.30,concentration))
    const loose=1-ease(.42,.82,f),slip=loose*(1+.5*m)
    // Slow drift: a smooth field keeps neighbours together, its gradient opens
    // and shuts the leads between them.
    for(let i=0;i<count;i++){
      const p=pose[i],f0=floes[i],s=f0.seed*TAU
      const a=f0.x/61,b=f0.z/53
      p.dx=0;p.dy=0;p.dz=0
      p.x=f0.x+slip*(1.5*Math.sin(a*1.3+b*.8+t*.047)+.9*Math.sin(b*2.6-a+t*.071+2)+.35*Math.sin(s+t*.13))
      p.z=f0.z+slip*(1.4*Math.sin(b*1.4-a*.7+t*.041+1)+.8*Math.sin(a*2.4+b*.6-t*.066)+.35*Math.cos(s*3+t*.11))
      p.yaw=slip*.020*Math.sin(s*5+t*.09)+slip*.012*Math.sin(a*2+t*.05)
      p.scale=1+.016*(1-loose)-.02*m*loose
    }
    // A closed sheet does not drift, so nothing can collide.
    for(let pass=0;pass<(slip>0?4:0);pass++){
      push.fill(0)
      for(const s of plan.pairs){
        const a=pose[s.a],b=pose[s.b],A=floes[s.a],B=floes[s.b]
        const gap=s.gap+(b.x-B.x-a.x+A.x)*s.nx+(b.z-B.z-a.z+A.z)*s.nz
        const least=Math.min(s.gap*.8,.22),soft=.5
        // Softplus: they slow down before they touch and never overlap.
        if(gap>least+2.5)continue
        const want=least+soft*Math.log1p(Math.exp((gap-least)/soft))-(s.rest??=Math.max(0,soft*Math.log1p(Math.exp((s.gap-least)/soft))-(s.gap-least)))
        const d=(want-gap)*.5,w=B.area/(A.area+B.area)
        if(d<=1e-4)continue
        push[2*s.a]-=s.nx*d*w*1.2;push[2*s.a+1]-=s.nz*d*w*1.2
        push[2*s.b]+=s.nx*d*(1-w)*1.2;push[2*s.b+1]+=s.nz*d*(1-w)*1.2
      }
      for(let i=0;i<count;i++){pose[i].x+=push[2*i];pose[i].z+=push[2*i+1]}
    }
    // Every floe rides on the mean plane of the water below it: a small one
    // follows each wave, a plate averages the waves away.
    const rule=f+':'+packState.w
    for(let i=0;i<count;i++){
      const p=pose[i],R=floes[i].size,n=R<2.5?4:R<7?6:9,rho=R*.68
      if(p.rule!==rule){p.rule=rule;p.share=heaveAt(p.deep??=packInside(floes[i].x,floes[i].z,packEdge),packState)}
      const h=p.share
      let y=0,dx=0,dz=0,sx=0,sz=0
      for(let k=0;k<n;k++){
        const a=k/n*TAU+floes[i].seed,cx=Math.cos(a),cz=Math.sin(a),x=p.x+cx*rho,z=p.z+cz*rho
        sea.probes.ride(x+ahead[0]*loose,z+ahead[1]*loose,t,ride)
        y+=ride.y*h;dx+=ride.dx*h;dz+=ride.dz*h;sx+=ride.y*h*cx;sz+=ride.y*h*cz
      }
      p.dx=dx/n;p.dy=y/n;p.dz=dz/n;p.sx=2*sx/(n*rho);p.sz=2*sz/(n*rho)
      place(p.matrix,p.x+p.dx,p.dy+sea.pack.level-(p.sunk??=.45*floes[i].board*Math.exp(-Math.max(0,p.deep)/16))*loose,p.z+p.dz,p.sx,p.sz,p.yaw,p.scale)
    }
    version++
    return true
  }
  const flat=new Matrix4(),thawed={x:0,y:0,z:0}
  // Bind one vertex on the underside to a triangle of the supporting floe.
  // The fragment shrinks around that contact as its host melts. Only solve
  // once per piece, even if the camera culls it and brings it back later.
  function seat(b,positions){
    const M=b.local
    place(M,0,0,0,0,0,b.yaw,b.size,b.size)
    M.multiply(flat.makeRotationX(b.tilt)).multiply(flat.makeRotationZ(b.roll))
    const e=M.elements
    let low=Infinity,near=Infinity,tip=0,inner=0
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i],y=positions[i+1],z=positions[i+2]
      const h=e[1]*x+e[5]*y+e[9]*z
      if(h<low){low=h;tip=i}
      const radius=x*x+z*z
      if(h<0&&radius<near){near=radius;inner=i}
    }
    // At an overhang the lowest tip may be over open water. Try the heel
    // instead, placing it on the known interior centre as a last resort.
    for(let k=0;k<3;k++){
      const i=k===0?tip:inner,x=positions[i],y=positions[i+1],z=positions[i+2]
      const dx=e[0]*x+e[4]*y+e[8]*z,dy=e[1]*x+e[5]*y+e[9]*z,dz=e[2]*x+e[6]*y+e[10]*z
      const h=floeTop(floes[b.floe],b.x+(k===2?0:dx),b.z+(k===2?0:dz),0,thawed)
      if(h===null)continue
      // Keep the original bounds centre independent of visibility history.
      b.coldX=k===2?b.x-dx:b.x
      b.coldZ=k===2?b.z-dz:b.z
      b.y=Math.min(b.y,h-dy-.01)
      b.thawedX=thawed.x-.72*dx;b.thawedY=thawed.y+.72*(b.y-h);b.thawedZ=thawed.z-.72*dz
      break
    }
  }
  function follow(p,i,w){
    // Floes turn by a degree or two: the small-angle form is exact enough.
    const q=pose[i],f=floes[i],dx=p.x-f.x,dz=p.z-f.z,s=q.yaw,c=1-.5*s*s
    p.px+=w*(q.x+c*dx+s*dz-p.x);p.pz+=w*(q.z-s*dx+c*dz-p.z)
  }
  function pieceAt(p){
    p.px=p.x;p.pz=p.z
    if(p.b<0)follow(p,p.a,1)
    else{follow(p,p.a,p.share);follow(p,p.b,1-p.share)}
  }
  // With a camera given, pieces behind it or finer than a pixel rest.
  let lens=null
  function hidden(x,z,r,margin=1.5){
    const dx=x-lens.x,dz=z-lens.z,m=1.4*(r+margin),e=lens.e
    const depth=-(dx*e[8]-lens.y*e[9]+dz*e[10])
    return depth<-m||Math.abs(dx*e[0]-lens.y*e[1]+dz*e[2])>depth*lens.tx+m||
      Math.abs(dx*e[4]-lens.y*e[5]+dz*e[6])>depth*lens.ty+m||r*1300<depth
  }
  function dress(camera){
    lens=null
    if(camera){
      const e=camera.matrixWorld.elements,q=camera.projectionMatrix.elements
      lens={e,x:e[12],y:e[13]-sea.pack.level,z:e[14],tx:1/q[0],ty:1/q[5]}
    }
    for(let i=0;i<count;i++){
      const p=pose[i]
      plates.setMatrixAt(i,p.matrix)
      place(flat,p.x,0,p.z,0,0,p.yaw,p.scale)
      outlines.setMatrixAt(i,flat)
    }
    const rule=packState.x+':'+packState.w
    if(rule!==shared){
      shared=rule
      for(let i=0;i<share.length;i++)share[i]=heaveAt(deep[i],packState)
    }
    fill++
    let marks=0
    const mat={elements:null,offset:0}
    function float(set,scaleOf,height,foot=1){
      for(const {mesh,own,variant,map} of set.sets){
        let n=0
        mat.elements=mesh.instanceMatrix.array
        for(const p of own){
          const s=scaleOf(p)
          if(s<.04)continue
          pieceAt(p)
          const r=p.r*s
          if(lens&&hidden(p.px,p.pz,r))continue
          surface(p.px,p.pz)
          const dx=spot[0],y=spot[1],dz=spot[2],sx=spot[3],sz=spot[4]
          variant.array[n]=p.variant
          mat.offset=16*n++
          const bob=(p.r<.4?1.6:.5)*(1-freeze)*.12
          place(mat,p.px+dx,y+sea.pack.level+height(p,s),p.pz+dz,sx+bob*Math.sin(p.seed*40+now*1.7),sz+bob*Math.cos(p.seed*70+now*1.4),p.seed*TAU+slow*Math.sin(p.kind*9+now*.1),r,clamp(r,.12,1))
          if(map){
            const a=mat.elements,e=map.instanceMatrix.array,o=mat.offset
            e.fill(0,o,o+16);e[o+5]=e[o+15]=1
            e[o]=a[o];e[o+2]=a[o+2];e[o+8]=a[o+8];e[o+10]=a[o+10]
            e[o+12]=p.px;e[o+14]=p.pz
          }else if(r>.18){
            dots.setColorAt(marks,floater)
            const e=dots.instanceMatrix.array,o=16*marks++
            e.fill(0,o,o+16);e[o]=e[o+10]=r*foot;e[o+5]=e[o+15]=1;e[o+12]=p.px;e[o+14]=p.pz
          }
        }
        mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true;variant.needsUpdate=true
        if(map){map.count=n;map.visible=n>0;map.instanceMatrix.needsUpdate=true}
      }
    }
    const slow=.3*(1-ease(.4,.8,freeze)),f=freeze,m=melt
    float(pads,p=>{
      // Young rounds set out near the rims and in narrow leads, the middle of
      // a wide lead follows; thaw eats them again.
      const start=.20+.22*p.kind+.10*clamp(p.gap/9,0,1)
      return ease(start,start+.26,f)*(1-.9*m*(1-ease(.55,.95,f)))
    },(p,s)=>clamp(p.r*s,.12,1)*(.012+.016*p.seed-.009*ease(.8,1,f)))
    float(brash,p=>(p.deep<0?clamp(1.1+p.deep/26,0,1):1)*mix(1,.55,m*p.kind),(p,s)=>mix(-.05,.05,p.kind)*p.r,.58)
    for(const set of [rubble,raised])for(const {mesh,own,variant} of set.sets){
      let n=0
      for(const b of own){
        const q=pose[b.floe]
        if(lens&&hidden(q.x+b.x,q.z+b.z,b.size,9))continue
        const up=b.grown?ease(b.grown,b.grown+.14,f):1
        if(up<=0)continue
        // A slab leans about its long axis, then rolls. Only growth and thaw
        // move it on its floe.
        if(b.up!==up||b.thaw!==shape){
          if(!b.local){
            b.local=new Matrix4()
            if(!b.inLead)seat(b,mesh.geometry.attributes.position.array)
          }
          b.up=up;b.thaw=shape
          const s=b.size*mix(1,.72,shape)
          if(b.inLead)place(b.local,b.x,0,b.z,0,0,b.yaw,s,s)
          else place(b.local,mix(b.coldX,b.thawedX,shape),mix(b.y,b.thawedY,shape)-1.6*(1-up),
            mix(b.coldZ,b.thawedZ,shape),0,0,b.yaw,s,s)
          flat.makeRotationX(b.tilt);b.local.multiply(flat);flat.makeRotationZ(b.roll);b.local.multiply(flat)
        }
        variant.array[n]=b.variant
        const A=pose[b.floe].matrix.elements,B=b.local.elements,out=mesh.instanceMatrix.array,o=16*n++
        for(let c=0;c<16;c+=4){
          const x=B[c],y=B[c+1],z=B[c+2],w=c===12?1:0
          out[o+c]=A[0]*x+A[4]*y+A[8]*z+A[12]*w
          out[o+c+1]=A[1]*x+A[5]*y+A[9]*z+A[13]*w
          out[o+c+2]=A[2]*x+A[6]*y+A[10]*z+A[14]*w
          out[o+c+3]=w
        }
        if(b.inLead){
          // A ridge can grow across the gap. Outside the supporting plate
          // there is no freeboard and no phase lag from its mass. Sample at
          // the water label, then apply horizontal and vertical swell once.
          const x=q.x+A[0]*b.x+A[8]*b.z,z=q.z+A[2]*b.x+A[10]*b.z
          const h=packHeave(x,z,packEdge,packState)
          sea.probes.ride(x,z,now,ride)
          const draft=b.size*mix(1,.72,m)*(.052+.92*(1-up))
          out[o+12]=x+h*ride.dx
          out[o+13]=sea.pack.level+h*ride.y-draft
          out[o+14]=z+h*ride.dz
          // Project the contact into the existing map in rest coordinates.
          const touch=ease(.63,1,up)
          if(touch*b.size>.12){
            // Green is the draught. The low chips barely enter the new ice.
            dots.setColorAt(marks,thin)
            const e=dots.instanceMatrix.array,k=16*marks++
            e.fill(0,k,k+16);e[k+5]=e[k+15]=1;e[k+12]=x;e[k+14]=z
            e[k]=out[o]*touch;e[k+2]=out[o+2]*touch
            e[k+8]=out[o+8]*.54*touch;e[k+10]=out[o+10]*.54*touch
          }
        }
      }
      mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true;variant.needsUpdate=true
    }
    dots.count=marks;dots.visible=marks>0;dots.instanceMatrix.needsUpdate=true;dots.instanceColor.needsUpdate=true
  }
  // Thaw moves the vertices themselves: corners round off, hollows sink below
  // the pond level. 1/64 steps are finer than a pixel and cost nothing at rest.
  const fresh=['position','normal','ice'].map(name=>plates.geometry.attributes[name])
  const pairs=['position','normal','ice'].map(name=>[0,1].map(s=>{
    const size=floes.reduce((n,f)=>n+f.states[s][name].length,0),out=new Float32Array(size)
    let o=0
    for(const f of floes){out.set(f.states[s][name],o);o+=f.states[s][name].length}
    return out
  }))
  // The refraction map follows exactly the same thaw as the solid, keeping
  // an old footprint from showing through a newly opened lead.
  const thawedRims=contour(1)
  for(const name of ['position','color']){
    const attr=outlines.geometry.attributes[name],hot=new Float32Array(attr.array.length)
    let offset=0
    for(const rim of thawedRims){
      const a=rim.attributes[name].array
      hot.set(a,offset);offset+=a.length
    }
    fresh.push(attr);pairs.push([attr.array.slice(0,offset),hot.subarray(0,offset)])
  }
  for(const g of thawedRims)g.dispose()
  function thaw(){
    const s=Math.round(melt*64)/64
    if(s===shape)return
    shape=s
    pairs.forEach(([a,b],k)=>{
      const out=fresh[k].array
      for(let i=0;i<a.length;i++)out[i]=a[i]+(b[i]-a[i])*s
      fresh[k].needsUpdate=true
    })
  }
  function draw(){
    const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()??0,mip=renderer.getActiveMipmapLevel?.()??0
    const auto=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate
    try{
      renderer.autoClear=true;renderer.shadowMap.autoUpdate=false
      renderer.setRenderTarget(target)
      renderer.render(flats,above)
    }finally{
      renderer.setRenderTarget(old,face,mip);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows
    }
  }
  function update(seconds,state={}){
    alive()
    const f=state.freeze??(Number.isNaN(freeze)?0:freeze),m=state.melt??(Number.isNaN(melt)?0:melt)
    if(!Number.isFinite(seconds)||!unit(f)||!unit(m))throw RangeError('Invalid pack ice state')
    const moved=state.camera?state.camera.matrixWorld.elements.join()+':'+state.camera.projectionMatrix.elements.join():''
    if(!solve(seconds,f,m)&&drawn===version&&moved===seen)return false
    seen=moved
    thaw();dress(state.camera);draw();drawn=version
    return true
  }
  let drawn=-1,seen=''
  const ask={}
  /** What stands at a world position: the ice, or the water between it. */
  function query(x,z,seconds=now,out={}){
    alive()
    if(![x,z,seconds].every(Number.isFinite))throw RangeError('Invalid pack ice probe')
    const keep=[now,freeze,melt],live=drawn===version,f=Number.isNaN(freeze)?0:freeze,m=Number.isNaN(melt)?0:melt
    solve(seconds,f,m)
    out.covered=false;out.floe=-1
    for(let i=0;i<count;i++){
      const q=pose[i],dx=x-q.x-q.dx,dz=z-q.z-q.dz
      if(dx*dx+dz*dz>(floes[i].size*2.4+2)**2)continue
      // Foot of the vertical through (x, z) on the tilted floe.
      const c=Math.cos(q.yaw),s=Math.sin(q.yaw)
      let lx=(c*dx-s*dz)/q.scale,lz=(s*dx+c*dz)/q.scale,h=null
      const e=q.matrix.elements
      for(let n=0;n<3;n++){
        h=floeTop(floes[i],lx,lz,shape)
        if(h===null)break
        const ex=x-(e[0]*lx+e[4]*h+e[8]*lz+e[12]),ez=z-(e[2]*lx+e[6]*h+e[10]*lz+e[14])
        lx+=(c*ex-s*ez)/q.scale;lz+=(s*ex+c*ez)/q.scale
      }
      if(h===null)continue
      const at=(u,v)=>floeTop(floes[i],u,v,shape)??h,g=.35
      const gx=(at(lx+g,lz)-at(lx-g,lz))/(2*g),gz=(at(lx,lz+g)-at(lx,lz-g))/(2*g)
      let nx=e[4]-gx*e[0]-gz*e[8],ny=e[5]-gx*e[1]-gz*e[9],nz=e[6]-gx*e[2]-gz*e[10]
      const l=Math.hypot(nx,ny,nz)
      out.covered=true;out.floe=i
      out.top=e[1]*lx+e[5]*h+e[9]*lz+e[13]
      out.bottom=e[1]*lx-e[5]*floes[i].draught+e[9]*lz+e[13]
      out.nx=nx/l;out.ny=ny/l;out.nz=nz/l
      break
    }
    if(!out.covered){
      // Undo the sideways swing of the damped long waves.
      let u=x,v=z
      const at=(a,b)=>{sea.probes.ride(a,b,seconds,ask);const h=packHeave(a,b,packEdge,packState);ask.y*=h;ask.dx*=h;ask.dz*=h;return ask}
      for(let n=0;n<4;n++){const r=at(u,v);u=x-r.dx;v=z-r.dz}
      const y=at(u,v).y,a=at(u+.5,v).y-at(u-.5,v).y,b=at(u,v+.5).y-at(u,v-.5).y,l=Math.hypot(a,1,b)
      out.top=y+sea.pack.level;out.bottom=-Infinity
      out.nx=-a/l;out.ny=1/l;out.nz=-b/l
    }
    out.material=out.covered?'ice':'water'
    // A question about another time leaves the picture as it was.
    if(keep[0]!==seconds&&!Number.isNaN(keep[0])){solve(...keep);if(live)drawn=version}
    return out
  }
  const answer={}
  function heightAt(x,z,seconds=now){return query(x,z,seconds,answer).top}
  function dispose(){
    if(disposed)return
    disposed=true;object.removeFromParent()
    plates.dispose();outlines.dispose();dots.dispose();dots.geometry.dispose();chart.dispose()
    for(const {map} of pads.sets){map.geometry.dispose();map.dispose()}
    for(const set of [pads,brash,rubble,raised])for(const {mesh} of set.sets){mesh.geometry.dispose();mesh.dispose()}
    if(own)material.dispose()
    packEdge.set(0,-1,1e6,0);packRect.set(0,0,0,0)
  }
  return {object,material,floes,landmarks,update,query,heightAt,dispose,
    inside:(x,z)=>packInside(x,z,packEdge),
    get freeze(){return freeze},get melt(){return melt},get time(){return now},
    get stats(){return {floes:count,pancakes:rounds.length,brash:chips.length,blocks:blocks.length,triangles:floes.reduce((n,f)=>n+f.index.length/3,0)}}}
}
