import {piece} from '../land/piece.js'
import {randomStream} from '../../src/ice/fracture.js'
import {timber} from './timber.js'

export function crane(t){
  const u=t*24/239,s=u*u*(3-2*u)
  return [-1.6+2.35*s,.34+3.46*s,2.1-7.5*(u*.54+s*.46),.16-.24*s,-.89+.97*s]
}

// A glacial trough between two rocky spurs. All distances in metres.
// The same rectangular grid drives the browser, Cycles and planting.
function terrain(seed){
  const r=randomStream(seed),xs=[],zs=[],cm=[]
  for(let i=-96;i<=96;i++)xs.push(i*.62+.00015*i**3)
  for(let j=0;j<=96;j++)zs.push(-(12+.44*j+.000193*j**3))
  function peak(x,z,c,d,h){
    return h-1.08*Math.abs(x-c)-.85*Math.abs(z-d)
  }
  for(const z of zs)for(const x of xs){
    const y=-z
    const edge=39-17*Math.exp(-((x+19)**2)/105)-11*Math.exp(-((x-26)**2)/143)+1.4*Math.sin(x*.48)
    const rise=y-edge
    const hills=Math.max(peak(x,y,-44,153,67),peak(x,y,-9,162,52),
      peak(x,y,15,155,61),peak(x,y,76,144,72),peak(x,y,-115,158,73))
    const rock=4+3.6*Math.sin(x*.22+Math.sin(y*.16))+2.6*Math.cos(y*.25+x*.13)+r()*3.8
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
  for(const [x,z,top,w] of [[-2.42,1.44,-.52,1.32],[.68,-1.7,-.86,2.1],[-2.8,-4.8,-1.25,2.8],[3.1,-7,-1.6,4.4]]){
    for(let i=0;i<7;i++){
      const cap=top-i*.63,h=cap+11.9
      blocks.push([i%5,x+(r()-.5)*i,z+(r()-.5)*i,cap-h/2,w,h,w*.85,r()*6.28])
    }
  }
  for(let j=1;j<land.zs.length;j++)for(let i=0;i<land.xs.length;i++){
    const h=land.cm[j*land.xs.length+i]/100
    if(h<.04||h>1.82||r()>.26)continue
    const w=.41+3.35*r()**3
    blocks.push([i%5,land.xs[i],land.zs[j],h-.14,w,w*.86,w*.74,r()*6.28])
  }
  const {air}=scene.marks
  for(const [x,z,scale] of [[-1.76,1.82,.061],[-1.42,1.7,.048],[-1.51,1.38,.026],[-1.05,.41,.097],[-.64,-1.9,.072]]){
    for(let i=0;i<6;i++)air.push([x+.006*i,-.018-.021*i,z+.01*Math.sin(i),scale*(1-i*.125),.002])
  }
  scene.crust=[[-1.86,1.59,.055],[-.7,-2.62,.105]]
  return {...scene,land,rocks,blocks}
}
