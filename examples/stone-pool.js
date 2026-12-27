import * as T from 'three'
import { noiseField, paint, pixels, randomStream } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'
import { createClingingFoam } from '../src/living/foam.js'

export function rock(scene,quality,dry){
  const ctx=paint(1024), n=noiseField(49), rand=randomStream(48)
  function height(x,z){
    const fissure=.11*n(3*x,4*z)+.045*n(11*x,11*z)+.017*n(32*x,32*z)
    const strata=.06*Math.tanh(7*Math.sin(5*x+8*z+n(x*3,z*3)*2))
    const rock=.13*n(2*x,z)+fissure+.47*strata-.03*z
    if(dry) return rock
    const u=x+.46*z+.45*n(x*2,z*2),v=z-.26*x+.31*n(x*3,z*2)
    const ledge=Math.hypot(u*.51,v*.74)+.35*n(x*1.6,z*2)+.18*n(x*6,z*5)
    const undercut=Math.tanh(9*(ledge-1.37))
    return rock-.29*(1+undercut)
  }
  pixels(ctx,(u,v,d,i)=>{
    const x=6*u-3,z=6*v-3
    const l=13+90*n(5*x,6*z)+rand()*74+9400*(height(x,z)-height(x-.008,z-.008))
    d[i]=l; d[i+1]=l*(dry?1.06:.89); d[i+2]=l*(dry?1.12:.77); d[i+3]=255
  })
  if(dry){
    for(let i=0;i<165000;i++){
      const x=rand(),y=rand(), band=n(6*x,4*y)+.23*n(22*x,22*y)
      if(rand()>band**5) continue
      ctx.fillStyle=rand()<.4?'#d8ffffb0':'#a4e7e399'
      const radius=.5+rand()**7*3
      ctx.fillRect(x*1024,y*1024,radius,radius*1.35)
    }
  }
  const stone=surfaceLayer(ctx.canvas,6,quality==='low'?160:320,false)
  const p=stone.mesh.geometry.attributes.position
  for(let i=0;i<p.count;i++) p.setY(i,height(p.getX(i),p.getZ(i)))
  scene.add(stone.mesh)
  let water,base
  if(!dry){
    scene.background=new T.Color(0xc0d6df)
    scene.fog=new T.FogExp2(0xacc7cb,.072)
    const sea=paint(1536)
    pixels(sea,(x,y,d,i)=>{
      const h=n(x*7,y*13), v=n(x*21+h*3,y*42+h*3)
      const filament=n(49*x+v,52*y+h)
      const crest=Math.max(0,1-12*Math.abs(v-.54+.17*filament))
      const l=15+h*67+v*36+178*crest*(.08+filament)*n(x*12,y*17)**2+150*Math.max(0,filament+v+rand()*.36-1.42)+rand()*22
      d[i]=l*.82; d[i+1]=l+35; d[i+2]=l+44; d[i+3]=255
    })
    water=surfaceLayer(sea.canvas,28,192,false)
    const map=water.mesh.material.map
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.set(4,4)
    base=water.mesh.geometry.attributes.uv.array.slice()
    water.mesh.position.y=-.065
    scene.add(water.mesh)
  }
  const foam=createClingingFoam({quality,height})
  foam.wash(dry?.194:.177)
  if(dry) for(let i=0;i<126;i++) foam.update(.15)
  else for(let i=0;i<24;i++) foam.update(.05)
  if(water){
    const advance=foam.update, uv=water.mesh.geometry.attributes.uv
    const position=water.mesh.geometry.attributes.position
    let time=0
    foam.update=dt=>{
      advance(dt)
      time+=dt
      for(let i=0;i<position.count;i++){
        const u=base[2*i],v=base[2*i+1]
        const swell=Math.sin(u*96+v*76+time*2.7), chop=Math.cos(v*292-u*56-time*4.6)
        position.setY(i,.042*swell+.017*chop)
        uv.setXY(i,u+.0015*chop,v+.002*swell)
      }
      position.needsUpdate=true
      uv.needsUpdate=true
    }
  }
  return foam
}
