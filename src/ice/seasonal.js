import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import {createWaterGrain} from '../microstructure.js'
import {gasLayers} from './freeze.js'
import {edgeResponse} from './fracture.js'

export async function createSeasonalIce({kind='lake',seed=6138,quality='high',bed,cover}={}){
  const size={lake:2.4,vessel:.26,puddle:1.6,aerial:3000}[kind]
  if(!Number.isFinite(size)||!Number.isFinite(seed)||!['high','light'].includes(quality))throw RangeError('Invalid ice field')
  const T=await import('three/webgpu')
  const {vec2,vec3,uniform,texture,positionWorld,cameraPosition,mix,float}=await import('three/tsl')
  const material=new T.MeshBasicNodeMaterial(),grain=createWaterGrain(seed),owned=[grain]
  const light=quality==='light',count=light?3:5,n=light?1024:2048
  const lake=kind==='lake',vessel=kind==='vessel',puddle=kind==='puddle'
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
      const t=new DataTexture(new Uint8Array(layers[i].buffer),n,n)
      t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter
      t.wrapS=t.wrapT=RepeatWrapping;t.generateMipmaps=true;t.needsUpdate=true
      owned.push(t)
      const depth=(i+.5)/count,q=p.add(shift.mul(depth))
      if(lake){
        const w=q.add(vec2(i*.47,i*.137))
        const warp=texture(grain,w.mul(.83)).rg.sub(.5)
        const cloud=noise(w.mul(.189).add(warp.mul(.026))).add(noise(w.mul(4)).mul(.36))
          .add(noise(w.mul(19)).mul(.23)).smoothstep(.18,.51)
        col=mix(col,frost.mul(trans.pow(depth)),cloud.mul(age).mul(.65)).toVar()
      }
      const lens=texture(t,q).rg.mul(bubbles).mul(age.add(.42)).clamp()
      col=col.mul(lens.x.mul(vessel?.4:.97).oneMinus()).toVar()
      col=col.add(frost.mul(lens.y).mul(vessel?1.08:.63)).toVar()
    }
  }
  const drift=noise(p.mul(vec2(.56,1.3))).add(wind.mul(.32)).add(micro.b.sub(.5).mul(.3))
  const white=drift.add(snow.mul(.81)).smoothstep(.54,.86).mul(age)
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
  const sky=mix(vec3(.075,.111,.13),vec3(.14,.235,.29),reflected.y.smoothstep(.021,.055)).add(vec3(1,.74,.46).mul(glint.pow(95).mul(.7).add(glint.pow(1800).mul(3))))
  const fresnel=normal.dot(v).clamp().oneMinus().pow(5).mul(.982).add(.018)
  col=mix(col,sky,fresnel).toVar()
  if(cover)col=col.add(mask.g.mul(cracks).mul(.35)).toVar()
  if(!vessel)col=mix(col,frost.mul(micro.b.mul(.32).add(.74)),white).toVar()
  const damage=uniform(0),hit=uniform(new T.Vector2())
  if(puddle){
    const delta=positionWorld.xz.sub(hit)
    const radius=delta.length().add(micro.b.mul(.009))
    const angle=delta.y.atan(delta.x)
    const spoke=angle.mul(5).add(angle.mul(4).sin().mul(.71)).add(radius.mul(2)).add(wind.mul(.36)).sin().abs()
    const cut=spoke.smoothstep(.01,.06).oneMinus()
    const hole=radius.add(angle.mul(5).sin().mul(.012)).add(angle.mul(9).cos().mul(.007)).smoothstep(.078,.084).oneMinus()
    col=col.add(cut.mul(radius.smoothstep(.09,.34).oneMinus()).mul(damage)).toVar()
    col=col.mul(hole.mul(damage).mul(.96).oneMinus()).toVar()
  }
  const result=mix(ground,col,mask.r)
  material.colorNode=kind==='aerial'?mix(result,vec3(.002,.021,.014),mask.b.mul(age.smoothstep(.03,.72).oneMinus())):result
  function step(x,z,seconds){
    hit.value.set(x,z)
    damage.value=edgeResponse(seconds,{thickness:thickness.value,heel:0,toe:.28,detach:Infinity}).opened
  }
  return {material,size,controls,step,dispose(){material.dispose();for(const t of owned)t.dispose()}}
}
