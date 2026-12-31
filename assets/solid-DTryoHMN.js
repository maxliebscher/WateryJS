const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.tsl-BaY8kUiE.js","./three.tsl-DNG-aDn0.js","./three.webgpu-JlT9n-Db.js","./three.core-BkCwB-2w.js","./three.webgpu-H5aKrF68.js"])))=>i.map(i=>d[i]);
import{t as e}from"./three.module-Bs83duHW.js";import{n as t,r as n}from"./dialect-D4WnydBN.js";import{i as r}from"./fracture-CtfBifE0.js";import{$r as i,Dr as a,Fs as o,Is as s,Mt as c,Ps as l,Pt as u,Ts as d,Wn as f,ba as p,do as m,ei as h,et as g,jr as _,oi as v,ya as y}from"./three.core-BkCwB-2w.js";import{n as b}from"./random-ZP7eHowM.js";import{i as x,r as S}from"./slices-BmrQZT8j.js";import{t as C}from"./preload-helper-HclGiUj8.js";var w=e=>e<0?0:e>1?1:e,T=(e,t)=>(e%t+t)%t;function*E(e,{nx:t,ny:n,gain:r,lean:i,steep:a,tall:o,salt:s,mask:c}){let l=t*n,u=e=>Float32Array.from({length:l},(t,n)=>b(s,n,e)),d=u(1),f=u(2),p=u(3).map(e=>e*e),m=u(4),h=u(5),g=u(6).map(e=>.16+.36*e*e),_=u(7),v=u(8),y=_.map(e=>Math.cos(2*(e-.5))),x=_.map(e=>Math.sin(2*(e-.5)));for(let s=0,l=0;s<512;s++){s&15||(yield);let u=s/512*n,_=Math.floor(u);for(let s=0;s<512;s++,l++){let b=s/512*t,S=Math.floor(b),C=-.35;for(let e=-1;e<=1;e++)for(let r=-1;r<=1;r++){let s=T(_+e,n)*t+T(S+r,t),c=b-S-r-.2-.6*d[s],l=u-_-e-.2-.6*f[s],w=c*y[s]-l*x[s],E=(c*x[s]+l*y[s])/o,D=Math.abs(w+.45*(v[s]-.5)*E),O=Math.max(D,Math.abs(E),(.5+.12*m[s])*(D+Math.abs(E)))-g[s],k=p[s]+i*((m[s]-.5)*c+(h[s]-.3)*l)-a*Math.max(0,O);k>C&&(C=k)}e[l]+=r*(c?c[l]:1)*C}}}function*D(e,t){let n=new Float32Array(262144);for(let r=0,i=0;r<512;r++){r&63||(yield);let a=r/512*e,o=Math.floor(a),s=a-o,c=s*s*(3-2*s);for(let r=0;r<512;r++){let a=r/512*e,s=Math.floor(a),l=a-s,u=l*l*(3-2*l),d=(n,r)=>b(t,T(n,e),T(r,e));n[i++]=(d(s,o)*(1-u)+d(s+1,o)*u)*(1-c)+(d(s,o+1)*(1-u)+d(s+1,o+1)*u)*c}}return n}function O(e,t){let n=2*t+1,r=e,i=new Float32Array(262144);for(let[e,a]of[[1,512],[512,1],[1,512],[512,1]]){let o=new Float32Array(262144);for(let i=0;i<512;i++){let s=i*a,c=0;for(let n=-t;n<=t;n++)c+=r[s+T(n,512)*e];for(let i=0;i<512;i++)o[s+i*e]=c/n,c+=r[s+T(i+t+1,512)*e]-r[s+T(i-t,512)*e]}r=i=o}return i}function*k(e,t=3){let n=new Float32Array(262144),r=(e>>>0)%65521,i=(yield*D(4,r+5)).map(e=>.14+1*w((e-.43)*3.4));yield*E(n,{nx:3,ny:2,gain:.06,lean:1.1,steep:5,tall:1.05,salt:r+11}),yield*E(n,{nx:8,ny:6,gain:.05,lean:2.1,steep:5,tall:1.25,salt:r+23,mask:i}),yield*E(n,{nx:23,ny:17,gain:.019,lean:2.6,steep:5,tall:1.1,salt:r+37,mask:i});for(let e=0;e<t;e++){let t=b(r,e,71)*512,i=b(r,e,72)*512,a=512*(.25+.5*b(r,e,73)),o=.3*(b(r,e,74)-.5);for(let s=0,c=t,l=o;s<a;s++){s%23||(l=o+.5*(b(r+e,s,75)-.5)),c+=l;let t=1.7*Math.min(1,s/60,(a-s)/60);for(let e=-4;e<=4;e++)n[T(Math.round(i-s),512)*512+T(Math.floor(c)+e,512)]-=.035*w(t-Math.abs(e-(c-Math.floor(c))))}}let a=O(n,7);yield;let o=O(n,30);yield;let s=new Uint8Array(1048576),c=e=>Math.round(255*w(e));for(let e=0,t=0;e<512;e++)for(let r=0;r<512;r++,t++){let i=(n[e*512+(r+1&511)]-n[e*512+(r-1&511)])*512/2,l=(n[(e+1&511)*512+r]-n[(e-1&511)*512+r])*512/2,u=Math.hypot(i,l),d=u>2.94?2.94/u:1;s[4*t]=c(.5+.5*i*d/3),s[4*t+1]=c(.5+.5*l*d/3),s[4*t+2]=c(.3+n[t]*5),s[4*t+3]=c(.72+(n[t]-a[t])*20+(n[t]-o[t])*7)}return s}async function ee(e=6138,{sliced:t=!0,splits:n=3}={}){let r=t?await S(k(e,n),`relief ${e} ${n}`):x(k(e,n)),i=new u(r,512,512,p,d);return i.wrapS=i.wrapT=m,i.magFilter=a,i.minFilter=_,i.generateMipmaps=!0,i.name=`Broken ice`,i.needsUpdate=!0,i}new l;var A=`
fn iceGap(uv:vec2f,at:vec3f,range:vec4f,way:vec4f,DEPTH)->f32{
  let d:f32=FETCH(uv);
  let ndc:f32=mix(2.*d-1.,d,way.z);
  let z:f32=(range.y-ndc*range.w)/(ndc*range.z-range.x);
  return (at.z-z)*mix(1.,length(at)/max(.0001,-at.z),-range.z);
}
fn iceAim(at:vec3f,lens:vec4f,range:vec4f)->vec2f{
  let w:f32=range.z*at.z+range.w;
  return clamp(vec2f(.5)+.5*(lens.xy*at.xy+lens.zw*at.z)/w,vec2f(.0005),vec2f(.9995));
}
fn iceSeen(at:vec3f,ray:vec3f,mask:vec4f,inner:vec4f,absorb:vec3f,lens:vec4f,range:vec4f,way:vec4f,COLOR,DEPTH)->vec4f{
  if(way.y<.5){return vec4f(0.);}
  let clear:f32=(1.-mask.x)*(1.-.7*mask.y)*(1.-.8*clamp(inner.x+.5*inner.y,0.,1.));
  if(clear<.004){return vec4f(0.);}
  // The straight line tells how deep the body lies, the bent one where it shows.
  let first:f32=clamp(iceGap(iceAim(at,lens,range),at,range,way,DEPTHARG),0.,2.*way.x);
  let spot:vec2f=iceAim(at+ray*first,lens,range);
  // Cloud in the ice spreads the picture with depth.
  let w:f32=abs(range.z*at.z+range.w);
  let blur:f32=first*(.012+.1*mask.y+.03*inner.w);
  let reach:vec2f=.5*lens.xy*blur/w;
  let lod:f32=log2(max(1.,.7*reach.y*WIDE));
  var sum:vec4f=vec4f(0.);
  for(var i:i32=0;i<9;i=i+1){
    let k:f32=f32(i);
    let uv:vec2f=clamp(spot+reach*sqrt(k/8.)*vec2f(cos(2.4*k),sin(2.4*k)),vec2f(.0005),vec2f(.9995));
    let gap:f32=iceGap(uv,at,range,way,DEPTHARG);
    let part:f32=step(0.,gap)*exp(-max(0.,gap)/way.x);
    sum=sum+vec4f(min(SEE(uv,lod),vec3f(64.))*exp(-absorb*max(0.,gap))*part,part);
  }
  return sum*(clear/9.);
}`,j=(e=>e.split(/(?=\bfn\s)/).filter(e=>/^fn\s/.test(e)))(A.replaceAll(`DEPTHARG`,`deep`).replaceAll(`DEPTH`,`deep:texture_depth_2d`).replaceAll(`COLOR`,`color:texture_2d<f32>,color_s:sampler`).replace(`FETCH(uv)`,`textureLoad(deep,vec2i(vec2f(uv.x,1.-uv.y)*vec2f(textureDimensions(deep))),0)`).replace(`SEE(uv,lod)`,`textureSampleLevel(color,color_s,vec2f(uv.x,1.-uv.y),lod).rgb`).replace(`WIDE`,`f32(textureDimensions(deep).y)`)),te=A.replaceAll(`DEPTHARG`,`deep`).replaceAll(`DEPTH`,`highp sampler2D deep`).replaceAll(`COLOR`,`sampler2D color`).replace(`FETCH(uv)`,`texelFetch(deep,ivec2(uv*vec2f(textureSize(deep,0))),0).x`).replace(`SEE(uv,lod)`,`textureLod(color,uv,lod).rgb`).replace(`WIDE`,`float(textureSize(deep,0).y)`),M=64,ne=e=>e&63;function*re(e,t,n,r){let i=t,a=Float32Array.from({length:i**3},()=>r()-.5),o=new Int32Array(M),s=new Int32Array(M),c=new Float32Array(M);for(let e=0;e<M;e++){let t=e*i/M,n=Math.floor(t),r=t-n;o[e]=n,s[e]=(n+1)%i,c[e]=r*r*(3-2*r)}for(let t=0,r=0;t<M;t++){t&15||(yield);for(let l=0;l<M;l++){let u=i*(o[l]+i*o[t]),d=i*(s[l]+i*o[t]),f=i*(o[l]+i*s[t]),p=i*(s[l]+i*s[t]),m=c[l],h=c[t];for(let t=0;t<M;t++,r++){let i=o[t],l=s[t],g=c[t],_=(a[u+i]+(a[u+l]-a[u+i])*g)*(1-m)+(a[d+i]+(a[d+l]-a[d+i])*g)*m,v=(a[f+i]+(a[f+l]-a[f+i])*g)*(1-m)+(a[p+i]+(a[p+l]-a[p+i])*g)*m;e[r]+=n*(_+(v-_)*h)}}}}function*ie(e){let t=r(e),n=M**3,i=new Uint8Array(n*4),a=new Float32Array(n),o=new Float32Array(n),s=new Float32Array(n);for(let[e,n]of[[4,1],[8,.5],[16,.25],[32,.12]])yield*re(a,e,n,t);for(let[e,n]of[[8,.7],[16,1],[32,.8]])yield*re(o,e,n,t);for(let[e,n]of[[5,1.5],[11,.8],[21,.3]])yield*re(s,e,n,t);let c=M/4,l=[];for(let e=0;e<64;e++)l.push([(e%4+.1+.8*t())*c,((e/4|0)%4+.1+.8*t())*c,((e/16|0)+.1+.8*t())*c]);let u=new Float32Array(n);yield;for(let e=0;e<420;e++){e%84==83&&(yield);let n=t()*M,r=t()*M,i=t()*M,a=.7+1.5*t()**4,o=Math.ceil(a+1);for(let e=-o;e<=o;e++)for(let t=-o;t<=o;t++)for(let s=-o;s<=o;s++){let o=Math.floor(n)+s,c=Math.floor(r)+t,l=Math.floor(i)+e,d=Math.hypot(o-n,c-r,l-i),f=ne(o)+M*(ne(c)+M*ne(l));u[f]=Math.max(u[f],Math.min(1,Math.max(0,a+.5-d)))}}let d=new Float64Array(81);for(let e=0,t=0;e<M;e++){yield;for(let r=0;r<M;r++)for(let f=0;f<M;f++,t++){if(!(f%c)){let t=f/c|0,n=r/c|0,i=e/c|0;for(let e=0;e<27;e++){let r=t+e%3-1,a=n+(e/3|0)%3-1,o=i+(e/9|0)-1,s=l[(r+4)%4+4*((a+4)%4+4*((o+4)%4))];d[3*e]=s[0]+(r<0?-64:r>=4?M:0),d[3*e+1]=s[1]+(a<0?-64:a>=4?M:0),d[3*e+2]=s[2]+(o<0?-64:o>=4?M:0)}}let p=f+2.4*s[t],m=r+2.4*s[(t+7919)%n],h=e+2.4*s[(t+104729)%n],g=1e9,_=1e9,v=0,y=0;for(let e=0;e<81;e+=3){let t=d[e]-p,n=d[e+1]-m,r=d[e+2]-h,i=t*t+n*n+r*r;i<g?(_=g,y=v,g=i,v=e):i<_&&(_=i,y=e)}let b=(_-g)/(2*Math.hypot(d[v]-d[y],d[v+1]-d[y+1],d[v+2]-d[y+2])),x=4*t,S=e=>Math.max(0,Math.min(255,Math.round(e)));i[x]=S(127.5+190*a[t]),i[x+1]=S(b*42),i[x+2]=S(255*u[t]),i[x+3]=S(127.5+165*o[t])}}return i}var N=new Map;async function ae(e){let t=N.get(e);return t||N.set(e,t={map:null,users:0,job:S(ie(e),`ice volume `+e).then(e=>{let n=new c(e,M,M,M);return n.wrapS=n.wrapT=n.wrapR=m,n.minFilter=n.magFilter=a,n.generateMipmaps=!1,n.name=`Ice · cracks, air and cloud`,n.needsUpdate=!0,t.map=n})}),t.users++,t.job}function oe(e){let t=N.get(e);t&&!--t.users&&(t.map.dispose(),N.delete(e))}var se=`
fn iceRead(q:vec3f,lod:f32,TEX(field))->vec4f{
  return mix(SAMPLE(field,q,0.),vec4f(.5,.36,.03,.5),smoothstep(-.4,1.7,lod));
}`,P=e=>{let n=t(e.replace(/READ\(/g,`iceRead(`).replace(/@/g,`TEXARG(field)`));return{wgsl:n.wgsl.replaceAll(`texture_2d<f32>`,`texture_3d<f32>`),glsl:n.glsl.replaceAll(`sampler2D`,`sampler3D`)}},ce={mask:P(`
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
}`),pack:P(`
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
}`),cragBody:P(`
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
}`),inside:P(`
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
}`),bend:P(`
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
}`),body:P(`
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
}`),glow:P(`
fn iceGlow(mask:vec4f,inner:vec4f,absorb:vec3f,ribs:vec4f,face:f32)->vec3f{
  // A clear rod is a lens: the light behind it gathers near the outline.
  let core:f32=clamp(face,0.,1.);
  let lens:f32=mix(1.,.16+.95*pow(1.-core,1.5)+.5*inner.x,ribs.z);
  let open:f32=(1.-.86*mask.x)*(1.-.35*mask.y);
  return exp(-absorb*(mask.w*.8+.02))*(open*lens*(.4+.6*inner.z)*(1.-.3*inner.x)*(.35+.65*exp(-mask.w*1.6)));
}`),rough:P(`
fn iceRough(mask:vec4f,inner:vec4f,pack:vec4f,foot:f32)->f32{
  let bare:f32=.1+.12*inner.w+.36*mask.y+.18*inner.x+min(.12,foot*2.);
  let snow:f32=mix(.94-.5*max(0.,.5-pack.z),.22,pack.w);
  return clamp(mix(mix(bare,.05,mask.z),snow,mask.x),.04,1.);
}`),coat:P(`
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
}`),leak:P(`
fn iceLeak(n:vec3f,v:vec3f,l:vec3f)->f32{
  let wrap:f32=clamp(.42-.58*dot(n,l),0.,1.);
  let through:f32=clamp(-dot(v,normalize(l+n*.28)),0.,1.);
  return .34*wrap*wrap+.18*wrap+.95*pow(through,5.);
}`),sheen:P(`
fn iceSheen(n:vec3f,v:vec3f,up:vec3f,rough:f32)->f32{
  let r:vec3f=reflect(-v,n);
  let f:f32=.035+.965*pow(1.-clamp(dot(n,v),0.,1.),5.);
  return f*(1.-.85*rough)*(.5+.9*smoothstep(-.25,.35,dot(r,up)));
}`)},le=Object.keys(ce),ue=le.filter(e=>!e.startsWith(`crag`)),de=P(se),fe={mask:1,pack:1,inside:1,bend:1,coat:1},F=(e,t,n)=>Number.isFinite(e)&&e>=t&&e<=n;async function pe({renderer:e,seed:t=6138,tint:n=[.1,.5,.8],snow:r=0,frost:i=.15,bubbles:a=.5,cracks:c=.5,thickness:l=.35,depth:u=.35,scale:d=1,sky:f=1,leak:p=.5,ribs:m=0,ribSpacing:h=.01,clarity:_=0,stretch:v=1,wind:y=null,crag:b=0,within:x=null,side:S=0,deform:C=null,film:w=null}={}){if(!Number.isFinite(t))throw RangeError(`Invalid ice seed`);if(![r,i,a,c].every(e=>F(e,0,1)))throw RangeError(`Ice amounts run from 0 to 1`);if(![l,u,d].every(e=>F(e,1e-4,1e4))||!F(f,0,10)||!F(p,0,1)||!F(m,0,1)||!F(_,0,1)||!F(h,1e-4,1e3)||!F(v,.05,20)||!F(b,0,1e4))throw RangeError(`Invalid ice measure`);if(y&&!(y.length===2&&y.every(e=>F(e,-1,1))))throw RangeError(`Expected a wind over the snow`);if(x&&!x.uniforms?.seenWay)throw TypeError(`Expected a view from createIceView()`);let T=Math.min(1,Math.hypot(...y??[0,0])),E=n?.isColor||typeof n==`string`||typeof n==`number`?new g(n).toArray():n;if(!Array.isArray(E)||E.length!==3||!E.every(e=>F(e,0,1)))throw RangeError(`Expected an ice tint`);let D=!!e?.isWebGPURenderer,O=await ae(t),k=b?await ee(t):null,A={amount:{value:new s(r,i,a,l)},shape:{value:new s(d,c,f,p)},ribs:{value:new s(m,h,_,0)},crust:{value:T?new s(y[0]/Math.hypot(...y),y[1]/Math.hypot(...y),T,b):new s(1,0,0,b)},absorb:{value:new o(...E.map(e=>-Math.log(Math.max(.002,e))/u))},field:{value:O},...k?{relief:{value:k}}:null,...w?{coat:{value:w}}:null,...x?.uniforms,...C?.uniforms},j=D?await R(A,C,w,v,x):I(A,C,w,v);j.name=`Solid ice`,j.side=S,w&&Object.assign(j,{transparent:!0,depthWrite:!1,blending:5,blendSrc:201,blendDst:205,fog:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),j.userData.uniforms=A;let te=!0;return j.addEventListener(`dispose`,()=>{te&&(te=!1,oe(t),k?.dispose(),j.userData.depth?.dispose(),j.userData.distance?.dispose())}),j}function me(e,t=e.material){return e.material=t,t.userData.depth&&(e.customDepthMaterial=t.userData.depth,e.customDistanceMaterial=t.userData.distance),e}var he=e=>[...Object.keys(e.attributes??{}),...Object.keys(e.uniforms??{})];function ge(e){let t=[...Object.entries(e.attributes??{}),...Object.entries(e.types??{})].map(([e,t])=>`,`+e+`:`+t).join(``);return e.code.replaceAll(`$ARGS`,`p:vec3f,n:vec3f`+t).replaceAll(`$PASS`,`p,n`+he(e).map(e=>`,`+e).join(``))}function I(r,a,o,s){let c={f32:`float`,vec2f:`vec2`,vec3f:`vec3`,vec4f:`vec4`},l=``,u=``;if(a){for(let[e,t]of Object.entries(a.attributes??{}))l+=`attribute ${c[t]} ${e};\n`;for(let[e,t]of Object.entries(a.types??{}))l+=`uniform ${c[t]} ${e};\n`;l+=t(ge(a)).glsl+`
`,u=`(position,normal`+he(a).map(e=>`,`+e).join(``)+`)`}let d=a?`vec3 transformed=icePlace${u};`:`#include <begin_vertex>`,f=`varying vec3 iceP;varying vec3 iceX;varying vec3 iceY;varying vec4 iceD;
`,p=new v({color:16777215,roughness:.2,metalness:0});p.onBeforeCompile=t=>{Object.assign(t.uniforms,r),t.vertexShader=f+(a?``:`attribute vec4 ice;
`)+l+t.vertexShader.replace(`#include <beginnormal_vertex>`,a?`vec3 objectNormal=iceFacing${u};`:`#include <beginnormal_vertex>`).replace(`#include <begin_vertex>`,d).replace(`#include <project_vertex>`,`#include <project_vertex>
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
  iceP=transformed*iceSize;`+(s===1?``:`iceP.y*=${(1/s).toFixed(5)};`)+`
  #ifdef USE_INSTANCING
  iceP+=fract(float(gl_InstanceID)*vec3(.618,.755,.57))*7.;
  #endif
  `+(a?`iceD=iceMatter${u};`:`iceD=ice==vec4(0.,0.,0.,1.)?vec4(0.):ice;`)),t.fragmentShader=f+(o?`uniform vec4 coat;`:``)+`uniform vec4 amount,shape,ribs,crust;uniform vec3 absorb;uniform highp sampler3D field;
`+(r.relief?`uniform sampler2D relief;
`:``)+(r.seenWay?`uniform vec4 seenLens,seenRange,seenWay;uniform sampler2D seenColor;uniform highp sampler2D seenDepth;
`:``)+t.fragmentShader.replace(`#include <lights_physical_pars_fragment>`,`#include <lights_physical_pars_fragment>
`+[de.glsl,...(r.relief?le:ue).map(e=>ce[e].glsl)].join(`
`)+(r.seenWay?n(te):``)+`
vec3 iceThrough,iceOpen;
void iceDirect(const in IncidentLight light,const in vec3 at,const in vec3 n,const in vec3 v,const in vec3 c,const in PhysicalMaterial m,inout ReflectedLight sum){
  RE_Direct_Physical(light,at,n,v,c,m,sum);
  sum.directDiffuse+=mix(light.color,iceOpen,shape.w)*iceThrough*iceLeak(n,v,light.direction)*RECIPROCAL_PI;
}
#undef RE_Direct
#define RE_Direct iceDirect
`).replace(`#include <normal_fragment_maps>`,(r.seenWay?`
  if(seenWay.y<-.5)discard;`:``)+`
  vec3 iceXn=normalize(iceX),iceYn=normalize(iceY),iceZn=cross(iceXn,iceYn);
  vec3 iceV=normalize(vViewPosition),iceUp=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
  float iceFoot=max(length(dFdx(iceP)),length(dFdy(iceP)));
  `+(o?`vec4 iceC=iceCoat(iceD,iceP,iceFoot,coat,shape,field);vec4 iceS=vec4(iceC.z,iceD.yzw);`:`vec4 iceS=iceD;`)+`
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
  diffuseColor.rgb*=iceCol;`+(o?`
  diffuseColor.rgb*=iceC.y;iceThrough*=iceC.y;diffuseColor.a=iceC.w;`:``)).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>`+(o?`
  gl_FragColor.rgb*=iceC.x;`:``)).replace(`#include <lights_fragment_begin>`,e.lights_fragment_begin.replace(/(get(Point|Spot|Directional)LightInfo\([^;]*;)/g,`$1
		iceOpen = directLight.color;`).replace(/(get(?:Point|Spot)LightInfo[\s\S]*?)(RE_Direct\()/g,`$1iceOpen = directLight.color;
		$2`)).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
  #ifndef USE_ENVMAP
  reflectedLight.indirectSpecular+=irradiance*RECIPROCAL_PI*shape.z*iceSheen(normal,iceV,iceUp,roughnessFactor);
  #endif`+(r.seenWay?`
  vec4 iceE=iceSeen(-vViewPosition,iceR,iceM,iceI,absorb,seenLens,seenRange,seenWay,seenColor,seenDepth);
  reflectedLight.directDiffuse*=1.-iceE.a;
  reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*(1.-iceE.a)+iceE.rgb;`:``))};let m=`wateryjs-ice`+(o?`-film`:``)+(r.relief?`-crag`:``)+(r.seenWay?`-within`:``)+(s===1?``:`-`+s)+(a?ge(a):``);if(p.customProgramCacheKey=()=>m,a){let e=e=>(e.onBeforeCompile=e=>{Object.assign(e.uniforms,r),e.vertexShader=l+e.vertexShader.replace(`#include <begin_vertex>`,d)},e.customProgramCacheKey=()=>m,e);p.userData.depth=e(new i({depthPacking:y})),p.userData.distance=e(new h)}return p}var L=new WeakMap;function _e(e,t,n){let r=L.get(e);if(!r){let n=new f(e.array,16,1);Object.defineProperty(n,"version",{get:()=>e.version}),L.set(e,r=[0,4,8].map(e=>t(n,`vec4`,16,e)))}return n(...r.map(e=>e.xyz))}async function R(e,n,r,i,a){let o=await C(()=>import(`./three.tsl-BaY8kUiE.js`),__vite__mapDeps([0,1,2,3]),import.meta.url),{MeshStandardNodeMaterial:s,PhysicalLightingModel:c}=await C(async()=>{let{MeshStandardNodeMaterial:e,PhysicalLightingModel:t}=await import(`./three.webgpu-H5aKrF68.js`);return{MeshStandardNodeMaterial:e,PhysicalLightingModel:t}},__vite__mapDeps([4,3,2]),import.meta.url),{Discard:l,Fn:u,attribute:d,buffer:f,drawIndex:p,instancedBufferAttribute:m,int:h,ivec2:g,textureLoad:_,textureSize:v,cameraViewMatrix:y,dFdx:b,dFdy:x,fract:S,float:w,instanceIndex:T,mat3:E,mix:D,modelViewMatrix:O,normalLocal:k,normalView:ee,normalViewGeometry:A,negateOnBackSide:te,positionGeometry:M,positionLocal:ne,positionView:re,positionViewDirection:ie,normalGeometry:N,output:ae,refract:oe,roughness:se,sampler:P,smoothstep:F,texture:pe,texture3D:me,transformNormalToView:he,uniform:I,varying:L,vec3:R,vec4:ve,wgslFn:z}=o,ye=z(de.wgsl),B=Object.fromEntries((e.relief?le:ue).map(e=>[e,z(ce[e].wgsl,fe[e]?[ye]:[])])),[be,V,xe,Se,Ce]=[`amount`,`shape`,`ribs`,`crust`,`absorb`].map(t=>I(e[t].value)),we=me(e.field.value),H=[we,P(we)],Te=null,Ee=null,De=null;if(n){let r=[M,N,...Object.entries(n.attributes??{}).map(([e,t])=>d(e,t.replace(`f32`,`float`).replace(/f$/,``))),...Object.keys(n.uniforms??{}).map(t=>{let n=e[t],r=I(n.value);return typeof n.value==`number`?r.onObjectUpdate(()=>n.value):r})],i=ge(n).split(/(?=\bfn\s)/).filter(e=>/^fn\s/.test(e)),a=e=>e.match(/^fn\s+(\w+)/)[1],o=i.filter(e=>![`icePlace`,`iceFacing`,`iceMatter`].includes(a(e))).map(e=>z(t(e).wgsl)),s=e=>z(t(i.find(t=>a(t)===e)).wgsl,o)(...r);Te=s(`icePlace`),Ee=s(`iceFacing`),De=s(`iceMatter`)}let Oe=u(e=>{let{object:t}=e,n=E(O);if(t.isBatchedMesh){let r=(e,t)=>{let n=h(v(_(e),0).x);return _(e,g(t.mod(n),t.div(n)))},i=h(r(t._indirectTexture,h(e.getDrawIndex()===null?T:p)).x).mul(4);return n.mul(E(...[0,1,2].map(e=>r(t._matricesTexture,i.add(e)).xyz)))}if(t.isInstancedMesh){let{instanceMatrix:r}=t;return r.count*64<=e.getUniformBufferLimit()?n.mul(E(f(r.array,`mat4`,r.count).element(T))):n.mul(_e(r,m,E))}return n}),ke=e=>Oe().element(e),Ae=L(ke(0).normalize(),`iceX`).normalize(),je=L(ke(1).normalize(),`iceY`).normalize(),Me=Ae.cross(je),U=L(u(({object:e})=>{let t=e.isBatchedMesh||e.isInstancedMesh,r=(n?Te:t?M:ne).mul(R(ke(0).length(),ke(1).length().div(i),ke(2).length()));return e.isInstancedMesh?r.add(S(w(T).mul(R(.618,.755,.57))).mul(7)):r})(),`iceP`),Ne=n?L(De,`iceD`):u(({geometry:e})=>e.hasAttribute(`ice`)?d(`ice`,`vec4`):ve(0))(),Pe=y.mul(ve(0,1,0,0)).xyz,W=ie,G=te(n?L(he(Ee),`iceN`).normalize():A),K=b(U).length().max(x(U).length()),q=r?B.coat(Ne,U,K,I(e.coat.value),V,...H):null,J=q?ve(q.z,Ne.yzw):Ne,Y=B.mask(J,G.dot(Pe),G.dot(W),U,K,be,V,...H),Fe=B.pack(Y,G.dot(Pe),U,K,Se,...H),Ie=e.relief&&pe(e.relief.value),X=Ie?B.crag(Y,R(G.dot(Ae),G.dot(je),G.dot(Me)),U,K,J.x,Se,Ie,P(Ie)):null,Le=B.bend(Y,U,K,V,xe,...H).add(R(Fe.x,0,Fe.y)),Re=X?Le.mul(.35).add(X.xyz):Le,Z=G.add(Ae.mul(Re.x),je.mul(Re.y),Me.mul(Re.z)).normalize(),Q=oe(W.negate(),D(G,Z,.45).normalize(),.763),ze=B.inside(J,Y,U,R(Q.dot(Ae),Q.dot(je),Q.dot(Me)),Q.dot(Pe),K,be,V,...H),Be=q?q.y:w(1),Ve=B.glow(Y,ze,Ce,xe,Z.dot(W)).mul(Be).mul(X?D(.35,1.9,J.y):1),He=null,Ue=null;if(a){let t=pe(e.seenColor.value),n=pe(e.seenDepth.value),[r,i,o]=j;Ue=a.link(t,n),He=z(o,[z(r),z(i)])(re,Q,Y,ze,Ce,...[`seenLens`,`seenRange`,`seenWay`].map(t=>I(e[t].value)),t,P(t),n)}class We extends c{direct(e,t){super.direct(e,t);let{lightNode:n,lightDirection:r,lightColor:i,reflectedLight:a}=e,o=n?.light?.isDirectionalLight&&n.baseColorNode||i;a.directDiffuse.addAssign(D(i,o,V.w).mul(Ve,B.leak(ee,W,r),1/Math.PI))}indirect(e){if(super.indirect(e),He){let{directDiffuse:t,indirectDiffuse:n}=e.context.reflectedLight,r=He.toVar();t.mulAssign(r.a.oneMinus()),n.assign(n.mul(r.a.oneMinus()).add(r.rgb))}if(e.environmentNode||e.material.envNode||e.material.envMap)return;let{irradiance:t,reflectedLight:n}=e.context;n.indirectSpecular.addAssign(t.mul(V.z,B.sheen(ee,W,Pe,se),1/Math.PI))}}class Ge extends s{static get type(){return`IceNodeMaterial`}setupLightingModel(){return new We}}let $=new Ge;Ue&&$.addEventListener(`dispose`,Ue),n&&($.positionNode=Te),$.normalNode=a?u(()=>(l(I(e.seenWay.value).y.lessThan(-.5)),Z))():Z;let Ke=B.body(J,Y,ze,Fe,Ce,xe,Z.dot(W)),qe=B.rough(Y,ze,Fe,K);return $.colorNode=(X?B.cragBody(Ke,J,Y,X):Ke).mul(Be),q&&($.opacityNode=q.w,$.outputNode=ve(ae.rgb.mul(q.x),ae.a)),$.roughnessNode=X?qe.max(D(.82,.42,F(.6,1.9,J.x))):qe,$.metalnessNode=w(0),$}export{ee as i,ge as n,me as r,pe as t};