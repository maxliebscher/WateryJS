import {surfaceFlow} from './surface-flow.js'
import {rockFilm} from './rock-film.js'
import {cellFilm} from './cell-film.js'
import * as T from 'three/webgpu'
import {positionWorld,positionView,normalWorld,cameraPosition,vec2,vec3,texture,screenUV,float,
  dot,normalize,reflect,refract,exp,fract,smoothstep,pow,max,mix,sin,uniform,abs,attribute,uv} from 'three/tsl'
import {random} from '../src/swash/beach.js'
import {face} from './inlet.js'

export function inletLight({cliff,ocean,meta,film,mask,net}){
  const rand=random(meta.seed),clock=uniform(0)
  const flow=surfaceFlow(meta.res)
  const bed=new T.Scene(),target=new T.RenderTarget(1,1)
  bed.background=new T.Color(.002,.021,.022)
  const p=positionWorld,eye=normalize(cameraPosition.sub(p))
  const sun=normalize(vec3(-.84,.49,.21))
  const pixels=new Uint8Array(256*256*4)
  const noise=new T.DataTexture(pixels,256,256)
  for(let i=0;i<pixels.length;i++)pixels[i]=rand()*255
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.magFilter=noise.minFilter=T.LinearFilter
  noise.needsUpdate=true
  const shadow=new T.DataTexture(new Uint8Array(256*256*4),256,256)
  shadow.magFilter=shadow.minFilter=T.LinearFilter
  const shade=texture(shadow,p.xz.add(vec2(.73,.55)).mul(.5)).r
  const pebbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,film?1:0),
    new T.MeshBasicNodeMaterial(),film?6200:2800)
  const m=new T.Matrix4(),q=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3()
  const euler=new T.Euler()
  for(let i=0;i<pebbles.count;i++){
    const r=.008+rand()**6*.069
    scale.set(r,.45*r,.67*r)
    pos.set(rand()*2.6-1.3,-.36+.5*r,rand()*2.2-.5)
    q.setFromEuler(euler.set(.6*rand(),rand()*6,.47*rand()))
    pebbles.setMatrixAt(i,m.compose(pos,q,scale))
  }
  const causticUV=p.xz.mul(vec2(31,43)).add(clock.mul(vec2(1.7,-2.4)))
  const lens=sin(causticUV.x.add(sin(causticUV.y.mul(.71)).mul(1.62)))
    .add(sin(causticUV.y.add(sin(causticUV.x.mul(.62)).mul(1.7))))
  const caustic=exp(abs(lens).mul(-8))
  const pool=texture(noise,p.xz.mul(.009)).r.mul(.7).add(.36)
    .mul(float(1).sub(smoothstep(-.26,.45,p.x)))
  const lit=max(0,dot(normalWorld,sun)).mul(caustic.mul(.87).add(.67)).mul(pool)
    .mul(float(1).sub(shade.mul(.91)))
  pebbles.material.colorNode=vec3(.001,.014,.017).add(vec3(.021,.34,.23).mul(lit))
  bed.add(pebbles)
  const kelp=[]
  for(let i=0;i<105;i++){
    const x=rand()*2-1,z=rand()*1.5-.15
    for(let j=0;j<11;j++){
      const length=.05+rand()*.16,t=rand()*6.28
      for(let k=0;k<4;k++){
        const a=k/4,b=a+.25
        const point=(s,side)=>[x+Math.cos(t)*s*length*.4-.04*s*s+side*.008*(1-s),
          -.33+length*s,z+Math.sin(t)*s*length*.5]
        kelp.push(...point(a,-1),...point(a,1),...point(b,1),...point(b,1),...point(b,-1),...point(a,-1))
      }
    }
  }
  const blades=new T.BufferGeometry()
  blades.setAttribute('position',new T.Float32BufferAttribute(kelp,3))
  const weed=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  weed.colorNode=vec3(.003,.035,.026).mul(float(1).sub(shade.mul(.7)))
  bed.add(new T.Mesh(blades,weed))

  // Three world-space projections keep the grain scale on sloping faces.
  const g=cliff.geometry,rp=g.attributes.position
  const fallback=rockFilm(),wetMap=new T.DataTexture(new Uint8Array(256*80),256,80,T.RedFormat)
  wetMap.magFilter=wetMap.minFilter=T.LinearFilter
  const exposure=new T.BufferAttribute(new Float32Array(rp.count),1)

  g.setAttribute('exposure',exposure)
  for(let i=0;i<rp.count;i++){
    let light=1
    for(let d=.012;d<1;d*=1.33){
      const cover=face(rp.getX(i)-.84*d,rp.getY(i)+.49*d)-rp.getZ(i)-.21*d
      light=Math.min(light,Math.max(0,.96-5*cover/d))
    }
    exposure.array[i]=light
  }
  const axis=normalWorld.mul(normalWorld)
  function granite(scale){
    const q=p.mul(scale)
    return texture(noise,q.xy).xyz.mul(axis.z).add(texture(noise,q.yz).xyz.mul(axis.x))
      .add(texture(noise,q.zx).xyz.mul(axis.y)).sub(.5)
  }
  const grit=granite(1.38).add(granite(.42).mul(.64)).add(granite(.088).mul(.52))
  const coord=vec2(p.x.mul(.5).add(.5),float(1).sub(p.y.div(.6)))
  const depth=texture(wetMap,coord).r
  const wet=smoothstep(.003,.14,depth).mul(float(1).sub(smoothstep(.57,.61,p.y)))
  const rockNormal=normalize(normalWorld.add(grit.mul(mix(.93,.38,wet))))
  const facet=max(0,dot(rockNormal,normalize(eye.add(sun))))
  const glint=pow(facet,110).mul(wet).mul(1.65)
  const light=attribute('exposure','float').mul(.82).add(.18)
  const stone=vec3(.56,.47,.39).mul(max(0,dot(rockNormal,sun)).add(.08))
    .mul(float(1).sub(wet.mul(.88))).add(glint).mul(light)
  cliff.material=new T.MeshBasicNodeMaterial()
  cliff.material.colorNode=stone.add(vec3(.004,.008,.012))

  const water=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const speed=texture(flow.map,p.xz.add(vec2(1,.5)).mul(.5)).rg.mul(255).sub(128).div(32)
  function waves(q){
    const long=texture(noise,q.mul(vec2(.037,.129)).add(vec2(.003,.051).mul(clock))).xyz.sub(.5)
    const short=texture(noise,q.mul(vec2(.19,.292)).add(vec2(.018,-.042).mul(clock))).xyz.sub(.5)
    const fine=texture(noise,q.mul(vec2(.58,.93)).sub(vec2(.045,.013).mul(clock))).xyz.sub(.5)
    return long.mul(.32).add(short.mul(.19)).add(fine.mul(.058))
  }
  const phase=fract(clock.mul(3)),other=fract(phase.add(.5))
  const coordWave=p.xz.add(p.y.mul(vec2(.32,.68)))
  const slope=mix(waves(coordWave.sub(speed.mul(phase.sub(.5).div(3)))),
    waves(coordWave.sub(speed.mul(other.sub(.5).div(3)))),abs(phase.mul(2).sub(1)))
  const n=normalize(normalWorld.add(slope))
  const ray=reflect(eye.negate(),n)
  const sky=smoothstep(.048,.23,ray.y.sub(ray.x.mul(.35)))
  // Trace short reflected rays against a depth atlas of the chipped face.
  const profile=new T.DataTexture(new Uint8Array(421*241*4),421,241)
  for(let i=0;i<rp.count;i++){
    const data=profile.image.data,n=g.attributes.normal
    data[4*i]=Math.max(0,Math.min(255,(rp.getZ(i)+1)*127.5))
    data[4*i+1]=Math.min(255,255*exposure.array[i]*Math.max(0,-.84*n.getX(i)+.49*n.getY(i)+.21*n.getZ(i)))
  }
  profile.magFilter=profile.minFilter=T.LinearFilter
  profile.needsUpdate=true
  const forward=max(.15,ray.z.negate())
  let t=max(0,p.z).div(forward)
  for(let j=0;j<3;j++){
    const hit=p.add(ray.mul(t))
    const depth=texture(profile,hit.xy.mul(vec2(1/3,-.5)).add(.5)).r.mul(2).sub(1)
    t=mix(t,max(0,p.z.sub(depth)).div(forward),.68)
  }
  const hit=p.add(ray.mul(t))
  const reflected=texture(profile,hit.xy.mul(vec2(1/3,-.5)).add(.5)).g
  const mirror=mix(vec3(.006,.013,.017).add(vec3(.71,.61,.53).mul(reflected)
    .mul(smoothstep(.02,.24,hit.y))),vec3(.45,.63,.77),sky.mul(smoothstep(.085,.35,hit.y)))
  const bent=refract(eye.negate(),n,1/1.333)
  const path=p.y.add(.345).max(.01).div(bent.y.negate().max(.18))
  const bottom=texture(target.texture,screenUV.add(bent.xz.add(eye.xz).mul(vec2(.104,.168)))).rgb
  const transmission=mix(vec3(.001,.021,.022),bottom,exp(vec3(-4.3,-1.47,-1.26).mul(path)))
  const fresnel=pow(float(1).sub(max(0,dot(n,eye))),5).mul(.88).add(.024)
  const spec=pow(max(0,dot(ray,sun)),225).mul(.81)
  const skyLight=pow(max(0,dot(ray,normalize(vec3(-.4,.74,-.45)))),12)
  const sheet=mix(transmission,mirror,fresnel).add(spec)
    .add(vec3(.033,.14,.16).mul(skyLight).mul(float(1).sub(n.y.mul(.68))))
  const cells=cellFilm(film?1536:768)
  const raft=texture(cells.map,screenUV)
  const gap=abs(positionView.z.add(raft.a.mul(255/32).div(max(.02,raft.r))))
  const coverage=raft.r.mul(float(1).sub(smoothstep(.026,.068,gap)))
  const scatter=raft.b.mul(.87).add(raft.g.mul(.55)).min(1)
  const white=mix(vec3(.065,.17,.19),vec3(.72,.88,.92),scatter)
  water.colorNode=mask?vec3(coverage.mul(scatter)):mix(sheet,white,coverage.mul(scatter.mul(.75).add(.21)))
  if(mask)cliff.material=new T.MeshBasicMaterial({color:0})
  ocean.material=water
  function render(frame,renderer,camera){
    clock.value=frame.frame/24
    flow.write(frame.markers)
    const buf=shadow.image.data
    buf.fill(0)
    cells.write(frame,camera,net,mask?null:buf)
    if(mask)return
    shadow.needsUpdate=true
    if(frame.film)wetMap.image.data.set(frame.film)
    else{
      fallback.height.fill(0)
      fallback.step(frame.density,meta.res,frame.high)
      fallback.write(wetMap.image.data)
    }
    wetMap.needsUpdate=true
    target.setSize(renderer.domElement.width,renderer.domElement.height)
    renderer.setRenderTarget(target)
    renderer.render(bed,camera)
    renderer.setRenderTarget(null)
  }
  return render
}
