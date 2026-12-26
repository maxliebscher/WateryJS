import {cellFilm} from './cell-film.js'
import * as T from 'three/webgpu'
import {positionWorld,positionView,normalWorld,cameraPosition,vec2,vec3,texture,screenUV,float,
  dot,normalize,reflect,smoothstep,pow,max,mix,sin,uniform,abs,attribute,uv} from 'three/tsl'
import {random} from '../src/swash/beach.js'
import {face} from './inlet.js'

export function inletLight({cliff,ocean,meta,film,mask,net}){
  const rand=random(meta.seed),clock=uniform(0)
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
    new T.MeshBasicNodeMaterial(),film?3700:1600)
  const m=new T.Matrix4(),q=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3()
  const euler=new T.Euler()
  for(let i=0;i<pebbles.count;i++){
    const r=.011+rand()**5*.071
    scale.set(r,.45*r,.67*r)
    pos.set(rand()*2.6-1.3,-.36+.5*r,rand()*2.2-.5)
    q.setFromEuler(euler.set(.6*rand(),rand()*6,.47*rand()))
    pebbles.setMatrixAt(i,m.compose(pos,q,scale))
  }
  const caustic=pow(abs(sin(p.x.mul(41).add(p.z.mul(25)).add(clock.mul(2))
    .add(texture(noise,p.xz.mul(.051)).r.mul(4)))),16)
  const lit=max(0,dot(normalWorld,sun)).mul(caustic.mul(.53).add(.49))
    .mul(float(1).sub(smoothstep(-.28,.45,p.x))).mul(float(1).sub(shade.mul(.91)))
  pebbles.material.colorNode=vec3(.001,.021,.024).add(vec3(.009,.26,.17).mul(lit))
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
  const stain=new T.BufferAttribute(new Float32Array(rp.count),1)
  const exposure=new T.BufferAttribute(new Float32Array(rp.count),1)
  g.setAttribute('wet',stain)
  g.setAttribute('exposure',exposure)
  for(let i=0;i<rp.count;i++){
    let light=1
    for(let d=.012;d<1;d*=1.33){
      const cover=face(rp.getX(i)-.84*d,rp.getY(i)+.49*d)-rp.getZ(i)-.21*d
      light=Math.min(light,Math.max(0,.96-5*cover/d))
    }
    exposure.array[i]=light
  }
  const grit=texture(noise,p.xy.mul(1.34)).xyz.add(texture(noise,p.yz.mul(.78)).xyz)
    .add(texture(noise,p.zx.mul(.39)).xyz).sub(1.5)
  const run=texture(noise,vec2(p.x.mul(.36),p.y.mul(.032).add(clock.mul(.006)))).r
  const wet=smoothstep(-.09,.06,attribute('wet','float').sub(p.y).add(run.mul(run).mul(.073)))
  const rockNormal=normalize(normalWorld.add(grit.mul(.49)))
  const glint=pow(max(0,dot(rockNormal,normalize(eye.add(sun)))),74).mul(wet).mul(.43)
  const light=attribute('exposure','float').mul(.82).add(.18)
  const stone=vec3(.53,.48,.42).mul(max(0,dot(rockNormal,sun)).add(.08))
    .mul(float(1).sub(wet.mul(.93))).add(glint).mul(light)
  cliff.material=new T.MeshBasicNodeMaterial()
  cliff.material.colorNode=stone.add(vec3(.004,.008,.012))

  const water=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const ripple=texture(noise,p.xz.mul(vec2(.063,.19)).add(vec2(.004,.038).mul(clock))).xyz.sub(.5)
  const capillary=texture(noise,p.xz.mul(vec2(.31,.53)).sub(vec2(.037,.013).mul(clock))).xyz.sub(.5)
  const n=normalize(normalWorld.add(ripple.mul(.25)).add(capillary.mul(.091)))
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
    .mul(smoothstep(.02,.24,hit.y))),vec3(.45,.63,.77),sky.mul(smoothstep(.14,.49,hit.y)))
  const bottom=texture(target.texture,screenUV.add(n.xz.mul(vec2(.075,.115)))).rgb
  const transmission=mix(vec3(.002,.026,.031),bottom,float(1).sub(smoothstep(.22,1.31,p.z).mul(.69)))
  const fresnel=pow(float(1).sub(max(0,dot(n,eye))),5).mul(.84).add(.047)
  const spec=pow(max(0,dot(ray,sun)),180).mul(3)
  const cells=cellFilm(film?1536:768)
  const raft=texture(cells.map,screenUV)
  const gap=abs(positionView.z.add(raft.a.mul(255/32).div(max(.02,raft.r))))
  const coverage=raft.r.mul(float(1).sub(smoothstep(.026,.068,gap)))
  const scatter=raft.b.mul(.87).add(raft.g.mul(.55)).min(1)
  const white=mix(vec3(.065,.17,.19),vec3(.72,.88,.92),scatter)
  water.colorNode=mask?vec3(coverage.mul(scatter)):mix(mix(transmission,mirror,fresnel).add(spec),white,coverage.mul(scatter.mul(.75).add(.21)))
  if(mask)cliff.material=new T.MeshBasicMaterial({color:0})
  ocean.material=water
  function render(frame,renderer,camera){
    clock.value=frame.frame/24
    const buf=shadow.image.data
    buf.fill(0)
    cells.write(frame,camera,net,mask?null:buf)
    if(mask)return
    shadow.needsUpdate=true
    for(let i=0;i<rp.count;i++)stain.array[i]=frame.high[Math.round((i%421)*.5)]/400
    stain.needsUpdate=true
    target.setSize(renderer.domElement.width,renderer.domElement.height)
    renderer.setRenderTarget(target)
    renderer.render(bed,camera)
    renderer.setRenderTarget(null)
  }
  return render
}
