import {DataTexture,RGFormat,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import {createWaterGrain} from '../microstructure.js'
import {iceSubstrate} from './substrate.js'
import {gasLayers} from './freeze.js'
import {edgeResponse,ramp} from './fracture.js'

export async function createSeasonalIce({kind='lake',seed=6138,quality='high',brash=false,bed,cover}={}){
  const size={lake:2.4,vessel:.26,puddle:1.6,aerial:3000}[kind]
  if(!Number.isFinite(size)||!Number.isFinite(seed)||!['high','light'].includes(quality))throw RangeError('Invalid ice field')
  if(!!bed!==!!cover||bed&&!(bed.isTexture&&cover.isTexture))throw TypeError('Expected bed and cover textures together')
  const T=await import('three/webgpu')
  const {vec2,vec3,uniform,texture,positionWorld,positionLocal,cameraPosition,mix}=await import('three/tsl')
  const material=new T.MeshBasicNodeMaterial(),grain=createWaterGrain(seed),owned=[grain]
  const light=quality==='light',count=light?3:5,n=light?1024:2048
  const lake=kind==='lake',vessel=kind==='vessel',puddle=kind==='puddle'
  const relief=!lake&&!vessel&&!bed
  if(!lake&&!bed){
    const generated=iceSubstrate(kind,brash,quality,seed)
    bed=generated.bed
    cover=generated.cover
    owned.push(bed,cover)
  }
  // Local XY plane rotated onto XZ by the host. Sample a fixed mip
  // level in the vertex stage to avoid screen-dependent terrain heights.
  if(relief){
    const uv=vec2(positionLocal.x,positionLocal.y.negate()).div(size).add(.5)
    const height=texture(cover,uv).level(0).a.sub(64/255).mul(size*(puddle?.042:.059))
    material.positionNode=vec3(positionLocal.xy,height)
  }
  const controls={thickness:uniform(lake?.18:vessel?.005:puddle?.014:.43),age:uniform(.65),
    bubbles:uniform(1),cracks:uniform(1),snow:uniform(.35)}
  const {thickness,age,bubbles,cracks,snow}=controls
  const p=positionWorld.xz.div(size).add(.5),v=cameraPosition.sub(positionWorld).normalize()
  const noise=q=>texture(grain,q).b.sub(.5)
  const micro=texture(grain,p.mul(7)),wind=noise(p.mul(vec2(.6,4)))
  const slope=micro.rg.sub(.5).mul(.061).add(wind.mul(.026))
  const normal=vec3(slope.x,1,slope.y).normalize()
  const ray=v.negate().refract(normal,1/1.31)
  const path=thickness.div(ray.y.negate().max(.5)),shift=ray.xz.mul(path.div(size))
  const trans=vec3(.86,.29,.21).mul(path.negate()).exp()
  const frost=vec3(.79,.93,.97)
  const mask=cover?texture(cover,p):vec3(1,0,0)
  const ground=bed?texture(bed,p).rgb:vec3(.0003,.006,.005)
  const base=bed?texture(bed,p.add(shift)).rgb:ground
  let col=base.mul(trans).add(vec3(.002,.038,.045).mul(trans.oneMinus())).toVar()
  if(lake||vessel){
    const layers=gasLayers(seed,n,count,vessel)
    for(let i=count-1;i>=0;i--){
      const t=new DataTexture(new Uint8Array(layers[i].buffer),n,n,RGFormat)
      t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter
      t.wrapS=t.wrapT=RepeatWrapping;t.generateMipmaps=true;t.needsUpdate=true
      owned.push(t)
      const depth=(i+.5)/count,q=p.add(shift.mul(depth))
      if(lake){
        const w=q.add(vec2(i*.47,i*.137))
        const sheet=noise(q.mul(vec2(.115,.065)).add(vec2(.12,.22)))
        const warp=texture(grain,w.mul(.83)).rg.sub(.5)
        const cloud=noise(w.mul(vec2(.24,.105)).add(warp.mul(.018))).add(noise(w.mul(4)).mul(.22))
          .add(noise(w.mul(19)).mul(.23)).add(sheet.mul(.53)).smoothstep(.206,.52)
        col=mix(col,frost.mul(trans.pow(depth)),cloud.mul(age).mul(light?.76:.61)).toVar()
      }
      const lens=texture(t,q).rg.mul(bubbles).mul(age.add(.42)).clamp()
      col=col.mul(lens.x.mul(vessel?.4:.97).oneMinus()).toVar()
      col=col.add(frost.mul(lens.y).mul(vessel?1.08:.49)).toVar()
    }
  }
  if(puddle){
    // Air trapped below a receding shelf reflects light back through the slab.
    const air=texture(cover,p.add(shift)).b
    col=mix(col.mul(vec3(.39,.34,.28)),col,age.smoothstep(.02,.59))
    const bounce=ray.y.negate().oneMinus().pow(5).mul(.982).add(.018)
    col=mix(col,vec3(.85,.89,.92),air.mul(bounce.mul(3).add(micro.b.mul(.18))).mul(age))
  }
  const drift=noise(p.mul(vec2(.56,1.3))).add(wind.mul(.32)).add(micro.b.sub(.5).mul(.3))
  const hoar=micro.a.oneMinus().mul(micro.b).mul(.17)
  const white=drift.add(snow.mul(.81)).add(hoar).smoothstep(.54,.86).mul(age).mul(snow.mul(4).clamp())
  // Intersect the refracted segment with upright healed planes.
  if(lake){
    for(const [x,y,d] of [[.62,1,.77],[-.44,1,.39],[1,.12,.43]]){
      const axis=vec2(x,y)
      const side=p.dot(axis).sub(d).add(wind.mul(.003)).add(noise(p.mul(.49)).mul(.009))
      const span=shift.dot(axis).add(.004)
      const z=side.negate().mul(span).div(span.mul(span).add(.0000001)).clamp()
      const distance=side.add(span.mul(z)).abs()
      const striae=noise(vec2(p.x.add(p.y).mul(3),z.mul(.15)))
      const veil=distance.smoothstep(.0001,.001).oneMinus().mul(striae.add(.22).max(0)).mul(.27).mul(noise(p.mul(1.7)).add(.43))
      col=col.add(frost.mul(veil).mul(cracks)).toVar()
    }
    for(const [x,y,r] of [[-.73,1.82,1.84],[-.73,1.82,1.846],[-.71,1.82,1.886],[1.84,2,2.01]]){
      const dist=p.sub(vec2(x,y)).length().sub(r).abs()
      const width=dist.fwidth().max(.00038)
      const line=dist.div(width).smoothstep(0,1).oneMinus().mul(.00021).div(width)
      col=col.add(line.mul(micro.b).mul(cracks)).toVar()
    }
  }
  const reflected=v.negate().reflect(normal)
  const glint=reflected.dot(vec3(-.25,.153,-.956).normalize()).clamp()
  const sky=mix(vec3(.075,.111,.13),vec3(.14,.235,.29),reflected.y.smoothstep(.021,.055))
    .add(vec3(1,.74,.46).mul(glint.pow(95).mul(.7).add(glint.pow(1800).mul(3))))
  const fresnel=normal.dot(v).clamp().oneMinus().pow(5).mul(.982).add(.018)
  col=mix(col,sky,fresnel).toVar()
  if(cover)col=col.add(mask.g.mul(cracks).mul(.35)).toVar()
  if(!vessel)col=mix(col,frost.mul(micro.b.mul(.32).add(.74)),white).toVar()
  const damage=uniform(0),hit=uniform(new T.Vector2())
  if(puddle){
    const delta=positionWorld.xz.sub(hit)
    const radius=delta.length().add(micro.b.mul(.009))
    const angle=delta.y.atan(delta.x)
    const theta=angle.add(angle.mul(4).sin().mul(.115)).add(angle.mul(2).cos().mul(.23))
      .add(noise(delta.mul(1.7)).mul(.047))
    const spoke=theta.mul(5).add(radius.mul(2)).add(wind.mul(.22)).sin().abs()
    const cut=spoke.smoothstep(.01,.06).oneMinus()
    // Two adjoining plates fail under the heel. Take the intersection
    // of each plate's half spaces before combining the openings.
    const plane=(x,z,d)=>delta.dot(vec2(x,z)).sub(d)
    const heel=plane(.84,.51,.077).max(plane(-.7,.74,.069))
      .max(plane(.3,-.93,.073)).max(plane(-.86,-.4,.046))
    const toe=plane(.58,.8,.034).max(plane(-.96,.28,.116))
      .max(plane(-.18,-.97,.052)).max(plane(1,-.28,-.058))
    const edge=heel.min(toe).add(wind.mul(.011)).add(micro.b.mul(.007))
      .add(damage.oneMinus().mul(.047))
      .max(plane(-.53,.81,.083)).max(plane(.87,-.52,.092))
    const raft=plane(.68,.75,.016).max(plane(-.92,.17,.057))
      .max(plane(.3,-.88,-.012)).max(plane(.92,-.42,-.038))
    const hole=edge.max(raft.negate()).smoothstep(-.002,.001).oneMinus()
    const splinter=edge.sub(.003).abs().smoothstep(.001,.009).oneMinus()
    col=col.add(frost.mul(splinter).mul(damage).mul(micro.b)).toVar()
    col=col.add(cut.mul(radius.smoothstep(.09,.34).oneMinus()).mul(damage)).toVar()
    const water=vec3(.008,.015,.017).add(micro.b.mul(.012))
    col=mix(col,water,hole.mul(damage)).toVar()
    // A tilted fragment keeps its own displaced bed reflection.
    const tip=delta.x.add(.06).mul(12).clamp()
    const chip=texture(bed,p.add(vec2(.012,-.007).mul(damage))).rgb
      .mul(tip.add(.53)).add(frost.mul(.1))
    const intact=raft.smoothstep(-.003,0).oneMinus().mul(edge.smoothstep(0,.01).oneMinus())
    col=mix(col,chip,intact.mul(damage)).toVar()
  }
  const result=mix(ground,col,mask.r)
  material.colorNode=kind==='aerial'?mix(result,vec3(.002,.021,.014),mask.b.mul(age.smoothstep(.03,.72).oneMinus())):result
  let release=Infinity
  function reset(){damage.value=0;release=Infinity}
  function step(x,z){
    if(!Number.isFinite(x)||!Number.isFinite(z))throw RangeError('Invalid load position')
    hit.value.set(x,z)
    damage.value=0
    release=edgeResponse(0,{thickness:thickness.value,heel:0,toe:.28,detach:Infinity}).release
    return release
  }
  function update(seconds){
    damage.value=ramp(0,.29,seconds-release)
    return damage.value
  }
  return {material,size,segments:relief?(light?192:448):1,controls,step,update,reset,dispose(){material.dispose();for(const t of owned)t.dispose()}}
}
