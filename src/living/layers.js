import { CanvasTexture, SRGBColorSpace, PlaneGeometry, Mesh, MeshBasicMaterial } from 'three'
import { paint, noiseField, randomStream } from './field.js'

export function surfaceLayer(canvas, size, segments, transparent = true) {
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const geometry = new PlaneGeometry(size,size,segments,segments).rotateX(-Math.PI/2)
  const material = new MeshBasicMaterial({ map, transparent, depthWrite: !transparent })
  const mesh = new Mesh(geometry,material)
  return { mesh, dispose() { map.dispose(); geometry.dispose(); material.dispose() } }
}

export function createDuckweed({ size=6, seed=17, quality='high' }={}) {
  const low = quality === 'low', n = low ? 1536 : 4096
  const ctx=paint(n), noise=noiseField(seed), rand=randomStream(seed)
  ctx.scale(n,n)
  for (let i=0;i<190000;i++) {
    const x=rand(), y=rand(), zone=noise(x*6,y*6), detail=noise(x*39,y*39)
    const trail=Math.abs(x-.42-.14*Math.sin(y*8))
    if (zone+.23*detail < .29 || trail<.007+.018*detail || rand()>.65+zone*.6) continue
    const light=.27+.85*noise(x*5+9,y*5)**2+.19*detail
    const r=(.0007+rand()*.0012)*(1+zone*.35), species=rand()
    ctx.setTransform(n*r,0,0,n*r,n*x,n*y)
    ctx.rotate(rand()*6.28)
    const g=(112+rand()*105)*light
    for(let j=0;j<(species<.35?3:2);j++){
      ctx.rotate(species<.35?2.1:2.9)
      ctx.scale(.88,.88)
      ctx.beginPath()
      ctx.ellipse(.83,0,1.14,species<.2?.43:.84,0,0,6.29)
      ctx.fillStyle='rgba(10,26,2,.8)'
      ctx.lineWidth=.34
      ctx.stroke()
      ctx.fillStyle=`rgb(${g*(.39+species*.38)},${g},${g*.13})`
      ctx.fill()
      ctx.fillStyle='rgba(245,255,162,.42)'
      ctx.fillRect(.75,-.38,.54,.16)
    }
  }
  const layer=surfaceLayer(ctx.canvas,size,low?80:160)
  const p=layer.mesh.geometry.attributes.position, base=p.array.slice()
  const touches=new Float32Array(3*12)
  let next=0, active=false
  function touch(x,z) {
    touches[next++]=x
    touches[next++]=z
    touches[next++]=1
    next%=touches.length
    active=true
  }
  function update(dt) {
    if(!active) return
    active=false
    for(let i=2;i<touches.length;i+=3) {
      touches[i]=Math.max(0,touches[i]-dt*.12)
      if(touches[i]) active=true
    }
    for(let i=0;i<base.length;i+=3) {
      const x=base[i], z=base[i+2]
      let dx=0,dz=0,h=0
      for(let j=0;j<touches.length;j+=3) {
        const a=touches[j+2]
        if(!a) continue
        const u=x-touches[j], v=z-touches[j+1], d=Math.sqrt(u*u+v*v), t=(1-a)/.12
        const f=.17*a*a*Math.exp(-d*4)/(d+.012)
        dx+=u*f; dz+=v*f
        const s=d-1.1*t
        h+=.026*Math.sin(s*36)*Math.exp(-s*s*24-1.9*d)
      }
      p.setXYZ(i/3,x+dx,h,z+dz)
    }
    p.needsUpdate=true
  }
  return {...layer,touch,update}
}
