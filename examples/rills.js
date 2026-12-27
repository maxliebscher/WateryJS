import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, DoubleSide } from 'three'
import { randomStream } from '../src/living/field.js'

// Trace connected downhill runs once. During drainage, lift their narrow
// highlights with the hydraulic surface and extinguish them as it dries.
export function rills(foam, terrain, low){
  const rand=randomStream(75), side=Math.sqrt(terrain.count)
  const points=[], cells=[], distance=[], indices=[]
  const occupied=new Uint8Array(terrain.count)
  for(let k=0;k<(low?340:920);k++){
    let i=Math.floor(rand()*terrain.count)
    if(terrain.getY(i)>.17||terrain.getY(i)<.067) continue
    const width=.001+.004*rand(), phase=rand()*6.28
    let previous=-1
    for(let step=0;step<24;step++){
      if(occupied[i]||terrain.getY(i)<-.03||i<side||i>=terrain.count-side||i%side===0||i%side===side-1) break
      let next=i
      for(const j of [i-1,i+1,i-side,i+side,i-side-1,i-side+1,i+side-1,i+side+1]) if(terrain.getY(j)<terrain.getY(next)) next=j
      if(i===next) break
      occupied[i]=1
      const x=.71*terrain.getX(i)+.29*terrain.getX(next)
      const z=.71*terrain.getZ(i)+.29*terrain.getZ(next)
      const dx=width*Math.sign(terrain.getZ(next)-z), dz=width*Math.sign(x-terrain.getX(next))
      const base=points.length/3
      points.push(x+dx,0,z+dz,x-dx,0,z-dz)
      cells.push(i,next)
      distance.push(phase+step*1.52)
      if(previous>=0) indices.push(previous,previous+1,base,base,previous+1,base+1)
      previous=base
      i=next
    }
  }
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
  let time=0
  return dt=>{
    time+=dt
    for(let k=0;k<cells.length/2;k++){
      const i=cells[2*k], j=cells[2*k+1], y=.71*surface.getY(i)+.29*surface.getY(j)
      const wet=Math.max(0,Math.min(1,(surface.getY(i)-terrain.getY(i)-.003)*140))
      const glint=Math.max(0,Math.cos(distance[k]-time*8))
      p.setY(2*k,y+.002)
      p.setY(2*k+1,y+.002)
      color.setXYZW(2*k,.68,.76,.78,wet*(.08+.87*glint))
      color.setXYZW(2*k+1,.02,.1,.13,wet*.64)
    }
    color.needsUpdate=p.needsUpdate=true
  }
}
