import {randomStream,ramp} from '../../src/ice/fracture.js'
import {iceMarks} from '../../src/ice/marks.js'

export function timber(seed){
  const r=randomStream(seed),wood=[],trees=[]
  function stem(x,y,z,X,Y,Z,radius){
    wood.push([x,y,z,X,Y,Z,radius])
    for(let j=0;j<14;j++){
      const root=j<4,t=root?0:r(),a=r()*6.28
      let u=x+t*(X-x),v=y+t*(Y-y),w=z+t*(Z-z)
      let width=radius*(root?.29:.13)*(1-t*.7)
      const length=(root?.35:r()**3+.035)*(.4+r())
      for(let k=0;k<4;k++){
        const b=a+k*.21,p=u+Math.cos(b)*length*.25,q=v+length*(k-1.6)*.08,s=w+Math.sin(b)*length*.25
        if(q>-.22)break
        wood.push([u,v,w,p,q,s,width])
        u=p;v=q;w=s;width*=.68
      }
    }
  }
  stem(-2,-.92,-2,3,-.48,.5,.122)
  stem(1,-.72,-4,-1.7,-1.36,2,.079)
  for(let i=0;i<320;i++){
    const x=r()*23-11,z=r()*31-23,a=r()*6.28,l=3+r()*10
    const y=-1.42-11*r(),upright=i%21===0
    stem(x,upright?-13:y,z,x+(upright?.5:l*Math.cos(a)),upright?-.16:y-2*r(),
      z+(upright?.2:l*Math.sin(a)),.028+.122*r()**2)
  }
  for(let i=0;i<580;i++){
    const x=r()*120-60,d=r()**1.5*25
    trees.push([x,d*.14,-32-d,4+r()*8])
  }
  const marks=iceMarks({seed})
  // Two overlapping turns. Shavings collect on the loaded edge.
  for(const [cx,cz,radius] of [[1.14,.36,1.42],[-.84,-1.23,1.62]]){
    let x,z
    for(let i=0;i<=120;i++){
      const a=i*.021-1.22+(cx>0?Math.PI:0),c=Math.cos(a),s=Math.sin(a)
      const u=cx+c*radius,v=cz+s*radius
      if(i){
        marks.cuts.push([x,z,u,v])
        const pressure=Math.max(0,.52+.48*Math.sin(a*9)+.22*Math.cos(a*17))
        for(let j=0;j<pressure*7;j++){
          const t=r(),burr=.001+r()**4*.027
          marks.chips.push([x+(u-x)*t+c*burr,z+(v-z)*t+s*burr,.0006+r()**3*.004])
        }
      }
      x=u;z=v
    }
  }
  for(let i=0;i<32;i++){
    const radius=.001+.011*r()**4
    marks.air.push([r()*3-1,-.012-r()*.12,r()*2-1,radius,radius*.42])
  }
  for(let j=0;j<5;j++)marks.air.push([.36+.002*j,-.025-.023*j,.19,.014-.001*j,.002])
  return {wood,trees,marks,fog:[.002,.103,.155],loss:[.71,.19,.135]}
}

export function shot(view,t){
  if(view==='trunks')return [0,.83,.14,.12,-.97]
  if(view==='shore')return [-1,.74,-7,.14,-.024]
  if(view==='far')return [0,6,9,0,-.32]
  if(view==='down')return [.5,1.7,.81,-.09,-1.32]
  if(view!=='glide')throw RangeError(view)
  return [.3*Math.sin(t),1.7,2-2*t,.08*Math.sin(t*.6),-1.34+1.26*ramp(.6,6,t)]
}
