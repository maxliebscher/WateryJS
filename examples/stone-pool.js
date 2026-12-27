import { noiseField, paint, pixels, randomStream } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'
import { createClingingFoam } from '../src/living/foam.js'

export function rock(scene,quality,dry){
  const ctx=paint(1024), n=noiseField(49), rand=randomStream(48)
  function height(x,z){
    return .23*n(x,z)+.08*n(x*3,z*3)+.038*n(11*x,11*z)+.011*n(x*37,z*37)-.04*z-(dry?0:Math.max(0,Math.max(Math.abs(x+.3)*.65,Math.abs(z-.31))+.32*n(2*x,z*2)+.18*n(x*7,z*7)-1.52)*1.12)
  }
  pixels(ctx,(u,v,d,i)=>{
    const x=6*u-3,z=6*v-3
    const l=35+100*n(5*x,6*z)+rand()*52+6400*(height(x,z)-height(x-.008,z-.008))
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
    const sea=paint(1024)
    pixels(sea,(x,y,d,i)=>{
      const h=n(x*7,y*13), v=n(x*21+h*3,y*42+h*3)
      const l=12+h*62+v*34+180*Math.max(0,(v+n(65*x+h,96*y+v)+rand()*.32-1.42)*2)
      d[i]=l*.82; d[i+1]=l+35; d[i+2]=l+44; d[i+3]=255
    })
    water=surfaceLayer(sea.canvas,7,80,false)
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
        const swell=Math.sin(u*24+v*19+time*2.7), chop=Math.cos(v*73-u*14-time*4.6)
        position.setY(i,.042*swell+.017*chop)
        uv.setXY(i,u+.005*chop,v+.008*swell)
      }
      position.needsUpdate=true
      uv.needsUpdate=true
    }
  }
  return foam
}
