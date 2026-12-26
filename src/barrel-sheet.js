import {PlaneGeometry,Mesh,MeshBasicNodeMaterial,DoubleSide} from 'three/webgpu'
import {uv,texture,viewportSharedTexture,viewportUV,vec2,vec3,mix,uniform} from 'three/tsl'

// A fan launched from the landing line. Later parcels have less lift.
// Stretch opens voids in the thinnest parts and leaves a bright rim.
export function createFan(noise,map,film){
  const grid=new PlaneGeometry(1,1,film?144:64,film?96:40)
  const mat=new MeshBasicNodeMaterial({side:DoubleSide,transparent:true,depthWrite:false})
  const age=uniform(0),life=uniform(0)
  const p=uv().mul(vec2(.12,.06))
  const folds=texture(map,p).r
  const fine=texture(map,p.mul(4.7)).r
  const depth=folds.mul(.66).add(fine.mul(.34)).sub(uv().y.mul(age).mul(.64))
  const offset=vec2(folds,fine).sub(.5).mul(.135)
  const behind=viewportSharedTexture(viewportUV.add(offset).clamp(.001,.999))
  const rim=depth.smoothstep(.035,.11).oneMinus()
  mat.colorNode=mix(behind.rgb.mul(vec3(.39,.91,.94)),vec3(.86,1,1),rim)
  mat.opacityNode=depth.smoothstep(0,.045).mul(life).mul(uv().x.smoothstep(0,.15)).mul(uv().x.smoothstep(.86,1).oneMinus()).mul(uv().y.smoothstep(0,.17))
  const mesh=new Mesh(grid,mat)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  const {position,uv:coords}=grid.attributes
  function update(t){
    mesh.visible=t>0&&t<2.8
    if(!mesh.visible)return
    age.value=t
    life.value=Math.min(.93,t*6,(2.8-t)*2)
    for(let i=0;i<position.count;i++){
      const u=coords.getX(i),v=coords.getY(i)
      const dt=Math.max(0,t-(1-v)*1.15)
      const speed=3.5+.5*v+3.85*u+.76*noise(u*8,v*2)+.32*noise(u*38,v)
      position.setXYZ(i,1+u*2+dt*(u*8-5.8),dt*(speed-4.905*dt),
        3.5+dt*(3.95+noise(u*6,v*2))+.28*v)
    }
    position.needsUpdate=true
  }
  return {mesh,update,dispose(){grid.dispose();mat.dispose()}}
}
