import {inletLight} from './inlet-light.js'
import * as T from 'three/webgpu'
import {readFoamFrame,surfaceNet} from '../src/foam-cache.js'
import {face} from './inlet.js'

const params=new URLSearchParams(location.search),view=params.get('view')||'rock'
const base=params.get('cache')||new URL('../wet-foam',location.href).href
const meta=await (await fetch(base+'/index.json')).json()
const renderer=new T.WebGPURenderer({forceWebGL:params.has('gl'),antialias:true})
await renderer.init()
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.02,30)
camera.position.set(.07,.56,1.69)
camera.lookAt(0,.115,.24)
if(view==='raft-close'){
  camera.position.set(.18,.32,.86)
  camera.lookAt(.19,.113,.2)
}else if(view==='eye'||view==='far'){
  camera.position.set(.4,1.7,view==='eye'?3:5.7)
  camera.lookAt(0,0,.5)
}
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
const sun=new T.DirectionalLight(0xfff5e1,2.4)
sun.position.set(-.83,.37,.1)
scene.add(sun,new T.HemisphereLight(0xcce8ff,0x697077,.75))
const rock=new T.PlaneGeometry(3,2,210,120),rp=rock.attributes.position
for(let i=0;i<rp.count;i++)rp.setZ(i,face(rp.getX(i),rp.getY(i)))
rock.computeVertexNormals()
const cliff=new T.Mesh(rock,new T.MeshStandardMaterial({color:0xbababa}))
scene.add(cliff)
const net=surfaceNet(meta.res),g=new T.BufferGeometry()
g.setAttribute('position',new T.BufferAttribute(net.position,3))
g.setAttribute('normal',new T.BufferAttribute(net.normal,3))
g.setIndex(new T.BufferAttribute(net.indices,1))
const ocean=new T.Mesh(g,new T.MeshStandardMaterial({color:0xababab,roughness:.26,side:T.DoubleSide}))
ocean.frustumCulled=false
scene.add(ocean)
const mask=view==='foam-only'
if(mask){
  cliff.material=new T.MeshBasicMaterial({color:0})
  ocean.material=new T.MeshBasicMaterial({color:0,side:T.DoubleSide})
}
const bubbles=new T.InstancedMesh(new T.CircleGeometry(1,10),
  new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),12*meta.res**2)
bubbles.frustumCulled=false
bubbles.visible=view!=='clay'
scene.add(bubbles)
const film=params.get('quality')==='film'
const shade=mask||view==='clay'?null:inletLight({cliff,ocean,bubbles,meta,film})
const matrix=new T.Matrix4(),point=new T.Vector3(),up=new T.Vector3(0,0,1)
const size=new T.Vector3(),rotation=new T.Quaternion(),direction=new T.Vector3()
function cells(frame){
  const r=frame.res,n=2*r+2,zStride=n*(r+2),f=frame.density,data=frame.bubbles
  let count=0
  for(let i=0;i<data.length;i+=4){
    const x=data[i]/32767.5-1,y=data[i+1]/65535-.4,z=data[i+2]/32767.5-.5
    const radius=(data[i+3]&1023)*.00001
    const id=1+Math.floor((x+1)*r)+n*(1+Math.floor((y+.4)*r))+zStride*(1+Math.floor((z+.5)*r))
    direction.set(f[id-1]-f[id+1],f[id-n]-f[id+n],f[id-zStride]-f[id+zStride])
    if(direction.lengthSq()<1)direction.set(0,1,0)
    direction.normalize()
    rotation.setFromUnitVectors(up,direction)
    point.set(x,y,z)
    size.setScalar(radius*1.41)
    matrix.compose(point,rotation,size)
    bubbles.setMatrixAt(count++,matrix)
  }
  bubbles.count=count
  bubbles.instanceMatrix.needsUpdate=true
}
async function load(i){
  const response=await fetch(base+'/'+String(i).padStart(5,'0')+'.wfc')
  if(!response.ok)throw Error('Missing frame '+i)
  const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const frame=readFoamFrame(data)
  if(frame.res!==meta.res||frame.frame!==i)throw Error('Cache mismatch')
  return frame
}
function draw(frame){
  cells(frame)
  shade?.(frame,renderer,camera)
  g.setDrawRange(0,net.build(frame.density))
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.index.needsUpdate=true
  renderer.render(scene,camera)
}
window.renderAt=async t=>draw(await load(Math.min(meta.frames-1,Math.floor(t*24+.0001))))
await window.renderAt(Number(params.get('frame')||0))
window.ready=true
console.log(renderer.backend.isWebGPUBackend?'webgpu':'webgl2',renderer.info.render.drawCalls,renderer.info.render.triangles)
if(!params.has('frame')){
  const start=performance.now()
  let last=0
  async function play(){
    const i=Math.min(meta.frames-1,Math.floor((performance.now()-start)*.024))
    if(i!==last){draw(await load(i));last=i}
    if(i<meta.frames-1)requestAnimationFrame(play)
  }
  requestAnimationFrame(play)
}
