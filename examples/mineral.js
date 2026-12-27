import { travertine } from './travertine.js'
import { suspension } from './suspension.js'
import * as T from 'three'
import { noiseField, randomStream, paint, pixels } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'

export function mineral(scene, camera, low) {
  const n = noiseField(74), random = randomStream(824)
  const floor=travertine(n,random,low)
  const { elevation }=floor
  scene.add(floor.mesh)
  accretions(scene,floor.mesh.geometry,low)
  const milk=paint(768)
  pixels(milk,(u,v,d,i)=>{
    const fog=n(u*9,v*9)+.34*n(u*30,v*30)
    const x=10*u-5,z=10*v-5
    const path=Math.max(0,-elevation(x,z))
    const scatter=1-Math.exp(-path*(1.2+fog))
    const light=187*(.78-v)+39*fog+26*scatter
    d[i]=light+25
    d[i+1]=light+115
    d[i+2]=light+118
    d[i+3]=51+scatter*(129+57*fog)
  })
  const water=surfaceLayer(milk.canvas,10,low?100:192)
  const {position:p}=water.mesh.geometry.attributes
  const tint=new T.BufferAttribute(new Float32Array(p.count*4),4)
  water.mesh.geometry.setAttribute('color',tint)
  water.mesh.material.vertexColors=true
  const dist=new Float32Array(p.count), phase=dist.slice()
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    dist[i]=Math.hypot(x-.06,z-.23)
    phase[i]=n(x*2,z*2)*4
  }
  scene.add(water.mesh)
  scene.background=new T.Color(0xd5efeb)
  scene.fog=new T.FogExp2(0xcceae6,.094)
  camera.position.set(.6,2.65,2.72)
  camera.lookAt(0,0,.03)
  const uv=water.mesh.geometry.attributes.uv, base=uv.array.slice()
  const rise=vents(scene,camera,elevation,random,low)
  let time=0
  return dt=>{
    time+=dt
    rise(dt,time)
    for(let i=0;i<uv.count;i++){
      const u=base[i*2], v=base[i*2+1]
      const x=p.getX(i),z=p.getZ(i)
      const a=13*x+7*z+time*2+phase[i], b=5*x-18*z-time*2.7
      const ring=Math.sin(29*dist[i]-time*5)/(1+dist[i]*4)
      const dx=.038*Math.cos(a)+.045*ring,dz=.032*Math.sin(b)+.03*ring
      p.setY(i,.003*Math.sin(a)+.002*Math.cos(b)+.006*ring)
      uv.setXY(i,u+.16*dx,v+.18*dz)
      const vx=camera.position.x-x, vy=camera.position.y, vz=camera.position.z-z
      const cosine=Math.max(0,Math.min(1,(vy-vx*dx-vz*dz)/Math.sqrt(vx*vx+vy*vy+vz*vz)))
      const fresnel=.022+.978*(1-cosine)**5
      const sky=fresnel*(.66+.23*Math.cos(a+b))
      const streak=Math.max(0,Math.min(1,-z-.31))*Math.max(0,1-26*Math.abs(dx+.043))**3
      tint.setXYZW(i,1+sky*2+streak,1+sky*.46+streak*.65,1+sky*.44+streak*.61,.94+.15*sky)
    }
    tint.needsUpdate=p.needsUpdate=uv.needsUpdate=true
  }
}

// A group shares one sprite size, while individual parcels rise at different speeds.
function vents(scene, camera, elevation, random, low) {
  const sprite=paint(64)
  const rim=sprite.createRadialGradient(32,32,1,32,32,31)
  rim.addColorStop(0,'#2b706911')
  rim.addColorStop(.71,'#16413d55')
  rim.addColorStop(.88,'#eaffffd8')
  rim.addColorStop(1,'#ffffff00')
  sprite.fillStyle=rim
  sprite.fillRect(0,0,64,64)
  sprite.fillStyle='#fff'
  sprite.beginPath()
  sprite.ellipse(20,14,9,4,-.54,0,2*Math.PI)
  sprite.fill()
  const map=new T.CanvasTexture(sprite.canvas)
  const streams=[]
  for(let k=0;k<4;k++){
    const count=k===0?(low?900:5000):Math.floor((low?340:740)/k**2)
    const p=new T.BufferAttribute(new Float32Array(count*3),3)
    const sync=suspension(scene,camera,p,map,[.006,.014,.028,.052][k],k?.83:.44)
    const origin=new Float32Array(count*3)
    for(let i=0;i<count;i++){
      const vent=i%4, width=.21+.63*random()**2
      const x=k?[-.82,.33,.06,1][vent]+(random()-.5)*width:random()*4-2
      const z=k?[.46,-.65,.23,.5][vent]+(random()-.5)*width:random()*3-1.5
      origin.set([x,Math.min(-.05,elevation(x,z)),z],3*i)
      p.setXYZ(i,x,random()*origin[i*3+1],z)
    }
    streams.push({p,origin,sync})
  }
  return (dt,time)=>{
    for(let k=0;k<streams.length;k++){
      const {p,origin,sync}=streams[k]
      for(let i=0;i<p.count;i++){
        const y=p.getY(i)+dt*(.014+.082*k)*(1+(i%13)*.053)
        const phase=time*(.34+k)+i
        const reach=1-y/origin[i*3+1]
        const drift=.31*reach*Math.sin(2*origin[i*3+2]+time*.48)
        p.setXYZ(i,origin[i*3]+drift+.067*Math.sin(phase)*reach,y>0?origin[i*3+1]:y,origin[i*3+2]+.12*reach*Math.cos(phase*.75))
      }
      sync()
    }
  }
}

// Successive water levels deposit overlapping flanges. Each grows outward
// from a point on the bank, with its long axis tangent to the contour.
function accretions(scene, terrain, low) {
  const rand=randomStream(768), tint=new T.Color()
  const geo=new T.IcosahedronGeometry(1,low?0:1)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
    p.setY(i,y+.2*Math.sin(6*x+z)*Math.cos(7*z))
  }
  // Preserve the smooth radial normals across the displaced facets.
  const crust=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),low?3600:9000)
  const transform=new T.Object3D()
  const position=terrain.attributes.position, indices=terrain.index
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3()
  const normal=new T.Vector3(), up=new T.Vector3(0,1,0)
  let count=0
  for(let i=0;i<125000 && count<crust.count;i++){
    const face=3*Math.floor(rand()*indices.count/3)
    a.fromBufferAttribute(position,indices.getX(face))
    b.fromBufferAttribute(position,indices.getX(face+1)).sub(a)
    c.fromBufferAttribute(position,indices.getX(face+2)).sub(a)
    const u=Math.sqrt(rand()), v=rand()
    a.addScaledVector(b,u*v).addScaledVector(c,u*(1-v))
    const h=a.y
    if(h<-.25 || h>.32 || rand()<2.4*Math.abs(h)) continue
    normal.crossVectors(b,c).normalize()
    const span=.005+.035*rand()**2
    transform.position.copy(a).addScaledVector(normal,-span*.31)
    transform.quaternion.setFromUnitVectors(up,normal)
    transform.rotateY(rand()*Math.PI)
    transform.scale.set(span,span*(.45+.42*rand()),span*(.42+.5*rand()))
    transform.updateMatrix()
    crust.setMatrixAt(count,transform.matrix)
    const value=(.36+.48*rand())*Math.exp(-6*Math.abs(h-.07))*Math.max(.15,1-.6*a.z)
    crust.setColorAt(count++,tint.setRGB(value,value*1.04,value*.95))
  }
  crust.count=count
  const sun=new T.DirectionalLight(0xfff4d5,2.4)
  sun.position.set(-2,3,-4)
  scene.add(crust,sun,new T.HemisphereLight(0xdfffff,0x68858a,1.56))
}
