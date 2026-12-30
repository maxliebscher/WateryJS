import {Group,DoubleSide,HalfFloatType,PlaneGeometry,InstancedBufferGeometry,Mesh} from 'three'
import {StorageTexture,NodeMaterial} from 'three/webgpu'
import {texture,vec2,textureLoad,vertexIndex,instanceIndex,positionLocal,positionWorld,cameraPosition,
  uv,select,screenUV,viewportLinearDepth,linearDepth,cameraFar,uniform,varying,ivec2,vec3,vec4,wgslFn} from 'three/tsl'
import {createWaterSheet} from './sheet.js'
import {strands} from './plunge-light.js'

const curtains=new WeakMap()
export function bindCurtain(object,depth,shadow,background){return curtains.get(object)(depth,shadow,background)}

const curtain=wgslFn(/* wgsl */`
fn curtain(q:vec2f,world:vec3f,eye:vec3f,shelf:vec2f,water:vec4f,coverage:f32,lit:f32,gap:f32,uv:vec2f,scene: texture_2d<f32>,film:f32)->vec4f{
  let family=ropes(q.x,q.y);
  // Width per launch metre at constant release time. A strip
  // spanning two different paths cannot keep its original thickness.
  let a=dpdx(q);let b=dpdy(q);
  let span=length(dpdx(world)*b.y-dpdy(world)*a.y)/max(1e-10,abs(a.x*b.y-b.x*a.y));
  let dilution=1./max(1.,span*.73);
  // Looking downstream, the upper film is seen across the rounded
  // crest. Suppress the reflected white underside at grazing angles.
  let upstream=smoothstep(.0,.48,eye.y-world.y)*smoothstep(.0,.64,world.z-eye.z);
  let clear=max(shelf.x,1.-smoothstep(.035+.12*upstream,.21+.16*upstream,water.z));
  let air=water.x*(1.-.988*clear);
  let age=water.z;
  let x=family.x;
  let warp=filament(vec2f(x*26.,q.y*25.));
  let fray=filament(vec2f(x*79.+.71*warp,q.y*52.)+.53*family.z+.65*warp);
  let fibre=filament(vec2f(x*187.+.92*fray,q.y*96.)+.39*fray);
  let fine=1.-smoothstep(.002,.008,fwidth(x));
  let relief=family.y+.27*fray+.17*fibre*fine+.21*warp;
  let stretch=smoothstep(.06,.68,age);
  let breakup=smoothstep(.05,.81,air);
  // A short secondary fall spans only a fraction of the release
  // history. Resolve its thin necks in the same coordinates, filtered
  // by their projected footprint before they become subpixel.
  let footprint=fwidth(q);
  let resolved=1.-smoothstep(.38,1.3,max(footprint.x*226.,footprint.y*310.));
  var split=0.;var neck=0.;
  if(shelf.y>0.){
    split=filament(vec2f(67.*q.x+.71*warp,29.*q.y)+.5*fray);
    let branch=filament(q*vec2f(116.,143.)+vec2f(.54*split+.42*warp,fray));
    neck=.73*branch+.51*resolved*filament(q*vec2f(226.,310.)+.61*branch);
  }
  let lace=shelf.y*(.32+.41*split+.21*warp)+.38*(1.-dilution);
  let mass=.79+relief-.55*breakup*stretch-lace;
  let aa=clamp(fwidth(mass),.022,.19);
  // Fine tears modulate transmission before they cut a hole through
  // a rope. Only a sustained deficit across the bundle opens a gap.
  let thread=.24+family.y+.19*warp+.11*family.z-lace;
  let opening=mix(1.,smoothstep(-aa-.06,aa+.08,max(mass,thread)),breakup);
  let rivulet=smoothstep(-.37,.13,split+.26*fray+.15*family.z+.55*neck);
  let mask=coverage*opening*mix(1.,rivulet,shelf.y)*smoothstep(.0,.081,gap);
  if(mask<.001){discard;}
  let depth=dilution*(1.-shelf.y*(.26-.47*neck))*mix(water.w,min(.021,water.w),clear)*clamp(1.+relief,.035,1.8);
  let trans=exp(-depth*(1.9+air*126.));
  let ridge=smoothstep(-.43,.68,relief);
  let light=clamp(.65*lit+.35*water.y,0.,1.);
  let sky=vec3f(.46,.555,.603)*(.69+.56*ridge);
  let sun=vec3f(.76,.625,.47)*light*(.32+.67*ridge+.23*family.z);
  // Roll off the peak before compositing. Preserve colour ratios and
  // leave room for the narrow specular reflection of the sun.
  let radiance=(sky+sun)*(1.-shelf.y*(.36-.13*split-.11*fibre*fine-.32*neck))*(.83+.24*fray+.16*fibre*fine);
  let peak=max(radiance.x,max(radiance.y,radiance.z));
  let excess=max(0.,peak-.61);
  let scatter=radiance*(1.-excess/peak*(1.-1./(1.+2.45*excess)));
  let dims=vec2f(textureDimensions(scene));
  let bend=vec2f(family.z+.49*fray,.31*fibre)*min(.021,.12*depth);
  let sample=vec2i(clamp((uv+bend)*dims,vec2f(0),dims-1.));
  var glass=vec3f(.039,.162,.126);
  if(film>.5){glass=mix(glass,textureLoad(scene,sample,0).rgb,.67);}
  let shine=pow(clamp(.5+.4*family.z+.21*fray,0.,1.),5.);
  let color=mix(scatter,glass,trans)+trans*(.16+.54*light)*shine*(1.-.78*clear);
  return vec4f(color,mask*(1.-(.54+.24*clear)*trans));
}
${strands}`)

const configure=new WeakMap(),basins=new WeakMap()
export function bindPool(object,shade){return basins.get(object)(shade)}
export function bindSpray(object,depth,shadow){return configure.get(object)(depth,shadow)}

const water=wgslFn(/* wgsl */`
fn water(head:f32,chart:vec4f,t:f32,gradient:vec3f,p:vec3f,eye:vec3f,data:vec4f,coverage:f32,film:f32)->vec4f{
  if(coverage<.01){discard;}
  let view=normalize(eye-p);
  let n=normalize(gradient);
  let footprint=max(length(dpdx(p)),length(dpdy(p)));
  // Outside the boil the grid already resolves the travelling ring
  // slopes. Add two crossing chop trains, attenuated downstream.
  let distance=max(0.,p.z-.83);
  let attenuation=1./(1.+distance*distance*.61);
  let phase=vec2f(18.*distance+5.*p.x-15.*t,31.*distance-12.*p.x-21.*t);
  let crossing=vec2f(ripple(p.xz*4.3-vec2f(.3,1.45)*t),ripple(p.zx*7.6-vec2f(2.7,-.5)*t));
  let chop=(.56*sin(phase+2.35*crossing)+.87*crossing)*attenuation;
  let calm=normalize(n+vec3f(.021*(chop.x-chop.y),0.,.045*chop.x+.025*chop.y));
  let frothy=smoothstep(.02,.30,data.x);
  if(head<.5 && film>.5 && data.x<=.02){return vec4f(calm.xz,0.,0.);}
  let churn=(1.-head)*smoothstep(.01,.48,data.w);
  let drift=1.-.84*churn;
  let first=p.xz+drift*chart.xy;
  let second=p.xz+drift*chart.zw;
  let blend=abs(2.*fract(t/mix(.5,1.4,head))-1.);
  let pattern=mix(textureBands(first),textureBands(second),blend);
  let detail=dot(pattern,vec3f(.52,.38,.32));
  // Stretch small capillary features with the two current charts. Keep
  // their phase continuous when one chart resets behind the other.
  let grain=mix(ripple(first*vec2f(42.,11.)+pattern.x),ripple(second*vec2f(42.,11.)+pattern.x),blend);
  // Advect crossing capillary wave trains with the same two charts.
  var cap=chop;
  if(head>.5){cap=mix(capillary(first,t,footprint),capillary(second,t,footprint),blend);}
  if(head>.5 && data.z>.02){
    let crosswave=vec2f(ripple(54.*p.xz+pattern.xy),ripple(39.*p.zx+pattern.zy));
    cap+=data.z*(crosswave+vec2f(pattern.z,-grain));
  }
  let rough=vec3f(pattern.x+grain*.32,pattern.y*.24,pattern.z);
  let micro=mix(calm,normalize(n+rough*(.095+.081*data.x)+
    vec3f(cap.x,0.,cap.y)*(.053+head*.12+head*data.z*.08)),max(head,frothy));
  let fresnel=.021+.979*pow(1.-min(1.,abs(dot(micro,view))),5.)*mix(1.,smoothstep(.0,.092,data.w),head);
  let r=reflect(-view,micro);
  let sky=mix(vec3f(.046,.089,.073),vec3f(.66,.83,.94),smoothstep(-.4,.65,r.y));
  let sun=pow(max(0.,dot(r,normalize(vec3f(-1.32,.82,.59)))),98.)*(1.-.8*data.z*head);
  let light=.34+.66*clamp(data.y,.72,1.22);
  // Rafts open as the transported age increases. Two correlated scales
  // of elongated voids break through the thinner perimeter first.
  let mature=smoothstep(.16,2.4,data.z);
  let mass=smoothstep(.02,1.38,data.x)*(.91-.37*mature);
  let voids=mix(whorl(first,t),whorl(second,t),blend);
  let holesField=pattern.x*.24+pattern.y*.19+grain*.14+pattern.z*.18+voids*.66;
  var bubbles=0.;
  if(head<.5){bubbles=mix(lacuna(first,t),lacuna(second,t),blend);}
  let edge=mass+holesField*(.48+.23*mature)+.35*bubbles;
  let raft=smoothstep(.23,.76,edge)*(.88+.12*pattern.z);
  let flecks=smoothstep(.23,.77,pattern.z+.33*grain-.28*pattern.x);
  let collapse=smoothstep(-.25,.18,pattern.y+.21*sin(13.*data.z+6.*grain));
  let rim=(1.-smoothstep(.02,.12,abs(edge-.36)))*smoothstep(-.4,.4,pattern.z+voids);
  var froth=smoothstep(.0,.11,mass)*min(1.,.29*rim+mix(raft,(.4+.6*collapse)*flecks,.24*(1.-raft)));
  var aerated=0.;
  if(head<.5 && churn>.001){
    let shift=vec2f(ripple(13.*p.xz+t*1.6),ripple(16.*p.zx-t*1.36));
    let local=p.xz+.035*shift;
    let rise=ripple(local*24.+shift*.37);
    let pockets=pores(local*27.,t,footprint*27.)+.58*pores(local.yx*65.,t,footprint*65.);
    aerated=churn*(.33*rise+.25*pockets+.14*shift.y);
    froth=mix(froth,clamp(.85+.26*rise+.25*pockets,0.,1.),churn);
  }
  let aeration=data.z*.89+min(.32,data.x*.38);
  let veil=pattern.z*.21+grain*.13+cap.y*.13;
  // A stagnation patch stays attached to the boulder while individual
  // bubbles pass through it. Keep a short decorrelation scale at walls.
  let pillow=mix(ripple(first*vec2f(36.,12.)+cap*.29),ripple(second*vec2f(36.,12.)+cap*.29),blend);
  let filmSkin=smoothstep(.004,.132,data.w);
  let runway=smoothstep(.21,1.19,aeration+veil+.32*pillow)*smoothstep(.08,.51,aeration)*filmSkin;
  let wash=head*data.z*(.5+.5*pattern.y)*smoothstep(.003,.036,data.w);
  let scattering=mix(froth,runway*(.58+.29*wash),head);
  let base=mix(vec3f(.005,.037,.039),vec3f(.033,.099,.063),head)*(.82+.41*detail);
  let mirror=.07+.85*smoothstep(-.38,.73,r.y);
  let reflection=sky*(.42+.58*smoothstep(-.05,.72,r.y+.4*pattern.x));
  let body=mix(base*light,mix(sky,reflection,head),min(1.,fresnel*.83+head*.089*mirror*mirror))+sun*light*(1.-head*.53);
  let foam=mix(vec3f(.38,.61,.66),vec3f(.94,.985,.99),smoothstep(.28,1.,light))*(.88+.12*detail);
  let pathDepth=max(.0,data.w)/max(.29,abs(dot(n,view)));
  let absorption=1.-exp(-2.95*pathDepth);
  let alpha=mix(.98,.085+.79*absorption+.56*scattering,head);
  if(film>.5){
    let boil=foam*(.86+aerated+(1.-churn)*(.19*bubbles+.12*cap.x)+.14*micro.z);
    return vec4f(micro.xz,boil.g,froth*coverage);
  }
  return vec4f(mix(body,foam,scattering),coverage*min(1.,alpha+fresnel));
}
// Smooth cavities of several diameters in the transported bubble layer.
fn pores(p:vec2f,t:f32,pixel:f32)->f32{
  let i=floor(p);
  let seed=fract(dot(i,vec2f(.32891,.71293)));
  let h=fract(vec3f(37.1,68.33,51.57)*seed*(seed+.451));
  let r=length(fract(p)-.5+.3*(h.xy-.5));
  let radius=(.11+.22*h.z)*(.8+.2*sin(t*9.+seed*43.));
  let aa=clamp(pixel,.025,.14);
  let d=r-radius;
  return (1.-smoothstep(.12,.49,pixel))*
    ((1.-smoothstep(.01,.055+aa,abs(d)))*.83-(1.-smoothstep(-aa,aa,d))*.84);
}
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
fn textureBands(q:vec2f)->vec3f{
  let a=ripple(q*5.);
  let b=ripple(q*19.+a*.9);
  return vec3f(a,b,ripple(q*71.+a+b));
}
fn ripple(q:vec2f)->f32{
  let i=floor(q);let f=smoothstep(vec2f(0),vec2f(1),fract(q));
  let x=fract((i.x+vec2f(0.,1.))*.12377);
  let y=fract((i.y+vec2f(0.,1.))*.3191);
  let v=fract((x.xyxy*(y.xxyy+18.47)+y.xxyy*(x.xyxy+18.47))*14.833);
  return 2.*mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y)-1.;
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
  function shadeSurface(mesh,head,chart,n,data,coverage){
    const m=mesh.material
    const color=film=>water(head,chart,clock,n,positionWorld,cameraPosition,data,coverage,film)
    m.fragmentNode=color(0)
    if(!head)basins.set(object,shade=>{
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
      shadeSurface(mesh,offset===0?1:0,varying(chart),varying(dv.cross(du).normalize()),varying(c),varying(p.w))
      mesh.renderOrder=1
      object.add(mesh)
      return
    }
    const x=vertexIndex.mod(nx),y=vertexIndex.div(nx).add(offset)
    const p=textureLoad(atlas,ivec2(x,y)),c=textureLoad(atlas,ivec2(x.add(nx),y))
    m.positionNode=p.xyz
    if(free){
      const label=varying(x.toFloat().mul(cell))
      const q=vec2(label.add(spill.centre-spill.width/2+cell*.5),clock.sub(varying(c.z)))
      function bind(depth,shadow,background){
        const gap=depth.sub(linearDepth()).mul(cameraFar)
        const shelf=varying(textureLoad(atlas,ivec2(x.add(2*nx),y)).xy)
        m.fragmentNode=curtain(q,positionWorld,cameraPosition,shelf,varying(c),varying(p.w),shadow?varying(shadow(p.xyz)):1,
          gap,screenUV,texture(background||atlas),background?1:0)
        m.needsUpdate=true
        return mesh
      }
      bind(viewportLinearDepth)
      curtains.set(object,bind)
      mesh.renderOrder=2
      object.add(mesh)
      return
    }
    const x0=x.convert('int'),y0=y.convert('int')
    const pos=(i,j)=>textureLoad(atlas,ivec2(i,j)).xyz
    const across=pos(x0.add(1).min(nx-1),y0).sub(pos(x0.sub(1).max(0),y0))
    const along=pos(x0,y0.add(1).min(offset+rows-1)).sub(pos(x0,y0.sub(1).max(offset)))
    const gradient=along.cross(across).add(vec3(0,1e-10,0)).normalize()
    const chart=varying(textureLoad(atlas,ivec2(x,y.add(river+pool+history))))
    shadeSurface(mesh,offset===0?1:0,chart,varying(gradient),varying(c),varying(p.w))
    mesh.renderOrder=1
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
  const shade=wgslFn(`
fn sampleSpray(uv:vec2f,packed:f32,fade:f32,parcelData:vec4f,cosine:f32,lit:f32)->vec4f{
  let q=(uv*2.-1.)*select(1.,.82,parcelData.y==2.);
  let seed=parcelData.x*69.;
  let light=(packed%32.)/31.;
  let alpha=pow(floor(packed/32.)/63.,2.);
  let core=max(0.,1.-dot(q,q));
  let pixel=fwidth(q);
  if(fade*alpha<.0002 || core==0.){discard;}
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
  function bind(depth,shadow){
    const gap=depth.sub(linearDepth()).mul(cameraFar)
    const fade=contact.mul(gap.div(varying(p.w).mul(1.96).add(.045)).smoothstep(0,1))
    material.fragmentNode=shade(uv(),varying(shape.w).abs(),fade,varying(parcelData),cameraPosition.sub(positionWorld).normalize().dot(vec3(-1.32,.82,.59).normalize()),shadow?varying(shadow(p.xyz)):1)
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
    const age=positionWorld.y.negate().add(spill.stage).max(0).mul(2/9.81).sqrt()
    const sample=at(age.mul(240).clamp(0,history-1).add(river+pool))
    const distance=sample.xyz.sub(positionWorld).length()
    const splash=distance.smoothstep(.04,.54).oneMinus().mul(sample.w.smoothstep(0,.35))
    // Same solar projection as the optical depth deposit. Blend out
    // of the four sampled slabs before reaching the upper river.
    const slope=vec2(.82/1.32,.59/1.32)
    const offset=positionWorld.x.sub(spill.centre-spill.width/2)
    const projected=vec2(height,positionWorld.z.sub(spill.start)).add(slope.mul(offset))
      .div(vec2(4,cell*pool).add(slope.mul(spill.width)))
    const grid=vec2(nx,pool)
    const coords=projected.mul(grid).clamp(vec2(.5),grid.sub(.5)).add(vec2(2*nx,0))
    const column=texture(atlas,coords.div(atlasSize)).level(0)
    const layer=height.mul(2).sub(.5)
    const light=layer.clamp(0,1).mix(column.x,column.y)
    const high=layer.sub(2).clamp(0,1).mix(column.z,column.w)
    const transmission=layer.sub(1).clamp(0,1).mix(light,high)
    const inside=projected.min(projected.oneMinus()).smoothstep(vec2(0),vec2(.06))
    const shade=height.smoothstep(1.38,1.98).oneMinus().mul(inside.x).mul(inside.y)
    const filtered=shade.mul(transmission.oneMinus()).mix(vec3(1),vec3(.21,.32,.39))
    return vec3(base).mul(filtered).mul(splash.mul(-.61).add(1)).mul(wet.mul(.48).add(.52)).mul(irradiance).mul(band.mul(-.42).add(1))
  }
  return {object,atlas,receiver,clock,dispose(){
    for(const s of sheets)s.dispose()
    atlas.dispose();ball.geometry.dispose();material.dispose()
  }}
}
