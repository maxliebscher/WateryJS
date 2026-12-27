import * as T from 'three/webgpu'

export async function coveGeometry(base){
  const file=await fetch(base+'/scene.wgm')
  const {bodies}=await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).json()
  const geometry=new T.BufferGeometry(),positions=[],indices=[],bed=[]
  for(const body of bodies){
    const first=positions.length/3
    for(const i of body.indices){
      indices.push(i+first)
      if(body.kind==='bed')bed.push(i+first)
    }
    for(const x of body.positions)positions.push(x)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('moisture',new T.BufferAttribute(new Float32Array(positions.length/3),1))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  if(bed.length){
    const floor=new T.BufferGeometry()
    floor.setAttribute('position',geometry.attributes.position)
    floor.setIndex(bed)
    geometry.userData.floor=floor
    geometry.userData.bedHeight=bedSurvey(geometry,bed)
  }
  return geometry
}

export function coveCamera(camera,view,index,scale=1){
  const push=Math.min(1,index/143),lee=view==='lee'
  camera.fov=2*Math.atan(18/(scale===2?50:lee?40:35)/camera.aspect)*180/Math.PI
  camera.updateProjectionMatrix()
  if(scale===2&&lee){
    camera.position.set(-.49,.54,.91-.07*push)
    camera.lookAt(-.052,.061,.425)
  }else if(scale===2){
    camera.position.set(-.43,1.5,1.79-.14*push)
    camera.lookAt(.038,.14,.385)
  }else if(lee){
    camera.position.set(-.073,.345,.33-.072*push)
    camera.lookAt(.21,.102,.117)
  }else{
    camera.position.set(-.052,.465,1.448-.13*push)
    camera.lookAt(.043,.105,.42)
  }
}

// Highest bed intersection per top-down texel. Keep the bed's original
// triangles for the render pass and sample this map only for pebble roots.
export function bedSurvey(geometry,triangles){
  const p=geometry.attributes.position.array
  const side=257,map=new Float32Array(side*side).fill(-.4)
  for(let t=0;t<triangles.length;t+=3){
    const a=3*triangles[t],b=3*triangles[t+1],c=3*triangles[t+2]
    const x=(p[a]+1)*128,z=(p[a+2]+.5)*128
    const u=(p[b]-p[a])*128,v=(p[b+2]-p[a+2])*128
    const w=(p[c]-p[a])*128,h=(p[c+2]-p[a+2])*128
    const det=u*h-v*w
    if(Math.abs(det)<1e-8)continue
    for(let j=Math.max(0,Math.ceil(z+Math.min(0,v,h)));j<=Math.min(256,z+Math.max(0,v,h));j++)
      for(let i=Math.max(0,Math.ceil(x+Math.min(0,u,w)));i<=Math.min(256,x+Math.max(0,u,w));i++){
        const s=((i-x)*h-(j-z)*w)/det,r=((j-z)*u-(i-x)*v)/det
        if(s<0||r<0||s+r>1)continue
        map[i+side*j]=Math.max(map[i+side*j],(1-s-r)*p[a+1]+s*p[b+1]+r*p[c+1])
      }
  }
  return (x,z)=>map[Math.round((x+1)*128)+side*Math.round((z+.5)*128)]
}
