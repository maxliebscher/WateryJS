import {Group,DoubleSide,HalfFloatType,IcosahedronGeometry,InstancedMesh} from 'three'
import {StorageTexture,NodeMaterial} from 'three/webgpu'
import {textureLoad,vertexIndex,instanceIndex,positionLocal,positionWorld,cameraPosition,
  uniform,varying,ivec2,vec3,vec4,wgslFn} from 'three/tsl'
import {createWaterSheet} from './sheet.js'

const water=wgslFn(/* wgsl */`
fn water(t:f32,gradient:vec3f,p:vec3f,eye:vec3f,data:vec4f,coverage:f32,free:f32)->vec4f{
  let view=normalize(eye-p);
  let n=normalize(gradient);
  let q=vec2f(p.x,mix(p.z,1.6-p.y,free)-t*mix(.48,2.1,free));
  let warp=vec2f(sin(dot(q,vec2f(12.,7.))),sin(dot(q,vec2f(-17.,4.))));
  let a=q*vec2f(63.,mix(52.,9.,free))+warp*1.7;
  let b=vec2f(a.x+a.y,a.y-a.x*.6);
  let eddy=sin(dot(q,vec2f(11.,6.))+sin(q.y*13.))*cos(dot(q,vec2f(-8.,17.)));
  let detail=sin(a.x+cos(b.y)+eddy*3.)*.52+cos(b.x*.83+sin(a.y))*.27+eddy*.46;
  let rough=vec3f(detail,sin(b.y*1.6),cos(b.x+detail*2.));
  let micro=normalize(n+rough*(.045+.08*data.x+.065*free));
  let fresnel=.021+.979*pow(1.-min(1.,abs(dot(micro,view))),5.);
  let r=reflect(-view,micro);
  let sky=mix(vec3f(.046,.089,.073),vec3f(.66,.83,.94),smoothstep(-.4,.65,r.y));
  let sun=pow(max(0.,dot(r,normalize(vec3f(-.48,1.,-.28)))),160.);
  let light=.34+.66*mix(clamp(data.y,.72,1.22),data.y,free);
  let islands=mix(smoothstep(-.47,.38,eddy+.6*detail+data.x*.44),1.,free);
  let scattering=1.-exp(-data.x*(1.+islands*2.3+detail+22.*data.w*free));
  let base=mix(vec3f(.019,.115,.121),vec3f(.18,.39,.39),free);
  let body=mix(base*light*(1.+detail*.087),sky,fresnel)+sun*light;
  let foam=vec3f(.8,.92,.93)*(.7+.24*abs(micro.y)+.11*detail)*light;
  return vec4f(mix(body,foam,scattering),coverage*min(1.,.72-.43*free+scattering+fresnel));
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
  const ball=new InstancedMesh(new IcosahedronGeometry(1,0),material,particles)
  const p=textureLoad(atlas,ivec2(instanceIndex.mod(nx),instanceIndex.div(nx).add(height)))
  material.positionNode=p.xyz.add(positionLocal.mul(p.w))
  material.fragmentNode=vec4(.8,.95,1,.44)
  material.transparent=true;material.depthWrite=false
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
    atlas.dispose();ball.dispose();ball.geometry.dispose();material.dispose()
  }}
}

