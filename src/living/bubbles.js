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
  const p=new BufferAttribute(new Float32Array(count*12),3)
  const uv=new BufferAttribute(new Float32Array(count*8),2)
  const indices=new Uint16Array(count*6)
  const x=new Float32Array(count), y=x.slice(), radius=x.slice(), life=x.slice()
  function spawn(i){
    const t=rand()*6.283, d=.39-.2*rand()**3
    x[i]=rising?rand():.5+d*Math.cos(t)
    y[i]=rising?rand():.5+.62*d*Math.sin(t)
    radius[i]=.0016+(rising?.008:.017)*rand()**5
    life[i]=1+rand()*22
  }
  for(let i=0;i<count;i++){
    spawn(i)
    uv.array.set([0,0,1,0,1,1,0,1],i*8)
    const j=i*4
    indices.set([j,j+1,j+2,j,j+2,j+3],i*6)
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
        y[i]=.5+b*Math.cos(t)-.62*a*Math.sin(t)
        x[i]=.5+a*Math.cos(t)+b*Math.sin(t)/.62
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
      p.setXYZ(i*4,u-s,.01,v+s)
      p.setXYZ(i*4+1,u+s,.01,v+s)
      p.setXYZ(i*4+2,u+s,.01,v-s)
      p.setXYZ(i*4+3,u-s,.01,v-s)
    }
    p.needsUpdate=true
  }
  return {mesh,update,dispose(){ map.dispose(); geometry.dispose(); mesh.material.dispose() }}
}
