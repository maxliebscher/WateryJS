import * as T from 'three/webgpu'

export async function coveGeometry(base){
  const file=await fetch(base+'/scene.wgm')
  const {bodies}=await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).json()
  const geometry=new T.BufferGeometry(),positions=[],indices=[]
  for(const body of bodies){
    const first=positions.length/3
    for(const i of body.indices)indices.push(i+first)
    for(const x of body.positions)positions.push(x)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('moisture',new T.BufferAttribute(new Float32Array(positions.length/3),1))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function coveCamera(camera,view,index){
  const push=Math.min(1,index/143),lee=view==='lee'
  camera.fov=2*Math.atan(18/(lee?40:35)/camera.aspect)*180/Math.PI
  camera.updateProjectionMatrix()
  if(lee){
    camera.position.set(-.073,.345,.33-.072*push)
    camera.lookAt(.21,.102,.117)
  }else{
    camera.position.set(-.052,.395,1.39-.13*push)
    camera.lookAt(.043,.155,.42)
  }
}
