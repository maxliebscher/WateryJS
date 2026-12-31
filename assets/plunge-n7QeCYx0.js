import{i as e}from"./slices-BmrQZT8j.js";import{B as t,Co as n,Dr as r,Gn as i,Ht as a,Is as o,Nn as s,Pt as c,Qr as l,Qt as u,So as d,Ts as f,V as p,Zi as m,Zr as h,do as g,jn as _,lo as v,mn as y,oo as b,pi as x}from"./three.core-BkCwB-2w.js";import{n as S,t as C}from"./dialect-D4WnydBN.js";var w=Object.fromEntries([`waPlume`,`waPlumeBox`,`waMistBox`,`waSurge`,...Array.from({length:8},(e,t)=>[`waJet`+t,`waMist`+t]).flat()].map(e=>[e,`vec4`]));function T(e,t,n,r,i=null){let a=t/8,o=e-t*.5+a*.5,s=new Float32Array(32),c={},l=[o,a,0,0],u=[0,0,0,0],d=new Float32Array(32),f=[0,0,0,0],p=[0,0,0,0],m;function h(e){if(m===e)return;let t=1/0,h=-1/0,g=0,_=0;l[2]=n(e);let v=1/0,y=-1/0,b=0,x=0;for(let n=0;n<8;n++){let i=o+n*a,l=n*4;c.mist=0,r(e,i,c);let u=Math.max(.012,c.depth),f=Math.max(.018,c.radius),p=Math.max(0,c.density);s[l]=c.z,s[l+1]=f,s[l+2]=u,s[l+3]=p,t=Math.min(t,c.z-f),h=Math.max(h,c.z+f),g=Math.max(g,u),_=Math.max(_,p);let m=Math.max(.012,c.lift??0),S=Math.max(.018,c.spread??0),C=c.front??c.z;d[l]=C,d[l+1]=S,d[l+2]=m,d[l+3]=Math.max(0,c.mist),v=Math.min(v,C-S),y=Math.max(y,C+S),b=Math.max(b,m),x=Math.max(x,d[l+3])}u[0]=t,u[1]=h,u[2]=l[2]-g*1.21,u[3]=a*1.73,f[0]=v,f[1]=y,f[2]=l[2]+1.1*b,f[3]=x,l[3]=_,i?.(e,p),m=e}function g(e,t,n,r){if(h(r),t>l[2]||t<u[2]||n<u[0]||n>u[1])return 0;let i=0;for(let r=0;r<8;r++){let c=4*r,d=(e-o-r*a)/u[3],f=(t-l[2])/s[c+2]+.21,p=(n-s[c])/s[c+1],m=Math.max(0,1-d*d-f*f-p*p);i+=m*m*s[c+3]}return i}return{update:h,refresh(){m=void 0},densityAt:g,cells:s,span:l,bounds:u,mist:d,mistBounds:f,surge:p}}var E=`
float waAirIntegral(float u){
  float s=u*u;
  return u*(1.+s*(-.6666667+.2*s));
}
vec2 waAirJet(vec3 eye,vec3 ray,float path,float station,vec4 jet,float above){
  if(jet.w<.0001)return vec2(.0);
  vec3 size=vec3(waPlumeBox.w*mix(1.,1.24,above),jet.z,jet.y);
  vec3 centre=vec3(waPlume.x+station*waPlume.y,waPlume.z+mix(-.21,.1,above)*jet.z,jet.x);
  vec3 a=(eye-centre)/size;
  vec3 d=ray/size;
  float dd=dot(d,d);
  float nearT=-dot(a,d)/dd;
  vec3 foot=a+d*nearT;
  float peak=1.-dot(foot,foot);
  if(peak<=.0)return vec2(.0);
  float radius=sqrt(peak/dd);
  float lo=max(.0,nearT-radius);
  float hi=min(path,nearT+radius);
  if(hi<=lo)return vec2(.0);
  float integral=waAirIntegral((hi-nearT)/radius)-waAirIntegral((lo-nearT)/radius);
  float weight=jet.w*peak*peak*radius*integral;
  return vec2(weight,weight*clamp(nearT,lo,hi));
}
// Airborne droplets occupy a different volume from the bubbles below
// the impact. Clip to the first opaque or water surface along this ray.
// Sum the smooth volumes first, then bend their sum with one slow, blurred
// pattern. Fine noise per station reads as a printed cloud on dark walls.
vec3 waMistLight(vec3 rgb,vec3 eye,vec3 sight,vec2 uv){
  vec3 ray=normalize(sight);
  float d=read_waSheetDepth(uv);
  if(waOpt.w>.5)d=1.-d;
  float path=min(waDistance(uv),waClip.x/((1.-d)+d*(waClip.x/waClip.y)));
  float reach=min(23.,length(sight)*path);
  vec3 end=eye+reach*ray;
  if(min(eye.z,end.z)>waMistBox.y||max(eye.z,end.z)<waMistBox.x||
      min(eye.y,end.y)>waMistBox.z||max(eye.y,end.y)<waPlume.z)return rgb;
  if(ray.y<-.00001)reach=min(reach,(waPlume.z-eye.y)/ray.y);
  vec2 air=vec2(.0);
  for(int j=0;j<int(waInside.z);j++){
    vec4 jet=waMist0;
    ${Array.from({length:7},(e,t)=>`if(j==`+(t+1)+`)jet=waMist`+(t+1)+`;`).join(`
    `)}
    // Two unequal wisps leave a fall past its ends, one twice as far.
    float at=float(j);
    if(waChart.x<1.5){
      if(j==0)at-=1.9;
      if(j==7)at+=.95;
    }
    air+=waAirJet(eye,ray,reach,at,jet,1.);
  }
  float mass=air.x*waChart.z;
  if(mass<.0004)return rgb;
  float t=air.y/air.x;
  vec3 p=eye+ray*t;
  // Wisps slide outwards from the middle of the fall and lean, so the two
  // sides never mirror each other. They are long along their own path.
  vec2 away=vec2(p.x-waPlume.x-3.5*waPlume.y,p.z-.5*(waMistBox.x+waMistBox.y));
  float outward=sqrt(dot(away,away)+.3);
  float rise=p.y-waPlume.z;
  float clock=waChart.y;
  float lod=max(3.1,log2(max(.001,t*waClip.w*256./waLens.y)));
  float broad=read_waNoise(vec2(.31*outward-.052*clock,.47*rise+.19*away.x-.11*away.y-.021*clock),lod).a;
  float wisp=read_waNoise(vec2(.52*outward-.13*clock,1.25*rise-.34*away.x+.23*away.y+.16*broad-.047*clock),lod).a;
  // Thin out upwards long before the volume ends, higher under some wisps.
  float tall=rise/max(.01,waMistBox.z-waPlume.z);
  // A lens inside the cloud must not fog over.
  mass*=(1.-smoothstep(.04,.6+.7*broad,tall))*smoothstep(.2,1.9,t);
  // The core stays closed. Only the thin margin opens into single wisps.
  float core=1.-exp(-1.6*mass);
  float open=smoothstep(.34,.76,.45*broad+.55*wisp);
  float opacity=.47*(1.-exp(-mass*mix(.12+1.7*open,.72+.5*open,core)));
  float back=pow(max(.0,dot(ray,waSun.xyz)),4.);
  vec3 light=waSky.rgb*.47+waLight.rgb*(.16+.4*back)*min(1.2,waSun.w);
  return mix(rgb,mix(light,waTone.rgb*1.2+waSky.rgb*.36,.42),opacity);
}
vec3 waAerated(vec3 rgb,vec3 eye,vec3 ray,float path,float pixel){
  if(waPlume.w<.001||path<.001||waVolume.w<=.0)return rgb;
  float reach=min(14.,path);
  vec3 end=eye+ray*reach;
  if(min(eye.z,end.z)>waPlumeBox.y||max(eye.z,end.z)<waPlumeBox.x||
      max(eye.y,end.y)<waPlumeBox.z||min(eye.y,end.y)>waPlume.z)return rgb;
  // Free air above the basin contributes no bubble extinction.
  vec3 beginAt=eye;
  float skip=.0;
  if(eye.y>waPlume.z){
    if(ray.y>=-.00001)return rgb;
    skip=(waPlume.z-eye.y)/ray.y;
    beginAt=eye+skip*ray;
    reach-=skip;
  }else if(ray.y>.00001)reach=min(reach,(waPlume.z-eye.y)/ray.y);
  if(reach<=.0)return rgb;
  vec2 air=vec2(.0);
  for(int j=0;j<int(waInside.z);j++){
    vec4 jet=waJet0;
    ${Array.from({length:7},(e,t)=>`if(j==`+(t+1)+`)jet=waJet`+(t+1)+`;`).join(`
    `)}
    air+=waAirJet(beginAt,ray,reach,float(j),jet,.0);
  }
  if(air.x<=.0001)return rgb;
  float t=air.y/air.x+skip;
  vec3 p=eye+ray*t;
  float lod=max(.0,log2(max(.001,t*pixel*123.)));
  vec2 q=vec2(p.x+.66*p.z,p.y-.32*p.z);
  float warp=read_waNoise(q*.47-vec2(.04,.11)*waClock.x,lod).a;
  vec2 chart=q+vec2(.27,.18)*(warp-.5);
  float core=read_waNoise(chart*1.13+vec2(-.02,.36)*waClock.x,lod+.41).a;
  float g=read_waNoise(chart*4.8-vec2(.0,.68)*waClock.x,lod+1.15).a;
  // Single bright bubbles suit the thin surf. In the dense boil under a fall
  // they only flicker.
  float flecks=.5;
  float pale=.55;
  if(waChart.x>1.5){
    pale=1.;
    flecks=read_waNoise(chart*17.4-vec2(.1,2.4)*waClock.x,lod+1.62).a;
  }
  float opacity=1.-exp(-air.x*max(.1,.53+1.91*(core-.5)+.74*g+.41*(flecks-.5))*waVolume.w);
  float depth=max(.0,waPlume.z-p.y);
  vec3 illumination=waSky.rgb*(.24+.29*waSun.w)*exp(-depth*1.44);
  vec3 glow=mix(waTone.rgb,illumination,(.74+.25*g)*pale)+waSky.rgb*.42*smoothstep(.64,.84,flecks);
  vec3 loss=exp(-waExtinction()*t);
  return mix(rgb,glow*loss+waTone.rgb*(vec3(1.)-loss)*.81,opacity);
}
`,D=`
uniform highp sampler2D profileMap;
uniform vec4 clockData;
uniform vec4 shape;
varying vec3 sheetNormal;
varying vec3 sheetFilm;
varying vec3 sheetView;

float waGridHash(vec2 p){
  vec2 q=p-floor(p/vec2(127.,113.))*vec2(127.,113.);
  float s=17.*q.x+43.*q.y+7.*q.x*q.y;
  float k=s-251.*floor(s/251.);
  float v=k*(k+31.);
  return (v-257.*floor(v/257.))/128.-1.;
}
float waGridBand(vec2 p){
  vec2 q=floor(p);
  vec2 f=smoothstep(vec2(.0),vec2(1.),fract(p));
  float a=mix(waGridHash(q),waGridHash(q+vec2(1.,.0)),f.x);
  float b=mix(waGridHash(q+vec2(.0,1.)),waGridHash(q+vec2(1.)),f.x);
  return mix(a,b,f.y);
}
// Calm water has wider folds and next to no fine octave.
float waGridFroth(vec2 p,float calm){
  vec2 q=p*(1.-.36*calm);
  float fine=.33-.23*calm;
  return (1.-fine)*waGridBand(3.86*q+vec2(.91*q.y,-.91*q.x))+fine*waGridBand(8.34*q+vec2(-3.32*q.y,3.32*q.x));
}
// Water climbs a stone in .2 s and drains off it in .8 s, then rests.
// The beat wanders along the contour, so no two sides rise together.
float waGridLap(vec2 p,float seconds){
  float at=seconds/1.55+.9*waGridBand(1.7*p);
  float n=floor(at);
  float f=at-n;
  float size=.5+.5*fract((n-128.*floor(n/128.))*.7548777);
  return size*smoothstep(.0,.13,f)*(1.-smoothstep(.13,.66,f));
}
// One of three samples drifting a third of a cycle apart. Raised cosines
// keep the sum and the energy of their weights constant. Two samples would
// beat twice per cycle. Each pass reads a fresh piece, so nothing loops.
float waGridParcel(vec2 p,vec2 flow,float fresh,float clock,float i,float calm){
  float at=clock+i*.33333333;
  float age=fract(at);
  float n=floor(at);
  float id=3.*(n-128.*floor(n/128.))+i;
  vec2 q=p-flow*((age-.5)*.81)+fresh*(fract(id*vec2(.7548777,.5698403))-vec2(.5));
  return waGridFroth(q,calm)*(1.-cos(6.2831853*age));
}
vec4 waDisplace(vec4 p,vec4 a,vec4 clockData,vec4 shape){
  if(clockData.w>.5)return p;
  float at=clockData.x/.81;
  float s=dot(a.xy,a.xy);
  float fresh=.9*(1.-exp(-8.*s));
  float grain=waGridParcel(p.xz,a.xy,fresh,at,.0,shape.x)+waGridParcel(p.xz,a.xy,fresh,at,1.,shape.x)+waGridParcel(p.xz,a.xy,fresh,at,2.,shape.x);
  grain*=.33333333/sqrt(.5+.5*exp(-10.5*s));
  // A negative amplitude marks the contact with a stone: no relief there,
  // the water only climbs and drains.
  float relief=max(.0,a.w);
  float y=p.y+a.z+relief*(grain+.43*grain*grain-.038);
  if(a.w<.0)y-=a.w*waGridLap(p.xz,clockData.x);
  float air=clamp(p.w*(.88+.77*grain)+max(.0,grain-.29)*relief*3.1,.0,1.);
  return vec4(p.x,y,p.z,air);
}

vec4 readGrid(ivec2 cell,bool lower){
  ivec2 origin=clamp(cell,ivec2(0,lower?int(shape.w):0),ivec2(clockData.yz)-1)*ivec2(2,1);
  vec4 a=texelFetch(profileMap,origin+ivec2(1,0),0);
  vec4 p=waDisplace(texelFetch(profileMap,origin,0),a,clockData,shape);
  if(lower)p.y-=a.z;
  return p;
}
void main(){
  int n=int(clockData.y);
  ivec2 c=ivec2(gl_VertexID%n,gl_VertexID/n);
  bool lower=c.y>=int(clockData.z);
  if(lower)c.y-=int(clockData.z);
  vec4 point=readGrid(c,lower);
  vec3 u=readGrid(c+ivec2(1,0),lower).xyz-readGrid(c-ivec2(1,0),lower).xyz;
  vec3 v=readGrid(c+ivec2(0,1),lower).xyz-readGrid(c-ivec2(0,1),lower).xyz;
  vec3 normal=lower?cross(u,v):cross(v,u);
  sheetNormal=normal*inversesqrt(max(1.e-16,dot(normal,normal)));
  vec4 chart=texelFetch(profileMap,c*ivec2(2,1)+ivec2(1,0),0);
  vec2 film=clockData.w>1.5 ? chart.xy : vec2(1.);
  if(lower)film.y=min(film.y,chart.w);
  if(clockData.w>2.5)film.x=film.x*10.-7.;
  sheetFilm=vec3(point.w,film);
  sheetView=(modelViewMatrix*vec4(point.xyz,1.)).xyz;
  gl_Position=projectionMatrix*vec4(sheetView,1.);
}
`,O=`
varying vec3 sheetNormal;
varying vec3 sheetFilm;
uniform vec4 clockData;
void main(){
  if(sheetFilm.z<0.)discard;
  vec2 oct=sheetNormal.xz/max(1.e-7,dot(abs(sheetNormal),vec3(1.)));
  if(sheetNormal.y<0.)oct=(1.-abs(oct.yx))*(step(vec2(0.),oct)*2.-1.);
  // Keep the low part of a metre label near zero in the fp16 target.
  // Encode after interpolation so triangles can span a tile boundary.
  vec2 film=sheetFilm.xy;
  if(clockData.w>2.5){
    float tile=clamp(floor(4.*film.y+.5),-24.,24.);
    film=vec2(tile+.875*clamp(film.x,.0,1.),film.y-.25*tile);
  }
  gl_FragColor=vec4(.5+.5*oct,film);
}`;function k({columns:e,rows:r,sample:i,deform:a,profile:s,overturn:f=!1}){if(![e,r].every(e=>Number.isInteger(e)&&e>=2&&e<=1024)||typeof i!=`function`||a!=null&&typeof a!=`function`)throw TypeError(`Expected a 2D water grid and a sampler`);let m=e*r,g=s?.freeFrom;if(g!=null&&(!Number.isInteger(g)||g<0||g>=r-1||s.type!==2))throw RangeError(`Invalid free sheet interval`);let _=g==null?m:2*m,v=new Float32Array(m*3),b=new Float32Array(_*3),x=new Float32Array(_*3),S=new Float32Array(m),C=_>=65535?Uint32Array:Uint16Array,w=6*(e-1),T=w*(r-1),E=new C(T+(g==null?0:T-w*g)),k={x:0,y:0,z:0,foam:0};for(let t=0,n=0,a=0;t<r;t++)for(let o=0;o<e;o++,n++){if(k.x=k.y=k.z=k.foam=0,i(o/(e-1),t/(r-1),k,n),!Number.isFinite(k.x+k.y+k.z+k.foam))throw RangeError(`Invalid sheet point`);v[3*n]=k.x,v[3*n+1]=k.y,v[3*n+2]=k.z,S[n]=k.foam,o<e-1&&t<r-1&&(E[a++]=n,E[a++]=n+e,E[a++]=n+1,E[a++]=n+e,E[a++]=n+e+1,E[a++]=n+1)}if(g!=null){for(let e=g*w,t=T;e<T;e+=3)E[t++]=m+E[e],E[t++]=m+E[e+2],E[t++]=m+E[e+1];b.set(v,3*m)}let A=new p;A.setAttribute(`position`,new t(b,3).setUsage(u)),A.setAttribute(`color`,new t(x,3).setUsage(u)),A.setIndex(new t(E,1));let j;if(s){let t=new Float32Array(m*8);for(let e=0;e<m;e++){let n=e*8;t[n]=v[e*3],t[n+1]=v[e*3+1],t[n+2]=v[e*3+2],t[n+3]=S[e],s.write?s.write(t,n+4,e):(t[n+4]=1,t[n+5]=1)}let n=new c(t,2*e,r,void 0,y);n.needsUpdate=!0,j={profileMap:{value:n},clockData:{value:new o(0,e,r,s.type)},shape:{value:new o(...s.shape??[0,0,0,0])}},g!=null&&(j.shape.value.w=g),A.attributes.position.array.set(v)}let M=new h(A,s?new n({uniforms:j,side:2,vertexShader:D,fragmentShader:O,toneMapped:!1}):new l({side:2,vertexColors:!0,toneMapped:!1}));M.frustumCulled=!1;let N=new d;N.add(M);let P=f?new d:null;function F(e){e.side=1;let t=new h(A,e);t.frustumCulled=!1,P.add(t)}if(f){if(!s)throw TypeError(`An overturned sheet needs a parameter profile`);F(new n({uniforms:j,vertexShader:D,fragmentShader:`
      varying vec3 sheetView;
      void main(){
        vec3 n=cross(dFdx(sheetView),dFdy(sheetView));
        float incidence=abs(dot(n,sheetView))*inversesqrt(max(1.e-28,dot(n,n)*dot(sheetView,sheetView)));
        gl_FragColor=vec4(-sheetView.z,incidence,0.,-1.);
      }`,toneMapped:!1}))}let I,L=!1,R,z,B=async(e,t)=>{L||await R?.warm(e,t)};function V(t,n,i,o,c=!0){if(L)throw Error(`Sheet disposed`);if(!Number.isFinite(t))throw RangeError(`Invalid time`);if(j){if(!R&&s.accelerate&&i&&(n||i.extensions?.has(`EXT_color_buffer_float`))&&(R=s.accelerate(n),z=j.profileMap.value,j.profileMap.value=R.texture,I=void 0),n&&M.material.isShaderMaterial&&(M.material.dispose(),M.material=n.gridMaterial(j),P&&(P.children[0].material.dispose(),P.clear(),F(n.gridMaterial(j,!0)))),R&&t!==I&&i)R.update(i,o,t),I=t;else if(!R&&s.advance&&t!==I){let e=j.profileMap.value;s.advance(e.image.data,t),e.needsUpdate=!0,I=t}j.clockData.value.w=f&&c?3:s.type,j.clockData.value.x=t;return}if(I!==void 0&&(!a||t===I))return;for(let e=0,n=0;e<m;e++,n+=3)k.x=v[n],k.y=v[n+1],k.z=v[n+2],k.foam=S[e],a&&a(k,t,e),b[n]=k.x,b[n+1]=k.y,b[n+2]=k.z,x[n+2]=Math.min(1,Math.max(0,k.foam));let l=e*3;for(let t=0,n=0;t<r;t++)for(let i=0;i<e;i++,n+=3){let a=i?n-3:n,o=i+1<e?n+3:n,s=t?n-l:n,c=t+1<r?n+l:n,u=b[o]-b[a],d=b[o+1]-b[a+1],f=b[o+2]-b[a+2],p=b[c]-b[s],m=b[c+1]-b[s+1],h=b[c+2]-b[s+2],g=m*f-h*d,_=h*u-p*f,v=p*d-m*u,y=1/Math.max(1e-14,Math.abs(g)+Math.abs(_)+Math.abs(v));g*=y,v*=y;let S=_<0?(1-Math.abs(v))*(g<0?-1:1):g,C=_<0?(1-Math.abs(g))*(v<0?-1:1):v;x[n]=.5+.5*S,x[n+1]=.5+.5*C}A.attributes.position.needsUpdate=A.attributes.color.needsUpdate=!0,I=t}return{scene:N,backScene:P,update:V,warm:B,geometry:A,refresh(){I=void 0},dispose(){L||(L=!0,A.dispose(),M.material.dispose(),P?.children[0].material.dispose(),R?(R.dispose(),z.dispose()):j?.profileMap.value.dispose())}}}function A(e=!1){let t=new v(1,1,{depthTexture:new a(1,1),type:e?s:f,minFilter:r,magFilter:r,generateMipmaps:!1});return t.texture.name=`WateryJS normals and aeration`,t}async function j(e,t,n,r=t,i=e.getRenderTarget()){let a=[],o=e.getRenderTarget(),s=e.getActiveCubeFace?.()??0,c=e.getActiveMipmapLevel?.()??0;t.traverse(e=>{a.push([e,e.visible,e.frustumCulled]),e.visible=!0,e.frustumCulled=!1});let{depth:l,stencil:u}=e,d;try{i&&e.isWebGPURenderer&&(e.depth=i.depthBuffer,e.stencil=i.stencilBuffer),e.setRenderTarget(i),d=e.isWebGPURenderer?e.compileAsync(t,n,r):e.compile(t,n,r)}finally{e.setRenderTarget(o,s,c),e.isWebGPURenderer&&(e.depth=l,e.stencil=u);for(let[e,t,n]of a)e.visible=t,e.frustumCulled=n}if(e.isWebGPURenderer)return void await d;for(let t of d)for(;;){let n=e.properties.get(t).programs;if(!n||[...n.values()].every(e=>e.isReady()))break;await new Promise(e=>setTimeout(e,20))}}async function M(e,t,n){if(e.isWebGPURenderer||!e.shadowMap.enabled)return;let r=null;if(n.traverseVisible(e=>{e.isDirectionalLight&&e.castShadow&&e.shadow.map&&(r??=e)}),!r)return;let a=new _;t.traverse(e=>{let t=e.customDepthMaterial;if(!e.isMesh||!e.castShadow||!t)return;let n=e.isInstancedMesh?new i(e.geometry,t,1):new h(e.geometry,t);t.side=e.material.shadowSide??[1,0,2][e.material.side],a.add(n)}),a.children.length&&await j(e,a,r.shadow.camera,n,r.shadow.map);for(let e of a.children)e.isInstancedMesh&&e.dispose()}function N(e,t,n){let r=new c(e,t,n,void 0,y);return r.needsUpdate=!0,r}function P(e,t){let n=/LOAD\((\w+),([^,()]+),([^,()]+)\)/g,r=e=>e.replace(n,`textureLoad($1,vec2i($2,$3),0)`),i=e=>e.replace(n,`texelFetch($1,vec2i($2,$3),0)`).replace(/(\w+): texture_2d<f32>/g,`sampler2D $1`);return{wgsl:S(r(e),r(t)).wgsl,glsl:S(i(e),i(t)).glsl}}function F(e,{name:t,columns:i,rows:a,code:s,control:l,rail:u,noise:f,raw:p=!1,runout:_,prepare:S,frost:C}){let w=p?f:Uint8Array.from(f,e=>Math.round(e*127.5+127.5)),T=new c(w,256,256,b,p?y:void 0);T.minFilter=T.magFilter=p?x:r,T.wrapS=T.wrapT=g,T.needsUpdate=!0;let E=new o(0,2*i,a,0),D=new v(2*i,a,{type:y,depthBuffer:!1,minFilter:x,magFilter:x});D.texture.name=`WateryJS · `+t+` grid`;let O=(t,r)=>e?e.gridPass(t.wgsl,E,[{map:l},{map:u},{map:T,sampler:!p},...r?[r]:[]]):new n({uniforms:{clock:{value:E},control:{value:l},rail:{value:u},grain:{value:T},runout:{value:r?.map??null}},vertexShader:`varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,.5,1.);}`,fragmentShader:`varying vec2 vUV;uniform vec4 clock;uniform sampler2D control,rail,grain,runout;
`+t.glsl+`
void main(){gl_FragColor=sheetVertex(vUV,clock,control,rail,grain`+(r?`,runout`:``)+`);}`}),k=e=>(e.depthTest=e.depthWrite=e.toneMapped=!1,e.name=`WateryJS · `+t+` stations`,e),A=k(O(s,_&&{map:_.texture,sampler:!0})),M=null,N=()=>M||(M=new h(F.geometry,k(O(C.code(),{map:C.table()}))),M.frustumCulled=M.visible=!1,P.add(M),M),P=new d,F=new h(new m(2,2),A);F.frustumCulled=!1,P.add(F);function I(e,t,n){E.x=n,S(n,E),l.needsUpdate=!0;let r=!!C?.frozen();r&&N(),M&&(M.visible=r),F.visible=!r,e.setRenderTarget(D),e.render(P,t)}return{texture:D.texture,update:I,warm:(e,t)=>j(e,N(),t,P,D),dispose(){D.dispose(),A.dispose(),M?.material.dispose(),F.geometry.dispose(),l.dispose(),u.dispose(),T.dispose()}}}var I={step:.08,ages:40,life:1.7,speed:.62},L={low:-.196,normal:0,high:.122};function R(e,t){return t===`cycle`?`
fn plungeHead(time:f32)->f32{
  let t:f32=time-16.*floor(time/16.);
  return ${C(e-.187)}+.293*(smoothstep(.42,1.22,t)-smoothstep(2.45,3.8,t))+.187*(smoothstep(4.6,6.8,t)-smoothstep(12.1,15.2,t));
}`:`
fn plungeHead(time:f32)->f32{return ${C(e+L[t])};}`}function z(e,t,n,r,i){let{step:a,ages:o,life:s,speed:c}=I;return`
  let o:vec4f=LOAD(control,i,0);
  let r:vec4f=LOAD(rail,i,id.y);
  let v:f32=f32(id.y)/(clock.z-1.);
  let z:f32=${C(t)}-.25+v*3.53${e?``:`+v*v*v*v*v*v*12.3`};
  let x:f32=r.x;
  let d:f32=z-o.x;
  let rel:f32=z-o.w;
  if(id.x!=2*i){return vec4f(.78+.12*clamp(rel*.63,.0,1.),1.,.0,.0);}
  // Deep inside a bank. No visible triangle uses this vertex.
  if(r.y<.0){return vec4f(x,clock.w,z,.0);}
  let lowWave:f32=plungeNoise(vec2f(1.45*x+.45*r.z+.28*t,1.75*z-1.62*t),grain);
  let boil:f32=plungeNoise(vec2f(x*3.2+lowWave*.51+.53*r.z,z*3.1-3.*t),grain);
  let run:f32=max(.0,rel);
  let tau:f32=min(3.,run*(1.15+.35*run));
  let span:f32=clock.y*.5-1.;
  let lane:f32=(((f32(i)/span-.5)*1.34+(.1*r.z+.05*lowWave)*smoothstep(.0,.9,run)*${C(1/r)})/(1.+.1*run)+.5)*span;
  let lead:f32=1.-LOAD(control,0,${o/4+1}).x;
  let fresh:f32=plungeRecall(lane,lead,span,control);
  let stock:f32=plungeRecall(lane,min(${C(o-1.001)},lead+tau*${C(1/a)}),span,control);
  let born:f32=t-tau;
  let tear:f32=plungeNoise(vec2f(4.6*x+.6*r.z,2.6*born),grain);
  let shred:f32=plungeNoise(vec2f(9.*x,5.1*born+3.),grain);
  // Three unequal boils, tabulated per column beside the running step.
  let heap:f32=LOAD(control,i,${o/4+1}).y;
  // Around the landing line the pool is all air, thinner between the boils.
  // It stands proud of a still surface that may share this place.
  let collar:f32=plungeBell((d-.05-.12*heap)*(6.4-1.6*heap))*smoothstep(.01,.2,o.y)*(.5+.5*heap);
  let crest:f32=plungeBell((d-.07-.16*heap-.07*lowWave-.07*r.z)*4.6)*sqrt(o.y);
  // Bubble trail resurfacing downstream of the older impact line.
  let trail:f32=smoothstep(.0,.28,rel)*exp(-1.72*max(.0,rel-.29))*o.z;
  let sheet:f32=plungeBell(d*7.26)*o.y;
  var lift:f32=.0;
  var spume:f32=.0;
  for(var e:i32=0;e<${3*n};e=e+1){
    let hit:vec4f=LOAD(control,e,${o/4+2});
    let front:f32=.06+${C(c)}*hit.z;
    let band:f32=.085+.05*hit.z;
    let gap:vec2f=vec2f(x-hit.x,z-hit.y);
    let far:f32=front+2.7*band;
    if(hit.w>.0&&dot(gap,gap)<=far*far){
      let range:f32=length(gap);
      let q:f32=(range-front)/band;
      let fade:f32=1.-hit.z*${C(1/s)};
      if(range<.5){
        lift=lift+hit.w*plungeBell(range*7.4)*hit.z*(.198*exp(1.-4.5*hit.z)-.75*exp(1.-15.*hit.z));
        spume=spume+hit.w*plungeBell(range*6.1)*smoothstep(.0,.12,hit.z)*exp(-2.6*hit.z)*fade;
      }
      if(q>-2.7){lift=lift+hit.w*.036*smoothstep(.03,.2,hit.z)*fade*fade*plungeBell(q)*cos(2.1*q);}
    }
  }
  let rise:f32=crest*(.1+.9*heap)*(.014+.078*fresh+.042*boil+.048*lowWave)-(.012+.045*fresh)*sheet+.075*collar+
    trail*(.04*lowWave+.019*boil+.05*(stock-.5))+.7*lift;
${i?`
  // Under its lid the water is still and lies a little lower.
  let open:f32=smoothstep(-.035,.05,LOAD(runout,i,id.y).x-LOAD(control,0,${o/4+1}).z);`:``}
  let h:f32=${i?`open*`:``}r.y*(.011*lowWave+.008*boil+.008*r.w+rise/(1.+5.*max(.0,rise)));
  let weight:f32=${e?`1.-smoothstep(.34,.5,max(abs(v-.5),abs(f32(i)/(clock.y*.5-1.)-.5)))`:`1.`};
  let hold:f32=.05+.24*tau;
  let raft:f32=smoothstep(hold,hold+.34,.82*stock+.27*tear+.24*shred)*
    smoothstep(-.07,.1,d)*exp(-.5*tau)*(1.-smoothstep(2.1,3.,tau))*(.6+.16*boil);
  let body:f32=max(sheet*(.34+.6*fresh),crest*(.22+.74*fresh)*(.45+.55*heap));
  let froth:f32=smoothstep(.13,.74,body+(.32*shred+.16*boil)*smoothstep(.02,.2,body))*sqrt(o.y);
  return vec4f(x,clock.w+h*weight${i?`-.03*(1.-open)`:``},z,${i?`open*`:``}weight*clamp(max(collar,max(froth,raft))+.22*min(froth,raft)+.4*spume*(1.+.5*boil),.0,1.));`}function B(e,t,n,r,i){let a=e=>i?`min(${e},.06*(LOAD(runout,i,id.y).x-clock.w))`:e,o=t,s=C(n);return`
  let a:vec4f=LOAD(control,i,0);
  let b:vec4f=LOAD(control,i,1);
  if(id.y<${o}){
    let r:vec4f=LOAD(rail,i,id.y);
    let d:f32=r.z;
    let n:f32=plungeNoise(vec2f(r.x*3.9,(r.y-t*1.27)*3.3),grain);
    let surface:f32=plungeHead(t)+${e?`(1.-smoothstep(.39,1.34,d))*`:``}(.022*n+.016*plungeNoise(vec2f(r.x*1.6,r.y*1.55-t*2.15),grain));
    if(id.x!=2*i){return vec4f(.15*max(.0,1.-d/.45),${a(`mix(b.w,.12,smoothstep(.0,.65,d))`)},.0,.0);}
    return vec4f(r.x,mix(b.z,surface,smoothstep(.0,.62,d)),r.y,.37+.63*clamp((.075+.13*n)*(1.-smoothstep(.08,.84,d)),.0,1.));
  }
  let f:f32=f32(id.y-${o})/(clock.z-${C(o+1)});
  let age:f32=f*a.w;
  let time:f32=t-age;
  let up:f32=plungeHead(time);
  let x:f32=a.x;
  let na:f32=plungeNoise(vec2f(2.3*x+.24*time,1.78*time+4.2),grain);
  let nb:f32=plungeNoise(vec2f(x*6.41-.56*time,3.3*time-2.),grain);
  let nc:f32=plungeNoise(vec2f(14.86*x+.8*time,6.17*time),grain);
  // Critical depth over the higher of crest and tailwater, d=.71*headroom.
  let sill:f32=max(a.z,${s});
  let headroom:f32=up+.029*na+.014*nb+.005*nc-sill;
  let depth:f32=.71*max(.0,headroom);
  let u:f32=sqrt(9.81*depth)*1.28;
  let vy:f32=-.145-.122*u;
  let vx:f32=(b.x+.061*na+.024*nb)*smoothstep(.0,.085,depth);
  let vz:f32=max(.48,u*(1.+b.y+.075*nb+.04*nc));
  let churn:f32=.45*na+.37*nb+.18*nc;
  // Free flight; discharge q=d*u is conserved so thickness=q/speed.
  let fy:f32=vy-age*9.81;
  let thick:f32=depth*u/sqrt(vx*vx+fy*fy+vz*vz);
  let py:f32=sill+depth+age*(vy-.5*9.81*age);
  let fine:f32=plungeNoise(vec2f(x*22.2+1.5*age,8.2*time),grain);
  let remaining:f32=thick-.001-f*f*(.0028+.009*(.5+.5*fine));
  // The ends fray, strand by strand. Same terms as the CPU twin.
  let end:f32=${C(r)}*min(f32(i),clock.y*.5-1.-f32(i))/(clock.y*.5-1.);
  let hem:f32=end+.012-sqrt(f)*(.03+.2*clamp(.42+.45*plungeNoise(vec2f(.4*x+31.,2.1*time),grain)+.8*plungeNoise(vec2f(7.*x,8.3*time+7.),grain),.0,1.));
  let thread:f32=smoothstep(.46,.8,.5+.55*plungeNoise(vec2f(17.*x,2.6*time+9.),grain)+.35*plungeNoise(vec2f(6.3*x+5.,1.1*time),grain));
  let drip:f32=smoothstep(-.16,-.05,headroom)*smoothstep(.0,.12,f)*(.27+.6*thread)*smoothstep(.25,.55,end);
  let cover:f32=max(smoothstep(.0,.028,headroom)*smoothstep(-.008,.021,remaining)*smoothstep(.0,.07,hem),drip);
  // Signed wet margin: negative where the fragmenting jet has torn open.
  if(id.x!=2*i){
    let chord:f32=max(depth*u/vz,.004*drip);
    let late:f32=max(.0,age-.5);
    return vec4f(.15+.62*(min(age,.5)+late/(1.+late/.3)),${a(`max(min(min(headroom-.003,thick-.0019*f*f),.05*(cover-.22)),.05*(drip-.22))`)},chord,min(py,up+.032)-chord-(${s}));
  }
  let air:f32=clamp((.14+.26*f+.34*f*f+.39*churn+.18*fine+.13*(1.-smoothstep(.01,.048,thick)))*smoothstep(.02,.36,f),.0,1.);
  return vec4f(x+age*vx+f*.007*fine,min(py,up+.032),a.y+age*vz+.013*f*fine,.37*cover+.63*air*smoothstep(.68,1.,cover));`}var V=`
fn plungeNoise(p:vec2f,tex: texture_2d<f32>)->f32{
  let f:vec2f=fract(p);
  let v:vec2f=f*f*(vec2f(3.)-2.*f);
  let a:vec2i=vec2i(floor(p))&vec2i(255);
  let b:vec2i=(a+vec2i(1))&vec2i(255);
  let lo:f32=mix(LOAD(tex,a.x,a.y).r,LOAD(tex,b.x,a.y).r,v.x);
  let hi:f32=mix(LOAD(tex,a.x,b.y).r,LOAD(tex,b.x,b.y).r,v.x);
  return mix(lo,hi,v.y);
}`,ee=`
fn plungeKept(i:i32,n:i32,top:i32,tex: texture_2d<f32>)->f32{
  if(i<0||i>top){return .0;}
  let row:i32=n/4;
  let v:vec4f=LOAD(tex,i,row+1);
  let k:i32=n-4*row;
  return v[k];
}
fn plungeRecall(lane:f32,age:f32,span:f32,tex: texture_2d<f32>)->f32{
  let i:i32=i32(floor(lane));
  let n:i32=i32(floor(age));
  let top:i32=i32(span+.5);
  let u:f32=lane-floor(lane);
  return mix(mix(plungeKept(i,n,top,tex),plungeKept(i+1,n,top,tex),u),
    mix(plungeKept(i,n+1,top,tex),plungeKept(i+1,n+1,top,tex),u),age-floor(age));
}`;function te({pool:e=!1,local:t=!1,headRows:n,start:r=-1.62,level:i=0,stage:a=.89,flow:o=`normal`,lanes:s=9,width:c=4.1,frost:l=!1}={}){if(typeof e!=`boolean`||typeof t!=`boolean`||![r,i,a].every(Number.isFinite)||![`low`,`normal`,`high`,`cycle`].includes(o)||!e&&!(Number.isInteger(n)&&n>=1))throw RangeError(`Invalid plunge kernel`);return P(`
fn sheetVertex(uv0:vec2f,clock:vec4f,control: texture_2d<f32>,rail: texture_2d<f32>,grain: texture_2d<f32>${l?`,runout: texture_2d<f32>`:``})->vec4f{
  let id:vec2i=vec2i(uv0*clock.yz);
  let i:i32=id.x/2;
  let t:f32=clock.x;${e?z(t,r,s,c,l):B(t,n,i,c,l)}
}`,`
fn plungeBell(x:f32)->f32{return exp(-x*x);}${V}${e?ee:R(a,o)}`)}function ne(e,t,n){let r=t*n,i=new Float32Array(10*r),a=new Uint32Array(r),o=new Uint32Array(r);function s(r,s,c,l){let u=s%n*t+r%t,d=s*512+r,f=10*u;return(o[u]!==l||a[u]!==d)&&(e(r,s,c,i,f),o[u]=l,a[u]=d),f}return{data:i,vertex:s,stamps:o}}var H=2e-6,re=e=>Math.min(1,Math.max(0,e)),ie=(e,t,n,r,i)=>e+H>=Math.min(t,n,r,i)&&e-H<=Math.max(t,n,r,i),U=(e,t,n,r,i,a,o,s)=>i*e[t+s]+a*e[n+s]+o*e[r+s];function ae({columns:e,rows:t,poolRows:n,headRows:r,stations:i,rest:a,lips:o,approach:s,bed:c,limits:l,prepare:u,fall:d,pool:f}){let p=ne(d,32,Math.min(t,256)),m=ne(f,32,16),h=(t,n)=>n<r?s[4*(n*e+t)]:o[t].x,g=(t,n)=>n<r?s[4*(n*e+t)+1]:o[t].z,_=new Float64Array(r).fill(1/0),v=new Float64Array(r).fill(-1/0);for(let t=0;t<r;t++)for(let n=0;n<e;n++)_[t]=Math.min(_[t],g(n,t),g(n,t+1)),v[t]=Math.max(v[t],g(n,t),g(n,t+1));let y=o.map(e=>{let t={low:.48,high:1/0,duration:1/0};return l?.(e,t),{x:e.x,z:e.z,...t,dx:0,dzMin:0,dzMax:0}}),b=1/0,x=-1/0;for(let e of y)b=Math.min(b,e.z-.014),x=Math.max(x,e.z+e.duration*e.high+.014);let S,C=0;function w(t){if(t===S)return;if(!Number.isFinite(t))throw RangeError(`Invalid cascade time`);let n=u(t);for(let t=0;t<e;t++){let e=n[t],r=y[t];r.dx=.212*e+.0071,r.dzMin=r.low*e-.013,r.dzMax=Number.isFinite(r.high)?r.high*e+.013:1/0}++C>4294967295&&(p.stamps.fill(0),m.stamps.fill(0),C=1),S=t}let T=0,E,D,O,k=[];function A(e,t,n,r,i){let a=e[t],o=e[t+2],s=e[n]-a,c=e[n+2]-o,l=e[r]-a,u=e[r+2]-o,d=s*u-c*l;if(Math.abs(d)<1e-18)return;let f=((E-a)*u-(D-o)*l)/d,p=(s*(D-o)-c*(E-a))/d,m=1-f-p;if(Math.min(f,p,m)<-1e-9||U(e,t,n,r,m,f,p,5)<0)return;let h=U(e,t,n,r,m,f,p,1);if(h<=O)return;let g=Math.min(e[t+9],e[n+9],e[r+9])<0?O:Math.max(O,h-U(e,t,n,r,m,f,p,9));if(g>=h)return;let _=k[T]??{},v=T++;for(;v&&k[v-1].bottom>g;)k[v]=k[v-1],v--;k[v]=_,_.top=h,_.bottom=g;let y=e[t+1],b=e[n+1]-y,x=e[r+1]-y,S=b*u-c*x,C=s*x-b*l,w=Math.abs(d);if(_.topScale=w/Math.sqrt(S*S+d*d+C*C),g>O){let i=b-(e[n+9]-e[t+9]),a=x-(e[r+9]-e[t+9]),o=i*u-c*a,f=s*a-i*l;_.botScale=w/Math.sqrt(o*o+d*d+f*f)}_.vx=U(e,t,n,r,m,f,p,6),_.vy=U(e,t,n,r,m,f,p,7),_.vz=U(e,t,n,r,m,f,p,8);let A=U(e,t,n,r,m,f,p,3);_.foam=i?re((A-.37)/.63):A}function j(e,t,n){let{vertex:r,data:i}=e,a=r(t,n,S,C),o=r(t,n+1,S,C),s=r(t+1,n,S,C),c=r(t+1,n+1,S,C);ie(E,i[a],i[o],i[s],i[c])&&ie(D,i[a+2],i[o+2],i[s+2],i[c+2])&&(A(i,a,o,s,e===p),A(i,o,c,s,e===p))}function M(o){if(D>=i[0]&&D<=i[n-1]){let t=0,r=n-1;for(;r-t>1;){let e=t+r>>1;i[e]<=D?t=e:r=e}let s=(D-i[t])/(i[r]-i[t]),c=t*e*4,l=c+e*4,u=(e-1)*4,d=(1-s)*a[c]+s*a[l],f=(1-s)*a[c+u]+s*a[l+u];if(E>=d-H&&E<=f+H&&f>d){w(o);let n=Math.floor((e-1)*(E-d)/(f-d));for(let r=Math.max(0,n-1);r<=Math.min(e-2,n+1);r++)j(m,r,t)}}for(let t=0;t<r;t++)if(!(D<_[t]-H||D>v[t]+H))for(let n=0;n<e-1;n++)ie(E,h(n,t),h(n+1,t),h(n,t+1),h(n+1,t+1))&&ie(D,g(n,t),g(n+1,t),g(n,t+1),g(n+1,t+1))&&(w(o),j(p,n,t));if(D<b||D>x)return;w(o);let s=t-1-r;for(let t=0;t<e-1;t++){let e=y[t],n=y[t+1];if(E<Math.min(e.x-e.dx,n.x-n.dx)||E>Math.max(e.x+e.dx,n.x+n.dx))continue;let i=Math.min(e.z,n.z),a=Math.max(e.z,n.z),o=Math.min(e.dzMin,n.dzMin),c=Math.max(e.dzMax,n.dzMax);if(D+H<i-.013||D-H>a+c)continue;let l=Math.max(0,Math.floor(s*(D-a-H)/c)),u=o>0?Math.min(s-1,Math.floor(s*(D-i+H)/o)):s-1;for(let i=l;i<=u;i++){let a=(i+1)/s;E<Math.min(e.x-e.dx*a,n.x-n.dx*a)-H||E>Math.max(e.x+e.dx*a,n.x+n.dx*a)+H||j(p,t,i+r)}}}function N(e,t,n,r,i={}){E=e,D=n,O=c(E,D),T=0,M(r);let a,o,s=1/0,l=O,u=0,d=1/0;for(let e=0;e<T;){let n=k[e],r=n.bottom;for(a=k[e++];e<T&&k[e].bottom<=a.top+1e-8;)k[e].top>a.top&&(a=k[e]),e++;u++,d=Math.min(d,Math.abs(t-a.top)*a.topScale),r>O&&(d=Math.min(d,Math.abs(t-r)*n.botScale)),o||(l=r,t>=r&&t<a.top?(o=a,s=a.top):t<r&&(s=Math.min(s,r)))}let f=o??a;return i.height=a?.top??-1/0,i.layers=u,i.floor=l,i.bed=O,i.ceiling=s,i.wet=!!o,i.medium=o?`water`:t<O?`ground`:`air`,i.gap=o?-Math.max(d,1e-12):d,i.vx=f?.vx??0,i.vy=f?.vy??0,i.vz=f?.vz??0,i.foam=f?.foam??0,i}return{reset(){S=void 0},columnAt:N,topAt:(e,t,n,r)=>N(e,1/0,t,n,r)}}var W=e=>Math.max(0,Math.min(1,e)),G=(e,t,n)=>{let r=W((n-e)/(t-e));return r*r*(3-2*r)},oe=(e,t,n)=>e+(t-e)*n,se=e=>Math.exp(-e*e),ce=9.81,le=7;function ue(e,t,n=()=>e.centre){let{width:r,centre:i,level:a,stage:o,noise:s}=e,c=e.analyticFlow===`cycle`?o:e.head(0);function l(t,n={}){let r=e.lipAt(t),i=Math.max(r.crest,a),o=c-i,s=.71*Math.max(0,o),l=Math.sqrt(ce*s)*1.28;return n.x=t,n.z=r.z,n.crest=r.crest,n.room=o,n.start=i+s,n.vx=r.lateral*G(0,.085,s),n.vy=-.145-.122*l,n.vz=Math.max(.48,l*(1+r.ledge)),n.duration=(n.vy+Math.sqrt(n.vy*n.vy+2*ce*Math.max(0,n.start-a)))/ce,n}let u=Array.from({length:le},(e,t)=>({at:i+r*((t+.5+.42*s(17.3*t+3,2))/le-.5),half:.1+.05*s(9.1*t,7),power:.27+.08*s(5.7*t,13),n:t}));function d(e,t){let n=0;for(let r of u)n=Math.max(n,r.power*se((e-r.at-.09*s(3.1*r.n+1,1.7*t))/r.half));return n}let f={};function p(e,t,n=l(e,f).room){let a=.5*r-Math.abs(e-i),o=1-G(.02,.26,n),c=.06+.33*G(0,1.3,a)*(1-.55*o)+.19*t+.07*s(3.1*e,2.3*t+50)+.035*s(9.3*e,3.1*t+20)+d(e,t);return Math.max(.03,Math.min(.82,c))}function m(e,t,n,a){let o=.12+.46*G(.05,1.5,.5*r-Math.abs(e-i))+.07*s(1.7*e,1.7*t)+.04*s(5*e,5*t);return Math.max(.03,Math.min(.84,oe(p(e,0,a),o,G(0,.8,n))))}let h=new Float64Array(514);for(let e=0;e<=256;e++){let t=i+r*(e/256-.5),n=l(t);h[2*e]=n.z+n.vz*n.duration,h[2*e+1]=p(t,1,n.room)}function g(e,t){let n=W((e-i)/r+.5)*256,a=Math.min(255,Math.floor(n)),o=n-a;return t.z=oe(h[2*a],h[2*a+2],o),t.hold=oe(h[2*a+1],h[2*a+3],o),t.beyond=Math.max(0,Math.abs(e-i)-.5*r),t}let _={};function v(e,r){g(e,_);let i=r-_.z,o=.4*G(0,.2,a-t(e,r))+.6*G(1.95,.35,Math.abs(e-n(r))),c=Math.hypot(Math.max(0,Math.abs(i-.3)-.3),_.beyond),l=.08+.46*o+.36*Math.exp(-2.1*c*c)*G(0,.2,a-t(e,r))+.06*s(1.9*e,1.9*r)+.035*s(6*e,6*r),u=_.hold+.02+.75*G(0,.75,Math.hypot(i<0?.7*i:Math.max(0,i-.04),_.beyond));return Math.max(.04,Math.min(.94,l,u))}return{launch:l,fall:p,reach:m,pool:v,landing:g,full:c}}var de=(e,t)=>G(-.035,.05,e-t),K=9.81,q=e=>Math.max(0,Math.min(1,e)),J=(e,t,n)=>{let r=q((n-e)/(t-e));return r*r*(3-2*r)},Y=(e,t,n)=>e+(t-e)*n,fe=e=>Math.exp(-e*e),pe=[{place:-.3,reach:.17,power:1},{place:.07,reach:.1,power:.62},{place:.35,reach:.13,power:.84}],me=e=>{let t=Math.max(0,e-.5);return .15+.62*(Math.min(e,.5)+t/(1+t/.3))};function he(e){let t=new Float32Array(65536),n=e|0||1;for(let e=0;e<t.length;e++)n^=n<<13,n^=n>>>17,n^=n<<5,t[e]=n/2147483648;let r=(e,n)=>{let r=Math.floor(e),i=Math.floor(n),a=r&255,o=r+1&255,s=(i&255)*256,c=(i+1&255)*256,l=e-r,u=n-i,d=l*l*(3-2*l),f=u*u*(3-2*u);return Y(Y(t[s+a],t[s+o],d),Y(t[c+a],t[c+o],d),f)};return r.lattice=t,r}function ge({seed:e=6138,level:t=0,stage:n=.89,start:r=-1.62,centre:i=.54,width:a=4.1,flow:o=`normal`,sill:s,lip:c,headAt:l,tailAt:u}={}){if(![e,t,n,r,i,a].every(Number.isFinite)||n-t<.3||a<=0||![`low`,`normal`,`high`,`cycle`].includes(o)||[l,u,s,c].some(e=>e!=null&&typeof e!=`function`))throw RangeError(`Invalid spillway`);let d=u??(()=>t),f=he(e^365208),p=e=>.16*fe((e-i+.57)/.139)+.14*fe((e-i-.92)/.17),m=c??(e=>r+.12*f(1.33*e,5)+.043*f(e*5.2,1)+.018*f(e*10.7,30)-.46*p(e)),h=s??(e=>n-.205+.074*f(2.28*e,23)+.053*f(e*5.6,11)+.038*f(e*14.1,31)+p(e)+.34*J(.67,1,2*Math.abs(e-i)/a)),g=l??(e=>{let t=e-16*Math.floor(e/16);return o===`cycle`?n-.187+.293*(J(.42,1.22,t)-J(2.45,3.8,t))+.187*(J(4.6,6.8,t)-J(12.1,15.2,t)):n+(o===`low`?-.196:o===`high`?.122:0)});function _(e,r){let i=n+(o===`cycle`?.106:o===`high`?.122:o===`low`?-.196:0)+.048,a=n+(o===`cycle`?-.187:o===`high`?.122:o===`low`?-.196:0)-.048,s=Math.max(e.crest,t),c=e=>1.28*Math.sqrt(K*.71*Math.max(0,e-s));r.low=Math.max(.48,c(a)*(1+e.ledge-.115)),r.high=Math.max(.48,c(i)*(1+e.ledge+.115)),r.duration=Math.sqrt(2*Math.max(s-t,i-t)/K)}function v(e){return{x:e,z:m(e),crest:h(e),lateral:.096*f(e*1.65,7)+.031*f(5.1*e,2),ledge:.083*f(e*3.13,13)+.043*f(e*8.6,55)}}function y(e,t,n={},r=g(t),i=d(t)){let a=e.x,o=f(2.3*a+.24*t,1.78*t+4.2),s=f(a*6.41-.56*t,3.3*t-2),c=f(14.86*a+.8*t,6.17*t),l=r+.029*o+.014*s+.005*c-Math.max(e.crest,i),u=.71*Math.max(0,l),p=Math.sqrt(K*u)*1.28,m=Math.max(e.crest,i)+u,h=-.145-.122*p;return n.head=l,n.start=m,n.depth=u,n.q=u*p,n.x=e.x,n.z=e.z,n.vy=h,n.vx=(e.lateral+.061*o+.024*s)*J(0,.085,u),n.vz=Math.max(.48,p*(1+e.ledge+.075*s+.04*c)),n.duration=(h+Math.sqrt(h*h+2*K*Math.max(0,m-i)))/K,n.energy=n.q*(K*Math.max(0,m-i)+.5*(p*p+h*h)),n.churn=.45*o+.37*s+.18*c,n}function b(e,t,n={}){return n.x=e.x+t*e.vx,n.z=e.z+t*e.vz,n.y=e.start+t*(e.vy-.5*K*t),n.vy=e.vy-t*K,n.vx=e.vx,n.vz=e.vz,n.speed=Math.sqrt(n.vx*n.vx+n.vy*n.vy+n.vz*n.vz),n.thickness=e.q/n.speed,n.age=t,n}let x={};function S(e,r,i={}){let a=d(r),o=Math.sqrt(2*(n-t)/K);for(let t=0;t<4;t++)o=y(e,r-o,x,g(r-o),a).duration;return b(x,o,i),i.q=x.q,i.energy=x.energy,i.releaseTime=r-o,i.churn=x.churn,i}function C(e=48){if(!Number.isInteger(e)||e<4||e>512)throw RangeError(`Invalid spillway sampling`);let t=a/(e-1),n=new Float64Array(e),r=new Float64Array(e),o=Array.from({length:e},(e,n)=>v(i-a*.5+n*t)),s={};function c(i,a,c){let l=0;for(let u=0;u<e;u++){if(y(o[u],i,s,a,c),!(s.duration>=0&&s.duration<=8))throw RangeError(`Flight outside spillway history`);r[u]=s.duration,l+=n[u]=s.q*t*(u===0||u===e-1?.5:1)}if(l>0)for(let t=0;t<e;t++)n[t]/=l;return l}return{sample:c,weights:n,flight:r}}return{centre:i,width:a,start:r,level:t,stage:n,analyticFlow:l||u?null:o,flightLimits:l||u?null:_,lipZ:m,crest:h,head:g,tail:d,lipAt:v,release:y,flight:b,impact:S,noise:f,route:C}}function _e({spill:t,bed:n,center:r=()=>t.centre,columns:i=164,rows:a=73,poolRows:o=104,local:s=!1,inletFloor:l,accelerate:u=!0}={}){if(!t||typeof n!=`function`||l!=null&&!Number.isFinite(l)||![i,a,o].every(e=>Number.isInteger(e)&&e>=12&&e<=512))throw RangeError(`Invalid cascade`);let{width:d,centre:f,level:p,start:m,noise:h,head:g,tail:_,lipAt:v,release:x,flight:S,impact:C}=t,w=Math.floor(.39*a),E=Array.from({length:i},(e,t)=>v(f+d*(t/(i-1)-.5))),D=E.map(()=>({})),O={},A={},j={},M=d*1.34,P,L,R=1,z=0,B=null,V=e=>de(B.foot[e],z);function*ee(){let e=ue(t,n,r),s=new Float32Array(i*a),c=new Float32Array(i*o),l=a-1-w,u=new Float32Array(i);for(let t=0;t<i;t++){t%16==0&&(yield);let n=E[t].x,r=e.launch(n).room;for(let o=0;o<a;o++){let a=4*(o*i+t);s[o*i+t]=o<w?e.reach(n,W[a+1],W[a+2],r):e.fall(n,(o-w)/l,r)}u[t]=s[(a-1)*i+t]}for(let t=0;t<c.length;t++)t%2e3==0&&(yield),c[t]=e.pool(X[4*t],we[Math.floor(t/i)]);return{field:e,sheet:s,lid:c,foot:u,maps:[null,null]}}let ne=()=>B??=e(ee()),H=(e,t)=>{let n=new c(e,i,t,b,y);return n.needsUpdate=!0,n},re=new Float32Array(4*i);function ie(e,t,n,r,i){if(C(n,r-.34,j),e[t]=i.z,e[t+1]=q(i.energy/3.2),e[t+2]=q(j.energy/2.5),e[t+3]=j.z,z>0){let n=V(t/4);e[t+1]*=n,e[t+2]*=n}}function U(e){if(P===e)return;let t=0,n=0,r=0,a=0;for(let o=0;o<i;o++){let s=E[o],c=C(s,e,D[o]),l=4*o,u=x(s,e,O),d=o===0||o===i-1?.5:1;t+=d*u.q,n+=d*c.q,r+=d*c.energy*(z>0?V(o):1),u.head>.004&&(a+=d),ie(re,l,s,e,c)}let o=d/(i-1);R=q(r*o/5.5),L={t:e,inlet:t*o,outlet:n*o,power:r*o,wetWidth:a*o,holes:0},P=e}let W=new Float32Array(i*w*4);for(let e=0;e<w;e++){let t=(w-e)/w,n=s?t*1.36:t*1.8+10.6*t**5;for(let t=0;t<i;t++){let a=E[t],o=a.z-n,s=4*(e*i+t);W[s]=a.x+(r(o)-f)*J(0,1.91,n),W[s+1]=o,W[s+2]=n}}let G=u&&!!h.lattice;function oe(e){let n=new Float32Array(i*8),r=4*i;for(let e=0;e<i;e++){let t=E[e],i=4*e;n[i]=t.x,n[i+1]=t.z,n[i+2]=t.crest,n[i+r]=t.lateral,n[i+r+1]=t.ledge}function o(e,t){U(e),t.w=z;let a=g(e);for(let t=0;t<i;t++){let i=4*t,o=E[t];x(o,e,O,a),n[i+3]=D[t].age,n[i+r+2]=Math.min(a+.032,O.start),n[i+r+3]=O.head}L.holes=null}return F(e,{name:`fall`,columns:i,rows:a,prepare:o,noise:h.lattice,raw:!0,control:N(n,i,2),rail:N(W,i,w),code:te({local:s,headRows:w,width:d,level:p,stage:t.stage,flow:t.analyticFlow}),frost:{frozen:()=>z>0,table:()=>ne().maps[0]??=H(B.sheet,a),code:()=>te({local:s,headRows:w,width:d,level:p,stage:t.stage,flow:t.analyticFlow,frost:!0})}})}function se(e,t,n,r,o,c,u,f,m,_=p){let v=E[e],y=v.x;if(t<w){let a=4*(t*i+e),c=W[a],d=W[a+1],p=W[a+2],_=h(c*3.9,(d-n*1.27)*3.3),y=s?1-J(.39,1.34,p):1,b=Y(u,g(n)+y*(.022*_+.016*h(c*1.6,d*1.55-n*2.15)),J(0,.62,p));if(r[o]=c,r[o+1]=b,r[o+2]=d,r[o+3]=.37+.63*q((.075+.13*_)*J(.84,.08,p)),r[o+4]=.15*Math.max(0,1-p/.45),r[o+5]=Y(f,.12,J(0,.65,p)),z>0&&(r[o+5]=Math.min(r[o+5],.06*(B.sheet[t*i+e]-z))),m){x(v,n,O);let e=J(.62,0,p);r[o+6]=O.vx*e,r[o+7]=O.vy*e,r[o+8]=Y(1.27,O.vz,e),r[o+9]=s||l!=null?Math.max(0,b-(l??v.crest)):-1}return 0}let b=(t-w)/(a-1-w),C=b*c,T=n-C;x(v,T,O),S(O,C,A);let D=h(y*22.2+1.5*C,8.2*T),k=A.thickness-.001-b*b*(.0028+.009*(.5+.5*D));r[o]=A.x+b*.007*D,r[o+1]=Math.min(A.y,g(T)+.032),r[o+2]=A.z+.013*b*D;let j=d*Math.min(e,i-1-e)/(i-1),M=j+.012-Math.sqrt(b)*(.03+.2*q(.42+.45*h(.4*y+31,2.1*T)+.8*h(7*y,8.3*T+7))),N=J(.46,.8,.5+.55*h(17*y,2.6*T+9)+.35*h(6.3*y+5,1.1*T)),P=J(-.16,-.05,O.head)*J(0,.12,b)*(.27+.6*N)*J(.25,.55,j),F=Math.max(J(0,.028,O.head)*J(-.008,.021,k)*J(0,.07,M),P),I=q((.14+.26*b+.34*b*b+.39*O.churn+.18*D+.13*(1-J(.01,.048,A.thickness)))*J(.02,.36,b));return r[o+3]=.37*F+.63*I*J(.68,1,F),r[o+4]=me(C),r[o+5]=Math.max(Math.min(O.head-.003,A.thickness-.0019*b*b,.05*(F-.22)),.05*(P-.22)),z>0&&(r[o+5]=Math.min(r[o+5],.06*(B.sheet[t*i+e]-z))),m?(r[o+6]=A.vx,r[o+7]=A.vy,r[o+8]=A.vz,r[o+9]=Math.max(O.q/A.vz,.004*P)):(r[o+6]=Math.max(O.q/A.vz,.004*P),r[o+7]=r[o+1]-r[o+6]-_),Number(b>.65&&k<=0&&O.head>.005)}let ce=new Float64Array(i),le=new Float64Array(i),he=k({columns:i,rows:a,sample(e,n,r,a){r.x=E[a%i].x,r.z=E[a%i].z,r.y=t.stage},profile:{type:2,freeFrom:w,accelerate:G&&t.analyticFlow?oe:null,advance(e,t){U(t);let n=_(t),r=0;for(let e=0;e<i;e++)ce[e]=Math.min(g(t)+.032,x(E[e],t,O).start),le[e]=O.head;for(let o=0,s=0;o<a;o++)for(let a=0;a<i;a++,s+=8)r+=se(a,o,t,e,s,D[a].age,ce[a],le[a],!1,n);L.holes=r}}}),{step:ge,ages:_e,life:ve,speed:ye}=I,be=Math.max(2,Math.min(12,Math.floor(i/3),Math.round(d/.45))),xe=_e/4+3,Se=4*i*(_e/4+2),Ce=new Float32Array(i*4*xe),we=new Float32Array(o),X=new Float32Array(i*o*4);function Te(e){U(e),Re(re,Ce,e)}let Ee=new Float32Array(64*i),De=new Float32Array(i),Oe={},ke=new Float64Array(64).fill(NaN),Ae=new Float64Array(128),je=Math.sqrt(2*(t.stage-p)/K),Me=!!t.analyticFlow,Ne=e=>Math.sqrt(q(e.energy/2.2))*(.3+.7*J(-.3,.34,e.churn));function Pe(e){let t=(e%64+64)%64,n=e*ge,r=Me?0:g(n-je),a=Me?0:_(n);if(ke[t]!==e||Ae[2*t]!==r||Ae[2*t+1]!==a){for(let e=0;e<i;e++)De[e]=Ne(C(E[e],n,Oe));for(let e=0,n=t*i;e<i;e++)Ee[n+e]=.5*De[e]+.25*(De[Math.max(0,e-1)]+De[Math.min(i-1,e+1)]);ke[t]=e,Ae[2*t]=r,Ae[2*t+1]=a}return t*i}let Fe=(e,t)=>pe[e].power*(.72+.4*h(.83*t+31*e,11*e+3)),Ie=[0,0,0];function Le(e,t){let n=Math.floor(e/ge);Je=Ve=void 0;for(let e=0;e<_e;e++){let r=Pe(n-e),a=4*i*(1+(e>>2))+(e&3);for(let e=0;e<i;e++)t[a+4*e]=z>0?Ee[r+e]*V(e):Ee[r+e]}t[Se-4*i]=e/ge-n,t[Se-4*i+2]=z;for(let t=0;t<3;t++)Ie[t]=Fe(t,e);for(let e=0;e<i;e++){let n=e/(i-1)-.5,r=1;for(let e=0;e<3;e++)r*=1-Math.min(1,Ie[e]*fe((n*1.34-pe[e].place)/pe[e].reach));t[Se-4*i+4*e+1]=z>0?(1-r)*V(e):1-r}let r=Math.floor(e);for(let n=0,a=Se;n<be;n++)for(let o=0;o<3;o++,a+=4){let s=r-o,c=s+67*Math.floor(s/256),l=e-s-.5-.4*h(7*n+3,c);if(t[a+3]=0,l<=0||l>=ve)continue;let u=q((n+.5+.48*h(7*n+5,c))/be),d=Math.round(u*(i-1)),f=C(E[d],e-l,Oe);t[a]=f.x,t[a+1]=f.z+.05+.3*l,t[a+2]=l,t[a+3]=z>0?Ne(f)*V(d):Ne(f)}}function Re(e,t,n){Le(n,t);for(let n=0;n<i;n++){let r=((X[n*4]-f)/d+.5)*(i-1),a=0,o=0,s=0,c=0,l=0;for(let t=-6;t<=6;t++){let n=Math.round(r)+t;if(n<0||n>=i)continue;let u=4*n,d=fe((r-n)*.3);a+=d,o+=d*e[u+1],s+=d*e[u+2],c+=d*e[u]*e[u+1],l+=d*e[u+3]*e[u+2]}let u=n*4;t[u]=o>1e-4?c/o:m+.55,t[u+1]=o/Math.max(.5,a),t[u+2]=s/Math.max(.5,a),t[u+3]=s>1e-4?l/s:m+.55}}function ze(e){return F(e,{name:`plunge pool`,columns:i,rows:o,noise:h.lattice,raw:!0,control:N(Ce,i,xe),rail:N(X,i,o),code:te({pool:!0,start:m,local:s,lanes:be,width:d}),frost:{frozen:()=>z>0,table:()=>ne().maps[1]??=H(B.lid,o),code:()=>te({pool:!0,start:m,local:s,lanes:be,width:d,frost:!0})},prepare(e,t){Te(e),t.w=_(e)}})}let Be=new Float32Array(i+2),Ve;function He(e,t){if(Ve===t&&Xe===e)return;let n=1-e[Se-4*i],r=Math.floor(n),a=n-r,o=4*i*(1+(r>>2))+(r&3),s=4*i*(1+(r+1>>2))+(r+1&3);for(let t=0;t<i;t++)Be[t+1]=Y(e[o+4*t],e[s+4*t],a);Ve=t,Xe=e}function Ue(e,t,n,r){if(t<-1||t>=i)return 0;let a=Math.floor(r),o=r-a,s=4*(i*(1+(a>>2))+t)+(a&3),c=4*(i*(1+(a+1>>2))+t)+(a+1&3);return Y(t<0?0:Y(e[s],e[c],o),t>=i-1?0:Y(e[s+4],e[c+4],o),n)}let We=[0,0],Z=new Float64Array(24*be),Ge=new Float64Array(i),Ke=new Float64Array(i),Q=0,qe,Je,Ye,Xe;function Ze(e,t,n){if(t!==qe||n!==Je||e!==Ye){qe=t,Je=n,Ye=e,Q=0;for(let n=0,r=Se;n<3*be;n++,r+=4){let n=e[r+3],i=e[r+2],a=t-e[r+1],o=.06+ye*i,s=.085+.05*i,c=o+2.7*s;if(n<=0||Math.abs(a)>c)continue;let l=1-i/ve;Z[Q]=e[r],Z[Q+1]=a*a,Z[Q+2]=c*c,Z[Q+3]=o,Z[Q+4]=1/s,Z[Q+5]=n*i*(.198*Math.exp(1-4.5*i)-.75*Math.exp(1-15*i)),Z[Q+6]=n*J(0,.12,i)*Math.exp(-2.6*i)*l,Z[Q+7]=n*.036*J(.03,.2,i)*l*l,Q+=8}}}let Qe=Float64Array.from({length:386},(e,t)=>{let n=5.4*t/384-2.7;return fe(n)*Math.cos(2.1*n)});function $e(e,t){let n=t-Z[e],r=n*n+Z[e+1],i=0,a=0;if(r<=Z[e+2]){let t=(Math.sqrt(r)-Z[e+3])*Z[e+4];if(r<.25&&(i=Z[e+5]*Math.exp(-54.76*r),a=Z[e+6]*Math.exp(-37.21*r)),t>-2.7){let n=(t+2.7)*(384/5.4),r=Math.min(384,n|0);i+=Z[e+7]*Y(Qe[r],Qe[r+1],n-r)}}We[0]=i,We[1]=a}function et(e,t){Ge[t]=Ke[t]=0;for(let n=0;n<Q;n+=8)$e(n,e),Ge[t]+=We[0],Ke[t]+=We[1]}function tt(e){Ge.fill(0),Ke.fill(0);let t=4*e*i,n=X[t],r=(X[t+4*(i-1)]-n)/(i-1);for(let e=0;e<Q;e+=8){let a=Math.sqrt(Math.max(0,Z[e+2]-Z[e+1])),o=Math.min(i-1,Math.ceil((Z[e]+a-n)/r));for(let i=Math.max(0,Math.floor((Z[e]-a-n)/r));i<=o;i++)$e(e,X[t+4*i]),Ge[i]+=We[0],Ke[i]+=We[1]}}function nt(){let e=h.lattice&&new Float64Array(257),t;return{row(n){if(t=n,!e)return;let r=Math.floor(n),i=n-r,a=i*i*(3-2*i),o=(r&255)*256,s=(r+1&255)*256;for(let t=0;t<256;t++)e[t]=Y(h.lattice[o+t],h.lattice[s+t],a);e[256]=e[0]},sample(n){if(!e)return h(n,t);let r=Math.floor(n),i=r&255,a=n-r;return Y(e[i],e[i+1],a*a*(3-2*a))}}}let rt=nt(),it=nt();function at(e,t,n,r,a,c,l,u){let f=we[t],p=(t*i+e)*4,m=e*4,g=X[p],_=X[p+1],v=X[p+2],y=f-l[m],b=l[m+1],x=f-l[m+3],S=Math.max(0,x);if(_<0){r[a]=g,r[a+1]=c,r[a+2]=f,r[a+3]=0,r[a+4]=.78+.12*q(x*.63),r[a+5]=1,u&&(r[a+6]=r[a+7]=r[a+8]=0,r[a+9]=-1);return}let C=1.45*g+.45*v+.28*n,w=u?h(C,1.75*f-1.62*n):rt.sample(C),T=g*3.2+w*.51+.53*v,E=u?h(T,f*3.1-3*n):it.sample(T),D=Math.min(3,S*(1.15+.35*S)),O=l[Se-4*i],k=(((e/(i-1)-.5)*1.34+(.1*v+.05*w)*J(0,.9,S)/d)/(1+.1*S)+.5)*(i-1),A=Math.floor(k),j=k-A,M=A<-1||A>=i?0:Y(Be[A+1],Be[A+2],j),N=Ue(l,A,j,Math.min(_e-1.001,1-O+D/ge)),P=l[Se-4*i+m+1],F=y<1.1?fe((y-.05-.12*P)*(6.4-1.6*P))*J(.01,.2,b)*(.5+.5*P):0,I=y<1.2?fe((y-.07-.16*P-.07*w-.07*v)*4.6)*Math.sqrt(b):0,L=x<=0?0:J(0,.28,x)*Math.exp(-1.72*Math.max(0,x-.29))*l[m+2],R=y<.6?fe(y*7.26)*b:0;u&&(He(l,n),Ze(l,f,n),et(g,e));let V=I*(.1+.9*P)*(.014+.078*M+.042*E+.048*w)-(.012+.045*M)*R+.075*F+L*(.04*w+.019*E+.05*(N-.5))+.7*Ge[e],ee=z>0?de(B.lid[t*i+e],z):1,te=ee*_*(.011*w+.008*E+.008*X[p+3]+V/(1+5*Math.max(0,V))),ne=s?1-J(.34,.5,Math.max(Math.abs(t/(o-1)-.5),Math.abs(e/(i-1)-.5))):1;r[a]=g,r[a+1]=c+te*ne-.03*(1-ee),r[a+2]=f;let H=.05+.24*D,re=Math.max(R*(.34+.6*M),I*(.22+.74*M)*(.45+.55*P)),ie=y>-.07&&D<3&&.82*N+.51>H,U=n-D,ae=ie?h(4.6*g+.6*v,2.6*U):0,W=ie||re>.02?h(9*g,5.1*U+3):0,G=ie?J(H,H+.34,.82*N+.27*ae+.24*W)*J(-.07,.1,y)*Math.exp(-.5*D)*J(3,2.1,D)*(.6+.16*E):0,oe=re<.001?0:J(.13,.74,re+(.32*W+.16*E)*J(.02,.2,re))*Math.sqrt(b);if(r[a+3]=ee*ne*q(Math.max(F,oe,G)+.22*Math.min(oe,G)+.4*Ke[e]*(1+.5*E)),r[a+4]=.78+.12*q(x*.63),r[a+5]=1,u){let e=_*ne;r[a+6]=e*.18*E*I,r[a+7]=e*(.38*I-.84*R+.17*L),r[a+8]=e*(.54+.34*L+.19*I),r[a+9]=-1}}let ot=k({columns:i,rows:o,sample(e,t,a,o){let c=m-.25+t*3.53+(s?0:t**6*12.3),l=(e-.5)*M+Y(f,r(c),J(.8,2.4,c-m)),u=p-n(l,c),d=4*o;a.x=l,a.y=p,a.z=c,X[d]=l,X[d+1]=J(-.025,.16,u),X[d+2]=h(l*2.5,2.1*c),X[d+3]=h(l*4.55,c*5.7),we[Math.floor(o/i)]=c},profile:{type:2,accelerate:G?ze:null,advance(e,t){Te(t);let n=_(t);He(Ce,t);for(let r=0;r<o;r++){Ze(Ce,we[r],t),tt(r),rt.row(1.75*we[r]-1.62*t),it.row(we[r]*3.1-3*t);for(let a=0;a<i;a++)at(a,r,t,e,(r*i+a)*8,n,Ce,!1)}}}}),st=[];if(Me)for(let e=0;e<o;e++)for(let t=0;t<i;t++){let n=0;for(let r=Math.max(0,e-1);r<=Math.min(o-1,e+1);r++)for(let e=Math.max(0,t-1);e<=Math.min(i-1,t+1);e++)n+=X[4*(r*i+e)+1];n===0&&st.push(4*(e*i+t)+1)}for(let e of st)X[e]=-1;he.scene.add(ot.scene.children[0]);let ct=new Float64Array(i),lt=new Float32Array(Ce.length),ut=new Float64Array(i),dt=new Float64Array(i),ft={},pt=new Float32Array(4*i),mt,ht=ae({columns:i,rows:a,poolRows:o,headRows:w,stations:we,rest:X,lips:E,approach:W,bed:n,limits:t.flightLimits,prepare(e){let t=g(e);mt=_(e);for(let n=0;n<i;n++){let r=E[n];e===P?ct[n]=D[n].age:(ct[n]=C(r,e,ft).age,ie(pt,4*n,r,e,ft)),x(r,e,O,t,mt),ut[n]=Math.min(t+.032,O.start),dt[n]=O.head}return e===P?lt.set(Ce):Re(pt,lt,e),ct},fall(e,t,n,r,i){se(e,t,n,r,i,ct[e],ut[e],dt[e],!0)},pool(e,t,n,r,i){at(e,t,n,r,i,mt,lt,!0)}}),$={},gt=E.map((e,t)=>({x:t,z:e.z,radius:.057,speed:1.75+.5*h(e.x*3.5,61),size:.0058})),_t=Math.ceil(.13*i);for(let e=0;e<i;e++){let t=Math.max(_t,Math.min(i-1-_t,e)),n=x(E[t],0,$).duration;gt.push({x:t,z:E[e].z,radius:.024,fall:!0,size:.0028,flight:n>.6?n+.05:0})}let vt=[-.27,.3];function yt(e,t,n){let r=E[e.x];if(e.fall)return z>0&&B.sheet[w*i+e.x]<z||(x(r,t,$),$.head<.014)?null:(n.x=$.x,n.y=$.start,n.z=$.z,n.vx=$.vx,n.vy=$.vy,n.vz=$.vz,n.duration=$.duration,n);let a=e.x&1,o=t/1.3-.31*a;if(o-Math.floor(o)>.3)return null;let s=(vt[a]+.05*(e.x/i-.5)+.5)*(i-1);if(r=E[Math.round(s)],z>0&&V(Math.round(s))<.5)return null;let c=C(r,t,$),l=Ne(c);return l<.07||c.churn<-.16?null:(n.speed=e.speed*(.36+.74*l),n.x=c.x,n.y=_(t)+.022,n.z=c.z+.075,n.vx=c.vx+.48*c.churn,n.vz=c.vz*(.22+.22*c.churn),n)}yt.cacheLaunch=!!t.analyticFlow,yt.epoch=0;function bt(e){if(!(z>0))return 1;let t=((e-f)/d+.5)*(i-1),n=Math.max(1,Math.round(.1*i)),r=0,a=0;for(let e=Math.max(0,Math.round(t)-n);e<=Math.min(i-1,Math.round(t)+n);e++)r+=V(e),a++;return a?r/a:0}let xt={},St={},Ct=T(f,d,_,(e,t,r)=>{let a=E[Math.round(((t-f)/d+.5)*(i-1))];C(a,e,xt),C(a,e-.32,St);let o=(.73*xt.energy+.27*St.energy)*(1+.55*xt.churn),s=Math.max(0,-xt.vy),c=bt(t)*(1-Math.exp(-.63*o));r.z=.72*xt.z+.28*St.z+.064*xt.vz,r.depth=Math.min(Math.max(0,_(e)-n(t,r.z)),(.13+.22*s)*Math.sqrt(c)),r.radius=.13+.072*s+.09*c,r.density=5.1*c,r.front=r.z+.16*xt.vz,r.spread=.27+.12*s,r.lift=.12+.72*c,r.mist=.95*c},(e,n)=>{for(let r=0;r<3;r++){let a=E[Math.round((pe[r].place+.5)*(i-1))];n[r]=.42*(t.stage-p)*Fe(r,e)*Math.sqrt(q(C(a,e,xt).energy/2.2))*bt(a.x)}n[3]=d});function wt(){if(L?.holes===null){let e=0,t=a-1-w;for(let n=0;n<i;n++)for(let r=Math.floor(.65*t)+1;r<=t;r++){let i=r/t,a=i*D[n].age,o=L.t-a;if(x(E[n],o,O),O.head<=.005)continue;let s=h(E[n].x*22.2+1.5*a,8.2*o);S(O,a,A).thickness-.001-i*i*(.0028+.009*(.5+.5*s))<=0&&e++}L.holes=e}return L}function Tt(e){if(!(e>=0&&e<=1))throw RangeError(`Expected a freeze level from 0 to 1`);e!==z&&(z=e,e>0&&ne(),P=void 0,yt.epoch++,he.refresh(),ot.refresh(),Ct.refresh(),ht.reset())}return{scene:he.scene,geometry:he.geometry,chart:1,spill:t,local:s,lips:E,land:D,emitters:gt,track:yt,plume:Ct,...ht,bed:n,center:r,setFreeze:Tt,get freeze(){return z},frostAt(e,t){return ne().field.fall(E[e].x,t)},get frost(){return ne().field},*prepareFrost(){if(!B){let e=yield*ee();B??=e}},get strength(){return R},get stats(){return wt()},async compileFrost(e,t){await he.warm(e,t),await ot.warm(e,t)},update(e,t,n,r){he.update(e,t,n,r),ot.update(e,t,n,r)},refresh(){he.refresh(),ot.refresh()},dispose(){he.dispose(),ot.dispose();for(let e of B?.maps??[])e?.dispose()}}}export{R as a,F as c,M as d,k as f,E as g,T as h,he as i,N as l,w as m,_e as n,V as o,A as p,ge as r,P as s,pe as t,j as u};