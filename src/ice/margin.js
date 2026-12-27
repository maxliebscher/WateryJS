import {BufferGeometry,Float32BufferAttribute} from 'three'
import {randomStream} from './fracture.js'

// One indexed patch in the same local XY frame as the bed. The shader
// samples its height at every vertex, then adds local Z for rafting.
// U above 1 marks a relief feature and encodes its baked light level.
export function iceMargin(cover,size,seed,light){
  const {data,width:n}=cover.image,r=randomStream(seed+8921)
  const xyz=[],uv=[],ids=[]
  function vertex(x,y,h,light){
    xyz.push(x*size,-y*size,h*size)
    uv.push(2+light,0)
    return uv.length/2-1
  }
  for(let i=0;i<(light?24000:62000);i++){
    const x=r()-.5,y=(r()-.5)*.57
    const k=4*(Math.floor((x+.5)*n)+n*Math.floor((y+.5)*n))
    if(!data[k+2]||data[k]<18||data[k]>239&&data[k+1]<9)continue
    const ice=data[k]/255
    if(r()>ice*.83+.15)continue
    const pieces=1+Math.floor(r()**2*6)
    for(let piece=0;piece<pieces;piece++){
      const cx=x+.011*(r()-.5),cy=y+.005*(r()-.5)
      const a=.00032+.0028*r()**3,b=a*(.27+r()*.7),t=r()*Math.PI
      const c=Math.cos(t),s=Math.sin(t),sides=4+Math.floor(4*r())
      const h=.00018+a*(.09+.21*r()),shade=(.08+.31*r())*(.48+ice)
      const base=xyz.length/3
      for(let j=0;j<sides;j++){
        const angle=-j*Math.PI*2/sides
        const u=Math.cos(angle)*(.65+.35*r()),v=Math.sin(angle)
        const dx=a*u*c-b*v*s,dy=a*u*s+b*v*c
        vertex(cx+dx,cy+dy,h*(1+.69*u),shade*(.9+.1*v))
        vertex(cx+dx,cy+dy,-.00015,.048)
      }
      for(let j=0;j<sides;j++){
        const p=base+2*j,q=base+2*((j+1)%sides)
        if(j>0&&j<sides-1)ids.push(base,p,q)
        ids.push(p,p+1,q,q,p+1,q+1)
      }
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(ids)
  return geo
}
