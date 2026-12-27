import {BufferGeometry,Float32BufferAttribute,DynamicDrawUsage} from 'three'
import {box,clip} from './convex.js'
import {randomStream} from './fracture.js'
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
      // Carry the undeformed sheet coordinates through the rigid motion.
      // U above 5.5 identifies a plate rather than loose crushed ice.
      const top=n[1]>.99
      if(top){
        xyz.push(0,0,0)
        uv.push(6+x,z)
      }
      for(let j=0;j<pts.length;j+=3){
        xyz.push(pts[j]-x,pts[j+1]-1,pts[j+2]-z)
        uv.push(6+pts[j],pts[j+2])
        if(top)ids.push(base,base+1+j/3,base+1+((j/3+1)%(pts.length/3)))
        else if(j>=6)ids.push(base,base+j/3-1,base+j/3)
      }
    }
    // Find the supporting edge farthest from the loaded centre.
    // The two crushed core cells have no outer support.
    const span=Math.hypot(x,z),u=x/span,v=z/span
    let hinge=0
    for(let i=start;i<xyz.length/3;i++){
      hinge=Math.max(hinge,xyz[3*i]*u+xyz[3*i+2]*v)
    }
    pieces.push({x,z,weight,start,end:xyz.length/3,u,v,hinge:span>.03?hinge:0})
  }
  // Small chips shed by the crushed centre rise back to the waterline
  // as the heavy plates sink. Allocate their closed wedges only once.
  const r=randomStream(seed+599),chips=[]
  for(let i=0;i<38;i++){
    const start=xyz.length/3,angle=r()*Math.PI*2,length=.001+.006*r()**3
    const width=length*(.23+.61*r()),d=.014+.052*r()
    const yaw=angle+2*r(),c=Math.cos(yaw),s=Math.sin(yaw)
    for(const [a,b,y] of [[-length,0,0],[length,-width,0],[.4*length,width,.33],[0,0,-.8]]){
      xyz.push(a*c-b*s,y*length,a*s+b*c)
      uv.push(y<0?4.3:4.85+r()*.15,0)
    }
    for(const k of [0,2,1,0,1,3,1,2,3,2,0,3])ids.push(start+k)
    chips.push({start,d,x:Math.cos(angle),z:Math.sin(angle),phase:r()*6.28})
  }
  const geometry=new BufferGeometry()
  const position=new Float32BufferAttribute(xyz,3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position',position)
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setIndex(ids)
  geometry.setDrawRange(0,0)
  function pose(x,z,h,t,elapsed=0){
    geometry.setDrawRange(0,t>0?ids.length:0)
    if(t<=0)return
    for(let i=0;i<pieces.length;i++){
      const p=pieces[i],w=p.weight,u=p.u,v=p.v
      // Damped recovery after the load lifts. The heave frequency
      // follows displaced water stiffness over slab and entrained mass.
      const free=Math.max(0,elapsed-.27-.07*w)
      const omega=Math.sqrt(9.81/(.92*h+.39*p.hinge+.017))
      const recovery=Math.exp(-free*(4.1+2*w))*
        (Math.cos(omega*free)+(4.1+2*w)/omega*Math.sin(omega*free))
      const strain=t*(.61+.39*recovery)
      const angle=strain*(p.hinge?.17+.65*w:.82*w),c=Math.cos(angle),s=Math.sin(angle)
      const drop=t*(p.hinge?.0015:.004+.54*h+(.023+w*.014)*recovery)
      for(let j=p.start;j<p.end;j++){
        const a=xyz[3*j],b=xyz[3*j+2],y=xyz[3*j+1]*h
        const radial=a*u+b*v-p.hinge
        const shift=radial*(c-1)-y*s+t*(p.hinge?-.001:.013*(1-recovery))
        position.setXYZ(j,x+p.x+a+u*shift,-z-p.z-b-v*shift,.004-drop+radial*s+y*c)
      }
    }
    for(let i=0;i<chips.length;i++){
      const chip=chips[i]
      const d=chip.d*(.35+.65*t)
      const lift=.006*Math.sin(6*t+chip.phase)*t*(1-t)-.001
      for(let j=chip.start;j<chip.start+4;j++){
        position.setXYZ(j,x+chip.x*d+xyz[3*j],-z-chip.z*d-xyz[3*j+2],lift+xyz[3*j+1])
      }
    }
    position.needsUpdate=true
  }
  return {geometry,pose}
}
