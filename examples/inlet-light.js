import {surfaceFlow} from './surface-flow.js'
import {rockFilm} from './rock-film.js'
import {cellFilm} from './cell-film.js'
import * as T from 'three/webgpu'
import {positionWorld,positionView,normalWorld,cameraPosition,vec2,vec3,texture,screenUV,float,
  dot,normalize,reflect,refract,exp,fract,smoothstep,pow,max,mix,sin,uniform,abs,attribute,uv} from 'three/tsl'
import {random} from '../src/swash/beach.js'
import {face} from './inlet.js'
import {measureColumns} from './foam-column.js'

export function inletLight({cliff,ocean,meta,film,mask,net,lite}){
  const rand=random(meta.seed),clock=uniform(0)
  const flow=surfaceFlow(meta.res)
  const bed=new T.Scene(),target=new T.RenderTarget(lite?448:film?1536:768,lite?448:film?1536:768)
  const survey=new T.OrthographicCamera(-1.3,1.3,1.3,-1.3,.01,3)
  survey.position.set(0,1,.4)
  survey.up.set(0,0,-1)
  survey.lookAt(0,0,.4)
  const sand=new T.Mesh(new T.PlaneGeometry(3,3),new T.MeshBasicMaterial({color:0x07282a,
    transparent:true,blending:T.NoBlending,opacity:.14}))
  sand.rotation.x=-Math.PI/2
  sand.position.set(0,-.38,.4)
  const {floor,bedHeight}=cliff.geometry.userData
  if(floor){
    const material=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,blending:T.NoBlending})
    material.colorNode=vec3(.013,.029,.031)
    material.opacityNode=positionWorld.y.add(.45).mul(2)
    bed.add(new T.Mesh(floor,material))
  }else bed.add(sand)
  const p=positionWorld,eye=normalize(cameraPosition.sub(p))
  const sun=normalize(meta.mesh?vec3(-1,.415,-.13):vec3(-.84,.49,.21))
  const pixels=new Uint8Array(256*256*4)
  const noise=new T.DataTexture(pixels,256,256)
  for(let i=0;i<pixels.length;i++)pixels[i]=rand()*255
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.magFilter=noise.minFilter=T.LinearFilter
  noise.needsUpdate=true
  const shadow=new T.DataTexture(new Uint8Array(256*256*4),256,256)
  shadow.magFilter=shadow.minFilter=T.LinearFilter
  const shade=texture(shadow,p.xz.add(vec2(.73,.55)).mul(.5)).r
  const pebbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,lite?0:1),
    new T.MeshBasicNodeMaterial(),lite?1200:film?6200:2100)
  const m=new T.Matrix4(),q=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3()
  const euler=new T.Euler()
  for(let i=0;i<pebbles.count;i++){
    const r=.008+rand()**5*.091
    scale.set(r,.45*r,.67*r)
    if(bedHeight){
      const x=rand()*2-1,z=rand()*2-.5
      pos.set(x,bedHeight(x,z)+.2*r,z)
    }else pos.set(rand()*2.6-1.3,-.36+.5*r,rand()*2.2-.5)
    q.setFromEuler(euler.set(.6*rand(),rand()*6,.47*rand()))
    pebbles.setMatrixAt(i,m.compose(pos,q,scale))
  }
  const warp=texture(noise,p.xz.mul(.014)).rg.sub(.5)
  const causticUV=p.xz.mul(vec2(31,43)).add(warp.mul(3.2)).add(clock.mul(vec2(1.7,-2.4)))
  const lens=sin(causticUV.x.add(sin(causticUV.y.mul(.71)).mul(1.62)))
    .add(sin(causticUV.y.add(sin(causticUV.x.mul(.62)).mul(1.7))))
  const caustic=exp(abs(lens).mul(-8))
  const pool=texture(noise,p.xz.mul(.009)).r.mul(.7).add(.36)
    .mul(mix(1,.17,smoothstep(-.26,.45,p.x)))
  const lit=max(0,dot(normalWorld,sun)).mul(caustic.mul(.87).add(.67)).mul(pool)
    .mul(float(1).sub(shade.mul(.91)))
  pebbles.material.colorNode=vec3(.001,.014,.017).add(vec3(.061,.55,.42).mul(lit))
  bed.add(pebbles)
  const kelp=[]
  for(let i=0;i<(lite?40:105);i++){
    const x=rand()*2-1,z=rand()*1.5-.15
    for(let j=0;j<11;j++){
      const length=.05+rand()*.16,t=rand()*6.28
      for(let k=0;k<4;k++){
        const a=k/4,b=a+.25
        const point=(s,side)=>[x+Math.cos(t)*s*length*.4-.04*s*s+side*.008*(1-s),
          (bedHeight?bedHeight(x,z):-.33)+length*s,z+Math.sin(t)*s*length*.5]
        kelp.push(...point(a,-1),...point(a,1),...point(b,1),...point(b,1),...point(b,-1),...point(a,-1))
      }
    }
  }
  const blades=new T.BufferGeometry()
  blades.setAttribute('position',new T.Float32BufferAttribute(kelp,3))
  const weed=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  weed.colorNode=vec3(.003,.035,.026).mul(float(1).sub(shade.mul(.7)))
  bed.add(new T.Mesh(blades,weed))
  for(const material of [weed,pebbles.material]){
    material.transparent=true
    material.blending=T.NoBlending
    material.opacityNode=p.y.add(.45).mul(2)
  }

  // Three world-space projections keep the grain scale on sloping faces.
  const g=cliff.geometry,rp=g.attributes.position
  const fallback=rockFilm(),wetMap=new T.DataTexture(new Uint8Array(256*80),256,80,T.RedFormat)
  wetMap.magFilter=wetMap.minFilter=T.LinearFilter
  const exposure=new T.BufferAttribute(new Float32Array(rp.count),1)

  g.setAttribute('exposure',exposure)
  for(let i=0;i<rp.count;i++){
    let light=1
    for(let d=.012;!meta.mesh&&d<1;d*=1.33){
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
  const grain=granite(.026)
  const grit=granite(1.38).mul(.54).add(granite(.42).mul(.61)).add(granite(.088).mul(.52)).add(grain.mul(.45))
  const coord=vec2(p.x.mul(.5).add(.5),float(1).sub(p.y.div(.6))).add(grit.xy.mul(.024))
  const depth=meta.mesh?attribute('moisture','float').mul(.14):texture(wetMap,coord).r
  const wet=smoothstep(.003,.14,depth).mul(float(1).sub(smoothstep(.57,.61,p.y)))
  const rockNormal=normalize(normalWorld.add(grit.mul(mix(.64,.24,wet))))
  const facet=max(0,dot(rockNormal,normalize(eye.add(sun))))
  const glint=pow(facet,175).mul(wet).mul(.56)
  const fill=normalWorld.y.mul(.09).add(.17).add(grit.x.mul(.064))
  const light=attribute('exposure','float').mul(.82).add(.18)
  const vein=granite(.016).x.add(p.y.mul(2)).add(p.x.mul(.62))
  const fracture=smoothstep(.008,.045,abs(vein.sub(.39)))
  const stone=(meta.mesh?mix(vec3(.101,.122,.147),vec3(.38,.343,.285),smoothstep(-.2,.29,p.x)):vec3(.41,.37,.31))
    .mul(grain.z.mul(.68).add(.77).add(fracture.mul(.23))).mul(max(0,dot(rockNormal,sun)).add(fill))
    .mul(float(1).sub(wet.mul(.78))).add(glint).mul(light)
  cliff.material=new T.MeshBasicNodeMaterial()
  cliff.material.colorNode=stone.add(vec3(.004,.008,.012))

  const column=new T.BufferAttribute(new Float32Array(net.position.length/3),1)
  ocean.geometry.setAttribute('column',column)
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
  const wavelet=sin(p.z.mul(182).add(p.x.mul(41)).add(clock.mul(29)).add(slope.x.mul(6)))
    .mul(sin(p.x.mul(21).sub(clock.mul(4))).mul(.047))
  const n=normalize(normalWorld.add(slope).add(vec3(wavelet.mul(.36),0,wavelet)))
  const ray=reflect(eye.negate(),n)
  const sky=smoothstep(-.19,.67,ray.y.add(ray.x.mul(.13)))
  // Trace short reflected rays against a depth atlas of the chipped face.
  const width=lite&&!meta.mesh?211:421,height=lite&&!meta.mesh?121:241
  const profile=new T.DataTexture(new Uint8Array(width*height*4),width,height)
  for(let i=0;i<rp.count;i++){
    const data=profile.image.data,n=g.attributes.normal
    const j=meta.mesh?Math.round((rp.getX(i)+1.5)*140)+421*Math.round((1-rp.getY(i))*120):i
    const z=Math.max(0,Math.min(255,(rp.getZ(i)+1)*127.5))
    if(meta.mesh&&data[4*j]>z)continue
    data[4*j]=z
    data[4*j+1]=Math.min(255,255*exposure.array[i]*Math.max(0,-.84*n.getX(i)+.49*n.getY(i)+.21*n.getZ(i)))
  }
  // The mesh has irregular vertex spacing. Close single-texel gaps
  // before filtering the profile so they cannot reflect the sky.
  if(meta.mesh){
    const data=profile.image.data,source=data.slice()
    for(let i=width+1;i<width*(height-1)-1;i++){
      if(source[4*i])continue
      let nearest=i
      for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
        const j=i+y*width+x
        if(source[4*j]>source[4*nearest])nearest=j
      }
      data[4*i]=source[4*nearest]
      data[4*i+1]=source[4*nearest+1]
    }
  }
  profile.magFilter=profile.minFilter=T.LinearFilter
  profile.needsUpdate=true
  const forward=max(.15,ray.z.negate())
  let t=max(0,p.z).div(forward)
  for(let j=0;j<(lite?1:3);j++){
    const hit=p.add(ray.mul(t))
    const depth=texture(profile,hit.xy.mul(vec2(1/3,-.5)).add(.5)).r.mul(2).sub(1)
    t=mix(t,max(0,p.z.sub(depth)).div(forward),.68)
  }
  const hit=p.add(ray.mul(t))
  const reflected=texture(profile,hit.xy.mul(vec2(1/3,-.5)).add(.5)).g
  const visible=smoothstep(.12,.62,ray.z.negate()).mul(float(1).sub(smoothstep(.55,1.08,hit.y)))
    .mul(float(1).sub(smoothstep(1,1.46,abs(hit.x))))
  const horizon=mix(vec3(.054,.103,.119),vec3(.49,.67,.78),sky)
  const mirror=mix(horizon,vec3(.01,.024,.027).add(vec3(.73,.65,.56).mul(reflected)
    .mul(smoothstep(.04,.31,hit.y))),visible)
  const bent=refract(eye.negate(),normalize(mix(normalWorld,n,.75)),1/1.333)
  // The orthographic bed pass stores metric relief in alpha. Refine
  // the refracted hit against the pebbles and blades instead of reading
  // a displaced image in camera space.
  const down=bent.y.negate().max(.36)
  let path=p.y.add(.36).max(.01).div(down)
  const bedUV=t=>p.xz.add(bent.xz.mul(t)).add(vec2(1.3,.9)).div(2.6)
  for(let i=0;i<(film?4:1);i++){
    const elevation=texture(target.texture,bedUV(path)).a.min(.72)
    const ground=elevation.mul(.5).sub(.45)
    path=mix(path,p.y.sub(ground).max(.01).div(down),.61)
  }
  const bottom=texture(target.texture,bedUV(path)).rgb
  const thickness=attribute('column','float').div(down).min(path)
  const travel=thickness.mul(meta.metresPerUnit||1)
  const through=exp(vec3(-3.6,-1.13,-1.02).mul(travel))
  const transmission=mix(vec3(.001,.022,.031),bottom,through)
    .add(vec3(.009,.075,.069).mul(exp(travel.mul(-6))))
  const fresnel=pow(float(1).sub(dot(n,eye).clamp(0,1)),5).mul(.98).add(.02)
  const spec=pow(max(0,dot(ray,sun)),225).mul(.81)
  const skyLight=pow(max(0,dot(ray,normalize(vec3(-.4,.74,-.45)))),12)
  const streak=pow(max(0,dot(ray,normalize(vec3(-.72,.46,-.54)))),43)
  const skyPatch=vec3(.27,.39,.45).mul(streak).add(vec3(.08,.14,.17).mul(skyLight))
  const sheet=mix(transmission,mirror.add(skyPatch),fresnel).add(spec)
  const cells=cellFilm(lite?448:film?1536:768)
  const raft=texture(cells.map,screenUV)
  const gap=abs(positionView.z.add(raft.a.mul(255/32).div(max(.02,raft.r))))
  const coverage=raft.r.mul(float(1).sub(smoothstep(.026,.068,gap)))
  const scatter=raft.b.mul(.71).add(raft.g.mul(.48)).add(.19).min(1)
  const foamLight=normalWorld.y.max(0).mul(.28).add(.64).add(dot(n,sun).mul(.15))
  const white=mix(vec3(.065,.17,.19),vec3(.64,.77,.8),scatter).mul(foamLight)
  water.colorNode=mask?vec3(coverage.mul(scatter)):mix(sheet,white,coverage.mul(scatter.mul(.75).add(.21)))
  if(mask)cliff.material=new T.MeshBasicMaterial({color:0})
  ocean.material=water
  function render(frame,renderer,camera){
    clock.value=frame.frame/24
    measureColumns(net,column.array)
    column.needsUpdate=true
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
    renderer.setRenderTarget(target)
    renderer.render(bed,survey)
    renderer.setRenderTarget(null)
  }
  return render
}
