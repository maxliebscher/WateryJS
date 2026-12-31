import { currentMap, sampleCurrent, shoreField, stoneCurrent, stoneHead, createThicket } from '../../src/index.js'
import { smooth, ridge } from '../seed.js'
import { createTree, waterline } from './trees.js'

// Everything the water has to know about the stand. Numbers only, so that a
// worker can prepare it while the page builds the trees.
// Open water lies towards -X. The waves run with +X into the belt, the
// flood tide crosses it at an angle. Metres, gauge at zero.
export const area={minX:-3.4,maxX:4.8,minZ:-3.9,maxZ:3.5}
export const wide={minX:-9,maxX:11,minZ:-12,maxZ:8}
const tide=[.31,.11]
const stand=[[.15,.35],[1.35,-1.25],[1.75,1.75],[.05,-2.75],[3.15,.25],[3.3,-2.5]]
const fringe=[[4.9,1.9],[5.2,-1.1],[1.7,-4.6],[3.7,-4.7],[-.1,-5.6],[5.8,-3.4],[6.8,.5],[1.2,-7.2],[3.2,-6.9],[5.6,-6.2],
  [-.9,-8.2],[7.6,-2.2],[1.9,-9.6],[4.4,-9.1],[7.3,-5.1],[.1,-11.4],[6.7,-8.2],[8.6,1.9],[6.5,3.8],[4.6,4.7],[3.1,5.6],[-1.4,-13.6],[2.9,-12.8],[8.9,-8.6]]

export function bed(x,z){
  const shelf=-.66+.4*smooth(-4.6,1.2,x+.5*Math.sin(z*.55))+.12*smooth(2,7,x)
  let mound=0
  for(const [a,b] of stand)mound+=.07*Math.exp(-((x-a)**2+(z-b)**2)/.5)
  return shelf+mound+.085*(ridge(x*1.1+4,z*1.1)-.5)+.022*(ridge(x*5,z*5)-.5)
}

// Gaps in the canopy. The leaves are far more open than a wood's.
export function dapple(x,z){
  const shade=smooth(-1.3,.7,x+.4*Math.sin(1.7*z))
  return 1-shade*(1-smooth(.4,.6,ridge(x*1.5+7,z*1.5)+.35*(ridge(x*6,z*6)-.5)))*.86
}

export function plant(seed){
  return {
    trees:stand.map(([x,z],i)=>createTree({x,z,bed,seed:seed+31*i})),
    far:fringe.map(([x,z],i)=>createTree({x,z,bed,seed:seed+977+17*i,near:false,height:3.3+.5*(i%3)}))
  }
}
export const rootsOf=({trees,far})=>waterline([...trees,...far])
export const brake=sections=>createThicket({...wide,columns:96,rows:96,stems:sections,current:tide,waves:[1,0],drag:1.5,loss:1.7})

export function waters(seed){
  const sections=rootsOf(plant(seed)),thicket=brake(sections),v={}
  const inside=sections.filter(s=>s.x>area.minX&&s.x<area.maxX&&s.z>area.minZ&&s.z<area.maxZ)
  const base=currentMap({...area,width:206,height:186,range:.8,sample(x,z,out){
    thicket.velocity(x,z,v)
    out.x=v.x;out.z=v.z
    out.depth=Math.max(0,-bed(x,z))
    // This map also scales the glint. Full sun on smooth water between the
    // roots is a white blot, so the surface keeps only a share of it.
    out.sun=.08*dapple(x,z)
  }})
  // One centimetre per cell: a root needs two cells in its radius.
  const bank=shoreField({...area,width:760,height:686,bed,obstacles:inside,velocity:(x,z,o)=>sampleCurrent(base,x,z,o)})
  const field=stoneCurrent({field:base,bank,obstacles:inside,shedding:true,head:0})
  // v²/2g at a root is a few millimetres on a few centimetres. Wider circles
  // and a larger gain turn it into a shoulder one can see from a boat.
  field.head=stoneHead({field:base,bank,obstacles:inside.map(({s,y,radius})=>({s,y,radius:2.5*radius+.015})),strength:1})
  field.head.peak*=2.8;field.head.slope*=2.8
  field.head.breath=2
  return {field,bank,sections:inside}
}
