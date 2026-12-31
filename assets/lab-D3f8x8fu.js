import{n as e,r as t}from"./three.module-Bs83duHW.js";import{B as n,Cn as r,Co as i,Dr as a,Fo as o,Fs as s,G as c,Gi as l,Gn as u,Ht as d,Is as f,Nn as p,Pi as m,Pn as h,Ps as g,Pt as _,Qr as v,Qt as y,So as b,Us as x,V as S,Wt as ee,Xi as te,Yi as ne,Yr as re,Zi as C,Zr as w,_n as ie,do as T,eo as E,et as D,io as ae,jn as oe,jr as O,ks as se,no as ce,oo as le,pn as k,ta as ue}from"./three.core-BkCwB-2w.js";import{r as de,t as fe}from"./dock-aCUXEWiX.js";import{t as pe}from"./quality-CcifnomI.js";import{n as me}from"./grade-C_YYxL0n.js";import{a as he,o as ge,s as _e,t as ve}from"./water-surface-CFCp4Pj3.js";import{a as ye,c as A,n as be,t as xe}from"./boat-1AHFID4L.js";import{t as j}from"./BufferGeometryUtils-DYJN1Lnt.js";import{t as M}from"./conifers-BNpmUjOn.js";import{t as Se}from"./piece-tuUXhNF3.js";var Ce=6.28318530718,N=9.81;function we(e,t,n){return e<t?t:e>n?n:e}function Te(e,t,n){let r=we((n-e)/(t-e),0,1);return r*r*(3-2*r)}var P=[[1,0,14,1,.16],[.85,.52,8.5,1.15,.12],[.72,-.69,4.8,1.3,.09],[-.35,.93,2.6,1.45,.06]],F={dx:0,dy:0,dz:0,tx:1,ty:0,tz:0,bx:0,by:0,bz:1};function Ee(e,t,n,r,i,a){F.dx=F.dy=F.dz=F.ty=F.tz=F.bx=F.by=0,F.tx=F.bz=1;for(let o=0;o<P.length;o++){let s=P[o],c=r*s[0]-i*s[1],l=i*s[0]+r*s[1],u=Math.hypot(c,l)||1,d=c/u,f=l/u,p=Ce/s[2],m=Math.sqrt(N/p)*s[3],h=s[4]*a,g=p*(d*e+f*t-m*n),_=h/p,v=Math.cos(g),y=Math.sin(g),b=h*y,x=h*v;F.tx+=-d*d*b,F.ty+=d*x,F.tz+=-d*f*b,F.bx+=-d*f*b,F.by+=f*x,F.bz+=-f*f*b,F.dx+=_*v*d,F.dy+=_*y,F.dz+=_*v*f}}function De(e,t,n,{windSpeed:r=2,windDir:i=[1,0],waterLevel:a=0,temperatureC:o=15,flowDir:s=null,flowSpeed:c=0}={},l=null){let u=l??{height:0,nx:0,ny:1,nz:0},d=1-Te(0,-4,o)*.92,f=we(.15+Math.max(0,r)*.08,.12,1.4)*d,p=1,m=0;if(Array.isArray(i))p=Number.isFinite(i[0])?i[0]:1,m=Number.isFinite(i[1])?i[1]:0;else if(i&&typeof i==`object`){p=Number.isFinite(i.x)?i.x:1;let e=i.z??i.y;m=Number.isFinite(e)?e:0}let h=Math.hypot(p,m),g=h>1e-4?p/h:1,_=h>1e-4?m/h:0,v=0,y=0;if(s&&c){let e=Array.isArray(s)?s[0]??0:s.x??0,t=Array.isArray(s)?s[1]??0:s.z??s.y??0;v=e*c*n,y=t*c*n}let b=e,x=t;for(let r=0;r<4;r++)Ee(b-v,x-y,n,g,_,f),b=e-F.dx,x=t-F.dz;Ee(b-v,x-y,n,g,_,f);let{tx:S,ty:ee,tz:te,bx:ne,by:re,bz:C}=F,w=F.dy,ie=re*te-C*ee,T=C*S-ne*te,E=ne*ee-re*S,D=Math.hypot(ie,T,E);return u.height=a+w,D>1e-6?(u.nx=ie/D,u.ny=T/D,u.nz=E/D):(u.nx=0,u.ny=1,u.nz=0),u}function Oe({waterLevel:e=0,windSpeed:t=2,windDir:n=[1,0],damping:r=.92}={}){let i={waterLevel:e,windSpeed:t,windDir:n},a={height:0,nx:0,ny:1,nz:0};return{stepBody(e,t,n){if(!e)return e;let o=Number.isFinite(t)&&t>0?Math.min(t,.1):0,s=Number.isFinite(e.x)?e.x:0,c=Number.isFinite(e.z)?e.z:0,l=Number.isFinite(e.draft)?e.draft:0,u=Number.isFinite(e.stiffness)?e.stiffness:18,d=i.waterLevel,f=0,p=1,m=0,h=e.points;if(Array.isArray(h)&&h.length>0){let e=0,t=0,r=0,o=0,u=h.length;for(let l=0;l<u;l++){let u=h[l],d=Array.isArray(u)?u[0]??0:u?.x??0,f=Array.isArray(u)?u[1]??0:u?.z??u?.y??0;De(s+d,c+f,n,i,a),e+=a.height,t+=a.nx,r+=a.ny,o+=a.nz}d=e/u-l;let g=Math.hypot(t,r,o);g>1e-6&&(f=t/g,p=r/g,m=o/g)}else De(s,c,n,i,a),d=a.height-l,f=a.nx,p=a.ny,m=a.nz;let g=Number.isFinite(e.y)?e.y:d,_=Number.isFinite(e.vy)?e.vy:0;if(o>0){let t=(d-g)*u,n=we(r,.01,.9999)**(o*60);_=(_+t*o)*n,g+=_*o;let i=Math.atan2(m,p),a=Math.atan2(-f,p),s=Math.min(1,o*8),c=Number.isFinite(e.pitch)?e.pitch:0,l=Number.isFinite(e.roll)?e.roll:0;e.pitch=c+(i-c)*s,e.roll=l+(a-l)*s}return e.y=g,e.vy=_,e}}}1/Math.sqrt(8);var ke=`#version 300 es
precision highp float;

in vec2 vUv;
out vec2 fragOut;

uniform sampler2D uPrevField;
uniform sampler2D uObstacleMap;
uniform vec2 uTexelSize;
uniform vec2 uShiftUV;
uniform vec2 uFlowDir;
uniform float uDamping;
uniform float uWaveSpeed;
uniform int uImpulseCount;
uniform vec4 uImpulses[8]; // xy = uv, z = strength, w = radiusUV

void main() {
  // Toroidal world-snapping + semi-Lagrangian flow advection
  vec2 advectedUv = vUv + uShiftUV - uFlowDir * uTexelSize;

  // Out-of-bounds after shift resets cleanly to calm water
  if (advectedUv.x < 0.0 || advectedUv.x > 1.0 || advectedUv.y < 0.0 || advectedUv.y > 1.0) {
    fragOut = vec2(0.0);
    return;
  }

  // Solid obstacle mask (rocks, piers, hulls). It lies in the current window
  // and stays put: only the field is advected.
  float obsC = texture(uObstacleMap, vUv).r;
  if (obsC > 0.5) {
    fragOut = vec2(0.0);
    return;
  }

  vec2 center = texture(uPrevField, advectedUv).rg;
  float hC = center.r;
  float vC = center.g;

  vec2 uvL = advectedUv - vec2(uTexelSize.x, 0.0);
  vec2 uvR = advectedUv + vec2(uTexelSize.x, 0.0);
  vec2 uvD = advectedUv - vec2(0.0, uTexelSize.y);
  vec2 uvU = advectedUv + vec2(0.0, uTexelSize.y);

  // Neumann reflection at obstacle boundaries: substitute hC so dh/dn = 0
  float hL = texture(uObstacleMap, vUv - vec2(uTexelSize.x, 0.0)).r > 0.5 ? hC : texture(uPrevField, uvL).r;
  float hR = texture(uObstacleMap, vUv + vec2(uTexelSize.x, 0.0)).r > 0.5 ? hC : texture(uPrevField, uvR).r;
  float hD = texture(uObstacleMap, vUv - vec2(0.0, uTexelSize.y)).r > 0.5 ? hC : texture(uPrevField, uvD).r;
  float hU = texture(uObstacleMap, vUv + vec2(0.0, uTexelSize.y)).r > 0.5 ? hC : texture(uPrevField, uvU).r;

  float laplacian = (hL + hR + hD + hU) - 4.0 * hC;
  float c2 = uWaveSpeed * uWaveSpeed;

  float vNext = (vC + c2 * laplacian) * uDamping;
  float hNext = (hC + vNext) * uDamping;

  // Inject queued point impulses
  for (int i = 0; i < 8; i++) {
    if (i >= uImpulseCount) break;
    vec4 imp = uImpulses[i];
    float dist = length(vUv - imp.xy);
    float r = max(imp.w, 1e-4);
    if (dist < r) {
      float falloff = 1.0 - dist / r;
      hNext += imp.z * falloff * falloff;
    }
  }

  fragOut = vec2(clamp(hNext, -2.0, 2.0), clamp(vNext, -2.0, 2.0));
}
`;function Ae({size:e=128,worldExtent:t=48,damping:n=.985,waveSpeed:r=.35}={}){let i=Math.max(16,Math.floor(e)),a=Math.max(1,t),o=a/i,s=0,c=0,l=0,u=0,d=new Float32Array(32),f=0,p={dx:0,dz:0,shiftU:0,shiftV:0,originX:0,originZ:0},m={data:d,count:0};return{updateCenter(e,t){let n=Math.round(e/o)+0,r=Math.round(t/o)+0,a=n-s,m=r-c;if(s=n,c=r,l=n*o+0,u=r*o+0,a!==0||m!==0){let e=0;for(let t=0;t<f;t++){let n=d[4*t]-a/i,r=d[4*t+1]-m/i;n<0||n>1||r<0||r>1||(d[4*e]=n,d[4*e+1]=r,d[4*e+2]=d[4*t+2],d[4*e+3]=d[4*t+3],e++)}f=e}return p.dx=a,p.dz=m,p.shiftU=a/i,p.shiftV=m/i,p.originX=l,p.originZ=u,p},addImpulse(e,t,n=.5,r=.75){if(f>=8)return!1;let i=(e-l)/a+.5,s=(t-u)/a+.5;if(i<0||i>1||s<0||s>1)return!1;let c=f*4;return d[c]=i,d[c+1]=s,d[c+2]=n,d[c+3]=Math.max(o,r)/a,f++,!0},getImpulseBuffer(){return m.count=f,m},consumeImpulses(){let e=f;return f=0,m.count=0,e},stats(){return{size:i,worldExtent:a,texelWorldSize:o,texelCount:i*i,format:`RG16F`,damping:n,waveSpeed:r,originX:l,originZ:u,queuedImpulses:f}}}}var je=`
const float KELVIN_TAN = 0.35355339; // tan(asin(1/3)) = 1 / sqrt(8)

vec2 sampleKelvinWake(vec2 worldXZ, vec2 craftXZ, vec2 craftVel, float hullWidth) {
  float speed = length(craftVel);
  if (speed < 0.15) return vec2(0.0);

  vec2 fwd = craftVel / speed;
  vec2 right = vec2(-fwd.y, fwd.x);
  vec2 delta = worldXZ - craftXZ;

  float behind = -dot(delta, fwd);
  if (behind <= 0.0) return vec2(0.0);

  float lateral = abs(dot(delta, right));
  float halfWidth = max(hullWidth, 0.25) * 0.5;
  float coneRadius = behind * KELVIN_TAN + halfWidth;

  // Outside the 19.47° Kelvin cone
  if (lateral > coneRadius * 1.25) return vec2(0.0);

  // Smooth cone envelope + longitudinal decay
  float coneMask = 1.0 - smoothstep(coneRadius * 0.85, coneRadius * 1.25, lateral);
  float distDecay = 1.0 / sqrt(1.0 + behind * 0.18);
  float speedGain = clamp(speed / 6.0, 0.0, 1.5);

  // Wave number inversely proportional to speed^2 (gravity waves g / v^2)
  float k = clamp(9.81 / max(speed * speed, 1.0), 0.35, 3.5);

  // Divergent V-arm crests concentrated near the Kelvin cusp (lateral ~= behind * tan(19.47°))
  float cuspDist = abs(lateral - behind * KELVIN_TAN);
  float cuspBand = exp(-(cuspDist * cuspDist) / max(0.35 + behind * 0.06, 0.1));
  float divergent = cos(k * (behind * 0.72 - lateral * 2.05)) * cuspBand;

  // Transverse wave arcs spanning the interior of the V-cone
  float transverseMask = 1.0 - smoothstep(0.0, coneRadius, lateral);
  float transverse = cos(k * behind + (lateral * lateral) / max(behind + 1.0, 1.0)) * transverseMask * 0.45;

  float height = (divergent + transverse) * coneMask * distDecay * speedGain * 0.35;
  float foam = clamp((cuspBand * 0.85 + max(0.0, divergent) * 0.4) * coneMask * distDecay * speedGain, 0.0, 1.0);

  return vec2(height, foam);
}
`;function Me({dryRate:e=.08}={}){let t=Math.max(0,e),n=0;return{wet(e=1){let t=Math.min(1,Math.max(0,e));return t>n&&(n=t),n},update(e,r=!1){return r?(n=1,n):(n=Math.max(0,n-t*(Number.isFinite(e)&&e>0?e:0)),n)},getWetness(){return n},reset(){n=0}}}var{abs:Ne,pow:Pe,cos:I,sin:L,max:Fe,min:R}=Math,z=(e,t)=>A(e,t,76);function B(e,t){let n=Ne(e+1.6*L(.12*t))-7-2*L(.18*t)-Fe(-t-30,0)*.64,r=2.2*z(.15*e,.15*t)+.92*z(.41*e,.41*t)+.36*z(e,t);return-(1.86*Math.exp(-((e/5.3)**2)-((t+18)/11)**4))+Fe(-4.3,R(2.5+.11*Ne(e),n*.46-1.6))+r-.38+L(e*4.6+t*2.7+z(e*.53,t*.45))*.043}function Ie(e){let t=ye(e),n=new Uint8Array(1048576),r=[];for(let e=0;e<256;e++)r.push([t()*.72,t()*.72]);for(let e=0;e<262144;e++){let i=e%512/512,a=Math.floor(e/512)/512,o=16*i+.4*L(37.699*a+.47*I(25.133*i)),s=16*a+.39*I(31.4159*i+L(25.133*a)),c=9,l=9;for(let e=Math.floor(s)-1;e<=Math.floor(s)+1;e++)for(let t=Math.floor(o)-1;t<=Math.floor(o)+1;t++){let n=r[(e&15)*16+(t&15)],i=(t+n[0]-o)**2+(e+n[1]-s)**2;i<c?(l=c,c=i):i<l&&(l=i)}n[e*4]=t()*256,n[e*4+1]=t()*256,n[e*4+2]=255*Math.exp(-17*(Math.sqrt(l)-Math.sqrt(c))),n[e*4+3]=255*t()}let i=new _(n,512,512);return i.wrapS=i.wrapT=T,i.magFilter=a,i.minFilter=O,i.generateMipmaps=!0,i.needsUpdate=!0,i}var V=`
uniform float uTime,wet,glacier,dusk;
uniform vec3 uSunDir,lightTint;
uniform sampler2D grain,occlusion;
uniform mat4 shadowVP;
float sunVisibility(vec3 p){
 vec4 proj=shadowVP*vec4(p,1.);
 vec3 sc=proj.xyz*.5+.5;
 if(sc.x<=0.||sc.x>=1.||sc.y<=0.||sc.y>=1.)return 1.;
 float light=0.;
 // Nine whole texels, the outer ones weighted by where p lies between them.
 // Without the weights a low sun draws the texel grid as steps on the water.
 vec2 at=sc.xy*3072.-.5,f=fract(at),base=(floor(at)+.5)/3072.;
 for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){
   vec2 w=vec2(a<0?1.-f.x:a>0?f.x:1.,b<0?1.-f.y:b>0?f.y:1.);
   light+=w.x*w.y*smoothstep(-.00085,.00085,textureLod(occlusion,base+vec2(float(a),float(b))/3072.,0.).r-sc.z+.00069);
 }
 return mix(1.,light/4.,smoothstep(.0,.08,min(min(sc.x,1.-sc.x),min(sc.y,1.-sc.y))));
}
float noiseAt(vec2 p){return texture2D(grain,(p+.5)/512.,-9.).r;}
float fractal(vec2 p){return noiseAt(p)*.49+noiseAt(p*2.07)*.28+noiseAt(p*4.15)*.15+noiseAt(p*8.34)*.08;}
vec3 air(vec3 d){
 float a=max(.0,d.y),sun=max(dot(d,uSunDir),0.);
 float gold=.91-smoothstep(.07,.53,uSunDir.y)*.86;
 vec3 c=mix(mix(vec3(.57,.82,1.05),vec3(1.,.575,.26),gold),vec3(.056,.185,.285),smoothstep(.0,.68,a));
 c=mix(c,mix(vec3(1.2,.36,.4),vec3(.13,.08,.38),smoothstep(.0,.46,a)),dusk);
 vec2 q=d.xz/(a+.086)*vec2(.8,2.4)+uTime*.008;
 float cloud=smoothstep(.42,.78,fractal(q+2.1*fractal(q*.6)))*smoothstep(.01,.13,a);
 c=mix(c,mix(vec3(.44,.55,.69),vec3(1.,.78,.53),gold)*(.65+.9*sun),cloud*.78*(1.-dusk));
 c=mix(c,vec3(1.02,.5,.56)*(.5+.8*sun),cloud*.62*dusk);
 c+=lightTint*(pow(sun,9.)*.36+pow(sun,96.)*.65+pow(sun,830.)*2.1+smoothstep(.99989,.99995,sun)*16.);
 return c;
}
float caustic(vec2 p){
 vec2 a=p*.112+vec2(.003,-.002)*uTime;
 vec2 r=vec2(.0,.009)*(noiseAt(p*.62+uTime*.1)-.5);
 float l=texture2D(grain,a+r).b,h=texture2D(grain,mat2(.81,.59,-.59,.81)*a*1.24-r).b;
 return (l+h+.72*l*h);
}
vec3 fogLight(vec3 c,vec3 p){
 vec3 v=p-cameraPosition;
 float d=length(v);
 vec3 haze=air(normalize(v+vec3(0.,-.03,0.)));
 return mix(c,min(haze,vec3(1.3,1.,.81)),1.-exp(-d*(.0032+.004*exp(-abs(p.y)*.36))));
}`;function Le(e,t,r){let a=ye(r),s=[],c=new w(new o(480,44,24),new i({uniforms:t,side:1,depthWrite:!1,vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,fragmentShader:V+`varying vec3 ray;void main(){gl_FragColor=vec4(air(normalize(ray)),1.);}`}));c.frustumCulled=!1,c.renderOrder=-5,e.add(c);let l=new i({uniforms:t,side:2,vertexShader:`varying vec3 p,N;void main(){p=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:V+`
  varying vec3 p,N; uniform float mirror;
  void main(){
   if(mirror>.5&&p.y<-.01||mirror<-.5&&p.y>.0)discard;
   vec2 q=p.xz+vec2(.43,1.26)*p.y;
   float m=fractal(q*.78), grainy=fractal(q*10.),micro=texture2D(grain,q*.127).a;
   float seam=smoothstep(.47,.52,abs(fract(p.y*1.75+p.x*.18+p.z*.06+grainy*.21+m*.6)-.5));
   vec3 norm=normalize(N+vec3(grainy-.5,0.,m-.5)*.51);
   float lit=sunVisibility(p);
   float lux=max(dot(norm,normalize(uSunDir+vec3(.18,.28,0.))),0.)*lit;
   float under=smoothstep(.02,-.3,p.y),down=max(0.,-p.y);
   float sand=under*smoothstep(.5,.92,N.y+(grainy-.5)*.2);
   float moss=smoothstep(.15,2.4,p.y)*smoothstep(.16,.88,norm.y)*smoothstep(.31,.6,m);
   vec3 base=mix(vec3(.04,.04,.039),vec3(.24,.205,.157),m);
   base=mix(base,vec3(.13,.144,.05),moss);
   base=mix(base,base*vec3(.8,.96,1.12),dusk*(1.-under));
   base*=.19+.93*grainy+.45*micro-.26*seam;
   // Below the line the stone is warm and the sand lies in broad fields of
   // ochre and olive weed. Their detail goes before their colour does.
   float field=noiseAt(q*.21+m*.35)*.62+noiseAt(q*.46+7.)*.38,fine=1.-smoothstep(.5,2.4,down);
   base=mix(base,mix(vec3(.2,.165,.115),base*vec3(1.35,1.16,.86),.3+.5*fine),under);
   vec3 floorTone=mix(vec3(.5,.375,.205),vec3(.185,.195,.085),smoothstep(.44,.6,field));
   floorTone=mix(floorTone,mix(vec3(.66,.56,.44),vec3(.4,.43,.4),smoothstep(.44,.6,field)),dusk);
   base=mix(base,floorTone*mix(.86,.5+.5*m+.24*micro,fine*.8+.1),sand);
   base=mix(base,vec3(.73,.84,.91),glacier*smoothstep(.26,.66,p.y)*smoothstep(.52,.9,N.y+grainy*.19));
   base*=1.-.52*wet*(1.-smoothstep(.06,.43,p.y+.13*(m-.5)))*smoothstep(-.69,.0,p.y);
   float occl=.78+.22*smoothstep(-.4,.74,N.y);
   // The bed sees the golden sky through the surface, not the blue zenith.
   vec3 ambient=mix(vec3(.18,.264,.344),lightTint*.2+vec3(.12,.13,.1),under);
   vec3 c=base*(ambient*occl+lightTint*(2.14*lux+.081));
   if(p.y<0.)c*=1.+caustic(q+uSunDir.xz*p.y*.41)*lightTint*.72*(.3+.7*lit)*smoothstep(.0,.4,down)*exp(-.55*down);
   gl_FragColor=vec4(fogLight(c,p),1.);
  }`});function d(t){t.computeVertexNormals(),t.deleteAttribute(`uv`);let n=new w(t,l);e.add(n)}let f=new C(112,164,326,419).rotateX(-Math.PI/2).translate(0,0,-18),p=f.attributes.position;for(let e=0;e<p.count;e++){let t=p.getX(e),n=p.getZ(e);p.setY(e,B(t,n))}d(f);let h=[];function g(e,t,i,o,c,l,u){let d=Se({id:s.length+1,seed:r+s.length,rock:`sandstone`,kind:`field`,size:[o,c,l],age:.68,weathering:.63,segments:u}),f=new S;f.setAttribute(`position`,new n(d.positions,3)),f.setIndex(new n(d.indices,1)),f.rotateY(a()*Math.PI).rotateZ(.06+a()*.16).translate(e,t,i),s.push(f)}for(let e=0;e<148;e++){let e=24-a()*91,t=(a()<.5?1:-1)*(8+a()**1.8*23+Fe(-e-30,0)*.71),n=1.3+6*a()**2+Fe(0,Ne(t)-12)*.15,r=n*(.72+a()*.83),i=B(t,e);if(g(t,i-.15,e,n*1.43,r,n*1.24,Ne(t)<15?16:8),i>0)for(let r=0;r<8;r++)h.push([t+(a()-.5)*n*2,i-.3,e+(a()-.5)*n*2,2+a()*5.1])}for(let e=0;e<113;e++){let e=(a()-.5)*18,t=19-a()*68,n=.13+a()**3*1.8;g(e,B(e,t),t,n*1.43,n*.73,n,8)}d(j(s));for(let e of s)e.dispose();t.fir={value:M()};let _=new u(new C(1,1).translate(0,.5,0),new i({uniforms:t,side:2,vertexShader:`varying vec3 p;varying vec2 v;varying vec2 shade;
 void main(){
  vec3 root=instanceMatrix[3].xyz;
  vec3 tangent=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
  p=root+tangent*instanceMatrix[0][0]*position.x+vec3(0.,position.y*instanceMatrix[1][1],0.);
  v=vec2((uv.x+mod(float(gl_InstanceID),8.))/8.,uv.y);
  shade=vec2(uv.y,fract(float(gl_InstanceID)*.7548));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:V+`uniform sampler2D fir;varying vec3 p;varying vec2 v,shade;
 void main(){
  vec4 leaf=texture2D(fir,v);if(leaf.a<.36)discard;
  float sun=pow(max(0.,shade.x-.09+.12*shade.y),2.1)*sunVisibility(p);
  vec3 c=mix(vec3(.006,.015,.014),vec3(.051,.081,.04),leaf.r*shade.x);
  c+=mix(vec3(.25,.25,.036),vec3(.34,.45,.52),glacier)*sun*pow(leaf.r,3.);
  gl_FragColor=vec4(fogLight(c,p),1.);
 }`}),h.length),v=new m,y=0;for(let[e,,t,n]of h){let r=B(e,t);r<.62||(v.position.set(e,r-n*.09,t),v.scale.set(n*(.5+.24*a()),n*1.2,1),v.updateMatrix(),_.setMatrixAt(y++,v.matrix))}_.count=y,e.add(_);for(let e=0;e<3;e++){let t=new C(1,1,680,27),n=t.attributes.position;for(let t=0;t<n.count;t++){let r=n.getX(t)*6.284,i=n.getY(t)+.5,a=95+47*e+i*31+12*z(r*14,9*i),o=(8+40*z(r*6,7+e)+10*z(r*27,1+e)+6*z(r*68,i*7)+4*z(r*144,17))*(1-.88*Math.exp(-r*r*8))*(.8+.31*e);n.setXYZ(t,L(r)*a,o*i-5,-I(r)*a)}d(t)}return _}var Re=1.6,ze=9.81,H=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};function Be(e,t,n=new f){let r=t*.57-1.1,i=Math.floor((e-r)/Re),a=e=>H(i+t*57,e);return n.set(r+i*Re+.7*a(1),.85+.3*a(2),0,0)}var Ve=`
uniform float uTime,lift;
uniform vec4 bursts[2];
// A point in boat axes (starboard, up from the water, aft) at time t.
vec3 aboard(vec3 q,float t){
 float yaw=.104*cos(.36*t);
 return vec3(1.2*sin(.36*t)+q.x-yaw*q.z,lift+q.y,14.-4.05*t+q.z+yaw*q.x);
}`;function He(e,t){e.bursts={value:[new f,new f]},e.lift={value:0};let n=e=>1.72-1.5*e,r=e=>t.halfWidthAt(e,.14),a=[],o=[];for(let e of[-1,1])for(let i=0;i<6;i++){let s=.2+.5*(i+H(i,e+5))/6,c=n(s);a.push(s,H(i,e+9),e),o.push(e*(r(c)+.24),t.centre+.4-c,.012+.013*H(i,e+3))}let s=new S;s.setAttribute(`position`,new k(a,3)),s.setAttribute(`root`,new k(o,3));let c=new ue(s,new i({uniforms:e,transparent:!0,depthWrite:!1,vertexShader:Ve+`uniform vec2 res;attribute vec3 root;varying float a;void main(){
   float way=position.z;vec4 b=bursts[int(way*.5+.5)];
   float left=b.x+.04+position.x*.2,age=max(0.,uTime-left),up=(1.3+.8*position.y)*b.y;
   // Thrown from the lip, then left behind by the boat.
   vec3 p=aboard(vec3(root.x,.16*b.y,root.y),min(left,uTime));
   p+=vec3(way*(1.+.8*position.y),up,-1.6)*age-vec3(0.,${ze/2},0.)*age*age;
   vec4 eye=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;
   float px=root.z*projectionMatrix[1][1]*res.y/-eye.z;
   gl_PointSize=clamp(px,2.,9.);
   a=step(left,uTime)*smoothstep(0.,.05,age)*(1.-smoothstep(.24,.42,age))*smoothstep(.7,2.,px);}`,fragmentShader:`uniform sampler2D depthMap;uniform vec2 res;varying float a;void main(){
   if(texture2D(depthMap,gl_FragCoord.xy/res).r<gl_FragCoord.z)discard;
   gl_FragColor=vec4(vec3(.84,.92,.89),a*.8*(1.-smoothstep(.3,.5,length(gl_PointCoord-.5))));}`}));return c.frustumCulled=!1,{drops:c,update(t,n){for(let n of[0,1])Be(t,n,e.bursts.value[n]);e.lift.value=n}}}var{sin:Ue,cos:U,min:W,max:We}=Math,Ge=(e,t,n)=>{let r=We(0,W(1,(n-e)/(t-e)));return r*r*(3-2*r)},G=(e,t,n)=>e+(t-e)*n;function Ke(e){let t=new v({color:3809843,side:2}),n=[];for(let[r,i,a,s,c]of[[-3.6,5.1,-14,.92,.31],[-5.1,4.5,-16,.8,1.4],[-1.9,5.6,-17,.85,3.8],[.4,5.9,-20,1.08,1.8],[-7.2,6.9,-22,.93,1.3]]){let l=new oe,u=new w(new o(1,9,6),t);u.scale.set(.066,.055,.32),l.add(u);for(let e of[-1,1]){let n=new S,r=[],i=[];for(let[t,n,a,o]of[[0,0,-.165,.14],[.22,.074,-.162,.094],[.397,.09,-.173,.047],[.625,.008,-.064,.084],[.795,-.051,.174,.179]]){let s=r.length/3;r.push(e*t,n,a,e*t,n,o),s&&i.push(s-2,s-1,s,s-1,s,s+1)}n.setAttribute(`position`,new k(r,3)),n.setIndex(i),l.add(new w(n,t))}l.scale.setScalar(s),e.add(l),n.push((e,t)=>{let n=c+9*t;l.position.set(e.x+r+1.5*t,i+.08*Ue(n),e.z+a-1.2*t),l.rotation.set(-.04,-.5,.14*Ue(n*.33)+.085,`YXZ`);let o=.095+.35*Ue(n)*(.44+.54*U(t*3+c));l.children[1].rotation.z=-o,l.children[2].rotation.z=o})}return n}function qe(e,t,n,r){let i=Ke(e);return t.dusk.value=1,r.toneMappingExposure=1.12,{camera(e,t,n){let r=.34+.7*(e-.6)/1.7,i=Ge(0,.9,r),a=Ge(.38,1.05,r);return t.set(G(2.15,.3,Ge(.15,1,r)),G(1.02,3.3,a),G(1.75,4.6,i)),n.set(G(-.35,0,i),G(.42,-.6,a),G(-3.4,-.1,a)),G(66,60,i)},light(e,r){for(let t of i)t(r,e);t.uShallowColor.value.setHex(5626076),t.uDeepColor.value.setHex(752288),t.absorb.value.set(.4,.095,.07),t.silt.value=.05,t.uSunDir.value.set(.2,.2,-1).normalize(),t.lightTint.value.set(1.1,.76,.68),n.position.set(.7,.8,.9),n.intensity=1.5,n.color.setRGB(1,.8,.74)}}}function Je(e,t){let n=Ae({size:128,worldExtent:32,waveSpeed:.32,damping:.984}),i=new Uint8Array(16384);for(let e=0;e<128;e++)for(let n=0;n<128;n++)i[n+128*e]=t((n+.5)/128*32-16,(e+.5)/128*32-16)>=0?255:0;let a=new _(i,128,128,le);a.needsUpdate=!0;let o=new x(128,128,{type:p,format:E,depthBuffer:!1}),s=o.clone(),l={uPrevField:null,uObstacleMap:a,uTexelSize:new g(1/128,1/128),uShiftUV:new g,uFlowDir:new g,uDamping:n.stats().damping,uWaveSpeed:n.stats().waveSpeed,uImpulseCount:0,uImpulses:n.getImpulseBuffer().data};for(let e in l)l[e]={value:l[e]};let u=new ce({glslVersion:r,uniforms:l,depthTest:!1,depthWrite:!1,vertexShader:`in vec3 position;in vec2 uv;out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:ke.replace(`#version 300 es`,``).replace(`out vec2 fragOut;`,`out vec4 fragOut;`).replaceAll(`fragOut = vec2(0.0);`,`fragOut = vec4(0.0);`).replace(`fragOut = vec2(clamp`,`vec2 rim=min(vUv,1.-vUv); fragOut=vec4(0.); fragOut.rg = mix(.70,1.,smoothstep(.0,.06,min(rim.x,rim.y)))*vec2(clamp`)}),d=new w(new C(2,2),u),f=new c;d.frustumCulled=!1;function m(){n.consumeImpulses();let t=e.getRenderTarget(),r=e.getClearColor(new D),i=e.getClearAlpha();e.setClearColor(0,0);try{for(let t of[o,s])e.setRenderTarget(t),e.clear()}finally{e.setRenderTarget(t),e.setClearColor(r,i)}}return m(),{reset:m,get texture(){return o.texture},hit(e,t,r=.24){return n.addImpulse(e,t,r,.81)},step(t,r,i,a,c,u){c%3==0&&Math.hypot(i,a)>.2&&n.addImpulse(t+(c%2?.54:-.54),r,.063,.49);let p=e.getRenderTarget();l.uPrevField.value=o.texture,l.uImpulseCount.value=n.getImpulseBuffer().count,l.uFlowDir.value.set(0,u/60*128/32),e.setRenderTarget(s);try{e.render(d,f),[o,s]=[s,o],n.consumeImpulses()}finally{e.setRenderTarget(p)}},dispose(){d.geometry.dispose(),u.dispose(),o.dispose(),s.dispose(),a.dispose()}}}var Ye=`
uniform vec4 craft;
uniform sampler2D waves;
`+je+`
float ripple(vec2 p){
 vec2 uv=p/32.+.5;
 float m=max(abs(uv.x-.5),abs(uv.y-.5));
 return texture2D(waves,uv).r*(1.-smoothstep(.42,.5,m));
}
uniform vec4 bursts[2];
// The stem shoulders the water aside in short bursts: a lip rises at the hull,
// leans out, runs aft and sinks within half a second.
float shoulder(vec2 l){
 vec4 b=l.x<0.?bursts[0]:bursts[1];
 float age=uTime-b.x;
 if(age<=0.||age>.6||abs(l.y+.6)>2.)return 0.;
 float fore=max(0.,-l.y),off=abs(l.x)-(.8-.13*fore*fore)-.5*age;
 float run=(l.y+1.15-2.4*age)/.55;
 return b.y*smoothstep(0.,.12,age)*(1.-smoothstep(.22,.6,age))*exp(-run*run-off*off*34.);
}
float hullWave(vec2 p){
 float b=p.y-craft.y,x=abs(p.x-craft.x);
 float bow=exp(-pow(abs(x-.38-.38*(b+2.)),2.)*5.-pow(abs(b+.68),2.)*.46);
 return sampleKelvinWake(p,craft.xy,craft.zw,1.56).x*.41+bow*.105+shoulder(p-craft.xy)*.24+ripple(p)*.78;
}`,Xe=ve.replace(`void main()`,Ye+`
void main()`).replace(`disp.y += fbmH;`,`disp.y += fbmH; disp.y += hullWave(xz+disp.xz);`),K=`
uniform sampler2D substrate,depthMap;
uniform vec2 res;
uniform vec3 uShallowColor,uDeepColor;
uniform vec3 absorb;
uniform float silt,uClarity,uShaftStrength,uCausticsStrength,below;
uniform mat4 invView;
vec3 back(vec2 p,float d){
 vec4 wp=invView*vec4(p*2.-1.,d*2.-1.,1.);
 return wp.xyz/wp.w;
}
// Filtered by distance: detail below a pixel becomes its mean, not sparkle.
float soft(vec2 p){return texture2D(grain,(p+.5)/512.).r;}
// The same with round contours, for shapes that are cut out with a sharp edge.
float fold(vec2 p){
 vec2 i=floor(p),f=p-i;
 return textureGrad(grain,(i+f*f*(3.-2.*f)+.5)/512.,dFdx(p)/512.,dFdy(p)/512.).r;
}
vec3 fogWater(vec3 c,vec3 p,float s){
 vec3 ext=absorb*.5,glow=mix(vec3(.11,.35,.4),uShallowColor,.62);
 vec3 trans=exp(-s*ext);
 vec3 medium=mix(uDeepColor*.49,uShallowColor*.33,exp(-.095*s));
 vec3 dir=normalize(p-cameraPosition);
 float rays=pow(max(.0,dot(dir,uSunDir)),3.);
 vec2 o=(cameraPosition.xz-uSunDir.xz*cameraPosition.y)*.71;
 vec2 path=dir.xz-dir.y*uSunDir.xz;
 float columns=pow(smoothstep(.22,.9,noiseAt(vec2(atan(dir.z,dir.x)*17.6,uTime*.11))),1.7);
 float bands=.0;
 for(int k=0;k<6;k++){
  vec2 q=o+path*min(s,14.)*(.06+float(k)*.115);
  bands+=pow(noiseAt(q+uTime*.074),3.);
 }
 float shafts=pow(smoothstep(.22,.91,noiseAt(vec2((dir.x*4.+dir.y*1.72)/(.79+abs(dir.z)),.083*uTime)*vec2(4.,1.))),3.);
 return trans*c+glow*shafts*(.44+.56*rays)*smoothstep(.0,7.,s)*uShaftStrength+(1.-trans)*(medium+glow*.8*(.073+.25*rays)*(bands+.47*columns)*uShaftStrength);
}`,Ze=V+K+`
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec3 c=texture2D(substrate,uv).rgb;
 {
  vec3 p=back(uv,texture2D(depthMap,uv).x);
  // The sheet draws all water seen from above. What is open here is the dry
  // inside of the boat and the far rim, and neither lies under water.
  float wetPixel=max(below,smoothstep(.04,.31,-p.y)*smoothstep(0.,.2,below));
  if(wetPixel>.001)c=mix(c,fogWater(c,p,distance(cameraPosition,p)),wetPixel);
 }
 gl_FragColor=vec4(c,1.);
}`,Qe=V+Ye+K+`
varying vec3 vWorldPos,vNormal;
uniform sampler2D reflected;
uniform mat4 reflectionVP,projectionMatrix,hullInverse;
uniform float uFoamStrength,uWindSpeed;
uniform vec2 uFlowDir;
uniform float uFlowSpeed;
vec3 detail(vec2 p,float d){
 vec2 a=p*vec2(1.43,2.1)+vec2(.34,-.65)*uTime;
 vec2 b=mat2(.75,.66,-.66,.75)*p*vec2(5.,3.8)+vec2(-.73,.32)*uTime;
 vec2 grad=(texture2D(grain,a/512.).rg-.5)*.11+(texture2D(grain,b/512.).rg-.5)*.061;
 grad+=(texture2D(grain,p*.027+uTime*.005).rg-.5)*.032*(1.-smoothstep(8.,28.,d));
 float m=(.64+uWindSpeed*.095)*(1.-smoothstep(14.,110.,d)*.86);
 return vec3(grad.x,0.,grad.y)*m;
}
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 float depth=texture2D(depthMap,uv).r;
 if(depth<gl_FragCoord.z)discard;
 vec3 p=vWorldPos, V=normalize(cameraPosition-p);
 if(hullInside((hullInverse*vec4(p,1.)).xyz)>-.008)discard;
 float d=distance(cameraPosition,p);
 vec2 q=p.xz-uTime*uFlowSpeed*uFlowDir;
 vec3 N=normalize(vNormal+detail(q,d));
 vec2 e=vec2(.074,0.);
 N=normalize(N+vec3(hullWave(p.xz-e)-hullWave(p.xz+e),0.,hullWave(p.xz-e.yx)-hullWave(p.xz+e.yx))/.148);
 vec3 bottom=back(uv,depth);
 vec3 R=reflect(-V,N);
 float incidence=clamp(abs(dot(N,V)),0.,1.);
 float fres=.032+.968*pow(1.-incidence,4.3);
 vec4 rc=reflectionVP*vec4(p.x,0.,p.z,1.);
 vec2 st=.5+.5*rc.xy/rc.w+vec2(N.x,N.z)*.088;
 float mask=smoothstep(.0,.036,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
 vec3 reflection=texture2D(reflected,clamp(st,.002,.998)).rgb;
 vec2 wake=sampleKelvinWake(p.xz,craft.xy,craft.zw,1.56);
 vec2 local=p.xz-craft.xy;
 float astern=local.y;
 float wash=exp(-.06*max(astern,0.))*smoothstep(.98,2.22,astern);
 // Folds of a half and a quarter metre, drawn out along the track, and one
 // finer layer which only frays their edges.
 vec2 w=q*vec2(1.,.6);
 float drift=soft(w*.8+9.);
 float mass=fold(w*2.1+drift*1.9)*.64+fold(w*4.6+drift*3.1+4.)*.36;
 float fray=fold(q*vec2(9.,5.5)+mass*5.)*.6+fold(q*vec2(23.,14.)+drift*9.)*.4;
 float froths=mass*.84+.08+(fray-.5)*.36;
 float shape=1.-smoothstep(.06,max(.11,.38+astern*.085),abs(local.x+.5*(drift-.5)));
 float sides=exp(-9.*pow(abs(abs(local.x)-.81-.15*astern),2.))*(1.-smoothstep(1.8,5.8,astern))*smoothstep(-2.,-.32,astern);
 float prop=smoothstep(.75,2.05,astern)*exp(-.095*astern);
 float aerated=1.1*sides+wake.y*.94+wash*(shape*.84+.16*prop);
 aerated+=1.5*shoulder(local);
 float airMass=clamp(aerated,0.,1.26);
 // Solid foam in the folds, and around it a thin skin with open holes.
 // Where hardly any air is left, not even the highest folds carry a skin.
 float rise=froths-.83+.49*min(airMass,1.)-.3*(1.-smoothstep(.08,.45,airMass));
 // Most edges are torn, some fade. The water lies still while the boat leaves,
 // so a hole keeps its place in it and opens with age, long side along the track.
 float age=smoothstep(.2,6.5,astern),px=fwidth(rise);
 float edge=max(px,mix(.075,.19,smoothstep(.5,.66,drift)));
 float hole=fold(q*vec2(5.2,2.)+drift*2.6)*.58+fold(q*vec2(2.2,.8)+mass*1.2+5.)*.42+(fray-.5)*.34;
 float shut=1.-smoothstep(0.,max(.11,fwidth(hole)),hole-mix(.64,.5,age));
 float foam=smoothstep(0.,edge,rise)*shut*smoothstep(.04,.5,airMass)*mix(1.,.72,age);
 // The mass is thick in places and lets the water through in others.
 foam*=mix(1.,smoothstep(.22,.6,fray*.55+mass*.45),.45);
 // Fresh breaks and torn rims are white, the mass between them is tinted.
 float lip=max((1.-smoothstep(.03,.14,rise))*(1.-.6*age),1.-smoothstep(-.6,1.1,astern));
 if(!gl_FrontFacing){
   vec3 through=refract(-V,-N,1.333);
   float tir=1.-smoothstep(.63,.687,incidence);
   vec3 sky=air(normalize(through+vec3(.0,.002,.0)));
   vec3 dark=mix(vec3(.007,.088,.115),reflection,mask*.48);
   vec3 c=mix(sky,dark,max(tir,fres));
   c+=vec3(.18,.31,.3)*pow(max(.0,1.-abs(incidence-.667)),48.);
   c=mix(c,mix(vec3(.50,.75,.73),uShallowColor*1.2,.5),foam*.66);
   c=fogWater(c,p,d);
   gl_FragColor=vec4(c,1.);return;
 }
 vec3 transmitted=refract(-V,N,.75019);
 float thickness=max(0.,p.y-bottom.y);
 vec3 entry=p+transmitted*min(4.5,thickness/max(.2,-transmitted.y));
 vec4 clip=projectionMatrix*viewMatrix*vec4(entry,1.);
 vec2 rb=.5+.5*clip.xy/clip.w;
 float inside=smoothstep(.0,.07,min(min(rb.x,1.-rb.x),min(rb.y,1.-rb.y)));
 rb=mix(uv,rb,.83*inside);
 float hit=texture2D(depthMap,rb).x;
 vec3 backPos=back(rb,hit);
 if(hit<=gl_FragCoord.z||backPos.y>p.y){rb=uv;backPos=bottom;}
 float s=min(38.,distance(p,backPos));
 vec3 bed=texture2D(substrate,rb).rgb;
 // Fine matter hangs in slow clouds: it veils the bed and catches the light.
 float cloud=silt*(.55+.9*soft(q*.31+drift*.5));
 vec3 opaque=exp(-s*(absorb+cloud*.34));
 vec3 deep=mix(uDeepColor*.46,uShallowColor*.32,exp(-.26*s));
 float lit=sunVisibility(p);
 deep+=lightTint*uShallowColor*cloud*.1;
 vec3 c=mix(deep,bed,opaque)*(.49+.51*lit);
 vec3 sky=mix(air(R),reflection,mask*.84);
 c=mix(c,sky,fres);
 // A broad glint contains the energy that falls below pixel scale.
 float broad=dot(normalize(V+uSunDir),N);
 float spec=pow(max(.0,broad),620.)*1.6+pow(max(.0,broad),2750.)*7.7;
 c+=lightTint*spec*(.27+fres)*lit;
 float shore=(1.-smoothstep(.0,.32,thickness))*smoothstep(.01,.07,thickness);
 // The bank foams in places, with bare water between them.
 foam=max(foam,smoothstep(.36,.6,froths)*smoothstep(.4,.62,drift)*shore*.8);
 float tone=fray*.45+mass*.3+soft(q*47.+fray*3.)*.25;
 vec3 froth=mix(mix(vec3(.2,.32,.3),vec3(.66,.7,.64),smoothstep(.3,.62,tone)),mix(vec3(1.),lightTint,.22)*1.08,lip*smoothstep(.2,.5,tone))*(.67+.33*lit);
 c=mix(c,froth,min(1.,foam*(.66+.48*uFoamStrength)));
 // Air below the surface: one broad pale body under the open foam.
 c=mix(c,(uShallowColor*.4+.06)*(.6+.4*lit),min(.5,aerated*.36)*(1.-foam));
 vec2 shade=local+vec2(.295,-1.24);
 float ao=1.-smoothstep(.5,1.5,length(shade/vec2(1.04,3.04)));
 c*=1.-.7*ao;
 c+=lightTint*foam*(.07+.3*pow(max(.0,dot(-V,uSunDir)),7.));
 gl_FragColor=vec4(mix(c,air(normalize(p-cameraPosition))*.8,smoothstep(46.,163.,d)),1.);
}`,$e=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,et=`
uniform sampler2D hdr;uniform float below;varying vec2 vUv;
void main(){
 vec2 p=vUv-.5;vec3 c=texture2D(hdr,vUv).rgb;
 vec3 b=vec3(0.);
 for(int i=0;i<12;i++){
   float a=float(i)*2.39996;vec2 q=vUv+vec2(cos(a)*.56,sin(a))*(float(i)+1.)*.0024;
   b+=max(texture2D(hdr,q).rgb-1.,vec3(0.));
 }
 c+=b*.012;
 c*=1.11-.68*dot(p,p);c=mix(c,vec3(.003,.052,.084),below*.13);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;function q(){let r=new URLSearchParams(location.search),a=r.has(`capture`),o=document.querySelector(`canvas`),u=Number(r.get(`seed`)||6138),m=new e({canvas:o,antialias:!1,preserveDrawingBuffer:a,powerPreference:`high-performance`});me(m),m.toneMappingExposure=1.09,m.info.autoReset=!1;let _=new ne(54,1,.032,660),v=_.clone(),T=new c,E=new b,oe=new b,O=(...e)=>new s(...e),ce=new ee(16768952,2.38);E.add(ce,new h(16186111,7379627,1.67));let le=()=>new x(1,1,{type:p}),k=le(),ve=le(),ye=le();k.depthTexture=new d(1,1,se);let A=Je(m,B),j=he({preset:`lagoon`,windDir:[.6,-.8]},t);for(let[e,t]of Object.entries({craft:new f,res:new g,waves:A.texture,ahead:0,absorb:O(),silt:0,wet:1,glacier:0,below:0,dusk:0,lightTint:O(1,.74,.46),grain:Ie(u),reflected:ve.texture,reflectionVP:new re,invView:new re,mirror:0,substrate:k.texture,depthMap:k.depthTexture,hdr:ye.texture}))j[e]={value:t};let M=new l(-51,51,49,-49,.25,210);M.position.set(36,42,-99),M.lookAt(0,0,-12),M.updateMatrixWorld(),j.shadowVP={value:new re().multiplyMatrices(M.projectionMatrix,M.matrixWorldInverse)};let Se=new x(3072,3072);Se.depthTexture=new d(3072,3072,se),j.occlusion={value:null},j.uSunDir.value.set(.31,.38,-1).normalize();let Ce=fe(`cove`,{cove:!0}),N=Le(E,j,u);N.visible=r.get(`env`)!==`plain`;function we(){j.occlusion.value=null,m.setRenderTarget(Se);try{m.render(E,M)}finally{m.setRenderTarget(null),j.occlusion.value=Se.depthTexture}}we();let Te=be({draft:.2}),P=xe(Te);j.hullInverse={value:new re},E.add(P.group),P.group.traverse(e=>{if(!e.material)return;e.material.roughness===.8?e.scale.x=.86:e.material.roughness===.62&&(e.scale.x=.955);let t=e.material.color;e.material.roughness===.8?t.setHex(10576437):e.material.roughness===.86?t.setHex(5519914):e.material.roughness===.48?t.setHex(1921368):e.material.roughness===.32&&t.setHex(2111812)});let F=new C(1,1,434,596).rotateX(-Math.PI/2),Ee=F.attributes.position;for(let e=0;e<Ee.count;e++){let t=Ee.getX(e),n=Ee.getZ(e);Ee.setXYZ(e,t*(47+1430*t*t),0,n*(106+1350*n*n)-18)}let ke=new w(F,new i({uniforms:j,vertexShader:Xe,fragmentShader:Qe.replace(`void main()`,`float select(float a,float b,bool c){return c?b:a;}
`+Te.shader()+`void main()`),side:2})),Ae=e=>{let t=new w(new C(2,2),new i({uniforms:j,vertexShader:$e,fragmentShader:e,depthWrite:!1,depthTest:!1}));return t.frustumCulled=!1,t},je=Ae(Ze),Ne=Ae(et),Pe=new w(new C(2,2),new i({uniforms:{plate:{value:null},amount:{value:0}},vertexShader:$e,fragmentShader:`uniform sampler2D plate;uniform float amount;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(plate,vUv).rgb,amount);}`,transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1}));Pe.frustumCulled=!1;let I=null,L=0;function Fe(){m.setRenderTarget(null),m.render(Ne,T);let{x:e,y:t}=j.res.value;I&&I.image.width===e&&I.image.height===t||(I?.dispose(),I=new ie(e,t)),m.copyFramebufferToTexture(I),Pe.material.uniforms.plate.value=I,L=1}let R=ge({maxParticles:256}),z=new S;for(let[e,t,r]of[[`position`,R.positions,3],[`aScale`,R.scales,1],[`opacity`,R.alphas,1],[`speed`,R.velocities,3]])z.setAttribute(e,new n(t,r).setUsage(y));let V=new ue(z,new i({uniforms:j,transparent:!0,depthWrite:!1,vertexShader:`attribute float opacity,aScale;attribute vec3 speed;varying float strength;uniform vec2 res;uniform float ahead;void main(){vec4 eye=modelViewMatrix*vec4(position+speed*ahead,1.);gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(res.y*aScale*.05/-eye.z,1.,11.);strength=opacity*smoothstep(-.03,.13,position.y);}`,fragmentShader:`uniform sampler2D depthMap;uniform vec2 res;varying float strength;void main(){if(texture2D(depthMap,gl_FragCoord.xy/res).r<gl_FragCoord.z)discard;float a=1.-smoothstep(.0,.51,length(gl_PointCoord-.5));gl_FragColor=vec4(1.15,1.04,.86,a*strength*.6);}`}));V.frustumCulled=!1;let Re=He(j,Te);oe.add(V,Re.drops);let{sin:ze,cos:H,min:Be,max:Ve}=Math,Ue=e=>Ve(0,Be(1,e)),U=(e,t,n)=>{let r=Ue((n-e)/(t-e));return r*r*(3-2*r)},W={points:[[-.66,-1.28],[.66,-1.28],[-.66,1.28],[.66,1.28]],stiffness:173,draft:-.006},We=Oe({windSpeed:2.5,windDir:[.6,-.8],damping:.79}),Ge=Me(),G=-1,Ke={y:0,pitch:0,roll:0},Ye=`lagoon`,K=0,q=0,J=!1,tt=0,nt=`lagoon`,Y=0,X=0,Z=!1,rt=[`lagoon`,`river`,`ocean`,`glacier`],it={lagoon:{shallowColor:7326128,deepColor:1533038,absorb:[.5,.2,.165],silt:.14},river:{shallowColor:8751450,deepColor:2768944,absorb:[.42,.36,.52],silt:.3},ocean:{shallowColor:2917540,deepColor:469845,absorb:[.8,.31,.13],silt:.04},glacier:{shallowColor:11917010,deepColor:6068384,absorb:[.66,.4,.36],silt:.85}},at=Object.fromEntries(rt.map(e=>{let t={..._e(e),...it[e]};return[e,{...t,shallow:new D(t.shallowColor),deep:new D(t.deepColor),absorb:O(...t.absorb)}]}));function ot(e){let t=nt,n=Ye,r=U(0,1.04,e-Y);J||(e<4?t=n=`lagoon`:e<5.55?(t=`lagoon`,n=`ocean`,r=U(4,4.95,e)):e<6.55?(t=`ocean`,n=`glacier`,r=U(5.55,6.21,e)):(t=`glacier`,n=`lagoon`,r=U(6.55,7.53,e))),document.querySelectorAll(`[data-p]`).forEach(e=>{let i=String(e.dataset.p===(r>.5?n:t));e.getAttribute(`aria-pressed`)!==i&&e.setAttribute(`aria-pressed`,i)});let i=at[t],a=at[n],o=(e,t)=>e+(t-e)*r;j.uShallowColor.value.lerpColors(i.shallow,a.shallow,r),j.uDeepColor.value.lerpColors(i.deep,a.deep,r);for(let e of[`clarity`,`shaftStrength`,`causticsStrength`,`foamStrength`])j[`u`+e[0].toUpperCase()+e.slice(1)].value=o(i[e],a[e]);j.absorb.value.lerpVectors(i.absorb,a.absorb,r),j.silt.value=o(i.silt,a.silt),j.glacier.value=o(Number(t===`glacier`),Number(n===`glacier`)),j.uWindSpeed.value=2.5+o(Number(t===`ocean`),Number(n===`ocean`))*2.7,j.uFlowDir.value.set(0,1),j.uFlowSpeed.value=.63*o(Number(t===`river`),Number(n===`river`))}function st(e){let t=Math.round(e*60);for(t<G&&(G=-1,W.vy=W.y=W.pitch=W.roll=0,Ke={y:0,pitch:0,roll:0},Ge.reset(),A.reset(),R.clear());G<t;){let e=++G/60;Ke={y:W.y,pitch:W.pitch,roll:W.roll},W.z=14-e*4.05,W.x=1.2*ze(e*.36),We.stepBody(W,1/60,e);let t=De(-7,1,e,{windDir:[.6,-.8],windSpeed:2.5}).height;j.wet.value=Ge.update(1/60,t>.031),A.step(W.x,W.z+1.85,.432*H(.36*e),-4.05,G,j.uFlowSpeed.value),R.step(1/60)}j.waves.value=A.texture;for(let e of Object.values(z.attributes))e.needsUpdate=!0;z.setDrawRange(0,R.activeCount);let n=Ue(e*60-G+.5)-.5,r=e=>W[e]+(W[e]-(Ke[e]??W[e]))*n,i=1.2*ze(e*.36),a=14-e*4.05;P.group.position.set(i,r(`y`),a),P.group.rotation.set(r(`pitch`)+.036,-.104*H(e*.36),r(`roll`),`YXZ`),j.ahead.value=n/60,Re.update(e,De(i,a-1,e,{windDir:[.6,-.8],windSpeed:2.5}).height+.1),P.prop.rotation.z=e*31,P.frame.updateWorldMatrix(!0,!1),j.hullInverse.value.copy(P.frame.matrixWorld).invert(),j.craft.value.set(i,a,.432*H(.36*e),-4.05)}let ct=r.has(`opening`)?qe(E,j,ce,m):null,lt=O(0,1,0),Q=O(),$=O();function ut(e){let t=P.group.position,n=53;if(J){let e=q;$.set(4.3-2.6*e,2.3-4.3*e,6.51-5.3*e).applyAxisAngle(lt,tt),Q.set(0,.29+.64*e,-1.42+e)}else if(e<2)$.set(5.32-e*1.25,1.04+e*1.15,4.04+e*1.14),Q.set(-.7,.15,-1),n=47+e*2;else if(e<4){let t=e-2;$.set(-2.28+.58*t,.59+t*.59,4.18+.65*t),Q.set(-.52,.05,.09),n=62}else if(e<7.5){let t=(e-4)/3.5;$.set(-4.7+6.85*t,6.29-3.85*t,6.34),Q.set(.03,0,-.23)}else if(e<10.5){let t=e-7.5;$.set(2.18-1.77*t+.46*(1-U(.29,.98,t)),1.01*(1-U(0,.524,t))-.2*U(.33,.79,t)-2.28*U(.61,1.39,t)+.66*U(2.16,2.96,t),3.16-1.31*t),Q.set(-1.53+1.93*U(1.38,2.88,t),-2.23+3.5*U(.72,2.25,t),-1.55+.28*t),n=69+10*U(0,2,t)}else{let t=e-10.5;$.set(-3.25+.64*t,.37+1.51*t,5.08+2.34*t),Q.set(0,.48+.38*t,-1.5),n=54-1.53*t}if(ct&&(n=ct.camera(e-Y,$,Q)),$.add(t),Q.add(t),_.aspect<1){let r=1-_.aspect;n+=r*42,!J&&e<2&&($.x=t.x+($.x-t.x)*(1-.69*r),$.z+=r*1.6)}$.y=Math.max($.y,B($.x,$.z)+.49),_.near=.14,_.fov=n,_.updateProjectionMatrix(),_.position.copy($),_.lookAt(Q),_.updateMatrixWorld(),j.invView.value.multiplyMatrices(_.matrixWorld,_.projectionMatrixInverse);let r=De($.x,$.z,e,{windDir:[.6,-.8],windSpeed:2.5}).height-$.y;j.below.value=U(-.089,.091,r);let i=J?q:U(7.5,8.48,e)*(1-U(9.92,10.5,e));j.uSunDir.value.set(.235-.012*e,.136+1.47*i,-1).normalize(),j.lightTint.value.set(1,.67+.27*i,.325+.5*i),ce.position.copy(j.uSunDir.value),ce.color.copy(new D().setRGB(...j.lightTint.value.toArray())),ct?.light(e-Y,t),v.copy(_),v.fov=2*Math.atan(1.16*Math.tan(_.fov*Math.PI/360))*180/Math.PI,v.updateProjectionMatrix(),v.position.y=-$.y,v.up.set(0,-1,0),v.lookAt(Q.x,-Q.y,Q.z),v.updateMatrixWorld(),j.reflectionVP.value.multiplyMatrices(v.projectionMatrix,v.matrixWorldInverse)}function dt(e){m.info.reset(),j.uTime.value=e,ot(e),st(e),ut(e);let t=j.below.value>.5;j.mirror.value=t?-1:1,P.group.visible=!t,m.setRenderTarget(ve),m.render(E,v),P.group.visible=!0,j.mirror.value=0,m.setRenderTarget(k),m.render(E,_),m.setRenderTarget(ye),m.render(je,T),m.autoClear=!1,m.render(ke,_),t||m.render(oe,_),m.autoClear=!0,m.setRenderTarget(null),m.render(Ne,T)}let ft,pt=pe(m,r,()=>{mt(),ft?.()});function mt(){let e=innerWidth,t=innerHeight,n=a?1:pt.ratio(Be(devicePixelRatio,1.5,1920/e));_.aspect=e/t,m.setPixelRatio(n),m.setSize(e,t,!1),m.getDrawingBufferSize(j.res.value);let{x:r,y:i}=j.res.value;for(let e of[k,ye])e.setSize(r,i);let o=pt.level===2?.86:pt.level?.58:.36;ve.setSize(Math.ceil(r*o),Math.ceil(i*o)),L=0}function ht(){return[m.info.render.calls,m.info.render.triangles,R.activeCount]}if(mt(),(a||r.has(`clean`))&&document.body.classList.add(`clean`),document.querySelector(`#load`).remove(),dt(0),window.cinema={canvas:o,renderAt:dt,stats:ht},a&&(rt.includes(r.get(`water`))&&(nt=Ye=r.get(`water`),J=!0,Y=-9),r.has(`orbit`)&&(J=!0,tt=Number(r.get(`orbit`))),Object.assign(window,{renderAt:dt,ready:!0})),!a){Ce.hidden=!1;let e=document.querySelector(`#play`),t=document.querySelector(`#dive`),n=document.querySelector(`#plants`),r=()=>{n.setAttribute(`aria-pressed`,String(N.visible)),n.title=N.visible?`Hide vegetation`:`Show vegetation`};r(),de(!0),n.onclick=()=>{N.visible=!N.visible;let e=new URL(location.href);e.searchParams.set(`env`,N.visible?`original`:`plain`),history.replaceState(null,``,e),r(),P.group.visible=!1,we(),P.group.visible=!0,c()};let i=0,a=0,s=null;function c(){!document.hidden&&!a&&(a=requestAnimationFrame(l))}ft=c;function l(e){if(a=0,!Z&&i&&e-i<1e3/pt.fps-.4){c();return}let t=i?Be(.066,(e-i)/1e3):0;i=e,Z||(X+=t,X>=15&&(Fe(),X-=15,Y-=15));let n=Number(K);Math.abs(n-q)>.001?q+=(n-q)*(1-Math.exp(-Ve(.016,t)*3.2)):q=n,dt(X),L>0&&(Z||(L=Ve(0,L-t/1.3)),Pe.material.uniforms.amount.value=L*L,m.autoClear=!1,m.render(Pe,T),m.autoClear=!0),Z&&n===q||c()}function u(){Z=!Z,de(!Z),i=0,c()}function d(e){nt=Z?e:Ye,Ye=e,J=!0,Y=X,c()}for(let e of document.querySelectorAll(`[data-p]`))e.onclick=()=>d(e.dataset.p);t.onclick=()=>{K=!K,J=!0,t.textContent=K?`Rise ↑`:`Dive ↓`,c()},e.onclick=u,o.onpointerdown=e=>{s={x:e.clientX,angle:tt},o.setPointerCapture(e.pointerId)},o.onpointermove=e=>{s&&Math.abs(e.clientX-s.x)>3&&(J=!0,tt=s.angle+(e.clientX-s.x)*.007,c())},o.onpointerup=e=>{if(s&&Math.abs(e.clientX-s.x)<4){let t=new ae;t.setFromCamera(new g(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),_);let n=t.ray.intersectPlane(new te(lt,0),O());n&&(A.hit(n.x,n.z),R.emitSplash(n.x,0,n.z,.8,26))}s=null,c()},o.onpointercancel=()=>{s=null},document.querySelector(`#reset`).onclick=()=>{J=!1,X=Y=tt=q=K=L=0,t.textContent=`Dive ↓`,c()},addEventListener(`keydown`,e=>{e.code===`KeyD`&&!e.repeat&&!e.target.closest(`input,select,textarea`)&&t.click()}),document.addEventListener(`visibilitychange`,()=>{i=0,document.hidden?(cancelAnimationFrame(a),a=0):c()}),addEventListener(`resize`,()=>{mt(),c()}),matchMedia(`(prefers-reduced-motion: reduce)`).matches&&u(),c()}}export{q as mountLab};