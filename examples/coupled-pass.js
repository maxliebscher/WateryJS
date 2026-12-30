import {OrthographicCamera,Mesh,MeshBasicMaterial,Matrix4,Scene,RenderTarget,DepthTexture,HalfFloatType,Color,NearestFilter} from 'three'
import {NodeMaterial,QuadMesh} from 'three/webgpu'
import {Fn,If,wgslFn,positionWorld,cameraPosition,cameraProjectionMatrix,cameraViewMatrix,cameraFar,uniform,texture,screenUV,linearDepth,perspectiveDepthToViewZ,vec2,vec4} from 'three/tsl'
import {bindPool,bindSpray} from '../src/plunge-display.js'

// Fixed-size film compositor. Keep the opaque scene and all hydraulic
// surfaces at output resolution. Sort once, then shade the spray separately.
export function filmPass(renderer,scene,camera,object,w,h,quality,canyon,sun){
  const scale=quality==='low'?3:quality==='medium'?2:1
  const size=vec2(Math.ceil(w/scale),Math.ceil(h/scale))
  const full=new RenderTarget(w,h,{type:HalfFloatType,depthTexture:new DepthTexture(w,h)})
  const spray=new RenderTarget(Math.ceil(w/scale),Math.ceil(h/scale),{
    type:HalfFloatType,depthBuffer:false,minFilter:NearestFilter,magFilter:NearestFilter})
  const veil=new Scene()
  const depth=uv=>texture(full.depthTexture,uv).r
  // Static host geometry only. Bake once, then test one position per
  // particle vertex so the low sun can disappear behind the actual bank.
  const light=new OrthographicCamera(-5,5,5,-5,.1,24)
  light.position.copy(sun.position).normalize().multiplyScalar(11)
  light.position.y+=1.5;light.position.z+=1
  light.lookAt(0,1.5,1)
  const rocks=new Scene(),plain=new MeshBasicMaterial()
  rocks.add(new Mesh(canyon.geometry,plain))
  const map=new RenderTarget(512,512,{depthTexture:new DepthTexture(512,512)})
  const previous=renderer.getRenderTarget()
  renderer.setRenderTarget(map)
  renderer.render(rocks,light)
  renderer.setRenderTarget(previous)
  plain.dispose()
  const projection=uniform(new Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse))
  function shadow(point){
    const q=projection.mul(vec4(point,1))
    const uv=q.xy.mul(vec2(.5,-.5)).add(.5)
    return texture(map.depthTexture,uv).level(0).r.sub(q.z).smoothstep(-.018,.001)
  }
  const behind=Fn(([uv,data])=>{
    const sample=vec4(0).toVar()
    If(data.y.equal(1),()=>{
      const q=uv.mul(2).sub(1)
      const bend=q.y.mul(7).add(data.x.mul(51)).sin().mul(.36)
      const delta=vec2(q.x.add(bend),q.y.mul(.35)).mul(.009)
      sample.assign(vec4(texture(full.texture,screenUV.add(delta)).level(0).rgb,1))
    })
    return sample
  })
  const particles=bindSpray(object,linearDepth(depth(screenUV)),shadow,behind)
  veil.add(particles)
  // Resolve the basin after the fall so the reflected image includes
  // both the rocks and the moving strands. No recursive scene render.
  const basin=new Scene(),pool=new RenderTarget(w,h,{type:HalfFloatType})
  const project=wgslFn(`
fn sampleRays(p:vec3f,eye:vec3f,nxz:vec2f,vp:mat4x4f)->vec4f{
  let n=normalize(vec3f(nxz.x,sqrt(max(.01,1.-dot(nxz,nxz))),nxz.y));
  let r=reflect(normalize(p-eye),n);
  let wall=(2.12-sign(r.x)*p.x)/max(.01,abs(r.x));
  let curtain=max(.12,p.z-.83)/max(.04,-r.z);
  let hit=vp*vec4f(p+r*clamp(min(wall,curtain),.1,5.),1.);
  let uv=hit.xy/max(.01,hit.w)*vec2f(.5,-.5)+.5;
  let border=min(uv,1.-uv);
  let gloss=.09+.54*pow(1.-min(1.,abs(dot(n,normalize(p-eye)))),5.);
  return vec4f(uv,gloss,smoothstep(0.,.09,min(border.x,border.y)));
}`)
  basin.add(bindPool(object,s=>{
    const ray=project(positionWorld,cameraPosition,s.xy,cameraProjectionMatrix.mul(cameraViewMatrix))
    // Integrate over a small glint footprint only in the reflection.
    const delta=vec2(2.5/w,2.5/h)
    const cross=delta.mul(vec2(1,-1))
    const fall=texture(spray.texture,ray.xy).mul(.32)
      .add(texture(spray.texture,ray.xy.add(delta)).mul(.17))
      .add(texture(spray.texture,ray.xy.sub(delta)).mul(.17))
      .add(texture(spray.texture,ray.xy.add(cross)).mul(.17))
      .add(texture(spray.texture,ray.xy.sub(cross)).mul(.17))
    const reflection=texture(full.texture,ray.xy).rgb.mul(fall.a.oneMinus()).add(fall.rgb)
    const bed=texture(full.texture,screenUV.add(s.xy.mul(.024))).rgb
    const deep=bed.mul(vec4(.12,.34,.31,1).rgb).add(vec4(.003,.029,.028,1).rgb)
    const clear=ray.z.mix(deep,ray.w.mix(vec4(.17,.24,.28,1).rgb,reflection))
    const foam=vec4(.91,.981,1,1).rgb.mul(s.z)
    const contact=linearDepth(depth(screenUV)).sub(linearDepth()).mul(cameraFar).smoothstep(0,.034)
    return vec4(s.w.mix(clear,foam),contact)
  }))
  const material=new NodeMaterial()
  material.depthTest=material.depthWrite=false
  // Compare metres, not perspective depth. Weight only taps on this side
  // of a silhouette. A small spatial fallback avoids single-pixel gaps.
  const z=uv=>perspectiveDepthToViewZ(depth(uv),camera.near,camera.far)
  const center=z(screenUV),p=screenUV.mul(size).sub(.5),f=p.fract()
  let sum=vec4(0),total
  for(let i=0;i<4;i++){
    const uv=p.floor().add(vec2((i&1)+.5,(i>>1)+.5)).div(size)
    const spatial=(i&1?f.x:f.x.oneMinus()).mul(i&2?f.y:f.y.oneMinus())
    const weight=spatial.mul(z(uv).sub(center).abs().smoothstep(.04,.38).mul(.96).oneMinus())
    total=total?total.add(weight):weight
    sum=sum.add(texture(spray.texture,uv).mul(weight))
  }
  const layer=scale===1?texture(spray.texture,screenUV):sum.div(total.max(.04))
  const base=texture(full.texture,screenUV)
  const basinColor=texture(pool.texture,screenUV)
  const ground=base.rgb.mul(basinColor.a.oneMinus()).add(basinColor.rgb)
  material.fragmentNode=vec4(ground.mul(layer.a.oneMinus()).add(layer.rgb),1)
  const quad=new QuadMesh(material)
  const color=new Color()
  return function render(){
    const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(color)
    renderer.setRenderTarget(full)
    renderer.render(scene,camera)
    renderer.setRenderTarget(spray)
    renderer.setClearColor(0,0)
    try{
      renderer.render(veil,camera)
      renderer.setRenderTarget(pool)
      renderer.render(basin,camera)
    }
    finally{renderer.setRenderTarget(target);renderer.setClearColor(color,alpha)}
    quad.render(renderer)
  }
}
