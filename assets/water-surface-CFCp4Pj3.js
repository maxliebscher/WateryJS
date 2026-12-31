var e=Object.freeze({lagoon:Object.freeze({shallowColor:3856076,deepColor:679290,clarity:.92,foamStrength:.55,causticsStrength:.88,waterDepth:3.2,shoreFade:.42,ior:1.333,shaftStrength:.72}),river:Object.freeze({shallowColor:3903354,deepColor:1262410,clarity:.68,foamStrength:.85,causticsStrength:.55,waterDepth:2,shoreFade:.28,ior:1.333,shaftStrength:.38}),pond:Object.freeze({shallowColor:4552020,deepColor:1453602,clarity:.42,foamStrength:.25,causticsStrength:.3,waterDepth:1.5,shoreFade:.25,ior:1.333,shaftStrength:.2}),ocean:Object.freeze({shallowColor:1802147,deepColor:335675,clarity:.78,foamStrength:.95,causticsStrength:.62,waterDepth:8,shoreFade:.55,ior:1.338,shaftStrength:.6}),moor:Object.freeze({shallowColor:4866859,deepColor:1709838,clarity:.22,foamStrength:.18,causticsStrength:.12,waterDepth:1.2,shoreFade:.2,ior:1.335,shaftStrength:.1}),glacier:Object.freeze({shallowColor:7328488,deepColor:1132907,clarity:.86,foamStrength:.48,causticsStrength:.75,waterDepth:4.5,shoreFade:.35,ior:1.331,shaftStrength:.68})});function t(t){if(typeof t!=`string`||!Object.prototype.hasOwnProperty.call(e,t))throw RangeError(`Unknown water preset "${String(t)}". Available presets: ${Object.keys(e).join(`, `)}`);return{...e[t]}}var n=`
uniform vec4 uImpacts[16];

// Evaluates expanding damped ring waves + impact foam from uImpacts[16].
// Returns vec3(gradX, gradZ, impactFoam).
vec3 sampleImpactRipples(vec2 xz, float time) {
  vec2 grad = vec2(0.0);
  float foam = 0.0;
  for (int i = 0; i < 16; i++) {
    vec4 imp = uImpacts[i];
    float strength = imp.w;
    if (strength <= 0.001) continue;
    float age = time - imp.z;
    if (age < 0.0 || age > 4.0) continue;

    vec2 delta = xz - imp.xy;
    float dist = length(delta);
    float radius = age * 2.6;
    float ringDist = dist - radius;
    float env = exp(-age * 1.15) * exp(-abs(ringDist) * 3.2);
    float wave = sin(ringDist * 14.0) * env * strength;
    vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0);

    grad += dir * (wave * 0.45);
    float ringFoam = exp(-abs(ringDist) * 4.5) * exp(-age * 1.6) * strength;
    float centerFoam = exp(-dist * 2.5) * exp(-age * 2.4) * strength * 0.65;
    foam += ringFoam + centerFoam;
  }
  return vec3(grad, clamp(foam, 0.0, 1.0));
}
`;function r({maxParticles:e=256,gravity:t=-9.81}={}){let n=Math.max(1,Math.floor(e)),r=new Float32Array(n*3),i=new Float32Array(n*3),a=new Float32Array(n),o=new Float32Array(n),s=new Float32Array(n),c=new Float32Array(n),l=0,u=2654435769;function d(){return u=u*1664525+1013904223>>>0,u/4294967296}function f(e,t,u,f=1,p=16){let m=Number.isFinite(f)?Math.max(.05,f):1,h=Math.min(Math.max(0,Math.floor(p)),n-l);for(let n=0;n<h;n++){let f=l,p=f*3,g=n/Math.max(1,h)*Math.PI*2+(d()-.5)*.35,_=(1.2+d()*2.2)*m,v=(2.4+d()*3.1)*m;r[p]=e,r[p+1]=t,r[p+2]=u,i[p]=Math.cos(g)*_,i[p+1]=v,i[p+2]=Math.sin(g)*_,a[f]=0,o[f]=.45+d()*.55*Math.min(2,m),s[f]=(.12+d()*.18)*Math.min(2,.6+m*.4),c[f]=1,l++}return h}function p(e,t,u,f,p,m=1,h=12){let g=Number.isFinite(m)?Math.max(.05,m):1,_=Math.hypot(f,p),v=_>1e-6?f/_:1,y=_>1e-6?p/_:0,b=-y,x=v,S=Math.min(Math.max(0,Math.floor(h)),n-l);for(let n=0;n<S;n++){let n=l,f=n*3,p=(1.6+d()*2.8)*g,m=(d()-.5)*1.6*g,h=(1.8+d()*2.6)*g;r[f]=e+(d()-.5)*.15,r[f+1]=t,r[f+2]=u+(d()-.5)*.15,i[f]=v*p+b*m,i[f+1]=h,i[f+2]=y*p+x*m,a[n]=0,o[n]=.55+d()*.65*Math.min(2,g),s[n]=(.18+d()*.25)*Math.min(2.2,.7+g*.4),c[n]=.9,l++}return S}function m(e){if(!Number.isFinite(e)||e<=0||l===0)return;let n=Math.exp(-.85*e),u=0;for(;u<l;){let d=a[u]+e;if(d>=o[u]){if(l--,u<l){let e=u*3,t=l*3;r[e]=r[t],r[e+1]=r[t+1],r[e+2]=r[t+2],i[e]=i[t],i[e+1]=i[t+1],i[e+2]=i[t+2],a[u]=a[l],o[u]=o[l],s[u]=s[l],c[u]=c[l]}continue}let f=u*3;i[f]*=n,i[f+1]=(i[f+1]+t*e)*n,i[f+2]*=n,r[f]+=i[f]*e,r[f+1]+=i[f+1]*e,r[f+2]+=i[f+2]*e,a[u]=d,c[u]=Math.max(0,1-d/o[u]),u++}}function h(){l=0}return{maxParticles:n,positions:r,velocities:i,ages:a,lifetimes:o,scales:s,alphas:c,emitSplash:f,emitWaveSpray:p,step:m,clear:h,get activeCount(){return l}}}var i=`
precision highp float;

uniform float uTime;
uniform float uWindSpeed;
uniform vec2 uWindDir;
uniform vec2 uFlowDir;
uniform float uFlowSpeed;
uniform float uTemperatureC;

#ifdef WATER_COURSE
attribute vec4 course; // metres along, metres across, downstream direction in XZ
varying vec4 vCourse;
#endif
#ifdef WATER_SHORE
attribute float shore; // 0 at the bank, 1 in open water
#endif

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
#ifdef WATER_COURSE
  // Ripples travel along the bed and turn with it.
  vCourse = course;
  sampleXZ = course.xy - vec2(uFlowSpeed * uTime, 0.0);
#endif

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

#ifdef WATER_COURSE
  // A narrow bed has no room for swell, and the banks must stay closed.
  disp = vec3(0.0, disp.y * 0.12, 0.0);
  vec3 lift = normalize(mix(vec3(0.0, 1.0, 0.0), cross(binormal, tangent), 0.35));
  vNormal = normalize(vec3(course.z * lift.x - course.w * lift.z, lift.y, course.w * lift.x + course.z * lift.z));
#else
  vNormal = normalize(cross(binormal, tangent));
#endif
  vec3 displacedWorld = worldBase.xyz + disp;
  vWorldPos = displacedWorld;
  vCrest = clamp(disp.y * 1.8 + fbmH * 2.5, 0.0, 1.0);

  // Edge distance hint for shoreline foam / shallow absorption
  vec2 edgeDist = min(uv, 1.0 - uv);
  vDepthHint = clamp(min(edgeDist.x, edgeDist.y) * 6.0, 0.0, 1.0);
#ifdef WATER_SHORE
  vDepthHint = shore;
#endif

  gl_Position = projectionMatrix * viewMatrix * vec4(displacedWorld, 1.0);
}
`,a=`
precision highp float;

uniform float uTime;
uniform float uWindSpeed;
uniform vec2 uWindDir;
uniform vec2 uFlowDir;
uniform float uFlowSpeed;
uniform float uRainIntensity;
uniform float uTemperatureC;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;
uniform vec3 uShallowColor;
uniform vec3 uDeepColor;
uniform float uClarity;
uniform float uCausticsStrength;
uniform float uFoamStrength;
uniform float uWaterDepth;
uniform float uShoreFade;
uniform float uIOR;
uniform float uShaftStrength;
uniform float uRipple;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
varying float vCrest;
varying float vDepthHint;
#ifdef WATER_COURSE
varying vec4 vCourse;
#endif

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * valueNoise(p);
    p = p * 2.04 + vec2(13.7, 29.3);
    a *= 0.5;
  }
  return v;
}

// Dual-layer animated caustics pattern
float causticsPattern(vec2 p, float t) {
  vec2 p1 = p * 0.85 + vec2(t * 0.22, -t * 0.17);
  vec2 p2 = p * 1.15 + vec2(-t * 0.19, t * 0.25);
  float n1 = abs(valueNoise(p1) - 0.5) * 2.0;
  float n2 = abs(valueNoise(p2) - 0.5) * 2.0;
  float c = pow(clamp(1.0 - min(n1, n2), 0.0, 1.0), 4.0);
  return c;
}

// Raindrop concentric ripple normal perturbation
vec2 rainRippleOffset(vec2 xz, float t, float intensity) {
  if (intensity <= 0.001) return vec2(0.0);
  vec2 grid = xz * 1.8;
  vec2 cell = floor(grid);
  vec2 local = fract(grid) - 0.5;
  float seed = hash21(cell);
  float phase = fract(t * (1.2 + seed * 0.8) + seed);
  float radius = phase * 0.48;
  float dist = length(local);
  float ring = sin((dist - radius) * 42.0) * exp(-abs(dist - radius) * 18.0) * (1.0 - phase);
  vec2 dir = dist > 0.0001 ? local / dist : vec2(0.0);
  return dir * ring * intensity * 0.35;
}

${n}
void main() {
  vec2 flowOffset = uFlowDir * (uFlowSpeed * uTime);
  vec2 sampleXZ = vWorldPos.xz - flowOffset;
#ifdef WATER_COURSE
  // The middle of the bed runs faster than the banks. Two staggered clocks
  // hide the reset before the shear can pull the pattern apart.
  float shear = uFlowSpeed * (0.45 + 0.75 * vDepthHint);
  float clock = uTime * 0.25;
  vec2 cycle = fract(vec2(clock, clock + 0.5));
  vec2 streamA = vCourse.xy - vec2(shear * cycle.x * 4.0, 0.0);
  vec2 streamB = vCourse.xy - vec2(shear * cycle.y * 4.0, 0.0) + 17.3;
  float streamMix = abs(cycle.x * 2.0 - 1.0);
  sampleXZ = vCourse.xy;
#endif

  float iceFactor = smoothstep(0.0, 4.0, -uTemperatureC);
  float liquidFactor = 1.0 - iceFactor;

  // Analytical + FBM micro-normal perturbation
  vec2 wDir = length(uWindDir) > 0.0001 ? normalize(uWindDir) : vec2(1.0, 0.0);
  float nEps = 0.08;
  float n0 = fbm(sampleXZ * 0.9 + wDir * uTime * 0.6);
  float nx = fbm((sampleXZ + vec2(nEps, 0.0)) * 0.9 + wDir * uTime * 0.6);
  float nz = fbm((sampleXZ + vec2(0.0, nEps)) * 0.9 + wDir * uTime * 0.6);
  vec2 microGrad = vec2(nx - n0, nz - n0) / nEps;
#ifdef WATER_COURSE
  // Long riffles along the bed, finer ones across it.
  vec2 grain = vec2(0.8, 2.1);
  vec2 qA = streamA * grain, qB = streamB * grain;
  vec2 gradA = vec2(fbm(qA + vec2(nEps, 0.0)), fbm(qA + vec2(0.0, nEps))) - fbm(qA);
  vec2 gradB = vec2(fbm(qB + vec2(nEps, 0.0)), fbm(qB + vec2(0.0, nEps))) - fbm(qB);
  vec2 riffle = mix(gradA, gradB, streamMix) / nEps;
  microGrad = vec2(vCourse.z * riffle.x - vCourse.w * riffle.y, vCourse.w * riffle.x + vCourse.z * riffle.y);
#endif
  vec2 rainGrad = rainRippleOffset(vWorldPos.xz, uTime, uRainIntensity * liquidFactor);
  vec3 impactData = sampleImpactRipples(vWorldPos.xz, uTime) * liquidFactor;

  float detailScale = clamp(0.18 + uWindSpeed * 0.04, 0.15, 0.55) * liquidFactor * uRipple;
  vec3 N = normalize(vNormal + vec3(-(microGrad.x * detailScale + rainGrad.x + impactData.x), 0.0, -(microGrad.y * detailScale + rainGrad.y + impactData.y)));

  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L = normalize(uSunDir);
  vec3 H = normalize(V + L);

  // Depth-aware shoreline clipping factor
  float depth = max(0.0, vDepthHint * uWaterDepth);
  float shoreClip = smoothstep(0.0, max(uShoreFade, 0.001), depth);

  // Underwater Total Internal Reflection (Snell's Window) when viewed from below
  if (!gl_FrontFacing) {
    vec3 Nunder = -N;
    vec3 refrUnder = refract(-V, Nunder, uIOR);
    float underNdotV = max(dot(Nunder, V), 0.0);
    float underFresnel = 0.02 + 0.98 * pow(1.0 - underNdotV, 5.0);
    vec3 tirColor = mix(uDeepColor * 0.45, uShallowColor * 0.38, clamp(Nunder.y * 0.5 + 0.5, 0.0, 1.0));

    vec3 underColor;
    float underAlpha;
    if (length(refrUnder) == 0.0) {
      // Beyond critical angle (~48.6 deg for IOR 1.333): Total Internal Reflection
      underColor = tirColor;
      underAlpha = 0.96;
    } else {
      // Inside Snell's Window: clear sky & sun transmission cone
      vec3 windowSky = mix(uSkyColor * 0.72, uSkyColor * 1.12, clamp(refrUnder.y, 0.0, 1.0));
      float sunCone = pow(max(dot(refrUnder, L), 0.0), 48.0);
      windowSky += uSunColor * sunCone * 1.35;
      underColor = mix(windowSky, tirColor, clamp(underFresnel * 0.85, 0.0, 0.92));
      underAlpha = mix(0.78, 0.94, underFresnel);
    }

    // Volumetric underwater sun-aligned light shafts
    float shaftAlign = pow(max(dot(-V, L), 0.0), 5.0);
    vec2 shaftUV = sampleXZ - L.xz * (depth * 0.35);
    float shaftRays = causticsPattern(shaftUV * 0.65, uTime * 0.75);
    float shaftMask = (0.35 + 0.65 * shaftAlign) * shaftRays * uShaftStrength * uClarity * liquidFactor;
    underColor += uSunColor * shaftMask * 0.65;

    gl_FragColor = vec4(underColor, underAlpha * shoreClip);
    return;
  }

  // Schlick Fresnel (F0 = 0.02 for water)
  float NdotV = max(dot(N, V), 0.0);
  float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

  // GGX-like sun specular glints
  float roughness = mix(clamp(0.06 + uWindSpeed * 0.015, 0.05, 0.35), 0.48, iceFactor);
  float a = roughness * roughness;
  float a2 = a * a;
  float NdotH = max(dot(N, H), 0.0);
  float denom = (NdotH * NdotH * (a2 - 1.0) + 1.0);
  float D = a2 / max(3.14159265 * denom * denom, 0.0001);
  float NdotL = max(dot(N, L), 0.0);
  vec3 specular = uSunColor * (D * 0.18 * NdotL * mix(1.0, 0.35, iceFactor));

  // Analytic Refraction: project refracted underwater floor UV
  vec3 refr = refract(-V, N, 1.0 / uIOR);
  vec2 refractedXZ = vWorldPos.xz + refr.xz * (depth / max(0.15, abs(refr.y)));
  vec2 refractedSampleXZ = refractedXZ - flowOffset;
#ifdef WATER_COURSE
  refractedSampleXZ = refractedXZ; // the bed stays where it is
#endif

  // Shallow-to-deep absorption + refracted underwater floor tint
  float depthFactor = clamp(vDepthHint * (1.2 - uClarity * 0.4), 0.0, 1.0);
  float floorNoise = fbm(refractedSampleXZ * 0.65);
  vec3 floorTint = mix(uShallowColor * 0.82, uShallowColor * 1.15, floorNoise);
  vec3 waterBody = mix(floorTint, uDeepColor, depthFactor);

  // Dual-layer animated refracted caustics (strongest in clear, shallow, liquid water)
  float caustics = causticsPattern(refractedSampleXZ, uTime) * uCausticsStrength * (1.0 - depthFactor * 0.65) * uClarity * liquidFactor;
  waterBody += uSunColor * caustics * 0.45;

  // Sky reflection blended via Fresnel
  vec3 skyReflect = mix(uSkyColor * 0.65, uSkyColor, clamp(N.y * 0.5 + 0.5, 0.0, 1.0));
  vec3 color = mix(waterBody, skyReflect, clamp(fresnel * 0.85, 0.0, 0.92));
  color += specular;

  // Shoreline & wave crest foam (depth-aware shoreline fade)
  float foamNoise = fbm(sampleXZ * 1.6 - wDir * uTime * 0.4);
#ifdef WATER_COURSE
  foamNoise = mix(fbm(streamA * 1.6), fbm(streamB * 1.6), streamMix);
#endif
  float shoreFoam = (1.0 - smoothstep(0.0, 0.22, vDepthHint)) * smoothstep(0.35, 0.72, foamNoise) * shoreClip;
  float crestFoam = smoothstep(0.55, 0.92, vCrest + foamNoise * 0.35) * clamp(uWindSpeed * 0.12, 0.0, 1.0);
  float foamMask = clamp((shoreFoam + crestFoam + impactData.z) * uFoamStrength * liquidFactor, 0.0, 1.0);
  color = mix(color, vec3(0.92, 0.96, 0.99), foamMask);

  // Ice/frost surface blend when uTemperatureC < 0
  if (iceFactor > 0.001) {
    float frostNoise = fbm(vWorldPos.xz * 0.55);
    vec3 iceColor = mix(vec3(0.74, 0.86, 0.94), vec3(0.91, 0.96, 0.99), frostNoise);
    color = mix(color, iceColor, iceFactor * 0.85);
  }

  float baseAlpha = mix(clamp(0.72 + depthFactor * 0.24 + fresnel * 0.2 + foamMask * 0.25, 0.65, 0.98), 0.96, iceFactor);
  float alpha = baseAlpha * shoreClip;
  gl_FragColor = vec4(color, alpha);
}
`;function o(e,t){if(e)return typeof e.get==`function`?e.get(t):e[t]}function s(e){return Number.isFinite(e.z)?e.z:e.y}function c(e,t){let n=t.slice();if(!e)return n;let r=Array.isArray(e)?e[0]:e.x,i=Array.isArray(e)?e[1]:n.length===3?e.y:s(e);if(Number.isFinite(r)&&(n[0]=r),Number.isFinite(i)&&(n[1]=i),n.length===3){let t=Array.isArray(e)?e[2]:e.z;Number.isFinite(t)&&(n[2]=t)}return n}function l(e,t,n){return e&&typeof e.Vector2==`function`?new e.Vector2(t,n):{x:t,y:n}}function u(e,t,n,r){return e&&typeof e.Vector3==`function`?new e.Vector3(t,n,r):{x:t,y:n,z:r}}function d(e,t){if(e&&typeof e.Color==`function`)return new e.Color(t);let n=typeof t==`number`?t:16777215;return{r:(n>>16&255)/255,g:(n>>8&255)/255,b:(n&255)/255}}function f(e={},n=null){let r=typeof e.preset==`string`?{...t(e.preset),...e}:e,i=c(r.windDir,[1,0]),a=c(r.flowDir,[0,0]),o=c(r.sunDir,[.45,.78,.42]);return{uTime:{value:r.time??0},uRipple:{value:r.ripple??1},uWindSpeed:{value:r.windSpeed??2},uWindDir:{value:l(n,i[0],i[1])},uFlowDir:{value:l(n,a[0],a[1])},uFlowSpeed:{value:r.flowSpeed??0},uRainIntensity:{value:r.rainIntensity??0},uTemperatureC:{value:r.temperatureC??15},uSunDir:{value:u(n,o[0],o[1],o[2])},uSunColor:{value:d(n,r.sunColor??16774358)},uSkyColor:{value:d(n,r.skyColor??8173800)},uShallowColor:{value:d(n,r.shallowColor??2795688)},uDeepColor:{value:d(n,r.deepColor??670556)},uClarity:{value:r.clarity??.75},uCausticsStrength:{value:r.causticsStrength??.65},uFoamStrength:{value:r.foamStrength??.7},uWaterDepth:{value:r.waterDepth??2.5},uShoreFade:{value:r.shoreFade??.35},uIOR:{value:r.ior??1.333},uShaftStrength:{value:r.shaftStrength??.45},uImpacts:{value:r.impacts instanceof Float32Array?r.impacts:new Float32Array(64)}}}function p(e,t,n=0,r=null){let i=Number.isFinite(n)&&n>0?n:0;if(e.uTime.value+=i,!t)return;let a=o(t,`windSpeed`);Number.isFinite(a)&&(e.uWindSpeed.value=Math.max(0,a));let c=o(t,`windDir`);if(c){let t=Array.isArray(c)?c[0]:c.x,n=Array.isArray(c)?c[1]:s(c);Number.isFinite(t)&&Number.isFinite(n)&&(e.uWindDir.value.x=t,e.uWindDir.value.y=n)}else{let n=o(t,`windDirection`);Number.isFinite(n)&&(e.uWindDir.value.x=Math.cos(n),e.uWindDir.value.y=Math.sin(n))}let l=o(t,`flowDir`);if(l){let t=Array.isArray(l)?l[0]:l.x,n=Array.isArray(l)?l[1]:s(l);Number.isFinite(t)&&Number.isFinite(n)&&(e.uFlowDir.value.x=t,e.uFlowDir.value.y=n)}let u=o(t,`flowSpeed`);Number.isFinite(u)&&(e.uFlowSpeed.value=Math.max(0,u));let d=o(t,`rainIntensity`);Number.isFinite(d)&&(e.uRainIntensity.value=Math.max(0,d));let f=o(t,`temperatureC`);Number.isFinite(f)&&(e.uTemperatureC.value=f);let p=o(t,`sunDir`);if(p){let t=Array.isArray(p)?p[0]:p.x,n=Array.isArray(p)?p[1]:p.y,r=Array.isArray(p)?p[2]:p.z;Number.isFinite(t)&&Number.isFinite(n)&&Number.isFinite(r)&&(e.uSunDir.value.x=t,e.uSunDir.value.y=n,e.uSunDir.value.z=r)}let m=o(t,`waterLevel`);r&&r.position&&Number.isFinite(m)&&(r.position.y=m)}function m(e,t,{width:n=3,step:r=2,across:i=6}={}){if(!Array.isArray(t)||t.length<2)throw TypeError(`A water course needs at least two points`);for(let e of t)if(![e.x,e.y,e.z,e.width??n].every(Number.isFinite)||!((e.width??n)>0))throw TypeError(`Invalid point in the water course`);for(let e=1;e<t.length;e++)if(Math.hypot(t[e].x-t[e-1].x,t[e].z-t[e-1].z)<1e-6)throw RangeError(`Repeated point in the water course`);if(!(Number.isFinite(r)&&r>0)||!Number.isInteger(i)||i<2)throw RangeError(`Invalid resolution of the water course`);let a=[],o=(e,t)=>Math.max(1e-4,Math.hypot(t.x-e.x,t.z-e.z)**.5),s=(e,t,n,r,i)=>((r-i)*e+(i-n)*t)/(r-n);for(let e=0;e+1<t.length;e++){let i=t[e],c=t[e+1],l=t[e-1]??{x:2*i.x-c.x,z:2*i.z-c.z},u=t[e+2]??{x:2*c.x-i.x,z:2*c.z-i.z},d=o(l,i),f=d+o(i,c),p=f+o(c,u),m=Math.max(1,Math.ceil(Math.hypot(c.x-i.x,c.z-i.z)/r));for(let r=0;r<m+ +(e+2===t.length);r++){let e=r/m,t=d+(f-d)*e,o=e=>{let n=s(l[e],i[e],0,d,t),r=s(i[e],c[e],d,f,t),a=s(c[e],u[e],f,p,t);return s(s(n,r,0,f,t),s(r,a,d,p,t),d,f,t)};a.push({x:o(`x`),y:i.y+(c.y-i.y)*e,z:o(`z`),w:(i.width??n)*(1-e)+(c.width??n)*e})}}let c=[],l=[],u=[],d=[],f=[],p=[],m=0;a.forEach((e,t)=>{let n=a[Math.max(0,t-1)],r=a[Math.min(a.length-1,t+1)],o=Math.hypot(r.x-n.x,r.z-n.z)||1,s=(r.x-n.x)/o,h=(r.z-n.z)/o;t&&(m+=Math.hypot(e.x-n.x,e.z-n.z));for(let n=0;n<=i;n++){let r=n/i,a=(r-.5)*e.w;if(c.push(e.x-h*a,e.y,e.z+s*a),l.push(0,1,0),u.push(m,r),d.push(m,a,s,h),f.push(1-Math.abs(2*r-1)**2),t&&n){let e=t*(i+1)+n;p.push(e-i-2,e-i-1,e-1,e-i-1,e,e-1)}}});let h=new e.BufferGeometry;for(let[t,n,r]of[[`position`,c,3],[`normal`,l,3],[`uv`,u,2],[`course`,d,4],[`shore`,f,1]])h.setAttribute(t,new e.Float32BufferAttribute(n,r));return h.setIndex(p),h}function h(e,t,{shelf:n=3,rings:r=10}={}){if(!Array.isArray(t)||t.length<3||!t.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.z)))throw TypeError(`A pond needs an outline of at least three points`);if(!(Number.isFinite(n)&&n>0)||!Number.isInteger(r)||r<2)throw RangeError(`Invalid shelf or rings`);let i=t.length,a=t.reduce((e,t)=>e+t.x,0)/i,o=t.reduce((e,t)=>e+t.z,0)/i,s=t.reduce((e,n,r)=>{let a=t[(r+1)%i];return e+n.x*a.z-a.x*n.z},0)>0,c=[a,0,o],l=[0,1,0],u=[a,o],d=[1],f=[];for(let e=1;e<=r;e++){let p=1-(1-e/r)**1.6;t.forEach((r,m)=>{let h=a+(r.x-a)*p,g=o+(r.z-o)*p,_=1/0;for(let e=0;e<i;e++){let n=t[e],r=t[(e+1)%i],a=r.x-n.x,o=r.z-n.z,s=Math.max(0,Math.min(1,((h-n.x)*a+(g-n.z)*o)/(a*a+o*o||1)));_=Math.min(_,Math.hypot(h-n.x-a*s,g-n.z-o*s))}c.push(h,0,g),l.push(0,1,0),u.push(h,g),d.push(Math.min(1,_/n));let v=(m+1)%i,y=1+(e-1)*i,b=y-i,x=(e,t,n)=>s?f.push(e,n,t):f.push(e,t,n);e===1?x(0,y+m,y+v):(x(b+m,y+m,y+v),x(b+m,y+v,b+v))})}let p=new e.BufferGeometry;for(let[t,n,r]of[[`position`,c,3],[`normal`,l,3],[`uv`,u,2],[`shore`,d,1]])p.setAttribute(t,new e.Float32BufferAttribute(n,r));return p.setIndex(f),p}function g(e,t){return[e.replace(`void main() {`,`#include <fog_pars_vertex>
void main() {`).replace(/(gl_Position = [^;]+;)/,`vec4 mvPosition = viewMatrix * vec4(displacedWorld, 1.0);
  $1
  #include <fog_vertex>`),t.replace(`void main() {`,`#include <fog_pars_fragment>
void main() {`).replaceAll(/(gl_FragColor = [^;]+;)/g,`$1
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>`)]}function _(e,t={}){if(!e||typeof e.ShaderMaterial!=`function`||typeof e.PlaneGeometry!=`function`)throw TypeError(`createWaterSurface(THREE, options) requires the Three.js namespace as its first argument.`);let n=t.width??100,r=t.depth??100,o=t.segmentsX??t.segments??128,s=t.segmentsZ??t.segments??128,c=t.waterLevel??0,l=t.geometry??new e.PlaneGeometry(n,r,o,s);!t.geometry&&typeof l.rotateX==`function`&&l.rotateX(-Math.PI/2);let u=f(t,e),d={};l.attributes?.course&&(d.WATER_COURSE=``),l.attributes?.shore&&(d.WATER_SHORE=``),t.matchScene&&Object.assign(u,e.UniformsUtils.clone(e.UniformsLib.fog));let[m,h]=t.matchScene?g(i,a):[i,a],_=new e.ShaderMaterial({vertexShader:m,fragmentShader:h,uniforms:u,defines:d,fog:!!t.matchScene,transparent:!0,depthWrite:!1,side:t.side??e.DoubleSide}),v=new e.Mesh(l,_);return v.name=t.name??`WateryJS_Surface`,v.position&&(v.position.y=c),{mesh:v,geometry:l,material:_,uniforms:u,syncSignals(e,t=0){p(u,e,t,v)},dispose(){typeof l.dispose==`function`&&l.dispose(),typeof _.dispose==`function`&&_.dispose()}}}export{f as a,_ as i,m as n,r as o,h as r,t as s,i as t};