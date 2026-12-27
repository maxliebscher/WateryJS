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
  const layers=Array.from({length:count},()=>new Uint8ClampedArray(n*n*2))
  const r=randomStream(seed)
  function lens(k,x,y,a,b,t){
    const p=layers[k],c=Math.cos(t),s=Math.sin(t),w=Math.ceil(Math.abs(c)*a+b),h=Math.ceil(Math.abs(s)*a+b)
    const phase=r()*6
    for(let j=Math.max(0,Math.floor(y-h));j<Math.min(n,y+h);j++)
      for(let i=Math.max(0,Math.floor(x-w));i<Math.min(n,x+w);i++){
        const u=((i-x)*c+(j-y)*s)/a,v=((j-y)*c-(i-x)*s)/b
        const d=Math.sqrt(u*u+v*v)+.06*Math.sin(phase+u*5+v*2)
        if(d>1.3)continue
        const id=(j*n+i)*2,f=Math.min(1,b)
        p[id]=Math.max(p[id],255*f*ramp(1,.54,d))
        p[id+1]=Math.max(p[id+1],255*f*ramp(.54,.91,d)*ramp(1.3,.96,d)*(.52+.45*v))
      }
  }
  for(let i=0;i<(vessel?12500:3800);i++){
    const x=r()*n,y=r()*n,a=n*(.00048+(vessel?.002:.0048)*r()**12)*(vessel?.61:1)
    const stack=r()<.17,start=Math.floor(count*r())
    for(let k=0;k<count;k++)if(k===start||stack&&r()<.74){
      const size=a*(.6+.6*r())
      lens(k,x+k*.3,y+k*.14,size,size*.89,r()*6)
    }
  }
  // Offset nucleation sites form neighbouring fans. Stop at grain boundaries.
  if(vessel)for(let i=0;i<1300;i++){
    const t=i*.00484,x=Math.cos(t),y=Math.sin(t)
    const start=.038+.055*Math.sin(t*7)+.033*Math.sin(t*14)+.04*r()
    const phase=r()*5
    for(let j=0;j<25;j++){
      const d=start+j*.021+r()*.006,turn=.25*Math.sin(t*4+d*9)
      const u=.225+x*d+turn*.026,v=.24+y*d
      if(u<0||u>1||v<0||v>1||r()<.47+.34*Math.sin(13*t))continue
      const length=.001+.011*r()**2*(1+.6*Math.sin(phase+d*23))
      lens(Math.floor(count*r()),u*n,v*n,length*n,n*(n<1500?.0007:.00048),t+turn+(v>.45+u*.36?.72:0))
    }
  }
  return layers
}

// Impact coordinates span 72 cm. Radial seams meet a closed polygon.
// Each wedge has its own hinge and sinks towards the point of contact.
export function impactField(seed,n=512){
  const r=randomStream(seed+513),data=new Uint8ClampedArray(n*n*4)
  const count=13,tau=Math.PI*2,angles=[],lengths=[],drops=[]
  for(let i=0;i<count;i++){
    angles.push((i+.61*r())*tau/count)
    lengths.push(.069+.064*r())
    drops.push(.16+.84*r())
  }
  angles.push(angles[0]+tau)
  lengths.push(lengths[0])
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
    const x=(i/n-.5)*.72,y=(j/n-.5)*.72
    const radius=Math.hypot(x,y)
    let t=Math.atan2(y,x)+.04*Math.sin(33*x+25*y)+.011*Math.sin(113*y)
    if(t<angles[0])t+=tau
    let a=0
    while(t>angles[a+1])a++
    const u=t-angles[a],v=angles[a+1]-t
    const limit=Math.sin(u+v)/(Math.sin(u)/lengths[a+1]+Math.sin(v)/lengths[a])
    const gap=Math.min(u,v)*radius
    const hinge=limit-radius+.002*(r()-.5)
    const tip=Math.max(0,hinge/limit)
    const split=ramp(.002,0,gap)*ramp(.33,.125,radius)
    data[k]=255*tip*drops[a]
    data[k+1]=255*Math.max(split,ramp(.004,0,Math.abs(hinge)))
    data[k+2]=255*drops[a]
    data[k+3]=255*ramp(.002,-.001,Math.min(gap-.002,hinge))
  }
  return data
}
