import * as T from 'three/webgpu'
import {attribute,float,uv} from 'three/tsl'

// Sample the water just outside the rendered stone. Each contact voxel
// can launch one fan, independently of tessellation and playback speed.
export function contacts(geometry,r){
  const n=2*r+2,slab=n*(r+2)
  const {position:p,normal:a}=geometry.attributes
  const cells=new Map()
  for(let i=0;i<p.count;i++){
    const u=a.getX(i),v=a.getY(i),w=a.getZ(i)
    const x=p.getX(i)+.9*u/r,y=p.getY(i)+.9*v/r,z=p.getZ(i)+.9*w/r
    if(y<.012||y>.54||Math.abs(x)>.98||z<-.48||z>1.48)continue
    const id=1+Math.floor((x+1)*r)+n*(1+Math.floor((y+.4)*r))+slab*(1+Math.floor((z+.5)*r))
    if(!cells.has(id))cells.set(id,{id,x,y,z,u,w})
  }
  return function sources(frame,previous){
    const launches=[]
    const d=frame.density
    for(const c of cells.values()){
      const k=c.id
      if(d[k]<58||d[k+n]>100)continue
      const lift=(d[k]-previous.density[k]+d[k+n]-previous.density[k+n])*24/(255*r)
      if(lift>.18)launches.push({...c,lift})
    }
    return launches
  }
}

// Reconstruct the same short trajectories on a seek or a skipped frame.
export function contactSpray(scene,scale,lite){
  const capacity=lite?640:3072
  const quad=new T.PlaneGeometry(2,2)
  const fade=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  quad.setAttribute('fade',fade)
  const material=new T.MeshBasicNodeMaterial({color:0xd9f4ff,transparent:true,depthWrite:false})
  const radius=uv().mul(2).sub(1)
  material.opacityNode=float(1).sub(radius.dot(radius)).max(0).pow(2).mul(attribute('fade','float'))
  const mist=new T.InstancedMesh(quad,material,capacity)
  mist.frustumCulled=false
  scene.add(mist)
  const matrix=new T.Matrix4(),point=new T.Vector3(),size=new T.Vector3()
  return function draw(history,camera,index){
    let count=0
    for(let age=0;age<history.length;age++){
      for(const c of history[age]){
        let seed=Math.imul(c.id,1597334677)^Math.imul(index-age,747796405)
        const speed=Math.min(1.7,.45+c.lift*scale)
        for(let i=0;i<(lite?4:14)&&count<capacity;i++){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0
          const a=(seed&255)/255,b=((seed>>8)&255)/255
          const t=(age+(seed>>>16)/65536)/24
          const h=t*(speed*(.57+a)-4.905*t)
          if(h<=0)continue
          const r=(i===0?.021:.0011+b*.0021)/scale
          point.set(c.x+t*(.24*c.u+b-.5)/scale,c.y+h/scale,c.z+t*(.24*c.w+a-.5)/scale)
          size.set(r,r*(1.15+.88*a),1)
          fade.array[count]=(i===0?.048:.69)*Math.min(1,h*50)*(1-t*4)
          mist.setMatrixAt(count++,matrix.compose(point,camera.quaternion,size))
        }
      }
    }
    mist.count=count
    mist.instanceMatrix.needsUpdate=fade.needsUpdate=true
  }
}
