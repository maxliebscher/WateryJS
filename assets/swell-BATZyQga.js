const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.webgpu-H5aKrF68.js","./three.core-BkCwB-2w.js","./three.webgpu-JlT9n-Db.js","./three.tsl-BaY8kUiE.js","./three.tsl-DNG-aDn0.js"])))=>i.map(i=>d[i]);
import{Co as e,Dr as t,Fo as n,Fs as r,Ht as i,Is as a,Nn as o,Ps as s,Ts as c,Yr as l,Zr as u,et as d,jn as f,jr as p,li as m,lo as h}from"./three.core-BkCwB-2w.js";import{n as g}from"./microstructure-DpWbTdMt.js";import{a as _,i as v,n as y,r as ee}from"./ocean-WGFD7Sjf.js";import{n as b,r as te}from"./spectrum-JVvdy8RB.js";import{t as ne}from"./mirror-C4PViU1y.js";import{n as re}from"./dialect-D4WnydBN.js";import{a as x,i as ie,n as S}from"./ocean-shader-Dtctoi_U.js";import{t as C}from"./preload-helper-HclGiUj8.js";var w=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)};function ae(e=0){let n=new h(2,2,{type:c,generateMipmaps:!0,minFilter:p,magFilter:t,wrapS:m,wrapT:m});return n.texture.name=`Pack ice map`,n.texture.anisotropy=4,{level:e,target:n,uniforms:{packMap:n.texture,packRect:new a(0,0,0,0),packEdge:new a(0,-1,1e6,0),packState:new a(0,0,.4,.36)},dispose(){n.dispose()}}}function T(e,t,n){let r=e*-n.y+t*n.x;return e*n.x+t*n.y-n.z+n.w*(.6*Math.sin(r*.041+.7)+.3*Math.sin(r*.097+2.1)+.14*Math.sin(r*.23+4))}var E=(e,t,n,r)=>oe(T(e,t,n),r);function oe(e,t){let n=w(.35,.95,t.x),r=t.w*(1-.72*n);return r+(1-r)*Math.exp(-Math.max(0,e)/(70-32*n))}var D=Array.from({length:3},(e,t)=>[`burstA`+t,`burstB`+t]).flat(),se=`
fn seaBurst(p:vec2f,a:vec4f,b:vec4f)->vec4f{
  let d:vec2f=p-a.xy;
  let r:f32=max(.01,length(d));
  let s:f32=a.z;
  let u:f32=r-b.x*s;
  var w:f32=.62*b.y;
  if(u<0.){w=b.y*(1.3+.045*s);}
  let k:f32=6.2831853/b.y;
  let thin:f32=b.w*a.w/sqrt(1.+r/b.y)*exp(-u*u/(w*w));
  let o:f32=clamp(r/(.9*b.y),0.,1.);
  let wave:f32=thin*o*o*(3.-2.*o);
  let swell:f32=thin*6.*o*(1.-o)/(.9*b.y)-.5*wave/(b.y+r);
  let crest:f32=cos(k*u);
  let reach:f32=.42*b.y;
  let dome:f32=-a.w*1.5*exp(-.5*s)*sin(1.45*s)*exp(-r*r/(reach*reach));
  let slope:f32=swell*crest+wave*(-2.*u/(w*w)*crest-k*sin(k*u))-2.*r/(reach*reach)*dome;
  let collar:f32=b.z*(1.-exp(-.42*s));
  let disc:f32=(1.-smoothstep(.35*collar,collar+.01,r))*smoothstep(.0,.5,s)*exp(-s*.034);
  let ring:f32=exp(-u*u/(w*w))*max(.0,crest)*exp(-.3*s)*min(1.,.3*a.w);
  return vec4f(wave*crest+dome,slope*d.x/r,slope*d.y/r,max(disc,ring)*step(.0001,a.w));
}`,O=D.filter((e,t)=>t%2==0).map((e,t)=>`seaBurst(p,${e},burstB${t})`).join(`+`),ce=se+`
fn seaBursts(p:vec2f,${D.map(e=>e+`:vec4f`).join(`,`)})->vec4f{return ${O};}
`,k=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)};function A(e,t,n,r,i={}){let a=e-n.x,o=t-n.y,s=Math.max(.01,Math.hypot(a,o)),c=n.z,l=s-r.x*c,u=l<0?r.y*(1.3+.045*c):.62*r.y,d=6.2831853/r.y,f=Math.exp(-l*l/(u*u)),p=Math.cos(d*l),m=r.w*n.w/Math.sqrt(1+s/r.y)*f,h=Math.min(1,s/(.9*r.y)),g=m*h*h*(3-2*h),_=m*6*h*(1-h)/(.9*r.y)-.5*g/(r.y+s),v=.42*r.y,y=-n.w*1.5*Math.exp(-.5*c)*Math.sin(1.45*c)*Math.exp(-s*s/(v*v)),ee=_*p+g*(-2*l/(u*u)*p-d*Math.sin(d*l))-2*s/(v*v)*y,b=r.z*(1-Math.exp(-.42*c));return i.height=g*p+y,i.dx=ee*a/s,i.dz=ee*o/s,i.foam=n.w>1e-4?Math.max((1-k(.35*b,b+.01,s))*k(0,.5,c)*Math.exp(-c*.034),f*Math.max(0,p)*Math.exp(-.3*c)*Math.min(1,.3*n.w)):0,i}var j=100;function le(e){let t=[],n=[],r={};function i({x:e=0,z:n=0,at:r=0,height:i=2,length:a=40,speed:o=9,foam:s=45}={}){if(![e,n,r,i,a,o,s].every(Number.isFinite)||i<0||i>20||a<=0||o<=0||s<0)throw RangeError(`Invalid sea burst`);let c={x:e,z:n,at:r,height:i,length:a,speed:o,foam:s};return t.push(c),t.sort((e,t)=>t.at-e.at),()=>{let e=t.indexOf(c);e>=0&&t.splice(e,1)}}function a(r,i=0,a=0){n.length=0;for(let e of t)n.length<3&&r>=e.at&&r<e.at+j&&n.push(e);for(let t=0;t<3;t++){let o=n[t],[s,c]=e[t];if(!o){s.set(0,0,0,0),c.set(1,1,0,0);continue}let l=r-o.at;s.set(o.x-i,o.z-a,l,o.height),c.set(o.speed,o.length,o.foam,k(0,2.4,l)*Math.exp(-l*.028)*(1-k(.8*j,j,l)))}}function o(t,i,a){a.height=a.dx=a.dz=a.foam=0;for(let o=0;o<n.length;o++)A(t,i,...e[o],r),a.height+=r.height,a.dx+=r.dx,a.dz+=r.dz,a.foam+=r.foam;return a}return{add:i,update:a,sample:o,clear(){t.length=n.length=0},get live(){return n.length}}}var M=[`packEdge`,`packState`],ue=[`packRect`],de=`
fn packIn(p:vec2f,edge:vec4f)->f32{
  let s:f32=dot(p,vec2f(-edge.y,edge.x));
  return dot(p,edge.xy)-edge.z+edge.w*(.6*sin(s*.041+.7)+.3*sin(s*.097+2.1)+.14*sin(s*.23+4.));
}
// Long swell runs far into the ice, wind sea a few metres, ripples not at all.
fn packDamp(p:vec2f,edge:vec4f,state:vec4f)->vec3f{
  let d:f32=max(.0,packIn(p,edge));
  let solid:f32=smoothstep(.35,.95,state.x);
  let low:f32=state.w*(1.-.72*solid);
  return vec3f(low+(1.-low)*exp(-d/(70.-32.*solid)),.02+.98*exp(-d/9.),.02+.98*exp(-d/4.));
}`,N=`
fn packAt(p:vec2f,lod:f32,rect:vec4f,TEX(packMap))->vec4f{
  let a:vec4f=SAMPLE(packMap,(p-rect.xy)*rect.zw+vec2f(.5),lod);
  return vec4f(a.x*8.-5.,a.y*4.,a.z,a.w);
}
fn packHash(p:vec2f)->vec2f{
  let q:vec2f=vec2f(dot(p,vec2f(127.1,311.7)),dot(p,vec2f(269.5,183.3)));
  return fract(sin(q)*43758.5453);
}
// Distance to the nearest and to the second cell wall, and a cell number.
fn packCells(p:vec2f)->vec3f{
  let base:vec2f=floor(p);
  var near:f32=9.;
  var next:f32=9.;
  var id:f32=.0;
  for(var j:i32=-1;j<2;j=j+1){for(var i:i32=-1;i<2;i=i+1){
    let cell:vec2f=base+vec2f(f32(i),f32(j));
    let h:vec2f=packHash(cell);
    let d:f32=length(cell+.15+.7*h-p);
    if(d<near){next=near;near=d;id=h.x;}
    else if(d<next){next=d;}
  }}
  return vec3f(near,next-near,id);
}`,fe=`
  let packUv:vec2f=abs((labelXZ-packRect.xy)*packRect.zw);
  let packFar:f32=step(.5,max(packUv.x,packUv.y));
  let damp:vec3f=packDamp(labelXZ,packEdge,packState);
  let packDeep:f32=packIn(labelXZ,packEdge);
  let packFoot:vec2f=fwidth(labelXZ);
  let packLod:f32=log2(max(1.,max(packFoot.x,packFoot.y)*abs(packRect.z)*2048.));
  let floe:vec4f=packAt(labelXZ,packLod,packRect,TEXARG(packMap));
  if(packFar<.5 && floe.x>1.9){discard;}`,P=`
    let skylight:vec3f=volume.rgb*vec3f(3.2,3.5,2.9)*(.75+.5*film.b)*(1.-.72*smoothstep(.2,.8,packState.x));
    inside=inside+skylight*smoothstep(-30.,4.,packDeep);`,F=`
  var glaze:f32=.0;
  let plainSea:vec3f=foam;
  if(packDeep>-22.){
    let amb:vec3f=horizon.rgb*vec3f(.14,.34,.30)+zenith.rgb*vec3f(.8,.95,.95);
    let key:vec3f=light.rgb*sun.w;
    let sunUp:f32=max(.0,sun.y);
    let flatLight:vec3f=amb+key*(.35*sunUp+.65*sunUp*face);
    // Sides of the floes mirrored in the calm water.
    let toward:vec2f=mirror.xz;
    var image:f32=.0;
    var shade:f32=.0;
    var reach:f32=.28;
    for(var i:i32=0;i<5;i=i+1){
      let q:vec4f=packAt(labelXZ+toward*reach,packLod,packRect,TEXARG(packMap));
      image=max(image,smoothstep(-.15,.2,q.x)*(1.-smoothstep(.75,1.25,mirror.y*reach/max(.05,packState.z))));
      reach=reach*2.1;
    }
    // Low sun: the rim throws its shadow over the lead.
    let slant:vec2f=sun.xz/max(.17,sun.y)*packState.z;
    // Small pieces throw none worth the name.
    var away:f32=.3;
    for(var i:i32=0;i<3;i=i+1){
      let q:vec4f=packAt(labelXZ+slant*away,packLod,packRect,TEXARG(packMap));
      shade=max(shade,(1.1-.67*away)*smoothstep(-.4,.4,q.x)*smoothstep(.6,.9,q.y));
      away=away+.3;
    }
    // The submerged foot, found by walking down the refracted ray.
    let into:vec3f=refract(ray,normalize(mix(vec3f(.0,1.,.0),normal,.3)),.75);
    let lean:vec2f=into.xz/max(.25,-into.y);
    var foot:vec3f=vec3f(.0);
    var seen:f32=.0;
    var depth:f32=.12;
    for(var i:i32=0;i<6;i=i+1){
      let q:vec4f=packAt(labelXZ+lean*depth,packLod,packRect,TEXARG(packMap));
      let ledge:f32=(.30+.42*q.y)*smoothstep(.0,.34,depth)*(1.-smoothstep(.30*q.y+.2,1.05*q.y+.21,depth));
      // Deeper parts blur: the light that shows them has scattered on the way.
      let blur:f32=.06+.5*pitch+.34*depth;
      let hit:f32=smoothstep(-blur,blur,q.x+ledge)*(1.-seen)*
        max(smoothstep(.6,.9,q.y),1.-smoothstep(.14,.34,depth));
      let path:f32=depth*(1.+length(lean));
      let through:vec3f=exp(-vec3f(1.5,.30,.17)*path);
      // Bright where the shelf is shallow, deep blue-green further down.
      foot=foot+hit*through*mix(vec3f(.10,.66,.74),vec3f(.04,.50,.70),smoothstep(.2,1.1,depth))*(.82+.36*film.b)*mix(.62,1.08,q.z);
      seen=seen+hit;
      depth=depth*1.62;
    }
    // Wavelets facing the light carry it into the water, the others stay dark.
    let chop:f32=clamp(.5+2.6*dot(normal.xz,sun.xz)+.9*(film.b-.5),.0,1.);
    let deepBlue:vec3f=volume.rgb*mix(vec3f(.24,.58,.96),vec3f(.62,1.35,1.75),chop)*(.55+.45*diffuse);
    let calmSea:f32=smoothstep(-8.,14.,packDeep);
    var body:vec3f=mix(underwater,deepBlue,calmSea);
    body=mix(body,foot*vec3f(.40,1.08,1.36)*(.10+dot(flatLight,vec3f(.35,.4,.25))),seen)*(1.-.45*shade*(1.-.5*seen));
    let iceWall:vec3f=vec3f(.24,.86,1.02)*(.08+dot(flatLight,vec3f(.35,.4,.25)));
    // Only the water towards the sun carries the warm sky, the rest its blue.
    let sunward:f32=smoothstep(.80,.995,dot(normalize(toward+vec2f(.00001,.0)),normalize(sun.xz+vec2f(.00001,.0))))*(1.-smoothstep(.16,.5,mirror.y));
    let cool:vec3f=dot(reflected,vec3f(.3,.45,.25))*vec3f(.16,.62,1.30);
    let sheen:vec3f=mix(cool,reflected,sunward);
    var top:vec3f=sheen+light.rgb*(specular*visibility*direct*mix(.12,1.,sunward))*(1.-image)*(1.-shade);
    top=mix(top,iceWall,image*.92);
    foam=mix(mix(body,top,clamp(fresnel,.0,1.)),bubbles,air);

    // The surface freezes: first a dull skin of grease ice near the rims and in
    // narrow leads, then thin dark ice, then grey, at last snow.
    let blot:vec4f=SAMPLE(grain,labelXZ*.011+vec2f(.31,.17),max(.0,log2(pitch*2.8)));
    let fine:vec4f=SAMPLE(grain,labelXZ*vec2f(.21,.083),max(.0,log2(max(.001,pitch*54.))));
    let late:f32=.16+.34*smoothstep(.30,.70,blot.b)+.26*smoothstep(.3,4.6,-floe.x);
    var grown:f32=clamp((packState.x-late)/(1.-late),.0,1.)*smoothstep(-3.-9.*packState.x,3.,packDeep+6.*(blot.r-.5));
    // Thawing ice breaks into plates along new cracks that keep widening.
    let cells:vec3f=packCells(labelXZ*.21+(fine.xy-vec2f(.5))*.16);
    let width:f32=packState.y*(1.-packState.x)*(.34+.9*cells.z);
    let plates:f32=smoothstep(width,width+.03+.5*pitch,cells.y+.0001);
    grown=grown*mix(1.,plates,step(.001,width));
    glaze=smoothstep(.0,.05,grown);
    let grease:vec3f=mix(foam,flatLight*vec3f(.115,.165,.215),.55+.35*fine.b);
    let finger:f32=smoothstep(.46,.56,blot.g+.22*(fine.r-.5));
    let nilas:vec3f=mix(flatLight*mix(vec3f(.085,.145,.21),vec3f(.17,.25,.33),finger),sheen,.42*clamp(fresnel,.0,1.));
    let grey:vec3f=flatLight*mix(vec3f(.34,.47,.57),vec3f(.55,.67,.75),fine.b);
    let snow:vec3f=flatLight*vec3f(.80,.87,.94)*(.90+.16*blot.b+.10*fine.b);
    var skin:vec3f=mix(grease,nilas,smoothstep(.10,.30,grown));
    skin=mix(skin,grey,smoothstep(.42,.68,grown+.16*(fine.b-.5)));
    skin=mix(skin,snow,smoothstep(.70,.95,grown+.22*(blot.b-.5)));
    skin=mix(skin,skin*vec3f(.46,.60,.74),shade*.8);
    // The first thin skin is clear: the foot stays visible through it.
    foam=mix(foam,skin,glaze*(1.-.75*min(1.,seen)*(1.-smoothstep(.2,.5,grown))));

    // White water where the swell laps at a rim or runs over it.
    let lap:f32=smoothstep(.19,.75,damp.x*.55+damp.y)*(1.-glaze);
    // What ran up the rim drains back in ragged patches.
    let strand:vec4f=SAMPLE(grain,labelXZ*.17+vec2f(.013,-.021)*time.x,max(.0,log2(max(.001,pitch*44.))));
    let run:f32=smoothstep(.42,.64,strand.b*.7+strand.a*.3);
    let torn:f32=smoothstep(.30,.78,film.b*.6+wisps.b*.6+.10*film.a);
    // Small pieces duck under instead: hardly any foam.
    let wash:f32=clamp(smoothstep(-.42,.05,floe.x)*torn*.95+smoothstep(.0,.2,floe.x)*(.30+.6*run)+.42*run*smoothstep(-.8,.0,floe.x),.0,1.)*lap*mix(.16,1.,smoothstep(.6,.9,floe.y));
    let milk:vec3f=dot(bubbles,vec3f(.3,.5,.2))*vec3f(.97,1.01,1.07);
    foam=mix(foam,milk,wash*(1.-packFar));
    // Beyond the modelled floes the map alone carries the pattern.
    let plain:vec3f=flatLight*vec3f(.80,.87,.94)*(.86+.18*blot.b+.10*floe.z);
    foam=mix(foam,plain,packFar*smoothstep(-.2,.2,floe.x)*smoothstep(-1.,3.,packDeep));
    // The map ends a little way out: hand over to the open sea before that.
    foam=mix(plainSea,foam,smoothstep(-22.,-13.,packDeep));
  }`,I=[`gauge`,`eye`,`span`,`anchor`,`fine`];[...I];var L=[`eye`,`sun`,`light`,`horizon`,`zenith`,`volume`,`time`],R=[...I,...L.filter(e=>e!==`eye`),`look`],pe=[`clipX`,`clipY`,`clipW`,`pane`],me=(e,t)=>{let n=[...I,...e?D:[],...t?M:[]];return{surface:n,line:[...n,`lens`,`cell`],shade:[...n,...R.slice(I.length),...e?pe:[],...t?ue:[]],sky:L}},z=e=>e.map(e=>e+`:vec4f`).join(`,`);function he(e=!1,t=!1){let n=me(e,t),r=(t,n=``)=>e?t:n,i=(e,n=``)=>t?e:n,a=i(`*damp.x`),o=i(`*damp.y`),s=i(`*damp.z`),c=e=>(e.wgsl=e.wgsl.replaceAll(`$DEPTH`,`behindZ: texture_depth_2d`).replaceAll(`$FETCH`,`textureLoad(behindZ,vec2i(clamp(uv,vec2f(0.),vec2f(.9999))*vec2f(textureDimensions(behindZ))),0)`),e.glsl=e.glsl.replaceAll(`$DEPTH`,`highp sampler2D behindZ`).replaceAll(`$FETCH`,`textureLod(behindZ,uv,0.).r`),e),l=r(ce)+i(de),u=`
fn seaPoint(p:vec3f,${z(n.surface)},TEX(tiles))->vec4f{
  let labelXZ:vec2f=p.xz+gauge.xy;
  let toPoint:vec3f=vec3f(labelXZ.x,gauge.z,labelXZ.y)-eye.xyz;
  let pitch:f32=max(.52*p.y,.73*length(toPoint)*eye.w);
  let a:vec2f=seaCoord(labelXZ,span.x,anchor.xy,gauge.w);
  let b:vec2f=seaCoord(labelXZ,span.y,anchor.zw,gauge.w);
  let c:vec2f=seaCoord(labelXZ,span.z,fine.xy,gauge.w);
  let u:vec3f=seaTile(a,0,seaLod(pitch,span.x,gauge.w),TEXARG(tiles)).xyz;
  let v:vec3f=seaTile(b,1,seaLod(pitch,span.y,gauge.w),TEXARG(tiles)).xyz;
  let w:vec3f=seaTile(c,2,seaLod(pitch,span.z,gauge.w),TEXARG(tiles)).xyz;
${i(`  let damp:vec3f=packDamp(labelXZ,packEdge,packState);
`)}  let point:vec3f=vec3f(labelXZ.x,gauge.z,labelXZ.y)+u${a}+v${o}+w${s}${r(`+vec3f(0.,seaBursts(labelXZ,`+D+`).x,0.)`)};
  return vec4f(point,pitch);
}`,d=n.surface.join(`,`),f=ie(`
fn oceanVertex(p:vec3f,${z(n.surface)},TEX(tiles))->vec4f{
  return seaPoint(p,${d},TEXARG(tiles));
}`,S+l+u),p=ie(`
fn seaSensor(dir:vec3f,${z(n.line)},TEX(tiles))->f32{
  let forward:f32=max(.02,dot(lens.xyz,dir));
  let sensor:vec3f=eye.xyz+dir*(lens.w/forward);
  if(abs(sensor.y-gauge.z)>cell.y || forward<.035){return (sensor.y-gauge.z)*forward;}
  var at:vec2f=sensor.xz-gauge.xy;
  var height:f32=gauge.z;
  var closest:f32=1e10;
  for(var i:i32=0;i<5;i=i+1){
    let node:vec2f=at/cell.x;
    let fraction:vec2f=fract(node);
    var base:vec2f=floor(node)*cell.x;
    var size:f32=cell.x;
    if(fraction.x+fraction.y>1.){
      base=base+vec2f(size);size=-size;
    }
    let p:vec3f=seaPoint(vec3f(base.x,cell.x,base.y),${d},TEXARG(tiles)).xyz;
    let a:vec3f=seaPoint(vec3f(base.x+size,cell.x,base.y),${d},TEXARG(tiles)).xyz-p;
    let b:vec3f=seaPoint(vec3f(base.x,cell.x,base.y+size),${d},TEXARG(tiles)).xyz-p;
    let det:f32=a.x*b.z-a.z*b.x;
    let offsetXZ:vec2f=sensor.xz-p.xz;
    if(abs(det)<.00001*size*size){break;}
    let w:vec2f=vec2f(b.z*offsetXZ.x-b.x*offsetXZ.y,a.x*offsetXZ.y-a.z*offsetXZ.x)/det;
    let bounded:vec2f=max(w,vec2f(.0));
    let uv:vec2f=bounded/max(1.,bounded.x+bounded.y);
    let distanceToFace:f32=length(offsetXZ-uv.x*a.xz-uv.y*b.xz);
    if(distanceToFace<closest){
      closest=distanceToFace;
      height=p.y+uv.x*a.y+uv.y*b.y;
    }
    if(closest<.00005){break;}
    at=base+size*uv+offsetXZ-a.xz*uv.x-b.xz*uv.y;
  }
  return (sensor.y-height)*forward;
}`,S+l+u),m=re(`
fn openSky(direction:vec3f,clearance:f32,${z(L)})->vec4f{
  let ray:vec3f=normalize(direction);
  let colour:vec3f=seaSky(ray,sun,light,horizon,zenith);
  let mu:f32=clamp(dot(ray,sun.xyz),.0,1.);
  let disc:f32=smoothstep(.999964,.999989,mu)*12.+.37*pow(mu,720.);
  let sky:vec3f=colour+light.xyz*disc*sun.w;
  let dim:f32=exp(-max(.0,-time.z)*.091);
  let depths:vec3f=volume.rgb*dim*(.65+.65*max(.0,ray.y)+.79*mu*mu);
  let under:f32=1.-smoothstep(-.00058,.00058,clearance);
  return vec4f(mix(sky,depths,under),1.);
}`,x),h=S+x+l+r(B)+i(N)+`
fn seaReflect(mu:f32)->f32{
  let k:f32=1.-clamp(mu,.0,1.);
  return .02037+.97963*k*k*k*k*k;
}
fn seaMicro(b:vec2f,st:f32,d:f32,TEX(grain))->vec4f{
  let a:vec2f=b+vec2f(-.032,.016)*st;
  let g:vec4f=SAMPLE(grain,a*.625,max(.0,log2(max(.001,d*160.))));
  return g;
}
fn seaTransport(ray:vec3f,leg:f32,rgb:vec3f,depth:f32,volume:vec4f,sun:vec4f)->vec3f{
  let through:vec3f=exp(-vec3f(.42,.179,.125)*leg*volume.w);
  let mu:f32=max(.0,dot(ray,sun.xyz));
  let source:vec3f=volume.rgb*(.65+.65*max(.0,ray.y)+.79*mu*mu)*exp(-depth*.091);
  return mix(source,rgb,through);
}
`;return{vertex:f,line:p,sky:m,shade:c(ie(`
fn oceanPixel(pos:vec3f,labelXZ:vec2f,side:f32,${z(n.shade)},TEX(tiles),TEX(grain)${r(`,TEX(mirrorMap),TEX(behind),$DEPTH`)}${i(`,TEX(packMap)`)})->vec4f{${i(fe)}
  let delta:vec3f=pos-eye.xyz;
  let dist:f32=max(.001,length(delta));
  let ray:vec3f=delta/dist;
  // A pixel covers 1/sin(elevation) times its width along the view. Waves
  // shorter than that footprint belong in the roughness, not in the normal.
  let pitch:f32=eye.w*dist*max(.82,pow(max(.016,abs(ray.y)),-.8));
  // Ripples that span many pixels cannot sparkle: keep them at the lens, and
  // keep the broken window seen from below.
  let calm:f32=look.x*smoothstep(.0015,.006,pitch)*step(.0,side);
  let a:vec2f=seaCoord(labelXZ,span.x,anchor.xy,gauge.w);
  let b:vec2f=seaCoord(labelXZ,span.y,anchor.zw,gauge.w);
  let c:vec2f=seaCoord(labelXZ,span.z,fine.xy,gauge.w);
  let k0:f32=seaLod(pitch,span.x,gauge.w);
  let k1:f32=seaLod(pitch,span.y,gauge.w);
  let k2:f32=seaLod(pitch,span.z,gauge.w);
  let h0:vec4f=seaTile(a,0,k0,TEXARG(tiles))${a};
  let h1:vec4f=seaTile(b,1,k1,TEXARG(tiles))${o};
  let h2:vec4f=seaTile(c,2,k2,TEXARG(tiles))${s};
  let grad0:vec4f=seaTile(a,3,k0,TEXARG(tiles))${a};
  let grad1:vec4f=seaTile(b,4,k1,TEXARG(tiles))${o};
  let ripple:vec4f=seaTile(c,5,k2,TEXARG(tiles))${s};
  let grad2:vec4f=ripple*(1.-.6*calm);
  let m0:vec4f=seaTile(a,6,k0,TEXARG(tiles))${a}${o};
  let m1:vec4f=seaTile(b,7,k1,TEXARG(tiles))${o}${o};
  let m2:vec4f=seaTile(c,8,k2,TEXARG(tiles))${s}${s};
  ${r(`let hit:vec4f=seaBursts(labelXZ,`+D+`);`)}
  let jac:vec4f=grad0+grad1+grad2${r(`+vec4f(hit.yz,0.,0.)`)};
  let xz:f32=h0.w+h1.w+h2.w*(1.-.6*calm);
  let det:f32=(1.+jac.z)*(1.+jac.w)-xz*xz;
  let lost:f32=max(.0,m0.z+m1.z+m2.z-dot(grad0.xy,grad0.xy)-dot(grad1.xy,grad1.xy)-dot(grad2.xy,grad2.xy));
  let st:vec2f=labelXZ+fine.zw;
  let film:vec4f=seaMicro(st,time.x,pitch,TEXARG(grain));
  let micro:vec2f=(film.xy-vec2f(.5))*.145*light.w*(1.-.75*calm)*(1.-smoothstep(.012,.14,pitch))${i(`*max(.55,damp.z)`)};
  // Complete Lagrangian tangents include both derivatives of horizontal
  // displacement. Use filtered slope variance only for unresolved waves.
  let tx:vec3f=vec3f(1.+jac.z,jac.x+micro.x,xz);
  let tz:vec3f=vec3f(xz,jac.y+micro.y,1.+jac.w);
  let n0:vec3f=normalize(cross(tz,tx)+vec3f(.0,.0001,.0));
  var normal:vec3f=n0;
  // Above water a shading normal that leans away from the eye belongs to a
  // crest seen edge-on. Turn it only as far as that edge: a flipped normal
  // looks straight at the bright sky and draws a dashed line along the mesh.
  let away:f32=dot(normal,ray);
  if(side<.0){if(away>.0){normal=-normal;}}
  else{if(away>-.02){normal=normalize(normal-ray*(away+.02));}}
  let mu:f32=clamp(dot(normal,-ray),.0,1.);
  let peak:f32=smoothstep(.28,.65,1.-det)*smoothstep(-.12,.52,pos.y-gauge.z);
  let coverage:f32=m0.x+.56*m1.x+.24*m2.x;
  let age:f32=(m0.y+.56*m1.y+.24*m2.y)/max(.006,coverage);
  let shift:vec2f=st+vec2f(-.20,.04)*time.x;
  let wisps:vec4f=SAMPLE(grain,shift*vec2f(.125,.375)+.035*micro,max(.0,log2(max(.001,pitch*65.))));
  let lace:f32=clamp(.65+.88*(wisps.b-.5)+.74*(film.b-.5)+.54*(film.a-.5),.03,1.22);
  let recent:f32=max(peak*.91,coverage*(.96-.19*smoothstep(.12,2.4,age)));
  let patches:f32=smoothstep(.25,.98,recent*lace+.18*recent);
  ${r(`var`,`let`)} white:f32=mix(patches,.64*recent,smoothstep(.13,1.54,pitch));
  ${r(`let collar:f32=smoothstep(.16,.95,hit.w*(.12+1.25*lace));
  white=max(white,.9*collar);
  let air:f32=clamp(white+.16*coverage+.3*hit.w,0.,1.);`,`let air:f32=clamp(white+.16*coverage,.0,1.);`)}
  if(time.y>.5){
    if(time.y<1.5){return vec4f(vec3f(.5)+vec3f(h0.y*.38,h1.y*2.7,h2.y*13.),1.);}
    if(time.y<2.5){return vec4f(clamp(1.-det,.0,1.),clamp(.4*det,.0,1.),peak,1.);}
    if(time.y<3.5){return vec4f(vec3f(k0,k1,k2)/7.,1.);}
    if(time.y<4.5){return vec4f(coverage,age*.47,peak,1.);}
    return vec4f(.5*n0+vec3f(.5),1.);
  }
  let mirror:vec3f=reflect(ray,normal);
  let direct:f32=sun.w*smoothstep(.0,.21,sun.y);
  if(side<.0){
    let escape:f32=1.-1.776889*(1.-mu*mu);
    let soften:f32=.041+.55*sqrt(lost+.004);
    let window:f32=smoothstep(-soften,soften,escape);
    let outRay:vec3f=refract(ray,normal,1.333);
    let transmit:f32=window*(1.-seaReflect(sqrt(max(.0,escape))));
    let sunshine:f32=pow(max(.0,dot(outRay,sun.xyz)),900.)*direct;
    let above:vec3f=seaSky(outRay,sun,light,horizon,zenith)+light.xyz*sunshine;
    let shafts:f32=pow(max(.0,dot(ray,sun.xyz)),6.)*(.46+.45*wisps.b+.23*film.b);
    let lower:vec3f=volume.rgb*(.52+.57*max(.0,mirror.y)+.42*max(.0,dot(mirror,sun.xyz))+air+1.3*shafts);
    ${i(`var`,`let`)} inside:vec3f=mix(mix(lower,above,transmit),horizon.rgb*(.44+.19*film.b),air*.78);${i(P)}
    return vec4f(seaTransport(ray,dist,inside,max(.0,-time.z),volume,sun),1.);
  }
  let face:f32=clamp(dot(normal,sun.xyz),.0,1.);
  let diffuse:f32=.35+.65*face;
  let height:f32=clamp((pos.y-gauge.z)*span.w,-1.,2.);
  let litCrest:f32=smoothstep(.17,1.37,height)*(.4+.6*smoothstep(-.39,.45,dot(ray,sun.xyz)));
  let froth:f32=min(1.,.51*air+.31*max(.0,1.-det));
  let underwater:vec3f=volume.rgb*(.52+.51*diffuse+.15*height)+vec3f(.011,.074,.069)${i(`*vec3f(.6,.62,1.15)`)}*litCrest*direct+
      vec3f(.043,.144,.147)*froth;
  ${r(`var`,`let`)} reflected:vec3f=seaSky(mirror,sun,light,horizon,zenith);
  let slopeVar:f32=.00037+.00051*light.w*(1.+smoothstep(.012,.14,pitch))+.54*lost;
  let fresnel:f32=seaReflect(sqrt(mu*mu+slopeVar*(1.+3.*calm)))*(1.-.53*sqrt(slopeVar));
  ${r(`var open:f32=1.;
  if(pane.w>.5){
    // Where the mirrored ray lands depends on the distance of what it hits.
    // Banks stand far away: take the reach that grows with the view.
    let reachOut:f32=14.+.75*dist;
    let spot:vec3f=pos+mirror*reachOut;
    let at:vec2f=seaPane(vec3f(spot.x,2.*gauge.z-spot.y,spot.z),clipX,clipY,clipW,pane);
    // The mirrored camera stands upside down.
    let st:vec2f=vec2f(at.x,1.-at.y);
    let blur:f32=clamp(log2(1.+sqrt(slopeVar)*420.*reachOut/(reachOut+dist))-1.6,0.,5.);
    let seen:vec4f=SAMPLE(mirrorMap,st,blur);
    let edge:f32=smoothstep(0.,.03,st.y)*(1.-smoothstep(.97,1.,st.y));
    let solid:f32=clamp(seen.a,0.,1.)*edge;
    reflected=mix(reflected,seen.rgb/max(.02,seen.a),solid);
    open=1.-solid;
  }`)}
  let sunCos:f32=clamp(dot(mirror,sun.xyz),.0,1.);
  let specular:f32=exp((sunCos-1.)/(2.*slopeVar))*.018/(.00052+slopeVar);
  let visibility:f32=smoothstep(.01,.17,face)*(.17+.83*smoothstep(-.84,.23,height));
  let skyLit:vec3f=reflected+light.rgb*(specular*visibility*direct${r(`*open`)});
  ${r(`var`,`let`)} subsurface:vec3f=underwater*(.72+.28*light.w);
  ${r(`let along:f32=dot(clipW,vec4f(pos,1.));
  let straight:vec2f=seaPane(pos,clipX,clipY,clipW,pane);
  // How far a wavelet shifts what lies behind it grows with the water between:
  // a shallow shoulder hardly moves, a deep keel sways.
  let first:f32=seaBehindDepth(straight,pane,behindZ)-along;
  let sight:f32=clamp(first*dist/max(.01,along),0.,16.);
  let into:vec3f=normalize(mix(ray,refract(ray,normal,.75),.38));
  var bent:vec2f=seaPane(pos+into*sight,clipX,clipY,clipW,pane);
  // Nothing is known beyond the picture, so the shift fades towards its border.
  let inset:vec2f=min(straight,vec2f(1.)-straight);
  bent=clamp(mix(straight,bent,smoothstep(0.,.3,min(inset.x,inset.y))),vec2f(.001),vec2f(.999));
  var deep:f32=seaBehindDepth(bent,pane,behindZ)-along;
  if(deep<0.){bent=straight;deep=seaBehindDepth(bent,pane,behindZ)-along;}
  if(deep>0. && deep<160.){
    let body:vec4f=SAMPLE(behind,bent,0.);
    // The light comes down first, then back along the view.
    let leg:f32=deep*dist/max(.01,along)*(1.+.8*max(0.,-ray.y));
    let through:vec3f=exp(-vec3f(.30,.062,.034)*leg*volume.w)*body.a;
    subsurface=mix(subsurface,body.rgb,through*(1.-.8*air));
  }`)}
  let water:vec3f=mix(subsurface,skyLit,clamp(fresnel,.0,1.));
  let bubbles:vec3f=(horizon.rgb*.57+light.rgb*(.23+.46*face)*direct)*(.75+.41*film.a);
  ${i(`var`,`let`)} foam:vec3f=mix(water,bubbles,air);${i(F)}
  let haze:f32=1.-exp(-time.w*dist*(1.+.14*height));
  return vec4f(mix(foam,seaSky(ray,sun,light,horizon,zenith),haze),1.);
}`,h)),keys:n}}var B=`
fn seaPane(p:vec3f,clipX:vec4f,clipY:vec4f,clipW:vec4f,pane:vec4f)->vec2f{
  let q:vec4f=vec4f(p,1.);
  let st:vec2f=vec2f(dot(clipX,q),dot(clipY,q))/max(.001,dot(clipW,q));
  return vec2f(.5+.5*st.x,.5+.5*st.y*pane.z);
}
fn seaBehindDepth(uv:vec2f,pane:vec4f,$DEPTH)->f32{
  let z:f32=$FETCH;
  return pane.x*pane.y/(pane.y-z*(pane.y-pane.x));
}`,V=[`final`,`bands`,`compression`,`mip`,`foam`,`normal`],H=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`,U=e=>e.map(e=>`uniform vec4 u_`+e+`;`).join(`
`),W=e=>e.map(e=>`u_`+e).join(`,`);function ge(t,n,r){let{surface:i,line:a,shade:o,sky:s}=n.keys,c=Object.fromEntries(Object.entries(t).map(([e,t])=>[`u_`+e,{value:t}]));return{water:new e({name:`WateryJS sea`,uniforms:c,side:2,vertexShader:`
varying vec3 worldPoint;
varying vec2 worldLabel;
uniform highp sampler2DArray u_tiles;
${U(i)}
${n.vertex.glsl}
void main(){
  worldPoint=oceanVertex(position,${W(i)},u_tiles).xyz;
  worldLabel=position.xz+u_gauge.xy;
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);
}`,fragmentShader:`
varying vec3 worldPoint;
varying vec2 worldLabel;
uniform highp sampler2DArray u_tiles;
uniform sampler2D u_grain;
${r?`uniform sampler2D u_mirrorMap,u_behind;uniform highp sampler2D u_behindZ;`:``}
${t.packMap?`uniform sampler2D u_packMap;`:``}
${U(o)}
${n.shade.glsl}
void main(){
  gl_FragColor=oceanPixel(worldPoint,worldLabel,gl_FrontFacing?1.:-1.,${W(o)},u_tiles,u_grain${r?`,u_mirrorMap,u_behind,u_behindZ`:``}${t.packMap?`,u_packMap`:``});
  ${H}
}`}),sky:new e({name:`WateryJS sea horizon`,uniforms:c,depthWrite:!1,side:1,vertexShader:`varying vec3 dir;
varying float clearance;
uniform highp sampler2DArray u_tiles;
${U(a)}
${n.line.glsl}
void main(){
  dir=position;
  clearance=seaSensor(dir,${W(a)},u_tiles);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,fragmentShader:`varying vec3 dir;
varying float clearance;
${U(s)}
${n.sky.glsl}
void main(){gl_FragColor=openSky(dir,clearance,${W(s)});${H}}`})}}async function _e(e,t,n){let{surface:r,line:i,shade:a,sky:o}=t.keys,[{NodeMaterial:s},{positionGeometry:c,texture:l,sampler:u,varying:d,uniform:f,wgslFn:p,frontFacing:m}]=await Promise.all([C(()=>import(`./three.webgpu-H5aKrF68.js`),__vite__mapDeps([0,1,2]),import.meta.url),C(()=>import(`./three.tsl-BaY8kUiE.js`),__vite__mapDeps([3,4,2,1]),import.meta.url)]),h=Object.fromEntries([...new Set([...a,...i])].map(t=>[t,f(e[t])])),g=e=>e.map(e=>h[e]),_=e=>{let t=l(e);return[t,u(t)]},v=new s;v.name=`WateryJS sea`,v.side=2,v.fog=!1,v.lights=!1;let y=p(t.vertex.wgsl)(c,...g(r),..._(e.tiles)).toVar();v.positionNode=y.xyz;let ee=d(c.xz.add(h.gauge.xy),`vSwellLabel`);v.fragmentNode=p(t.shade.wgsl)(d(y.xyz,`vSwellPoint`),ee,m.select(1,-1),...g(a),..._(e.tiles),..._(e.grain),...n?[..._(e.mirrorMap),..._(e.behind),l(e.behindZ)]:[],...e.packMap?_(e.packMap):[]);let b=new s;b.side=1,b.depthWrite=!1,b.fog=!1,b.lights=!1,b.name=`WateryJS sea horizon`;let te=p(t.line.wgsl)(c,...g(i),..._(e.tiles));return b.fragmentNode=p(t.sky.wgsl)(d(c,`vSeaDirection`),d(te,`vSeaClearance`),...g(o)),{water:v,sky:b}}async function G({renderer:e,seed:c=6138,n:p,backend:m=`auto`,spectrum:re,level:x=0,optics:ie={},grid:S={},windGain:C=1,swellGain:w=1,physicsModes:T=1536,physicsGrid:E=0,originXZ:oe=[0,0],debug:se=`final`,scene:O=!1,ice:ce=!1,signal:k}={}){let A=!!e?.isWebGPURenderer;if(!A&&!e?.isWebGLRenderer)throw TypeError(`Expected a Three.js renderer`);if(![`auto`,`webgpu`,`cpu`].includes(m)||!A&&m===`webgpu`)throw RangeError(`Unsupported ocean backend`);if(!Number.isFinite(x)||!Number.isInteger(T)||T<1||!Number.isInteger(E)||![C,w].every(e=>Number.isFinite(e)&&e>=0&&e<=2.5)||!V.includes(se)||typeof O!=`boolean`||typeof ce!=`boolean`)throw RangeError(`Invalid open sea`);if(k?.throwIfAborted(),A&&(await e.init(),!e.backend.isWebGPUBackend))throw TypeError(`Use WebGLRenderer for WebGL 2`);let j=0,M=0;function ue(e,t){if(!Number.isFinite(e)||!Number.isFinite(t))throw RangeError(`Expected a finite world origin`);j=e,M=t}ue(...oe);let de=A&&m!==`cpu`,N=re?.modes?re:b({seed:c,n:p??(de?256:64),...re});if(typeof N.sample!=`function`||typeof N.rmsError!=`function`||typeof N.encode!=`function`)throw TypeError(`Expected createOceanSpectrum output`);let fe=E>N.n&&Number.isInteger(Math.log2(E))?N.n:E,P=E?_(N,{n:fe,windGain:C,swellGain:w}):null,F={...ee,horizon:[.58,.72,.83,4.7],zenith:[.16,.33,.57,.27],volume:[.009,.064,.089],density:1.04,sun:[-.31,.36,-.87],intensity:1.67,fog:84e-5,...ie},I=new r(...F.sun).normalize(),L=N.lengths,R=S.step??.135,me=y({fine:11.5,growth:.052,extent:5800,...S,step:R}),z=g(c^513),B=new f;B.name=`WateryJS ocean`;let H=(...e)=>new a(...e),U=new s,W=new r,G=new r,ve=!1,K=0,ye,q,J,Y,be,xe,X,Z=()=>{if(ve)throw Error(`Sea has been disposed`)};function Se(){ve||(ve=!0,B.removeFromParent(),B.clear(),xe?.dispose(),X?.dispose(),q?.dispose(),ye?.dispose(),z.dispose(),Ce?.dispose(),me.dispose(),Y?.geometry.dispose(),J?.sky.dispose(),J?.water.dispose())}let Q={gauge:H(0,0,x,N.n),eye:H(),span:H(...L.map(e=>1/e),1/Math.max(.14,N.stats.significantHeight*.4)),anchor:H(),fine:H(),sun:H(I.x,I.y,I.z,F.intensity),light:H(...F.sunlight,C),horizon:H(...F.horizon),zenith:H(...F.zenith),volume:H(...F.volume,F.density),time:H(0,V.indexOf(se),0,F.fog),lens:H(),cell:H(R,0,0,0),look:H(F.calm,0,0,0),grain:z},Ce=ce?ae(x):null;if(Ce&&Object.assign(Q,Ce.uniforms),O)for(let e of[...D,...pe])Q[e]=H();let $=O?le(Array.from({length:3},(e,t)=>[Q[`burstA`+t],Q[`burstB`+t]])):null;try{({tiles:ye,sim:q}=await v(e,N,de,k)),Q.tiles=ye,k?.throwIfAborted(),O&&(X=new h(4,4,{type:o,minFilter:t,magFilter:t,depthTexture:new i(4,4)}),X.texture.name=`WateryJS below the sea`,xe=ne(e),Q.mirrorMap=xe.texture,Q.behind=X.texture,Q.behindZ=X.depthTexture);let r=he(O,ce);J=A?await _e(Q,r,O):ge(Q,r,O),be=new u(me,J.water),Y=new u(new n(1,64,32),J.sky),be.frustumCulled=Y.frustumCulled=!1,Y.renderOrder=100,B.add(be,Y),k?.throwIfAborted()}catch(e){throw Se(),e}let we={},Te={},Ee=new l,De=new d;function Oe(){return Q.cell.y=8*N.rmsError(0,C,w)+.12,P?P.stats().omittedRms:N.rmsError(T,C,w)}let ke=Oe();function Ae({wind:e=C,swell:t=w,debug:n=V[Q.time.y]}){if(Z(),![e,t].every(e=>Number.isFinite(e)&&e>=0&&e<=2.5)||!V.includes(n))throw RangeError(`Invalid sea energy or display`);C=e,w=t,Q.light.w=e,Q.time.y=V.indexOf(n),P?.set({wind:e,swell:t}),ke=Oe()}function je(e){if(Z(),!Number.isFinite(e))throw RangeError(`Expected finite elapsed seconds`);for(let t of te(q.time,e,q.step))q.update(t,C,w);q.update(e,C,w),$?.update(e,j,M),K=e}function Me(e,t,n={},r=K){return Z(),P?(P.sample(e+j,t+M,r,n),n.x-=j,n.z-=M,n.x0-=j,n.z0-=M):N.sample(e+j,t+M,r,n,T,C,w),$&&(r!==K&&$.update(r,j,M),$.sample(e,t,Te),r!==K&&$.update(K,j,M),n.height+=Te.height),n.body=0,n.bodyId=`ocean`,n.material=`water`,n.level=x,n.wet=n.valid=!0,n.surface=x+n.height,n.depth=N.depth+n.height,n.accuracy=P?`grid`:`spectral`,n.labelX-=j,n.labelZ-=M,n}function Ne(e,t,n=K){return Z(),$?(n!==K&&$.update(n,j,M),$.sample(e,t,Te),n!==K&&$.update(K,j,M),Te.height):0}function Pe(e,t,n=K){if(!P)return Me(e,t,we,n).surface;Z();let r=x+P.heightAt(e+j,t+M,n);return $?r+Ne(e,t,n):r}function Fe(e,t,n,r=K,i={}){if(!Number.isFinite(t))throw RangeError(`Expected finite height`);let a=Pe(e,n,r);return i.height=a,i.floor=x-N.depth,i.wet=t>=i.floor&&t<a,i.layers=1,i.ceiling=i.wet?a:1/0,i.medium=i.wet?`water`:t<i.floor?`ground`:`air`,i}function Ie(t,n){if(!t?.isPerspectiveCamera)throw TypeError(`Expected a perspective camera`);je(n),t.getWorldPosition(W);let{x:r,y:i,z:a}=W,o=e.getRenderTarget();o?U.set(o.width,o.height):e.getDrawingBufferSize(U),Q.eye.set(r,i,a,2/(Math.max(1,U.y)*t.projectionMatrix.elements[5])),Q.gauge.x=Math.round((r+j)/R)*R-j,Q.gauge.y=Math.round((a+M)/R)*R-M,Q.anchor.set(j%L[0]/L[0],M%L[0]/L[0],j%L[1]/L[1],M%L[1]/L[1]),Q.fine.set(j%L[2]/L[2],M%L[2]/L[2],j%16,M%16),Q.time.x=n%400,Q.time.z=i-x,t.getWorldDirection(G),Q.lens.set(G.x,G.y,G.z,t.near),Y.position.copy(W),Y.scale.setScalar(t.far*.91)}function Le(t,n,{scale:r=.5,skip:i=[]}={}){if(Z(),!O)throw Error(`Create the sea with scene: true`);if(!n?.isPerspectiveCamera||!(r>0&&r<=1))throw TypeError(`Expected a perspective camera and a scale up to 1`);let a=e.getRenderTarget(),o=e.autoClear,s=B.visible,c=i.filter(e=>e.visible),l=e.getClearAlpha(),u=t.background;e.getClearColor(De),a?U.set(a.width,a.height):e.getDrawingBufferSize(U);let d=Math.max(2,Math.round(U.x*r)),f=Math.max(2,Math.round(U.y*r)),p=e.getActiveCubeFace?.()??0,m=e.getActiveMipmapLevel?.()??0;n.updateMatrixWorld(),Ee.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse);let h=Ee.elements;Q.clipX.set(h[0],h[4],h[8],h[12]),Q.clipY.set(h[1],h[5],h[9],h[13]),Q.clipW.set(h[3],h[7],h[11],h[15]);let g=null;try{B.visible=!1,t.background=null,e.setClearColor(0,0),e.autoClear=!0,X.setSize(d,f),e.setRenderTarget(X);for(let e of c)e.visible=!1;e.render(t,n);for(let e of c)e.visible=!0;g=xe.capture(t,n,x,d,f)}finally{for(let e of c)e.visible=!0;B.visible=s,t.background=u,e.setClearColor(De,l),e.autoClear=o,e.setRenderTarget(a,p,m)}Q.pane.set(n.near,n.far,A?-1:1,+!!g)}function Re(e){if(Z(),!O)throw Error(`Create the sea with scene: true`);return $.add(e)}return{object:B,mesh:be,sky:Y,capture:Le,burst:Re,spectrum:N,probes:P,pack:Ce,query:Me,columnAt:Fe,heightAt:Pe,ringAt:Ne,update:Ie,advance:je,set:Ae,rebase:ue,dispose:Se,get stats(){return{renderer:A?`webgpu`:`webgl2`,waves:de?`webgpu`:`cpu`,n:N.n,grids:3,steps:q.version,time:K,errorRms:ke,physicsModes:P?P.stats().kept:T,physicsGrid:E,triangles:me.index.count/3,bytes:q.bytes+N.n*N.n*9*8*4/3,disposed:ve}}}}export{T as i,oe as n,E as r,G as t};