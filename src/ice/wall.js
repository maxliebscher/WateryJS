// The meshes of the glacier front in plain numbers, so that a host can have
// them made in a worker. See bring() in slices.js.
import {createMesher} from './convex.js'
import {createFront,faces,noise,ramp,skyline} from './front.js'

const sat=x=>x<0?0:x>1?1:x,mix=(a,b,t)=>a+(b-a)*t
// Light reaches a crack only after a way through ice: shade turns blue.
export function iceShade(open,dirt,out,at=4){
  const a=.15+.85*sat(open*1.2-.04)
  out[at]=a**1.5*mix(1,.27,dirt);out[at+1]=a**.95*mix(1,.25,dirt);out[at+2]=a**.62*mix(1,.25,dirt)
  return out
}
// What the ice is at each point: white where it has weathered, old and blue
// where it broke lately, where little light gets in and in a few lenses.
export function painter(front,light){
  const v=new Float32Array(8),{waterline,size}=front
  // The way through a solid, straight in from a point of its skin.
  const through=(p,n,solid)=>{
    let way=40
    for(const f of solid){
      const c=-(f.n[0]*n[0]+f.n[1]*n[1]+f.n[2]*n[2])
      if(c>.05)way=Math.min(way,(f.n[0]*(f.pts[0]-p[0])+f.n[1]*(f.pts[1]-p[1])+f.n[2]*(f.pts[2]-p[2]))/c)
    }
    return Math.max(0,way)
  }
  return (p,q,n,face,solid)=>{
    const [x,y,z]=p,h=q[1]-waterline,rough=noise(x/6,y/9,z/6)
    const raw=face.kind===faces.fresh?ramp(.25,.5,noise(x/4/size+7,y/4/size,z/4/size)):0,seen=light.open(q[0],q[1],q[2],n),open=raw?Math.max(.5,seen):seen
    const lens=front.blue(x,y,z)*(n[1]<.5?1:.2)
    let thick=.15+.2*rough+.75*lens+.6*ramp(.34,.06,open)
    if(face.kind===faces.crack)thick+=.25+.5*(1-open)
    thick=mix(thick,1.15+.9*rough,raw)
    // The sea washes the foot clear.
    const wash=1-ramp(.3*size,(2.2+3*rough)*size,h)
    thick=mix(thick,1.3,.8*wash)
    const flat=face.kind===faces.top||face.kind===faces.chip,dirt=.5*front.dirt(x,y,z)*(1-raw)*(flat&&n[1]>.6?.3:1)
    v[0]=Math.max(.02,thick);v[1]=seen*Math.exp(-through(p,n,solid)/(3.2*size))
    v[2]=raw?0:ramp(.52,.8,n[1])*ramp(.25,.5,h/front.height)
    v[3]=.9*wash
    const a=.42+.58*sat(open*1.35)
    v[4]=a**1.25*mix(1,.5,dirt);v[5]=a**.8*mix(1,.47,dirt);v[6]=a**.5*mix(1,.44,dirt)
    return v
  }
}

// Sections of the front with three meshes each. Steps in metres by row.
export const steps=(size,detail)=>[[1,1.6,3,5],[3,4.8,6.5,8],[6,8,8,9]].map(l=>l.map(v=>v*size/detail))
export function wallSections(front){
  const span=Math.max(3,Math.round(front.columns/10)),grouped=new Map()
  for(const c of front.cells){
    const k=Math.min(Math.floor(c.column/span),Math.ceil(front.columns/span)-1)
    if(!grouped.has(k))grouped.set(k,[])
    grouped.get(k).push(c)
  }
  return [...grouped.values()].map(cells=>{
    const x=cells.reduce((s,c)=>s+c.x,0)/cells.length
    return {cells,x,z:front.line(x)-6,y:front.waterline+front.height*.4}
  })
}
/** Which of the three meshes a section shows from `eye`, given their count. */
export function wallLevel({size,width,height},count,s,eye){
  const half=width/count/2,d=Math.hypot(Math.max(0,Math.abs(eye.x-s.x)-half),Math.max(0,Math.abs(eye.y-s.y)-height*.4),eye.z-s.z)
  return d<112*size?0:d<620*size?1:2
}
/** One mesh as typed arrays, with where each cell lies in the index. */
export function wallMesh(front,paint,cells,step){
  const g=createMesher(front.shape,paint),ranges=[]
  for(const c of cells){
    const h=step[Math.min(3,c.row)],start=g.index.length
    for(const s of c.slabs)g.add(s,[h*1.25,h,h*1.25])
    ranges.push([start,g.index.length-start])
  }
  return {position:new Float32Array(g.position),normal:new Float32Array(g.normal),ice:new Float32Array(g.ice),color:new Float32Array(g.color),index:new Uint32Array(g.index),ranges}
}
/** Share `part` of `parts` of the meshes the first view from `eye` needs. */
export function wallParts({detail=1,eye=null,part=0,parts=1,...measure}){
  const front=createFront(measure),paint=painter(front,skyline(front)),list=wallSections(front),jobs=[],step=steps(front.size,detail)
  for(const [i,s] of list.entries()){
    jobs.push([i,1])
    const level=eye?wallLevel(front,list.length,s,eye):1
    if(level!==1)jobs.push([i,level])
  }
  // Fine meshes first, dealt out in turn.
  jobs.sort((a,b)=>a[1]-b[1])
  return jobs.filter((_,k)=>k%parts===part).map(([i,level])=>({key:i+':'+level,mesh:wallMesh(front,paint,list[i].cells,step[level])}))
}
