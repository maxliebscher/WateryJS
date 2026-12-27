import * as T from 'three'
import { noiseField, randomStream, paint, pixels } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'

export function mineral(scene, camera) {
  const n = noiseField(74), random = randomStream(824)
  function elevation(x, z) {
    const radius = Math.hypot(x*.42, (z-.28)*.59)
    const fault = n(x*.83,z*.83) - .5 + .32*(n(x*3,z*3)-.5)
    const bank = radius + .61*fault + .086*n(10*x,10*z)
    const shelf = Math.tanh((bank-1)*7)
    return -.53 + .85*shelf + .14*n(x*7,z*7) + .048*n(x*24,z*24)
  }
  const strata = paint(1536)
  pixels(strata,(u,v,d,i)=>{
    const x=10*u-5,z=10*v-5,h=elevation(x,z)
    const slope=h-elevation(x-.009,z-.009)
    const crust=Math.exp(-Math.abs(h-.055)*4)
    const grain=.58*n(x*45,z*45)+.42*random()
    const l=(64+145*crust+51*grain+560*slope)*(1-.19*z)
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
    d[i+3]=95+77*fog
  })
  const water=surfaceLayer(milk.canvas,10,96)
  scene.add(water.mesh)
  scene.background=new T.Color(0xd5efeb)
  scene.fog=new T.FogExp2(0xcceae6,.094)
  camera.position.set(.35,3.8,2.4)
  camera.lookAt(0,0,.03)
  const uv=water.mesh.geometry.attributes.uv, base=uv.array.slice()
  let time=0
  return dt=>{
    time+=dt
    for(let i=0;i<uv.count;i++){
      const u=base[i*2], v=base[i*2+1]
      uv.setXY(i,u+.009*Math.sin(32*v+time),v+.006*Math.cos(23*u+time*.6))
    }
    uv.needsUpdate=true
  }
}
