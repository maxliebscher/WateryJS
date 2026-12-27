import {BufferGeometry,Float32BufferAttribute,DynamicDrawUsage} from 'three'
import {box,clip} from './convex.js'
import {impactSites} from './freeze.js'

// Intersect the same bisector planes as the fracture map. One closed
// prism per unsupported cell, with separate top, side and bottom vertices.
export function impactPlates(seed){
  const sites=impactSites(seed),xyz=[],uv=[],ids=[],pieces=[]
  for(const p of sites){
    const [x,z,weight]=p
    if(!weight)continue
    let solid=box(-.2,.0,-.2,.2,1,.2)
    for(const q of sites){
      if(p===q)continue
      const dx=q[0]-x,dz=q[1]-z,len=Math.hypot(dx,dz)
      solid=clip(solid,[dx/len,0,dz/len],(dx*x+dz*z)/len+len*.5-.00035)
    }
    const start=xyz.length/3
    for(const {n,pts} of solid){
      const base=xyz.length/3
      // Distance from the top-face perimeter drives a thin crushed
      // border. Each site is inside its own clipped cell.
      const top=n[1]>.99
      if(top){
        xyz.push(0,0,0)
        uv.push(4,0)
      }
      for(let j=0;j<pts.length;j+=3){
        xyz.push(pts[j]-x,pts[j+1]-1,pts[j+2]-z)
        uv.push(top?5:4.5-.21*n[2],0)
        if(top)ids.push(base,base+1+j/3,base+1+((j/3+1)%(pts.length/3)))
        else if(j>=6)ids.push(base,base+j/3-1,base+j/3)
      }
    }
    pieces.push({x,z,weight,start,end:xyz.length/3})
  }
  const geometry=new BufferGeometry()
  const position=new Float32BufferAttribute(xyz,3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position',position)
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setIndex(ids)
  geometry.setDrawRange(0,0)
  function pose(x,z,h,t){
    geometry.setDrawRange(0,t>0?ids.length:0)
    if(t<=0)return
    for(let i=0;i<pieces.length;i++){
      const p=pieces[i],w=p.weight,span=Math.hypot(p.x,p.z)
      const u=p.x/span,v=p.z/span
      const angle=t*(.12+.84*w),c=Math.cos(angle),s=Math.sin(angle)
      const drop=t*(.005+w*w*.045)+.005*Math.sin(t*5)*w
      for(let j=p.start;j<p.end;j++){
        const a=xyz[3*j],b=xyz[3*j+2],y=xyz[3*j+1]*h
        const radial=a*u+b*v
        const shift=radial*(c-1)-y*s-t*.005
        position.setXYZ(j,x+p.x+a+u*shift,-z-p.z-b-v*shift,.004-drop+radial*s+y*c)
      }
    }
    position.needsUpdate=true
  }
  return {geometry,pose}
}
