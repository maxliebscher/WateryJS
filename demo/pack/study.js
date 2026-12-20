// Pack ice: swell rolls in under the edge, leads freeze over, the sheet closes
// and the thaw breaks it up again. One clock drives sea, drift and season.
import * as T from 'three'
import {createOpenSea,skyRadiance} from '../../src/offshore/index.js'
import {createPackIce} from '../../src/ice/index.js'
import {heaveAt} from '../../src/ice/pack-field.js'
import {displayed} from '../grade.js'

const ease=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
const LENGTH=48
// Loose floes, frost, one sheet, thaw, drained ponds and loose floes again.
export const season=t=>{
  const s=t%LENGTH
  return {freeze:ease(3,18,s)*(1-ease(23,39,s)),melt:ease(23,33,s)*(1-ease(40,LENGTH,s))}
}
// eye x, height, z, heading, pitch, lens
const shots={
  edge:[0,2.2,0,.30,-.14,44],
  leads:[-6,40,-22,-.12,-.64,44],
  below:[4,-5,-34,.45,.50,72]
}
// Bake the same sky the sea reflects into a small light probe for the ice.
function packSky({sun,sunlight,intensity,horizon,zenith},dome){
  const aim=new T.Vector3(...sun).normalize()
  const haze={horizon,zenith,light:[...sunlight,1],sun:aim.toArray()}
  const W=64,H=32,pixels=new Float32Array(W*H*4)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const a=((i+.5)/W-.5)*2*Math.PI,b=((j+.5)/H-.5)*Math.PI
    pixels.set([...skyRadiance([Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)],haze),1],4*(j*W+i))
  }
  if(!dome){
    dome=new T.DataTexture(pixels,W,H,T.RGBAFormat,T.FloatType)
    dome.mapping=T.EquirectangularReflectionMapping;dome.minFilter=dome.magFilter=T.LinearFilter;dome.needsUpdate=true
  }
  return {aim,haze,dome,pixels,intensity}
}
export async function build({r,scene,camera,params,seed,inputs}){
  const gpu=!!r.isWebGPURenderer
  const optics={calm:1,horizon:[.59,.585,.57,4.7],zenith:[.07,.15,.26,.56],sunlight:[1,.78,.56],
    sun:[-.52,.157,-.84],intensity:1.36,fog:.0017,volume:[.004,.048,.077],density:.64}
  const swell={height:1.5,period:8.2,heading:[-.35,-1],spread:20}
  const water=await createOpenSea({renderer:r,seed,ice:true,physicsGrid:64,n:params.has('n')?Number(params.get('n')):undefined,optics,
    backend:params.get('fft')||'auto',
    spectrum:{swell,wind:{height:.62,period:4.1,heading:[.5,-1]}}})
  const pack=await createPackIce({renderer:r,sea:water,seed,swell,position:[0,-90],extent:[300,240],
    material:params.has('plain')?new T.MeshPhysicalMaterial({color:0xe4eef6,roughness:.62}):undefined})
  scene.add(water.object,pack.object)
  if(params.has('dry'))water.mesh.visible=false
  const daylight=packSky(optics)
  // WebGPU rebuilds the material graph when the environment texture changes.
  // Reuse it and refresh its pixels. WebGL caches each static probe separately.
  const sunrise=packSky({sun:[-.51,.122,-.84],intensity:2.42,sunlight:[1,.492,.232],
    horizon:[.86,.376,.335,8.85],zenith:[.025,.128,.362,1.15]},gpu?daylight.dome:null)
  const edge={probe:sunrise,sun:[1,.56,.342],key:12.56,sky:[.265,.435,1],fill:1.056,back:[.24,.39,.935],bounce:1.79,
    env:.196,exposure:1.12,mist:.00195,water:[.003,.041,.125],haze:.00053}
  const leads={probe:daylight,sun:[1,.65,.38],key:10,sky:[.335,.51,.995],fill:.94,back:[.30,.49,.98],bounce:1.78,
    env:.205,exposure:1.04,mist:.00265,water:[.0035,.040,.108],haze:.00081}
  const below={probe:daylight,sun:[.24,.79,.92],key:1.04,sky:[.54,.71,.86],fill:1.51,back:[.46,.64,.78],bounce:.42,
    env:.066,exposure:1.07,mist:params.has('plain')?.062:0,water:optics.volume,haze:optics.fog}
  const sun=new T.DirectionalLight()
  sun.castShadow=true
  sun.shadow.mapSize.set(4096,4096)
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.06
  const sky=new T.HemisphereLight(0xffffff,new T.Color(.063,.19,.24))
  // The blue half of the sky, opposite the sun, models the drifts in shade.
  const back=new T.DirectionalLight()
  back.position.set(.8,.42,.30)
  scene.add(back)
  scene.add(sun,sun.target,sky)
  scene.fog=new T.FogExp2(0xffffff,.0021)
  const look=new T.Vector3(),centre=new T.Vector3()
  // Over open water, a few metres off the first floes,
  // with the tallest raised slabs of the rim in the right third.
  const turn=shots.edge[3],from=m=>[m.x+12*Math.sin(turn)-3.6*Math.cos(turn),m.z+12*Math.cos(turn)+3.6*Math.sin(turn)]
  const seat=pack.landmarks.filter(m=>{const d=pack.inside(...from(m));return d<-3&&d>-14&&Math.abs(m.x)<110}).sort((a,b)=>b.height-a.height)[0]
  if(seat)[shots.edge[0],shots.edge[2]]=from(seat)
  else while(pack.inside(shots.edge[0],shots.edge[2])>-11)shots.edge[2]+=.5
  // Under the widest lead near by, so daylight falls in.
  let best=0
  for(let x=-40;x<=40;x+=4)for(let z=-75;z<=-25;z+=4){
    let open=0
    for(let r=1;r<12&&open===r-1;r++)if([0,1,2,3,4,5,6,7].every(k=>!pack.query(x+r*Math.cos(k*.785),z+r*Math.sin(k*.785),0).covered))open=r
    if(open>best){best=open;shots.below[0]=x;shots.below[2]=z+3}
  }
  let state
  const held=['freeze','melt'].map(k=>params.has(k)?T.MathUtils.clamp(Number(params.get(k))||0,0,1):null)

  function draw(t,dt,view){
    state=season(t)
    if(held[0]!==null)state.freeze=held[0]
    if(held[1]!==null)state.melt=held[1]
    const [x,y,z,h,p,fov]=shots[view]??shots.edge
    const yaw=h+inputs.yaw,pitch=T.MathUtils.clamp(p-inputs.pitch,-1.5,1.5),under=view==='below'
    camera.fov=fov*Math.max(1,Math.min(1.5,1.2/camera.aspect));camera.near=.12;camera.far=3200;camera.updateProjectionMatrix()
    water.advance(t)
    // Let the lens settle with the swell as the lead freezes.
    const lift=view==='edge'?.75*water.probes.ride(x,z,t).y*
      heaveAt(pack.inside(x,z),{x:state.freeze,w:water.pack.uniforms.packState.w}):0
    camera.position.set(x,under?y*inputs.zoom:lift+y*inputs.zoom,z)
    look.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
    camera.lookAt(centre.copy(camera.position).add(look))
    camera.updateMatrixWorld()
    const light=under?below:view==='leads'?leads:edge
    const {aim,haze,dome,pixels,intensity}=light.probe
    const medium=water.pack.medium
    // Only the shot selects the sky. Orbiting leaves it anchored in world space.
    if(scene.environment!==dome||dome.image.data!==pixels){
      if(dome.image.data!==pixels){
        dome.image.data=pixels
        dome.needsUpdate=true;dome.needsPMREMUpdate=true
      }
      scene.environment=dome
      medium.sun.set(aim.x,aim.y,aim.z,intensity)
      medium.light.set(haze.light[0],haze.light[1],haze.light[2],medium.light.w)
      medium.horizon.fromArray(haze.horizon)
      medium.zenith.fromArray(haze.zenith)
    }
    medium.volume.set(...light.water,optics.density)
    medium.time.w=light.haze
    water.update(camera,t)
    pack.update(t,{...state,camera})
    // Orbiting changes only the lens direction. Keep the shadow projection
    // locked to the floes, including its sub-texel phase.
    const span=view==='leads'?112:67,flat=Math.hypot(look.x,look.z)||1
    centre.set(x,0,z)
    Object.assign(sun.shadow.camera,{left:-span,right:span,top:span*.22+4,bottom:-span*.22-4,near:1,far:400})
    sun.shadow.camera.updateProjectionMatrix()
    sun.target.position.copy(centre);sun.position.copy(centre).addScaledVector(aim,200)
    // Under water distance ends in exactly the colour the sea gives its depths.
    const mu=Math.max(0,(look.x*aim.x+look.z*aim.z)/flat),deep=Math.exp(camera.position.y*.091)*(.65+.79*mu*mu)
    const far=under?optics.volume.map(v=>v*deep):skyRadiance([look.x/flat,0,look.z/flat],haze)
    scene.fog.density=light.mist
    scene.fog.color.setRGB(...gpu?far:displayed(far,light.exposure))
    // The sun cannot shade through metres of ice: no shadow map below.
    sun.shadow.intensity=under?0:1
    sun.color.setRGB(...light.sun);sun.intensity=light.key
    back.color.setRGB(...light.back);back.intensity=light.bounce
    sky.color.setRGB(...light.sky);sky.intensity=light.fill
    scene.environmentIntensity=light.env
    r.toneMappingExposure=light.exposure
    r.render(scene,camera)
  }
  return {water,draw,hint:'Drag to look around · Scroll for height',
    timeline:{duration:()=>LENGTH,loop:()=>true},
    proof:()=>({study:'pack',value:state.freeze,unit:'freeze',melt:state.melt,...pack.stats}),
    pack,
    dispose(){
      daylight.dome.dispose()
      if(!gpu)sunrise.dome.dispose()
      scene.environment=null;pack.dispose();water.dispose();sun.shadow.dispose();scene.fog=null
    }}
}
