import * as T from 'three'
import {createIcicles,createIceView,iceCrust} from '../../src/ice/index.js'
import {eveningSun,horizon} from '../horizon.js'
import {noise,smooth} from '../seed.js'
import {grit,shelter} from './rock.js'

// eye, aim, field of view in the space of the shelter. `tip` follows from the ice
const shots={
  wall:[-1.63,1.34,2.06, -.19,1.64,.15, 42],
  behind:[1.3,1.3,-1.2, -.55,1.83,1.1, 50]
}
const length=26
// Opens frozen, melts, rests and freezes again.
export const season=t=>.84*(1-smooth(1.2,11,t))+smooth(12.2,24,t)

export async function build({r,scene,camera,params,seed,inputs}){
  const water={stats:{renderer:r.isWebGPURenderer?'webgpu':'webgl2'}}
  const {sky,map}=horizon(scene,'haze',.92)
  const through=createIceView({sight:.27,scale:.64,through:true})
  const light=map.clone();light.mapping=T.EquirectangularReflectionMapping
  scene.environment=light;scene.environmentIntensity=.62
  const site=new T.Group()
  // The low sun rakes along the wall and shines into the shelter.
  const sun=new T.Vector3(...eveningSun).normalize()
  site.rotation.y=Math.atan2(sun.x,sun.z)+.78
  scene.add(site);site.updateMatrixWorld()
  const rock=shelter(),grain=grit(),stone=new T.MeshStandardMaterial({vertexColors:true,map:grain,bumpMap:grain,bumpScale:1.6,roughness:.86,side:T.DoubleSide})
  const snow=new T.MeshStandardMaterial({vertexColors:true,roughness:.95})
  const wall=new T.Mesh(rock.geometry,[stone,snow]);wall.castShadow=wall.receiveShadow=true;wall.name='Rock shelter'
  site.add(wall)
  // The snowfield runs out into the haze of the painted horizon.
  const plain=new T.Mesh(new T.CircleGeometry(120,64).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xf2f5ff,roughness:.95}))
  plain.position.y=-.3;plain.receiveShadow=true;scene.add(plain)
  scene.fog=new T.Fog(0xb6cbd6,9,95)
  const line=pts=>({line:pts.map(position=>({position,normal:[0,0,1]}))})
  const front=await createIcicles({renderer:r,seed,anchors:line(rock.lip.map(([x,y,z])=>[x,y+.042,z-.012])),
    count:206,length:[.12,1.34],radius:[.005,.058],fall:1.6,columns:20,within:through,
    depth:.158,scale:.33,frost:.1,tint:[.35,.72,.83],ribs:.54,leak:.31})
  // A second trickle freezes in the shelter behind the main lip.
  const fringe=await createIcicles({renderer:r,seed:seed+31,anchors:line(rock.ceiling.map(([x,y,z])=>[x,y+.038,z])),
    count:74,length:[.08,.67],radius:[.006,.037],columns:12,rows:30,fall:1.45,
    scale:.28,frost:.18,depth:.11,leak:.26,tint:[.28,.70,.85],within:through})
  // Ice grows up from the floor where most water lands.
  const {plan}=front,drips=[]
  for(const i of Array.from({length:front.count},(_,i)=>i).sort((a,b)=>plan.form[4*b]-plan.form[4*a])){
    const [x,,z]=plan.root.subarray(4*i)
    if(drips.length<14&&drips.every(d=>Math.hypot(d.x-x,d.z-z)>.11))drips.push({x,z,i})
  }
  // Turned upside down, the same shapes rise. Their local up is the pull.
  const floor=await createIcicles({renderer:r,seed:seed+11,blunt:.75,drop:0,fall:0,length:[.06,.34],radius:[.035,.085],columns:16,frost:.3,clarity:.5,
    anchors:drips.map(({x,z},k)=>({position:[x,-rock.ground(x,z),-z],normal:[0,0,-1],share:1-.05*k}))})
  floor.object.rotation.x=Math.PI
  // Melt water leaves the stone through a few cracks, runs down the face,
  // spreads and feeds the curtains. Elsewhere the lip is only damp.
  const streams=[]
  for(const {x,i} of drips)if(streams.every(s=>Math.abs(s.x-x)>.3))streams.push({x,k:i,w:.1+.11*plan.form[4*i],top:.42+.4*noise(x*9+4,2)})
  const course=(s,up)=>s.x+.2*(noise(up*3.1+s.k,s.k*.7)-noise(s.k,s.k*.7))*Math.min(1,up*3)
  const stain=rock.geometry.attributes.color,spot=rock.geometry.attributes.position
  for(let i=0;i<spot.count;i++){
    const x=spot.getX(i),y=spot.getY(i)
    if(y<2.3||spot.getZ(i)<-.8)continue
    const rise=y-rock.lipAt(x)[0]
    let dark=1
    for(const s of streams)dark=Math.min(dark,1-.72*smooth(.05,.012,Math.abs(x-course(s,rise)))*smooth(s.top-.12,s.top,rise)*smooth(s.top+.5,s.top+.2,rise))
    if(dark<1)stain.setXYZ(i,stain.getX(i)*dark,stain.getY(i)*dark,stain.getZ(i)*dark)
  }
  const roots=[front,fringe].flatMap(({plan,count})=>Array.from({length:count},(_,i)=>[...plan.root.subarray(4*i,4*i+3),plan.form[4*i]]))
  const film=await iceCrust({renderer:r,seed,geometry:rock.geometry,thickness:.023,rim:2.2,depth:.093,tint:[.43,.67,.76],cracks:.18,cover:p=>{
    if(p.y<1.3)return -1
    const [y,z]=rock.lipAt(p.x),up=p.y-y,back=3.5*Math.max(0,z-.06-p.z)
    const grain=noise(p.x*14+50,p.y*1.6)-.5+.5*(noise(p.x*5,p.y*3+9)-.5)
    let c=.2+.16*grain-.9*Math.abs(up-.04)-back
    for(const s of streams){
      const run=Math.max(0,Math.min(1,1-up/s.top)),wide=.035+s.w*(.35*run+1.15*run**4)
      const off=(p.x-course(s,Math.max(0,up)))/wide
      c=Math.max(c,(.24+.22*run*run)-.16*off*off+.75*grain-2.2*Math.max(0,up-s.top+.1)-back*.8)
    }
    for(const [a,b,e,l] of roots){
      if(Math.abs(p.x-a)>.3)continue
      const d=Math.hypot(p.x-a,(p.y-b)*.7,p.z-e)
      if(d<.3)c=Math.max(c,.77-d/(.077+.136*l)+.34*grain)
    }
    return c
  }})
  const cap=await iceCrust({renderer:r,seed:seed+3,geometry:rock.mantle,thickness:.09,rim:2.4,snow:1,
    cover:(p,n)=>.62+2.2*(n.y-.72)+.3*(noise(p.x*1.6+7,p.z*1.6+30)-.5)})
  cap.set({freeze:1})
  site.add(front.object,fringe.object,floor.object,film.object,cap.object)
  const key=new T.DirectionalLight(0xffdebc,4.1);key.position.copy(sun).multiplyScalar(12);key.position.y+=.6
  key.castShadow=true;key.shadow.radius=2.5;key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.012;key.shadow.bias=-.0002
  Object.assign(key.shadow.camera,{left:-5,right:5,top:4.5,bottom:-2,near:2,far:24})
  key.shadow.autoUpdate=false
  scene.add(key,new T.HemisphereLight(0xabc8e2,0x80969b,1.51))
  // The longest one near the middle hangs in the close view.
  const {root,form,cut}=front.plan
  let hero=0
  for(let i=0;i<front.count;i++)if(Math.abs(root[4*i])<1.6&&!cut[4*i]&&!cut[4*i+2]&&(form[4*i]>form[4*hero]||Math.abs(root[4*hero])>=1.6))hero=i
  const [hx,hy,hz]=root.subarray(4*hero),long=form[4*hero]
  // The camera rises with the melting tip, so the drop stays in the picture.
  const close=f=>{
    const g=T.MathUtils.clamp((f-form[4*hero+2])/(form[4*hero+3]-form[4*hero+2]),0,1),l=long*(1-(1-Math.min(1,g/.8))**1.7)
    const y=hy-long+.17+.82*(long-l)
    return [hx-.65,y-.148,hz+.24, hx+.017,y-.02,hz, 29]
  }
  const aim=new T.Vector3(),arm=new T.Vector3(),sph=new T.Spherical()
  const savedEye=new T.Matrix4(),savedLens=new T.Matrix4(),size=new T.Vector2(),savedSize=new T.Vector2()
  let view='wall',freeze=0,savedFreeze=-1
  function draw(t,dt,name){
    view=name
    const [x,y,z,ax,ay,az,fov]=shots[view]??close(season(t))
    site.localToWorld(aim.set(ax,ay,az));site.localToWorld(arm.set(x,y,z)).sub(aim)
    sph.setFromVector3(arm);sph.theta+=inputs.yaw;sph.phi=T.MathUtils.clamp(sph.phi-inputs.pitch,.6,2.1);sph.radius*=inputs.zoom*Math.max(1,1.3/camera.aspect)
    camera.position.copy(aim).add(arm.setFromSpherical(sph));camera.position.y=Math.max(.25,camera.position.y)
    camera.fov=fov;camera.near=.03;camera.updateProjectionMatrix();camera.lookAt(aim)
    freeze=season(t)
    front.set({freeze,seconds:t})
    fringe.set({freeze:smooth(.11,.93,freeze),seconds:t});floor.set({freeze})
    film.set({freeze:.35*Math.min(1,4*freeze)+.65*freeze})
    // Both curtains are excluded from the colour capture but still cast a
    // shadow. Reuse that map for the final pass. Individual droplets are
    // smaller than the penumbra and need no separate shadow update.
    camera.updateMatrixWorld()
    r.getDrawingBufferSize(size)
    if(savedFreeze!==freeze)key.shadow.needsUpdate=true
    if(savedFreeze!==freeze||!size.equals(savedSize)||!savedEye.equals(camera.matrixWorld)||!savedLens.equals(camera.projectionMatrix)){
      through.capture(r,scene,camera)
      savedFreeze=freeze;savedSize.copy(size);savedEye.copy(camera.matrixWorld);savedLens.copy(camera.projectionMatrix)
    }
    r.render(scene,camera)
  }
  return {water,draw,hint:'Drag to orbit · Scroll to zoom · R to replay',
    timeline:{duration:()=>length},
    proof:()=>({study:'icicles',view,value:freeze*100,unit:'% frozen'}),
    dispose(){
      scene.environment=null;light.dispose();through.dispose();fringe.dispose();front.dispose();floor.dispose();film.dispose();cap.dispose();rock.geometry.dispose();rock.mantle.dispose();grain.dispose();stone.dispose();snow.dispose();plain.geometry.dispose();plain.material.dispose();key.shadow.dispose()
      sky?.geometry.dispose();sky?.material.dispose();map?.dispose()
    }}
}
