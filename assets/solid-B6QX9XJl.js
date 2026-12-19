const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.tsl-BaY8kUiE.js","./three.tsl-DNG-aDn0.js","./three.webgpu-JlT9n-Db.js","./three.core-BkCwB-2w.js","./three.webgpu-H5aKrF68.js"])))=>i.map(i=>d[i]);
import{t as e}from"./three.module-Bs83duHW.js";import{n as t}from"./dialect-CoKnqA30.js";import{$r as n,Dr as r,Fs as i,Is as a,Mt as o,Pt as s,Ts as c,Wn as l,ba as u,do as d,ei as f,et as p,jr as m,oi as h,ya as g}from"./three.core-BkCwB-2w.js";import{n as _}from"./random-ZP7eHowM.js";import{n as v,t as y}from"./slices-DC0Lp6HX.js";import{t as b}from"./preload-helper-HclGiUj8.js";var x=e=>Math.max(0,Math.min(1,e)),S=(e,t,n)=>{let r=x((n-e)/(t-e));return r*r*(3-2*r)};function C(e){let t=e>>>0;return()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296)}function w(e,{force:t=1,thickness:n=.016,heel:r=.72,toe:i=1.19,detach:a=3.08,point:o=null}={}){let s=Math.max(0,t)*(.016/Math.max(.004,n))**2,c=S(r,r+.19,e)*.125+S(i-.085,i+.31,e)*.875,l=a===1/0?0:S(a,a+.46,e),u=c*s*(1-l),d=e=>{if(s<e)return 1/0;if(e/s<=.125){let t=x(e/s/.125);return r+.19*(.5-Math.sin(Math.asin(1-2*t)/3))}let t=x((e/s-.125)/.875);return i-.085+.395*(.5-Math.sin(Math.asin(1-2*t)/3))},f=d(.35),p=d(.71),m=f<=a?f:1/0,h=p<=a?p+.106:1/0,g=e-m,_=e-h,v=x(u)*Math.min(n*.121,.0022),y=(.067*S(-.02,.52,_)+.009*S(.28,.65,_)*Math.exp(-Math.max(0,_-.5)*4)*Math.sin(15*(Math.max(-1,_)-.37)))*(1-l),b=.275;return{t:e,stress:u,age:g,free:_,split:m,release:h,drop:y,bend:v,unload:l,hinge:b,detach:a,point:o,pitch:-Math.atan((v+y)/b),pressure:S(-.065,.13,g),opened:S(0,.29,_),wave:Math.max(-2,_),rise:.016*x(u)*S(0,.26,_)}}var T={a:[-.295,-.415],b:[-.173,-.267],c:[-.094,-.182],d:[-.062,-.143],e:[-.023,-.082],f:[.001,-.043],g:[.034,-.012],h:[.132,.013],i:[.196,.047],j:[.286,.073],k:[.454,.103],l:[.97,.145],m:[2.1,.19],n:[2.1,1.45],o:[-1.6,1.45],p:[-1.6,-1.45],q:[-.62,-1.45],r:[-.434,-.805],A:[-.111,-.103],B:[-.186,-.087],C:[-.279,-.094],D:[-.287,.061],E:[-.143,.069],F:[-.079,.058],G:[-.022,.04],H:[.018,.027],I:[.116,.056],J:[.087,.098],K:[-.014,.113],L:[-.09,.206],M:[-.134,.312],N:[-.219,.399],O:[-.305,.467],P:[-.295,.251],Q:[-.207,.177],R:[-.193,.118],S:[-.234,.141],T:[-.043,-.043],U:[-.009,.016],V:[.035,.058],W:[-.101,.002]},E=[[`plate`,`qrabcdeABCDERSQPONMLKJIijklmnop`],[`heel`,`BCDEW`],[`ball`,`ABW`],[`toe`,`ATUGFW`],[`back`,`eATf`],[`wedge`,`fTUHg`],[`lip`,`gHIh`],[`tip`,`hIi`],[`chip`,`UHVG`],[`blade`,`HVI`],[`sail`,`GVIJK`],[`heelChip`,`WEF`],[`wing`,`FGKL`],[`keel`,`EFLMQR`],[`spur`,`QMNOP`],[`shiver`,`QRS`]],ee={heel:[.04,.001,0,0,0],ball:[.015,.002,-.002,0,.03],toe:[0,.015,-.004,0,.06],back:[.09,.009,-.016,-.14,.043],wedge:[.01,.026,-.019,-.27,.23],lip:[.016,.018,-.012,-.12,.54],tip:[.15,.016,-.007,.06,.12],chip:[.035,.034,.006,.42,.15],blade:[.075,.026,.004,-.08,.24],sail:[.069,.012,.009,.05,.139],heelChip:[.076,.002,.001,-.025,-.03],wing:[.114,.01,.004,-.04,.07],keel:[.17,-.004,.003,.017,-.008],spur:[.25,-.001,.002,.01,0],shiver:[.21,0,0,.017,.024]};function D(e=6138){let t=C(e),n={};for(let[e,[r,i]]of Object.entries(T)){let a=Math.min(.009,.001+Math.hypot(r,i)*.029);n[e]=[r+a*(t()-.5),i+a*(t()-.5)]}let r=new Map;function i(e,i){let a=e<i?e+i:i+e;if(!r.has(a)){let[e,i]=n[a[0]],[o,s]=n[a[1]],c=Math.hypot(o-e,s-i),l=Math.max(2,Math.min(96,Math.ceil(c/.0039))),u=[[e,i]],d=Math.min(.01,.043*c),f=t()*6.28,p=t()*6.28;for(let n=1;n<l;n++){let r=n/l,a=Math.sin(r*Math.PI)**.45*(d*(.58*Math.sin(6.7*r+f)+.35*Math.sin(16*r+p))+Math.min(.0024,c*.025)*(t()-.5));u.push([e+(o-e)*r+(i-s)/c*a,i+(s-i)*r+(o-e)/c*a])}u.push([o,s]),r.set(a,{path:u,uses:0})}let o=r.get(a);return o.uses++,e<i?o.path:[...o.path].reverse()}let a=E.map(([e,t])=>{let n=[],a=[];for(let e=0;e<t.length;e++){let o=t[e],s=t[(e+1)%t.length],c=i(o,s),l=r.get(o<s?o+s:s+o);for(let e=1;e<c.length;e++)n.push(c[e-1]),a.push(l)}return{key:e,polygon:n,boundaries:a,x:n.reduce((e,t)=>e+t[0],0)/n.length,z:n.reduce((e,t)=>e+t[1],0)/n.length,motion:ee[e]}}),o=[...r.values()].filter(e=>e.uses===2).map(e=>e.path);for(let[e,r,i]of[[`L`,-.18,.13],[`K`,.034,.23],[`D`,-.38,.14],[`R`,-.24,.34],[`A`,-.22,-.18],[`C`,-.36,-.16],[`J`,.43,.2],[`E`,-.07,.19]]){let a=[n[e]],[s,c]=n[e];for(let e=0;e<44;e++)s+=r/44+.0022*(t()-.5)+.0015*Math.sin(e*.32),c+=i/44+.0022*(t()-.5)+.0013*Math.cos(e*.35),a.push([s,c]);o.push(a)}return{pieces:a,cracks:o,edges:r}}function O(e,t){if(!e.motion)return{x:0,z:0,y:0,rx:0,ry:0,rz:0};let[n,r,i,a,o]=e.motion,s=t.point,c=s&&e.key!==s.piece?Math.hypot((e.x-s.x)*.84,(e.z-s.z)*1.23):0,l=Math.max(0,t.free-(s?.64*c+.26*n:n)),u=S(0,.36,l),d=.65*u+.35*(1-Math.exp(-l*1.65)),f=Math.exp(-Math.max(0,l-.19)*2.65)*Math.sin((l-.19)*13),p=S(0,.175,l)*(1+.19*f)*(1-.97*S(.22,.85,l)),m=(s?1-S(.021,.116,c):Number([`heel`,`ball`,`toe`,`heelChip`].includes(e.key)))*(t.detach===1/0?1:1-S(t.detach+.11,t.detach+.78,t.t)),h=d*(1-.82*m),g=(e.key===`lip`?.013:e.key===`sail`?.006:e.key===`wedge`?-.009:0)*p*(1-S(.221,.337,l))+Math.min(.0027,Math.abs(r)*.108)*f*u,_=p*(1-.79*m);return{x:r*h,z:i*h,y:g*(1-m),rx:a*_,ry:r*h*3,rz:o*_,pinned:m}}var k=e=>e<0?0:e>1?1:e,A=(e,t)=>(e%t+t)%t;function*j(e,{nx:t,ny:n,gain:r,lean:i,steep:a,tall:o,salt:s,mask:c}){let l=t*n,u=e=>Float32Array.from({length:l},(t,n)=>_(s,n,e)),d=u(1),f=u(2),p=u(3).map(e=>e*e),m=u(4),h=u(5),g=u(6).map(e=>.16+.36*e*e),v=u(7),y=u(8),b=v.map(e=>Math.cos(2*(e-.5))),x=v.map(e=>Math.sin(2*(e-.5)));for(let s=0,l=0;s<512;s++){s&15||(yield);let u=s/512*n,_=Math.floor(u);for(let s=0;s<512;s++,l++){let v=s/512*t,S=Math.floor(v),C=-.35;for(let e=-1;e<=1;e++)for(let r=-1;r<=1;r++){let s=A(_+e,n)*t+A(S+r,t),c=v-S-r-.2-.6*d[s],l=u-_-e-.2-.6*f[s],w=c*b[s]-l*x[s],T=(c*x[s]+l*b[s])/o,E=Math.abs(w+.45*(y[s]-.5)*T),ee=Math.max(E,Math.abs(T),(.5+.12*m[s])*(E+Math.abs(T)))-g[s],D=p[s]+i*((m[s]-.5)*c+(h[s]-.3)*l)-a*Math.max(0,ee);D>C&&(C=D)}e[l]+=r*(c?c[l]:1)*C}}}function*te(e,t){let n=new Float32Array(262144);for(let r=0,i=0;r<512;r++){r&63||(yield);let a=r/512*e,o=Math.floor(a),s=a-o,c=s*s*(3-2*s);for(let r=0;r<512;r++){let a=r/512*e,s=Math.floor(a),l=a-s,u=l*l*(3-2*l),d=(n,r)=>_(t,A(n,e),A(r,e));n[i++]=(d(s,o)*(1-u)+d(s+1,o)*u)*(1-c)+(d(s,o+1)*(1-u)+d(s+1,o+1)*u)*c}}return n}function ne(e,t){let n=2*t+1,r=e,i=new Float32Array(262144);for(let[e,a]of[[1,512],[512,1],[1,512],[512,1]]){let o=new Float32Array(262144);for(let i=0;i<512;i++){let s=i*a,c=0;for(let n=-t;n<=t;n++)c+=r[s+A(n,512)*e];for(let i=0;i<512;i++)o[s+i*e]=c/n,c+=r[s+A(i+t+1,512)*e]-r[s+A(i-t,512)*e]}r=i=o}return i}function*re(e,t=3){let n=new Float32Array(262144),r=(e>>>0)%65521,i=(yield*te(4,r+5)).map(e=>.14+1*k((e-.43)*3.4));yield*j(n,{nx:3,ny:2,gain:.06,lean:1.1,steep:5,tall:1.05,salt:r+11}),yield*j(n,{nx:8,ny:6,gain:.05,lean:2.1,steep:5,tall:1.25,salt:r+23,mask:i}),yield*j(n,{nx:23,ny:17,gain:.019,lean:2.6,steep:5,tall:1.1,salt:r+37,mask:i});for(let e=0;e<t;e++){let t=_(r,e,71)*512,i=_(r,e,72)*512,a=512*(.25+.5*_(r,e,73)),o=.3*(_(r,e,74)-.5);for(let s=0,c=t,l=o;s<a;s++){s%23||(l=o+.5*(_(r+e,s,75)-.5)),c+=l;let t=1.7*Math.min(1,s/60,(a-s)/60);for(let e=-4;e<=4;e++)n[A(Math.round(i-s),512)*512+A(Math.floor(c)+e,512)]-=.035*k(t-Math.abs(e-(c-Math.floor(c))))}}let a=ne(n,7);yield;let o=ne(n,30);yield;let s=new Uint8Array(1048576),c=e=>Math.round(255*k(e));for(let e=0,t=0;e<512;e++)for(let r=0;r<512;r++,t++){let i=(n[e*512+(r+1&511)]-n[e*512+(r-1&511)])*512/2,l=(n[(e+1&511)*512+r]-n[(e-1&511)*512+r])*512/2,u=Math.hypot(i,l),d=u>2.94?2.94/u:1;s[4*t]=c(.5+.5*i*d/3),s[4*t+1]=c(.5+.5*l*d/3),s[4*t+2]=c(.3+n[t]*5),s[4*t+3]=c(.72+(n[t]-a[t])*20+(n[t]-o[t])*7)}return s}async function ie(e=6138,{sliced:t=!0,splits:n=3}={}){let i=t?await y(re(e,n)):v(re(e,n)),a=new s(i,512,512,u,c);return a.wrapS=a.wrapT=d,a.magFilter=r,a.minFilter=m,a.generateMipmaps=!0,a.name=`Broken ice`,a.needsUpdate=!0,a}var M=64,ae=e=>e&63;function*oe(e,t,n,r){let i=t,a=Float32Array.from({length:i**3},()=>r()-.5),o=new Int32Array(M),s=new Int32Array(M),c=new Float32Array(M);for(let e=0;e<M;e++){let t=e*i/M,n=Math.floor(t),r=t-n;o[e]=n,s[e]=(n+1)%i,c[e]=r*r*(3-2*r)}for(let t=0,r=0;t<M;t++){t&15||(yield);for(let l=0;l<M;l++){let u=i*(o[l]+i*o[t]),d=i*(s[l]+i*o[t]),f=i*(o[l]+i*s[t]),p=i*(s[l]+i*s[t]),m=c[l],h=c[t];for(let t=0;t<M;t++,r++){let i=o[t],l=s[t],g=c[t],_=(a[u+i]+(a[u+l]-a[u+i])*g)*(1-m)+(a[d+i]+(a[d+l]-a[d+i])*g)*m,v=(a[f+i]+(a[f+l]-a[f+i])*g)*(1-m)+(a[p+i]+(a[p+l]-a[p+i])*g)*m;e[r]+=n*(_+(v-_)*h)}}}}function*se(e){let t=C(e),n=M**3,r=new Uint8Array(n*4),i=new Float32Array(n),a=new Float32Array(n),o=new Float32Array(n);for(let[e,n]of[[4,1],[8,.5],[16,.25],[32,.12]])yield*oe(i,e,n,t);for(let[e,n]of[[8,.7],[16,1],[32,.8]])yield*oe(a,e,n,t);for(let[e,n]of[[5,1.5],[11,.8],[21,.3]])yield*oe(o,e,n,t);let s=M/4,c=[];for(let e=0;e<64;e++)c.push([(e%4+.1+.8*t())*s,((e/4|0)%4+.1+.8*t())*s,((e/16|0)+.1+.8*t())*s]);let l=new Float32Array(n);yield;for(let e=0;e<420;e++){e%84==83&&(yield);let n=t()*M,r=t()*M,i=t()*M,a=.7+1.5*t()**4,o=Math.ceil(a+1);for(let e=-o;e<=o;e++)for(let t=-o;t<=o;t++)for(let s=-o;s<=o;s++){let o=Math.floor(n)+s,c=Math.floor(r)+t,u=Math.floor(i)+e,d=Math.hypot(o-n,c-r,u-i),f=ae(o)+M*(ae(c)+M*ae(u));l[f]=Math.max(l[f],Math.min(1,Math.max(0,a+.5-d)))}}let u=new Float64Array(81);for(let e=0,t=0;e<M;e++){yield;for(let d=0;d<M;d++)for(let f=0;f<M;f++,t++){if(!(f%s)){let t=f/s|0,n=d/s|0,r=e/s|0;for(let e=0;e<27;e++){let i=t+e%3-1,a=n+(e/3|0)%3-1,o=r+(e/9|0)-1,s=c[(i+4)%4+4*((a+4)%4+4*((o+4)%4))];u[3*e]=s[0]+(i<0?-64:i>=4?M:0),u[3*e+1]=s[1]+(a<0?-64:a>=4?M:0),u[3*e+2]=s[2]+(o<0?-64:o>=4?M:0)}}let p=f+2.4*o[t],m=d+2.4*o[(t+7919)%n],h=e+2.4*o[(t+104729)%n],g=1e9,_=1e9,v=0,y=0;for(let e=0;e<81;e+=3){let t=u[e]-p,n=u[e+1]-m,r=u[e+2]-h,i=t*t+n*n+r*r;i<g?(_=g,y=v,g=i,v=e):i<_&&(_=i,y=e)}let b=(_-g)/(2*Math.hypot(u[v]-u[y],u[v+1]-u[y+1],u[v+2]-u[y+2])),x=4*t,S=e=>Math.max(0,Math.min(255,Math.round(e)));r[x]=S(127.5+190*i[t]),r[x+1]=S(b*42),r[x+2]=S(255*l[t]),r[x+3]=S(127.5+165*a[t])}}return r}var N=new Map;async function ce(e){let t=N.get(e);return t||N.set(e,t={map:null,users:0,job:y(se(e)).then(e=>{let n=new o(e,M,M,M);return n.wrapS=n.wrapT=n.wrapR=d,n.minFilter=n.magFilter=r,n.generateMipmaps=!1,n.name=`Ice · cracks, air and cloud`,n.needsUpdate=!0,t.map=n})}),t.users++,t.job}function P(e){let t=N.get(e);t&&!--t.users&&(t.map.dispose(),N.delete(e))}var F=`
fn iceRead(q:vec3f,lod:f32,TEX(field))->vec4f{
  return mix(SAMPLE(field,q,0.),vec4f(.5,.36,.03,.5),smoothstep(-.4,1.7,lod));
}`,I=e=>{let n=t(e.replace(/READ\(/g,`iceRead(`).replace(/@/g,`TEXARG(field)`));return{wgsl:n.wgsl.replaceAll(`texture_2d<f32>`,`texture_3d<f32>`),glsl:n.glsl.replaceAll(`sampler2D`,`sampler3D`)}},le={mask:I(`
fn iceMask(body:vec4f,up:f32,face:f32,p:vec3f,foot:f32,amount:vec4f,shape:vec4f,TEX(field))->vec4f{
  let q:vec3f=p/shape.x;
  let lod:f32=log2(max(.0001,64.*foot/shape.x));
  let a:vec4f=READ(q*1.7,lod+.77,@);
  let b:vec4f=READ(q*6.3,lod+2.65,@);
  let n:f32=.62*a.r+.38*b.a-.5;
  let given:f32=step(.00001,body.x);
  let settled:f32=amount.x*smoothstep(.3,.72,up+.5*n);
  let snow:f32=smoothstep(.36,.6,clamp(max(body.z*given,settled),0.,1.)*1.36-.2+.62*n);
  let wet:f32=clamp(body.w,0.,1.)*given*(1.-snow);
  let rime:f32=smoothstep(.0,.75,amount.y*(.72+.4*up)+1.15*n*step(.001,amount.y)-.12);
  let frost:f32=clamp(rime*min(1.,amount.y*2.5),0.,1.)*(1.-.9*wet);
  let thick:f32=mix(amount.w,body.x,given);
  return vec4f(snow,frost,wet,thick*(.45+.55*clamp(face,0.,1.)));
}`),pack:I(`
fn icePack(mask:vec4f,up:f32,p:vec3f,foot:f32,crust:vec4f,TEX(field))->vec4f{
  let on:f32=crust.z*mask.x*smoothstep(.35,.75,up);
  if(on<.004){return vec4f(0.,0.,.5,0.);}
  let w:vec2f=vec2f(dot(p.xz,crust.xy),dot(p.xz,vec2f(-crust.y,crust.x)));
  // A view along the surface stretches the footprint one way only.
  let lod:f32=log2(max(.0001,64.*.4*foot));
  let q:vec3f=vec3f(w.x*.085,w.y*.31,.37);
  let r:vec3f=vec3f(w.x*1.05,w.y*.36,.71);
  let e:f32=.035;
  let a:f32=READ(q,lod-1.69,@).r;
  let ax:f32=READ(q+vec3f(e,0.,0.),lod-1.69,@).r;
  let ay:f32=READ(q+vec3f(0.,e,0.),lod-1.69,@).r;
  let b:f32=READ(r,lod+.07,@).r;
  let bx:f32=READ(r+vec3f(e,0.,0.),lod+.07,@).r;
  let by:f32=READ(r+vec3f(0.,e,0.),lod+.07,@).r;
  // Ripples come in fields, between them the crust lies smooth.
  let calm:f32=smoothstep(.40,.62,READ(vec3f(w.x*.047,w.y*.061,.13),0.,@).a);
  // Scarps: the ridges are flat on top and break off at their edge.
  let h:f32=smoothstep(.38,.60,a);
  let g:vec2f=vec2f((smoothstep(.38,.60,ax)-h)*.085,(smoothstep(.38,.60,ay)-h)*.31)*(.085/e)
    +vec2f((bx-b)*1.05,(by-b)*.36)*(.062*calm*(1.1-.7*h)/e);
  let cell:vec2f=floor(p.xz*44.);
  let dice:vec2f=fract(sin(vec2f(dot(cell,vec2f(12.9898,78.233)),dot(cell,vec2f(39.346,11.135))))*vec2f(43758.5,24634.6));
  let spot:f32=step(.965,dice.x)*(1.-smoothstep(.2,.45,length(fract(p.xz*44.)-vec2f(.5))))*(1.-smoothstep(.006,.016,foot));
  let tilt:vec2f=(vec2f(dice.y,fract(dice.x*91.7))-vec2f(.5))*1.5*spot;
  let s:vec2f=(tilt-g)*on;
  return vec4f(s.x*crust.x-s.y*crust.y,s.x*crust.y+s.y*crust.x,mix(.5,clamp(.72*h+.5*b,0.,1.),on),spot*on);
}`),crag:((e,n)=>({...t(n,e),helper:t(e).wgsl}))(`
fn iceTile(uv:vec2f,foot:f32,TEX(relief))->vec3f{
  let big:vec4f=SAMPLE(relief,uv,log2(max(1.,512.*foot)));
  let small:vec4f=SAMPLE(relief,uv*3.7+vec2f(.31,.67),log2(max(1.,1894.*foot)));
  let near:f32=1.-smoothstep(.0012,.006,foot);
  return vec3f((big.xy-vec2f(.5))*4.2+(small.xy-vec2f(.5))*(2.4*near),clamp(big.w+(small.w-.72)*.6*near,0.,1.));
}`,`
fn iceCrag(mask:vec4f,n:vec3f,p:vec3f,foot:f32,clear:f32,crust:vec4f,TEX(relief))->vec4f{
  let on:f32=1.-.85*mask.x;
  var w:vec3f=abs(n);
  w=max(w*w*w-vec3f(.06),vec3f(0.));
  w=w/max(.0001,w.x+w.y+w.z);
  let q:vec3f=p/crust.w;
  let f:f32=foot/crust.w;
  var s:vec4f=vec4f(0.);
  if(w.z>.01){let a:vec3f=iceTile(q.xy,f,TEXARG(relief));s=s+w.z*vec4f(-a.x,-a.y,0.,a.z);}
  if(w.x>.01){let a:vec3f=iceTile(q.zy+vec2f(.37,.21),f,TEXARG(relief));s=s+w.x*vec4f(0.,-a.y,-a.x,a.z);}
  if(w.y>.01){let a:vec3f=iceTile(q.xz+vec2f(.71,.53),f,TEXARG(relief));s=s+w.y*vec4f(-a.x,0.,-a.y,a.z);}
  // Clear ice lies in smoother windows than the crust round it.
  let t:vec3f=s.xyz-n*dot(s.xyz,n);
  return vec4f(t*(on*(1.-.6*smoothstep(.6,1.6,clear))),mix(.72,s.w,on));
}`),cragBody:I(`
fn iceCragBody(ice:vec3f,body:vec4f,mask:vec4f,crag:vec4f)->vec3f{
  let clear:f32=smoothstep(.4,1.45,body.x+.5*(crag.w-.7));
  let hollow:f32=1.-smoothstep(.12,.72,crag.w);
  let edge:f32=smoothstep(.78,1.,crag.w);
  var skin:vec3f=mix(vec3f(.70,.82,.90),vec3f(.90,.935,.955),smoothstep(.3,.85,crag.w));
  skin=mix(skin,vec3f(.26,.54,.74),.8*hollow);
  var old:vec3f=mix(vec3f(.30,.56,.74),vec3f(.56,.79,.89),smoothstep(.4,.95,crag.w));
  old=mix(old,max(ice,vec3f(.10,.40,.62)),.8);
  old=mix(old,vec3f(.08,.31,.54),.4*hollow);
  var col:vec3f=mix(skin,old,clear);
  col=mix(col,vec3f(.90,.95,.97),edge*(.5-.4*clear));
  return mix(col*(1.-.22*mask.z),ice,mask.x);
}`),inside:I(`
fn iceInside(body:vec4f,mask:vec4f,p:vec3f,ray:vec3f,up:f32,foot:f32,amount:vec4f,shape:vec4f,TEX(field))->vec4f{
  let q:vec3f=p/shape.x;
  let lod:f32=log2(max(.0001,64.*foot/shape.x));
  let reach:f32=min(mask.w/shape.x,.46);
  let crack:f32=clamp(body.y,0.,1.)*step(.00001,body.x);
  let own:f32=min(1.4,shape.y+.9*crack);
  var walls:f32=0.;
  var air:f32=0.;
  var haze:f32=0.;
  var left:f32=1.;
  for(var i:i32=0;i<6;i=i+1){
    let h:f32=(f32(i)+.12)/5.2;
    let s:vec4f=READ((q+ray*(reach*h*h))*1.31,max(lod+.39,.5*h),@);
    let width:f32=.15+.13*h+.08*max(0.,lod);
    let patchy:f32=smoothstep(.56-.22*own,.74-.24*own,s.a*.45+s.r*.55);
    // A crisp line where the sheet is cut, and its pale face behind it.
    walls=walls+left*patchy*((1.-smoothstep(.06,width,s.g))+.22*(1.-smoothstep(.05,.62,s.g)));
    air=air+left*smoothstep(.28,.8,s.b);
    haze=haze+left*(.5+.62*(s.r-.5)+.25*(s.a-.5))*.265;
    left=left*.74;
  }
  let skin:vec4f=READ(q*3.1+vec3f(.37),lod+1.63,@);
  let fine:f32=(1.-smoothstep(.05,.17,skin.g))*smoothstep(.6-.3*crack,.8-.3*crack,skin.r);
  // Light enters from above: a ray bent upward ends bright, one bent down
  // ends in the dark of the body. Each facet bends it differently.
  let deep:f32=1.-exp(-9.*mask.w);
  let lens:f32=mix(1.02,haze*1.1+smoothstep(-.95,.75,up+1.3*(haze-.5)),.25+.75*deep);
  return vec4f(clamp(own*(.62*walls+.8*fine),0.,1.),clamp(air*amount.z*.5,0.,1.),lens,skin.a);
}`),bend:I(`
fn iceBend(mask:vec4f,p:vec3f,foot:f32,shape:vec4f,ribs:vec4f,TEX(field))->vec3f{
  let q:vec3f=p/shape.x;
  let lod:f32=log2(max(.0001,64.*foot/shape.x));
  let a:vec4f=READ(q*2.3+vec3f(.17,.61,.43),lod+1.2,@);
  let b:vec4f=READ(q*9.1,lod+3.2,@);
  let c:vec4f=READ(q*9.1+vec3f(.41,.23,.77),lod+3.2,@);
  let broad:vec3f=vec3f(a.r,a.a,1.-a.r*.5-a.a*.5)-vec3f(.5);
  let fine:vec3f=vec3f(b.a,c.a,b.r)-vec3f(.5);
  let rough:f32=max(mask.x,.7*mask.y);
  // Growth rings of dripping water, about a centimetre apart.
  let w:f32=6.2832/ribs.y;
  let ring:f32=sin(p.y*w+7.*(a.r-.5)+2.*sin(p.y*w*.31))*ribs.x*smoothstep(.35,.7,.6*a.a+.4*b.r)*(1.-smoothstep(.12,.42,foot/ribs.y));
  return (broad*(.3-.12*mask.x)+fine*(.09+.32*rough))*(1.-.6*mask.z)+vec3f(0.,.34*ring*(1.-mask.x),0.);
}`),body:I(`
fn iceBody(body:vec4f,mask:vec4f,inner:vec4f,pack:vec4f,absorb:vec3f,ribs:vec4f,face:f32)->vec3f{
  let path:f32=mask.w*(1.7-.75*inner.z);
  let clear:vec3f=vec3f(.8,.93,.985)*exp(-absorb*(path+.045))+vec3f(.004,.07,.15)*(1.-exp(-absorb.g*path));
  let pale:vec3f=mix(vec3f(.88,.955,1.),exp(-absorb*.06),.5);
  let white:f32=clamp(body.y,0.,1.)*step(.00001,body.x);
  let core:f32=clamp(face,0.,1.);
  // Clear, thin ice mostly shows what lies behind it: dark in the middle,
  // with light gathered along the outline.
  let see:f32=ribs.z*(1.-.7*white)*exp(-1.5*path);
  var col:vec3f=clear*(.3+.72*inner.z)*(1.-see*(.3+.6*core*core));
  col=mix(col,pale,clamp(inner.x*.82+inner.y*.5,0.,.94));
  col=mix(col,vec3f(.83,.925,.97),white*(.3+.55*inner.w)*mix(1.,.3+.7*core,ribs.z));
  col=mix(col,vec3f(.76,.885,.96),mask.y*(.4+.36*inner.w));
  col=col*(1.-.16*mask.z);
  // Hollows hold blue light, the ridges are fresh and white.
  let snow:vec3f=vec3f(.885,.925,.965)*(.93+.12*inner.w)*mix(vec3f(.70,.84,.97),vec3f(1.3,1.16,1.03),pack.z);
  return mix(col,snow,mask.x);
}`),glow:I(`
fn iceGlow(mask:vec4f,inner:vec4f,absorb:vec3f,ribs:vec4f,face:f32)->vec3f{
  // A clear rod is a lens: the light behind it gathers near the outline.
  let core:f32=clamp(face,0.,1.);
  let lens:f32=mix(1.,.16+.95*pow(1.-core,1.5)+.5*inner.x,ribs.z);
  let open:f32=(1.-.86*mask.x)*(1.-.35*mask.y);
  return exp(-absorb*(mask.w*.8+.02))*(open*lens*(.4+.6*inner.z)*(1.-.3*inner.x)*(.35+.65*exp(-mask.w*1.6)));
}`),rough:I(`
fn iceRough(mask:vec4f,inner:vec4f,pack:vec4f,foot:f32)->f32{
  let bare:f32=.1+.12*inner.w+.36*mask.y+.18*inner.x+min(.12,foot*2.);
  let snow:f32=mix(.94-.5*max(0.,.5-pack.z),.22,pack.w);
  return clamp(mix(mix(bare,.05,mask.z),snow,mask.x),.04,1.);
}`),coat:I(`
fn iceCoat(body:vec4f,p:vec3f,foot:f32,coat:vec4f,shape:vec4f,TEX(field))->vec4f{
  let q:vec3f=p/shape.x;
  let lod:f32=log2(max(.0001,64.*foot/shape.x));
  let a:vec4f=READ(q*1.9,lod+.93,@);
  let b:vec4f=READ(q*5.3,lod+2.4,@);
  let e:f32=body.x-.07+.16*(.62*a.r+.38*b.r-.5)*(1.-.45*coat.z);
  let k:f32=clamp(e*coat.y,0.,1.);
  let thick:f32=coat.x*mix(.05*min(1.,6.*k)+.95*k*k,1.,coat.z);
  let cover:f32=mix(smoothstep(0.,.3,k),smoothstep(0.,.1+min(.3,foot*coat.y),k),coat.z);
  let pool:f32=mix(smoothstep(.15,1.,k)*(1.-exp(-60.*thick)),1.,coat.z);
  return vec4f(cover,pool,max(.0002,thick),cover*mix(.4+.52*pool,1.,coat.z));
}`),leak:I(`
fn iceLeak(n:vec3f,v:vec3f,l:vec3f)->f32{
  let wrap:f32=clamp(.42-.58*dot(n,l),0.,1.);
  let through:f32=clamp(-dot(v,normalize(l+n*.28)),0.,1.);
  return .34*wrap*wrap+.18*wrap+.95*pow(through,5.);
}`),sheen:I(`
fn iceSheen(n:vec3f,v:vec3f,up:vec3f,rough:f32)->f32{
  let r:vec3f=reflect(-v,n);
  let f:f32=.035+.965*pow(1.-clamp(dot(n,v),0.,1.),5.);
  return f*(1.-.85*rough)*(.5+.9*smoothstep(-.25,.35,dot(r,up)));
}`)},ue=Object.keys(le),de=ue.filter(e=>!e.startsWith(`crag`)),fe=I(F),pe={mask:1,pack:1,inside:1,bend:1,coat:1},L=(e,t,n)=>Number.isFinite(e)&&e>=t&&e<=n;async function me({renderer:e,seed:t=6138,tint:n=[.1,.5,.8],snow:r=0,frost:o=.15,bubbles:s=.5,cracks:c=.5,thickness:l=.35,depth:u=.35,scale:d=1,sky:f=1,leak:m=.5,ribs:h=0,ribSpacing:g=.01,clarity:_=0,stretch:v=1,wind:y=null,crag:b=0,side:x=0,deform:S=null,film:C=null}={}){if(!Number.isFinite(t))throw RangeError(`Invalid ice seed`);if(![r,o,s,c].every(e=>L(e,0,1)))throw RangeError(`Ice amounts run from 0 to 1`);if(![l,u,d].every(e=>L(e,1e-4,1e4))||!L(f,0,10)||!L(m,0,1)||!L(h,0,1)||!L(_,0,1)||!L(g,1e-4,1e3)||!L(v,.05,20)||!L(b,0,1e4))throw RangeError(`Invalid ice measure`);if(y&&!(y.length===2&&y.every(e=>L(e,-1,1))))throw RangeError(`Expected a wind over the snow`);let w=Math.min(1,Math.hypot(...y??[0,0])),T=n?.isColor||typeof n==`string`||typeof n==`number`?new p(n).toArray():n;if(!Array.isArray(T)||T.length!==3||!T.every(e=>L(e,0,1)))throw RangeError(`Expected an ice tint`);let E=!!e?.isWebGPURenderer,ee=await ce(t),D=b?await ie(t):null,O={amount:{value:new a(r,o,s,l)},shape:{value:new a(d,c,f,m)},ribs:{value:new a(h,g,_,0)},crust:{value:w?new a(y[0]/Math.hypot(...y),y[1]/Math.hypot(...y),w,b):new a(1,0,0,b)},absorb:{value:new i(...T.map(e=>-Math.log(Math.max(.002,e))/u))},field:{value:ee},...D?{relief:{value:D}}:null,...C?{coat:{value:C}}:null,...S?.uniforms},k=E?await ge(O,S,C,v):V(O,S,C,v);k.name=`Solid ice`,k.side=x,C&&Object.assign(k,{transparent:!0,depthWrite:!1,blending:5,blendSrc:201,blendDst:205,fog:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),k.userData.uniforms=O;let A=!0;return k.addEventListener(`dispose`,()=>{A&&(A=!1,P(t),D?.dispose(),k.userData.depth?.dispose(),k.userData.distance?.dispose())}),k}function R(e,t=e.material){return e.material=t,t.userData.depth&&(e.customDepthMaterial=t.userData.depth,e.customDistanceMaterial=t.userData.distance),e}var z=e=>[...Object.keys(e.attributes??{}),...Object.keys(e.uniforms??{})];function B(e){let t=[...Object.entries(e.attributes??{}),...Object.entries(e.types??{})].map(([e,t])=>`,`+e+`:`+t).join(``);return e.code.replaceAll(`$ARGS`,`p:vec3f,n:vec3f`+t).replaceAll(`$PASS`,`p,n`+z(e).map(e=>`,`+e).join(``))}function V(r,i,a,o){let s={f32:`float`,vec2f:`vec2`,vec3f:`vec3`,vec4f:`vec4`},c=``,l=``;if(i){for(let[e,t]of Object.entries(i.attributes??{}))c+=`attribute ${s[t]} ${e};\n`;for(let[e,t]of Object.entries(i.types??{}))c+=`uniform ${s[t]} ${e};\n`;c+=t(B(i)).glsl+`
`,l=`(position,normal`+z(i).map(e=>`,`+e).join(``)+`)`}let u=i?`vec3 transformed=icePlace${l};`:`#include <begin_vertex>`,d=`varying vec3 iceP;varying vec3 iceX;varying vec3 iceY;varying vec4 iceD;
`,p=new h({color:16777215,roughness:.2,metalness:0});p.onBeforeCompile=t=>{Object.assign(t.uniforms,r),t.vertexShader=d+(i?``:`attribute vec4 ice;
`)+c+t.vertexShader.replace(`#include <beginnormal_vertex>`,i?`vec3 objectNormal=iceFacing${l};`:`#include <beginnormal_vertex>`).replace(`#include <begin_vertex>`,u).replace(`#include <project_vertex>`,`#include <project_vertex>
  mat3 iceLocal=mat3(1.);
  #ifdef USE_INSTANCING
  iceLocal=mat3(instanceMatrix);
  #endif
  #ifdef USE_BATCHING
  iceLocal=mat3(batchingMatrix);
  #endif
  iceLocal=mat3(modelViewMatrix)*iceLocal;
  vec3 iceSize=vec3(length(iceLocal[0]),length(iceLocal[1]),length(iceLocal[2]));
  iceX=iceLocal[0]/iceSize.x;iceY=iceLocal[1]/iceSize.y;
  iceP=transformed*iceSize;`+(o===1?``:`iceP.y*=${(1/o).toFixed(5)};`)+`
  #ifdef USE_INSTANCING
  iceP+=fract(float(gl_InstanceID)*vec3(.618,.755,.57))*7.;
  #endif
  `+(i?`iceD=iceMatter${l};`:`iceD=ice==vec4(0.,0.,0.,1.)?vec4(0.):ice;`)),t.fragmentShader=d+(a?`uniform vec4 coat;`:``)+`uniform vec4 amount,shape,ribs,crust;uniform vec3 absorb;uniform highp sampler3D field;
`+(r.relief?`uniform sampler2D relief;
`:``)+t.fragmentShader.replace(`#include <lights_physical_pars_fragment>`,`#include <lights_physical_pars_fragment>
`+[fe.glsl,...(r.relief?ue:de).map(e=>le[e].glsl)].join(`
`)+`
vec3 iceThrough,iceOpen;
void iceDirect(const in IncidentLight light,const in vec3 at,const in vec3 n,const in vec3 v,const in vec3 c,const in PhysicalMaterial m,inout ReflectedLight sum){
  RE_Direct_Physical(light,at,n,v,c,m,sum);
  sum.directDiffuse+=mix(light.color,iceOpen,shape.w)*iceThrough*iceLeak(n,v,light.direction)*RECIPROCAL_PI;
}
#undef RE_Direct
#define RE_Direct iceDirect
`).replace(`#include <normal_fragment_maps>`,`
  vec3 iceXn=normalize(iceX),iceYn=normalize(iceY),iceZn=cross(iceXn,iceYn);
  vec3 iceV=normalize(vViewPosition),iceUp=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
  float iceFoot=max(length(dFdx(iceP)),length(dFdy(iceP)));
  `+(a?`vec4 iceC=iceCoat(iceD,iceP,iceFoot,coat,shape,field);vec4 iceS=vec4(iceC.z,iceD.yzw);`:`vec4 iceS=iceD;`)+`
  vec4 iceM=iceMask(iceS,dot(normal,iceUp),dot(normal,iceV),iceP,iceFoot,amount,shape,field);
  vec3 iceB=iceBend(iceM,iceP,iceFoot,shape,ribs,field);
  vec4 iceW=icePack(iceM,dot(normal,iceUp),iceP,iceFoot,crust,field);iceB.xz+=iceW.xy;
  `+(r.relief?`vec4 iceL=iceCrag(iceM,vec3(dot(normal,iceXn),dot(normal,iceYn),dot(normal,iceZn)),iceP,iceFoot,iceS.x,crust,relief);iceB=iceB*.35+iceL.xyz;`:``)+`
  vec3 iceN=normalize(normal+iceXn*iceB.x+iceYn*iceB.y+iceZn*iceB.z);
  vec3 iceR=refract(-iceV,normalize(mix(normal,iceN,.45)),.763);
  vec4 iceI=iceInside(iceS,iceM,iceP,vec3(dot(iceR,iceXn),dot(iceR,iceYn),dot(iceR,iceZn)),dot(iceR,iceUp),iceFoot,amount,shape,field);
  normal=iceN;
  vec3 iceCol=iceBody(iceS,iceM,iceI,iceW,absorb,ribs,dot(normal,iceV));
  roughnessFactor=iceRough(iceM,iceI,iceW,iceFoot);
  iceThrough=iceGlow(iceM,iceI,absorb,ribs,dot(normal,iceV));
  `+(r.relief?`iceCol=iceCragBody(iceCol,iceS,iceM,iceL);roughnessFactor=max(roughnessFactor,mix(.82,.42,smoothstep(.6,1.9,iceS.x)));iceThrough*=mix(.35,1.9,iceS.y);`:``)+`
  diffuseColor.rgb*=iceCol;`+(a?`
  diffuseColor.rgb*=iceC.y;iceThrough*=iceC.y;diffuseColor.a=iceC.w;`:``)).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>`+(a?`
  gl_FragColor.rgb*=iceC.x;`:``)).replace(`#include <lights_fragment_begin>`,e.lights_fragment_begin.replace(/(get(Point|Spot|Directional)LightInfo\([^;]*;)/g,`$1
		iceOpen = directLight.color;`).replace(/(get(?:Point|Spot)LightInfo[\s\S]*?)(RE_Direct\()/g,`$1iceOpen = directLight.color;
		$2`)).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
  #ifndef USE_ENVMAP
  reflectedLight.indirectSpecular+=irradiance*RECIPROCAL_PI*shape.z*iceSheen(normal,iceV,iceUp,roughnessFactor);
  #endif`)};let m=`wateryjs-ice`+(a?`-film`:``)+(r.relief?`-crag`:``)+(o===1?``:`-`+o)+(i?B(i):``);if(p.customProgramCacheKey=()=>m,i){let e=e=>(e.onBeforeCompile=e=>{Object.assign(e.uniforms,r),e.vertexShader=c+e.vertexShader.replace(`#include <begin_vertex>`,u)},e.customProgramCacheKey=()=>m,e);p.userData.depth=e(new n({depthPacking:g})),p.userData.distance=e(new f)}return p}var H=new WeakMap;function he(e,t,n){let r=H.get(e);if(!r){let n=new l(e.array,16,1);Object.defineProperty(n,"version",{get:()=>e.version}),H.set(e,r=[0,4,8].map(e=>t(n,`vec4`,16,e)))}return n(...r.map(e=>e.xyz))}async function ge(e,n,r,i){let a=await b(()=>import(`./three.tsl-BaY8kUiE.js`),__vite__mapDeps([0,1,2,3]),import.meta.url),{MeshStandardNodeMaterial:o,PhysicalLightingModel:s}=await b(async()=>{let{MeshStandardNodeMaterial:e,PhysicalLightingModel:t}=await import(`./three.webgpu-H5aKrF68.js`);return{MeshStandardNodeMaterial:e,PhysicalLightingModel:t}},__vite__mapDeps([4,3,2]),import.meta.url),{Fn:c,attribute:l,buffer:u,drawIndex:d,instancedBufferAttribute:f,int:p,ivec2:m,textureLoad:h,textureSize:g,cameraViewMatrix:_,dFdx:v,dFdy:y,fract:x,float:S,instanceIndex:C,mat3:w,mix:T,modelViewMatrix:E,normalLocal:ee,normalView:D,normalViewGeometry:O,positionGeometry:k,positionLocal:A,positionViewDirection:j,normalGeometry:te,output:ne,refract:re,roughness:ie,sampler:M,smoothstep:ae,texture:oe,texture3D:se,transformNormalToView:N,uniform:ce,varying:P,vec3:F,vec4:I,wgslFn:L}=a,me=L(fe.wgsl),R=Object.fromEntries((e.relief?ue:de).map(e=>[e,L(le[e].wgsl,pe[e]?[me]:[])])),[z,V,H,ge,_e]=[`amount`,`shape`,`ribs`,`crust`,`absorb`].map(t=>ce(e[t].value)),ve=se(e.field.value),U=[ve,M(ve)],ye=null,be=null,xe=null;if(n){let r=[k,te,...Object.entries(n.attributes??{}).map(([e,t])=>l(e,t.replace(`f32`,`float`).replace(/f$/,``))),...Object.keys(n.uniforms??{}).map(t=>{let n=e[t],r=ce(n.value);return typeof n.value==`number`?r.onObjectUpdate(()=>n.value):r})],i=B(n).split(/(?=\bfn\s)/).filter(e=>/^fn\s/.test(e)),a=e=>e.match(/^fn\s+(\w+)/)[1],o=i.filter(e=>![`icePlace`,`iceFacing`,`iceMatter`].includes(a(e))).map(e=>L(t(e).wgsl)),s=e=>L(t(i.find(t=>a(t)===e)).wgsl,o)(...r);ye=s(`icePlace`),be=s(`iceFacing`),xe=s(`iceMatter`)}let Se=c(e=>{let{object:t}=e,n=w(E);if(t.isBatchedMesh){let r=(e,t)=>{let n=p(g(h(e),0).x);return h(e,m(t.mod(n),t.div(n)))},i=p(r(t._indirectTexture,p(e.getDrawIndex()===null?C:d)).x).mul(4);return n.mul(w(...[0,1,2].map(e=>r(t._matricesTexture,i.add(e)).xyz)))}if(t.isInstancedMesh){let{instanceMatrix:r}=t;return r.count*64<=e.getUniformBufferLimit()?n.mul(w(u(r.array,`mat4`,r.count).element(C))):n.mul(he(r,f,w))}return n}),W=e=>Se().element(e),Ce=P(W(0).normalize(),`iceX`).normalize(),we=P(W(1).normalize(),`iceY`).normalize(),Te=Ce.cross(we),G=P(c(({object:e})=>{let t=e.isBatchedMesh||e.isInstancedMesh,r=(n?ye:t?k:A).mul(F(W(0).length(),W(1).length().div(i),W(2).length()));return e.isInstancedMesh?r.add(x(S(C).mul(F(.618,.755,.57))).mul(7)):r})(),`iceP`),Ee=n?P(xe,`iceD`):c(({geometry:e})=>e.hasAttribute(`ice`)?l(`ice`,`vec4`):I(0))(),De=_.mul(I(0,1,0,0)).xyz,K=j,q=n?P(N(be),`iceN`).normalize():O,J=v(G).length().max(y(G).length()),Y=r?R.coat(Ee,G,J,ce(e.coat.value),V,...U):null,X=Y?I(Y.z,Ee.yzw):Ee,Z=R.mask(X,q.dot(De),q.dot(K),G,J,z,V,...U),Oe=R.pack(Z,q.dot(De),G,J,ge,...U),ke=e.relief&&oe(e.relief.value),Q=ke?R.crag(Z,F(q.dot(Ce),q.dot(we),q.dot(Te)),G,J,X.x,ge,ke,M(ke)):null,Ae=R.bend(Z,G,J,V,H,...U).add(F(Oe.x,0,Oe.y)),je=Q?Ae.mul(.35).add(Q.xyz):Ae,Me=q.add(Ce.mul(je.x),we.mul(je.y),Te.mul(je.z)).normalize(),Ne=re(K.negate(),T(q,Me,.45).normalize(),.763),Pe=R.inside(X,Z,G,F(Ne.dot(Ce),Ne.dot(we),Ne.dot(Te)),Ne.dot(De),J,z,V,...U),Fe=Y?Y.y:S(1),Ie=R.glow(Z,Pe,_e,H,Me.dot(K)).mul(Fe).mul(Q?T(.35,1.9,X.y):1);class Le extends s{direct(e,t){super.direct(e,t);let{lightNode:n,lightDirection:r,lightColor:i,reflectedLight:a}=e,o=n?.light?.isDirectionalLight&&n.baseColorNode||i;a.directDiffuse.addAssign(T(i,o,V.w).mul(Ie,R.leak(D,K,r),1/Math.PI))}indirect(e){if(super.indirect(e),e.environmentNode||e.material.envNode||e.material.envMap)return;let{irradiance:t,reflectedLight:n}=e.context;n.indirectSpecular.addAssign(t.mul(V.z,R.sheen(D,K,De,ie),1/Math.PI))}}class Re extends o{static get type(){return`IceNodeMaterial`}setupLightingModel(){return new Le}}let $=new Re;n&&($.positionNode=ye),$.normalNode=Me;let ze=R.body(X,Z,Pe,Oe,_e,H,Me.dot(K)),Be=R.rough(Z,Pe,Oe,J);return $.colorNode=(Q?R.cragBody(ze,X,Z,Q):ze).mul(Fe),Y&&($.opacityNode=Y.w,$.outputNode=I(ne.rgb.mul(Y.x),ne.a)),$.roughnessNode=Q?Be.max(T(.82,.42,ae(.6,1.9,X.x))):Be,$.metalnessNode=S(0),$}export{w as a,C as c,ie as i,O as l,B as n,D as o,R as r,S as s,me as t};