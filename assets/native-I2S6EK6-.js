import"./three.core-BkCwB-2w.js";import{Ht as e,Zn as t}from"./three.webgpu-JlT9n-Db.js";import{Cl as n,Ct as r,Ju as i,Qa as a,Xc as o,ad as s,dc as c,dd as l,fd as u,fr as d,gu as f,kr as p,ld as m,lo as h,mi as g,mr as _,ms as v,no as y,oc as b,pd as x,qu as S,sc as C,yl as w,ys as T,zd as E}from"./three.tsl-DNG-aDn0.js";import{a as D,o as O,t as k}from"./inputs-C4V0-K5h.js";var A=Array.from({length:6},(e,t)=>t),j=[...k.map(e=>`v_`+e+`:vec4f`),...A.map(e=>`v_lgStone`+e+`:vec4f`)].join(`,`),M=[...k.map(e=>e+`=v_`+e+`;`),...A.map(e=>`lgStones[`+e+`]=v_lgStone`+e+`;`)].join(`
`),N=[...k.map(e=>`var<private> `+e+`:vec4f;`),`var<private> lgStones:array<vec4f,6>;`].join(`
`),P=e=>e+`:texture_2d<f32>,`+e+`S:sampler`,F=[`lgCaustic`,`lgSwell`].map(P).join(`,`),I=`lgCaustic,lgCausticS,lgSwell,lgSwellS`,L=F+`,`+[`lgOpaque`,`lgRipple`,`lgBedMap`,`lgCover`].map(P).join(`,`),R=I+`,lgOpaque,lgOpaqueS,lgRipple,lgRippleS,lgBedMap,lgBedMapS,lgCover,lgCoverS`,z=`
const LG_PI:f32=3.14159265;
const LG_IOR:f32=1.333;
fn lgHash(p:vec2f)->f32{
  var q=fract(vec3f(p.x,p.y,p.x)*0.1031);
  q=q+dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
fn lgNoise(p:vec2f)->f32{
  let i=floor(p);let f=fract(p);let u=f*f*(3.0-2.0*f);
  let a=lgHash(i);let b=lgHash(i+vec2f(1.0,0.0));let c=lgHash(i+vec2f(0.0,1.0));let d=lgHash(i+vec2f(1.0,1.0));
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
fn lgNoiseD(p:vec2f)->vec3f{
  let i=floor(p);let f=fract(p);let u=f*f*(3.0-2.0*f);let du=6.0*f*(1.0-f);
  let a=lgHash(i);let b=lgHash(i+vec2f(1.0,0.0));let c=lgHash(i+vec2f(0.0,1.0));let d=lgHash(i+vec2f(1.0,1.0));
  let k1=b-a;let k2=c-a;let k4=a-b-c+d;
  return vec3f(a+k1*u.x+k2*u.y+k4*u.x*u.y,du*vec2f(k1+k4*u.y,k2+k4*u.x));
}
fn lgFresnel(ci:f32,eta:f32)->f32{
  let st=eta*eta*(1.0-ci*ci);
  if(st>=1.0){return 1.0;}
  let ct=sqrt(1.0-st);
  let rs=(eta*ci-ct)/(eta*ci+ct);let rp=(ci-eta*ct)/(ci+eta*ct);
  return 0.5*(rs*rs+rp*rp);
}
fn lgSandColour(p:vec3f,fp:f32)->vec3f{
  let broad=0.6*lgNoise(p.xz*0.31+3.7)+0.4*lgNoise(p.xz*1.7);
  var c=mix(vec3f(0.39,0.273,0.163),vec3f(0.73,0.508,0.317),broad);
  let fine=1.0-smoothstep(0.001,0.009,fp);
  let grain=lgNoise(p.xz*95.0)-0.5;
  let speck=smoothstep(0.72,0.93,lgNoise(p.xz*172.0));
  c=c*(1.0+grain*0.29*fine);
  c=c*(1.0-0.235*mix(0.04,speck,fine));
  return c;
}
fn lgSandSlope(xz:vec2f,fp:f32)->vec2f{
  let turn=1.7*lgNoise(xz*0.17+9.1);
  let dir=vec2f(cos(turn),sin(turn));
  let w=lgNoiseD(xz*1.9);
  let ph=48.0*dot(xz,dir)+3.0*w.x;
  let zone=smoothstep(0.35,0.75,lgNoise(xz*0.45+1.3));
  let amp=0.0036*zone*(1.0-smoothstep(0.01,0.035,fp));
  var g=amp*cos(ph)*(48.0*dir+5.7*w.yz);
  let n1=lgNoiseD(xz*31.0);
  g=g+n1.yz*0.017*(1.0-smoothstep(0.004,0.014,fp));
  return g;
}
fn lgStoneColour(p:vec3f,fp:f32)->vec3f{
  let q=p.xz+p.y*vec2f(0.71,-0.37);
  let n=0.55*lgNoise(q*7.0)+0.45*lgNoise(q*19.0+5.0);
  var c=mix(vec3f(0.256,0.228,0.201),vec3f(0.591,0.525,0.455),n);
  let fine=1.0-smoothstep(0.0015,0.008,fp);
  let dark=smoothstep(0.69,0.935,lgNoise(q*156.0+p.y*vec2f(-83.5,108.3)));
  c=c*(1.0-0.37*mix(0.035,dark,fine));
  return c;
}
fn lgLandColour(p:vec3f)->vec3f{
  let n=0.5*lgNoise(p.xz*0.05)+0.3*lgNoise(p.xz*0.21)+0.2*lgNoise(p.xz*0.9);
  return mix(vec3f(0.335,0.325,0.305),vec3f(0.425,0.425,0.415),n);
}
fn lgLayerMix(c:vec3f,d:f32)->f32{
  if(d<lgLayers.x){return mix(1.0,c.x,smoothstep(0.0,lgLayers.x,d));}
  if(d<lgLayers.y){return mix(c.x,c.y,(d-lgLayers.x)/(lgLayers.y-lgLayers.x));}
  if(d<lgLayers.z){return mix(c.y,c.z,(d-lgLayers.y)/(lgLayers.z-lgLayers.y));}
  return mix(c.z,1.0,smoothstep(lgLayers.z,lgLayers.z*2.6,d));
}
fn lgFocus(${F},p:vec3f,depth:f32,gx:vec2f,gy:vec2f)->f32{
  let entry=p.xz+lgSunW.xz/lgSunW.y*depth;
  let texel=2.0*lgTiles.w;let metre=lgTiles.y*texel;
  let su=entry/lgTiles.y+lgTiles.w;
  let s0=textureSampleLevel(lgSwell,lgSwellS,su,0.0).xyz;
  let s1=textureSampleLevel(lgSwell,lgSwellS,su+vec2f(texel,0.0),0.0).xyz;
  let s2=textureSampleLevel(lgSwell,lgSwellS,su+vec2f(0.0,texel),0.0).xyz;
  let m=lgSwellM;
  let shift=vec2f(m.x*s0.y+m.y*s0.z,m.z*s0.y+m.w*s0.z);
  let ex=(s1.yz-s0.yz)/metre;let ez=(s2.yz-s0.yz)/metre;
  let a=1.0+depth*(m.x*ex.x+m.y*ex.y);let b=depth*(m.x*ez.x+m.y*ez.y);
  let c=depth*(m.z*ex.x+m.w*ex.y);let d=1.0+depth*(m.z*ez.x+m.w*ez.y);
  let swell=clamp(1.0/max(a*d-b*c,0.3),0.55,1.8);
  let u=(entry-depth*shift)/lgTiles.x;
  let footprint=max(depth*0.0079/lgTiles.x,max(length(gx),length(gy)));
  let level=log2(max(1.0,footprint*f32(textureDimensions(lgCaustic,0).x)));
  let layers=textureSampleLevel(lgCaustic,lgCausticS,vec2f(u.x,-u.y),level).xyz;
  let average=textureSampleLevel(lgCaustic,lgCausticS,vec2f(0.5),16.0).xyz;
  return lgLayerMix(layers/max(average,vec3f(0.01)),depth)*swell;
}
fn lgSphereShadow(ro:vec3f,rd:vec3f,s:vec4f)->f32{
  if(s.w<=0.0){return 1.0;}
  let oc=ro-s.xyz;
  let b=dot(oc,rd);let c=dot(oc,oc)-s.w*s.w;let h=b*b-c;
  let d=sqrt(max(0.0,s.w*s.w-h))-s.w;
  let t=-b-sqrt(max(h,0.0));
  if(b>=0.0){return 1.0;}
  return smoothstep(0.0,1.0,4.0*d/max(t,1e-4));
}
fn lgSphereOcclusion(p:vec3f,n:vec3f,s:vec4f)->f32{
  if(s.w<=0.0){return 1.0;}
  let r=s.xyz-p;
  let l=length(r);
  if(l<s.w*1.05){return 1.0;}
  return 1.0-0.8*max(dot(n,r/l),0.0)*s.w*s.w/(l*l);
}
fn lgShadow(p:vec3f,l:vec3f)->f32{
  var s=1.0;
  for(var i=0;i<6;i=i+1){s=s*lgSphereShadow(p,l,lgStones[i]);}
  return s;
}
fn lgUnder(n:vec3f,depth:f32,focus:f32,shade:f32,ao:f32)->vec3f{
  let beam=lgSunColor.xyz*(lgSun.w*lgSunW.w)*exp(-lgDown.xyz*depth/lgSunW.y);
  let sky=lgSkyE.xyz*0.92*exp(-lgDown.xyz*depth);
  let dome=0.58+0.42*n.y;let bounce=lgSkyE.w*(0.5-0.5*n.y);
  let film=0.504+0.27*min(1.22,focus)+1.52*(1.0-exp(-0.65*max(0.0,focus-1.16)));
  return (beam*max(dot(n,lgSunW.xyz),0.0)*film*shade+(sky*dome+(sky+beam*lgSunW.y)*bounce)*ao)/LG_PI;
}
fn lgAirLit(n:vec3f,shade:f32,ao:f32)->vec3f{
  return (lgSunColor.xyz*lgSun.w*max(dot(n,lgSun.xyz),0.0)*shade+lgSkyE.xyz*(0.58+0.42*n.y)*ao)/LG_PI;
}
`,B=`
fn lgGround(${F},p:vec3f,geo:vec3f,tint:vec3f,dpx:vec3f,dpy:vec3f)->vec4f{
  var n=normalize(geo);
  let fp=max(length(dpx),length(dpy));
  let depth=lgLevel.x-p.y;
  let leaf=lgKind.x>1.5;
  let stone=lgKind.x>0.5&&!leaf;
  var albedo:vec3f;
  if(leaf){
    n=normalize(n*sign(dot(n,lgSunW.xyz))+0.29*lgSunW.xyz);
    albedo=tint;
  }else if(stone){
    albedo=lgStoneColour(p,fp);
    let b=lgNoiseD(p.xz*23.0+p.y*11.0);
    n=normalize(n+vec3f(b.y,0.0,b.z)*0.05*(1.0-smoothstep(0.003,0.012,fp)));
  }else{
    albedo=lgSandColour(p,fp)*tint;
    let g=lgSandSlope(p.xz,fp)*clamp(n.y*2.0-1.0,0.0,1.0);
    n=normalize(n-vec3f(g.x,0.0,g.y));
    let above=p.y-lgLevel.x;
    albedo=albedo*(1.0-0.28*smoothstep(-0.03,0.03,above)*(1.0-smoothstep(0.12,0.7,above)));
    albedo=mix(albedo,lgLandColour(p),smoothstep(0.8,3.5,above));
  }
  let l=select(lgSun.xyz,lgSunW.xyz,depth>0.0);
  var shade=1.0;var ao=1.0;
  if(!stone){
    shade=lgShadow(p,l);
    if(!leaf){for(var i=0;i<6;i=i+1){ao=ao*lgSphereOcclusion(p,n,lgStones[i]);}}
  }
  var radiance:vec3f;
  if(depth>0.0){
    let focus=lgFocus(${I},p,depth,dpx.xz/lgTiles.x,dpy.xz/lgTiles.x);
    radiance=albedo*lgUnder(n,depth,focus,shade,ao);
    if(leaf){
      let v=normalize(lgEye.xyz-p);
      let rim=1.0-abs(dot(normalize(geo),v));
      let sheen=rim*rim*(0.17+0.13*min(1.7,focus));
      var lobe=clamp(dot(n,normalize(v+lgSunW.xyz)),0.0,1.0);
      lobe*=lobe;lobe*=lobe;lobe*=lobe;
      let gleam=(sheen+0.31*lobe*lobe)*shade;
      radiance=radiance*vec3f(1.23,1.04,1.12)+sqrt(max(albedo,vec3f(0.0)))*vec3f(0.39,0.55,0.57)*gleam;
    }
  }else{radiance=albedo*lgAirLit(n,shade,ao);}
  return vec4f(radiance,1.0/(1.0+length(p-lgEye.xyz)*0.125));
}
`,V=`
fn lgRay(uv:vec2f)->vec3f{return normalize(lgFwd.xyz+(2.0*uv.x-1.0)*lgRight.xyz+(2.0*uv.y-1.0)*lgUp.xyz);}
fn lgProject(p:vec3f)->vec3f{
  let r=p-lgEye.xyz;
  let z=dot(r,lgFwd.xyz);
  let ndc=vec2f(dot(r,lgRight.xyz)/(lgRight.w*lgRight.w),dot(r,lgUp.xyz)/(lgUp.w*lgUp.w))/max(z,1e-4);
  return vec3f(0.5+0.5*ndc,z);
}
fn lgOpaqueAt(${L},uv:vec2f)->vec4f{return textureSampleLevel(lgOpaque,lgOpaqueS,vec2f(uv.x,1.0-uv.y),0.0);}
fn lgDistance(a:f32)->f32{if(a>1e-5){return 8.0*(1.0/a-1.0);}return 1e5;}
fn lgWaves(${L},xz:vec2f,detail:f32)->vec3f{
  let a=textureSampleLevel(lgSwell,lgSwellS,xz/lgTiles.y+lgTiles.w,0.0).xyz;
  let b=textureSampleLevel(lgRipple,lgRippleS,xz/lgTiles.x+lgTiles.z,0.0).xyz;
  return a+b*detail;
}
fn lgDetail(t:f32,pxa:f32)->f32{return 1.0-smoothstep(0.012,0.06,t*pxa);}
fn lgSide(${L},o:vec3f,d:vec3f,t:f32,side:f32,pxa:f32)->f32{
  return side*(o.y+d.y*t-lgLevel.x-lgWaves(${R},o.xz+d.xz*t,lgDetail(t,pxa)).x);
}
fn lgSurface(${L},o:vec3f,d:vec3f,t0:f32,t1:f32,side:f32,pxa:f32)->f32{
  let dy=select(d.y,1e-5,abs(d.y)<1e-5);
  // Compute grids keep the peak in the first texel. The CPU path
  // passes its bound directly, retaining the same intersection bracket.
  var span=lgLevel.z;
  if(span<=0.){span=textureLoad(lgSwell,vec2i(0),0).w+textureLoad(lgRipple,vec2i(0),0).w+.003;}
  let ta=(lgLevel.x+span-o.y)/dy;let tb=(lgLevel.x-span-o.y)/dy;
  let lo=max(t0,min(ta,tb));let hi=min(t1,max(ta,tb));
  if(lo>=hi){return -1.0;}
  var pt=lo;var pf=lgSide(${R},o,d,lo,side,pxa);
  if(pf>=0.0){return lo;}
  for(var i=1;i<=24;i=i+1){
    let s=f32(i)/24.0;let t=lo+(hi-lo)*s*s;
    let f=lgSide(${R},o,d,t,side,pxa);
    if(f>=0.0){
      var a=pt;var b=t;var fa=pf;var fb=f;
      for(var k=0;k<5;k=k+1){
        let m=a+(b-a)*clamp(fa/(fa-fb),0.15,0.85);
        let fm=lgSide(${R},o,d,m,side,pxa);
        if(fm>=0.0){b=m;fb=fm;}else{a=m;fa=fm;}
      }
      return a+(b-a)*fa/(fa-fb);
    }
    pt=t;pf=f;
  }
  return -1.0;
}
fn lgBedHeight(${L},xz:vec2f)->f32{
  let u=(xz-lgBedBox.xy)*lgBedBox.zw;
  let inside=step(0.0,u.x)*step(0.0,u.y)*step(u.x,1.0)*step(u.y,1.0);
  return mix(lgBedInfo.x,textureSampleLevel(lgBedMap,lgBedMapS,clamp(u,vec2f(0.0),vec2f(1.0)),0.0).x,inside);
}
fn lgTraceBed(${L},o:vec3f,d:vec3f,tmax:f32)->f32{
  var pt=0.0;
  for(var i=1;i<=16;i=i+1){
    let s=f32(i)/16.0;let t=tmax*s*s;
    let p=o+d*t;
    if(p.y<lgBedHeight(${R},p.xz)){
      var a=pt;var b=t;
      for(var k=0;k<6;k=k+1){
        let m=0.5*(a+b);
        let q=o+d*m;
        if(q.y<lgBedHeight(${R},q.xz)){b=m;}else{a=m;}
      }
      return 0.5*(a+b);
    }
    pt=t;
  }
  return -1.0;
}
fn lgSolid(${L},xz:vec2f)->vec3f{
  let u=(xz-lgSolidBox.xy)*lgSolidBox.zw;
  if(lgSolidBox.z<=0.0||min(min(u.x,u.y),min(1.0-u.x,1.0-u.y))<0.0){return vec3f(-65504.0,0.0,0.0);}
  return textureSampleLevel(lgBedMap,lgBedMapS,u,0.0).yzw;
}
fn lgReceiver(${L},o:vec3f,d:vec3f,floorT:f32,limit:f32)->f32{
  if(lgSolidBox.z<=0.0){return floorT;}
  var best=select(limit,floorT,floorT>0.0);
  for(var i=0;i<6;i=i+1){
    let sphere=lgStones[i];
    let dp=sphere.xyz-o;
    let mid=dot(d,dp);let r=1.72*sphere.w;
    let disc=r*r-dot(dp,dp)+mid*mid;
    if(disc<=0.0||mid+r<=0.0||mid-r>=best){continue;}
    let extent=sqrt(disc);
    let start=max(0.0,mid-extent);let end=min(best,mid+extent);
    var a=start;
    for(var j=1;j<=10;j=j+1){
      let t=mix(start,end,f32(j)*0.1);
      let p=o+d*t;
      if(p.y<lgSolid(${R},p.xz).x){
        var b=t;
        for(var k=0;k<6;k=k+1){
          let m=0.5*(a+b);
          let q=o+d*m;
          if(q.y<lgSolid(${R},q.xz).x){b=m;}else{a=m;}
        }
        best=b;
        break;
      }
      a=t;
    }
  }
  return select(floorT,best,best<limit);
}
fn lgBedNormal(${L},xz:vec2f)->vec3f{
  let e=lgBedInfo.y;
  let hx=lgBedHeight(${R},xz+vec2f(e,0.0))-lgBedHeight(${R},xz-vec2f(e,0.0));
  let hz=lgBedHeight(${R},xz+vec2f(0.0,e))-lgBedHeight(${R},xz-vec2f(0.0,e));
  return normalize(vec3f(-hx,2.0*e,-hz));
}
fn lgBedLight(${L},b:vec3f,fp:f32)->vec3f{
  let solid=lgSolid(${R},b.xz);
  let objectHit=abs(solid.x-b.y)<0.012;
  let n=select(lgBedNormal(${R},b.xz),normalize(vec3f(solid.y,sqrt(max(0.002,1.0-dot(solid.yz,solid.yz))),solid.z)),objectHit);
  let depth=lgLevel.x-b.y;
  var albedo=select(lgSandColour(b,fp),lgStoneColour(b,fp),objectHit);
  if(!objectHit&&lgBedInfo.z>0.0){
    let uv=(b.xz-lgCoverBox.xy)*lgCoverBox.zw;
    if(min(min(uv.x,uv.y),min(1.0-uv.x,1.0-uv.y))>0.0){
      let c=textureSampleLevel(lgCover,lgCoverS,uv,0.0);
      albedo=albedo*(1.0-c.w)+c.xyz;
    }
  }
  let shade=select(lgShadow(b,select(lgSun.xyz,lgSunW.xyz,depth>0.0)),1.0,objectHit);
  if(depth<=0.0){return mix(albedo,lgLandColour(b),smoothstep(0.8,3.5,-depth))*lgAirLit(n,shade,1.0);}
  let g=max(fp,0.002)/lgTiles.x;
  return albedo*lgUnder(n,depth,lgFocus(${I},b,depth,vec2f(g,0.0),vec2f(0.0,g)),shade,1.0);
}
fn lgBedRadiance(${L},b:vec3f,fp:f32)->vec3f{
  let s=lgProject(b);
  let edge=smoothstep(0.0,select(0.02,0.135,lgBedInfo.z>0.0),min(min(s.x,s.y),min(1.0-s.x,1.0-s.y)));
  var trust=0.0;
  var seen=vec3f(0.0);
  if(s.z>lgEye.w&&edge>0.0){
    let o=lgOpaqueAt(${R},s.xy);
    let want=length(b-lgEye.xyz);
    trust=edge*(1.0-smoothstep(0.005,0.021,abs(lgDistance(o.w)-want)/(want+0.3)));
    if(lgBedInfo.z>0.0 && b.y<lgLevel.x){
      let gap=want-lgDistance(o.w);
      let lift=gap*max(0.22,abs(b.y-lgEye.y)/max(want,0.001));
      let keep=1.0-smoothstep(lgBedInfo.z*0.83,lgBedInfo.z,lift);
      if(gap>0.0){trust=max(trust,edge*keep);}
    }
    seen=o.xyz;
  }
  if(trust>0.995){return seen;}
  return mix(lgBedLight(${R},b,fp),seen,trust);
}
fn lgSky(r:vec3f)->vec3f{
  let y=max(r.y,1e-5);
  var c=mix(lgHorizon.xyz,lgZenith.xyz,pow(y,0.6));
  let mu=max(dot(r,lgSun.xyz),0.0);
  c=c+lgSunColor.xyz*(0.05*pow(mu,5.0)+0.22*pow(mu,48.0));
  let az=atan2(r.x,r.z);
  let top=lgHorizon.w+dot(lgLandA,sin(vec4f(2.0,3.0,5.0,7.0)*az+lgLandP));
  let hill=(1.0-smoothstep(top-0.004,top+0.004,r.y))*step(-0.08,r.y);
  return mix(c,mix(vec3f(0.30,0.297,0.287),lgHorizon.xyz*0.92,0.42),hill);
}
fn lgGlint(r:vec3f,rough:f32)->vec3f{
  let a=rough*rough;
  let lobe=exp(-(1.0-dot(r,lgSun.xyz))/a)/(2.0*LG_PI*a);
  return lgSunColor.xyz*lgSun.w*min(lobe,24.0);
}
fn lgSeg(x:vec3f,len:f32)->vec3f{let s=max(x,vec3f(1e-3));return (1.0-exp(-s*len))/s;}
fn lgWater(colour:vec3f,a:vec3f,d:vec3f,len:f32)->vec3f{
  let ab=lgAbsorb.xyz;
  let b=lgAbsorb.w;let g=lgDown.w;let mu=lgSunW.y;
  let c=ab+b;
  let z=max(lgLevel.x-a.y,0.0);
  let kb=lgDown.xyz/mu;
  let beam=lgSunColor.xyz*(lgSun.w*lgSunW.w)*exp(-kb*z);
  let sky=lgSkyE.xyz*0.92*exp(-lgDown.xyz*z);
  let cs=dot(d,lgSunW.xyz);
  let hg=(1.0-g*g)/(4.0*LG_PI*pow(max(1.0+g*g-2.0*g*cs,1e-4),1.5));
  let single=beam*mix(1.0/(4.0*LG_PI),hg,0.55)*lgSeg(c-kb*d.y,len);
  let multi=(sky+beam*mu)*(0.5/LG_PI)*lgSeg(ab+b*(1.0-g)-lgDown.xyz*d.y,len);
  return colour*exp(-c*len)+b*single+b*(1.0-g)*multi;
}
fn lgAir(colour:vec3f,len:f32)->vec3f{return mix(colour,lgHorizon.xyz*0.95,1.0-exp(-len/lgZenith.w));}
fn lgBelow(${L},s:vec3f,d:vec3f,n:vec3f,fp:f32)->vec3f{
  let ci=max(dot(d,n),0.02);
  var rr=reflect(d,-n);
  rr.y=min(rr.y,-0.02);
  rr=normalize(rr);
  let f=lgFresnel(ci,LG_IOR);
  var up=vec3f(0.0);
  if(f<1.0){
    let rt=refract(d,-n,LG_IOR);
    up=(lgSky(rt)+lgGlint(rt,0.012+fp*0.6))*(LG_IOR*LG_IOR);
  }
  let tb=lgReceiver(${R},s,rr,lgTraceBed(${R},s,rr,45.0),45.0);
  var down:vec3f;
  if(tb>0.0){down=lgWater(lgBedRadiance(${R},s+rr*tb,fp+tb*0.003),s,rr,tb);}
  else{down=lgWater(vec3f(0.0),s,rr,1e5);}
  return f*down+(1.0-f)*up;
}
fn lgAbove(${L},s:vec3f,d:vec3f,n:vec3f,fp:f32)->vec3f{
  let ci=max(-dot(d,n),0.02);
  var rr=reflect(d,n);
  rr.y=abs(rr.y);
  let f=lgFresnel(ci,1.0/LG_IOR);
  let refl=lgSky(rr)+lgGlint(rr,0.02+fp*0.6);
  let rt=refract(d,n,1.0/LG_IOR);
  let tb=lgReceiver(${R},s,rt,lgTraceBed(${R},s,rt,60.0),60.0);
  var bed:vec3f;
  if(tb>0.0){bed=lgWater(lgBedRadiance(${R},s+rt*tb,fp),s,rt,tb);}
  else{bed=lgWater(vec3f(0.0),s,rt,1e5);}
  return f*refl+(1.0-f)*bed/(LG_IOR*LG_IOR);
}
fn lgShade(${L},uv:vec2f)->vec3f{
  let eye=lgEye.xyz;let d=lgRay(uv);
  let pxa=2.0*lgUp.w*lgScreen.w;let port=lgLevel.y;
  let p0=eye+d*port;
  let gap=p0.y-lgLevel.x-lgWaves(${R},p0.xz,1.0).x;
  let wet=gap<0.0;
  let o=lgOpaqueAt(${R},uv);
  let dist=lgDistance(o.w);let has=select(0.0,1.0,o.w>1e-5);
  let ts=lgSurface(${R},eye,d,port,min(dist,600.0),select(-1.0,1.0,wet),pxa);
  var col:vec3f;
  if(ts>0.0){
    let s=eye+d*ts;
    let w=lgWaves(${R},s.xz,lgDetail(ts,pxa));
    let n=normalize(vec3f(-w.y,1.0,-w.z));
    let fp=ts*pxa;
    if(wet){col=lgWater(lgBelow(${R},s,d,n,fp),p0,d,max(ts-port,0.0));}
    else{col=lgAir(lgAbove(${R},s,d,n,fp),ts);}
  }else if(wet){col=lgWater(o.xyz*has,p0,d,max(dist-port,0.0));}
  else if(has>0.5){col=lgAir(o.xyz,dist);}
  else{col=lgSky(d);}
  if(wet && lgBedInfo.w>0.0){
    let extent=min(5.0,max(0.0,select(dist,ts,ts>0.0)-port));
    let l=lgSunW.xz/lgSunW.y;
    let start=(p0.xz+l*(lgLevel.x-p0.y))/lgTiles.x;
    let stepRay=(d.xz-l*d.y)*extent/lgTiles.x;
    let mean=max(textureSampleLevel(lgCaustic,lgCausticS,vec2f(0.5),16.0).xyz,vec3f(0.01));
    var glow=0.0;
    for(var k=0;k<3;k=k+1){
      let t=(f32(k)+0.5)/3.0;
      let uv0=start+stepRay*t;
      let beam=textureSampleLevel(lgCaustic,lgCausticS,vec2f(uv0.x,-uv0.y),4.0+t).xyz/mean;
      let focus=lgLayerMix(beam,lgLevel.x-p0.y-d.y*t*extent);
      glow+=min(1.75,max(0.0,focus-0.77));
    }
    let scatter=lgAbsorb.w*lgSun.w*lgSunW.w*lgBedInfo.w;
    col+=vec3f(0.071,0.22,0.262)*scatter*glow*smoothstep(0.35,3.8,extent)*(1.0+d.y);
  }
  let px=port*pxa;
  let line=1.0-smoothstep(0.4*px,1.9*px,abs(gap));
  let lip=1.0-smoothstep(0.0,1.1*px,abs(gap-2.2*px));
  return col*(1.0-0.62*line)+lgHorizon.xyz*0.2*lip;
}
`,H=[`fn lagoonGround(world:vec3f,normal:vec3f,tint:vec3f,`+j+`,`+F+`)->vec4f{`,`let dpx=dpdx(world);let dpy=dpdy(world);`,M,`return lgGround(`+I+`,world,normal,tint,dpx,dpy);`,`}`,N,z,B].join(`
`),U=[`fn lagoonComposite(coord:vec2f,`+j+`,`+L+`)->vec4f{`,M,`return vec4f(lgShade(`+R+`,coord),1.0);`,`}`,N,z,V].join(`
`);function W(e,t){let n=k.map(n=>n===`lgKind`?t:S(e[n].value,`vec4`));for(let t=0;t<6;t++)n.push(S(e.lgStones.value[t],`vec4`));return n}function G(e){let t=[];for(let n of e){let e=f(n);e.getUniformHash=()=>e.uuid,t.push(e,o(e))}return t}function K(t,n,r){let a=new e;Object.assign(a,D);let o=i(n,`vec4`).element(g),s=E(O)(C,S(t.lgTiles.value,`vec4`),o,S(t.lgSun.value,`vec4`),S(t.lgSunW.value,`vec4`),S(t.lgLayers.value.w,`float`),...G([r]));return a.vertexNode=x(s.xy,.5,1),a.fragmentNode=x(m(o.yzw).mul(m(s.z)),1),a}function q(e,t,i,o,c){let g=r(`lagoonRoot`,`vec4`),C=r(`lagoonHabit`,`vec4`),T=S(t.lgLevel.value,`vec4`).w,E=s().x,D=w(_(g.xz,l(1.42,.75)).sub(T.mul(1.21265476)).add(E.mul(.86))),O=w(_(g.xz,l(-.82,2.4)).sub(T.mul(.74141587)).add(E.mul(.61))),k=D.mul(.72).add(O.mul(.29)).add(.34).mul(C.w),A=l(.93,.36).mul(k.div(p(1).add(k.mul(k).mul(.55)))),j=e=>l(C.x.mul(e.x).sub(C.y.mul(e.z)),C.y.mul(e.x).add(C.x.mul(e.z))),M=b.y,N=r(`lagoonRange`,`vec4`),P=S(t.lgEye.value,`vec4`).xyz,F=d(P,h.mul(x(g.xyz,1)).xyz),I=n(N.x,N.y,F).mul(n(N.z,N.w,F).oneMinus()),L=I.mul(I.mul(-.71).add(1.71)),R=j(b).add(A.mul(M.mul(E))).mul(L),z=M.mul(p(1).sub(_(A,A).mul(E).mul(E).mul(.59))).mul(L.mul(2).min(1)),B=j(v),V=v.y.sub(_(B,A).mul(E).mul(1.45)),H=o?r(`lagoonSlope`,`vec2`).mul(s().y):null,U=o?z.add(_(R,H)):z,W=o?B.sub(H.mul(V)):B;e.positionNode=g.xyz.add(u(R.x,U,R.y).mul(g.w));let G=m(y.mul(u(W.x,V,W.y)).normalize()),K=m(i.mul(C.z).mul(a(.22,1.29,n(.06,.91,E))));if(!c)return{normal:G,tint:K};let q=m(b).div(.089),J=m(v).normalize(),Y=J.mul(J),X=f(c,q.yz).mul(Y.x).add(f(c,q.xz).mul(Y.y)).add(f(c,q.xy).mul(Y.z)),Z=X.a.sub(.5).mul(.8).add(X.b.sub(.5).mul(.67)),Q=X.g.mul(.32).sub(X.r.mul(.86)).mul(.46),$=m(C.w).mul(-1.5).add(1.04).clamp(.39,1);return{normal:G,tint:K.mul(Z.add(Q).mul($).add(1).max(.08))}}function J(t,n,i,o,l,d,p){let m=new e;m.name=`Lagoon ground`;let h=[n.x===2,o,l,d?.uuid,p?.uuid].join(`/`),g=i.groundGraphs??=new Map,_=g.get(h);if(_)_.kinds.set(m,n),m.positionNode=_.position,m.fragmentNode=_.fragment;else{let e=new WeakMap([[m,n]]),_=S(n,`vec4`).onObjectUpdate(t=>e.get(t.material)),v=o?r(`color`,`vec3`):u(1),{normal:y,tint:b}=n.x===2?q(m,t,v,l,d):{normal:T,tint:v},x=p?b.mul(a(u(1),f(p,s()).rrr,u(1,.93,.84))):b;m.fragmentNode=E(H)(c,y,x,...W(t,_),...G([i.caustic,i.swell])),g.set(h,{kinds:e,position:m.positionNode,fragment:m.fragmentNode})}return m.blending=0,m.fog=!1,m}function Y(t,n){let r=new e;r.name=`Lagoon water`,r.depthTest=r.depthWrite=!1,r.vertexNode=x(C.xy,.5,1);let i=f(n.bed);return i.getUniformHash=()=>i.uuid,n.coverNode=i,r.fragmentNode=E(U)(s(),...W(t,S(t.lgKind.value,`vec4`)),...G([n.caustic,n.swell,n.opaque,n.ripple,n.bed]),i,o(i)),r.fog=!1,r}export{t as StorageTexture,Y as compositeMaterial,J as groundMaterial,K as photonMaterial};