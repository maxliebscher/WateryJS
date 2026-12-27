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
    if(dry) return .145+.064*n(x*.9,z)+.17*fissure+.009*n(54*x,54*z)
    const u=x+.46*z+.45*n(x*2,z*2),v=z-.26*x+.31*n(x*3,z*2)
    const ledge=Math.hypot(u*.51,v*.74)+.35*n(x*1.6,z*2)+.18*n(x*6,z*5)
    const undercut=Math.tanh(9*(ledge-1.37))
    return rock-.29*(1+undercut)
  }
  pixels(ctx,(u,v,d,i)=>{
    const x=6*u-3,z=6*v-3
    if(dry){
      const oxide=n(x*1.6,z*1.4)+.38*n(x*6,z*6)+.14*n(x*31,z*31)
      const pit=Math.min(1,Math.max(0,(oxide-.91)*12))
      const l=12+rand()*28+43*n(x*3,z*3)+2900*(height(x,z)-height(x-.005,z-.005))
      d[i]=l+43*pit
      d[i+1]=l+12-9*pit
      d[i+2]=l+25-27*pit
      d[i+3]=255
      return
    }
    const grains=n(x*71,z*71)+.52*n(x*144,z*144)
    const l=15+92*n(5*x,6*z)+88*(grains-.76)+rand()*46+3000*(height(x,z)-height(x-.008,z-.008))
    d[i]=l; d[i+1]=l*.89; d[i+2]=l*.77; d[i+3]=255
  })
  if(dry){
    // An oblique spray fan breaks up into ribbons. Brine beads along
    // the outer front leave a narrow rim as their centres evaporate.
    for(let i=0;i<630000;i++){
      const x=rand(), y=rand(), u=x+.37*y, v=y-.37*x
      const curl=.19*n(4*u,5*v)+.06*n(9*u,16*v)
      const band=n(8*(u+curl),3*v)+.29*n(43*(u+curl),14*v)
      const density=band+.21*n(82*u,53*v)+.09*n(x*227,y*227)
      if(rand()>.92*Math.max(0,density-.4)**1.5) continue
      const radius=.31+rand()**6*1.52
      const tilt=.32+.63*(n(4*x,4*y)-.5)
      const shade=rand()
      ctx.fillStyle=shade<.34?'#e7ffffda':shade<.7?'#8bdfedf0':'#6aaebaad'
      ctx.beginPath()
      ctx.ellipse(x*1024,y*1024,radius,radius*(1.15+rand()),tilt,0,Math.PI*2)
      if(radius>1.46 && shade<.61){
        ctx.strokeStyle=ctx.fillStyle
        ctx.lineWidth=.48+rand()*.63
        ctx.stroke()
      }else ctx.fill()
      if(shade>.94 && band>.82){
        const run=rand()**2*32
        for(let j=0;j<run;j++){
          const dx=Math.sin(tilt)*j+(rand()-.5)*Math.sqrt(j)
          const dy=Math.cos(tilt)*j
          ctx.fillStyle=j%3?'#8de6ed8f':'#eaffffa5'
          ctx.fillRect(x*1024-dx,y*1024+dy,1.22,1.46)
        }
      }
    }
  }
  const stone=surfaceLayer(ctx.canvas,6,quality==='low'?160:320,false)
  const p=stone.mesh.geometry.attributes.position
  for(let i=0;i<p.count;i++) p.setY(i,height(p.getX(i),p.getZ(i)))
  if(!dry){
    shelter(stone.mesh.geometry)
    stone.mesh.material.vertexColors=true
  }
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
  if(dry) foam.wash(.194)
  else foam.surge(.169,2.4)
  if(dry) for(let i=0;i<126;i++) foam.update(.15)
  else for(let i=0;i<102;i++) foam.update(.033)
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
    const sky=.19+.26*Math.max(0,normal.getY(i))
    rgb.setXYZ(i,sky+1.94*sun,sky+1.7*sun,sky*1.35+1.34*sun)
  }
  geometry.setAttribute('color',rgb)
}
