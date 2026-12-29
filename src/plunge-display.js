import {Group,DoubleSide,HalfFloatType,PlaneGeometry,InstancedBufferGeometry,Mesh} from 'three'
import {StorageTexture,NodeMaterial} from 'three/webgpu'
import {textureLoad,vertexIndex,instanceIndex,positionLocal,positionWorld,cameraPosition,
  uv,select,viewportLinearDepth,linearDepth,cameraFar,uniform,varying,ivec2,vec3,vec4,wgslFn} from 'three/tsl'
import {createWaterSheet} from './sheet.js'

const water=wgslFn(/* wgsl */`
fn water(head:f32,chart:vec4f,t:f32,gradient:vec3f,p:vec3f,eye:vec3f,data:vec4f,coverage:f32,free:f32)->vec4f{
  if(coverage<.01){discard;}
  let view=normalize(eye-p);
  let n=normalize(gradient);
  let uv=vec2f(p.x,(t-data.z)*.74);
  let first=mix(p.xz+chart.xy,uv,free);
  let second=mix(p.xz+chart.zw,uv,free);
  let blend=abs(2.*fract(t/1.4)-1.);
  let pattern=mix(textureBands(first,free),textureBands(second,free),blend);
  let detail=dot(pattern,vec3f(.52,.38,.32));
  // Stretch small capillary features with the two current charts. Keep
  // their phase continuous when one chart resets behind the other.
  let grain=mix(ripple(first*vec2f(42.,11.)+pattern.x),ripple(second*vec2f(42.,11.)+pattern.x),blend);
  let rough=pattern+head*vec3f(grain,0.,pattern.y)*.71;
  let micro=normalize(n+rough*(.11+.13*data.x+.055*free+.055*head));
  let fresnel=.021+.979*pow(1.-min(1.,abs(dot(micro,view))),5.);
  let r=reflect(-view,micro);
  let sky=mix(vec3f(.046,.089,.073),vec3f(.66,.83,.94),smoothstep(-.4,.65,r.y));
  let sun=pow(max(0.,dot(r,normalize(vec3f(-.48,1.,-.8)))),160.);
  let light=.34+.66*mix(clamp(data.y,.72,1.22),data.y,free);
  let lace=smoothstep(.08,.47,detail+data.x*.54+.24*abs(pattern.z));
  let froth=smoothstep(.004,.39,data.x)*(.14+.86*lace);
  let scattering=mix(froth,smoothstep(.045,.65,data.x),free);
  let base=vec3f(.013,.062,.066)*(.71+.4*detail);
  let mirror=.07+.85*smoothstep(-.38,.73,r.y);
  let body=mix(base*light,sky,min(1.,fresnel*.83+head*.056*mirror))+sun*light;
  let foam=vec3f(.78,.89,.97)*(.81+.15*detail)*light;
  let thick=smoothstep(.025,.1,data.w);
  let alpha=mix(.91-head*.18,.97-.56*thick*(1.-scattering),free);
  return vec4f(mix(body,foam,scattering),coverage*min(1.,alpha+fresnel));
}
fn textureBands(p:vec2f,fall:f32)->vec3f{
  let q=p*vec2f(1.,mix(1.,.51,fall));
  let a=ripple(q*5.);
  let b=ripple(q*19.+a*.9);
  return vec3f(a,b,ripple(q*71.+a+b));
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
  const pitch=Math.max(32,nx)
  const height=2*(river+pool)+history,object=new Group(),sheets=[]
  const atlas=new StorageTexture(pitch*2,height+Math.ceil(particles/pitch))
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
    m.side=DoubleSide;m.transparent=true;m.depthWrite=offset===0;m.forceSinglePass=true
    const x=vertexIndex.mod(nx),y=vertexIndex.div(nx).add(offset)
    const p=textureLoad(atlas,ivec2(x,y)),c=textureLoad(atlas,ivec2(x.add(nx),y))
    m.positionNode=p.xyz
    const x0=x.convert('int'),y0=y.convert('int')
    const pos=(i,j)=>textureLoad(atlas,ivec2(i,j)).xyz
    const across=pos(x0.add(1).min(nx-1),y0).sub(pos(x0.sub(1).max(0),y0))
    const along=pos(x0,y0.add(1).min(offset+rows-1)).sub(pos(x0,y0.sub(1).max(offset)))
    const gradient=along.cross(across).add(vec3(0,1e-10,0)).normalize()
    const chart=free?vec4(0):varying(textureLoad(atlas,ivec2(x,y.add(river+pool+history))))
    m.fragmentNode=water(offset===0?1:0,chart,clock,varying(gradient),positionWorld,cameraPosition,varying(c),varying(p.w),free)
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
  const x=instanceIndex.mod(pitch),y=instanceIndex.div(pitch).add(height)
  const p=textureLoad(atlas,ivec2(x,y)),shape=textureLoad(atlas,ivec2(x.add(pitch),y))
  const view=cameraPosition.sub(p.xyz).normalize()
  const across=view.cross(shape.xyz.add(vec3(0,1e-6,0))).normalize()
  const along=across.cross(view)
  material.positionNode=p.xyz.add(across.mul(positionLocal.x.mul(p.w)))
    .add(along.mul(positionLocal.y.mul(p.w.add(shape.xyz.dot(along)))))
  const px=p.x.sub(spill.centre-spill.width/2).div(cell).clamp(0,nx-1)
  const pz=p.z.sub(spill.start).div(cell).clamp(0,pool-1)
  const surface=textureLoad(atlas,ivec2(px,pz.add(river))).y
  const delta=positionWorld.y.sub(varying(surface))
  const contact=select(varying(shape.w).lessThan(0),delta.smoothstep(-.12,0).mul(.18),delta.smoothstep(-.025,.04))
  const depthFade=viewportLinearDepth.sub(linearDepth()).mul(cameraFar).div(varying(p.w).add(.025)).clamp(0,1)
  const fade=contact.mul(depthFade)
  material.fragmentNode=wgslFn(`
fn sampleSpray(uv:vec2f,packed:f32,fade:f32,size:f32)->vec4f{
  let q=uv*2.-1.;
  let core=1.-dot(q,q);
  let seed=fract(size*437.);
  let filaments=fract(vec3f(2.7,5.1,8.3)*(q.x+seed)+q.y*vec3f(.33,.56,.14));
  let visible=1.-smoothstep(vec3f(.18),vec3f(.58),vec3f(2.7,5.1,8.3)*fwidth(q.x));
  let streak=dot((.25-abs(filaments-.5))*visible,vec3f(.9,.6,.35));
  let a=max(0.,core)*(1.+streak*smoothstep(.006,.019,size)*(1.-smoothstep(.04,.068,size)));
  let light=(packed%32.)/31.;
  let tint=mix(vec3f(.28,.399,.47),vec3f(1.,1.,.98),smoothstep(.54,.955,light));
  return vec4f(tint,min(1.,fade*a*a*pow(floor(packed/32.)/63.,2.)));
}`)(uv(),varying(shape.w).abs(),fade,varying(p.w))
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
