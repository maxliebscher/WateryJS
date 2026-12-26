import * as T from 'three/webgpu'
import {texture,uv,vec2,vec3,instanceIndex,hash,mix,positionWorld} from 'three/tsl'
import {createWaterGrain} from '../src/microstructure.js'
import {createClearIce} from '../src/ice/index.js'
import {conifers} from './conifers.js'

const params=new URLSearchParams(location.search),view=params.get('view')??'down'
const url=params.get('cache')
for(const name of ['down','trunks','glide','shore']){
  const a=document.createElement('a'),link=new URL(location.href)
  link.searchParams.set('view',name)
  a.href=link
  a.textContent=name
  if(view===name)a.setAttribute('aria-current','page')
  document.querySelector('nav').append(a)
}
const renderer=new T.WebGPURenderer({antialias:true,forceWebGL:params.has('gl')})
await renderer.init()
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.02,180)
scene.background=new T.Color(.048,.29,.86)
const meta=await (await fetch(url?url+'/scene.json':new URL('./ice/scene.json',import.meta.url))).json()
const light=new Uint8Array(await (await fetch(url?url+'/light.bin':new URL('./ice/light.bin',import.meta.url))).arrayBuffer())
const start=performance.now()
const ice=await createClearIce({...meta,light})
scene.add(ice.object)
const sun=new T.DirectionalLight(0xffd798,3)
sun.position.set(-4,2,2)
scene.add(sun,new T.HemisphereLight(0xc9faff,0x245560,1.6))
const bark=new T.MeshStandardNodeMaterial({color:0xb6c666})
const coat=createWaterGrain(meta.seed^137)
const moss=texture(coat,uv().mul(vec2(1,8)).add(hash(instanceIndex))).b
const coatColor=mix(vec3(.44,.55,.13),vec3(.046,.27,.25),positionWorld.y.negate().sub(.5).div(3).clamp())
bark.colorNode=coatColor.mul(moss.mul(1.35).add(.17))
ice.submerged(bark)
const pose=new T.Object3D(),axis=new T.Vector3(),up=new T.Vector3(0,1,0)
for(const thick of [true,false]){
  const rows=meta.wood.filter(row=>(row[6]>=.028)===thick)
  const geo=new T.CylinderGeometry(thick?.33:.68,1,1,thick?9:4,thick?16:1,!thick)
  if(thick){
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const bend=Math.sin(Math.PI*(p.getY(i)+.5))
      p.setX(i,p.getX(i)+.36*bend)
    }
    geo.computeVertexNormals()
  }
  const logs=new T.InstancedMesh(geo,bark,rows.length)
  rows.forEach(([x,y,z,u,v,w,r],i)=>{
    axis.set(u-x,v-y,w-z)
    pose.position.set(x,y,z).addScaledVector(axis,.5)
    pose.scale.set(r,axis.length(),r)
    pose.quaternion.setFromUnitVectors(up,axis.normalize())
    pose.updateMatrix()
    logs.setMatrixAt(i,pose.matrix)
  })
  logs.frustumCulled=false
  scene.add(logs)
}
const floor=new T.Mesh(new T.BoxGeometry(150,16,150),new T.MeshBasicMaterial({color:new T.Color(...meta.fog),side:T.BackSide}))
floor.position.y=-8.01
scene.add(floor)
const bank=new T.Mesh(new T.BoxGeometry(160,.64,50),new T.MeshStandardMaterial())
bank.position.z=-55
scene.add(bank)
const fir=new T.MeshBasicMaterial({map:conifers(),alphaTest:.4,color:0x877b4f})
const needles=[0xb6c489,0xaeb780,0xbec592,0x95ac72,0xabb981,0xc0bf91,0x98a677,0x9ca775]
for(let i=0;i<8;i++){
  const shade=new T.Color(needles[i])
  const rows=meta.trees.filter((_,j)=>j%8===i)
  const geo=new T.PlaneGeometry()
  const uv=geo.attributes.uv
  for(let k=0;k<4;k++)uv.setX(k,(uv.getX(k)+i)/8)
  const trees=new T.InstancedMesh(geo,fir,rows.length)
  pose.rotation.set(0,0,0)
  rows.forEach(([x,y,z,h],j)=>{
    pose.position.set(x,h*.5,z)
    pose.scale.set(.25*h,h,1)
    pose.updateMatrix()
    trees.setMatrixAt(j,pose.matrix)
    trees.setColorAt(j,shade)
  })
  scene.add(trees)
}
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
const build=performance.now()-start,frames=meta.views[view]
let begin
function draw(time){
  begin??=time
  const frame=params.has('frame')?Number(params.get('frame')):Math.floor((time-begin)*.024)
  const f=frames[frame%frames.length]
  ice.update(meta.sparkles[view][frame%frames.length])
  camera.position.set(f[0],f[1],f[2])
  camera.rotation.set(f[4],-f[3],0,'YXZ')
  renderer.render(scene,camera)
  if(!document.body.dataset.ready){
    document.body.dataset.ready=JSON.stringify([renderer.backend.isWebGPUBackend?"gpu":"gl",build,renderer.info.render.triangles,renderer.info.render.drawCalls])
  }
}
if(view==='glide'&&!params.has('frame'))renderer.setAnimationLoop(draw)
else{
  draw(0)
  addEventListener('resize',()=>draw(0))
}
