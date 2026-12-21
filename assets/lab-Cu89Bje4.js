import{n as e,r as t}from"./three.module-Bs83duHW.js";import{r as n,t as r}from"./dock-aCUXEWiX.js";import{B as i,Cn as a,Co as o,Dr as s,Fo as c,Fs as l,G as u,Gi as d,Gn as f,Ht as p,Is as m,Nn as h,Pi as g,Pn as _,Ps as v,Pt as y,Qr as b,Qt as ee,So as x,Us as S,V as C,Wt as w,Xi as T,Yi as E,Yr as D,Zi as O,Zr as k,_n as te,do as A,eo as j,et as ne,io as re,jn as ie,jr as M,ks as ae,no as oe,oo as se,pn as N,q as ce,ta as le}from"./three.core-BkCwB-2w.js";import{t as ue}from"./quality-CcifnomI.js";import{n as de}from"./grade-1mxJ6QjA.js";import{a as fe,c as pe,n as me,t as he}from"./boat-BPPsQRPE.js";import{t as P}from"./BufferGeometryUtils-DYJN1Lnt.js";import{t as F}from"./piece-tuUXhNF3.js";var ge=Object.freeze({lagoon:Object.freeze({shallowColor:3856076,deepColor:679290,clarity:.92,foamStrength:.55,causticsStrength:.88,waterDepth:3.2,shoreFade:.42,ior:1.333,shaftStrength:.72}),river:Object.freeze({shallowColor:3903354,deepColor:1262410,clarity:.68,foamStrength:.85,causticsStrength:.55,waterDepth:2,shoreFade:.28,ior:1.333,shaftStrength:.38}),pond:Object.freeze({shallowColor:4552020,deepColor:1453602,clarity:.42,foamStrength:.25,causticsStrength:.3,waterDepth:1.5,shoreFade:.25,ior:1.333,shaftStrength:.2}),ocean:Object.freeze({shallowColor:1802147,deepColor:335675,clarity:.78,foamStrength:.95,causticsStrength:.62,waterDepth:8,shoreFade:.55,ior:1.338,shaftStrength:.6}),moor:Object.freeze({shallowColor:4866859,deepColor:1709838,clarity:.22,foamStrength:.18,causticsStrength:.12,waterDepth:1.2,shoreFade:.2,ior:1.335,shaftStrength:.1}),glacier:Object.freeze({shallowColor:7328488,deepColor:1132907,clarity:.86,foamStrength:.48,causticsStrength:.75,waterDepth:4.5,shoreFade:.35,ior:1.331,shaftStrength:.68})});function _e(e){if(typeof e!=`string`||!Object.prototype.hasOwnProperty.call(ge,e))throw RangeError(`Unknown water preset "${String(e)}". Available presets: ${Object.keys(ge).join(`, `)}`);return{...ge[e]}}function ve({maxParticles:e=256,gravity:t=-9.81}={}){let n=Math.max(1,Math.floor(e)),r=new Float32Array(n*3),i=new Float32Array(n*3),a=new Float32Array(n),o=new Float32Array(n),s=new Float32Array(n),c=new Float32Array(n),l=0,u=2654435769;function d(){return u=u*1664525+1013904223>>>0,u/4294967296}function f(e,t,u,f=1,p=16){let m=Number.isFinite(f)?Math.max(.05,f):1,h=Math.min(Math.max(0,Math.floor(p)),n-l);for(let n=0;n<h;n++){let f=l,p=f*3,g=n/Math.max(1,h)*Math.PI*2+(d()-.5)*.35,_=(1.2+d()*2.2)*m,v=(2.4+d()*3.1)*m;r[p]=e,r[p+1]=t,r[p+2]=u,i[p]=Math.cos(g)*_,i[p+1]=v,i[p+2]=Math.sin(g)*_,a[f]=0,o[f]=.45+d()*.55*Math.min(2,m),s[f]=(.12+d()*.18)*Math.min(2,.6+m*.4),c[f]=1,l++}return h}function p(e,t,u,f,p,m=1,h=12){let g=Number.isFinite(m)?Math.max(.05,m):1,_=Math.hypot(f,p),v=_>1e-6?f/_:1,y=_>1e-6?p/_:0,b=-y,ee=v,x=Math.min(Math.max(0,Math.floor(h)),n-l);for(let n=0;n<x;n++){let n=l,f=n*3,p=(1.6+d()*2.8)*g,m=(d()-.5)*1.6*g,h=(1.8+d()*2.6)*g;r[f]=e+(d()-.5)*.15,r[f+1]=t,r[f+2]=u+(d()-.5)*.15,i[f]=v*p+b*m,i[f+1]=h,i[f+2]=y*p+ee*m,a[n]=0,o[n]=.55+d()*.65*Math.min(2,g),s[n]=(.18+d()*.25)*Math.min(2.2,.7+g*.4),c[n]=.9,l++}return x}function m(e){if(!Number.isFinite(e)||e<=0||l===0)return;let n=Math.exp(-.85*e),u=0;for(;u<l;){let d=a[u]+e;if(d>=o[u]){if(l--,u<l){let e=u*3,t=l*3;r[e]=r[t],r[e+1]=r[t+1],r[e+2]=r[t+2],i[e]=i[t],i[e+1]=i[t+1],i[e+2]=i[t+2],a[u]=a[l],o[u]=o[l],s[u]=s[l],c[u]=c[l]}continue}let f=u*3;i[f]*=n,i[f+1]=(i[f+1]+t*e)*n,i[f+2]*=n,r[f]+=i[f]*e,r[f+1]+=i[f+1]*e,r[f+2]+=i[f+2]*e,a[u]=d,c[u]=Math.max(0,1-d/o[u]),u++}}function h(){l=0}return{maxParticles:n,positions:r,velocities:i,ages:a,lifetimes:o,scales:s,alphas:c,emitSplash:f,emitWaveSpray:p,step:m,clear:h,get activeCount(){return l}}}var ye=`
precision highp float;

uniform float uTime;
uniform float uWindSpeed;
uniform vec2 uWindDir;
uniform vec2 uFlowDir;
uniform float uFlowSpeed;
uniform float uTemperatureC;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
varying float vCrest;
varying float vDepthHint;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    value += amp * valueNoise(p);
    p = p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return value;
}

vec3 gerstnerWave(
  vec2 pos,
  vec2 dir,
  float steepness,
  float wavelength,
  float speed,
  float time,
  inout vec3 tangent,
  inout vec3 binormal
) {
  float k = 6.28318530718 / max(wavelength, 0.001);
  float c = sqrt(9.81 / k) * speed;
  vec2 d = normalize(dir);
  float f = k * (dot(d, pos) - c * time);
  float a = steepness / k;

  float cosF = cos(f);
  float sinF = sin(f);

  tangent += vec3(
    -d.x * d.x * (steepness * sinF),
    d.x * (steepness * cosF),
    -d.x * d.y * (steepness * sinF)
  );
  binormal += vec3(
    -d.x * d.y * (steepness * sinF),
    d.y * (steepness * cosF),
    -d.y * d.y * (steepness * sinF)
  );

  return vec3(
    d.x * (a * cosF),
    a * sinF,
    d.y * (a * cosF)
  );
}

void main() {
  vUv = uv;
  vec4 worldBase = modelMatrix * vec4(position, 1.0);
  vec2 xz = worldBase.xz;

  // Dampen wave motion as water freezes below 0 C
  float iceFactor = smoothstep(0.0, 4.0, -uTemperatureC);
  float liquidFactor = 1.0 - iceFactor * 0.92;

  float windAmp = clamp(0.15 + uWindSpeed * 0.08, 0.12, 1.4) * liquidFactor;
  vec2 wDir = length(uWindDir) > 0.0001 ? normalize(uWindDir) : vec2(1.0, 0.0);
  vec2 wPerp = vec2(-wDir.y, wDir.x);

  vec2 flowOffset = uFlowDir * (uFlowSpeed * uTime);
  vec2 sampleXZ = xz - flowOffset;

  vec3 tangent = vec3(1.0, 0.0, 0.0);
  vec3 binormal = vec3(0.0, 0.0, 1.0);
  vec3 disp = vec3(0.0);

  // 4-wave Gerstner stack
  disp += gerstnerWave(sampleXZ, wDir, 0.16 * windAmp, 14.0, 1.00, uTime, tangent, binormal);
  disp += gerstnerWave(sampleXZ, normalize(wDir * 0.85 + wPerp * 0.52), 0.12 * windAmp, 8.5, 1.15, uTime, tangent, binormal);
  disp += gerstnerWave(sampleXZ, normalize(wDir * 0.72 - wPerp * 0.69), 0.09 * windAmp, 4.8, 1.30, uTime, tangent, binormal);
  disp += gerstnerWave(sampleXZ, normalize(-wDir * 0.35 + wPerp * 0.93), 0.06 * windAmp, 2.6, 1.45, uTime, tangent, binormal);

  // FBM micro-displacement
  float fbmH = (fbm(sampleXZ * 0.35 + wDir * uTime * 0.35) - 0.5) * 0.12 * windAmp;
  disp.y += fbmH;

  vec3 displacedWorld = worldBase.xyz + disp;
  vWorldPos = displacedWorld;
  vNormal = normalize(cross(binormal, tangent));
  vCrest = clamp(disp.y * 1.8 + fbmH * 2.5, 0.0, 1.0);

  // Edge distance hint for shoreline foam / shallow absorption
  vec2 edgeDist = min(uv, 1.0 - uv);
  vDepthHint = clamp(min(edgeDist.x, edgeDist.y) * 6.0, 0.0, 1.0);

  gl_Position = projectionMatrix * viewMatrix * vec4(displacedWorld, 1.0);
}
`;function I(e,t){let n=t.slice();if(!e)return n;let r=Array.isArray(e)?e[0]:e.x,i=Array.isArray(e)?e[1]:n.length===3?e.y:e.y??e.z;if(Number.isFinite(r)&&(n[0]=r),Number.isFinite(i)&&(n[1]=i),n.length===3){let t=Array.isArray(e)?e[2]:e.z;Number.isFinite(t)&&(n[2]=t)}return n}function be(e,t,n){return e&&typeof e.Vector2==`function`?new e.Vector2(t,n):{x:t,y:n}}function xe(e,t,n,r){return e&&typeof e.Vector3==`function`?new e.Vector3(t,n,r):{x:t,y:n,z:r}}function L(e,t){if(e&&typeof e.Color==`function`)return new e.Color(t);let n=typeof t==`number`?t:16777215;return{r:(n>>16&255)/255,g:(n>>8&255)/255,b:(n&255)/255}}function Se(e={},t=null){let n=typeof e.preset==`string`?{..._e(e.preset),...e}:e,r=I(n.windDir,[1,0]),i=I(n.flowDir,[0,0]),a=I(n.sunDir,[.45,.78,.42]);return{uTime:{value:n.time??0},uWindSpeed:{value:n.windSpeed??2},uWindDir:{value:be(t,r[0],r[1])},uFlowDir:{value:be(t,i[0],i[1])},uFlowSpeed:{value:n.flowSpeed??0},uRainIntensity:{value:n.rainIntensity??0},uTemperatureC:{value:n.temperatureC??15},uSunDir:{value:xe(t,a[0],a[1],a[2])},uSunColor:{value:L(t,n.sunColor??16774358)},uSkyColor:{value:L(t,n.skyColor??8173800)},uShallowColor:{value:L(t,n.shallowColor??2795688)},uDeepColor:{value:L(t,n.deepColor??670556)},uClarity:{value:n.clarity??.75},uCausticsStrength:{value:n.causticsStrength??.65},uFoamStrength:{value:n.foamStrength??.7},uWaterDepth:{value:n.waterDepth??2.5},uShoreFade:{value:n.shoreFade??.35},uIOR:{value:n.ior??1.333},uShaftStrength:{value:n.shaftStrength??.45},uImpacts:{value:n.impacts instanceof Float32Array?n.impacts:new Float32Array(64)}}}var Ce=6.28318530718,R=9.81;function we(e,t,n){return e<t?t:e>n?n:e}function Te(e,t,n){let r=we((n-e)/(t-e),0,1);return r*r*(3-2*r)}function Ee(e,t,n,{windSpeed:r=2,windDir:i=[1,0],waterLevel:a=0,temperatureC:o=15,flowDir:s=null,flowSpeed:c=0}={},l=null){let u=l??{height:0,nx:0,ny:1,nz:0},d=1-Te(0,-4,o)*.92,f=we(.15+Math.max(0,r)*.08,.12,1.4)*d,p=1,m=0;if(Array.isArray(i))p=Number.isFinite(i[0])?i[0]:1,m=Number.isFinite(i[1])?i[1]:0;else if(i&&typeof i==`object`){p=Number.isFinite(i.x)?i.x:1;let e=i.y??i.z;m=Number.isFinite(e)?e:0}let h=Math.hypot(p,m),g=h>1e-4?p/h:1,_=h>1e-4?m/h:0,v=-_,y=g,b=e,ee=t;if(s&&c){let e=Array.isArray(s)?s[0]??0:s.x??0,t=Array.isArray(s)?s[1]??0:s.y??s.z??0;b-=e*c*n,ee-=t*c*n}let x=1,S=0,C=0,w=0,T=0,E=1,D=0;{let e=Ce/14,t=Math.sqrt(R/e)*1,r=.16*f,i=e*(g*b+_*ee-t*n),a=r/e,o=Math.cos(i),s=Math.sin(i),c=r*s,l=r*o;x+=-g*g*c,S+=g*l,C+=-g*_*c,w+=-g*_*c,T+=_*l,E+=-_*_*c,D+=a*s}{let e=g*.85+v*.52,t=_*.85+y*.52,r=Math.hypot(e,t)||1,i=e/r,a=t/r,o=Ce/8.5,s=Math.sqrt(R/o)*1.15,c=.12*f,l=o*(i*b+a*ee-s*n),u=c/o,d=Math.cos(l),p=Math.sin(l),m=c*p,h=c*d;x+=-i*i*m,S+=i*h,C+=-i*a*m,w+=-i*a*m,T+=a*h,E+=-a*a*m,D+=u*p}{let e=g*.72-v*.69,t=_*.72-y*.69,r=Math.hypot(e,t)||1,i=e/r,a=t/r,o=Ce/4.8,s=Math.sqrt(R/o)*1.3,c=.09*f,l=o*(i*b+a*ee-s*n),u=c/o,d=Math.cos(l),p=Math.sin(l),m=c*p,h=c*d;x+=-i*i*m,S+=i*h,C+=-i*a*m,w+=-i*a*m,T+=a*h,E+=-a*a*m,D+=u*p}{let e=-g*.35+v*.93,t=-_*.35+y*.93,r=Math.hypot(e,t)||1,i=e/r,a=t/r,o=Ce/2.6,s=Math.sqrt(R/o)*1.45,c=.06*f,l=o*(i*b+a*ee-s*n),u=c/o,d=Math.cos(l),p=Math.sin(l),m=c*p,h=c*d;x+=-i*i*m,S+=i*h,C+=-i*a*m,w+=-i*a*m,T+=a*h,E+=-a*a*m,D+=u*p}let O=T*C-E*S,k=E*x-w*C,te=w*S-T*x,A=Math.hypot(O,k,te);return u.height=a+D,A>1e-6?(u.nx=O/A,u.ny=k/A,u.nz=te/A):(u.nx=0,u.ny=1,u.nz=0),u}function De({waterLevel:e=0,windSpeed:t=2,windDir:n=[1,0],damping:r=.92}={}){let i={waterLevel:e,windSpeed:t,windDir:n},a={height:0,nx:0,ny:1,nz:0};return{stepBody(e,t,n){if(!e)return e;let o=Number.isFinite(t)&&t>0?Math.min(t,.1):0,s=Number.isFinite(e.x)?e.x:0,c=Number.isFinite(e.z)?e.z:0,l=Number.isFinite(e.draft)?e.draft:0,u=Number.isFinite(e.stiffness)?e.stiffness:18,d=i.waterLevel,f=0,p=1,m=0,h=e.points;if(Array.isArray(h)&&h.length>0){let e=0,t=0,r=0,o=0,u=h.length;for(let l=0;l<u;l++){let u=h[l],d=Array.isArray(u)?u[0]??0:u?.x??0,f=Array.isArray(u)?u[1]??0:u?.z??u?.y??0;Ee(s+d,c+f,n,i,a),e+=a.height,t+=a.nx,r+=a.ny,o+=a.nz}d=e/u-l;let g=Math.hypot(t,r,o);g>1e-6&&(f=t/g,p=r/g,m=o/g)}else Ee(s,c,n,i,a),d=a.height-l,f=a.nx,p=a.ny,m=a.nz;let g=Number.isFinite(e.y)?e.y:d,_=Number.isFinite(e.vy)?e.vy:0;if(o>0){let t=(d-g)*u,n=we(r,.01,.9999)**(o*60);_=(_+t*o)*n,g+=_*o;let i=Math.atan2(m,p),a=Math.atan2(-f,p),s=Math.min(1,o*8),c=Number.isFinite(e.pitch)?e.pitch:0,l=Number.isFinite(e.roll)?e.roll:0;e.pitch=c+(i-c)*s,e.roll=l+(a-l)*s}return e.y=g,e.vy=_,e}}}1/Math.sqrt(8);var Oe=`#version 300 es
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

  // Solid obstacle mask (rocks, piers, hulls)
  float obsC = texture(uObstacleMap, advectedUv).r;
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
  float hL = texture(uObstacleMap, uvL).r > 0.5 ? hC : texture(uPrevField, uvL).r;
  float hR = texture(uObstacleMap, uvR).r > 0.5 ? hC : texture(uPrevField, uvR).r;
  float hD = texture(uObstacleMap, uvD).r > 0.5 ? hC : texture(uPrevField, uvD).r;
  float hU = texture(uObstacleMap, uvU).r > 0.5 ? hC : texture(uPrevField, uvU).r;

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
`;function ke({size:e=128,worldExtent:t=48,damping:n=.985,waveSpeed:r=.35}={}){let i=Math.max(16,Math.floor(e)),a=Math.max(1,t),o=a/i,s=0,c=0,l=0,u=0,d=new Float32Array(32),f=0,p={dx:0,dz:0,shiftU:0,shiftV:0,originX:0,originZ:0},m={data:d,count:0};return{updateCenter(e,t){let n=Math.round(e/o)+0,r=Math.round(t/o)+0,a=n-s,d=r-c;return s=n,c=r,l=n*o+0,u=r*o+0,p.dx=a,p.dz=d,p.shiftU=a/i,p.shiftV=d/i,p.originX=l,p.originZ=u,p},addImpulse(e,t,n=.5,r=.75){if(f>=8)return!1;let i=(e-l)/a+.5,s=(t-u)/a+.5;if(i<0||i>1||s<0||s>1)return!1;let c=f*4;return d[c]=i,d[c+1]=s,d[c+2]=n,d[c+3]=Math.max(o,r)/a,f++,!0},getImpulseBuffer(){return m.count=f,m},consumeImpulses(){let e=f;return f=0,m.count=0,e},stats(){return{size:i,worldExtent:a,texelWorldSize:o,texelCount:i*i,format:`RG16F`,damping:n,waveSpeed:r,originX:l,originZ:u,queuedImpulses:f}}}}var Ae=`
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
`;function je({dryRate:e=.08}={}){let t=Math.max(0,e),n=0;return{wet(e=1){let t=Math.min(1,Math.max(0,e));return t>n&&(n=t),n},update(e,r=!1){return r?(n=1,n):(n=Math.max(0,n-t*(Number.isFinite(e)&&e>0?e:0)),n)},getWetness(){return n},reset(){n=0}}}function z(){let e=document.createElement(`canvas`),t=e.getContext(`2d`);e.width=2048,e.height=1024;let n=437,r=()=>(n=Math.imul(n,1664525)+1013904223>>>0)/4294967296;function i(e,n,r,i,a,o){t.strokeStyle=`rgb(`+o+`,`+o+`,`+o+`)`,t.lineWidth=a,t.beginPath(),t.moveTo(e,n),t.lineTo(r,i),t.stroke()}for(let e=0;e<8;e++){t.save(),t.translate(e*256,0),t.beginPath(),t.rect(4,4,248,1016),t.clip(),t.translate(128,0),t.scale(.82,1);let n=(r()-.5)*18,a=.7+.38*r(),o=120+r()*90,s=e=>n*(1-e/1024)+1.55*Math.cos(e*.012);for(let e=22;e<1018;e+=4)i(s(e),e,s(e+5),e+5,1+e*.009,66);for(let t=0;t<228;t++){let n=935-(t+r())*4;if(n>780+e%3*66&&r()>.22)continue;let c=s(n),l=t%2?1:-1,u=(.23+.72*r())*128*l*a*(n/944)**.59*(1+.12*Math.sin(n*.048)),d=(.24+.86*r())*o*(n/980)**.72-14,f=65+Math.round(r()*87)+Math.round((1-n/980)*24),p=c,m=n,h=12+Math.floor(Math.abs(u)*.18);for(let e=0;e<=h;e++){let t=e/h,a=c+u*t,o=n+d*t*(1.55-.61*t)-t**6*17;i(p,m,a,o,Math.max(.5,2.1-1.6*t),f),p=a,m=o;for(let e=0;e<3;e++){let e=(9+r()*29)*(1.12-.49*t)*Math.min(1,.17+n*.004),s=(r()-.21)*l*e,c=(r()*1.7-.64)*e,u=Math.min(250,f+Math.round(78*r()*t));i(a,o,a+s,o+c,1.3+r()*2.5,u);for(let e=0;e<5;e++){let t=a+s*e*.22,n=o+c*e*.22;i(t,n,t+s*.22+(r()-.55)*12,n+c*.19-r()*9,1.1+r()*1.8,u)}}}}t.restore()}let a=new ce(e);return a.minFilter=M,a.anisotropy=4,a}var{abs:B,pow:Me,cos:V,sin:H,max:Ne,min:Pe}=Math,U=(e,t)=>pe(e,t,76);function Fe(e,t){let n=B(e+1.6*H(.12*t))-7-2*H(.18*t)-Ne(-t-30,0)*.64,r=2.2*U(.15*e,.15*t)+.92*U(.41*e,.41*t)+.36*U(e,t);return-(1.86*Math.exp(-((e/5.3)**2)-((t+18)/11)**4))+Ne(-4.3,Pe(2.5+.11*B(e),n*.46-1.6))+r-.38+H(e*4.6+t*2.7+U(e*.53,t*.45))*.043}function Ie(e){let t=fe(e),n=new Uint8Array(1048576),r=[];for(let e=0;e<256;e++)r.push([t()*.72,t()*.72]);for(let e=0;e<262144;e++){let i=e%512/512,a=Math.floor(e/512)/512,o=16*i+.4*H(37.699*a+.47*V(25.133*i)),s=16*a+.39*V(31.4159*i+H(25.133*a)),c=9,l=9;for(let e=Math.floor(s)-1;e<=Math.floor(s)+1;e++)for(let t=Math.floor(o)-1;t<=Math.floor(o)+1;t++){let n=r[(e&15)*16+(t&15)],i=(t+n[0]-o)**2+(e+n[1]-s)**2;i<c?(l=c,c=i):i<l&&(l=i)}n[e*4]=t()*256,n[e*4+1]=t()*256,n[e*4+2]=255*Math.exp(-17*(Math.sqrt(l)-Math.sqrt(c))),n[e*4+3]=255*t()}let i=new y(n,512,512);return i.wrapS=i.wrapT=A,i.magFilter=s,i.minFilter=M,i.generateMipmaps=!0,i.needsUpdate=!0,i}var W=`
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
}`;function Le(e,t,n){let r=fe(n),a=[],s=new k(new c(480,44,24),new o({uniforms:t,side:1,depthWrite:!1,vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,fragmentShader:W+`varying vec3 ray;void main(){gl_FragColor=vec4(air(normalize(ray)),1.);}`}));s.frustumCulled=!1,s.renderOrder=-5,e.add(s);let l=new o({uniforms:t,side:2,vertexShader:`varying vec3 p,N;void main(){p=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:W+`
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
  }`});function u(t){t.computeVertexNormals(),t.deleteAttribute(`uv`);let n=new k(t,l);e.add(n)}let d=new O(112,164,326,419).rotateX(-Math.PI/2).translate(0,0,-18),p=d.attributes.position;for(let e=0;e<p.count;e++){let t=p.getX(e),n=p.getZ(e);p.setY(e,Fe(t,n))}u(d);let m=[];function h(e,t,o,s,c,l,u){let d=F({id:a.length+1,seed:n+a.length,rock:`sandstone`,kind:`field`,size:[s,c,l],age:.68,weathering:.63,segments:u}),f=new C;f.setAttribute(`position`,new i(d.positions,3)),f.setIndex(new i(d.indices,1)),f.rotateY(r()*Math.PI).rotateZ(.06+r()*.16).translate(e,t,o),a.push(f)}for(let e=0;e<148;e++){let e=24-r()*91,t=(r()<.5?1:-1)*(8+r()**1.8*23+Ne(-e-30,0)*.71),n=1.3+6*r()**2+Ne(0,B(t)-12)*.15,i=n*(.72+r()*.83),a=Fe(t,e);if(h(t,a-.15,e,n*1.43,i,n*1.24,B(t)<15?16:8),a>0)for(let i=0;i<8;i++)m.push([t+(r()-.5)*n*2,a-.3,e+(r()-.5)*n*2,2+r()*5.1])}for(let e=0;e<113;e++){let e=(r()-.5)*18,t=19-r()*68,n=.13+r()**3*1.8;h(e,Fe(e,t),t,n*1.43,n*.73,n,8)}u(P(a));for(let e of a)e.dispose();t.fir={value:z()};let _=new f(new O(1,1).translate(0,.5,0),new o({uniforms:t,side:2,vertexShader:`varying vec3 p;varying vec2 v;varying vec2 shade;
 void main(){
  vec3 root=instanceMatrix[3].xyz;
  vec3 tangent=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
  p=root+tangent*instanceMatrix[0][0]*position.x+vec3(0.,position.y*instanceMatrix[1][1],0.);
  v=vec2((uv.x+mod(float(gl_InstanceID),8.))/8.,uv.y);
  shade=vec2(uv.y,fract(float(gl_InstanceID)*.7548));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:W+`uniform sampler2D fir;varying vec3 p;varying vec2 v,shade;
 void main(){
  vec4 leaf=texture2D(fir,v);if(leaf.a<.36)discard;
  float sun=pow(max(0.,shade.x-.09+.12*shade.y),2.1)*sunVisibility(p);
  vec3 c=mix(vec3(.006,.015,.014),vec3(.051,.081,.04),leaf.r*shade.x);
  c+=mix(vec3(.25,.25,.036),vec3(.34,.45,.52),glacier)*sun*pow(leaf.r,3.);
  gl_FragColor=vec4(fogLight(c,p),1.);
 }`}),m.length),v=new g,y=0;for(let[e,,t,n]of m){let i=Fe(e,t);i<.62||(v.position.set(e,i-n*.09,t),v.scale.set(n*(.5+.24*r()),n*1.2,1),v.updateMatrix(),_.setMatrixAt(y++,v.matrix))}_.count=y,e.add(_);for(let e=0;e<3;e++){let t=new O(1,1,680,27),n=t.attributes.position;for(let t=0;t<n.count;t++){let r=n.getX(t)*6.284,i=n.getY(t)+.5,a=95+47*e+i*31+12*U(r*14,9*i),o=(8+40*U(r*6,7+e)+10*U(r*27,1+e)+6*U(r*68,i*7)+4*U(r*144,17))*(1-.88*Math.exp(-r*r*8))*(.8+.31*e);n.setXYZ(t,H(r)*a,o*i-5,-V(r)*a)}u(t)}return _}var Re=1.6,ze=9.81,Be=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};function G(e,t,n=new m){let r=t*.57-1.1,i=Math.floor((e-r)/Re),a=e=>Be(i+t*57,e);return n.set(r+i*Re+.7*a(1),.85+.3*a(2),0,0)}var K=`
uniform float uTime,lift;
uniform vec4 bursts[2];
// A point in boat axes (starboard, up from the water, aft) at time t.
vec3 aboard(vec3 q,float t){
 float yaw=.104*cos(.36*t);
 return vec3(1.2*sin(.36*t)+q.x-yaw*q.z,lift+q.y,14.-4.05*t+q.z+yaw*q.x);
}`;function Ve(e,t){e.bursts={value:[new m,new m]},e.lift={value:0};let n=e=>1.72-1.5*e,r=e=>t.halfWidthAt(e,.14),i=[],a=[];for(let e of[-1,1])for(let o=0;o<6;o++){let s=.2+.5*(o+Be(o,e+5))/6,c=n(s);i.push(s,Be(o,e+9),e),a.push(e*(r(c)+.24),t.centre+.4-c,.012+.013*Be(o,e+3))}let s=new C;s.setAttribute(`position`,new N(i,3)),s.setAttribute(`root`,new N(a,3));let c=new le(s,new o({uniforms:e,transparent:!0,depthWrite:!1,vertexShader:K+`uniform vec2 res;attribute vec3 root;varying float a;void main(){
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
   gl_FragColor=vec4(vec3(.84,.92,.89),a*.8*(1.-smoothstep(.3,.5,length(gl_PointCoord-.5))));}`}));return c.frustumCulled=!1,{drops:c,update(t,n){for(let n of[0,1])G(t,n,e.bursts.value[n]);e.lift.value=n}}}var{sin:He,cos:Ue,min:q,max:We}=Math,Ge=(e,t,n)=>{let r=We(0,q(1,(n-e)/(t-e)));return r*r*(3-2*r)},J=(e,t,n)=>e+(t-e)*n;function Y(e){let t=new b({color:3809843,side:2}),n=[];for(let[r,i,a,o,s]of[[-3.6,5.1,-14,.92,.31],[-5.1,4.5,-16,.8,1.4],[-1.9,5.6,-17,.85,3.8],[.4,5.9,-20,1.08,1.8],[-7.2,6.9,-22,.93,1.3]]){let l=new ie,u=new k(new c(1,9,6),t);u.scale.set(.066,.055,.32),l.add(u);for(let e of[-1,1]){let n=new C,r=[],i=[];for(let[t,n,a,o]of[[0,0,-.165,.14],[.22,.074,-.162,.094],[.397,.09,-.173,.047],[.625,.008,-.064,.084],[.795,-.051,.174,.179]]){let s=r.length/3;r.push(e*t,n,a,e*t,n,o),s&&i.push(s-2,s-1,s,s-1,s,s+1)}n.setAttribute(`position`,new N(r,3)),n.setIndex(i),l.add(new k(n,t))}l.scale.setScalar(o),e.add(l),n.push((e,t)=>{let n=s+9*t;l.position.set(e.x+r+1.5*t,i+.08*He(n),e.z+a-1.2*t),l.rotation.set(-.04,-.5,.14*He(n*.33)+.085,`YXZ`);let o=.095+.35*He(n)*(.44+.54*Ue(t*3+s));l.children[1].rotation.z=-o,l.children[2].rotation.z=o})}return n}function Ke(e,t,n,r){let i=Y(e);return t.dusk.value=1,r.toneMappingExposure=1.12,{camera(e,t,n){let r=.34+.7*(e-.6)/1.7,i=Ge(0,.9,r),a=Ge(.38,1.05,r);return t.set(J(2.15,.3,Ge(.15,1,r)),J(1.02,3.3,a),J(1.75,4.6,i)),n.set(J(-.35,0,i),J(.42,-.6,a),J(-3.4,-.1,a)),J(66,60,i)},light(e,r){for(let t of i)t(r,e);t.uShallowColor.value.setHex(5626076),t.uDeepColor.value.setHex(752288),t.absorb.value.set(.4,.095,.07),t.silt.value=.05,t.uSunDir.value.set(.2,.2,-1).normalize(),t.lightTint.value.set(1.1,.76,.68),n.position.set(.7,.8,.9),n.intensity=1.5,n.color.setRGB(1,.8,.74)}}}function qe(e,t){let n=ke({size:128,worldExtent:32,waveSpeed:.32,damping:.984}),r=new Uint8Array(16384);for(let e=0;e<128;e++)for(let n=0;n<128;n++)r[n+128*e]=t((n+.5)/128*32-16,(e+.5)/128*32-16)>=0?255:0;let i=new y(r,128,128,se);i.needsUpdate=!0;let o=new S(128,128,{type:h,format:j,depthBuffer:!1}),s=o.clone(),c={uPrevField:null,uObstacleMap:i,uTexelSize:new v(1/128,1/128),uShiftUV:new v,uFlowDir:new v,uDamping:n.stats().damping,uWaveSpeed:n.stats().waveSpeed,uImpulseCount:0,uImpulses:n.getImpulseBuffer().data};for(let e in c)c[e]={value:c[e]};let l=new oe({glslVersion:a,uniforms:c,depthTest:!1,depthWrite:!1,vertexShader:`in vec3 position;in vec2 uv;out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:Oe.replace(`#version 300 es`,``).replace(`out vec2 fragOut;`,`out vec4 fragOut;`).replaceAll(`fragOut = vec2(0.0);`,`fragOut = vec4(0.0);`).replace(`fragOut = vec2(clamp`,`vec2 rim=min(vUv,1.-vUv); fragOut=vec4(0.); fragOut.rg = mix(.70,1.,smoothstep(.0,.06,min(rim.x,rim.y)))*vec2(clamp`)}),d=new k(new O(2,2),l),f=new u;d.frustumCulled=!1;function p(){n.consumeImpulses();let t=e.getRenderTarget(),r=e.getClearColor(new ne),i=e.getClearAlpha();e.setClearColor(0,0);try{for(let t of[o,s])e.setRenderTarget(t),e.clear()}finally{e.setRenderTarget(t),e.setClearColor(r,i)}}return p(),{reset:p,get texture(){return o.texture},hit(e,t,r=.24){return n.addImpulse(e,t,r,.81)},step(t,r,i,a,l,u){l%3==0&&Math.hypot(i,a)>.2&&n.addImpulse(t+(l%2?.54:-.54),r,.063,.49);let p=e.getRenderTarget();c.uPrevField.value=o.texture,c.uImpulseCount.value=n.getImpulseBuffer().count,c.uFlowDir.value.set(0,u/60*128/32),e.setRenderTarget(s);try{e.render(d,f),[o,s]=[s,o],n.consumeImpulses()}finally{e.setRenderTarget(p)}},dispose(){d.geometry.dispose(),l.dispose(),o.dispose(),s.dispose(),i.dispose()}}}var X=`
uniform vec4 craft;
uniform sampler2D waves;
`+Ae+`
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
}`,Je=ye.replace(`void main()`,X+`
void main()`).replace(`disp.y += fbmH;`,`disp.y += fbmH; disp.y += hullWave(xz+disp.xz);`),Ye=`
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
}`,Xe=W+Ye+`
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
}`,Ze=W+X+Ye+`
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
}`,Qe=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,$e=`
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
}`;function et(){let a=new URLSearchParams(location.search),s=a.has(`capture`),c=document.querySelector(`canvas`),f=Number(a.get(`seed`)||6138),g=new e({canvas:c,antialias:!1,preserveDrawingBuffer:s,powerPreference:`high-performance`});de(g),g.toneMappingExposure=1.09,g.info.autoReset=!1;let y=new E(54,1,.032,660),b=y.clone(),A=new u,j=new x,ie=new x,M=(...e)=>new l(...e),oe=new w(16768952,2.38);j.add(oe,new _(16186111,7379627,1.67));let se=()=>new S(1,1,{type:h}),N=se(),ce=se(),fe=se();N.depthTexture=new p(1,1,ae);let pe=qe(g,Fe),P=Se({preset:`lagoon`,windDir:[.6,-.8]},t);for(let[e,t]of Object.entries({craft:new m,res:new v,waves:pe.texture,ahead:0,absorb:M(),silt:0,wet:1,glacier:0,below:0,dusk:0,lightTint:M(1,.74,.46),grain:Ie(f),reflected:ce.texture,reflectionVP:new D,invView:new D,mirror:0,substrate:N.texture,depthMap:N.depthTexture,hdr:fe.texture}))P[e]={value:t};let F=new d(-51,51,49,-49,.25,210);F.position.set(36,42,-99),F.lookAt(0,0,-12),F.updateMatrixWorld(),P.shadowVP={value:new D().multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse)};let ge=new S(3072,3072);ge.depthTexture=new p(3072,3072,ae),P.occlusion={value:null},P.uSunDir.value.set(.31,.38,-1).normalize();let ye=r(`cove`,{cove:!0}),I=Le(j,P,f);I.visible=a.get(`env`)!==`plain`;function be(){P.occlusion.value=null,g.setRenderTarget(ge);try{g.render(j,F)}finally{g.setRenderTarget(null),P.occlusion.value=ge.depthTexture}}be();let xe=me({draft:.2}),L=he(xe);P.hullInverse={value:new D},j.add(L.group),L.group.traverse(e=>{if(!e.material)return;e.material.roughness===.8?e.scale.x=.86:e.material.roughness===.62&&(e.scale.x=.955);let t=e.material.color;e.material.roughness===.8?t.setHex(10576437):e.material.roughness===.86?t.setHex(5519914):e.material.roughness===.48?t.setHex(1921368):e.material.roughness===.32&&t.setHex(2111812)});let Ce=new O(1,1,434,596).rotateX(-Math.PI/2),R=Ce.attributes.position;for(let e=0;e<R.count;e++){let t=R.getX(e),n=R.getZ(e);R.setXYZ(e,t*(47+1430*t*t),0,n*(106+1350*n*n)-18)}let we=new k(Ce,new o({uniforms:P,vertexShader:Je,fragmentShader:Ze.replace(`void main()`,`float select(float a,float b,bool c){return c?b:a;}
`+xe.shader()+`void main()`),side:2})),Te=e=>{let t=new k(new O(2,2),new o({uniforms:P,vertexShader:Qe,fragmentShader:e,depthWrite:!1,depthTest:!1}));return t.frustumCulled=!1,t},Oe=Te(Xe),ke=Te($e),Ae=new k(new O(2,2),new o({uniforms:{plate:{value:null},amount:{value:0}},vertexShader:Qe,fragmentShader:`uniform sampler2D plate;uniform float amount;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(plate,vUv).rgb,amount);}`,transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:!1}));Ae.frustumCulled=!1;let z=null,B=0;function Me(){g.setRenderTarget(null),g.render(ke,A);let{x:e,y:t}=P.res.value;z&&z.image.width===e&&z.image.height===t||(z?.dispose(),z=new te(e,t)),g.copyFramebufferToTexture(z),Ae.material.uniforms.plate.value=z,B=1}let V=ve({maxParticles:256}),H=new C;for(let[e,t,n]of[[`position`,V.positions,3],[`aScale`,V.scales,1],[`opacity`,V.alphas,1],[`speed`,V.velocities,3]])H.setAttribute(e,new i(t,n).setUsage(ee));let Ne=new le(H,new o({uniforms:P,transparent:!0,depthWrite:!1,vertexShader:`attribute float opacity,aScale;attribute vec3 speed;varying float strength;uniform vec2 res;uniform float ahead;void main(){vec4 eye=modelViewMatrix*vec4(position+speed*ahead,1.);gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(res.y*aScale*.05/-eye.z,1.,11.);strength=opacity*smoothstep(-.03,.13,position.y);}`,fragmentShader:`uniform sampler2D depthMap;uniform vec2 res;varying float strength;void main(){if(texture2D(depthMap,gl_FragCoord.xy/res).r<gl_FragCoord.z)discard;float a=1.-smoothstep(.0,.51,length(gl_PointCoord-.5));gl_FragColor=vec4(1.15,1.04,.86,a*strength*.6);}`}));Ne.frustumCulled=!1;let Pe=Ve(P,xe);ie.add(Ne,Pe.drops);let{sin:U,cos:W,min:Re,max:ze}=Math,Be=e=>ze(0,Re(1,e)),G=(e,t,n)=>{let r=Be((n-e)/(t-e));return r*r*(3-2*r)},K={points:[[-.66,-1.28],[.66,-1.28],[-.66,1.28],[.66,1.28]],stiffness:173,draft:-.006},He=De({windSpeed:2.5,windDir:[.6,-.8],damping:.79}),Ue=je(),q=-1,We={y:0,pitch:0,roll:0},Ge=`lagoon`,J=0,Y=0,X=!1,Ye=0,et=`lagoon`,tt=0,nt=0,Z=!1,rt=[`lagoon`,`river`,`ocean`,`glacier`],it={lagoon:{shallowColor:7326128,deepColor:1533038,absorb:[.5,.2,.165],silt:.14},river:{shallowColor:8751450,deepColor:2768944,absorb:[.42,.36,.52],silt:.3},ocean:{shallowColor:2917540,deepColor:469845,absorb:[.8,.31,.13],silt:.04},glacier:{shallowColor:11917010,deepColor:6068384,absorb:[.66,.4,.36],silt:.85}},at=Object.fromEntries(rt.map(e=>{let t={..._e(e),...it[e]};return[e,{...t,shallow:new ne(t.shallowColor),deep:new ne(t.deepColor),absorb:M(...t.absorb)}]}));function ot(e){let t=et,n=Ge,r=G(0,1.04,e-tt);X||(e<4?t=n=`lagoon`:e<5.55?(t=`lagoon`,n=`ocean`,r=G(4,4.95,e)):e<6.55?(t=`ocean`,n=`glacier`,r=G(5.55,6.21,e)):(t=`glacier`,n=`lagoon`,r=G(6.55,7.53,e))),document.querySelectorAll(`[data-p]`).forEach(e=>{let i=String(e.dataset.p===(r>.5?n:t));e.getAttribute(`aria-pressed`)!==i&&e.setAttribute(`aria-pressed`,i)});let i=at[t],a=at[n],o=(e,t)=>e+(t-e)*r;P.uShallowColor.value.lerpColors(i.shallow,a.shallow,r),P.uDeepColor.value.lerpColors(i.deep,a.deep,r);for(let e of[`clarity`,`shaftStrength`,`causticsStrength`,`foamStrength`])P[`u`+e[0].toUpperCase()+e.slice(1)].value=o(i[e],a[e]);P.absorb.value.lerpVectors(i.absorb,a.absorb,r),P.silt.value=o(i.silt,a.silt),P.glacier.value=o(Number(t===`glacier`),Number(n===`glacier`)),P.uWindSpeed.value=2.5+o(Number(t===`ocean`),Number(n===`ocean`))*2.7,P.uFlowDir.value.set(0,1),P.uFlowSpeed.value=.63*o(Number(t===`river`),Number(n===`river`))}function st(e){let t=Math.round(e*60);for(t<q&&(q=-1,K.vy=K.y=K.pitch=K.roll=0,We={y:0,pitch:0,roll:0},Ue.reset(),pe.reset(),V.clear());q<t;){let e=++q/60;We={y:K.y,pitch:K.pitch,roll:K.roll},K.z=14-e*4.05,K.x=1.2*U(e*.36),He.stepBody(K,1/60,e);let t=Ee(-7,1,e,{windDir:[.6,-.8],windSpeed:2.5}).height;P.wet.value=Ue.update(1/60,t>.031),pe.step(K.x,K.z+1.85,.432*W(.36*e),-4.05,q,P.uFlowSpeed.value),V.step(1/60)}P.waves.value=pe.texture;for(let e of Object.values(H.attributes))e.needsUpdate=!0;H.setDrawRange(0,V.activeCount);let n=Be(e*60-q+.5)-.5,r=e=>K[e]+(K[e]-(We[e]??K[e]))*n,i=1.2*U(e*.36),a=14-e*4.05;L.group.position.set(i,r(`y`),a),L.group.rotation.set(r(`pitch`)+.036,-.104*W(e*.36),r(`roll`),`YXZ`),P.ahead.value=n/60,Pe.update(e,Ee(i,a-1,e,{windDir:[.6,-.8],windSpeed:2.5}).height+.1),L.prop.rotation.z=e*31,L.frame.updateWorldMatrix(!0,!1),P.hullInverse.value.copy(L.frame.matrixWorld).invert(),P.craft.value.set(i,a,.432*W(.36*e),-4.05)}let ct=a.has(`opening`)?Ke(j,P,oe,g):null,lt=M(0,1,0),Q=M(),$=M();function ut(e){let t=L.group.position,n=53;if(X){let e=Y;$.set(4.3-2.6*e,2.3-4.3*e,6.51-5.3*e).applyAxisAngle(lt,Ye),Q.set(0,.29+.64*e,-1.42+e)}else if(e<2)$.set(5.32-e*1.25,1.04+e*1.15,4.04+e*1.14),Q.set(-.7,.15,-1),n=47+e*2;else if(e<4){let t=e-2;$.set(-2.28+.58*t,.59+t*.59,4.18+.65*t),Q.set(-.52,.05,.09),n=62}else if(e<7.5){let t=(e-4)/3.5;$.set(-4.7+6.85*t,6.29-3.85*t,6.34),Q.set(.03,0,-.23)}else if(e<10.5){let t=e-7.5;$.set(2.18-1.77*t+.46*(1-G(.29,.98,t)),1.01*(1-G(0,.524,t))-.2*G(.33,.79,t)-2.28*G(.61,1.39,t)+.66*G(2.16,2.96,t),3.16-1.31*t),Q.set(-1.53+1.93*G(1.38,2.88,t),-2.23+3.5*G(.72,2.25,t),-1.55+.28*t),n=69+10*G(0,2,t)}else{let t=e-10.5;$.set(-3.25+.64*t,.37+1.51*t,5.08+2.34*t),Q.set(0,.48+.38*t,-1.5),n=54-1.53*t}if(ct&&(n=ct.camera(e-tt,$,Q)),$.add(t),Q.add(t),y.aspect<1){let r=1-y.aspect;n+=r*42,!X&&e<2&&($.x=t.x+($.x-t.x)*(1-.69*r),$.z+=r*1.6)}$.y=Math.max($.y,Fe($.x,$.z)+.49),y.near=.14,y.fov=n,y.updateProjectionMatrix(),y.position.copy($),y.lookAt(Q),y.updateMatrixWorld(),P.invView.value.multiplyMatrices(y.matrixWorld,y.projectionMatrixInverse);let r=Ee($.x,$.z,e,{windDir:[.6,-.8],windSpeed:2.5}).height-$.y;P.below.value=G(-.089,.091,r);let i=X?Y:G(7.5,8.48,e)*(1-G(9.92,10.5,e));P.uSunDir.value.set(.235-.012*e,.136+1.47*i,-1).normalize(),P.lightTint.value.set(1,.67+.27*i,.325+.5*i),oe.position.copy(P.uSunDir.value),oe.color.copy(new ne().setRGB(...P.lightTint.value.toArray())),ct?.light(e-tt,t),b.copy(y),b.fov=2*Math.atan(1.16*Math.tan(y.fov*Math.PI/360))*180/Math.PI,b.updateProjectionMatrix(),b.position.y=-$.y,b.up.set(0,-1,0),b.lookAt(Q.x,-Q.y,Q.z),b.updateMatrixWorld(),P.reflectionVP.value.multiplyMatrices(b.projectionMatrix,b.matrixWorldInverse)}function dt(e){g.info.reset(),P.uTime.value=e,ot(e),st(e),ut(e);let t=P.below.value>.5;P.mirror.value=t?-1:1,L.group.visible=!t,g.setRenderTarget(ce),g.render(j,b),L.group.visible=!0,P.mirror.value=0,g.setRenderTarget(N),g.render(j,y),g.setRenderTarget(fe),g.render(Oe,A),g.autoClear=!1,g.render(we,y),t||g.render(ie,y),g.autoClear=!0,g.setRenderTarget(null),g.render(ke,A)}let ft,pt=ue(g,a,()=>{mt(),ft?.()});function mt(){let e=innerWidth,t=innerHeight,n=s?1:pt.ratio(Re(devicePixelRatio,1.5,1920/e));y.aspect=e/t,g.setPixelRatio(n),g.setSize(e,t,!1),g.getDrawingBufferSize(P.res.value);let{x:r,y:i}=P.res.value;for(let e of[N,fe])e.setSize(r,i);let a=pt.level===2?.86:pt.level?.58:.36;ce.setSize(Math.ceil(r*a),Math.ceil(i*a)),B=0}function ht(){return[g.info.render.calls,g.info.render.triangles,V.activeCount]}if(mt(),(s||a.has(`clean`))&&document.body.classList.add(`clean`),document.querySelector(`#load`).remove(),dt(0),window.cinema={canvas:c,renderAt:dt,stats:ht},s&&(rt.includes(a.get(`water`))&&(et=Ge=a.get(`water`),X=!0,tt=-9),a.has(`orbit`)&&(X=!0,Ye=Number(a.get(`orbit`))),Object.assign(window,{renderAt:dt,ready:!0})),!s){ye.hidden=!1;let e=document.querySelector(`#play`),t=document.querySelector(`#dive`),r=document.querySelector(`#plants`),i=()=>{r.setAttribute(`aria-pressed`,String(I.visible)),r.title=I.visible?`Hide vegetation`:`Show vegetation`};i(),n(!0),r.onclick=()=>{I.visible=!I.visible;let e=new URL(location.href);e.searchParams.set(`env`,I.visible?`original`:`plain`),history.replaceState(null,``,e),i(),L.group.visible=!1,be(),L.group.visible=!0,l()};let a=0,o=0,s=null;function l(){!document.hidden&&!o&&(o=requestAnimationFrame(u))}ft=l;function u(e){if(o=0,!Z&&a&&e-a<1e3/pt.fps-.4){l();return}let t=a?Re(.066,(e-a)/1e3):0;a=e,Z||(nt+=t,nt>=15&&(Me(),nt-=15,tt-=15));let n=Number(J);Math.abs(n-Y)>.001?Y+=(n-Y)*(1-Math.exp(-ze(.016,t)*3.2)):Y=n,dt(nt),B>0&&(Z||(B=ze(0,B-t/1.3)),Ae.material.uniforms.amount.value=B*B,g.autoClear=!1,g.render(Ae,A),g.autoClear=!0),Z&&n===Y||l()}function d(){Z=!Z,n(!Z),a=0,l()}function f(e){et=Z?e:Ge,Ge=e,X=!0,tt=nt,l()}for(let e of document.querySelectorAll(`[data-p]`))e.onclick=()=>f(e.dataset.p);t.onclick=()=>{J=!J,X=!0,t.textContent=J?`Rise ↑`:`Dive ↓`,l()},e.onclick=d,c.onpointerdown=e=>{s={x:e.clientX,angle:Ye},c.setPointerCapture(e.pointerId)},c.onpointermove=e=>{s&&Math.abs(e.clientX-s.x)>3&&(X=!0,Ye=s.angle+(e.clientX-s.x)*.007,l())},c.onpointerup=e=>{if(s&&Math.abs(e.clientX-s.x)<4){let t=new re;t.setFromCamera(new v(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),y);let n=t.ray.intersectPlane(new T(lt,0),M());n&&(pe.hit(n.x,n.z),V.emitSplash(n.x,0,n.z,.8,26))}s=null,l()},c.onpointercancel=()=>{s=null},document.querySelector(`#reset`).onclick=()=>{X=!1,nt=tt=Ye=Y=J=B=0,t.textContent=`Dive ↓`,l()},addEventListener(`keydown`,e=>{e.code===`KeyD`&&!e.repeat&&!e.target.closest(`input,select,textarea`)&&t.click()}),document.addEventListener(`visibilitychange`,()=>{a=0,document.hidden?(cancelAnimationFrame(o),o=0):l()}),addEventListener(`resize`,()=>{mt(),l()}),matchMedia(`(prefers-reduced-motion: reduce)`).matches&&d(),l()}}export{et as mountLab};