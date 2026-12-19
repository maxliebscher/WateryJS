const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./bow-splash-gpu-eAgPv-9k.js","./three.webgpu-JlT9n-Db.js","./three.core-BkCwB-2w.js","./three.tsl-DNG-aDn0.js"])))=>i.map(i=>d[i]);
import{B as e,Co as t,Hn as n,Is as r,Qt as i,Un as a,Zr as o}from"./three.core-BkCwB-2w.js";import{n as s}from"./dialect-D4WnydBN.js";import{a as c}from"./ocean-shader-Dtctoi_U.js";import{n as l,t as u}from"./random-ZP7eHowM.js";import{t as d}from"./preload-helper-HclGiUj8.js";var f=(e,t,n)=>e<t?t:e>n?n:e,p=(e,t,n)=>{let r=f((n-e)/(t-e),0,1);return r*r*(3-2*r)},m=(e,t,n)=>e+(t-e)*n,h=64,g=Float32Array.from({length:4096},(e,t)=>l(t%h,t/h|0,5));function _(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i,s=a*a*(3-2*a),c=o*o*(3-2*o),l=r+n*7&63,u=l+1&63,d=(i+n*13&63)*h,f=(i+1+n*13&63)*h;return m(m(g[d+l],g[d+u],s),m(g[f+l],g[f+u],s),c)}var v=1/60,y=360,b=4,x=9,S=7,C=27,w=9,T=.25,E=6,D=16,O=.34,k=5.4;function A(e){let t=[],n=0;for(let r=0;r<=160;r++){let i=C*(r/160)**2,a=e.halfBreadth(Math.max(-e.half,e.half-i)),o=t[r-1];o&&(n+=Math.hypot(i-o.s,a-o.z)),t.push({s:i,z:a,way:n})}let r=Math.round(33/T)+1,i=Math.round(D/T)+1,a=new Float32Array(25935);for(let n=0,o=0;n<i;n++)for(let i=0;i<r;i++,o+=3){let r=i*T-E,s=n*T,c=1/0,l=t[0];for(let e of t){let t=(e.s-r)**2+(e.z-s)**2;t<c&&(c=t,l=e)}let u=r>0&&s<e.halfBreadth(Math.max(-e.half,e.half-r));a[o]=Math.sqrt(c)*(u?-1:1),a[o+1]=l.s,a[o+2]=l.way}return{line:t,read(e,t,n){let i=f((e+E)/T,0,131.999),o=f(t/T,0,63.999),s=Math.floor(i),c=Math.floor(o),l=i-s,u=o-c,d=(c*r+s)*3;for(let e=0;e<3;e++)n[e]=m(m(a[d+e],a[d+3+e],l),m(a[d+399+e],a[d+399+3+e],l),u);return n}}}function j(e,t){let n=Math.round(e.seed*1e6),r=Math.floor(l(n,1,41)*3),i=0;for(let e=0;e<3;e++){let a=e===r?1:.58+.3*l(n,e,42),o=(t-(.2+.26*e+.12*(l(n,e,43)-.5)))/(.17+.05*l(n,e,44));i=Math.max(i,a*Math.exp(-o*o*.8))}return(5.6+7.2*Math.sqrt(e.strength))*i}function M({sim:e,height:t=1.9,reach:n=4.4,wash:r=.95}){if(!e?.contact?.data||!e.field?.overlay||!(t>0)||!(n>0)||!(r>=0))throw TypeError(`Expected a ship simulation`);let{form:i,ring:a,hull:o,contact:s,field:c}=e,{plan:u}=i,d=s.data,h=[-1,1].map(e=>a.map((e,t)=>t).filter(t=>a[t].side===e).sort((e,t)=>a[t].x-a[e].x)),g=h.map(e=>e.filter(e=>a[e].x>u.half*.55)),T=Array.from({length:b},()=>({side:0,start:-1/0,strength:0,seed:0,count:0,line:new Float32Array(63)})),E=[new Float32Array(y),new Float32Array(y)],D={cursor:0,last:[-1/0,-1/0],under:[0,0],now:[0,0],force:[0,0],due:[0,0]},M=c.overlay(),N=A(u);function P(e,t){let n=h[e],r=1;for(;r<n.length-1&&a[n[r]].x>t;)r++;let i=n[r-1],o=n[r];return m(d.immersion[i],d.immersion[o],f((a[i].x-t)/(a[i].x-a[o].x),0,1))}let F=e=>(e%y+y)%y;function I(e,t,n){let r=(n-t/k)/v,i=Math.floor(r);return m(E[e][F(i)],E[e][F(i+1)],r-i)}let L=e=>(.78+.22*p(0,4.5,e))*(1-p(9,23,e)),R=(e,t,n)=>.8+.4*_((t-k*n)*.33,3,e*5),z=(e,t)=>1.8+(3+3.6*e.strength)*t/8,B=(e,t)=>.2+.88*z(e,t)/k,V=Math.min(1,Math.hypot(...e.flow)/2.6),H=e=>V*p(-.5,2.5,e)*(1-p(8,15,e)),U=(e,t)=>Math.hypot(e*L(t),O*H(t)),W=e=>.55+n*e/16,G=[0,0,0];function K(n){if(n===`reset`){for(let e of T)e.start=-1/0,e.strength=e.count=0;for(let e of E)e.fill(0);D.cursor=0,D.last.fill(-1/0),D.under.fill(0),D.now.fill(0),D.force.fill(0),D.due.fill(0);return}let r=e.time,s=Math.cos(o.state.yaw),m=Math.sin(o.state.yaw);for(let n=0;n<2;n++){let y=n?1:-1,C=0,w=0,O=0;for(let e of g[n])d.immersion[e]>i.keel(a[e].x)+.25&&(C=Math.max(C,d.impact[e])),w+=d.rise[e]/g[n].length,O+=d.immersion[e]/g[n].length;let A=r-D.last[n]<.35?.3+.75*D.force[n]:0,M=Math.max(A,p(-1,.1,O)*f(.07+(C-.5)*.56,.07,1.1)*(1-.75*p(0,-1,w)));if(D.now[n]+=(M-D.now[n])*v/(M>D.now[n]?.16:.45),E[n][F(e.tick)]=E[n][F(e.tick+1)]=D.now[n],O>-.35&&D.under[n]<=-.35&&w>.3&&C>1.15&&r-D.last[n]>2.6){let t=Math.max(.2,1-Math.exp((1.1-C)*.95));Object.assign(T[D.cursor],{side:n,start:r,strength:t,seed:l(e.tick,n,91),count:0}),D.last[n]=r,D.force[n]=t,D.due[n]=D.cursor+1,D.cursor=(D.cursor+1)%b}if(D.due[n]){let e=T[D.due[n]-1],s=e.count,c=z(e,s),l=N.line.find(e=>e.way>=c),f=u.half-l.s;if(r>=e.start+B(e,s)){let u=h[n].reduce((e,t)=>Math.abs(a[t].x-f)<Math.abs(a[e].x-f)?t:e),m=U(Math.max(I(n,c,r),.2+.75*e.strength),c);o.point(f,P(n,f)+t*m*R(n,c,r),y*(l.z+W(c)),G),e.line.set([G[0],G[1],G[2],d.nx[u],d.nz[u],p(.25,.6,m)*p(i.keel(f),i.keel(f)+.8,P(n,f)),r],s*S),++e.count===x&&(D.due[n]=0)}}for(let t of T)if(t.side===n&&t.count>1)for(let n=0;n<t.count;n++){let i=n*S,a=n/8,o=r-t.line[i+6],s=j(t,a);if(o<.95||o>=1.05||t.line[i+5]<.2)continue;let u=s*(.45+.35*l(n,e.tick,23)),d=.075*t.strength*t.line[i+5]*p(2,7,s);c.splat(t.line[i]+t.line[i+3]*u+e.flow[0]*.9,t.line[i+2]+t.line[i+4]*u+e.flow[1]*.9,0,d,d*.8)}D.under[n]=O;for(let e of[2.5,5,7.5,10]){let t=I(n,e,r)*L(e);if(t<.3)continue;let i=p(.35,.6,_((e-k*r)*.6,1,9+n)),a=N.line.find(t=>t.way>=e);o.point(u.half-a.s,0,y*(a.z+W(e)+.5),G),c.splat(G[0],G[2],0,.012*t*i,.02*t*i,y*m*.8,y*s*.8)}}}let q=e.onTick(K),J=new Float32Array(56),Y=[0,0,0];function X(n,a=0,s=a){for(let e=0;e<2;e++)for(let t=0;t<=C;t++){let n=u.half-t;J[e*28+t]=p(i.keel(n)-.1,i.keel(n)+.7,P(e,n))*(1-p(20,C,t))}let{lift:l,foam:d,air:h}=M,{columns:g,rows:v,cell:y}=c;M.clear();let b=c.rect(),x=b[0]+e.flow[0]*s+.5*y,S=b[1]+e.flow[1]*s+.5*y,T=o.point(0,0,0,G),E=Math.cos(o.state.yaw),D=Math.sin(o.state.yaw),O=u.half-21/2,A=T[0]+E*O,j=T[2]-D*O,F=33/2,L=u.beam/2+w,z=Math.abs(E)*F+Math.abs(D)*L,B=Math.abs(D)*F+Math.abs(E)*L,V=Math.max(0,Math.floor((A-z-x)/y)),K=Math.min(g-1,Math.ceil((A+z-x)/y)),q=Math.max(0,Math.floor((j-B-S)/y)),X=Math.min(v-1,Math.ceil((j+B-S)/y)),Z=0;for(let e=q;e<=X;e++)for(let i=V;i<=K;i++){let a=x+i*y-T[0],o=S+e*y-T[2],s=E*a-D*o,v=D*a+E*o,b=u.half-s,O=+(v>0);if(b<-6||b>C||(N.read(b,Math.abs(v),Y),Y[0]<-1.4||Y[0]>w))continue;let A=Math.max(0,Y[0]),j=f(Y[1],0,26.999),M=Y[2],P=Math.floor(j),F=m(J[O*28+P],J[O*28+P+1],j-P);if(F<=0)continue;let L=e*g+i,z=M-k*n,B=.5*(1-p(0,2.2,Math.abs(v))),V=I(O,M,n);B&&(V=m(V,I(1-O,M,n),B));let G=t*U(V,M)*F,K=H(M)*F;if(G>.03&&A<W(M)+5){let e=G*(B?m(R(O,M,n),R(1-O,M,n),B):R(O,M,n)),r=A-W(M)*(.75+.25*Math.min(1,V))-1.1*(_(z*.5,1,7+O)-.5)*p(0,3,M),i=e*(r>0?.66*(1-p(0,1.55,r))+.34*Math.exp(-r*r/7):m(1,m(.95,.4,p(1,9,M)),p(0,W(M)+.4,-r)));l[L]=i,i>Z&&(Z=i);let a=Math.max(p(.16,.62,e/t),.75*K),o=_(z*.8-r*.55,r*.75+n*.5,19+O),s=Math.exp(-(((r-.3)/.62)**2))*p(.34,.56,o),u=.5*Math.exp(-(((r-2)/.9)**2))*p(.46,.7,1-o),f=r<0?.32*p(.5,.74,o)*Math.exp(r/2.2):0,g=p(.7,1.3,r)*(1-p(2.6,4,r))+.5*p(-.6,-1.6,r)*p(W(M)+1,1,-r);d[L]=a*(1.15*s+u+f)-.75*Math.min(1,1.3*a)*g*c.foam[L],h[L]=a*.62*(r>0?1-p(.6,2.6,r):Math.exp(r/1.6))}if(r){let e=Math.max(0,b),t=(A-.5-.11*e)/(.8+.045*e);if(Math.abs(t)<2.2){let e=_((b-2.6*n)*.42+O*31,A*.8,5);d[L]+=r*F*Math.exp(-t*t)*p(0,2.5,b)*(1-p(15,23,b))*p(.36,.66,e)}}}return c.touch(),Z}function Z(){let e=T.map(e=>({...e,line:e.line.slice()})),t=E.map(e=>e.slice()),{cursor:n}=D,r=[...D.last],i=[...D.under],a=[...D.now],o=[...D.force],s=[...D.due];return()=>{T.forEach((t,n)=>{let{line:r,...i}=e[n];Object.assign(t,i),t.line.set(r)}),E.forEach((e,n)=>e.set(t[n])),Object.assign(D,{cursor:n,last:[...r],under:[...i],now:[...a],force:[...o],due:[...s]})}}function Q(){q(),M.clear(),c.touch()}return{events:T,update:X,checkpoint:Z,dispose:Q}}var N=22,P=308,F=368,I=2.9,L=7,R=[[`corner`,`vec3f`],[`ia`,`vec4f`],[`ib`,`vec4f`],[`ic`,`vec4f`],[`eye`,`vec4f`],[`air`,`vec4f`],[`lens`,`vec4f`]],z=[[`uv`,`vec2f`],[`ia`,`vec4f`],[`ib`,`vec4f`],[`ic`,`vec4f`],[`world`,`vec4f`],[`eye`,`vec4f`],[`view`,`vec4f`],[`sun`,`vec4f`],[`light`,`vec4f`],[`horizon`,`vec4f`],[`zenith`,`vec4f`],[`lens`,`vec4f`],[`foamTex`,`tex`]],B=(e,t)=>`fn ${e}(${t.map(([e,t])=>t===`tex`?`TEX(${e})`:`${e}: ${t}`).join(`, `)}) -> vec4f {`,V=`
fn splashAt(a: f32, ia: vec4f, ib: vec4f, ic: vec4f, air: vec4f) -> vec3f {
  let k: f32 = 0.35 + 1.5 * ic.w;
  let e: f32 = (1.0 - exp(-k * a)) / k;
  let p: vec3f = ia.xyz + ib.xyz * e + air.xyz * (ic.w * (a - e));
  return vec3f(p.x, p.y - 9.81 * (a - e) / k, p.z);
}
`,H=`${B(`splashVertex`,R)}
  let age: f32 = lens.x - ia.w;
  let a: f32 = max(age, 0.0);
  let on: f32 = step(0.0, age) * step(age, ic.z);
  let p: vec3f = splashAt(a, ia, ib, ic, air);
  let to: vec3f = eye.xyz - p;
  let toward: vec3f = normalize(to);
  let across: vec3f = normalize(cross(vec3f(0.0, 1.0, 0.0), toward));
  let above: vec3f = cross(toward, across);
  let pixel: f32 = length(to) / max(lens.y, 1.0);
  let step1: vec3f = splashAt(a + 0.01, ia, ib, ic, air) - p;
  let run: vec2f = vec2f(dot(step1, across), dot(step1, above)) * 100.0;
  if (ib.w >= 1.0) {
    // A clump faces the eye, is drawn out along its flight and spreads as it
    // thins out. Flying at the eye it has no such direction and stays round.
    let turn: f32 = ib.w * 37.0;
    let way: vec2f = normalize(run + vec2f(cos(turn), sin(turn)) * 1.2);
    let size: f32 = ic.x * (0.45 + 1.5 * min(a, 1.2)) * on;
    let r: vec2f = way * (corner.y * (1.0 + 0.16 * min(length(run), 6.0))) + vec2f(-way.y, way.x) * corner.x;
    return vec4f(p + (across * r.x + above * r.y) * size, 100.0);
  }
  // A drop is a short streak along its flight, as long as the shutter is open.
  let way: vec2f = run / max(length(run), 0.001);
  let wide: f32 = max(ic.x, 0.75 * pixel);
  let r: vec2f = way * (corner.y * (wide + 0.5 * ic.y * length(run))) + vec2f(-way.y, way.x) * (corner.x * wide);
  // Never thinner than a pixel and a half: the fragment fades it instead.
  return vec4f(p + (across * r.x + above * r.y) * on, ic.x / max(pixel, 0.00001));
}`,U=`${B(`splashShade`,z)}
  let age: f32 = clamp((lens.x - ia.w) / max(ic.z, 0.001), 0.0, 1.0);
  let clump: f32 = step(1.0, ib.w);
  // Soft lumps give the clump its ragged outline, fine grain its droplets.
  let st: vec2f = uv.xy * vec2f(0.09, 0.07) + vec2f(ib.w * 7.3, ib.w * 3.7);
  let lod: f32 = clamp(log2(max(length(fwidth(st)) * 256.0, 1.0)), 0.0, 5.0);
  let lump: f32 = SAMPLE(foamTex, st, max(lod, 3.0)).z;
  let grain: f32 = SAMPLE(foamTex, st * 3.1 + vec2f(0.31, 0.17), min(lod + 1.2, 6.0)).z;
  let r: f32 = length(uv.xy);
  let body: f32 = smoothstep(0.0, 1.0, 1.0 - r) * smoothstep(0.25 + 0.2 * age, 0.75 + 0.1 * age, lump + 0.35 * (1.0 - r));
  let thick: f32 = body * (0.3 + 1.25 * smoothstep(0.3, 0.7, grain));
  let drop: f32 = (1.0 - smoothstep(0.3, 1.0, r)) * 0.9;
  var alpha: f32 = mix(drop, min(thick * 0.62, 0.85), clump);
  let gone: f32 = 1.0 - smoothstep(mix(0.6, 0.12, clump), 0.95, age);
  alpha = alpha * gone * smoothstep(0.0, 0.1, age) * clamp(world.w / 0.75, 0.0, 1.0) * lens.z;
  if (alpha < 0.004) {
    discard;
  }
  let V: vec3f = normalize(eye.xyz - world.xyz);
  let fwd: f32 = pow(max(dot(-V, sun.xyz), 0.0), 3.0);
  let amb: vec3f = (zenith.rgb * 0.62 + horizon.rgb * 0.38) * light.w;
  // Milky all through, a little greyer where it is thin; drops catch the light.
  let bright: f32 = mix(1.0, smoothstep(0.1, 0.7, thick), clump);
  var col: vec3f = amb * mix(vec3f(0.86, 0.91, 0.94), vec3f(1.2, 1.2, 1.18), bright) + light.rgb * (sun.w * (0.12 + 0.14 * bright + 0.35 * fwd));
  let dist: f32 = max(dot(world.xyz - eye.xyz, view.xyz), 0.0);
  let fd: f32 = eye.w * dist;
  col = mix(col, seaSky(normalize(vec3f(-V.x, 0.0001, -V.z)), sun, light, horizon, zenith), 1.0 - exp(-fd * fd));
  return vec4f(col, alpha);
}`,W={vec4f:`vec4`,tex:`sampler2D`};function G(e,n){let r={};for(let e of Object.keys(n))r[`u_`+e]=n[e];let i={corner:`position`,ia:`iA`,ib:`iB`,ic:`iC`},a={uv:`vUv`,ia:`vA`,ib:`vB`,ic:`vC`,world:`vW`},o=(e,t)=>e.filter(([e])=>!(e in t)).map(([e,t])=>`uniform ${W[t]} u_${e};`).join(`
`),s=(e,t,n)=>`${e}(${t.map(([e])=>n[e]??`u_`+e).join(`, `)})`,c=`varying vec2 vUv;
varying vec4 vA;
varying vec4 vB;
varying vec4 vC;
varying vec4 vW;
`;return new t({name:`Bow splash (GLSL)`,uniforms:r,vertexShader:`${o(R,i)}\nattribute vec4 iA;\nattribute vec4 iB;\nattribute vec4 iC;\n${c}${e.vertex.glsl}
void main() {
  vUv = position.xy; vA = iA; vB = iB; vC = iC;
  vW = ${s(`splashVertex`,R,i)};
  gl_Position = projectionMatrix * viewMatrix * vec4(vW.xyz, 1.0);
}`,fragmentShader:`${o(z,a)}\n${c}${e.fragment.glsl}
void main() {
  gl_FragColor = ${s(`splashShade`,z,a)};
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})}async function K({ocean:t,bow:f,wind:p=[0,0],flow:m=[0,0],strength:h=1}){if(!t?.uniforms||!f?.events||![...p,...m,h].every(Number.isFinite)||h<=0)throw TypeError(`Expected an ocean and a bow wave`);let g=(...e)=>({value:new r(...e)}),{eye:_,view:v,sun:y,light:b,horizon:x,zenith:S,foamTex:C}=t.uniforms,w={eye:_,view:v,sun:y,light:b,horizon:x,zenith:S,foamTex:C,air:g(p[0],0,p[1],0),lens:g(0,1e3,1,0)},T={vertex:s(H,V),fragment:s(U,c)},E=t.stats.renderer===`webgpu`?(await d(async()=>{let{splashMaterial:e}=await import(`./bow-splash-gpu-eAgPv-9k.js`);return{splashMaterial:e}},__vite__mapDeps([0,1,2,3]),import.meta.url)).splashMaterial(T,w):G(T,w);Object.assign(E,{transparent:!0,depthWrite:!1,blending:1,side:2});let D=new a;D.setAttribute(`position`,new e(new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),3)),D.setIndex([0,1,2,2,1,3]);let O=f.events.length*F,[k,A,M]=[`iA`,`iB`,`iC`].map(e=>{let t=new n(new Float32Array(O*4),4).setUsage(i);return D.setAttribute(e,t),t});D.instanceCount=0;let R=new o(D,E);R.name=`Bow splash`,R.frustumCulled=!1,R.renderOrder=11,R.visible=!1;let z=f.events.map(()=>-1/0);function B(e,t){let n=Math.round(t.seed*1e6),r=t.strength*h,i=Math.sqrt(r),a=t.line.length/L-1;for(let o=0;o<F;o++){let s=e=>l(n,o,e),c=o>=P,d=e*F+o,f=o%N,p=e=>l(n,f,e+60),g=u((f+.9*p(0))/N+.07*(s(2)-.5),0,1),_=j(t,g)*h,v=Math.min(a-.001,g*a),y=Math.floor(v),b=v-y,x=e=>t.line[y*L+e]*(1-b)+t.line[y*L+L+e]*b,S=y+2>t.count||p(1)>(.75+.45*r)*Math.sqrt(x(5))||_<2,C=c?.8+.3*s(3):(.18+.82*Math.sqrt(s(3)))*(.7+.3*p(3)),w=_*C,T=.46+.24*p(4)+(c?.2:.16)*(s(4)-.5),E=w*Math.sin(T),D=w*Math.cos(T),O=.35+(.8+2.6*g+1.6*(p(5)-.5)+1.4*(s(5)-.5))/(Math.hypot(m[0],m[1])||1),I=x(6)+t.line[y*L+L+6]-t.line[y*L+6]+.12*p(6)+.08*s(6);k.array.set([x(0)+.5*(s(8)-.5),x(1)-.15,x(2)+.5*(s(9)-.5),I],d*4),A.array.set([x(3)*D+m[0]*O,E,x(4)*D+m[1]*O,s(10)*.98+ +!c],d*4),M.array.set(c?[.01+.02*s(11)**2,.028,S?0:.7+.5*s(13),.16+.14*s(14)]:[(.13+.25*s(11)**1.5)*(.6+.4*i),0,S?0:.7+.6*s(13),.1+.25*s(14)*C],d*4)}z[e]=t.start+t.count}function W(e,t,n=1080){if(!Number.isFinite(e))throw RangeError(`Invalid splash time`);let r=0,i=!1;f.events.forEach((t,n)=>{let a=e-t.start;a>=-.02&&a<I&&(z[n]!==t.start+t.count&&(B(n,t),i=!0),r=n+1)}),D.instanceCount=r*F,R.visible=r>0,i&&(k.needsUpdate=A.needsUpdate=M.needsUpdate=!0),w.lens.value.set(e,.5*n*(t?.projectionMatrix.elements[5]??2),.95*u(h,.5,1),0)}function K(){R.removeFromParent(),D.dispose(),E.dispose()}return{object:R,update:W,dispose:K}}export{M as i,z as n,R as r,K as t};