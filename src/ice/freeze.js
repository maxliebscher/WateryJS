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
        if(vessel&&a>b*3){
          const wall=ramp(1.18,.76,d)
          p[id]=Math.max(p[id],wall*130)
          p[id+1]=Math.max(p[id+1],wall*ramp(-.36,.62,v)*184)
          continue
        }
        p[id]=Math.max(p[id],255*f*ramp(1,.54,d))
        // Transform the elliptical rim back to sheet coordinates so every
        // gas disc catches the same raking sun, regardless of its rotation.
        const along=.25*(u*c-v*s)+.966*(u*s+v*c)
        const glow=vessel?.52+.45*v:.22+.56*Math.max(0,along)+.14*along*along
        p[id+1]=Math.max(p[id+1],255*f*ramp(.61,.96,d)*ramp(1.27,.97,d)*glow)
      }
  }
  for(let i=0;i<(vessel?18800:3800);i++){
    const x=r()*n,y=r()*n,a=n*(.00048+(vessel?.0028:.0048)*r()**12)*(vessel?.61:1)
    const stack=r()<.17,start=Math.floor(count*r())
    for(let k=0;k<count;k++)if(k===start||stack&&r()<.74){
      const size=a*(.6+.6*r())
      lens(k,x+k*.3,y+k*.14,size,size*(vessel?.89:.82),r()*6)
    }
  }
  // Needles advance in rows from competing fronts. A grain boundary
  // terminates one family and admits the next at a different angle.
  if(vessel){
    const families=[[.07,.21,-.05,1.33],[.57,-.24,1.25,1.93],[1.13,.37,2.1,3.55]]
    for(let i=0;i<families.length;i++){
      const [x,y,start,end]=families[i]
      for(let t=start;t<end;t+=.0018+r()*.004){
        const phase=r()*6.28,layer=Math.floor(r()*count)
        const density=.47+.31*Math.sin(t*21)+.16*Math.sin(66*t)
        for(let d=.16+r()*.03;d<1;d+=.008+.021*r()){
          const bend=.018*Math.sin(d*12+4*t)
          const u=x+d*Math.cos(t+bend),v=y+d*Math.sin(t+bend)
          const front=u+.012*Math.sin(115*v+u*44)-.06*Math.sin(v*13)-v*.29
          const zone=front<.26?0:front<.51?1:2
          if(i!==zone||r()>density||Math.hypot(u-.5,v-.5)>.36)continue
          const length=.0017+r()**1.5*.011*(1+.6*Math.sin(phase+d*27))
          lens(layer,u*n,v*n,length*n,n*(n<1500?.001:.00079),t+bend+.12*Math.cos(d*12+4*t))
        }
      }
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
