import {randomStream,ramp} from './fracture.js'
import {makeWaterGrain} from '../microstructure.js'

// Periodic spectral noise. Bilinear reconstruction keeps the larger
// wavelengths continuous across the pixel grid.
export function freezeNoise(seed){
  const g=makeWaterGrain(seed,256)
  const at=(x,y)=>g[4*((x&255)+256*(y&255))+2]/255-.5
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
    return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b
  }
}

// Red and green encode extinction and scattering of trapped air.
// Draw successive bursts at the same site, staggered as the front falls.
export function gasLayers(seed,n,count,vessel){
  const layers=Array.from({length:count},()=>new Uint8ClampedArray(n*n*4))
  const r=randomStream(seed)
  function lens(k,x,y,a,b,t){
    const p=layers[k],c=Math.cos(t),s=Math.sin(t),w=Math.ceil(Math.abs(c)*a+b),h=Math.ceil(Math.abs(s)*a+b)
    const phase=r()*6
    for(let j=Math.max(0,Math.floor(y-h));j<Math.min(n,y+h);j++)
      for(let i=Math.max(0,Math.floor(x-w));i<Math.min(n,x+w);i++){
        const u=((i-x)*c+(j-y)*s)/a,v=((j-y)*c-(i-x)*s)/b
        const d=Math.sqrt(u*u+v*v)+.06*Math.sin(phase+u*5+v*2)
        if(d>1.3)continue
        const id=(j*n+i)*4,f=Math.min(1,b)
        p[id]=Math.max(p[id],255*f*ramp(1,.54,d))
        p[id+1]=Math.max(p[id+1],255*f*ramp(.54,.91,d)*ramp(1.3,.96,d)*(.52+.45*v))
      }
  }
  for(let i=0;i<(vessel?4500:3800);i++){
    const x=r()*n,y=r()*n,a=n*(.00048+.0048*r()**12)*(vessel?.48:1)
    const stack=r()<.17,start=Math.floor(count*r())
    for(let k=0;k<count;k++)if(k===start||stack&&r()<.74){
      const size=a*(.6+.6*r())
      lens(k,x+k*.3,y+k*.14,size,size*.89,r()*6)
    }
  }
  if(vessel)for(let i=0;i<740;i++){
    const t=i*.0085,x=Math.cos(t),y=Math.sin(t)
    for(let j=0;j<20;j++){
      const d=.12+j*.019+r()*.009,turn=.18*Math.sin(t*7+d*11)
      const u=.5+x*d+turn*.04,v=.5+y*d
      lens(Math.floor(count*r()),u*n,v*n,n*(.002+r()*.01),n*.00086,t+turn)
    }
  }
  return layers
}
