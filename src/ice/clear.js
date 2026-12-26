import {iceMarks} from './marks.js'
import {createWaterGrain} from '../microstructure.js'

/** Horizontal slab, metres, y=0. Uses WebGPURenderer on either backend. */
export async function createClearIce({seed=6138,marks=iceMarks({seed}),size=160,
  loss=[.71,.19,.135],fog=[.002,.103,.155],light,n}={}){
  const T=await import('three/webgpu')
  const {Fn,vec3,vec4,float,positionLocal,positionWorld,cameraPosition,modelWorldMatrix,modelWorldMatrixInverse,
    varyingProperty,texture,reflector,screenUV,mix,frontFacing,select}=await import('three/tsl')
  const object=new T.Group(),grain=createWaterGrain(seed),owned=[],h=marks.thickness
  const mirror=reflector({resolutionScale:.75,bounces:false})
  const surface=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false})
  const slope=texture(grain,positionWorld.xz.mul(.125)).rg.sub(.5)
  mirror.uvNode=screenUV.flipX().add(slope.mul(.013))
  surface.colorNode=mirror.rgb
  const grazing=float(1).sub(cameraPosition.sub(positionWorld).normalize().y.clamp())
  surface.opacityNode=grazing.pow(5).mul(.982).add(.018)
  const face=new T.Mesh(new T.PlaneGeometry(size,size),surface)
  face.rotation.x=-Math.PI/2
  face.add(mirror.target)
  face.renderOrder=3
  object.add(face)
  owned.push(grain,mirror,face.geometry,surface)

  // Solve the horizontal path length for tan(theta_air). An apparent
  // vertical displacement then projects to exactly the same screen point.
  function refract(material){
    const original=varyingProperty('vec3')
    material.positionNode=Fn(()=>{
      const p=modelWorldMatrix.mul(vec4(positionLocal,1)).xyz.toVar()
      original.assign(p)
      const depth=p.y.negate().max(0),ice=depth.min(h),water=depth.sub(ice)
      const height=cameraPosition.y.max(.01),span=p.xz.sub(cameraPosition.xz).length()
      const ratio=(t,index)=>float(1).div(t.mul(t).mul(index*index-1).add(index*index).sqrt())
      const apparent=t=>ice.mul(ratio(t,1.31)).add(water.mul(ratio(t,1.333)))
      const t=span.div(height.add(depth.mul(.75))).toVar()
      for(let i=0;i<6;i++)t.assign(span.div(height.add(apparent(t))))
      p.y.assign(apparent(t).negate())
      return modelWorldMatrixInverse.mul(vec4(p,1)).xyz
    })()
    return original
  }

  let atlas
  if(light){
    if(light.length!==3*n*n)throw RangeError('Expected three light planes')
    const rgba=new Uint8Array(4*n*n)
    for(let i=0;i<n*n;i++)for(let j=0;j<3;j++)rgba[i*4+j]=light[i+j*n*n]
    atlas=new T.DataTexture(rgba,n,n)
    atlas.wrapS=atlas.wrapT=T.RepeatWrapping
    atlas.minFilter=atlas.magFilter=T.LinearFilter
    atlas.needsUpdate=true
    owned.push(atlas)
  }
  // Host meshes retain ownership. Apply before first compilation.
  function submerged(material){
    const p=refract(material),d=p.y.negate().max(0)
    const uv=p.xz.mul(.125)
    const transmission=d.mul(vec3(...loss)).negate().exp()
    const base=material.colorNode??vec3(...material.color.toArray())
    let lit=base
    if(atlas){
      const f=texture(atlas,uv).rgb.mul(255/96)
      lit=base.mul(mix(mix(f.x,f.y,d.sub(1).div(2).clamp()),f.z,d.sub(3).div(4).clamp()).mul(.5).add(.5))
    }
    material.colorNode=lit.mul(transmission)
    const fill=lit.mul(transmission).mul(.34)
    material.emissiveNode=vec3(...fog).mul(transmission.oneMinus()).add(fill)
    return material
  }

  for(const kind of ['faults','cuts']){
    const vertices=[],ids=[],fault=kind==='faults'
    for(const [x,z,u,v] of marks[kind]){
      const i=vertices.length/3,dx=(v-z)*.009,dz=(x-u)*.009
      if(fault)vertices.push(x,-.001,z,u,-.001,v,x,-h,z,u,-h,v)
      else vertices.push(x-dx,.0001,z-dz,u-dx,.0001,v-dz,x+dx,.0001,z+dz,u+dx,.0001,v+dz)
      ids.push(i,i+1,i+2,i+1,i+3,i+2)
    }
    const geo=new T.BufferGeometry(),mat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide})
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setIndex(ids)
    if(fault)refract(mat)
    mat.opacityNode=fault?select(frontFacing,.13,.009):float(.42)
    const mesh=new T.Mesh(geo,mat)
    mesh.renderOrder=fault?1:4
    object.add(mesh)
    owned.push(geo,mat)
  }
  for(const kind of ['chips','air']){
    const air=kind==='air',data=marks[kind],pose=new T.Object3D()
    const mat=new T.MeshBasicNodeMaterial({transparent:air,opacity:air?.64:1})
    if(air)refract(mat)
    const geo=new T.IcosahedronGeometry(1,air?1:0)
    const mesh=new T.InstancedMesh(geo,mat,data.length)
    for(let i=0;i<data.length;i++){
      const [x,y,z,r,b]=data[i]
      if(air){pose.position.set(x,y,z);pose.scale.set(r,b,r)}
      else{pose.position.set(x,.0003,y);pose.scale.set(z,z*.47,z)}
      pose.updateMatrix()
      mesh.setMatrixAt(i,pose.matrix)
    }
    object.add(mesh)
    owned.push(mesh,geo,mat)
  }
  function dispose(){
    object.removeFromParent()
    for(const item of owned)item.dispose()
    owned.length=0
  }
  return {object,submerged,dispose}
}
