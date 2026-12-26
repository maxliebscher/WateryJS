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
  const coarse=texture(map,uv().mul(.04).add(d.zw)).r
  const detail=texture(map,uv().mul(.29).add(d.zw)).r
  const grain=coarse.mul(.62).add(detail.mul(.38))
  const value=uv().y.mul(.34).add(.6).mul(d.y).add(grain.mul(.12))
  mat.colorNode=vec3(.88,.96,1).mul(value)
  mat.opacityNode=r.add(grain.mul(.46)).smoothstep(.51,1.19).oneMinus().mul(d.x)
  const mesh=new Mesh(grid,mat)
  mesh.frustumCulled=false
  const random=new Float32Array(4*count)
  for(let i=0;i<random.length;i++)random[i]=.5+.5*noise(i%256,i>>8)
  const clouds=count/10
  // Bucket in the plane normal to the light shear. Kernel support is
  // at most 2.04 m, so a 3 x 3 neighbourhood of 2.1 m bins suffices.
  const heads=new Int32Array(20*12),next=new Int32Array(clouds)
  function bin(x,y,z){
    return Math.max(1,Math.min(18,Math.floor((x-.24*y)/2.1)+10))+
      20*Math.max(1,Math.min(10,Math.floor(z/2.1)+2))
  }
  function update(t){
    heads.fill(-1)
    const blow=Math.max(0,Math.min(1,(t-1.42)*2))
    const decay=Math.min(1,Math.max(0,(3.28-t)*1.6))
    for(let i=0;i<count;i++){
      const a=random[4*i]
      const cloud=i<clouds,wind=i>count*.76,jet=i%4===0
      const life=wind?.83:cloud?1.55:1.04
      const cycle=Math.floor(t/life+a)
      const age=t/life+a-cycle
      const j=i>=clouds&&i%5===1?i:((i+cycle*173)%count+count)%count
      const b=random[4*j+1],h=random[4*j+2],w=random[4*j+3]
      const dt=age*life
      const fade=Math.min(1,age*9,(1-age)*4)
      let x=-9+10*b-3.1*dt
      let y=.14+(cloud?8:6.1)*h*dt-4.905*dt*dt,z=3.35+dt*(w*4-.6)
      let alpha=cloud?.52:.8,size=cloud?.31+h*.63:.009+.039*w*w
      if(!cloud&&i%5===1){
        const flight=t-2.45-.42*h
        const speed=4+3.85*b+.76*noise(b*8,2)+.32*noise(b*38,1)
        x=1+b*2+flight*(b*8-5.8)
        y=flight*(speed+.65*w-4.905*flight)
        z=3.78+flight*(3.95+noise(b*6,2)+.6*w)
        alpha*=Math.min(1,Math.max(0,y*6))
      }else if(wind){
        x=b*16-7-5.4*dt
        z=.45-dt*3
        y=3.93+dt*(h*4.6-4.905*dt)
        alpha=.83
      }else if(jet){
        x=-5+blow*(4+6*b)+dt*1.7+Math.max(0,t-2.15)*6.5
        y=.12+dt*(h*8-4.905*dt)+blow*w
        z=3.5+dt*(w*7-1)
        alpha*=blow*decay
        size*=cloud?2.16:1
      }
      if(cloud){
        const id=bin(x,y,z)
        next[i]=heads[id]
        heads[id]=i
        // Four times the samples share the same optical thickness.
        if(film)alpha=1-(1-alpha)**.25
      }else if(film)size*=.5
      centers.setXYZW(i,x,y,z,size*fade*Math.min(1,Math.max(0,1+y)))
      density.setXYZW(i,alpha*fade,1,b,w)
    }
    const p=centers.array
    for(let i=0;i<clouds*4;i+=4){
      let depth=0
      const id=bin(p[i],p[i+1],p[i+2])
      for(let row=id-20;row<=id+20;row+=20){
        for(let cell=row-1;cell<=row+1;cell++){
          for(let k=heads[cell];k!==-1;k=next[k]){
            const j=k*4,dy=p[j+1]-p[i+1]
            if(dy<=0)continue
            const dx=p[j]-p[i]-.24*dy,dz=p[j+2]-p[i+2]
            depth+=density.array[j]*Math.max(0,p[j+3]**2-dx*dx-dz*dz)
          }
        }
      }
      density.array[i+1]=.45+.67*Math.exp(-depth*(film?.27:.34))
    }
    density.needsUpdate=centers.needsUpdate=true
  }
  return {mesh,update,dispose(){mat.dispose();grid.dispose()}}
}
