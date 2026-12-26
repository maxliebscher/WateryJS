import {InstancedBufferGeometry,InstancedBufferAttribute,PlaneGeometry,Mesh,MeshBasicNodeMaterial} from 'three/webgpu'
import {attribute,positionLocal,cameraProjectionMatrix,modelViewMatrix,vec4,vec3,texture,uv} from 'three/tsl'

// Soft density kernels in view space. Integrate the overhead column
// of neighbouring kernels before projecting each one.
export function createPlume(noise,map,film){
  const count=film?24000:6000
  const grid=new InstancedBufferGeometry()
  const quad=new PlaneGeometry(2,2)
  grid.index=quad.index
  grid.setAttribute('position',quad.attributes.position)
  grid.setAttribute('uv',quad.attributes.uv)
  grid.instanceCount=count
  const centers=new InstancedBufferAttribute(new Float32Array(count*4),4)
  const density=new InstancedBufferAttribute(new Float32Array(count*4),4)
  grid.setAttribute('centerSize',centers)
  grid.setAttribute('density',density)
  const mat=new MeshBasicNodeMaterial({transparent:true,depthWrite:false})
  const c=attribute('centerSize','vec4'),d=attribute('density','vec4')
  mat.vertexNode=cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(c.xyz,1)).add(vec4(positionLocal.mul(c.w),0)))
  const r=uv().sub(.5).length().mul(2)
  const grain=texture(map,uv().mul(.07).add(d.zw)).r
  const value=uv().y.mul(.34).add(.6).mul(d.y).add(grain.mul(.12))
  mat.colorNode=vec3(.88,.96,1).mul(value)
  mat.opacityNode=r.add(grain.mul(.24)).smoothstep(.42,1.1).oneMinus().mul(d.x)
  const mesh=new Mesh(grid,mat)
  mesh.frustumCulled=false
  const random=new Float32Array(4*count)
  for(let i=0;i<random.length;i++)random[i]=.5+.5*noise(i%256,i>>8)
  const clouds=count/10
  function update(t){
    const blow=Math.max(0,Math.min(1,(t-1.42)*2))
    for(let i=0;i<count;i++){
      const a=random[4*i],b=random[4*i+1],h=random[4*i+2],w=random[4*i+3]
      const cloud=i<clouds,wind=i>count*.76,jet=i%4===0
      const life=wind?.78:cloud?1.55:1.04
      const age=((t/life+a)%1+1)%1
      const dt=age*life
      const fade=Math.min(1,age*9,(1-age)*4)
      let x=-12+12*b-5.4*dt
      let y=.14+(cloud?7:5.7)*h*dt-4.905*dt*dt,z=3.35+dt*(w*4-.6)
      let alpha=cloud?.41:.8,size=cloud?.43+h*.64:.007+.036*w*w
      if(wind){
        x=b*25-12-5.4*dt
        z=.45-dt*3
        y=3.93+dt*(h*3.8-4.905*dt)
        alpha=.65
      }else if(jet){
        x=-4+blow*(4+6*b)+dt*1.7
        y=.12+dt*(h*8-4.905*dt)+blow*w
        z=3.5+dt*(w*6-1)
        alpha*=blow;size*=cloud?1.55:1
      }
      centers.setXYZW(i,x,y,z,size*fade)
      density.setXYZW(i,alpha*fade,1,b,w)
    }
    const p=centers.array
    for(let i=0;i<clouds*4;i+=4){
      let depth=0
      for(let j=0;j<clouds*4;j+=4){
        const dy=p[j+1]-p[i+1]
        if(dy<=0)continue
        const dx=p[j]-p[i]-.24*dy,dz=p[j+2]-p[i+2]
        depth+=Math.max(0,p[j+3]**2-dx*dx-dz*dz)
      }
      density.array[i+1]=.55+.58*Math.exp(-depth*(film?.026:.105))
    }
    density.needsUpdate=centers.needsUpdate=true
  }
  return {mesh,update,dispose(){mat.dispose();grid.dispose()}}
}
