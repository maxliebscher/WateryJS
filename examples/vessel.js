import { surfaceLayer } from '../src/living/layers.js'
import * as T from 'three'
import { paint, pixels, noiseField, randomStream } from '../src/living/field.js'

export function vessel(scene,camera,warm){
  const c=paint(1024)
  // Unwrap the reflected room around the inside of a brushed metal lip.
  for(let x=0;x<1024;x++){
    const angle=x*Math.PI/512
    const light=Math.max(0,Math.cos(3*angle+.4))**12
    const window=Math.max(0,Math.sin(7*angle))**64
    const g=33+60*Math.sin(angle)**2+114*light+139*window
    const strip=c.createLinearGradient(0,0,0,1024)
    for(const [stop,scale] of [[0,.22],[.36,.71],[.68,1],[.78,2.4],[.88,.45],[.94,1.8],[1,.27]]){
      const l=g*scale
      strip.addColorStop(stop,`rgb(${l*(warm?1.08:.81)},${l},${l*(warm?.92:1.13)})`)
    }
    c.fillStyle=strip
    c.fillRect(x,0,1,1024)
  }
  const map=new T.CanvasTexture(c.canvas)
  map.colorSpace=T.SRGBColorSpace
  const profile=[[2.39,-.08],[2.39,.02],[2.4,.15],[2.415,.19],[2.44,.2],[2.46,.17],[2.47,.12]]
  const rim=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),192),
    new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  const counter=new T.Mesh(new T.RingGeometry(2.46,12,192),new T.MeshBasicMaterial({color:0x101215}))
  counter.rotation.x=-Math.PI/2
  counter.position.y=.12
  scene.add(rim,counter)
  camera.position.set(0,3.51,1.06)
  camera.lookAt(0,0,0)
}

// A shaded tarn continues underneath the transparent free slick.
export function tarn(scene) {
  const c=paint(768), n=noiseField(83)
  pixels(c,(u,v,data,i)=>{
    const ripples=n(18*u,124*v+n(u*9,v*8))
    const sky=Math.max(0,.64-v)*(.4+n(u*12,v*4))
    const l=7+sky*(40+85*ripples**3)
    data[i]=l*.74
    data[i+1]=l+9
    data[i+2]=l+13
    data[i+3]=255
  })
  const bed=surfaceLayer(c.canvas,20,1,false)
  bed.mesh.position.y=-.018
  scene.add(bed.mesh)
  const bank=paint(1024), r=randomStream(4)
  bank.fillStyle='#132526'
  bank.fillRect(0,460,1024,564)
  for(let i=0;i<3300;i++){
    const x=r()*1024,h=180*n(x*.009,1)*r()**3
    bank.strokeStyle=r()<.5?'#182a24':'#31443b'
    bank.lineWidth=.6+r()*2
    bank.beginPath()
    bank.moveTo(x,475)
    bank.quadraticCurveTo(x,465-h*.6,x+h*(r()-.5),455-h)
    bank.stroke()
  }
  const reeds=surfaceLayer(bank.canvas,14,1)
  reeds.mesh.rotation.x=Math.PI/2
  reeds.mesh.position.set(0,-.52,-5.7)
  scene.add(reeds.mesh)
}
