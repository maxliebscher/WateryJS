import { BufferGeometry, BufferAttribute, Mesh, MeshBasicMaterial, CanvasTexture, SRGBColorSpace } from 'three'
import { paint, randomStream } from './field.js'

function bubbleMap(rising){
  const c=paint(128)
  const g=c.createRadialGradient(64,64,0,64,64,63)
  g.addColorStop(0,rising?'#b8ffff12':'#2a170861')
  g.addColorStop(.79,rising?'#36737950':'#110e0d70')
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

export function bubbles(count,size,seed,rising=false){
  const rand=randomStream(seed)
  const geometry=new BufferGeometry(), map=bubbleMap(rising)
  // Three concentric rings describe a shallow spherical cap. The static
  // profile is shared by all bubbles, including their curved UV footprint.
  const sides=12, stride=1+3*sides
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
  function spawn(i){
    const t=rand()*6.283, d=.393-.255*rand()**6
    x[i]=rising?rand():.5+d*Math.cos(t)
    y[i]=rising?rand():.5+d*Math.sin(t)
    radius[i]=.0016+(rising?.008:.017)*rand()**5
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
  let time=0
  function update(dt){
    time+=dt
    for(let i=0;i<count;i++){
      life[i]-=dt
      if(life[i]<-.35) spawn(i)
      if(rising) y[i]=(y[i]+dt*(.02+radius[i]*4))%1
      else {
        const a=x[i]-.5,b=y[i]-.5
        const t=dt*(.013+radius[i])
        y[i]=.5+b*Math.cos(t)-a*Math.sin(t)
        x[i]=.5+a*Math.cos(t)+b*Math.sin(t)
        for(let j=0;j<i;j++){
          const dx=x[i]-x[j], dy=y[i]-y[j]
          if(life[j]>0 && life[i]>0 && dx*dx+dy*dy<.83*(radius[i]+radius[j])**2){
            radius[j]=Math.sqrt(radius[i]**2+radius[j]**2)
            life[i]=-.01
            break
          }
        }
      }
      const s=size*radius[i]*Math.min(1,Math.max(0,life[i]*8))
      const u=size*(x[i]-.5)+.01*Math.sin(time+i),v=size*(.5-y[i])
      for(let j=0;j<stride;j++){
        p.setXYZ(i*stride+j,u+s*cap[j*3],.001+s*cap[j*3+1],v-s*cap[j*3+2])
      }
    }
    p.needsUpdate=true
  }
  return {mesh,update,dispose(){ map.dispose(); geometry.dispose(); mesh.material.dispose() }}
}
