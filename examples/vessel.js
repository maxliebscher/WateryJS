import * as T from 'three'
import { paint } from '../src/living/field.js'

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
  camera.position.set(0,4.41,1.06)
  camera.lookAt(0,0,0)
}
