import {reconstruct} from '../src/foam-surface.js'
import {runoff} from './rills.js'
import {inletLight} from './inlet-light.js'
import * as T from 'three/webgpu'
import {readFoamFrame} from '../src/foam-cache.js'
import {fbm} from '../src/swash/beach.js'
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
if(view==='raft-close'||params.has('close')){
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
const rock=new T.PlaneGeometry(3,2,420,240),rp=rock.attributes.position
for(let i=0;i<rp.count;i++){
  const x=rp.getX(i),y=rp.getY(i),z=face(x,y)
  const chip=fbm(44,x*19+z*13,y*21-z*8,3)
  const seam=Math.abs(y-.46*x+.075+.017*Math.sin(x*23)+chip*.015)
  rp.setZ(i,z+.017*(chip-.5)-.013*Math.exp(-seam*162))
}
rock.computeVertexNormals()
const cliff=new T.Mesh(rock,new T.MeshStandardMaterial({color:0xbababa}))
scene.add(cliff)
const film=params.get('quality')==='film'
const net=reconstruct(meta.res,film),g=new T.BufferGeometry()
g.setAttribute('position',new T.BufferAttribute(net.position,3))
g.setAttribute('normal',new T.BufferAttribute(net.normal,3))
g.setIndex(new T.BufferAttribute(net.indices,1))
const ocean=new T.Mesh(g,new T.MeshStandardMaterial({color:0xababab,roughness:.26,side:T.DoubleSide}))
ocean.frustumCulled=false
scene.add(ocean)
const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x72969e,roughness:.12}),4096)
spray.frustumCulled=false
spray.visible=view!=="foam-only"
scene.add(spray)
const mask=view==='foam-only'
scene.background=new T.Color(mask?0:0x06161a)
if(mask){
  cliff.material=new T.MeshBasicMaterial({color:0})
  ocean.material=new T.MeshBasicMaterial({color:0,side:T.DoubleSide})
}
const bubbles=new T.InstancedMesh(new T.CircleGeometry(1,10),
  new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),12*meta.res**2)
bubbles.frustumCulled=false
bubbles.visible=view!=='clay'
scene.add(bubbles)
const shade=mask||view==='clay'?null:inletLight({cliff,ocean,bubbles,meta,film})
const drain=shade?runoff(scene,meta.seed):null
const close=view==='raft-close'&&shade
const singles=close?new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
  new T.MeshStandardMaterial({roughness:.09,transparent:true,opacity:.39,depthWrite:false}),bubbles.instanceMatrix.count):null
const head=close?new Int32Array(84*44*84):null
const next=close?new Int32Array(bubbles.instanceMatrix.count):null
if(singles){
  singles.frustumCulled=false
  scene.add(singles)
}
function bucket(data,i){
  return 1+Math.floor(data[i]*80/65535)+84*(1+Math.floor(data[i+1]*40/65535)+44*(1+Math.floor(data[i+2]*80/65535)))
}
function isolated(data,i){
  const id=bucket(data,i)
  for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)for(let a=-1;a<=1;a++){
    for(let b=head[id+a+84*(j+44*k)];b!==-1;b=next[b/4]){
      if(i===b)continue
      const x=(data[i]-data[b])*2,y=data[i+1]-data[b+1],z=(data[i+2]-data[b+2])*2
      if(x*x+y*y+z*z<((.004+((data[i+3]&1023)+(data[b+3]&1023))*.00001)*65535)**2)return false
    }
  }
  return true
}
const matrix=new T.Matrix4(),point=new T.Vector3(),up=new T.Vector3(0,0,1)
const size=new T.Vector3(),rotation=new T.Quaternion(),direction=new T.Vector3()
function cells(frame){
  const r=frame.res,n=2*r+2,zStride=n*(r+2),f=frame.density,data=frame.bubbles
  let count=0,singleCount=0
  if(close){
    head.fill(-1)
    for(let i=0;i<data.length;i+=4){
      const id=bucket(data,i)
      next[i/4]=head[id]
      head[id]=i
    }
  }
  for(let i=0;i<data.length;i+=4){
    const x=data[i]/32767.5-1,y=data[i+1]/65535-.4,z=data[i+2]/32767.5-.5
    const radius=(data[i+3]&1023)*.00001
    const id=1+Math.floor((x+1)*r)+n*(1+Math.floor((y+.4)*r))+zStride*(1+Math.floor((z+.5)*r))
    direction.set(f[id-1]-f[id+1],f[id-n]-f[id+n],f[id-zStride]-f[id+zStride])
    if(direction.lengthSq()<1)direction.set(0,1,0)
    direction.normalize()
    rotation.setFromUnitVectors(up,direction)
    point.set(x,y,z)
    const alone=close&&radius>.0025&&isolated(data,i)
    if(alone){
      size.setScalar(radius)
      singles.setMatrixAt(singleCount++,matrix.compose(point,rotation,size))
    }
    size.setScalar(alone?0:radius*1.32)
    matrix.compose(point,rotation,size)
    bubbles.setMatrixAt(count++,matrix)
  }
  if(close){
    singles.count=singleCount
    singles.instanceMatrix.needsUpdate=true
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
  drain?.(frame)
  cells(frame)
  shade?.(frame,renderer,camera)
  g.setDrawRange(0,net.build(frame))
  spray.count=net.dropCount
  for(let i=0;i<spray.count;i++){
    const p=i*4,d=net.drops,r=d[p+3]
    spray.setMatrixAt(i,matrix.makeScale(r,1.3*r,r).setPosition(d[p],d[p+1],d[p+2]))
  }
  spray.instanceMatrix.needsUpdate=true
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=g.index.needsUpdate=true
  renderer.render(scene,camera)
}
// Keep a bounded lookahead on long bakes. A fixed frame seek never
// depends on completing playback or retaining the whole simulation.
const pending=new Map()
function read(i){
  if(!pending.has(i))pending.set(i,load(i))
  return pending.get(i)
}
window.renderAt=async t=>{
  const i=Math.max(0,Math.min(meta.frames-1,Math.floor(t*24+.0001)))
  draw(await read(i))
  pending.delete(i)
}
await window.renderAt(Number(params.get('frame')||0))
window.ready=true
console.log(renderer.backend.isWebGPUBackend?'webgpu':'webgl2',renderer.info.render.drawCalls,renderer.info.render.triangles)
if(!params.has('frame')){
  const lookahead=meta.res>60?3:8
  let next=1
  function buffer(){
    while(next<meta.frames&&pending.size<lookahead)read(next++)
  }
  buffer()
  await Promise.all(pending.values())
  const start=performance.now()
  let last=0
  async function play(){
    const i=Math.min(meta.frames-1,Math.floor((performance.now()-start)*.024))
    if(i>last){
      draw(await read(i))
      for(let j=last+1;j<=i;j++)pending.delete(j)
      last=i
      next=Math.max(next,i+1)
      buffer()
    }
    if(i<meta.frames-1)requestAnimationFrame(play)
  }
  requestAnimationFrame(play)
}
