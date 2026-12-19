const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.tsl-BaY8kUiE.js","./three.tsl-DNG-aDn0.js","./three.webgpu-JlT9n-Db.js","./three.core-BkCwB-2w.js","./three.webgpu-H5aKrF68.js"])))=>i.map(i=>d[i]);
import{t as e}from"./three.module-Bs83duHW.js";import{n as t}from"./dialect-CoKnqA30.js";import{$r as n,Dr as r,Fs as i,Is as a,Mt as o,Wn as s,do as c,ei as l,et as u,oi as d,ya as f}from"./three.core-BkCwB-2w.js";import{t as p}from"./slices-E5UfqUQk.js";import{t as m}from"./preload-helper-HclGiUj8.js";var h=e=>Math.max(0,Math.min(1,e)),g=(e,t,n)=>{let r=h((n-e)/(t-e));return r*r*(3-2*r)};function _(e){let t=e>>>0;return()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296)}function v(e,{force:t=1,thickness:n=.016,heel:r=.72,toe:i=1.19,detach:a=3.08,point:o=null}={}){let s=Math.max(0,t)*(.016/Math.max(.004,n))**2,c=g(r,r+.19,e)*.125+g(i-.085,i+.31,e)*.875,l=a===1/0?0:g(a,a+.46,e),u=c*s*(1-l),d=e=>{if(s<e)return 1/0;if(e/s<=.125){let t=h(e/s/.125);return r+.19*(.5-Math.sin(Math.asin(1-2*t)/3))}let t=h((e/s-.125)/.875);return i-.085+.395*(.5-Math.sin(Math.asin(1-2*t)/3))},f=d(.35),p=d(.71),m=f<=a?f:1/0,_=p<=a?p+.106:1/0,v=e-m,y=e-_,b=h(u)*Math.min(n*.121,.0022),x=(.067*g(-.02,.52,y)+.009*g(.28,.65,y)*Math.exp(-Math.max(0,y-.5)*4)*Math.sin(15*(Math.max(-1,y)-.37)))*(1-l),S=.275;return{t:e,stress:u,age:v,free:y,split:m,release:_,drop:x,bend:b,unload:l,hinge:S,detach:a,point:o,pitch:-Math.atan((b+x)/S),pressure:g(-.065,.13,v),opened:g(0,.29,y),wave:Math.max(-2,y),rise:.016*h(u)*g(0,.26,y)}}var y={a:[-.295,-.415],b:[-.173,-.267],c:[-.094,-.182],d:[-.062,-.143],e:[-.023,-.082],f:[.001,-.043],g:[.034,-.012],h:[.132,.013],i:[.196,.047],j:[.286,.073],k:[.454,.103],l:[.97,.145],m:[2.1,.19],n:[2.1,1.45],o:[-1.6,1.45],p:[-1.6,-1.45],q:[-.62,-1.45],r:[-.434,-.805],A:[-.111,-.103],B:[-.186,-.087],C:[-.279,-.094],D:[-.287,.061],E:[-.143,.069],F:[-.079,.058],G:[-.022,.04],H:[.018,.027],I:[.116,.056],J:[.087,.098],K:[-.014,.113],L:[-.09,.206],M:[-.134,.312],N:[-.219,.399],O:[-.305,.467],P:[-.295,.251],Q:[-.207,.177],R:[-.193,.118],S:[-.234,.141],T:[-.043,-.043],U:[-.009,.016],V:[.035,.058],W:[-.101,.002]},b=[[`plate`,`qrabcdeABCDERSQPONMLKJIijklmnop`],[`heel`,`BCDEW`],[`ball`,`ABW`],[`toe`,`ATUGFW`],[`back`,`eATf`],[`wedge`,`fTUHg`],[`lip`,`gHIh`],[`tip`,`hIi`],[`chip`,`UHVG`],[`blade`,`HVI`],[`sail`,`GVIJK`],[`heelChip`,`WEF`],[`wing`,`FGKL`],[`keel`,`EFLMQR`],[`spur`,`QMNOP`],[`shiver`,`QRS`]],x={heel:[.04,.001,0,0,0],ball:[.015,.002,-.002,0,.03],toe:[0,.015,-.004,0,.06],back:[.09,.009,-.016,-.14,.043],wedge:[.01,.026,-.019,-.27,.23],lip:[.016,.018,-.012,-.12,.54],tip:[.15,.016,-.007,.06,.12],chip:[.035,.034,.006,.42,.15],blade:[.075,.026,.004,-.08,.24],sail:[.069,.012,.009,.05,.139],heelChip:[.076,.002,.001,-.025,-.03],wing:[.114,.01,.004,-.04,.07],keel:[.17,-.004,.003,.017,-.008],spur:[.25,-.001,.002,.01,0],shiver:[.21,0,0,.017,.024]};function S(e=6138){let t=_(e),n={};for(let[e,[r,i]]of Object.entries(y)){let a=Math.min(.009,.001+Math.hypot(r,i)*.029);n[e]=[r+a*(t()-.5),i+a*(t()-.5)]}let r=new Map;function i(e,i){let a=e<i?e+i:i+e;if(!r.has(a)){let[e,i]=n[a[0]],[o,s]=n[a[1]],c=Math.hypot(o-e,s-i),l=Math.max(2,Math.min(96,Math.ceil(c/.0039))),u=[[e,i]],d=Math.min(.01,.043*c),f=t()*6.28,p=t()*6.28;for(let n=1;n<l;n++){let r=n/l,a=Math.sin(r*Math.PI)**.45*(d*(.58*Math.sin(6.7*r+f)+.35*Math.sin(16*r+p))+Math.min(.0024,c*.025)*(t()-.5));u.push([e+(o-e)*r+(i-s)/c*a,i+(s-i)*r+(o-e)/c*a])}u.push([o,s]),r.set(a,{path:u,uses:0})}let o=r.get(a);return o.uses++,e<i?o.path:[...o.path].reverse()}let a=b.map(([e,t])=>{let n=[],a=[];for(let e=0;e<t.length;e++){let o=t[e],s=t[(e+1)%t.length],c=i(o,s),l=r.get(o<s?o+s:s+o);for(let e=1;e<c.length;e++)n.push(c[e-1]),a.push(l)}return{key:e,polygon:n,boundaries:a,x:n.reduce((e,t)=>e+t[0],0)/n.length,z:n.reduce((e,t)=>e+t[1],0)/n.length,motion:x[e]}}),o=[...r.values()].filter(e=>e.uses===2).map(e=>e.path);for(let[e,r,i]of[[`L`,-.18,.13],[`K`,.034,.23],[`D`,-.38,.14],[`R`,-.24,.34],[`A`,-.22,-.18],[`C`,-.36,-.16],[`J`,.43,.2],[`E`,-.07,.19]]){let a=[n[e]],[s,c]=n[e];for(let e=0;e<44;e++)s+=r/44+.0022*(t()-.5)+.0015*Math.sin(e*.32),c+=i/44+.0022*(t()-.5)+.0013*Math.cos(e*.35),a.push([s,c]);o.push(a)}return{pieces:a,cracks:o,edges:r}}function C(e,t){if(!e.motion)return{x:0,z:0,y:0,rx:0,ry:0,rz:0};let[n,r,i,a,o]=e.motion,s=t.point,c=s&&e.key!==s.piece?Math.hypot((e.x-s.x)*.84,(e.z-s.z)*1.23):0,l=Math.max(0,t.free-(s?.64*c+.26*n:n)),u=g(0,.36,l),d=.65*u+.35*(1-Math.exp(-l*1.65)),f=Math.exp(-Math.max(0,l-.19)*2.65)*Math.sin((l-.19)*13),p=g(0,.175,l)*(1+.19*f)*(1-.97*g(.22,.85,l)),m=(s?1-g(.021,.116,c):Number([`heel`,`ball`,`toe`,`heelChip`].includes(e.key)))*(t.detach===1/0?1:1-g(t.detach+.11,t.detach+.78,t.t)),h=d*(1-.82*m),_=(e.key===`lip`?.013:e.key===`sail`?.006:e.key===`wedge`?-.009:0)*p*(1-g(.221,.337,l))+Math.min(.0027,Math.abs(r)*.108)*f*u,v=p*(1-.79*m);return{x:r*h,z:i*h,y:_*(1-m),rx:a*v,ry:r*h*3,rz:o*v,pinned:m}}var w=64,T=e=>e&63;function*E(e,t,n,r){let i=t,a=Float32Array.from({length:i**3},()=>r()-.5),o=new Int32Array(w),s=new Int32Array(w),c=new Float32Array(w);for(let e=0;e<w;e++){let t=e*i/w,n=Math.floor(t),r=t-n;o[e]=n,s[e]=(n+1)%i,c[e]=r*r*(3-2*r)}for(let t=0,r=0;t<w;t++){t&15||(yield);for(let l=0;l<w;l++){let u=i*(o[l]+i*o[t]),d=i*(s[l]+i*o[t]),f=i*(o[l]+i*s[t]),p=i*(s[l]+i*s[t]),m=c[l],h=c[t];for(let t=0;t<w;t++,r++){let i=o[t],l=s[t],g=c[t],_=(a[u+i]+(a[u+l]-a[u+i])*g)*(1-m)+(a[d+i]+(a[d+l]-a[d+i])*g)*m,v=(a[f+i]+(a[f+l]-a[f+i])*g)*(1-m)+(a[p+i]+(a[p+l]-a[p+i])*g)*m;e[r]+=n*(_+(v-_)*h)}}}}function*D(e){let t=_(e),n=w**3,r=new Uint8Array(n*4),i=new Float32Array(n),a=new Float32Array(n),o=new Float32Array(n);for(let[e,n]of[[4,1],[8,.5],[16,.25],[32,.12]])yield*E(i,e,n,t);for(let[e,n]of[[8,.7],[16,1],[32,.8]])yield*E(a,e,n,t);for(let[e,n]of[[5,1.5],[11,.8],[21,.3]])yield*E(o,e,n,t);let s=w/4,c=[];for(let e=0;e<64;e++)c.push([(e%4+.1+.8*t())*s,((e/4|0)%4+.1+.8*t())*s,((e/16|0)+.1+.8*t())*s]);let l=new Float32Array(n);yield;for(let e=0;e<420;e++){e%84==83&&(yield);let n=t()*w,r=t()*w,i=t()*w,a=.7+1.5*t()**4,o=Math.ceil(a+1);for(let e=-o;e<=o;e++)for(let t=-o;t<=o;t++)for(let s=-o;s<=o;s++){let o=Math.floor(n)+s,c=Math.floor(r)+t,u=Math.floor(i)+e,d=Math.hypot(o-n,c-r,u-i),f=T(o)+w*(T(c)+w*T(u));l[f]=Math.max(l[f],Math.min(1,Math.max(0,a+.5-d)))}}let u=new Float64Array(81);for(let e=0,t=0;e<w;e++){yield;for(let d=0;d<w;d++)for(let f=0;f<w;f++,t++){if(!(f%s)){let t=f/s|0,n=d/s|0,r=e/s|0;for(let e=0;e<27;e++){let i=t+e%3-1,a=n+(e/3|0)%3-1,o=r+(e/9|0)-1,s=c[(i+4)%4+4*((a+4)%4+4*((o+4)%4))];u[3*e]=s[0]+(i<0?-64:i>=4?w:0),u[3*e+1]=s[1]+(a<0?-64:a>=4?w:0),u[3*e+2]=s[2]+(o<0?-64:o>=4?w:0)}}let p=f+2.4*o[t],m=d+2.4*o[(t+7919)%n],h=e+2.4*o[(t+104729)%n],g=1e9,_=1e9,v=0,y=0;for(let e=0;e<81;e+=3){let t=u[e]-p,n=u[e+1]-m,r=u[e+2]-h,i=t*t+n*n+r*r;i<g?(_=g,y=v,g=i,v=e):i<_&&(_=i,y=e)}let b=(_-g)/(2*Math.hypot(u[v]-u[y],u[v+1]-u[y+1],u[v+2]-u[y+2])),x=4*t,S=e=>Math.max(0,Math.min(255,Math.round(e)));r[x]=S(127.5+190*i[t]),r[x+1]=S(b*42),r[x+2]=S(255*l[t]),r[x+3]=S(127.5+165*a[t])}}return r}var O=new Map;async function ee(e){let t=O.get(e);return t||O.set(e,t={map:null,users:0,job:p(D(e)).then(e=>{let n=new o(e,w,w,w);return n.wrapS=n.wrapT=n.wrapR=c,n.minFilter=n.magFilter=r,n.generateMipmaps=!1,n.name=`Ice · cracks, air and cloud`,n.needsUpdate=!0,t.map=n})}),t.users++,t.job}function te(e){let t=O.get(e);t&&!--t.users&&(t.map.dispose(),O.delete(e))}var ne=`
fn iceRead(q:vec3f,lod:f32,TEX(field))->vec4f{
  return mix(SAMPLE(field,q,0.),vec4f(.5,.36,.03,.5),smoothstep(-.4,1.7,lod));
}`,k=e=>{let n=t(e.replace(/READ\(/g,`iceRead(`).replace(/@/g,`TEXARG(field)`));return{wgsl:n.wgsl.replaceAll(`texture_2d<f32>`,`texture_3d<f32>`),glsl:n.glsl.replaceAll(`sampler2D`,`sampler3D`)}},A={mask:k(`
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
}`),inside:k(`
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
}`),bend:k(`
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
}`),body:k(`
fn iceBody(body:vec4f,mask:vec4f,inner:vec4f,absorb:vec3f,ribs:vec4f,face:f32)->vec3f{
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
  return mix(col,vec3f(.885,.925,.965)*(.93+.12*inner.w),mask.x);
}`),glow:k(`
fn iceGlow(mask:vec4f,inner:vec4f,absorb:vec3f,ribs:vec4f,face:f32)->vec3f{
  // A clear rod is a lens: the light behind it gathers near the outline.
  let core:f32=clamp(face,0.,1.);
  let lens:f32=mix(1.,.16+.95*pow(1.-core,1.5)+.5*inner.x,ribs.z);
  let open:f32=(1.-.86*mask.x)*(1.-.35*mask.y);
  return exp(-absorb*(mask.w*.8+.02))*(open*lens*(.4+.6*inner.z)*(1.-.3*inner.x)*(.35+.65*exp(-mask.w*1.6)));
}`),rough:k(`
fn iceRough(mask:vec4f,inner:vec4f,foot:f32)->f32{
  let bare:f32=.1+.12*inner.w+.36*mask.y+.18*inner.x+min(.12,foot*2.);
  return clamp(mix(mix(bare,.05,mask.z),.94,mask.x),.04,1.);
}`),coat:k(`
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
}`),leak:k(`
fn iceLeak(n:vec3f,v:vec3f,l:vec3f)->f32{
  let wrap:f32=clamp(.42-.58*dot(n,l),0.,1.);
  let through:f32=clamp(-dot(v,normalize(l+n*.28)),0.,1.);
  return .34*wrap*wrap+.18*wrap+.95*pow(through,5.);
}`),sheen:k(`
fn iceSheen(n:vec3f,v:vec3f,up:vec3f,rough:f32)->f32{
  let r:vec3f=reflect(-v,n);
  let f:f32=.035+.965*pow(1.-clamp(dot(n,v),0.,1.),5.);
  return f*(1.-.85*rough)*(.5+.9*smoothstep(-.25,.35,dot(r,up)));
}`)},re=Object.keys(A),ie=k(ne),ae={mask:1,inside:1,bend:1,coat:1},j=(e,t,n)=>Number.isFinite(e)&&e>=t&&e<=n;async function oe({renderer:e,seed:t=6138,tint:n=[.1,.5,.8],snow:r=0,frost:o=.15,bubbles:s=.5,cracks:c=.5,thickness:l=.35,depth:d=.35,scale:f=1,sky:p=1,leak:m=.5,ribs:h=0,ribSpacing:g=.01,clarity:_=0,stretch:v=1,side:y=0,deform:b=null,film:x=null}={}){if(!Number.isFinite(t))throw RangeError(`Invalid ice seed`);if(![r,o,s,c].every(e=>j(e,0,1)))throw RangeError(`Ice amounts run from 0 to 1`);if(![l,d,f].every(e=>j(e,1e-4,1e4))||!j(p,0,10)||!j(m,0,1)||!j(h,0,1)||!j(_,0,1)||!j(g,1e-4,1e3)||!j(v,.05,20))throw RangeError(`Invalid ice measure`);let S=n?.isColor||typeof n==`string`||typeof n==`number`?new u(n).toArray():n;if(!Array.isArray(S)||S.length!==3||!S.every(e=>j(e,0,1)))throw RangeError(`Expected an ice tint`);let C=!!e?.isWebGPURenderer,w=await ee(t),T={amount:{value:new a(r,o,s,l)},shape:{value:new a(f,c,p,m)},ribs:{value:new a(h,g,_,0)},absorb:{value:new i(...S.map(e=>-Math.log(Math.max(.002,e))/d))},field:{value:w},...x?{coat:{value:x}}:null,...b?.uniforms},E=C?await de(T,b,x,v):le(T,b,x,v);E.name=`Solid ice`,E.side=y,x&&Object.assign(E,{transparent:!0,depthWrite:!1,blending:5,blendSrc:201,blendDst:205,fog:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),E.userData.uniforms=T;let D=!0;return E.addEventListener(`dispose`,()=>{D&&(D=!1,te(t),E.userData.depth?.dispose(),E.userData.distance?.dispose())}),E}function se(e,t=e.material){return e.material=t,t.userData.depth&&(e.customDepthMaterial=t.userData.depth,e.customDistanceMaterial=t.userData.distance),e}var ce=e=>[...Object.keys(e.attributes??{}),...Object.keys(e.uniforms??{})];function M(e){let t=[...Object.entries(e.attributes??{}),...Object.entries(e.types??{})].map(([e,t])=>`,`+e+`:`+t).join(``);return e.code.replaceAll(`$ARGS`,`p:vec3f,n:vec3f`+t).replaceAll(`$PASS`,`p,n`+ce(e).map(e=>`,`+e).join(``))}function le(r,i,a,o){let s={f32:`float`,vec2f:`vec2`,vec3f:`vec3`,vec4f:`vec4`},c=``,u=``;if(i){for(let[e,t]of Object.entries(i.attributes??{}))c+=`attribute ${s[t]} ${e};\n`;for(let[e,t]of Object.entries(i.types??{}))c+=`uniform ${s[t]} ${e};\n`;c+=t(M(i)).glsl+`
`,u=`(position,normal`+ce(i).map(e=>`,`+e).join(``)+`)`}let p=i?`vec3 transformed=icePlace${u};`:`#include <begin_vertex>`,m=`varying vec3 iceP;varying vec3 iceX;varying vec3 iceY;varying vec4 iceD;
`,h=new d({color:16777215,roughness:.2,metalness:0});h.onBeforeCompile=t=>{Object.assign(t.uniforms,r),t.vertexShader=m+(i?``:`attribute vec4 ice;
`)+c+t.vertexShader.replace(`#include <beginnormal_vertex>`,i?`vec3 objectNormal=iceFacing${u};`:`#include <beginnormal_vertex>`).replace(`#include <begin_vertex>`,p).replace(`#include <project_vertex>`,`#include <project_vertex>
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
  `+(i?`iceD=iceMatter${u};`:`iceD=ice==vec4(0.,0.,0.,1.)?vec4(0.):ice;`)),t.fragmentShader=m+(a?`uniform vec4 coat;`:``)+`uniform vec4 amount,shape,ribs;uniform vec3 absorb;uniform highp sampler3D field;
`+t.fragmentShader.replace(`#include <lights_physical_pars_fragment>`,`#include <lights_physical_pars_fragment>
`+[ie.glsl,...re.map(e=>A[e].glsl)].join(`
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
  vec3 iceN=normalize(normal+iceXn*iceB.x+iceYn*iceB.y+iceZn*iceB.z);
  vec3 iceR=refract(-iceV,normalize(mix(normal,iceN,.45)),.763);
  vec4 iceI=iceInside(iceS,iceM,iceP,vec3(dot(iceR,iceXn),dot(iceR,iceYn),dot(iceR,iceZn)),dot(iceR,iceUp),iceFoot,amount,shape,field);
  normal=iceN;
  diffuseColor.rgb*=iceBody(iceS,iceM,iceI,absorb,ribs,dot(normal,iceV));
  roughnessFactor=iceRough(iceM,iceI,iceFoot);
  iceThrough=iceGlow(iceM,iceI,absorb,ribs,dot(normal,iceV));`+(a?`
  diffuseColor.rgb*=iceC.y;iceThrough*=iceC.y;diffuseColor.a=iceC.w;`:``)).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>`+(a?`
  gl_FragColor.rgb*=iceC.x;`:``)).replace(`#include <lights_fragment_begin>`,e.lights_fragment_begin.replace(/(get(Point|Spot|Directional)LightInfo\([^;]*;)/g,`$1
		iceOpen = directLight.color;`).replace(/(get(?:Point|Spot)LightInfo[\s\S]*?)(RE_Direct\()/g,`$1iceOpen = directLight.color;
		$2`)).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
  #ifndef USE_ENVMAP
  reflectedLight.indirectSpecular+=irradiance*RECIPROCAL_PI*shape.z*iceSheen(normal,iceV,iceUp,roughnessFactor);
  #endif`)};let g=`wateryjs-ice`+(a?`-film`:``)+(o===1?``:`-`+o)+(i?M(i):``);if(h.customProgramCacheKey=()=>g,i){let e=e=>(e.onBeforeCompile=e=>{Object.assign(e.uniforms,r),e.vertexShader=c+e.vertexShader.replace(`#include <begin_vertex>`,p)},e.customProgramCacheKey=()=>g,e);h.userData.depth=e(new n({depthPacking:f})),h.userData.distance=e(new l)}return h}var N=new WeakMap;function ue(e,t,n){let r=N.get(e);if(!r){let n=new s(e.array,16,1);Object.defineProperty(n,"version",{get:()=>e.version}),N.set(e,r=[0,4,8].map(e=>t(n,`vec4`,16,e)))}return n(...r.map(e=>e.xyz))}async function de(e,n,r,i){let a=await m(()=>import(`./three.tsl-BaY8kUiE.js`),__vite__mapDeps([0,1,2,3]),import.meta.url),{MeshStandardNodeMaterial:o,PhysicalLightingModel:s}=await m(async()=>{let{MeshStandardNodeMaterial:e,PhysicalLightingModel:t}=await import(`./three.webgpu-H5aKrF68.js`);return{MeshStandardNodeMaterial:e,PhysicalLightingModel:t}},__vite__mapDeps([4,3,2]),import.meta.url),{Fn:c,attribute:l,buffer:u,drawIndex:d,instancedBufferAttribute:f,int:p,ivec2:h,textureLoad:g,textureSize:_,cameraViewMatrix:v,dFdx:y,dFdy:b,fract:x,float:S,instanceIndex:C,mat3:w,mix:T,modelViewMatrix:E,normalLocal:D,normalView:O,normalViewGeometry:ee,positionGeometry:te,positionLocal:ne,positionViewDirection:k,normalGeometry:j,output:oe,refract:se,roughness:ce,sampler:le,texture3D:N,transformNormalToView:de,uniform:fe,varying:P,vec3:pe,vec4:F,wgslFn:I}=a,me=I(ie.wgsl),L=Object.fromEntries(re.map(e=>[e,I(A[e].wgsl,ae[e]?[me]:[])])),[he,R,z,ge]=[`amount`,`shape`,`ribs`,`absorb`].map(t=>fe(e[t].value)),_e=N(e.field.value),B=[_e,le(_e)],V=null,ve=null,ye=null;if(n){let r=[te,j,...Object.entries(n.attributes??{}).map(([e,t])=>l(e,t.replace(`f32`,`float`).replace(/f$/,``))),...Object.keys(n.uniforms??{}).map(t=>{let n=e[t],r=fe(n.value);return typeof n.value==`number`?r.onObjectUpdate(()=>n.value):r})],i=M(n).split(/(?=\bfn\s)/).filter(e=>/^fn\s/.test(e)),a=e=>e.match(/^fn\s+(\w+)/)[1],o=i.filter(e=>![`icePlace`,`iceFacing`,`iceMatter`].includes(a(e))).map(e=>I(t(e).wgsl)),s=e=>I(t(i.find(t=>a(t)===e)).wgsl,o)(...r);V=s(`icePlace`),ve=s(`iceFacing`),ye=s(`iceMatter`)}let be=c(e=>{let{object:t}=e,n=w(E);if(t.isBatchedMesh){let r=(e,t)=>{let n=p(_(g(e),0).x);return g(e,h(t.mod(n),t.div(n)))},i=p(r(t._indirectTexture,p(e.getDrawIndex()===null?C:d)).x).mul(4);return n.mul(w(...[0,1,2].map(e=>r(t._matricesTexture,i.add(e)).xyz)))}if(t.isInstancedMesh){let{instanceMatrix:r}=t;return r.count*64<=e.getUniformBufferLimit()?n.mul(w(u(r.array,`mat4`,r.count).element(C))):n.mul(ue(r,f,w))}return n}),H=e=>be().element(e),xe=P(H(0).normalize(),`iceX`).normalize(),U=P(H(1).normalize(),`iceY`).normalize(),Se=xe.cross(U),W=P(c(({object:e})=>{let t=e.isBatchedMesh||e.isInstancedMesh,r=(n?V:t?te:ne).mul(pe(H(0).length(),H(1).length().div(i),H(2).length()));return e.isInstancedMesh?r.add(x(S(C).mul(pe(.618,.755,.57))).mul(7)):r})(),`iceP`),Ce=n?P(ye,`iceD`):c(({geometry:e})=>e.hasAttribute(`ice`)?l(`ice`,`vec4`):F(0))(),we=v.mul(F(0,1,0,0)).xyz,G=k,K=n?P(de(ve),`iceN`).normalize():ee,q=y(W).length().max(b(W).length()),J=r?L.coat(Ce,W,q,fe(e.coat.value),R,...B):null,Te=J?F(J.z,Ce.yzw):Ce,Y=L.mask(Te,K.dot(we),K.dot(G),W,q,he,R,...B),X=L.bend(Y,W,q,R,z,...B),Z=K.add(xe.mul(X.x),U.mul(X.y),Se.mul(X.z)).normalize(),Q=se(G.negate(),T(K,Z,.45).normalize(),.763),Ee=L.inside(Te,Y,W,pe(Q.dot(xe),Q.dot(U),Q.dot(Se)),Q.dot(we),q,he,R,...B),De=J?J.y:S(1),Oe=L.glow(Y,Ee,ge,z,Z.dot(G)).mul(De);class ke extends s{direct(e,t){super.direct(e,t);let{lightNode:n,lightDirection:r,lightColor:i,reflectedLight:a}=e,o=n?.light?.isDirectionalLight&&n.baseColorNode||i;a.directDiffuse.addAssign(T(i,o,R.w).mul(Oe,L.leak(O,G,r),1/Math.PI))}indirect(e){if(super.indirect(e),e.environmentNode||e.material.envNode||e.material.envMap)return;let{irradiance:t,reflectedLight:n}=e.context;n.indirectSpecular.addAssign(t.mul(R.z,L.sheen(O,G,we,ce),1/Math.PI))}}class Ae extends o{static get type(){return`IceNodeMaterial`}setupLightingModel(){return new ke}}let $=new Ae;return n&&($.positionNode=V),$.normalNode=Z,$.colorNode=L.body(Te,Y,Ee,ge,z,Z.dot(G)).mul(De),J&&($.opacityNode=J.w,$.outputNode=F(oe.rgb.mul(J.x),oe.a)),$.roughnessNode=L.rough(Y,Ee,q),$.metalnessNode=S(0),$}export{S as a,C as c,v as i,M as n,g as o,se as r,_ as s,oe as t};