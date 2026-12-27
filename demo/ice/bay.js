import {piece} from '../land/piece.js'
import {randomStream} from '../../src/ice/fracture.js'
import {timber} from './timber.js'

export function crane(t){
  const u=t*24/239,s=u*u*(3-2*u)
  return [-1.6+2.35*s,.34+3.46*s,2.1-7.5*(u*.54+s*.46),.16-.24*s,-.89+1.01*s]
}

// A glacial trough between two rocky spurs. All distances in metres.
// The same rectangular grid drives the browser, Cycles and planting.
function terrain(seed){
  const r=randomStream(seed),xs=[],zs=[],cm=[]
  for(let i=-96;i<=96;i++)xs.push(i*.62+.00015*i**3)
  for(let j=0;j<=96;j++){
    const d=12+.44*j+.000193*j**3
    if(d>105&&d<197)zs.push((zs.at(-1)-d)*.5)
    zs.push(-d)
  }
  function peak(x,z,c,d,h){
    const flank=x-c+.24*(z-d)
    return h-Math.abs(flank)*(flank<0?.91:1.28)-.89*Math.abs(z-d)
  }
  for(const z of zs)for(const x of xs){
    const y=-z
    const edge=39-17*Math.exp(-((x+19)**2)/105)-11*Math.exp(-((x-26)**2)/143)+1.4*Math.sin(x*.48)
    const rise=y-edge
    const hills=Math.max(peak(x,y,-44,153,64),peak(x,y,-9,162,52),
      peak(x,y,15,155,61),peak(x,y,76,144,59),peak(x,y,-115,158,73))
    const rock=4+3.6*Math.sin(x*.22+Math.sin(y*.16))+2.6*Math.cos(y*.25+x*.13)+r()*2.2+1.7*Math.sin(x*.77+y*.13)
    const bank=rise*(.114+.052*Math.sin(x*.18))+.46*Math.sin(.51*x+.31*y)+r()*.36
    const h=Math.max(rise<0?bank+rise*.48:bank,hills+rock)
    cm.push(Math.round(100*h))
  }
  const trees=[]
  for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
    const k=j*xs.length+i,y=cm[k]/100,x=xs[i],z=zs[j]
    if(y<.46||y>13||z< -89||Math.abs(x)>100||r()>.39+.18*Math.sin(.42*x+z*.17))continue
    trees.push([x,y,z,2+r()**1.25*(6+3*Math.sin(x*.21))])
  }
  return {xs,zs,cm,trees}
}

export function bay(seed){
  const scene=timber(seed^3501,true),r=randomStream(seed^7141)
  const {trees,...land}=terrain(seed)
  scene.trees=trees
  const rocks=Array.from({length:5},(_,id)=>{
    const {positions,indices}=piece({id,seed,rock:'granite',segments:8,size:[1,1,1],weathering:.47})
    return {positions:Array.from(positions),indices:Array.from(indices)}
  })
  // Each talus column is rooted in the sediment. Its upper support stays
  // below the slab even when viewed nearly parallel to the ice.
  const blocks=[]
  for(const [x,z,top,w] of [[-2.55,1.44,-.72,1.38],[.88,-1.7,-1.14,1.7],[-2.8,-4.8,-1.25,2.8],[3.1,-7,-1.6,4.4]]){
    let cap=top
    for(let i=0;cap> -11.9;i++){
      const span=w*(1+i*.36),h=span*(.66+r()*.32)
      blocks.push([i%5,x,z,cap-h/2,span,h,span*.85,r()*6.28])
      cap-=h*.56
    }
  }
  for(let j=1;j<land.zs.length;j++)for(let i=0;i<land.xs.length;i++){
    const h=land.cm[j*land.xs.length+i]/100
    if(h<.04||h>1.82||r()>.26)continue
    const w=.41+3.35*r()**3
    blocks.push([i%5,land.xs[i],land.zs[j],Math.max(.01,h-.14),w,w*.86,w*.74,r()*6.28])
  }
  const {air}=scene.marks
  for(const [x,z,scale] of [[-1.76,1.82,.044],[-1.42,1.7,.033],[-1.51,1.38,.026],[-1.05,.41,.097],[-.64,-1.9,.072]]){
    const layers=3+Math.floor(r()*3)
    for(let i=0;i<layers;i++){
      const u=x+.008*i+.012*(r()-.5),v=z+.01*i+.014*(r()-.5)
      const y=-.015-i*.116/layers
      air.push([u,y,v,scale*(.78+.22*r())*(1-.09*i),.0014])
      for(let j=0;j<7;j++){
        const a=r()*Math.PI*2,d=scale*(1.15+r())
        air.push([u+d*Math.cos(a),y-.006*r(),v+d*Math.sin(a),.001+.004*r()**3,.00051])
      }
    }
  }
  scene.crust=[[-1.86,1.59,.055],[-.7,-2.62,.105]]
  return {...scene,land,rocks,blocks}
}
