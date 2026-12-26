import {DataTexture,RedFormat,DoubleSide,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,MeshBasicNodeMaterial} from 'three/webgpu'
import {attribute,texture,vec2,vec3,mix,positionWorld,cameraPosition} from 'three/tsl'

export function waterMaterial(noise,film){
  const map=new DataTexture(Uint8Array.from(noise.lattice,x=>127.5+127*x),256,256)
  map.format=RedFormat
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter
  map.needsUpdate=true
  const mat=new MeshBasicNodeMaterial({side:DoubleSide})
  mat.userData.grain=map
  const f=attribute('flow','vec4'),p=f.xy
  const n=(x,y)=>texture(map,p.mul(vec2(x,y)).div(256)).r
  const swell=n(1.7,3.8),lines=n(28,1.3),fine=n(72,7)
  const grain=film?fine.add(n(134,11)).mul(.5):fine
  const sea=positionWorld.y.smoothstep(.04,.65).oneMinus()
  const wind=n(4,21).mul(.55).add(n(11,70).mul(.29)).add(n(29,120).mul(.16))
  const transmission=f.z.mul(-.91).exp()
  const view=cameraPosition.sub(positionWorld).normalize()
  const reflection=view.y.abs().mul(-3).exp().mul(wind.sub(.31)).mul(sea)
  const streak=lines.mul(.28).add(grain.mul(.19)).add(swell.mul(.39)).add(n(8,9).mul(.14))
  const lace=n(6,2).add(n(16,3).mul(.31)).sub(.62).abs().smoothstep(.015,.065).oneMinus()
  const foam=streak.add(f.w.mul(.42)).smoothstep(.78,1.1).max(lace.mul(swell.smoothstep(.6,.9)).mul(.19).mul(sea.oneMinus()))
  const old=n(1,8).add(n(3,18).mul(.33)).add(n(12,40).mul(.2)).smoothstep(1.09,1.31).mul(sea)
  const base=mix(vec3(.002,.067,.082),vec3(.008,.20,.25),sea)
  const roof=positionWorld.y.smoothstep(1.7,3.45)
  const light=mix(mix(base,vec3(.25,.68,.69),roof.mul(.72)),vec3(.22,.91,.65),transmission)
  const distance=positionWorld.z.sub(3.5).max(0).div(view.z.abs().max(.1))
  const hitX=positionWorld.x.sub(distance.mul(view.x)).add(wind.sub(.5).mul(6))
  const hitY=distance.mul(view.y.add(wind.sub(.5).mul(.4)))
  const white=hitX.negate().smoothstep(-1,4).mul(hitY.smoothstep(1.4,3.8).oneMinus())
  const flash=wind.smoothstep(.72,.93).mul(sea).mul(.64)
  const color=light.mul(streak.mul(.57).add(.69)).add(reflection.mul(.68)).add(flash).add(sea.mul(white).mul(wind).mul(.49))
  mat.colorNode=mix(color,vec3(.91,.97,1),foam.max(old))
  return mat
}
