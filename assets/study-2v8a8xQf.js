const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./wgsl-x3z7udFz.js","./preload-helper-HclGiUj8.js","./reef-Ck7DnRTZ.js","./three.core-BkCwB-2w.js","./bed-KzFGIVuH.js","./plant-data-BEJWZw15.js"])))=>i.map(i=>d[i]);
import{t as e}from"./beach-nHK2AEvR.js";import{n as t,t as n}from"./waves-BnURftdG.js";import{n as r,t as i}from"./solver-BE-fXubA.js";import{i as a,n as o,r as s}from"./scenery-vbqdCTMH.js";import{Co as c,Dr as l,Fs as u,Gi as d,Ht as f,Is as p,It as ee,Nn as m,Ps as te,Pt as ne,So as h,Ts as g,Zi as _,Zr as v,ba as y,do as b,lo as re}from"./three.core-BkCwB-2w.js";import{n as x,t as S}from"./microstructure-DpWbTdMt.js";import{t as C}from"./column-CTqqd2q6.js";import{t as ie}from"./preload-helper-HclGiUj8.js";import{n as ae}from"./pipelines-B-r3zCNX.js";var w=Array.from({length:16},(e,t)=>`swStone`+t),T=Object.fromEntries([`swEye`,`swRight`,`swUp`,`swBack`,`swLens`,`swClip`,`swSun`,`swSunColor`,`swSkyA`,`swSkyB`,`swHemiSky`,`swHemiGround`,`swDomain`,`swGrid`,`swFar`,`swFarGrid`,`swWater`,...w].map(e=>[e,`vec4`])),E={swColor:`colour`,swDepth:`depth`,swFlow:`map`,swMem:`map`,swCoord:`map`,swFarWave:`map`,swNoise:`map`,swGrain:`map`,swCaps:`map`},oe=`
${C}
float swSat(float x){return clamp(x,0.,1.);}
float swLinear(float d){return swClip.x/((1.-d)+d*(swClip.x/swClip.y));}
vec3 swRayAt(vec2 uv){
  vec2 s=(uv-swLens.zw)/swLens.xy;
  return swRight.xyz*s.x+swUp.xyz*s.y-swBack.xyz;
}
vec2 swProject(vec3 p){
  vec3 d=p-swEye.xyz;
  float z=max(.0001,-dot(d,swBack.xyz));
  return swLens.zw+swLens.xy*vec2(dot(d,swRight.xyz),dot(d,swUp.xyz))/z;
}
float swViewZ(vec3 p){return -dot(p-swEye.xyz,swBack.xyz);}
// Scene depth in the standard form, also from a reversed buffer.
float swDepthAt(vec2 uv){
  float d=read_swDepth(uv);
  if(swFarGrid.z>.5){d=1.-d;}
  return d;
}
vec3 swPos(vec2 uv){return swEye.xyz+swRayAt(uv)*swLinear(swDepthAt(uv));}

vec3 swSky(vec3 d){
  float y=clamp(d.y,-.3,1.);
  vec3 c=mix(swSkyA.rgb,swSkyB.rgb,pow(swSat(y),.45));
  c=mix(c,swSkyA.rgb*vec3(.9,.92,.93),swSat(-y*4.));
  float mu=swSat(dot(d,swSun.xyz));
  float mu2=mu*mu;
  float mu8=mu2*mu2*mu2*mu2;
  c+=swSunColor.rgb*(.12*mu8+.5*pow(mu,90.));
  return c;
}

float swValue(vec2 p){return read_swNoise((p+.5)*.00390625,0.).r;}
vec4 swDetail(vec2 p,float fp){
  return read_swGrain(p,max(0.,log2(max(.0001,fp)*256.)));
}

// Two alternating advected charts carry material through the changing
// velocity field. Use the same coordinates for raft breakup and air caps.
vec2 swFoamWarp(vec2 X,float fp){
  vec4 raft=swDetail(X*.47,fp*.47);
  return X+vec2(raft.x-.5,raft.y-.5)*.009;
}
// Raft, island and dust density, with the island pores in w.
vec4 swFoamScales(vec2 X,float fp){
  vec2 U=swFoamWarp(X,fp);
  vec2 across=vec2(.76*U.x+.65*U.y,.76*U.y-.65*U.x);
  vec4 raft=swDetail(X*.47,fp*.47);
  vec4 islands=swDetail(across*1.52,fp*1.52);
  vec4 dust=swDetail(across*6.48,fp*6.48);
  return vec4(raft.b,islands.b,dust.b,.43*islands.a+.57*dust.a);
}
vec4 swFoamCaps(vec2 X,float fp){
  return read_swCaps(swFoamWarp(X,fp)*2.35,max(0.,log2(max(.00001,fp)*1105.)));
}
vec4 swFoamCover(vec4 s,vec4 caps,float dens){
  float patches=.49*s.x+.32*s.y+.19*s.z;
  float thick=clamp(dens,0.,1.4);
  float gaps=(patches-.5)*1.59+.12*(s.w-.43);
  float rafts=smoothstep(.22,.62,thick+gaps);
  float thin=smoothstep(.045,.275,thick);
  float pore=caps.x*(1.-.42*smoothstep(.51,1.42,thick))*(.49+.66*s.x);
  float ends=(1.-rafts)*smoothstep(.42,.88,s.w+gaps);
  float cover=thin*(rafts*clamp(.65+.25*thick+.14*(s.w-.42)-.86*pore,0.,1.)+.38*ends);
  float relief=.728+.39*patches+.31*(caps.y-caps.z)-.22*caps.x;
  return vec4(swSat(cover),relief,caps.y*thin,patches);
}
vec4 swFoamPattern(vec2 X,float dens,float fp){
  return swFoamCover(swFoamScales(X,fp),swFoamCaps(X,fp),dens);
}
// Hand over between the charts in the structure, before any threshold.
// Rafts then close and open in place of a double exposure. Dividing by the
// norm of the weights keeps the contrast of two independent samples, so
// the coverage does not breathe with the cycle.
vec4 swBubbles(vec2 p,vec4 co,float density,float fp){
  vec2 A=p+vec2(co.x,co.y);
  vec2 B=p+vec2(co.z,co.w)+vec2(.917,2.185);
  float wa=swGrid.y;
  float wb=1.-wa;
  float norm=1./sqrt(wa*wa+wb*wb);
  vec4 mean=vec4(.5,.5,.5,.446);
  vec4 s=mean+((swFoamScales(A,fp)-mean)*wa+(swFoamScales(B,fp)-mean)*wb)*norm;
  vec4 centre=vec4(.28,.231,.231,.569);
  vec4 caps=clamp(centre+((swFoamCaps(A,fp)-centre)*wa+(swFoamCaps(B,fp)-centre)*wb)*norm,vec4(0.),vec4(1.));
  return swFoamCover(s,caps,density);
}

// Sum of short capillary-gravity waves: slope (xy) and Laplacian (z).
vec3 swWave(vec2 X,float t,vec2 dir,float len,float phase){
  float k=6.2831853/len;
  float om=sqrt(9.81*k+.0000743*k*k*k);
  float s=dot(dir,X)*k-om*t+phase;
  float a=.055/k;
  return vec3(dir*(a*k*cos(s)),-a*k*k*sin(s));
}
vec3 swRipples(vec2 X,float t,float size,float fp){
  vec3 r=vec3(0.);
  float l=size;
  r+=swWave(X,t,vec2(.81,.59),l,.3)*(1.-smoothstep(l*.12,l*.4,fp));
  l=size*.71;
  r+=swWave(X,t,vec2(-.45,.89),l,1.7)*(1.-smoothstep(l*.12,l*.4,fp));
  l=size*.53;
  r+=swWave(X,t,vec2(.97,-.24),l,4.1)*(1.-smoothstep(l*.12,l*.4,fp));
  l=size*.41;
  r+=swWave(X,t,vec2(.2,.98),l,2.6)*(1.-smoothstep(l*.12,l*.4,fp));
  l=size*.31;
  r+=swWave(X,t,vec2(-.88,.47),l,5.3)*(1.-smoothstep(l*.12,l*.4,fp));
  l=size*.23;
  r+=swWave(X,t,vec2(.6,-.8),l,.9)*(1.-smoothstep(l*.12,l*.4,fp));
  return r;
}

float swInside(vec2 xz){
  vec2 q=(xz-swDomain.xy)*swDomain.zw;
  float mx=min(q.x,1.-q.x)/swDomain.z;
  float mz=xz.y-swDomain.y;
  float top=(1.-q.y)/swDomain.w;
  // Reflected water leaves the solver at another height than the train alone.
  // A short hand-over turns that step into a straight bright slope.
  return swSat(min(min(mx/.25,smoothstep(0.,2.2,mz)),top/.2));
}
float swFarEta(vec2 xz){
  vec2 q=vec2((xz.x-swFar.x)*swFar.y,(swFar.w-xz.y)*swFar.z);
  // The outer samples of the offshore image are texel centres.
  vec2 at=q*(vec2(1.)-swFarGrid.xy)+.5*swFarGrid.xy;
  return swGrid.w+read_swFarWave(at,0.).r*(1.-smoothstep(.85,1.,q.y));
}
// Quadratic B-spline over the solver cells. Straight interpolation lets a
// front race through the thin part of a cell, then wait for the next one
// to fill. A pair of cells costs one filtered tap, so 3x3 cells cost four.
vec4 swTaps(vec2 q){
  vec2 texel=swGrid.x*swDomain.zw;
  vec2 g=q/texel;
  vec2 c=floor(g);
  vec2 f=g-c;
  vec2 far=.5*f*f;
  vec2 mid=.5+f-f*f;
  return vec4((c-.5+mid/(1.-far))*texel,(c+1.5)*texel);
}
vec2 swTapShare(vec2 q){
  vec2 g=q/(swGrid.x*swDomain.zw);
  vec2 f=g-floor(g);
  return .5*f*f;
}
vec4 swSmoothFlow(vec2 q){
  vec4 t=swTaps(q);
  vec2 s=swTapShare(q);
  return mix(mix(read_swFlow(t.xy,0.),read_swFlow(t.zy,0.),s.x),mix(read_swFlow(t.xw,0.),read_swFlow(t.zw,0.),s.x),s.y);
}
vec4 swSmoothMem(vec2 q){
  vec4 t=swTaps(q);
  vec2 s=swTapShare(q);
  return mix(mix(read_swMem(t.xy,0.),read_swMem(t.zy,0.),s.x),mix(read_swMem(t.xw,0.),read_swMem(t.zw,0.),s.x),s.y);
}
vec4 swSmoothCoord(vec2 q){
  vec4 t=swTaps(q);
  vec2 s=swTapShare(q);
  return mix(mix(read_swCoord(t.xy,0.),read_swCoord(t.zy,0.),s.x),mix(read_swCoord(t.xw,0.),read_swCoord(t.zw,0.),s.x),s.y);
}
// Film thickness at its edge. The root of the depth rises steadily while a
// cell fills, so its spline gives the edge an even speed.
float swFilm(vec2 q){
  vec2 texel=swGrid.x*swDomain.zw;
  vec2 g=q/texel;
  vec2 c=floor(g);
  vec2 f=g-c;
  vec3 wx=vec3(.5*(1.-f.x)*(1.-f.x),.5+f.x-f.x*f.x,.5*f.x*f.x);
  vec3 wy=vec3(.5*(1.-f.y)*(1.-f.y),.5+f.y-f.y*f.y,.5*f.y*f.y);
  vec2 o=c+.5;
  vec3 a=sqrt(max(vec3(0.),vec3(read_swFlow((o+vec2(-1.,-1.))*texel,0.).y,read_swFlow((o+vec2(0.,-1.))*texel,0.).y,read_swFlow((o+vec2(1.,-1.))*texel,0.).y)));
  vec3 b=sqrt(max(vec3(0.),vec3(read_swFlow((o+vec2(-1.,0.))*texel,0.).y,read_swFlow(o*texel,0.).y,read_swFlow((o+vec2(1.,0.))*texel,0.).y)));
  vec3 d=sqrt(max(vec3(0.),vec3(read_swFlow((o+vec2(-1.,1.))*texel,0.).y,read_swFlow((o+vec2(0.,1.))*texel,0.).y,read_swFlow((o+vec2(1.,1.))*texel,0.).y)));
  float e=dot(wy,vec3(dot(a,wx),dot(b,wx),dot(d,wx)));
  return e*e;
}
float swSurface(vec2 xz){
  float wgt=swInside(xz);
  float far=swFarEta(xz);
  if(wgt<=0.){
    return far;
  }
  float sim=swSmoothFlow((xz-swDomain.xy)*swDomain.zw).r;
  return mix(far,sim,wgt);
}

// First crossing of the view ray into water, before the opaque hit.
vec2 swTrace(vec3 V,float tEnd){
  float hi=swGrid.w+.62;
  float lo=swGrid.w-.45;
  float ey=swEye.y;
  if(V.y>-.00001&&ey>hi){
    return vec2(-1.,0.);
  }
  float t0=0.;
  if(ey>hi){
    t0=(ey-hi)/(-V.y);
  }
  float t1=tEnd;
  if(V.y<0.){
    t1=min(t1,(ey-lo)/(-V.y));
  }
  if(t1<=t0){
    return vec2(-1.,0.);
  }
  float span=t1-t0;
  float farness=smoothstep(6.,60.,span);
  float steps=10.+floor(18.*smoothstep(.6,6.,span));
  float prev=t0;
  float found=-1.;
  for(int i=1;i<=28;i++){
    if(float(i)>steps){break;}
    float f=float(i)/steps;
    float tt=t0+span*mix(f,f*f,farness);
    vec3 p=swEye.xyz+V*tt;
    if(p.y<swSurface(vec2(p.x,p.z))){
      found=tt;
      break;
    }
    prev=tt;
  }
  if(found<0.){
    return vec2(-1.,0.);
  }
  float a=prev;
  float b=found;
  for(int k=0;k<7;k++){
    float m=.5*(a+b);
    vec3 p=swEye.xyz+V*m;
    if(p.y<swSurface(vec2(p.x,p.z))){
      b=m;
    }else{
      a=m;
    }
  }
  return vec2(b,1.);
}

// Analytic sun occlusion and reflection hits by the near stones.
float swBlock(vec3 P,vec3 dir,vec4 S){
  if(S.w<=0.){
    return 0.;
  }
  vec3 d=S.xyz-P;
  float a=dot(d,dir);
  if(a<=0.||length(d)<S.w*1.02){
    return 0.;
  }
  float m=length(d-dir*a);
  return 1.-smoothstep(S.w*.78,S.w*1.05+a*.01,m);
}
float swStones(vec3 P,vec3 dir){
  float s=0.;
${(e=>w.map(e).join(`
`))(e=>`  s=max(s,swBlock(P,dir,${e}));`)}
  return s;
}

vec3 swAmbient(vec3 n){
  return mix(swHemiGround.rgb,swHemiSky.rgb,.5+.5*n.y)*swHemiSky.w;
}
float swSpecular(vec3 N,vec3 V,float a){
  vec3 H=normalize(swSun.xyz-V);
  float nh=swSat(dot(N,H));
  float a2=a*a;
  float dd=nh*nh*(a2-1.)+1.;
  float D=a2/(3.14159*dd*dd);
  float nl=swSat(dot(N,swSun.xyz));
  float nv=max(.12,dot(N,-V));
  return min(D*nl*.25/(nv*.5+.5),40.);
}
vec3 swFoamLight(vec3 N,float vis){
  float wrap=swSat(dot(N,swSun.xyz)*.55+.45);
  vec3 sun=swSunColor.rgb*swSun.w*wrap*vis;
  return vec3(.84,.85,.84)*(sun+swAmbient(N))*.3183;
}
vec3 swBody(vec3 silt,vec3 cdom){
  vec3 sc=silt+vec3(.035,.05,.055);
  vec3 alb=sc/(sc+lakeAbsorption+cdom+.015);
  vec3 e=swSunColor.rgb*swSun.w*max(.15,swSun.y)*.8+swAmbient(vec3(0.,1.,0.))*3.14159;
  return e*alb*vec3(.035,.076,.083);
}

vec3 swScene(vec2 uv,float z){
  vec3 c=read_swColor(uv,0.).rgb;
  vec2 px=swClip.zw;
  float zl=swLinear(swDepthAt(uv-vec2(px.x,0.)));
  float zr=swLinear(swDepthAt(uv+vec2(px.x,0.)));
  float zd=swLinear(swDepthAt(uv-vec2(0.,px.y)));
  float zu=swLinear(swDepthAt(uv+vec2(0.,px.y)));
  float edge=max(max(abs(zl-z),abs(zr-z)),max(abs(zd-z),abs(zu-z)))/z;
  float e=smoothstep(.015,.07,edge);
  if(e<=0.){
    return c;
  }
  vec3 s=read_swColor(uv+vec2(px.x*.7,0.),0.).rgb+read_swColor(uv-vec2(px.x*.7,0.),0.).rgb+
    read_swColor(uv+vec2(0.,px.y*.7),0.).rgb+read_swColor(uv-vec2(0.,px.y*.7),0.).rgb;
  return mix(c,s*.25,e*.55);
}
vec3 swNormal(vec2 uv,vec3 G,vec3 V){
  vec2 px=swClip.zw;
  vec3 pr=swPos(uv+vec2(px.x,0.));
  vec3 pl=swPos(uv-vec2(px.x,0.));
  vec3 pu=swPos(uv+vec2(0.,px.y));
  vec3 pd=swPos(uv-vec2(0.,px.y));
  vec3 ax=pr-G;
  if(length(G-pl)<length(ax)){
    ax=G-pl;
  }
  vec3 ay=pu-G;
  if(length(G-pd)<length(ay)){
    ay=G-pd;
  }
  vec3 n=normalize(cross(ax,ay)+vec3(0.,.000001,0.));
  if(dot(n,V)>0.){
    n=-n;
  }
  return n;
}

// Opaque ground: wet darkening, glassy sheen after the backwash, stranded foam.
vec3 swGround(vec3 base,vec3 G,vec3 V,vec3 Ng,float fp,float vis){
  float inside=swInside(vec2(G.x,G.z));
  vec2 q=(vec2(G.x,G.z)-swDomain.xy)*swDomain.zw;
  vec4 mem=swSmoothMem(q)*inside;
  vec4 hydraulics=swSmoothFlow(q);
  float above=G.y-hydraulics.x+hydraulics.y;
  float lift=smoothstep(.024,.043,above)*inside;
  // Rock dries in runs and patches, never along one clean contour.
  // Seen from the side: a ground projection would smear down the flanks.
  vec2 flank=vec2(G.x+.7*G.z,1.2*G.y+.35*(G.x-G.z));
  float runs=swDetail(flank*1.3,fp*1.3).b-.5;
  float wetStone=1.-smoothstep(mem.w-.045,mem.w+.04,G.y+.11*runs);
  float wetIn=mix(mem.y,max(wetStone*.85,mem.y*.4),lift);
  float splash=(1.-smoothstep(swGrid.w+.02,swGrid.w+.5,G.y))*.85;
  float W=mix(splash,wetIn,inside);
  float gloss=mem.z*(1.-.6*lift);
  vec2 groundXZ=vec2(G.x,G.z);
  vec4 wetDetail=swDetail(mix(groundXZ,flank,step(.5,lift))*1.22,fp*1.22);
  W=swSat(W+.16*(wetDetail.b-.5)*W);
  vec3 c=base*mix(vec3(1.),vec3(.42,.415,.41),W);
  // Raised foam edge self-shadows the thin sheet beyond the moving front.
  vec2 towards=vec2(swSun.x,swSun.z)*.035*swDomain.zw;
  vec4 up=read_swFlow(q+towards,0.);
  float lip=smoothstep(.002,.026,up.x-G.y)*smoothstep(.001,.02,up.y);
  c*=1.-.48*lip*inside*(1.-smoothstep(.002,.014,hydraulics.y));
  float cosv=max(.03,dot(Ng,-V));
  float fr=waterFresnel(cosv);
  vec3 R0=reflect(V,Ng);
  vec3 R=vec3(R0.x,abs(R0.y),R0.z);
  vec3 env=swSky(R)*(1.-.72*swStones(G,R));
  c+=env*fr*(.35*W*W+.78*gloss);
  float rough=mix(.32,.07,gloss);
  c+=swSunColor.rgb*swSun.w*swSpecular(Ng,V,rough)*fr*(.25*W*W+.74*gloss)*vis;
  float F=mem.x;
  if(F>.045&&hydraulics.y<.009){
    float stranded=1.-smoothstep(.001,.009,hydraulics.y);
    vec4 fa=swFoamPattern(groundXZ,F*swWater.y*.56,fp);
    vec3 fl=swFoamLight(Ng,vis);
    c=mix(c,fl*fa.y,fa.x*.81*stranded*(1.-lift)*smoothstep(.52,.9,Ng.y));
  }
  return c;
}

vec3 swShade(vec2 uv){
  vec3 ray=swRayAt(uv);
  float rl=length(ray);
  vec3 V=ray/rl;
  float depth=swDepthAt(uv);
  bool sky=depth>.9999995;
  float vz=swLinear(depth);
  if(sky){
    vz=swClip.y*4.;
  }
  vec3 G=swEye.xyz+ray*vz;
  float tG=vz*rl;
  float fpp=swSunColor.w;
  vec3 col=swSky(V);
  vec3 Ng=vec3(0.,1.,0.);
  float visG=1.;
  if(!sky){
    Ng=swNormal(uv,G,V);
    visG=1.-swStones(G,swSun.xyz);
    float fpG=tG*fpp/max(.15,abs(dot(Ng,V)));
    col=swGround(swScene(uv,vz),G,V,Ng,fpG,visG);
  }
  vec2 tr=swTrace(V,tG);
  float dist=tG;
  if(tr.y>.5){
    vec3 P=swEye.xyz+V*tr.x;
    dist=tr.x;
    vec2 xz=vec2(P.x,P.z);
    float inside=swInside(xz);
    vec2 q=(xz-swDomain.xy)*swDomain.zw;
    vec4 flow=swSmoothFlow(q);
    vec4 mem=swSmoothMem(q);
    vec4 co=swSmoothCoord(q);
    vec2 vel=vec2(flow.z,flow.w)*inside;
    float F=mem.x*inside;
    vec2 X=xz+mix(vec2(co.z,co.w),vec2(co.x,co.y),swGrid.y)*inside;
    float fp=tr.x*fpp/max(.08,-V.y);
    float e=max(swGrid.x*.7,tr.x*.01);
    float s1=swSurface(xz+vec2(e,0.));
    float s2=swSurface(xz-vec2(e,0.));
    float s3=swSurface(xz+vec2(0.,e));
    float s4=swSurface(xz-vec2(0.,e));
    float s0=swSurface(xz);
    vec2 slope=vec2(s1-s2,s3-s4)/(2.*e);
    float sl=length(slope);
    if(sl>.4){
      slope*=.4/sl;
    }
    float waterDepth=8.;
    if(!sky){
      waterDepth=max(0.,P.y-G.y);
    }
    float speed=length(vel);
    // Viscosity damps capillary ripples in a film of a few millimetres;
    // the wave field is patchy, never a regular grating.
    float turb=(.18+speed*.29+F*.19)*smoothstep(.002,.03,waterDepth)*(.35+.9*swValue(X*2.7+vec2(swEye.w*.21,3.)));
    vec4 fine=swDetail(xz*.68-vec2(.024,.043)*swEye.w,fp*.68);
    vec4 chop=swDetail(vec2(.8*xz.x+.6*xz.y,.8*xz.y-.6*xz.x)*.27+vec2(.019,-.05)*swEye.w,fp*.27);
    vec3 nearR=swRipples(xz,swEye.w*.28,.69,fp)*.32*min(turb,1.3)*swWater.z;
    nearR+=vec3((vec2(fine.x,fine.y)-.5)*.092+(vec2(chop.x,chop.y)-.5)*.145,0.)*swWater.z*smoothstep(.002,.054,waterDepth);
    vec3 farR=swRipples(xz*.5+vec2(swEye.w*.05,0.),swEye.w*.48,2.4,fp*.5)*.64;
    farR+=vec3((vec2(chop.x,chop.y)-.5)*.19,0.);
    farR*=swWater.z;
    // The shallow spectrum keeps definition out to the edge of the
    // simulated cove. Vary direction over the swell to avoid parallel bands.
    vec4 breeze=swDetail(vec2(xz.x+.14*chop.x,xz.y*.56)-vec2(.014,.019)*swEye.w,.79*fp);
    vec3 rip=mix(farR,nearR,inside);
    vec2 gust=vec2(breeze.x-.5,breeze.y-.5);
    rip+=vec3(gust*.12+(vec2(fine.x,fine.y)-.5)*.043,0.)*smoothstep(.085,.44,waterDepth)*swWater.z;
    slope+=vec2(rip.x,rip.y);
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    float cosv=max(.02,dot(N,-V));
    float fr=waterFresnel(cosv);
    float vis=1.-swStones(P,swSun.xyz);
    // Refraction to the bed, rejected where the sample lies in front of the film.
    vec3 T=refract(V,N,.7502);
    float drop=max(.0004,waterDepth);
    vec3 B=P+T*(drop/max(.22,-T.y));
    vec2 ub=swProject(B);
    // Fade the shift at the screen boundary so refraction cannot cut
    // foreground silhouettes in two as the projected bed leaves the view.
    vec2 shift=ub-uv;
    vec2 margin=min(uv,vec2(1.)-uv);
    ub=uv+shift*smoothstep(vec2(0.),abs(shift)*2.+vec2(.002),margin);
    float db=swDepthAt(ub);
    float ok=step(swViewZ(P)-.005,swLinear(db))*step(.001,ub.x)*step(ub.x,.999)*step(.001,ub.y)*step(ub.y,.999);
    vec2 us=mix(uv,ub,ok);
    float bedSky=step(.9999995,swDepthAt(us));
    vec3 bed=read_swColor(us,0.).rgb*vec3(.45,.46,.48)*(1.-bedSky);
    // Caustics: focusing by the surface curvature over the bed depth.
    vec3 Ls=refract(-swSun.xyz,vec3(0.,1.,0.),.7502);
    float lap=rip.z+(s1+s2+s3+s4-4.*s0)/(e*e)*.26;
    float focus=1./max(.28,1.+.25*drop*lap*swWater.w);
    float caustic=clamp(focus-1.,-.55,2.2)*smoothstep(.002,.025,drop)*(1.-smoothstep(.8,3.,drop));
    // Foam above the bed throws small shadows along the refracted sun.
    vec2 entry=xz-vec2(Ls.x,Ls.z)*(drop/max(.3,-Ls.y));
    vec2 qe=(entry-swDomain.xy)*swDomain.zw;
    float shade=swSat(read_swMem(qe,0.).x*swInside(entry)*(.55+.6*swValue(entry*30.)))*min(1.,swWater.y);
    // A broad caustic caul in the clear shallows. Its footprint grows
    // with distance, and suspended foam attenuates the focused sunlight.
    // In clear shoals two filtered folds of the existing wave texture
    // form broad, moving light bands. The alternate path uses the same
    // two texture reads as the fine caul on the swash tongue.
    if(swSkyB.w>0.){
      float span=max(.125,swSkyB.w);
      vec2 pool=entry/span;
      vec2 drift=vec2(-.031,.066)*swEye.w/span;
      vec4 fold=swDetail(pool*.57+drift,max(.036,fp*.57/span));
      vec4 fold2=swDetail(pool*.43+vec2(.047,-.034)*swEye.w/span+vec2(fold.x,fold.y)*.105,max(.029,fp*.43/span));
      float bowGlow=1.-smoothstep(.0,.078,abs(fold.b-.49));
      float seam=1.-smoothstep(.0,.063,abs(fold2.b-.49));
      float lines=(bowGlow+seam)*.35+bowGlow*seam*.54-.185;
      caustic+=lines*min(1.,swWater.w)*smoothstep(.04,.21,drop)*(1.-smoothstep(1.,2.,drop))*(1.-smoothstep(.008,.04,fp/span));
    }else{
      vec4 fold=swDetail(entry*.57+vec2(-.011,.019)*swEye.w,fp*.57);
      vec4 fold2=swDetail(entry*.48+vec2(.017,-.008)*swEye.w+vec2(fold.x,fold.y)*.055,fp*.48);
      float caul=abs(fold.b+fold2.b-.995);
      float lines=(1.-smoothstep(.009,.058,caul))*.47-.075;
      caustic+=lines*min(1.,swWater.w)*smoothstep(.09,.4,drop)*(1.-smoothstep(1.,2.,drop))*(1.-smoothstep(.005,.025,fp));
    }
    bed*=(1.+caustic*vis)*(1.-.5*shade);
    float path=length(B-P);
    float incoming=drop/max(.3,-Ls.y);
    float stir=swSat(speed*.55+F*.6);
    // Suspended sand scatters; dissolved and living matter absorb blue, which
    // turns the deeper water of the cove green-teal over the pale bed.
    vec3 silt=vec3(.52,.63,.64)*(swWater.x*(.17+.85*stir)*smoothstep(0.,.04,drop)+.08);
    vec3 cdom=vec3(.78,.21,.115)+vec3(.03,.07,.26)*swWater.x;
    vec3 under=waterColumnLight(bed,swBody(silt,cdom),silt+cdom,path,incoming,drop);
    vec3 R0=reflect(V,N);
    vec3 R=vec3(R0.x,abs(R0.y)+.002,R0.z);
    vec3 refl=swSky(normalize(R));
    refl=mix(refl,refl*.12,swStones(P,normalize(R)));
    float rough=.045+.08*min(1.,turb)*inside+.03*(1.-inside)+min(.25,fp*.6);
    vec3 spec=swSunColor.rgb*swSun.w*swSpecular(N,V,rough)*fr*vis;
    vec3 water=under*(1.-fr)+refl*fr+spec;
    // Foam, carried by the flow.
    // The foam itself starts a cell behind the edge of the water and left a
    // dark line there. Let the roller overhang its own foot.
    vec2 cell=swGrid.x*swDomain.zw;
    vec2 heel=q-vec2(0.,1.5*cell.y);
    float heelRise=swSmoothFlow(heel).r-flow.r;
    float ahead=swSmoothMem(heel).x*inside*smoothstep(.006,.03,heelRise);
    // The toe spills unevenly along the crest. Its lobes ride with the bore
    // and change slowly, they are not fixed to the ground it crosses.
    float lobe=.62*swValue(vec2(xz.x*1.55+3.7,swEye.w*.55))+.38*swValue(vec2(xz.x*4.3+.6*xz.y,swEye.w*.8+9.));
    float spill=.03+.3*smoothstep(.36,.72,lobe)+.07*swValue(vec2(xz.x*13.,xz.y*5.-swEye.w*3.));
    vec2 toe=q-vec2(0.,spill*swDomain.w);
    float rise=swSmoothFlow(toe).r-flow.r;
    ahead=max(ahead,swSmoothMem(toe).x*inside*smoothstep(.012,.045,rise));
    F=max(F,ahead);
    if(F>.045){
      // At the foot of a bore the pattern of the water ahead meets that of
      // the roller within a cell. Widen the footprint by this compression,
      // or the squeezed pores alias into a dotted line.
      vec4 along=(read_swCoord(q+vec2(0.,.5*cell.y),0.)-read_swCoord(q-vec2(0.,.5*cell.y),0.))/swGrid.x;
      vec4 aside=(read_swCoord(q+vec2(.5*cell.x,0.),0.)-read_swCoord(q-vec2(.5*cell.x,0.),0.))/swGrid.x;
      float squeeze=min(24.,max(1.,max(max(length(vec2(aside.x,1.+along.y)),length(vec2(aside.z,1.+along.w))),max(length(vec2(1.+aside.x,along.x)),length(vec2(1.+aside.z,along.z))))));
      float froth=F*swWater.y*(1.-.79*smoothstep(.055,.218,flow.y));
      // Include the distance travelled during a short shutter interval
      // in the footprint. A fast sheet carries rafts, not strobing pores.
      float shutter=min(.018,speed*.006);
      // Broad gaps that ride with the roller keep it from being one even bar.
      vec2 wide=vec2(.21,.13);
      float clump=mix(swDetail((xz+vec2(co.z,co.w))*wide+vec2(.37,.61),fp*.2).b,swDetail((xz+vec2(co.x,co.y))*wide,fp*.2).b,swGrid.y);
      froth*=mix(1.,.22+1.25*smoothstep(.34,.62,clump),smoothstep(.02,.07,flow.y)*smoothstep(.25,.7,speed));
      // Small openings and torn lace behind the toe, never at its very edge:
      // there the foam has to stay on the edge of the water.
      float tear=.6*swDetail(vec2(xz.x*.9-.3*xz.y,xz.y*.5-swEye.w*.31),fp*.9).b+.4*swDetail(vec2(xz.x*2.1+.5*xz.y,xz.y*1.3-swEye.w*.8),fp*2.1).b;
      froth*=1.-.7*smoothstep(.01,.06,rise)*(1.-smoothstep(.012,.04,heelRise))*smoothstep(.47,.62,tear+.2*(.5-lobe));
      vec4 fa=swBubbles(xz,co,froth,sqrt(fp*fp+shutter*shutter)*mix(1.,squeeze,smoothstep(1.7,5.,squeeze)));
      vec3 fl=swFoamLight(N,vis);
      float cover=fa.x*smoothstep(0.,.0018,waterDepth+.0005);
      float volume=.58+.42*smoothstep(.001,.031,flow.y);
      fl*=fa.y*volume*(.78+.32*fa.w);
      water=mix(water,fl,cover*.95);
      water+=fl*fa.z*.24*cover;
    }
    // Film edge on the ground under this pixel, broken by the material texture.
    float thick=1.;
    if(!sky){
      thick=swSurface(vec2(G.x,G.z))-G.y;
      thick+=(fine.b-.5)*.0024*(1.-smoothstep(.003,.012,thick));
    }
    float film=smoothstep(0.,.0028,thick)*mix(1.,smoothstep(.0006,.0024,swFilm(q)),inside);
    col=mix(col,water,film);
  }
  float haze=1.-exp(-dist*swSkyA.w);
  if(sky&&tr.y<.5){
    haze=0.;
  }
  return mix(col,swSkyA.rgb*.94,haze);
}
`,D=`varying vec2 swCoordUV; void main(){swCoordUV=uv;gl_Position=vec4(position.xy,0.,1.);}`,O={colour:e=>`vec4 read_${e}(vec2 q,float m){return textureLod(${e},q,m);}`,map:e=>`vec4 read_${e}(vec2 q,float m){return textureLod(${e},q,m);}`,depth:e=>`float read_${e}(vec2 q){return textureLod(${e},q,0.).x;}`},se=[`varying vec2 swCoordUV;`,...Object.entries(T).map(([e,t])=>`uniform ${t} ${e};`),...Object.keys(E).map(e=>`uniform highp sampler2D ${e};`),...Object.entries(E).map(([e,t])=>O[t](e)),oe,`void main(){gl_FragColor=vec4(swShade(swCoordUV),1.);`,`#include <tonemapping_fragment>`,`#include <colorspace_fragment>`,`}`].join(`
`),k=e=>new Uint16Array(e),A=[`sun`,`sunlight`,`horizon`,`zenith`,`hemiSky`,`hemiGround`];async function ce({renderer:e,swash:t,offshore:n,stones:r=[],sun:i=[-.38,.62,-.69],sunlight:a=[1,.955,.9],intensity:o=2.7,horizon:s=[.63,.68,.73],zenith:u=[.29,.42,.6],haze:C=.0042,hemiSky:ae=[.62,.68,.76],hemiGround:w=[.42,.39,.35],ambient:O=1.05,turbidity:ce=1,foam:j=1.05,ripples:le=1,caustics:M=1,causticScale:N=0}={}){if(!Number.isFinite(N)||N<0)throw RangeError(`Expected a nonnegative causticScale`);if(!e?.isWebGPURenderer&&!e?.isWebGLRenderer)throw TypeError(`Expected a Three.js renderer`);let P=t?.backend===`webgpu`;if(P&&t.renderer!==e)throw TypeError(`Swash and renderer must share a device`);if(!t||!P&&typeof t.pack!=`function`||!n?.update)throw TypeError(`Expected a swash solver and an offshore field`);if(e.logarithmicDepthBuffer||e.capabilities?.logarithmicDepthBuffer)throw RangeError(`Swash water does not support a logarithmic depth buffer`);let F={sun:i,sunlight:a,intensity:o,horizon:s,zenith:u,haze:C,hemiSky:ae,hemiGround:w,ambient:O,turbidity:ce,foam:j,ripples:le,caustics:M,causticScale:N};function ue(e,t){if(!Object.hasOwn(F,e))throw TypeError(`Unknown swash water setting: `+e);if(A.includes(e)?!(Array.isArray(t)&&t.length===3&&t.every(Number.isFinite)):!Number.isFinite(t))throw RangeError(`Invalid `+e);if(e===`causticScale`&&t<0)throw RangeError(`Expected a nonnegative causticScale`)}for(let[e,t]of Object.entries(F))ue(e,t);let I=!!e.isWebGPURenderer;if(I&&(await e.init(),!e.backend?.isWebGPUBackend))throw TypeError(`Use WebGLRenderer for WebGL 2`);let L=I||e.extensions.has(`EXT_color_buffer_float`)||e.extensions.has(`EXT_color_buffer_half_float`),R=new re(1,1,{type:L?m:g,depthTexture:new f(1,1),minFilter:l,magFilter:l,generateMipmaps:!1});R.texture.name=`Swash opaque colour`;let{nx:z,nz:B}=t,V=P?null:{flow:new Float32Array(4*z*B),mem:new Float32Array(4*z*B),coord:new Float32Array(4*z*B)},H=(e,t,n)=>{let r=new ne(k(4*e*t),e,t,y,m);return r.minFilter=r.magFilter=l,r.generateMipmaps=!1,r.name=n,r.needsUpdate=!0,r},[U,de,W]=P?t.maps:[H(z,B,`Swash flow`),H(z,B,`Swash memory`),H(z,B,`Swash material`)];function G(e,t){let n=e.image.data;if(typeof Float16Array==`function`)new Float16Array(n.buffer).set(t);else for(let e=0;e<t.length;e++)n[e]=ee.toHalfFloat(t[e]);e.needsUpdate=!0}let fe=H(n.columns,n.rows,`Swash offshore`),pe=new Uint8Array(262144),K=2654435769^t.nx*7919;for(let e=0;e<pe.length;e++)K^=K<<13,K^=K>>>17,K^=K<<5,pe[e]=K>>>0&255;let q=new ne(pe,256,256,y,g);q.wrapS=q.wrapT=b,q.minFilter=q.magFilter=l,q.generateMipmaps=!1,q.needsUpdate=!0;let me=x(37921),he=S(),J={};for(let e of Object.keys(T))J[e]={value:new p(0,0,0,0)};let ge={swColor:R.texture,swDepth:R.depthTexture,swFlow:U,swMem:de,swCoord:W,swFarWave:fe,swNoise:q,swGrain:me,swCaps:he};for(let[e,t]of Object.entries(ge))J[e]={value:t};function _e(e={}){let t=Object.entries(e);for(let[e,n]of t)ue(e,n);for(let[e,n]of t)F[e]=Array.isArray(n)?[...n]:n;J.swSun.value.set(...F.sun,0).normalize().w=F.intensity,J.swSunColor.value.set(...F.sunlight,J.swSunColor.value.w),J.swSkyA.value.set(...F.horizon,F.haze),J.swSkyB.value.set(...F.zenith,F.causticScale),J.swHemiSky.value.set(...F.hemiSky,F.ambient),J.swHemiGround.value.set(...F.hemiGround,0),J.swWater.value.set(F.turbidity,F.foam,F.ripples,F.caustics)}_e(),J.swDomain.value.set(t.minX,t.minZ,1/(t.maxX-t.minX),1/(t.maxZ-t.minZ)),J.swGrid.value.set(t.cell,1/z,1/B,t.level),J.swFar.value.set(n.minX,1/(n.maxX-n.minX),1/n.distance,n.edge),J.swFarGrid.value.set(1/n.columns,1/n.rows,0,0);let ve=[...r].sort((e,t)=>t.r-e.r).slice(0,16);ve.forEach((e,t)=>J[`swStone`+t].value.set(e.x,e.y+e.ry*.25,e.z,Math.cbrt(e.rx*e.ry*e.rz)*1.05));let Y;if(I){let{createGpuPass:e}=await ie(async()=>{let{createGpuPass:e}=await import(`./wgsl-x3z7udFz.js`);return{createGpuPass:e}},__vite__mapDeps([0,1]),import.meta.url);Y=await e(J,{inputs:T,images:E,body:oe,entry:`swShade`})}else Y=new c({name:`WateryJS swash`,uniforms:J,vertexShader:D,fragmentShader:se,depthTest:!1,depthWrite:!1});let X=new v(new _(2,2),Y);X.frustumCulled=!1,I&&(X.onBeforeRender=Y.userData.sync);let ye=new h;ye.add(X);let be=new d(-1,1,1,-1,0,2),Z=new te,xe=-1,Se=NaN,Ce=0,we=0,Q=!1,Te=0;function Ee(e){let r=t.displayClock??t.clock??e;(xe!==t.tick||Se!==r)&&(xe=t.tick,Se=r,J.swGrid.value.y=t.displayBlend??t.blend,P||(t.pack(V.flow,V.mem,V.coord),G(U,V.flow),G(de,V.mem),G(W,V.coord)),G(fe,n.update(r-2*(t.glide??0))),Te++)}let $=null,De=0;async function Oe(e){let t=++De;if($?.object?.removeFromParent(),$=null,!e)return;let n=e.object??await e.prepare(R.depthTexture);Q||t!==De||(ye.add(n),$=e)}function ke(n,r,i,a=null){if(Q||t.disposed)throw Error(`Swash water has been disposed`);if(!Number.isFinite(i))throw RangeError(`Expected finite seconds`);if(!r?.isPerspectiveCamera)throw TypeError(`Expected a perspective camera`);we=i,Ee(i),a?Z.set(a.width,a.height):e.getDrawingBufferSize(Z);let o=Math.max(1,Z.x),s=Math.max(1,Z.y);R.setSize(o,s),r.updateMatrixWorld();let c=r.matrixWorld.elements,l=r.projectionMatrix.elements;J.swEye.value.set(c[12],c[13],c[14],i),J.swRight.value.set(c[0],c[1],c[2],0),J.swUp.value.set(c[4],c[5],c[6],0),J.swBack.value.set(c[8],c[9],c[10],0),J.swLens.value.set(.5*l[0],.5*l[5],.5-.5*l[8],.5-.5*l[9]),J.swClip.value.set(r.near,r.far,1/o,1/s),J.swFarGrid.value.z=e.reversedDepthBuffer||e.capabilities?.reversedDepthBuffer||r.reversedDepth?1:0,J.swSunColor.value.w=2/(l[5]*s),$?.frame(r,i,R.depthTexture,null,s);let u=e.getRenderTarget(),d=e.autoClear,f=e.getActiveCubeFace?.()??0,p=e.getActiveMipmapLevel?.()??0;try{e.autoClear=!0,e.setRenderTarget(R),e.render(n,r),a===u?e.setRenderTarget(a,f,p):e.setRenderTarget(a),e.render(ye,be)}finally{e.setRenderTarget(u,f,p),e.autoClear=d}Ce++}function Ae(){if(!Q){if(Q=!0,$?.object?.removeFromParent(),R.dispose(),!P)for(let e of[U,de,W])e.dispose();for(let e of[fe,q,me,he])e.dispose();X.geometry.dispose(),Y.dispose()}}return{set:_e,setSplash:Oe,render:ke,dispose:Ae,material:Y,measure:e=>t.measure(e),get stats(){return{renderer:I?`webgpu`:`webgl2`,hdr:L,cells:z*B,cell:t.cell,rate:t.rate,simulation:t.backend,simulationBytes:t.bytes,width:R.width,height:R.height,frame:Ce,time:we,uploads:Te,stones:ve.length,disposed:Q}}}}var j={sun:[-.93,.475,-.118],sunlight:[1,.89,.7],intensity:5,hemiSky:[.46,.66,.9],hemiGround:[.46,.39,.29],ambient:.73,turbidity:.42,horizon:[.44,.66,.8],zenith:[.07,.27,.54]},le={sun:[-.714,.41,.57],intensity:4.25,turbidity:.25,ripples:1.05,caustics:1.36,causticScale:1.39},M={cove:{eye:[-1.97,1.72,2.99],target:[.26,.035,.66],drift:.04},macro:{eye:[-.32,1.65,2.45],target:[.05,.09,1.52],drift:.025},reef:{eye:[1.32,4.65,-7.08],target:[.17,-.12,-3.48],drift:.055},profile:{eye:[-2.64,.48,1.73],target:[.25,.085,.9],drift:.02}};async function N({r:c,scene:l,camera:d,params:f,seed:p,fixed:ee,inputs:m,invalidate:te,quality:ne={level:1}}){let h=e({seed:p}),g=t({seed:p,anchor:6,depth:.4}),_=await r({renderer:c,backend:f.get(`solver`)??`auto`,beach:h,waves:g}),v=n({train:g,profile:e=>h.profileAt(0,e)-h.level,edge:_.minZ}),y=await ce({renderer:c,swash:_,offshore:v,stones:h.stones,...j});if(!ee){let e=ae(c,l);if(e){try{y.render(l,d,0)}finally{e.release()}e.finish().catch(()=>{}),await new Promise(e=>setTimeout(e))}}let b=o(l,h,{seed:p,...j}),re=f.get(`spray`)===`0`?null:await a({renderer:c,seed:p,level:h.level-.4,sun:j.sun,diffuse:j.sunlight.map(e=>e*1.9),ambient:[.78,.79,.8],budget:6e3,source:s(i({beach:h,waves:g,cell:.14,rate:60}))});await y.setSplash(re),d.near=.03,d.far=900,d.updateProjectionMatrix();let x={yaw:0,pitch:0,zoom:1,view:null},S=new u,C=new u,w=new u,T=0;function E(e,t,n){let r=M[n]??M.cove;x.view!==n&&Object.assign(x,{yaw:0,pitch:0,zoom:1,view:n});let i=m.keys,a=Math.min(.1,Math.max(0,t));i.has(`ArrowLeft`)&&(x.yaw+=.8*a),i.has(`ArrowRight`)&&(x.yaw-=.8*a),i.has(`ArrowUp`)&&(x.pitch+=.5*a),i.has(`ArrowDown`)&&(x.pitch-=.5*a),(i.has(`Equal`)||i.has(`NumpadAdd`))&&(x.zoom*=Math.exp(-.9*a)),(i.has(`Minus`)||i.has(`NumpadSubtract`))&&(x.zoom*=Math.exp(.9*a)),x.zoom=Math.min(2.6,Math.max(.4,x.zoom)),C.fromArray(r.target),w.fromArray(r.eye).sub(C);let o=w.length(),s=Math.atan2(w.x,w.z),c=Math.asin(w.y/o);s+=r.drift*Math.sin(e*.11+.4)+(m.yaw||0)+x.yaw,c+=.4*r.drift*Math.sin(e*.083)+(m.pitch||0)*.6+x.pitch;let l=Math.max(0,1-d.aspect);o*=(m.zoom||1)*x.zoom*(1+.85*l),c=Math.min(1.45,Math.max(.02,c+.1*l)),S.set(Math.sin(s)*Math.cos(c),Math.sin(c),Math.cos(s)*Math.cos(c)).multiplyScalar(o).add(C);let u=h.bed(S.x,S.z)+.06;S.y<u&&(S.y=u),Number.isFinite(m.height)&&(S.y=Math.max(u,m.height)),d.position.copy(S),d.lookAt(C),d.updateMatrixWorld()}function oe(e){for(let t of b.boats){let{x:n,z:r,yaw:i,length:a}=t.userData,o=Math.cos(i)*a*.4,s=-Math.sin(i)*a*.4,c=v.heightAt(n+o,r+s,e),l=v.heightAt(n-o,r-s,e),u=v.heightAt(n-s*.4,r+o*.4,e),d=v.heightAt(n+s*.4,r-o*.4,e);t.position.y=h.level+.25*(c+l+u+d)-a*.02,t.rotation.set(Math.atan2(d-u,a*.32)*.8,i,Math.atan2(c-l,a*.8)*.8,`YXZ`)}}let D=new AbortController,O,se,k,A,N=!1;async function P(){let{meadowPack:e,createShallows:t}=await ie(async()=>{let{meadowPack:e,createShallows:t}=await import(`./reef-Ck7DnRTZ.js`);return{meadowPack:e,createShallows:t}},__vite__mapDeps([2,3,4,5]),import.meta.url),n=await e(D.signal,`reef`);if(N)return;let r;A=e=>{if(e===2===r)return;let i=O?.group.visible;O?.dispose(),r=e===2,O=t(n,h,b.ground,r),l.add(O.group),i&&O.show(!0)},A(ne.level)}if(f.get(`view`)===`reef`)try{await P()}catch(e){throw L(),e}function F(e,t,n){if(!Number.isFinite(e))throw RangeError(`Expected finite time`);if(n===`reef`&&!O){if(k)throw k;se??=P().catch(e=>{k=e}).finally(()=>{N||te()})}let r=n===`reef`;if(O&&O.group.visible!==r){O.show(r);let{sun:e,intensity:t,turbidity:n,ripples:i,caustics:a,causticScale:o}=r?le:{...j,ripples:1,caustics:1,causticScale:0};b.light.position.fromArray(e).normalize().multiplyScalar(30).add(b.light.target.position),b.light.intensity=t,b.light.shadow.needsUpdate=!0,y.set({sun:e,intensity:t,turbidity:n,ripples:i,caustics:a,causticScale:o})}_.advance(Math.max(0,e)),T=e,E(e,t,n),r&&O?.update?.(d),oe(_.displayClock-2*(_.glide??0)),y.render(l,d,e)}async function ue(){let e=await _.measure();return{study:`swash`,value:Math.round(e.front*1e4)/1e4,unit:`m`,quantity:`Auflaufzunge: Wasserfront vor der Ruhewasserlinie (Mittel über 6 m Strand)`,wetArea:e.wetArea,volume:e.volume,foamArea:e.foamArea,reach:e.reach,speed:e.speed,time:e.time}}function I(){_.reset(),T=0}function L(){N||(N=!0,D.abort(),O?.dispose(),y.dispose(),re?.dispose(),_.dispose?.(),b.dispose())}return{water:y,draw:F,proof:ue,dispose:L,reset:I,setQuality(e){A?.(e)},resize(){te?.()},hint:`Drag or use arrows to look · Scroll to zoom`,get reef(){return O},get time(){return T}}}export{N as build};