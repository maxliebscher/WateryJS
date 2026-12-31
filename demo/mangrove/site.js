import {
  Color, DirectionalLight, Euler, Float32BufferAttribute, FogExp2, HemisphereLight, InstancedMesh, Matrix4,
  Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector2, Vector3, DoubleSide
} from 'three'
import { createWaterWeather } from '../../src/index.js'
import { brought } from '../../src/ice/slices.js'
import { mineral } from '../mineral.js'
import { horizon } from '../horizon.js'
import { random, ridge, smooth, turn } from '../seed.js'
import { leafGeometry, woodGeometry } from './trees.js'
import { area, bed, brake, plant, rootsOf, waters, wide } from './waters.js'
export { area, dapple } from './waters.js'

function mud(material){
  const g=new PlaneGeometry(60,60,200,200).rotateX(-Math.PI/2),{position,uv}=g.attributes,tint=[]
  for(let i=0;i<position.count;i++){
    // A fine middle and a coarse rim from one grid.
    const u=position.getX(i)/30,v=position.getZ(i)/30
    const x=30*(.17*u+.83*u*u*u),z=30*(.17*v+.83*v*v*v)
    position.setXYZ(i,x,bed(x,z),z)
    uv.setXY(i,x/1.1,z/1.1)
    const spots=ridge(x*3.1,z*3.1),litter=smooth(.6,.74,ridge(x*11,z*9+3))
    const l=(.5+.55*spots)*(1-.35*litter)
    tint.push(l*.4,l*.335,l*.235)
  }
  g.computeVertexNormals()
  g.setAttribute('color',new Float32BufferAttribute(tint,3))
  const mesh=new Mesh(g,material)
  mesh.receiveShadow=true
  return mesh
}

function foliage(trees,seed,material,{each,size}){
  const rand=random(seed),g=leafGeometry(),total=trees.length*each
  const mesh=new InstancedMesh(g,material,total),m=new Matrix4(),p=new Vector3(),q=new Quaternion(),e=new Euler(),s=new Vector3(),c=new Color()
  let k=0
  for(const tree of trees){
    // Leaves sit in rosettes at the ends of the twigs.
    const rosettes=Array.from({length:Math.ceil(each/9)},()=>{
      const tip=tree.tips[Math.floor(rand()*tree.tips.length)],a=rand()*turn,r=.46*Math.sqrt(rand())
      return [tip.x+r*Math.cos(a),tip.y+.95*(rand()-.4),tip.z+r*Math.sin(a),rand()]
    })
    for(let i=0;i<each;i++,k++){
      const [x,y,z,tone]=rosettes[Math.floor(i/9)],a=(i%9)*2.4+tone*9,l=size*(.75+.5*rand())
      p.set(x+Math.cos(a)*l*.5,y+.05*rand(),z-Math.sin(a)*l*.5)
      mesh.setMatrixAt(k,m.compose(p,q.setFromEuler(e.set(1.1*(rand()-.5),a,.15+.95*rand(),'YXZ')),s.setScalar(l)))
      const v=.55+.75*rand(),old=rand()<.035
      mesh.setColorAt(k,old?c.setRGB(.42*v,.31*v,.045):c.setRGB((.085+.06*tone)*v,(.19+.06*tone)*v,.038*v))
    }
  }
  return mesh
}

export async function createSite(scene,seed){
  const {map,sky}=horizon(scene,'open',1)
  // Bits of bright sky between dark trunks read as foam. The reflected
  // camera hangs below the water and sees a darker, cooler dome.
  sky.onBeforeRender=(r,s,camera)=>camera.matrixWorld.elements[13]<0?sky.material.color.setRGB(.3,.41,.475):sky.material.color.setRGB(.50,.68,.78)
  const sun=[-.49,.64,-.59]
  const lamp=new DirectionalLight(0xffdc9a,6.2)
  lamp.position.fromArray(sun).multiplyScalar(14).add(new Vector3(1,0,-1))
  lamp.target.position.set(1,0,-1)
  lamp.castShadow=true
  Object.assign(lamp.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:30})
  lamp.shadow.mapSize.set(3072,3072)
  lamp.shadow.normalBias=.011
  // Nothing that casts a shadow ever moves.
  lamp.shadow.autoUpdate=false
  lamp.shadow.needsUpdate=true
  scene.fog=new FogExp2(0x8fb59c,.024)
  scene.add(lamp,lamp.target,new HemisphereLight(0xb4dcf4,0x6c7442,1.2))
  const grain=mineral(false,true)
  const ground=new MeshStandardMaterial({...grain,vertexColors:true,roughness:.93,normalScale:new Vector2(.35,.35)})
  const bark=new MeshStandardMaterial({...grain,vertexColors:true,roughness:.84,normalScale:new Vector2(.22,.22)})
  const leaf=new MeshStandardMaterial({color:0xffffff,roughness:.46,side:DoubleSide})
  const {trees,far}=plant(seed)
  const wood=new Mesh(woodGeometry(trees,11),bark),back=new Mesh(woodGeometry(far,5),bark)
  wood.castShadow=wood.receiveShadow=back.receiveShadow=true
  // A closed green wall ends the view inland.
  const rand=random(seed+9),hedge=Array.from({length:34},(_,i)=>{
    const f=i/33,x=f<.62?-2.5+20*f:10.5+rand(),z=f<.62?-15.5+2*rand():-15+25*(f-.62)/.38
    return {tips:Array.from({length:26},()=>new Vector3(x+1.3*(rand()-.5),.2+5.4*rand(),z+1.3*(rand()-.5)))}
  })
  const bush=foliage(hedge,seed+8,leaf,{each:500,size:.62})
  const crown=foliage(trees,seed+5,leaf,{each:1080,size:.14}),wall=foliage(far,seed+6,leaf,{each:500,size:.32})
  crown.castShadow=crown.receiveShadow=wall.receiveShadow=true
  scene.add(mud(ground),wood,back,crown,wall,bush)

  const thicket=brake(rootsOf({trees,far}))
  // Shelter acts on the energy, so the transmission enters squared.
  const weather=createWaterWeather({...wide,width:64,height:64,seed,depthAt:(x,z)=>-bed(x,z),
    roof:(x,z)=>1-thicket.transmission(x,z)**2,source:()=>breeze})
  const [ahead]=brought('mangrove '+seed)
  const {field,bank,sections}=await ahead?.catch(()=>null)??waters(seed)
  return {wood,sun,field,bank,weather,thicket,sections,
    dispose(){
      weather.dispose()
      lamp.shadow.dispose()
      for(const o of scene.children)if(o.isMesh){o.geometry.dispose();if(o.isInstancedMesh)o.dispose()}
      for(const o of [ground,bark,leaf,sky.material,map,...Object.values(grain)])o.dispose()
    }}
}
const breeze={wind:1.4,windX:1,windZ:.12,gust:.2,rain:0}
