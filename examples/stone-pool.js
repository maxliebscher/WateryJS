import { rills } from './rills.js'
import { tide } from './tide.js'
import * as T from 'three'
import { noiseField, paint, pixels, randomStream } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'
import { createClingingFoam } from '../src/living/foam.js'

export function rock(scene,quality){
  const ctx=paint(quality==='low'?896:1792), n=noiseField(49), rand=randomStream(48)
  // Sample the same fault network for hydraulics and fine shading.
  let joint, block, tilt, warp
  function faults(x,z){
    // An exposed bedding plane continues inland. Two joint sets break
    // the seaward lip and feed narrow gullies between tilted blocks.
    warp=.19*(n(4*x,4*z)-.5)+.038*n(17*x,17*z)
    const u=1.15*x+.64*z+warp+.62*n(x*1.6,z)
    const v=1.61*z-.73*x+warp+.47*n(x,z*2)+.55*n(Math.floor(u),32)
    const a=u-Math.floor(u), b=v-Math.floor(v)
    joint=Math.min(a,1-a,b*.68,(1-b)*.68)
    block=n(Math.floor(u),Math.floor(v))
    tilt=a-b
  }
  function height(x,z){
    faults(x,z)
    const intact=n(2.4*x,3.8*z)
    const edge=z+1.12-.29*x-.38*Math.abs(x)+.71*(n(2*x,z)-.5)+warp
    const lip=Math.min(1,Math.max(0,edge*4+.52*block))
    const hollow=Math.max(0,n(x*2.35,z*2.35)-.46)
    return -.36+.46*lip+.053*block+.028*tilt+.057*z
      -(.012+.148*intact**2)*Math.exp(-38*joint)-.24*hollow+.036*n(6*x,8*z)+.033*(n(x*12,z*15)-.5)+.012*n(x*46,z*46)
  }
  // Weathering follows softer strata. The same cut drives relief,
  // mineral colour and the narrow shadow on the back of each ridge.
  function cleft(x,z){
    const seam=4*x+8*z+2.3*n(4*x,4*z)+.61*n(17*x,19*z)
    const weakness=Math.max(0,Math.min(1,3*(n(7*x,9*z)+.43*n(31*x,29*z)-.66)))
    const pores=n(32*x,51*z)+.5*n(98*x,104*z)
    return (.0038*pores-.0028)*(.44+.78*n(x*7,z*6))
      -.0042*weakness*Math.max(0,1-16*Math.abs(seam-Math.round(seam)))**2
  }
  pixels(ctx,(u,v,d,i)=>{
    const x=6*u-3,z=6*v-3
    const cut=cleft(x,z)
    const occlusion=Math.min(1,Math.max(0,(cleft(x-.004,z-.003)-cut)*260))
    const grain=58*n(x*98,z*116)+rand()*46
    const calcite=Math.max(0,n(x*7,z*5)+.52*n(x*29,z*41)-.97)
    faults(x,z)
    // Fresh fracture faces and a shadowed hairline inside each joint.
    const distance=joint+.008*(n(57*x,61*z)-.5)
    const shadow=Math.min(1,Math.max(0,1-distance*70))
    const flake=Math.max(0,1-107*Math.abs(distance-.017))*n(27*x,33*z)
    const l=(7+36*n(3*x,4*z)+grain+8100*cut-78*occlusion+82*flake)
      *(.48+.84*block)*(1-.91*shadow)
    d[i]=l+167*calcite; d[i+1]=l*.91+121*calcite; d[i+2]=l*.83+71*calcite; d[i+3]=255
  })
  // Subdivide each runoff triangle in place, keeping the solver on
  // the coarser bed and the fine stone below its thin wet film.
  const segments=quality==='low'?112:192, fine=segments*2
  const p=new T.PlaneGeometry(6,6,segments,segments).rotateX(-Math.PI/2).attributes.position
  for(let i=0;i<p.count;i++) p.setY(i,height(p.getX(i),p.getZ(i)))
  const bed=shoreSampler(p,segments)
  const stone=surfaceLayer(ctx.canvas,6,fine,false)
  const relief=stone.mesh.geometry.attributes.position
  for(let i=0;i<relief.count;i++){
    const x=relief.getX(i),z=relief.getZ(i)
    relief.setY(i,bed(x,z)+Math.min(.0025,cleft(x,z)))
  }
  shelter(stone.mesh.geometry)
  faceGrain(stone.mesh,n,quality==='low')
  const surface=shoreSampler(relief,fine)
  colonies(scene,surface,quality==='low')
  mussels(scene,surface,quality==='low')
  stone.mesh.material.vertexColors=true
  scene.add(stone.mesh)
  scene.background=new T.Color(0xc0d6df)
  scene.fog=new T.FogExp2(0xacc7cb,.072)
  const foam=createClingingFoam({quality,height,segments})
  const water=tide(scene,surface,quality==='low',foam.washAt)
  foam.surge(.169,2.4)
  for(let i=0;i<102;i++) foam.update(.033)
  const advance=foam.update
  const trickle=rills(foam.mesh,p,quality==='low')
  for(let i=0;i<12;i++) water(.065)
  foam.update=dt=>{
    water(dt)
    advance(dt)
    trickle(dt)
  }
  return foam
}

// The continuous fault field can jump across a crack. Interpolate the
// rendered triangle instead when attaching shells or locating breakers.
export function shoreSampler(p,segments){
  const side=segments+1
  return (x,z)=>{
    const u=Math.min(segments,Math.max(0,(x+3)*segments/6))
    const v=Math.min(segments,Math.max(0,(z+3)*segments/6))
    const i=Math.min(segments-1,Math.floor(u)), j=Math.min(segments-1,Math.floor(v))
    const a=j*side+i, s=u-i, t=v-j
    if(s+t<1) return p.getY(a)*(1-s-t)+p.getY(a+1)*s+p.getY(a+side)*t
    return p.getY(a+side+1)*(s+t-1)+p.getY(a+1)*(1-t)+p.getY(a+side)*(1-s)
  }
}

// Cross the top grain with a height projection on fractured faces.
function faceGrain(mesh,noise,low){
  const c=paint(low?384:768)
  pixels(c,(u,v,d,i)=>{
    const x=1.6*u,y=1-v
    const seam=39*y+1.6*noise(4*x,6*y)+.35*noise(x*32,y*28)
    const grit=noise(x*109,y*153)+.51*noise(x*211,y*247)
    const fissure=Math.max(0,1-7*Math.abs(seam-Math.round(seam)))
    d[i]=81+153*grit-78*fissure
    d[i+3]=255
  })
  const mat=mesh.material
  mat.aoMap=new T.CanvasTexture(c.canvas)
  mat.aoMap.channel=1
  mat.aoMap.wrapS=T.MirroredRepeatWrapping
  const {position:p,normal,color}=mesh.geometry.attributes
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=p.getY(i)
    const slope=1-normal.getY(i)
    uv.setXY(i,.51*x-.44*z,.39+h+.04*noise(x*3,z*3))
    const lift=1.47+.93*slope
    color.setXYZ(i,color.getX(i)*lift,color.getY(i)*lift,color.getZ(i)*lift)
  }
  mesh.geometry.setAttribute('uv1',uv)
}

// Sample the actual displaced shore along the light direction. Eroded
// crevices retain cool skylight even when the sun is occluded.
function shelter(geometry){
  const p=geometry.attributes.position, side=Math.sqrt(p.count)
  const rgb=new T.BufferAttribute(new Float32Array(p.count*3),3)
  geometry.computeVertexNormals()
  const normal=geometry.attributes.normal
  for(let i=0;i<p.count;i++){
    const x=i%side,z=Math.floor(i/side)
    let horizon=0
    for(let k=1;k<=32;k++){
      const dz=Math.round(k*.62)
      if(x<k || z<dz) break
      const slope=(p.getY(i-k-dz*side)-p.getY(i))*side/(7*k)
      horizon=Math.max(horizon,slope)
    }
    const light=Math.max(0,.69*normal.getY(i)-.61*normal.getX(i)-.39*normal.getZ(i))
    const sun=Math.min(1,Math.max(0,(.98-horizon)*4))*light
    const wet=Math.min(1,Math.max(0,(p.getY(i)-.116)*15))
    const sky=.19+.26*Math.max(0,normal.getY(i))
    const submerged=Math.min(1,Math.max(0,-p.getY(i)*6))
    const diffuse=(sky+1.7*sun)*(.14+.86*wet+.47*submerged)
    // The thin water skin reflects a high, narrow strip of sky.
    const facing=.977*normal.getY(i)-.176*normal.getX(i)+.119*normal.getZ(i)
    const glint=(1-wet)*Math.max(0,facing)**228*(1.2+3*sun)
    rgb.setXYZ(i,diffuse*1.13+glint,diffuse+1.13*glint,diffuse*(1.12-.22*wet)+1.38*glint)
  }
  geometry.setAttribute('color',rgb)
}

// A fluted shell with a recessed aperture. Only colonies inside the
// intertidal strip survive, and young shells collect around older ones.
function colonies(scene,height,low){
  const rand=randomStream(918)
  const profile=[[1.31,-.54,.06],[1.14,.06,.12],[.78,.44,.53],[.58,.89,1],[.35,.76,.53],[.18,.32,.021],[0,.23,.012]]
  const shell=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),10)
  const p=shell.attributes.position, rgb=new T.BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
    const rib=Math.floor(i/profile.length)%2
    const angle=Math.floor(i/profile.length)*Math.PI*.2
    const l=profile[i%profile.length][2]*(.75+.23*Math.cos(angle)-.17*rib)
    p.setX(i,p.getX(i)+Math.max(0,p.getY(i))*.26)
    p.setY(i,p.getY(i)+.15*rib)
    rgb.setXYZ(i,l,l*.85,l*.59)
  }
  shell.setAttribute('color',rgb)
  const mesh=new T.InstancedMesh(shell,new T.MeshBasicMaterial({vertexColors:true}),low?380:1100)
  const t=new T.Object3D(), up=new T.Vector3(0,1,0), normal=new T.Vector3(), tint=new T.Color()
  let count=0
  for(let k=0;k<450 && count<mesh.count;k++){
    const cx=rand()*4-2, cz=rand()*1.9-1.28
    const span=14+rand()**2*81
    for(let j=0;j<span && count<mesh.count;j++){
      const a=j*2.4+.12*rand(), r=.013*Math.sqrt(j)
      const x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r,h=height(x,z)
      if(h<.017||h>.115||rand()<.09) continue
      if(height(x+.046,z)+height(x-.046,z)+height(x,z+.046)+height(x,z-.046)<4*h+.024) continue
      normal.set(height(x-.014,z)-height(x+.014,z),.028,height(x,z-.014)-height(x,z+.014)).normalize()
      const s=.005+.017*(1-j/span)*rand()**1.4
      t.position.set(x,h-.001,z)
      t.quaternion.setFromUnitVectors(up,normal)
      t.rotateY(rand()*1.5)
      t.scale.set(s,s*(.73+rand()*.87),s*(.53+.48*rand()))
      t.updateMatrix()
      mesh.setMatrixAt(count,t.matrix)
      mesh.setColorAt(count++,tint.setScalar(.32+.73*rand()))
    }
  }
  mesh.count=count
  scene.add(mesh)
}

// Mussels overlap along sheltered joints. A pinched hinge and two
// ridges flank the dark line where the valves meet.
function mussels(scene,height,low){
  const rand=randomStream(271), shell=new T.SphereGeometry(1,low?6:10,low?4:6,0,Math.PI*2,0,2.38)
  const p=shell.attributes.position, rgb=new T.BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i),w=p.getZ(i)
    const size=.41+.17*w
    p.setXYZ(i,u*size,(v-.27*Math.exp(-62*u*u))*size,w)
    const shine=Math.exp(-44*(u+.41)**2)*Math.max(0,v)
    const l=.012+.046*Math.max(0,v)+.24*shine+.013*Math.cos(23*w)
    rgb.setXYZ(i,l*.71,l,l*1.29)
  }
  shell.setAttribute('color',rgb)
  const bed=new T.InstancedMesh(shell,new T.MeshBasicMaterial({vertexColors:true}),low?1800:5600)
  const t=new T.Object3D(), normal=new T.Vector3(), up=new T.Vector3(0,1,0), tint=new T.Color()
  let count=0
  for(let k=0;k<2200 && count<bed.count;k++){
    const x=rand()*3.6-1.8,z=rand()*1.7-1.15,h=height(x,z)
    if(h<.012||h>.132) continue
    const a=height(x-.057,z)+height(x+.057,z)-2*h
    const b=height(x,z-.057)+height(x,z+.057)-2*h
    if(Math.max(a,b)<.038) continue
    const axis=a>b?0:Math.PI*.5
    for(let j=0;j<68 && count<bed.count;j++){
      const along=(rand()-.5)*.24, across=(rand()-.5)*.081
      const u=x+along*Math.sin(axis)+across*Math.cos(axis)
      const v=z+along*Math.cos(axis)-across*Math.sin(axis), y=height(u,v)
      if(y>h+.041||y<.006) continue
      normal.set(height(u-.01,v)-height(u+.01,v),.02,height(u,v-.01)-height(u,v+.01)).normalize()
      const s=.008+.019*rand()
      t.position.set(u,y,v).addScaledVector(normal,s*.18)
      t.quaternion.setFromUnitVectors(up,normal)
      t.rotateY(axis+1.57*(rand()-.5))
      t.rotateX(.18+.58*rand())
      t.scale.setScalar(s)
      t.updateMatrix()
      bed.setMatrixAt(count,t.matrix)
      bed.setColorAt(count++,tint.setScalar(.29+.94*rand()))
    }
  }
  bed.count=count
  scene.add(bed)
}
