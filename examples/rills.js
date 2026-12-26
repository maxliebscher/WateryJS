import * as T from 'three/webgpu'
import {face} from './inlet.js'
import {random} from '../src/swash/beach.js'

// Attached ribbons lose width as the retained water runs down the face.
export function runoff(scene,seed){
  const rand=random(seed),count=96,segments=22
  const grains=new Float32Array(count*3)
  for(let i=0;i<grains.length;i++)grains[i]=rand()
  const g=new T.BufferGeometry(),indices=[]
  const p=new T.BufferAttribute(new Float32Array(count*(segments+1)*6),3)
  for(let i=0;i<count;i++)for(let j=0;j<segments;j++){
    const a=2*(i*(segments+1)+j)
    indices.push(a,a+1,a+2,a+1,a+3,a+2)
  }
  g.setIndex(indices)
  g.setAttribute('position',p)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:0x96afa9,side:T.DoubleSide,
    transparent:true,opacity:.27,depthWrite:false}))
  mesh.frustumCulled=false
  scene.add(mesh)
  return frame=>{
    let k=0
    for(let i=0;i<count;i++){
      const origin=grains[3*i]*1.8-.9
      const high=frame.high[Math.round((origin+1.5)*70)]/400
      const phase=(grains[3*i+1]+frame.frame*(.027+.015*grains[3*i+2]))%1
      const width=.0024*Math.sin(Math.PI*phase)*Math.min(1,high*6)
      for(let j=0;j<=segments;j++){
        const s=j/segments,y=high-phase*phase*(high+.07)*s
        const x=origin+.007*Math.sin(y*42+i)+.003*Math.cos(y*89+i)
        const r=width*(.32+.68*s**5)
        for(let side=-1;side<=1;side+=2)p.setXYZ(k++,x+side*r,y,face(x+side*r,y)+.002)
      }
    }
    p.needsUpdate=true
  }
}
