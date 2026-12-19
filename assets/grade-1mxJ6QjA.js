const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.tsl-BaY8kUiE.js","./three.tsl-DNG-aDn0.js","./three.webgpu-JlT9n-Db.js","./three.core-BkCwB-2w.js"])))=>i.map(i=>d[i]);
import{t as e}from"./three.module-Bs83duHW.js";import{t}from"./preload-helper-HclGiUj8.js";import"./three.core-BkCwB-2w.js";var n=.3,r=.37,i=.4,a=`
  float grLight = dot(c, vec3(.2126, .7152, .0722));
  float grValue = sqrt(max(grLight, 1e-6));
  float grRatio = 1. + ${n.toFixed(3)} * (1. - grValue) * (grValue - ${r.toFixed(3)}) * min(1., 4. * grValue);
  c *= grRatio * grRatio;
  grLight *= grRatio * grRatio;
  float grHigh = max(c.r, max(c.g, c.b)), grLow = min(c.r, min(c.g, c.b));
  float grMuted = 1. - (grHigh - grLow) / max(grHigh, 1e-4);
  float grFoam = 1. - smoothstep(.16, .5, grLow);
  c = grLight + (c - grLight) * (1. + ${i.toFixed(3)} * grMuted * grFoam);`;function o(e,t){let a=(e,t)=>e.map(e=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2]),o=a([[.59719,.35458,.04823],[.076,.90834,.01566],[.0284,.13383,.83777]],e.map(e=>e*t/.6)).map(e=>(e*(e+.0245786)-90537e-9)/(e*(.983729*e+.432951)+.238081));if(o=a([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]],o).map(e=>Math.max(0,Math.min(1,e))),new URLSearchParams(location.search).get(`grade`)===`0`)return o;let s=.2126*o[0]+.7152*o[1]+.0722*o[2],c=Math.sqrt(Math.max(s,1e-6)),l=(1+n*(1-c)*(c-r)*Math.min(1,4*c))**2;o=o.map(e=>e*l),s*=l;let u=Math.max(...o),d=Math.min(...o),f=Math.max(0,Math.min(1,(d-.16)/.34)),p=1+i*(1-(u-d)/Math.max(u,1e-4))*(1-f*f*(3-2*f));return o.map(e=>Math.max(0,Math.min(1,s+(e-s)*p)))}async function s(n){if(new URLSearchParams(location.search).get(`grade`)===`0`)n.toneMapping=4;else{if(n.isWebGPURenderer){let{Fn:e,acesFilmicToneMapping:r,wgslFn:i}=await t(async()=>{let{Fn:e,acesFilmicToneMapping:t,wgslFn:n}=await import(`./three.tsl-BaY8kUiE.js`);return{Fn:e,acesFilmicToneMapping:t,wgslFn:n}},__vite__mapDeps([0,1,2,3]),import.meta.url),o=i(`fn waterGrade(colour: vec3f) -> vec3f {
  var c: vec3f = colour;${a.replace(/float (\w+)/g,`var $1: f32`).replace(/vec3\(/g,`vec3f(`).replace(/, (gr\w+ = min)/,`; var $1`).replace(`c = grLight + (`,`c = vec3f(grLight) + (`).replace(/(\W)\.(\d)/g,`$10.$2`)}
  return clamp(c, vec3f(0.), vec3f(1.));
}`);n.library.addToneMapping(e(([e,t])=>o(r(e,t))),5)}else{let t=`vec3 CustomToneMapping( vec3 color ) { return color; }`;if(!e.tonemapping_pars_fragment.includes(t))return;e.tonemapping_pars_fragment=e.tonemapping_pars_fragment.replace(t,`vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping(color);${a}
  return clamp(c, 0., 1.);
}`)}n.toneMapping=5}}export{s as n,o as t};