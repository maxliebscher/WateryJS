import {randomStream} from './fracture.js'

/** Metres, surface at y=0. Each sheet segment retains the signed path direction. */
export function iceMarks({seed=6138,thickness=.15}={}){
  if(!Number.isFinite(seed)||!(thickness>.02&&thickness<2))throw RangeError('Invalid ice column')
  const r=randomStream(seed),chips=[],air=[],faults=[],cuts=[]
  for(let i=0;i<240;i++){
    const x=r()*14-7,z=r()*20-15,size=.001+.019*r()**5
    const n=r()<.13?6:1
    for(let j=0;j<n;j++){
      const radius=size*(.5+r()*.5)
      const depth=n===1?.15+.7*r():.1+.15*j
      air.push([x+j*.0006,-thickness*depth,z,radius,Math.min(thickness*.04,radius*(n===1?.55:.14))])
    }
  }
  for(let i=0;i<46;i++){
    const cut=i<28,angle=r()*6.28,turn=(cut?.18+r()*.35:i%2?.006:.75)*(r()<.5?-1:1)
    let x=r()*10-5,z=r()*17-13,a=angle
    for(let j=0;j<110;j++){
      const u=x,v=z
      a+=turn*.07+(cut?0:(r()-.5)*.032)
      const dx=Math.cos(a),dz=Math.sin(a)
      x+=dx*.07;z+=dz*.07
      if(!cut){
        faults.push([u,v,x,z])
        continue
      }
      cuts.push([u,v,x,z])
      if(Math.sin(j*.21+i)+r()<.35)continue
      for(let k=0;k<4;k++){
        const w=.001+r()**4*.016,t=.07*r()
        chips.push([u+t*dx-w*dz,v+t*dz+w*dx,.0005+.002*r()**3])
      }
    }
  }
  for(let i=0;i<1500;i++)chips.push([r()*12-6,r()*20-15,.0004+.004*r()**8])
  return {thickness,chips,air,faults,cuts}
}
