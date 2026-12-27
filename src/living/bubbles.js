import { BufferGeometry, BufferAttribute, Mesh, MeshBasicMaterial, CanvasTexture, SRGBColorSpace } from 'three'
import { paint, randomStream } from './field.js'

function bubbleMap(){
  const c=paint(128)
  const g=c.createRadialGradient(64,64,0,64,64,63)
  g.addColorStop(0,'#2a170861')
  g.addColorStop(.79,'#110e0d70')
  g.addColorStop(.88,'#fffada40')
  g.addColorStop(.94,'#fffbd9df')
  g.addColorStop(1,'#eee9cc00')
  c.fillStyle=g
  c.fillRect(0,0,128,128)
  c.translate(42,34)
  c.rotate(-.43)
  c.fillStyle='#fffeeded'
  for(let i=0;i<4;i++) c.fillRect(i%2*13-10,(i>>1)*8-7,11,6)
  const map=new CanvasTexture(c.canvas)
  map.colorSpace=SRGBColorSpace
  return map
}

export function bubbles(count,size,seed,warm,advect){
  const rand=randomStream(seed)
  const geometry=new BufferGeometry(), map=bubbleMap()
  // Three concentric rings describe a shallow spherical cap. The static
  // profile is shared by all bubbles, including their curved UV footprint.
  const sides=count>300?24:16, stride=1+3*sides
  const p=new BufferAttribute(new Float32Array(count*stride*3),3)
  const uv=new BufferAttribute(new Float32Array(count*stride*2),2)
  const indices=new Uint16Array(count*sides*15)
  const cap=new Float32Array(stride*3)
  cap[1]=.78
  for(let k=0;k<3;k++){
    const radial=[.48,.86,1][k]
    for(let j=0;j<sides;j++){
      const angle=j*2*Math.PI/sides
      const offset=(1+k*sides+j)*3
      cap[offset]=radial*Math.cos(angle)
      cap[offset+1]=.78*Math.sqrt(1-radial*radial)
      cap[offset+2]=radial*Math.sin(angle)
    }
  }
  const x=new Float32Array(count), y=x.slice(), radius=x.slice(), life=x.slice()
  const origin=new Float32Array(count*2), centres=origin.slice()
  function spawn(i){
    const t=rand()*Math.PI*2
    const d=rand()<(warm?.36:.75)?.11+.21*rand():.39-.051*rand()**2
    origin[i*2]=.5+d*Math.cos(t)
    origin[i*2+1]=.5+d*Math.sin(t)
    radius[i]=.0013+(warm?.021:.008)*rand()**6
    life[i]=1+rand()*22
  }
  for(let i=0;i<count;i++){
    spawn(i)
    const base=i*stride, angle=(rand()-.5)*.8
    for(let j=0;j<stride;j++){
      const u=cap[j*3],v=cap[j*3+2]
      uv.setXY(base+j,.5+.5*(u*Math.cos(angle)-v*Math.sin(angle)),.5+.5*(u*Math.sin(angle)+v*Math.cos(angle)))
    }
    for(let j=0;j<sides;j++){
      const a=base+1+j, b=base+1+(j+1)%sides
      const offset=(i*sides+j)*15
      indices.set([base,a,b],offset)
      for(let k=0;k<2;k++){
        const inner=a+sides*k, next=b+sides*k
        indices.set([inner,inner+sides,next,next,inner+sides,next+sides],offset+3+k*6)
      }
    }
  }
  geometry.setAttribute('position',p)
  geometry.setAttribute('uv',uv)
  geometry.setIndex(new BufferAttribute(indices,1))
  const mesh=new Mesh(geometry,new MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  mesh.frustumCulled=false
  mesh.renderOrder=3
  function update(dt,time){
    for(let i=0;i<count;i++){
      life[i]-=dt
      if(life[i]<-.35) spawn(i)
    }
    advect(centres,origin,time,true)
    for(let i=0;i<count;i++){
      x[i]=centres[2*i]
      y[i]=centres[2*i+1]
      for(let j=0;j<i;j++){
        const dx=x[i]-x[j], dy=y[i]-y[j]
        if(life[j]>0 && life[i]>0 && dx*dx+dy*dy<.83*(radius[i]+radius[j])**2){
          radius[j]=Math.sqrt(radius[i]**2+radius[j]**2)
          life[i]=-.01
          break
        }
      }
    }
    // Complete collisions before writing any vertices, so both sides of
    // a merge change area on the same frame.
    for(let i=0;i<count;i++){
      const s=size*radius[i]*Math.min(1,Math.max(0,life[i]*8))
      const u=size*(x[i]-.5),v=size*(.5-y[i])
      for(let j=0;j<stride;j++){
        p.setXYZ(i*stride+j,u+s*cap[j*3],.001+s*cap[j*3+1],v-s*cap[j*3+2])
      }
    }
    p.needsUpdate=true
  }
  return {mesh,update,dispose(){ map.dispose(); geometry.dispose(); mesh.material.dispose() }}
}
