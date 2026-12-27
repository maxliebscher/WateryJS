import { CatmullRomCurve3, Vector3, BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, DoubleSide } from 'three'
import { randomStream } from '../src/living/field.js'

// Trace connected downhill runs once. During drainage, lift their narrow
// highlights with the hydraulic surface and extinguish them as it dries.
export function rills(foam, terrain, low){
  const rand=randomStream(75), side=Math.sqrt(terrain.count)
  const points=[], cells=[], distance=[], starts=[], indices=[], weights=[]
  const active=new Vector3(), tangent=new Vector3()
  // Cache the triangle under each edge of the ribbon. A downhill turn
  // can cross a fault even when its centre stays on the upper block.
  function anchor(x,z){
    const u=(x/6+.5)*(side-1), v=(z/6+.5)*(side-1)
    const col=Math.floor(u), row=Math.floor(v), a=row*side+col
    const s=u-col, t=v-row
    points.push(x,0,z)
    if(s+t<1){
      cells.push(a,a+1,a+side)
      weights.push(1-s-t,s,t)
    }else{
      cells.push(a+side+1,a+1,a+side)
      weights.push(s+t-1,1-t,1-s)
    }
  }
  const occupied=new Uint8Array(terrain.count)
  for(let k=0;k<(low?510:1700);k++){
    let i=Math.floor(rand()*terrain.count)
    if(terrain.getY(i)>.17||terrain.getY(i)<.067) continue
    const width=.004+.011*rand(), phase=rand()*6.28
    const path=[]
    for(let step=0;step<24;step++){
      if(occupied[i]||terrain.getY(i)<-.03||i<side||i>=terrain.count-side||i%side===0||i%side===side-1) break
      let next=i
      for(const j of [i-1,i+1,i-side,i+side,i-side-1,i-side+1,i+side-1,i+side+1]) if(terrain.getY(j)<terrain.getY(next)) next=j
      if(i===next) break
      occupied[i]=1
      path.push(new Vector3(terrain.getX(i),0,terrain.getZ(i)))
      i=next
    }
    if(path.length<3) continue
    const curve=new CatmullRomCurve3(path), steps=(low?2:4)*(path.length-1)
    for(let j=0;j<=steps;j++){
      const t=j/steps
      curve.getPoint(t,active)
      curve.getTangent(t,tangent)
      const w=width*Math.sin(Math.PI*t)**.54*(.59+.31*Math.cos(11*t+phase))
      const dx=w*tangent.z, dz=-w*tangent.x
      const base=points.length/3
      anchor(active.x+dx,active.z+dz)
      anchor(active.x-dx,active.z-dz)
      starts.push(j===0)
      distance.push(phase+t*path.length*2.35)
      if(j) indices.push(base-2,base-1,base,base,base-1,base+1)
    }
  }
  const anchors=Uint32Array.from(cells), bary=Float32Array.from(weights)
  const geo=new BufferGeometry()
  const p=new BufferAttribute(Float32Array.from(points),3)
  const color=new BufferAttribute(new Float32Array(p.count*4),4)
  geo.setAttribute('position',p)
  geo.setAttribute('color',color)
  geo.setIndex(indices)
  const mesh=new Mesh(geo,new MeshBasicMaterial({vertexColors:true,transparent:true,side:DoubleSide,depthWrite:false}))
  mesh.material.forceSinglePass=true
  mesh.renderOrder=3
  foam.add(mesh)
  const surface=foam.geometry.attributes.position
  // Retain a short trail down faces too steep to hold a horizontal
  // foam cap. Read the previous upstream sample before overwriting it.
  const trail=new Float32Array(p.count)
  let time=0
  return dt=>{
    time+=dt
    const decay=Math.exp(-dt*2.9), travel=Math.min(1,dt*(low?13:32))
    for(let k=p.count-1;k>=0;k--){
      let y=0, head=0
      for(let j=3*k;j<3*k+3;j++){
        const i=anchors[j], h=surface.getY(i)
        y+=h*bary[j]
        head+=(h-terrain.getY(i))*bary[j]
      }
      const upstream=starts[k>>1]?0:trail[k-2]
      const flow=decay*(trail[k]+travel*(upstream-trail[k]))
      const feed=Math.max(0,Math.min(1,(head-.003)*490))
      trail[k]=Math.max(flow,feed)
      const wet=trail[k]*Math.max(0,Math.min(1,1.35-head*31))
      p.setY(k,y+.0007+.0018*wet)
      if(k%2) color.setXYZW(k,.02,.1,.13,wet*.77)
      else {
        const glint=Math.max(0,Math.cos(distance[k>>1]-time*8))**3
        color.setXYZW(k,.82,.91,.94,wet*(.29+.71*glint))
      }
    }
    color.needsUpdate=p.needsUpdate=true
  }
}
