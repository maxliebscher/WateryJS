import {InstancedBufferGeometry,InstancedBufferAttribute,PlaneGeometry,Mesh,MeshBasicNodeMaterial,DoubleSide} from 'three/webgpu'
import {attribute,cameraProjectionMatrix,modelViewMatrix,positionLocal,uv,vec3,vec4,texture3D,cameraPosition,mix} from 'three/tsl'

// Project the velocity over a half-frame shutter. Each instance is a
// tapered streak. Test intervening density to hide spray behind the lip.
export function createDrops(map,film){
  const limit=film?65535:1800
  const grid=new InstancedBufferGeometry(),quad=new PlaneGeometry(2,2)
  grid.index=quad.index
  grid.setAttribute('position',quad.attributes.position)
  grid.setAttribute('uv',quad.attributes.uv)
  const data=new Uint8Array(limit*6)
  const pos=new InstancedBufferAttribute(data.subarray(0,limit*3),3,true)
  const speed=new InstancedBufferAttribute(data.subarray(limit*3),3,true)
  grid.setAttribute('dropPos',pos)
  grid.setAttribute('dropSpeed',speed)
  const mat=new MeshBasicNodeMaterial({side:DoubleSide,transparent:true,depthWrite:false,depthTest:false})
  mat.forceSinglePass=true
  const center=attribute('dropPos','vec3').mul(vec3(20,8,12)).sub(vec3(10,0,0))
  const vel=attribute('dropSpeed','vec3').mul(255).sub(128).div(6)
  const along=modelViewMatrix.mul(vec4(vel,0)).xyz
  const across=vec3(along.y.negate(),along.x,.0001).normalize()
  const offset=across.mul(positionLocal.x.mul(.0025)).add(along.mul(positionLocal.y.div(96)))
  mat.vertexNode=cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(center,1)).add(vec4(offset,0)))
  let visibility=uv().y.mul(uv().y.oneMinus()).mul(1.22)
    .mul(center.sub(cameraPosition).length().smoothstep(.2,1.35))
  for(let i=1;i<=5;i++){
    const p=mix(cameraPosition,center,i/6).add(vec3(10,0,0)).div(vec3(20,8,12))
    visibility=visibility.mul(texture3D(map,p).level(0).r.smoothstep(.08,.26).oneMinus())
  }
  mat.opacityNode=visibility
  const mesh=new Mesh(grid,mat)
  mesh.frustumCulled=false
  function update(drops){
    grid.instanceCount=Math.min(limit,drops.length/6)
    for(let i=0;i<grid.instanceCount;i++){
      for(let d=0;d<3;d++){
        pos.array[3*i+d]=drops[6*i+d]
        speed.array[3*i+d]=drops[6*i+3+d]
      }
    }
    pos.needsUpdate=speed.needsUpdate=true
  }
  return {mesh,update,dispose(){mat.dispose();grid.dispose()}}
}
