import { rills } from './rills.js'
import { tide } from './tide.js'
import * as T from 'three'
import { noiseField, paint, pixels, randomStream } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'
import { createClingingFoam } from '../src/living/foam.js'

export function rock(scene,quality,dry){
  const detail=dry && quality!=='low'?2:1
  const ctx=paint(1024*detail), n=noiseField(49), rand=randomStream(48)
  function height(x,z){
    const fissure=.11*n(3*x,4*z)+.045*n(11*x,11*z)+.017*n(32*x,32*z)
    if(dry) return .145+.064*n(x*.9,z)+.17*fissure+.009*n(54*x,54*z)
    // An exposed bedding plane continues inland. Two joint sets break
    // the seaward lip and feed narrow gullies between tilted blocks.
    const warp=.19*(n(4*x,4*z)-.5)+.038*n(17*x,17*z)
    const u=1.15*x+.64*z+warp+.62*n(x*1.6,z)
    const v=1.61*z-.73*x+warp+.47*n(x,z*2)+.55*n(Math.floor(u),32)
    const a=u-Math.floor(u), b=v-Math.floor(v)
    const joint=Math.min(a,1-a,b*.68,(1-b)*.68)
    const intact=n(2.4*x,3.8*z)
    const block=n(Math.floor(u),Math.floor(v))
    const edge=z+1.12-.29*x-.38*Math.abs(x)+.71*(n(2*x,z)-.5)+warp
    const lip=Math.min(1,Math.max(0,edge*4+.52*block))
    const hollow=Math.max(0,n(x*2.35,z*2.35)-.46)
    return -.36+.46*lip+.036*block+.021*(a-b)+.057*z
      -(.012+.148*intact**2)*Math.exp(-38*joint)-.24*hollow+.036*n(6*x,8*z)+.033*(n(x*12,z*15)-.5)+.012*n(x*46,z*46)
  }
  pixels(ctx,(u,v,d,i)=>{
    const x=6*u-3,z=6*v-3
    if(dry){
      const oxide=n(x*1.6,z*1.4)+.38*n(x*6,z*6)+.14*n(x*31,z*31)
      const pit=Math.min(1,Math.max(0,(oxide-.91)*12))
      const h=height(x,z)
      // Successive pinned contact lines concentrate brine into a
      // broken double rim at the last two stages of evaporation.
      const grain=n(53*x,61*z)+.38*n(129*x,103*z)
      const band=h+.003*(grain-.69)
      const outer=Math.exp(-(((band-.194)/.0023)**2))
      const inner=Math.exp(-(((band-.186)/.0014)**2))
      const brine=(outer+.61*inner)*Math.max(0,grain-.14)
      const l=12+rand()*28+43*n(x*3,z*3)+2900*(h-height(x-.005,z-.005))+119*brine
      d[i]=l+43*pit
      d[i+1]=l+12-9*pit+38*brine
      d[i+2]=l+25-27*pit+32*brine
      d[i+3]=255
      return
    }
    const grains=n(x*71,z*71)+.52*n(x*144,z*144)
    const l=19+78*n(5*x,6*z)+126*(grains-.76)+rand()*63+63*(n(31*x,42*z)-.5)
    d[i]=l; d[i+1]=l*.89; d[i+2]=l*.77; d[i+3]=255
  })
  if(dry){
    // An oblique spray fan breaks up into ribbons. Brine beads along
    // the outer front leave a narrow rim as their centres evaporate.
    ctx.scale(detail,detail)
    for(let i=0;i<630000*detail;i++){
      const x=rand(), y=rand(), u=x+.37*y, v=y-.37*x
      const curl=.19*n(4*u,5*v)+.06*n(9*u,16*v)
      const band=n(8*(u+curl),3*v)+.29*n(43*(u+curl),14*v)
      const density=band+.21*n(82*u,53*v)+.09*n(x*227,y*227)
      if(rand()>.92*Math.max(0,density-.4)**1.5) continue
      const radius=(.27+rand()**8*1.19)/Math.sqrt(detail)
      const tilt=.32+.63*(n(4*x,4*y)-.5)
      const shade=rand()
      ctx.fillStyle=shade<.34?'#e7ffffda':shade<.7?'#8bdfedf0':'#6aaebaad'
      ctx.beginPath()
      ctx.ellipse(x*1024,y*1024,radius,radius*(1.15+rand()),tilt,0,Math.PI*2)
      if(radius>1.12/Math.sqrt(detail) && shade<.61){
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
  const segments=dry?(quality==='low'?160:320):(quality==='low'?112:192)
  const stone=surfaceLayer(ctx.canvas,6,segments,false)
  const p=stone.mesh.geometry.attributes.position
  for(let i=0;i<p.count;i++) p.setY(i,height(p.getX(i),p.getZ(i)))
  if(!dry){
    shelter(stone.mesh.geometry)
    colonies(scene,height,quality==='low')
    stone.mesh.material.vertexColors=true
  }
  scene.add(stone.mesh)
  if(dry) efflorescence(scene,stone.mesh.geometry,quality==='low')
  let water
  if(!dry){
    scene.background=new T.Color(0xc0d6df)
    scene.fog=new T.FogExp2(0xacc7cb,.072)
    water=tide(scene,height,quality==='low')
  }
  const foam=createClingingFoam({quality,height,segments})
  if(dry) foam.wash(.194)
  else foam.surge(.169,2.4)
  if(dry){
    for(let i=0;i<126;i++) foam.update(.15)
    foam.update=()=>{}
  }
  else for(let i=0;i<102;i++) foam.update(.033)
  if(water){
    const advance=foam.update
    const trickle=rills(foam.mesh,p,quality==='low')
    for(let i=0;i<12;i++) water(.065)
    foam.update=dt=>{
      advance(dt)
      trickle(dt)
      water(dt)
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
    const wet=Math.min(1,Math.max(0,(p.getY(i)-.015)*8))
    const sky=.19+.26*Math.max(0,normal.getY(i))
    const diffuse=(sky+1.7*sun)*(.24+.76*wet)
    rgb.setXYZ(i,diffuse*1.13,diffuse,diffuse*(1.12-.22*wet))
  }
  geometry.setAttribute('color',rgb)
}

// Salt plates form in clusters along the last wet contour. Align each
// cluster to the rendered triangle so it stays attached on pitted metal.
function efflorescence(scene, terrain, low) {
  const rand=randomStream(95), noise=noiseField(26)
  const { position }=terrain.attributes, index=terrain.index
  const p=new T.Vector3(), a=new T.Vector3(), b=new T.Vector3()
  const normal=new T.Vector3(), up=new T.Vector3(0,1,0)
  const shape=new T.BoxGeometry(1,1,1)
  const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),low?2400:43000)
  const cube=new T.Object3D(), tint=new T.Color()
  let count=0
  for(let i=0;i<mesh.count*2 && count<mesh.count;i++){
    const face=Math.floor(rand()*index.count/3)*3
    p.fromBufferAttribute(position,index.getX(face))
    a.fromBufferAttribute(position,index.getX(face+1)).sub(p)
    b.fromBufferAttribute(position,index.getX(face+2)).sub(p)
    const u=Math.sqrt(rand()),v=rand()
    p.addScaledVector(a,u*v).addScaledVector(b,u*(1-v))
    if(Math.abs(p.y-.191)>.004+.003*rand() || noise(4*p.x,6*p.z)<.33) continue
    normal.crossVectors(a,b).normalize()
    const size=(.004+.016*rand()**3)*(low?1.31:1)
    for(let j=0;j<(low?2:4) && count<mesh.count;j++){
      const span=size/(1+.43*j)
      cube.position.copy(p).addScaledVector(normal,.0027)
      cube.position.addScaledVector(a,j*.047).addScaledVector(b,(rand()-.5)*.24)
      cube.quaternion.setFromUnitVectors(up,normal)
      cube.rotateY(rand()*1.57)
      cube.rotateX(rand()*.7)
      cube.scale.set(span,span*(.32+.43*rand()),span*.81)
      cube.updateMatrix()
      mesh.setMatrixAt(count,cube.matrix)
      const l=.21+.63*rand()
      mesh.setColorAt(count++,tint.setRGB(l*.65,l,l*1.04))
    }
  }
  mesh.count=count
  const light=new T.DirectionalLight(0xfffaf0,2.4)
  light.position.set(-4,2,1.3)
  scene.add(mesh,light,new T.HemisphereLight(0xebffff,0x335064,1.3))
}

// A fluted shell with a recessed aperture. Only colonies inside the
// intertidal strip survive, and young shells collect around older ones.
function colonies(scene,height,low){
  const rand=randomStream(918)
  const profile=[[1,-.76, .27],[.84,.31,.61],[.51,.94,1],[.32,.81,.56],[.23,.43,.045],[0,.38,.015]]
  const shell=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),10)
  const p=shell.attributes.position, rgb=new T.BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
    const rib=Math.floor(i/profile.length)%2
    const l=profile[i%profile.length][2]*(1-.29*rib)
    p.setY(i,p.getY(i)+.15*rib)
    rgb.setXYZ(i,l,l*.85,l*.59)
  }
  shell.setAttribute('color',rgb)
  const mesh=new T.InstancedMesh(shell,new T.MeshBasicMaterial({vertexColors:true}),low?650:2400)
  const t=new T.Object3D(), up=new T.Vector3(0,1,0), normal=new T.Vector3(), tint=new T.Color()
  let count=0
  for(let k=0;k<450 && count<mesh.count;k++){
    const cx=rand()*4-2, cz=rand()*1.9-1.28
    const span=5+rand()**2*42
    for(let j=0;j<span && count<mesh.count;j++){
      const a=j*2.4, r=.019*Math.sqrt(j)
      const x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r,h=height(x,z)
      if(h<.017||h>.126||rand()<.19) continue
      normal.set(height(x-.014,z)-height(x+.014,z),.028,height(x,z-.014)-height(x,z+.014)).normalize()
      const s=.008+.014*rand()*(1-.64*j/span)
      t.position.set(x,h-.002,z)
      t.quaternion.setFromUnitVectors(up,normal)
      t.scale.set(s,s*(.63+rand()*.54),s)
      t.updateMatrix()
      mesh.setMatrixAt(count,t.matrix)
      mesh.setColorAt(count++,tint.setScalar(.32+.73*rand()))
    }
  }
  mesh.count=count
  scene.add(mesh)
}
