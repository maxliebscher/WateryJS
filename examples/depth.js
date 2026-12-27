import * as T from 'three'
import { noiseField, randomStream, paint, pixels } from '../src/living/field.js'
import { bubbles } from '../src/living/bubbles.js'
import { surfaceLayer } from '../src/living/layers.js'

function mineral(scene){
  const n=noiseField(74),r=randomStream(824), ctx=paint(1536)
  pixels(ctx,(x,y,d,i)=>{
    const a=2.12*(x-.49), b=3.35*(y-.6)
    const h=Math.sqrt(a*a+b*b)+.73*n(8*x,8*y)+.29*n(28*x,28*y)+.074*n(104*x,104*y)+.036*r()
    const l=125*n(x*7,y*7)+65*n(x*25,y*25)+85*n(x*160,y*160)+80*r()
    const rim=Math.max(0,1-5*Math.abs(h-1.28))
    const g=h>1.17?l*.47+95*rim+285*(.65-y):24+80*n(x*3,y*3)+125*(.63-y)+62*n(6*x,6*y)+25*n(52*x,52*y)
    d[i]=g
    d[i+1]=g+(h>1.17?15:72)
    d[i+2]=g+(h>1.17?10:73)
    d[i+3]=255
  })
  const floor=surfaceLayer(ctx.canvas,10,1,false)
  scene.add(floor.mesh)
  const gas=bubbles(280,10,71,true)
  scene.add(gas.mesh)
  return gas.update
}

export function depth(scene,camera,spring){
  camera.position.set(0,6,.001)
  camera.lookAt(0,0,0)
  const r=randomStream(61), ctx=paint(256)
  const glow=ctx.createRadialGradient(128,128,0,128,128,128)
  glow.addColorStop(0,'#cfffffff')
  glow.addColorStop(.24,'#60eaff87')
  glow.addColorStop(1,'#00aaff00')
  ctx.fillStyle=glow
  ctx.fillRect(0,0,256,256)
  const map=new T.CanvasTexture(ctx.canvas)
  const particles=new T.BufferGeometry(), p=new T.BufferAttribute(new Float32Array(3600),3)
  for(let i=0;i<p.count;i++) p.setXYZ(i,10*r()-5,5*r(),6*r()-3)
  particles.setAttribute('position',p)
  scene.add(new T.Points(particles,new T.PointsMaterial({map,size:.038,transparent:true,opacity:.43,depthWrite:false})))
  let rise
  if(spring){
    rise=mineral(scene)
  }else{
    scene.background=new T.Color(0x003780)
    camera.position.set(1.25,4.7,2.1)
    camera.lookAt(0,1.05,0)
    const source=new T.PointLight(0x5bddff,62)
    source.position.set(-1,-1,.3)
    scene.add(source,new T.AmbientLight(0x479cfe,.6))
    scene.fog=new T.FogExp2(0x004594,.142)
    const pipe=new T.CylinderGeometry(.082,.16,5.5,20)
    const dark=new T.MeshStandardMaterial({color:0x135599,metalness:.2})
    for(let i=0;i<9;i++){
      const group=new T.Group()
      group.position.set((i%3-1)*1.48,-.4+r()*.4,(Math.floor(i/3)-1)*1.36)
      scene.add(group)
      const halo=new T.Sprite(new T.SpriteMaterial({map,opacity:.25,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
      halo.scale.setScalar(4.7)
      group.add(halo)
      const core=new T.Mesh(new T.RingGeometry(.26,.53,48),new T.MeshBasicMaterial({color:0x48d7ff,fog:false}))
      core.rotation.x=-Math.PI/2
      group.add(core)
      const rod=new T.Mesh(pipe,dark)
      rod.position.set(.13,2.7,-.46)
      rod.rotation.x=-.17
      group.add(rod)
      for(let j=0;j<18;j++){
        const angle=j*Math.PI/9
        const fin=new T.Mesh(new T.BoxGeometry(.37,.042,.044),dark)
        fin.position.set(.416*Math.cos(angle),.033,.416*Math.sin(angle))
        fin.rotation.y=-angle
        group.add(fin)
      }
      for(let j=0;j<5;j++){
        const collar=new T.Mesh(new T.CylinderGeometry(.145,.145,.12,20),dark)
        collar.position.y=j-.8
        rod.add(collar)
      }
    }
  }
  return {mesh:new T.Group(),update(dt){
    rise?.(dt)
    for(let i=0;i<p.count;i++) p.setZ(i,p.getZ(i)<-3?3:p.getZ(i)-dt*(.03+.00006*i))
    p.needsUpdate=true
  }}
}
