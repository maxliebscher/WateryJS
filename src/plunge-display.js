import {Group,DoubleSide,HalfFloatType,PlaneGeometry,InstancedBufferGeometry,Mesh} from 'three'
import {StorageTexture,NodeMaterial} from 'three/webgpu'
import {textureLoad,vertexIndex,instanceIndex,positionLocal,positionWorld,cameraPosition,
  uv,viewportLinearDepth,linearDepth,cameraFar,uniform,varying,ivec2,vec3,vec4,wgslFn} from 'three/tsl'
import {createWaterSheet} from './sheet.js'

const water=wgslFn(/* wgsl */`
fn water(t:f32,gradient:vec3f,p:vec3f,eye:vec3f,data:vec4f,coverage:f32,free:f32)->vec4f{
  let view=normalize(eye-p);
  let n=normalize(gradient);
  let q=mix(p.xz-vec2f(0.,t*.38),vec2f(p.x,(t-data.z)*.74),free);
  let large=ripple(q*vec2f(6.,4.));
  let medium=ripple(q*vec2f(23.,12.)+large);
  let detail=large*.63+medium*.49+ripple(q*vec2f(74.,49.)+medium)*.31;
  let rough=vec3f(medium,detail,large);
  let micro=normalize(n+rough*(.045+.08*data.x+.065*free));
  let fresnel=.021+.979*pow(1.-min(1.,abs(dot(micro,view))),5.);
  let r=reflect(-view,micro);
  let sky=mix(vec3f(.046,.089,.073),vec3f(.66,.83,.94),smoothstep(-.4,.65,r.y));
  let sun=pow(max(0.,dot(r,normalize(vec3f(-.48,1.,-.28)))),160.);
  let light=.34+.66*mix(clamp(data.y,.72,1.22),data.y,free);
  let lace=smoothstep(.15,.55,detail+data.x*.56);
  let froth=smoothstep(.02,.85,data.x)*(.19+.81*lace);
  let scattering=mix(froth,smoothstep(.045,.65,data.x),free);
  let base=vec3f(.013,.062,.066)*(.71+.4*detail);
  let body=mix(base*light,sky,fresnel*.72)+sun*light;
  let foam=vec3f(.78,.89,.97)*(.81+.15*detail)*light;
  let thick=smoothstep(.025,.1,data.w);
  let alpha=mix(.92,.97-.56*thick*(1.-scattering),free);
  return vec4f(mix(body,foam,scattering),coverage*min(1.,alpha+fresnel));
}
fn ripple(q:vec2f)->f32{
  let i=floor(q);let f=smoothstep(vec2f(0),vec2f(1),fract(q));
  var v=0.;
  for(var j=0;j<4;j++){
    let b=vec2f(f32(j&1),f32(j>>1));let w=mix(1.-f,f,b);
    let r=fract((i+b)*vec2f(.12377,.3191));
    v+=w.x*w.y*fract(dot(r,r.yx+18.47)*14.833);
  }
  return 2.*v-1.;
}`)

export function createDisplay(renderer,{nx,river,pool,history,particles,spill,cell}){
  const clock=uniform(0)
  const height=river+pool+history,object=new Group(),sheets=[]
  const atlas=new StorageTexture(nx*2,height+Math.ceil(particles/nx))
  atlas.type=HalfFloatType
  atlas.generateMipmaps=atlas.flipY=false
  atlas.needsUpdate=true
  renderer.initTexture(atlas)
  function sheet(offset,rows,free){
    const s=createWaterSheet({columns:nx,rows,sample(){}})
    const mesh=s.scene.children[0]
    sheets.push(s)
    const m=new NodeMaterial()
    mesh.material.dispose()
    mesh.material=m
    m.side=DoubleSide;m.transparent=true;m.depthWrite=false;m.forceSinglePass=true
    const x=vertexIndex.mod(nx),y=vertexIndex.div(nx).add(offset)
    const p=textureLoad(atlas,ivec2(x,y)),c=textureLoad(atlas,ivec2(x.add(nx),y))
    m.positionNode=p.xyz
    const x0=x.convert('int'),y0=y.convert('int')
    const pos=(i,j)=>textureLoad(atlas,ivec2(i,j)).xyz
    const across=pos(x0.add(1).min(nx-1),y0).sub(pos(x0.sub(1).max(0),y0))
    const along=pos(x0,y0.add(1).min(offset+rows-1)).sub(pos(x0,y0.sub(1).max(offset)))
    const gradient=along.cross(across).add(vec3(0,1e-10,0)).normalize()
    m.fragmentNode=water(clock,varying(gradient),positionWorld,cameraPosition,varying(c),varying(p.w),free)
    mesh.renderOrder=free?2:1
    object.add(mesh)
  }
  sheet(0,river,0)
  sheet(river,pool,0)
  sheet(river+pool,history,1)
  const material=new NodeMaterial()
  // One quad per projected parcel. The major axis follows world velocity.
  const quad=new PlaneGeometry(2,2)
  const geometry=new InstancedBufferGeometry()
  geometry.setIndex(quad.index)
  geometry.setAttribute('position',quad.attributes.position)
  geometry.setAttribute('uv',quad.attributes.uv)
  geometry.instanceCount=particles
  const ball=new Mesh(geometry,material)
  const x=instanceIndex.mod(nx),y=instanceIndex.div(nx).add(height)
  const p=textureLoad(atlas,ivec2(x,y)),shape=textureLoad(atlas,ivec2(x.add(nx),y))
  const view=cameraPosition.sub(p.xyz).normalize()
  const across=view.cross(shape.xyz.add(vec3(0,1e-6,0))).normalize()
  const along=across.cross(view)
  material.positionNode=p.xyz.add(across.mul(positionLocal.x.mul(p.w)))
    .add(along.mul(positionLocal.y.mul(p.w.add(shape.xyz.dot(along)))))
  const px=p.x.sub(spill.centre-spill.width/2).div(cell).clamp(0,nx-1)
  const pz=p.z.sub(spill.start).div(cell).clamp(0,pool-1)
  const surface=textureLoad(atlas,ivec2(px,pz.add(river))).y
  const contact=positionWorld.y.sub(varying(surface)).smoothstep(-.025,.04)
  const fade=contact.mul(viewportLinearDepth.sub(linearDepth()).mul(cameraFar)).div(varying(p.w).add(.025)).clamp(0,1)
  material.fragmentNode=wgslFn(`
fn sampleSpray(uv:vec2f,packed:f32,fade:f32)->vec4f{
  let q=uv*2.-1.;
  let a=max(0.,1.-dot(q,q));
  let light=(packed%32.)/31.;
  let tint=mix(vec3f(.31,.43,.51),vec3f(1.,1.,.98),smoothstep(.54,.96,light));
  return vec4f(tint,fade*a*a*floor(packed/32.)/31.);
}`)(uv(),varying(shape.w),fade)
  material.transparent=true;material.depthWrite=false;material.side=DoubleSide;material.forceSinglePass=true
  ball.frustumCulled=false;ball.renderOrder=3
  object.add(ball)
  // Node for the host's rock material. Atlas coordinates are in world metres.
  function receiver(base){
    const x=positionWorld.x.sub(spill.centre-spill.width/2).div(cell).clamp(0,nx-1)
    const z=positionWorld.z.sub(spill.start).div(cell).clamp(0,pool-1)
    const c=textureLoad(atlas,ivec2(x.add(nx),z.add(river)))
    const wet=positionWorld.y.sub(spill.level).sub(c.z.mul(.55)).smoothstep(-.04,.12)
    return vec3(base).mul(wet.mul(.48).add(.52)).mul(c.y.clamp(.4,2).mul(.6).add(.4))
  }
  return {object,atlas,receiver,clock,dispose(){
    for(const s of sheets)s.dispose()
    atlas.dispose();ball.geometry.dispose();material.dispose()
  }}
}
