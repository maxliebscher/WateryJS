import * as T from 'three'
import { noiseField, randomStream, paint, pixels } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'

export function mineral(scene, camera) {
  const n = noiseField(74), random = randomStream(824)
  function elevation(x, z) {
    const radius = Math.hypot(x*.42, (z-.28)*.59)
    const fault = n(x*.83,z*.83) - .5 + .32*(n(x*3,z*3)-.5)
    const bank = radius + .61*fault + .086*n(10*x,10*z)
    const shelf = Math.tanh((bank-1)*4.3)
    return -.53 + .85*shelf + .14*n(x*7,z*7) + .048*n(x*24,z*24)
  }
  const strata = paint(1536)
  pixels(strata,(u,v,d,i)=>{
    const x=10*u-5,z=10*v-5,h=elevation(x,z)
    const slope=h-elevation(x-.009,z-.009)
    const crust=Math.exp(-Math.abs(h-.055)*4)
    const grain=.58*n(x*45,z*45)+.42*random()
    const l=(34+129*crust+51*grain+560*slope)*(1-.33*z)
    const trans=Math.exp(2.5*Math.min(0,h))
    d[i]=l*trans+12
    d[i+1]=l*trans+62*(1-trans)+14
    d[i+2]=l*trans+73*(1-trans)+9
    d[i+3]=255
  })
  const floor=surfaceLayer(strata.canvas,10,320,false)
  const p=floor.mesh.geometry.attributes.position
  for(let i=0;i<p.count;i++) p.setY(i,elevation(p.getX(i),p.getZ(i)))
  scene.add(floor.mesh)
  const milk=paint(768)
  pixels(milk,(u,v,d,i)=>{
    const fog=n(u*9,v*9)+.34*n(u*30,v*30)
    const light=145*(.83-v)+52*fog
    d[i]=light+25
    d[i+1]=light+115
    d[i+2]=light+118
    d[i+3]=69+72*fog
  })
  const water=surfaceLayer(milk.canvas,10,96)
  scene.add(water.mesh)
  scene.background=new T.Color(0xd5efeb)
  scene.fog=new T.FogExp2(0xcceae6,.094)
  camera.position.set(.35,3.8,2.4)
  camera.lookAt(0,0,.03)
  const uv=water.mesh.geometry.attributes.uv, base=uv.array.slice()
  const rise=vents(scene,elevation,random)
  let time=0
  return dt=>{
    time+=dt
    rise(dt,time)
    for(let i=0;i<uv.count;i++){
      const u=base[i*2], v=base[i*2+1]
      uv.setXY(i,u+.009*Math.sin(32*v+time),v+.006*Math.cos(23*u+time*.6))
    }
    uv.needsUpdate=true
  }
}

// A group shares one sprite size, while individual parcels rise at different speeds.
function vents(scene, elevation, random) {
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
    const count=k===0?6400:Math.floor(740/k**2)
    const p=new T.BufferAttribute(new Float32Array(count*3),3)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',p)
    const cloud=new T.Points(geometry,new T.PointsMaterial({
      map,size:[.009,.022,.045,.086][k],transparent:true,opacity:k?.83:.44,depthWrite:false
    }))
    cloud.frustumCulled=false
    cloud.renderOrder=-1
    scene.add(cloud)
    const origin=new Float32Array(count*3)
    for(let i=0;i<count;i++){
      const vent=i%4
      const x=k?[-.82,.33,.06,1][vent]+(random()-.5)*.51:random()*4-2
      const z=k?[.46,-.65,.23,.5][vent]+(random()-.5)*.48:random()*3-1.5
      origin.set([x,Math.min(-.05,elevation(x,z)),z],3*i)
      p.setXYZ(i,x,random()*origin[i*3+1],z)
    }
    streams.push({p,origin})
  }
  return (dt,time)=>{
    for(let k=0;k<streams.length;k++){
      const {p,origin}=streams[k]
      for(let i=0;i<p.count;i++){
        const y=p.getY(i)+dt*(.014+.082*k)*(1+(i%13)*.053)
        const phase=time*(.34+k)+i
        p.setXYZ(i,origin[i*3]+.052*Math.sin(phase),y>0?origin[i*3+1]:y,origin[i*3+2]+.051*Math.cos(phase*.75))
      }
      p.needsUpdate=true
    }
  }
}
