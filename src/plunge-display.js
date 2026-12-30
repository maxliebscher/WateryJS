import {Group,DoubleSide,HalfFloatType,PlaneGeometry,InstancedBufferGeometry,Mesh} from 'three'
import {StorageTexture,NodeMaterial} from 'three/webgpu'
import {texture,vec2,textureLoad,vertexIndex,instanceIndex,positionLocal,positionWorld,cameraPosition,
  uv,select,cameraProjectionMatrix,cameraViewMatrix,viewportLinearDepth,linearDepth,cameraFar,uniform,varying,ivec2,vec3,vec4,wgslFn} from 'three/tsl'
import {createWaterSheet} from './sheet.js'

const configure=new WeakMap(),basins=new WeakMap()
export function bindPool(object,shade){return basins.get(object)(shade)}
export function bindSpray(object,depth,shadow,background){return configure.get(object)(depth,shadow,background)}

const water=wgslFn(/* wgsl */`
fn water(head:f32,chart:vec4f,t:f32,gradient:vec3f,p:vec3f,eye:vec3f,data:vec4f,coverage:f32,free:f32,film:f32)->vec4f{
  if(coverage<.01){discard;}
  let view=normalize(eye-p);
  let n=normalize(gradient);
  let uv=vec2f(p.x,(t-data.z)*.74);
  let first=mix(p.xz+chart.xy,uv,free);
  let second=mix(p.xz+chart.zw,uv,free);
  let blend=abs(2.*fract(t/mix(.5,1.4,head+free))-1.);
  let pattern=mix(textureBands(first,free),textureBands(second,free),blend);
  let detail=dot(pattern,vec3f(.52,.38,.32));
  // Stretch small capillary features with the two current charts. Keep
  // their phase continuous when one chart resets behind the other.
  let grain=mix(ripple(first*vec2f(42.,11.)+pattern.x),ripple(second*vec2f(42.,11.)+pattern.x),blend);
  // Advect crossing capillary wave trains with the same two charts.
  let footprint=max(length(dpdx(p)),length(dpdy(p)));
  var cap=mix(capillary(first,t,footprint),capillary(second,t,footprint),blend);
  if(head>.5 && data.z>.02){
    let crosswave=vec2f(ripple(54.*p.xz+pattern.xy),ripple(39.*p.zx+pattern.zy));
    cap+=data.z*(crosswave+vec2f(pattern.z,-grain));
  }
  let rough=vec3f(pattern.x+grain*.32,pattern.y*.24,pattern.z);
  let micro=normalize(n+rough*(.095+.081*data.x+.065*free)+
    vec3f(cap.x,0.,cap.y)*(.053+head*.12+head*data.z*.08));
  let fresnel=.021+.979*pow(1.-min(1.,abs(dot(micro,view))),5.);
  let r=reflect(-view,micro);
  let sky=mix(vec3f(.046,.089,.073),vec3f(.66,.83,.94),smoothstep(-.4,.65,r.y));
  let sun=pow(max(0.,dot(r,normalize(vec3f(-1.32,.82,.59)))),98.);
  let light=.34+.66*mix(clamp(data.y,.72,1.22),data.y,free);
  // Rafts open as the transported age increases. Two correlated scales
  // of elongated voids break through the thinner perimeter first.
  let mature=smoothstep(.16,2.4,data.z);
  let mass=smoothstep(.02,1.38,data.x)*(.91-.37*mature);
  let voids=mix(whorl(first,t),whorl(second,t),blend);
  let holesField=pattern.x*.24+pattern.y*.19+grain*.14+pattern.z*.18+voids*.66;
  var bubbles=0.;
  if(head+free<.5){bubbles=mix(lacuna(first,t),lacuna(second,t),blend);}
  let edge=mass+holesField*(.48+.23*mature)+.35*bubbles;
  let raft=smoothstep(.23,.76,edge)*(.88+.12*pattern.z);
  let flecks=smoothstep(.23,.77,pattern.z+.33*grain-.28*pattern.x);
  let collapse=smoothstep(-.25,.18,pattern.y+.21*sin(13.*data.z+6.*grain));
  let rim=(1.-smoothstep(.02,.12,abs(edge-.36)))*smoothstep(-.4,.4,pattern.z+voids);
  let froth=smoothstep(.0,.11,mass)*min(1.,.29*rim+mix(raft,(.4+.6*collapse)*flecks,.24*(1.-raft)));
  let aeration=data.z*.89+min(.32,data.x*.38);
  let veil=pattern.z*.21+grain*.13+cap.y*.13;
  // A stagnation patch stays attached to the boulder while individual
  // bubbles pass through it. Keep a short decorrelation scale at walls.
  let pillow=ripple(p.xz*36.+vec2f(2.,-8.)*t+cap*.52);
  let filmSkin=smoothstep(.003,.084,data.w);
  let runway=smoothstep(.26,.97,aeration+veil*.91+.32*pillow)*smoothstep(.08,.51,aeration)*filmSkin;
  let scattering=mix(mix(froth,runway,head),smoothstep(.045,.65,data.x),free);
  let base=mix(vec3f(.005,.037,.039),vec3f(.033,.099,.063),head)*(.82+.41*detail);
  let mirror=.07+.85*smoothstep(-.38,.73,r.y);
  let reflection=sky*(.42+.58*smoothstep(-.05,.72,r.y+.4*pattern.x));
  let body=mix(base*light,mix(sky,reflection,head),min(1.,fresnel*.83+head*.089*mirror*mirror))+sun*light*(1.-head*.53);
  let foam=mix(vec3f(.38,.61,.66),vec3f(.94,.985,.99),smoothstep(.28,1.,light))*(.88+.12*detail);
  let thick=smoothstep(.025,.1,data.w);
  let absorption=1.-exp(-2.2*max(.001,data.w));
  let alpha=mix(mix(.98,.10+.78*absorption+.73*scattering,head),.97-.56*thick*(1.-scattering),free);
  let holes=smoothstep(.23,.66,data.x)*smoothstep(.06,.32,-detail+.24*pattern.z);
  let ragged=1.-free*holes;
  if(film>.5){
    let boil=foam*(.84+.23*bubbles+.22*cap.x+.21*micro.z);
    return vec4f(micro.xz,boil.g,froth*coverage);
  }
  return vec4f(mix(body,foam,scattering),ragged*coverage*min(1.,alpha+fresnel));
}
// Smooth cavities of several diameters in the transported bubble layer.
fn lacuna(q:vec2f,t:f32)->f32{
  let u=q+vec2f(ripple(9.*q+.73*t),ripple(12.*q.yx-.65*t))*.027;
  let a=ripple(28.*u);
  let b=ripple(64.*vec2f(u.x+.7*u.y,u.y-.7*u.x)+.32*a);
  return .69*a+.44*b+.24*ripple(u*162.+.4*b);
}
fn whorl(q:vec2f,t:f32)->f32{
  let curl=vec2f(ripple(6.*q+t*.22),ripple(8.*q.yx-.35*t));
  let p=q+.064*curl;
  let a=ripple(p*vec2f(9.,13.));
  let b=ripple(vec2f(p.x-p.y,p.y+p.x)*18.+a);
  return .69*a+.44*b;
}
fn capillary(q:vec2f,t:f32,pixel:f32)->vec2f{
  let u=vec2f(q.x+.34*q.y,q.y-.27*q.x);
  let bend=ripple(u*14.);
  let a=ripple((u+vec2f(.04,-.11)*t)*vec2f(24,43)+bend);
  let b=ripple((q+vec2f(-.07,.04)*t)*vec2f(79,51)+a*.46);
  let c=ripple(u*169.+vec2f(5,-11)*t+b*.52)*(1.-smoothstep(.002,.006,pixel));
  return vec2f(a+.54*b+.43*c,b-.68*a+.83*c);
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
  const atlas=new StorageTexture(pitch*3,height+Math.ceil(particles/pitch))
  atlas.type=HalfFloatType
  atlas.generateMipmaps=atlas.flipY=false
  atlas.needsUpdate=true
  renderer.initTexture(atlas)
  function shadeSurface(mesh,head,chart,n,data,coverage,free){
    const m=mesh.material
    const color=film=>water(head,chart,clock,n,positionWorld,cameraPosition,data,coverage,free,film)
    m.fragmentNode=color(0)
    if(!head&&!free)basins.set(object,shade=>{
      m.fragmentNode=shade(color(1))
      m.depthWrite=true
      m.needsUpdate=true
      return mesh
    })
  }
  function sheet(offset,rows,free){
    const refine=!free?Math.min(3,Math.floor(1023/Math.max(nx-1,rows-1))):1
    const columns=(nx-1)*refine+1
    const s=createWaterSheet({columns,rows:(rows-1)*refine+1,sample(){}})
    const mesh=s.scene.children[0]
    sheets.push(s)
    const m=new NodeMaterial()
    mesh.material.dispose()
    mesh.material=m
    m.side=DoubleSide;m.transparent=true;m.depthWrite=offset===0;m.forceSinglePass=true
    if(refine>1){
      // Quadratic B-spline with non-negative weights, including its
      // analytic tangents. No extrapolation at the bank or overshoot.
      function basis(index){
        const u=index.toFloat().div(refine),center=u.add(.5).floor()
        const t=u.sub(center),a=t.negate().add(.5),b=t.add(.5)
        return {t,center:center.toInt(),w:[a.mul(a).mul(.5),t.mul(t).negate().add(.75),b.mul(b).mul(.5)],
          dw:[a.negate(),t.mul(-2),b]}
      }
      const x=basis(vertexIndex.mod(columns)),z=basis(vertexIndex.div(columns))
      // Restore linear interpolation in the last upstream row so that
      // subdivision traverses precisely the original launch segments.
      if(offset===0){
        const edge=vertexIndex.div(columns).toFloat().div(refine).sub(rows-2).clamp(0,1)
        for(const axis of [x,z]){
          const linear=[axis.t.negate().max(0),axis.t.abs().oneMinus(),axis.t.max(0)]
          axis.w=axis.w.map((w,i)=>w.mul(edge.oneMinus()).add(linear[i].mul(edge)))
        }
      }
      let p=vec4(0),c=vec4(0),chart=vec4(0),du=vec3(0),dv=vec3(0)
      for(let j=0;j<3;j++)for(let i=0;i<3;i++){
        const a=x.center.add(i-1).clamp(0,nx-1)
        const b=z.center.add(j-1).clamp(0,rows-1).add(offset)
        const v=textureLoad(atlas,ivec2(a,b))
        const w=x.w[i].mul(z.w[j])
        p=p.add(v.mul(w))
        du=du.add(v.xyz.mul(x.dw[i].mul(z.w[j])))
        dv=dv.add(v.xyz.mul(x.w[i].mul(z.dw[j])))
        c=c.add(textureLoad(atlas,ivec2(a.add(nx),b)).mul(w))
        chart=chart.add(textureLoad(atlas,ivec2(a,b.add(river+pool+history))).mul(w))
      }
      m.positionNode=p.xyz
      shadeSurface(mesh,offset===0?1:0,varying(chart),varying(dv.cross(du).normalize()),varying(c),varying(p.w),0)
      mesh.renderOrder=1
      object.add(mesh)
      return
    }
    const x=vertexIndex.mod(nx),y=vertexIndex.div(nx).add(offset)
    const p=textureLoad(atlas,ivec2(x,y)),c=textureLoad(atlas,ivec2(x.add(nx),y))
    m.positionNode=p.xyz
    const x0=x.convert('int'),y0=y.convert('int')
    const pos=(i,j)=>textureLoad(atlas,ivec2(i,j)).xyz
    const across=pos(x0.add(1).min(nx-1),y0).sub(pos(x0.sub(1).max(0),y0))
    const along=pos(x0,y0.add(1).min(offset+rows-1)).sub(pos(x0,y0.sub(1).max(offset)))
    const gradient=along.cross(across).add(vec3(0,1e-10,0)).normalize()
    const chart=free?vec4(0):varying(textureLoad(atlas,ivec2(x,y.add(river+pool+history))))
    shadeSurface(mesh,offset===0?1:0,chart,varying(gradient),varying(c),varying(p.w),free)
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
  const parcelData=textureLoad(atlas,ivec2(x.add(2*pitch),y))
  const view=cameraPosition.sub(p.xyz).normalize()
  const across=view.cross(shape.xyz.add(vec3(0,1e-6,0))).normalize()
  const along=across.cross(view)
  // Trim the optically negligible fringe of large mist billboards.
  const extent=select(parcelData.y.equal(2),p.w.mul(.82),p.w)
  material.positionNode=p.xyz.add(across.mul(positionLocal.x.mul(extent)))
    .add(along.mul(positionLocal.y.mul(extent.add(shape.xyz.dot(along)))))
  const px=p.x.sub(spill.centre-spill.width/2).div(cell).clamp(0,nx-1)
  const pz=p.z.sub(spill.start).div(cell).clamp(0,pool-1)
  const surface=textureLoad(atlas,ivec2(px,pz.add(river))).y
  const delta=positionWorld.y.sub(varying(surface))
  const contact=select(varying(shape.w).lessThan(0),delta.smoothstep(-.12,0).mul(.52),delta.smoothstep(-.025,.04))
  // Vertical screen fraction of a one metre length at the parcel centre.
  // Normalised by viewport height so reduced tiers fade at the same range.
  const distance=cameraViewMatrix.mul(vec4(p.xyz,1)).z.negate().max(.01)
  const scale=cameraProjectionMatrix.element(1).y.mul(.5).div(distance)
  const close=varying(scale.smoothstep(.285,.438))
  const shade=wgslFn(`
fn sampleSpray(uv:vec2f,packed:f32,fade:f32,parcelData:vec4f,cosine:f32,lit:f32,detail:f32,behind:vec4f)->vec4f{
  let q=(uv*2.-1.)*select(1.,.82,parcelData.y==2.);
  let seed=parcelData.x*69.;
  let light=(packed%32.)/31.;
  let alpha=pow(floor(packed/32.)/63.,2.);
  let core=max(0.,1.-dot(q,q));
  let pixel=fwidth(q);
  if(fade*alpha<.0002 || (parcelData.y!=1. && core==0.)){discard;}
  var mask=core*core;
  let sunlit=clamp(.65*lit+.35*light,0.,1.);
  var tint=mix(vec3f(.33,.405,.456),vec3f(1.09,1.08,1.04),light*light);
  if(parcelData.y==0.){
    // Integrate an open highlight along the exposure segment.
    let width=max(.145,min(.65,pixel.x));
    let glint=1.-smoothstep(.0,width,abs(q.x+.19-.16*q.y));
    mask=glint*core*(.41+.55*smoothstep(-.8,.51,q.y));
    tint=vec3f(1.18,1.17,1.14)*(.53+.47*sunlit);
  }
  if(parcelData.y==1.){
    // v=1 is the leading end. Local coordinates travel with the parcel,
    // including the thread separation at the trailing edge.
    let warp=tuftNoise(vec2f(seed+q.y*2.7,q.x*1.7));
    let thread=q.x+.39*warp+.45*q.y*(parcelData.x-.5);
    let s=vec3f(2.1,5.3,13.7);
    let freq=fract(s*thread+seed+q.y*vec3f(.24,.18,.44));
    let bands=1.-smoothstep(vec3f(.14),vec3f(.58),s*pixel.x);
    let streak=dot((.25-abs(freq-.5))*bands,vec3f(.87,.72,.69));
    let fiber=tuftNoise(vec2f(18.*thread+seed,3.8*q.y+warp));
    let bundle=tuftNoise(vec2f(6.*thread-seed,1.8*q.y));
    let boundary=.41+.095*warp+.11*bundle+.13*parcelData.x+.24*streak;
    let aa=clamp(pixel.x*1.1,.008,.23);
    let margin=boundary-abs(thread)+.042*fiber;
    let edge=smoothstep(-aa,aa,margin)*(1.-smoothstep(.84,1.,abs(q.x)));
    let tail=smoothstep(-1.,-.53,q.y+.12*fiber);
    let front=1.-smoothstep(.66-aa,.67+aa,q.y+.76*thread*thread-.12*bundle);
    let net=.38+streak+.26*bundle+.22*fiber+.19*q.y;
    let strands=smoothstep(.04-aa,.08+aa,net);
    let optical=parcelData.w*clamp(net+.29,.04,1.45);
    let trans=exp(-optical);
    let rim=1.-smoothstep(.0,.105,abs(margin));
    mask=edge*tail*front*strands*min(1.,.51+net);
    if(mask<.0004){discard;}
    let shadow=exp(-.63*optical*clamp(.58+thread+.26*bundle,0.,1.));
    let scatter=tint*(.61+.56*shadow+.18*streak+.13*fiber);
    let glint=vec3f(1.12,1.09,1.02)*sunlit*(.35*rim+.37*trans);
    tint=mix(scatter,behind.rgb,.76*trans*behind.a)+glint;
    // Resolve a translucent film, aerated spine and pinching fibres within
    // this same release. The parcel silhouette and sort key stay fixed.
    if(detail>0.){
      let scale=detail*(1.-smoothstep(.17,.53,pixel.x));
      let neck=tuftNoise(vec2f(seed+thread*9.,q.y*5.7+fiber*.3));
      let phase=thread*6.4+.22*neck+seed;
      let strand=abs(fract(phase)-.5);
      let waist=.095+.068*neck+.055*bundle;
      let footprint=clamp(pixel.x*3.2,.015,.42);
      let yarn=1.-smoothstep(waist-footprint,waist+footprint,strand);
      let bead=length(vec2f(strand,fract(3.1*q.y+seed+floor(phase)*.31)-.5));
      let beads=(1.-smoothstep(.09-footprint,.18+footprint,bead))*(1.-smoothstep(.12,.4,footprint));
      let ligament=max(yarn,beads);
      let h=parcelData.z*max(.025,.18+.57*net+.31*neck+.28*bundle);
      let airDepth=max(0.,parcelData.w-8.*parcelData.z);
      let spine=smoothstep(.04,.44,margin+.14*neck);
      let depth=h*(16.+48.*airDepth)*(.26+1.34*ligament+1.28*spine);
      let clear=exp(-depth);
      let sheen=(.12+.55*ligament+.42*beads)*(.38+.62*sunlit);
      let refracted=mix(scatter,behind.rgb,.92*behind.a)+sheen*vec3f(.83,.94,1.);
      let coreLight=scatter*(.8+.21*ligament+.11*neck+.15*spine)+glint;
      tint=mix(tint,mix(coreLight,refracted,clear),scale);
      mask*=mix(1.,(.29+.71*(1.-clear))*(.75+.25*ligament+.14*spine),scale);
    }
  }
  if(parcelData.y==3.){
    let gleam=q-vec2f(-.19,.33);
    mask=core*(.09+.81*exp(-16.*dot(gleam,gleam)));
  }
  if(parcelData.y==2.){
    let u=q*1.9+vec2f(seed+parcelData.z*.32,-parcelData.z*.23);
    let curl=tuftNoise(u);
    let eddy=tuftNoise(u*2.7+curl);
    let cloud=max(0.,core+.29*curl+.16*eddy);
    mask=core*cloud*cloud*(1.+.38*eddy)*smoothstep(.33,.51,core);
    tint=mix(vec3f(.38,.435,.48),vec3f(.95,.94,.9),light);
    // Primary bow near the antisolar cone, broadened by the drop ensemble.
    let deviation=(vec3f(cosine)-vec3f(.741,.75,.759))*107.;
    tint+=.048*lit*light*exp(-deviation*deviation);
  }
  tint*=mix(vec3f(.77,.83,.88),vec3f(1.03,1.,.96),sunlit);
  return vec4f(tint,min(1.,fade*mask*alpha));
}
fn tuftNoise(p:vec2f)->f32{
  let i=floor(p);let f=smoothstep(vec2f(0),vec2f(1),fract(p));
  let j=vec4f(0,1,71,72)+dot(i,vec2f(1.,71.));
  let a=fract(j*.15237);
  let b=fract((a+.19)*(a+7.82)*41.4);
  return 2.*mix(mix(b.x,b.y,f.x),mix(b.z,b.w,f.x),f.y)-1.;
}`)
  function bind(depth,shadow,background){
    const gap=depth.sub(linearDepth()).mul(cameraFar)
    const fade=contact.mul(gap.div(varying(p.w).mul(1.96).add(.045)).smoothstep(0,1))
    material.fragmentNode=shade(uv(),varying(shape.w).abs(),fade,varying(parcelData),cameraPosition.sub(positionWorld).normalize().dot(vec3(-1.32,.82,.59).normalize()),shadow?varying(shadow(p.xyz)):1,close,
      background?background(uv(),varying(parcelData)):vec4(0))
    material.needsUpdate=true
    return ball
  }
  bind(viewportLinearDepth)
  configure.set(object,bind)
  material.transparent=true;material.depthWrite=false;material.side=DoubleSide;material.forceSinglePass=true
  ball.frustumCulled=false;ball.renderOrder=3
  object.add(ball)
  // Node for the host's rock material. Atlas coordinates are in world metres.
  function receiver(base){
    const x=positionWorld.x.sub(spill.centre-spill.width/2).div(cell).clamp(0,nx-1)
    const z=positionWorld.z.sub(spill.start).div(cell).clamp(0,pool-1)
    const c=textureLoad(atlas,ivec2(x.add(nx),z.add(river)))
    const wet=positionWorld.y.sub(spill.level).sub(c.x.clamp(0,1).mul(.55)).smoothstep(-.04,.12)
    // The projected energy belongs to the pool. Clamping off-grid rocks
    // to its first row would paint whole vertical bands up to the lip.
    const height=positionWorld.y.sub(spill.level)
    const receiverWeight=height.smoothstep(-.05,.27).oneMinus()
      .mul(positionWorld.z.sub(spill.start).smoothstep(-cell,cell))
      .mul(positionWorld.x.sub(spill.centre).abs().smoothstep(spill.width/2-cell,spill.width/2).oneMinus())
      .mul(positionWorld.z.sub(spill.start).smoothstep((pool-2)*cell,(pool-1)*cell).oneMinus())
    const irradiance=c.y.clamp(.4,2).sub(1).mul(.6).mul(receiverWeight).add(1)
    // Sample the local waterline on the approach, including the bow.
    const middle=x.sub(.5).max(0)
    const atlasSize=vec2(atlas.image.width,atlas.image.height)
    const at=row=>texture(atlas,vec2(middle,row).add(.5).div(atlasSize)).level(0)
    const lip=at(river-1).z
    const row=positionWorld.z.sub(lip).div(cell).add(river-1)
    const line=at(row.clamp(0,river-1)).y
    const band=row.smoothstep(-1,1).mul(row.smoothstep(river-1,river+1).oneMinus())
      .mul(positionWorld.x.sub(spill.centre).abs().smoothstep(spill.width/2-cell,spill.width/2).oneMinus())
      .mul(positionWorld.y.sub(line).smoothstep(.025,.114).oneMinus())
    return vec3(base).mul(wet.mul(.48).add(.52)).mul(irradiance).mul(band.mul(-.42).add(1))
  }
  return {object,atlas,receiver,clock,dispose(){
    for(const s of sheets)s.dispose()
    atlas.dispose();ball.geometry.dispose();material.dispose()
  }}
}
