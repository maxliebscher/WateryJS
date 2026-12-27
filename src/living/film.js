import { bubbles } from './bubbles.js'
import { noiseField, randomStream, paint, pixels } from './field.js'
import { surfaceLayer } from './layers.js'

// Backtrack a characteristic through two compact, incompressible rotations.
// Integrate oscillating angular velocity analytically to avoid cumulative diffusion.
export function advectFilm(uv,base,time){
  const first=1.6*Math.sin(.17*time), second=1.2*Math.sin(.23*time)
  for(let i=0;i<base.length;i+=2){
    let x=base[i], y=base[i+1]
    for(let k=0;k<2;k++){
      const dx=x-(k?.34:.62),dy=y-(k?.58:.42)
      const w=Math.max(0,1-(dx*dx+dy*dy)*9)
      const a=w*w*(k?first:second), c=Math.cos(a)-1,s=Math.sin(a)
      x+=dx*c-dy*s
      y+=dx*s+dy*c
    }
    uv[i]=x
    uv[i+1]=y
  }
}

export function createSurfaceFilm({size=6,quality='high',seed=83,warm=false}={}){
  const low=quality==='low', ctx=paint(low?768:2048)
  const n=noiseField(seed), r=randomStream(seed)
  pixels(ctx,(x,y,data,i)=>{
    const a=4*x+1.6*n(5*x,4*y),b=5*y+n(3*x,5*y)
    const w=n(a,b)+.22*n(a*4,b*4)+.034*n(a*17,b*17)+.008*n(x*330,y*330)
    const g=18+125*w+16*Math.sin(52*w)+9*Math.sin(143*w)+16*r()+42*n(8*x,8*y)**4
    data[i]=warm?g*1.25:g*.87
    data[i+1]=warm?g*.84:g
    data[i+2]=warm?g*.47:g*1.07
    data[i+3]=Math.min(239,g*1.65)
  })
  const layer=surfaceLayer(ctx.canvas,size,low?80:192)
  const uv=layer.mesh.geometry.attributes.uv, base=uv.array.slice()
  const raft=bubbles(low?260:560,size,seed)
  layer.mesh.add(raft.mesh)
  let time=0
  function update(dt){
    time+=dt
    raft.update(dt)
    advectFilm(uv.array,base,time)
    uv.needsUpdate=true
  }
  return {...layer,update,dispose(){ raft.dispose(); layer.dispose() }}
}
