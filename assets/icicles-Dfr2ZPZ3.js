import{B as e,Fs as t,Hn as n,I as r,Is as i,Po as a,Un as o,V as s,Zr as c}from"./three.core-BkCwB-2w.js";import{r as l,t as u}from"./solid-oNhP2E5l.js";import{i as d}from"./fracture-CtfBifE0.js";var f=`
fn icicleGrowth(form:vec4f,state:vec4f)->f32{
  return clamp((state.x-form.z)/max(.02,form.w-form.z),0.,1.);
}
fn icicleLength(form:vec4f,g:f32)->f32{
  return form.x*(1.-pow(1.-clamp(g/.8,0.,1.),1.7));
}
fn iciclePoint(a:f32,t:f32,root:vec4f,form:vec4f,lean:vec4f,cut:vec4f,state:vec4f)->vec3f{
  let g:f32=icicleGrowth(form,state);
  let l:f32=icicleLength(form,g);
  // Length comes first. The thin spike then thickens from the root.
  let r:f32=form.y*(.13*min(1.,g*9.)+.87*pow(smoothstep(.1,1.,g),.8));
  let d:f32=t*l;
  let s:f32=root.w*6.2832;
  let lobes:f32=1.+.13*cos(2.*a+s)+.08*cos(3.*a-1.7*s+4.*t)+(.075*sin(d*88.+3.*s+.6*cos(a))+.05*sin(d*171.-s+cos(a+s)))*(1.-.6*t)*(1.-.7*cut.z)*(1.-.9*max(0.,-cut.x));
  // A broken spike stops while it is still thick. A blade keeps its width
  // down to a scalloped edge and only closes in depth.
  let keep:f32=1.-t*(1.-.62*max(abs(cut.x),cut.z));
  // How much of the length the end needs to close: a break is abrupt.
  let close:f32=mix(clamp(mix(1.6,.5,step(0.,cut.x))*r/max(.001,l),.03,.6),.1,cut.z);
  let shut:f32=sqrt(max(0.,1.-pow(clamp((t-1.+close)/close,0.,1.),2.)));
  let taper:f32=mix(.7*pow(max(0.,1.-t),.7)+.3*(1.-t)*(1.-t),(.7*pow(keep,.7)+.3*keep*keep)*shut,step(.001,max(abs(cut.x),cut.z)));
  let body:f32=r*lobes*taper;
  let broad:f32=cut.y*smoothstep(0.,.5,g)*(1.-.4*t*t)*(1.+.12*sin(d*31.+s));
  // The foot widens along the lip. Late in the growth it runs down between
  // neighbours and closes the gaps into a curtain.
  let run:f32=.008+.3*r+.24*form.x*lean.w*lean.w*smoothstep(.3,1.,g);
  let foot:f32=exp(-d/run)*smoothstep(0.,.3,g);
  // The last bit flares into the stone instead of ending in a cut.
  let flare:f32=(.004+.8*r)*exp(-d/(.006+.45*r))*smoothstep(0.,.3,g);
  let wide:f32=cos(a)*(body+broad+flare+foot*lean.z);
  let deep:f32=sin(a)*(body*(1.-.4*cut.z)*(1.+.3*cut.z*cos(5.*cos(a)+s))+flare+foot*(.006+.75*r));
  let end:f32=d*cut.z*t*(.1+.34*pow(sin(2.7*cos(a)+s),2.))+max(0.,cut.x)*r*cos(a+s)*smoothstep(1.-3.*close,1.-close,t)*shut;
  let bend:vec2f=l*(1.-.7*cut.z)*vec2f(.035*t*sin(3.4*t+s)+.06*t*t*cos(2.3*s),.028*t*cos(2.7*t+4.*s)+.04*t*t*sin(5.1*s));
  let along:vec2f=lean.xy*(wide+bend.x)+vec2f(-lean.y,lean.x)*(deep+bend.y);
  return root.xyz+vec3f(along.x,(.05+.6*r)*pow(max(0.,1.-3.*t),2.)*min(1.,g*9.)-d+end,along.y);
}
fn icicleDrop(q:vec3f,root:vec4f,form:vec4f,lean:vec4f,cut:vec4f,state:vec4f)->vec3f{
  let g:f32=icicleGrowth(form,state);
  let period:f32=1.3+2.6*fract(root.w*7.31);
  let u:f32=fract(state.y/period+fract(root.w*13.7));
  let swell:f32=smoothstep(0.,.66,u);
  let free:f32=max(0.,u-.68)*period;
  let fall:f32=4.905*free*free;
  let size:f32=state.w*pow(swell,.4)*smoothstep(.01,.08,g)*(1.-smoothstep(.86,.97,g))*step(fall,state.z);
  // It hangs as a stretched bead, snaps free and rounds off.
  let bead:f32=1.+.55*smoothstep(.45,.68,u)*exp(-free*16.);
  let tip:vec3f=iciclePoint(1.5708,1.,root,form,lean,cut,state);
  return tip+vec3f(q.x,q.y*bead-.55*bead,q.z)*size-vec3f(0.,fall,0.);
}
fn icePlace($ARGS)->vec3f{
  if(p.y>1.5){return icicleDrop(p-vec3f(0.,3.,0.),icRoot,icForm,icLean,icCut,icState);}
  return iciclePoint(atan2(p.z,p.x),p.y,icRoot,icForm,icLean,icCut,icState);
}
fn iceFacing($ARGS)->vec3f{
  if(p.y>1.5){return n;}
  let a:f32=atan2(p.z,p.x);
  let t:f32=min(p.y,.985);
  let du:vec3f=iciclePoint(a+.12,t,icRoot,icForm,icLean,icCut,icState)-iciclePoint(a-.12,t,icRoot,icForm,icLean,icCut,icState);
  let dv:vec3f=iciclePoint(a,t+.008,icRoot,icForm,icLean,icCut,icState)-iciclePoint(a,max(0.,t-.008),icRoot,icForm,icLean,icCut,icState);
  let c:vec3f=cross(du,dv);
  let size:f32=length(c);
  if(size<1e-12){return vec3f(p.x,0.,p.z);}
  return normalize(mix(c/size,vec3f(0.,-1.,0.),smoothstep(.97,1.,p.y)));
}
fn iceMatter($ARGS)->vec4f{
  let g:f32=icicleGrowth(icForm,icState);
  let wet:f32=smoothstep(0.,.05,g)*(1.-smoothstep(.8,1.,g));
  if(p.y>1.5){return vec4f(.015,.08,0.,1.);}
  let t:f32=p.y;
  // Air freezes into the core near the root. The tip stays clear.
  return vec4f(.012+5.*icForm.y*(1.-t)*(.25+.75*g),(.46*pow(1.-t,1.8)+.03+.5*icCut.w*(1.-.5*t))*(1.-.5*wet)*smoothstep(0.,.5,g),0.,wet);
}`,p=e=>({code:f,attributes:{icRoot:`vec4f`,icForm:`vec4f`,icLean:`vec4f`,icCut:`vec4f`},types:{icState:`vec4f`},uniforms:{icState:{value:e}}});function m(t,n){let r=[],i=[];for(let e=0;e<=t;e++){let i=e/t,a=.35*i+.65*(1-(1-i)**1.5)*(.45+.55*i);for(let e=0;e<n;e++){let t=2*Math.PI*e/n;r.push(Math.cos(t),a,Math.sin(t))}}let a=(e,t,n)=>{for(let r=0;r<t;r++)for(let t=0;t<n;t++){let a=e+r*n+t,o=e+r*n+(t+1)%n;i.push(a,o,a+n,o,o+n,a+n)}};a(0,t,n);let s=r.length/3,c=r.slice();for(let e=0;e<=6;e++)for(let t=0;t<10;t++){let n=Math.PI*e/6,i=Math.PI*t/5,a=Math.sin(n),o=[a*Math.cos(i),Math.cos(n),a*Math.sin(i)];c.push(...o),r.push(o[0],o[1]+3,o[2])}a(s,6,10);let l=new o;return l.setAttribute(`position`,new e(new Float32Array(r),3)),l.setAttribute(`normal`,new e(new Float32Array(c),3)),l.setIndex(i),l}var h=(e,t)=>{let n=e?.isVector3?e.toArray():Array.isArray(e)?e:null;if(n?.length!==3||!n.every(Number.isFinite))throw RangeError(`Expected `+t);return n},g=e=>{let t=Array.isArray(e)||e?.isVector3,n=h(t?e:e?.position,`an icicle anchor`),r=h(t||!e.normal?[0,0,1]:e.normal,`an anchor normal`),i=t?1:e.share??1;if(!Number.isFinite(i)||i<0)throw RangeError(`Expected a share of drip water`);return{position:n,normal:r,share:Math.min(1,i)}},_=(e,t)=>{let n=Array.isArray(e)?e:[.22*e,e];if(n.length!==2||!n.every(Number.isFinite)||n[0]<=0||n[1]<n[0])throw RangeError(`Expected a positive icicle `+t);return n};function v({anchors:e,seed:t=6138,count:n,length:r=.6,radius:i,blunt:a=0}={}){let o=e?.line,s=o??e;if(!Array.isArray(s)||!s.length||o&&o.length<2)throw RangeError(`Expected icicle anchors`);if(!Number.isFinite(t))throw RangeError(`Invalid icicle seed`);if(!(a>=0&&a<=1))throw RangeError(`Expected a blunt share from 0 to 1`);let c=s.map(g),l=d(t^20931),[u,f]=_(r,`length`),[p,m]=_(i??[.006,Math.max(.006,.048*f)],`radius`),h=n??(o?24:c.length);if(!Number.isInteger(h)||h<1||h>4096)throw RangeError(`Expected 1 to 4096 icicles`);let v=[];if(o){let e=[0];for(let t=1;t<c.length;t++)e.push(e[t-1]+Math.hypot(...c[t].position.map((e,n)=>e-c[t-1].position[n])));let t=e.at(-1);if(!(t>0))throw RangeError(`Expected a lip with some length`);let n=Math.max(1,Math.round(h/24)),r=[];for(let e=0;e<n;e++)r.push({at:(e+.2+.6*l())/n,wide:.26*(.6+.7*l())/n,weight:e%2?.35+.3*l():.8+.4*l()});let i=r.reduce((e,t)=>e+t.weight,0);for(let a=0;a<h;a++){let o=(a+.5)/h,s=.05+.2*l()**2,u=.12*t/h;if(l()<.86){let e=l()*i,a=0;for(;a<n-1&&(e-=r[a].weight)>0;)a++;let c=r[a],d=l()+l()-1;o=c.at+d*c.wide,s=Math.min(1,c.weight)*(1-.75*Math.abs(d)**1.3)*(l()<.35?.35+.3*l():1),u=Math.min(.09*f,2.4*c.wide*t/Math.max(2,h*.86*c.weight/i))}let d=Math.max(0,Math.min(1,o))*t,p=1;for(;p<e.length-1&&e[p]<d;)p++;let m=(d-e[p-1])/Math.max(1e-9,e[p]-e[p-1]),g=c[p-1],_=c[p],y=(e,t)=>e.map((e,n)=>e+(t[n]-e)*m);v.push({position:y(g.position,_.position),normal:y(g.normal,_.normal),share:(g.share+(_.share-g.share)*m)*s,reach:u})}}else for(let e=0;e<h;e++){let t=c[e%c.length];v.push({...t,reach:.35*m})}let y=new Float32Array(4*h),b=new Float32Array(4*h),x=new Float32Array(4*h),S=new Float32Array(4*h),C=d(t^11133);return v.forEach((e,t)=>{let n=Math.min(1,e.share*(o?.8+.35*l():(.55+.65*l())*(l()<.3?.45:1))),r=u+(f-u)*n**1.25,i=(p+(m-p)*(r-u)/Math.max(1e-9,f-u))*(.85+.3*l()),s=Math.hypot(e.normal[0],e.normal[2])||1,c=e.normal[0]/s,d=Math.hypot(e.normal[0],e.normal[2])<1e-6?1:e.normal[2]/s;y.set([e.position[0]+c*(l()-.5)*i,e.position[1],e.position[2]+d*(l()-.5)*i,l()],4*t);let h=C(),g=C(),_=C();if(h<.05)r*=.2+.12*g,i*=1.25,S.set([.8+.2*g,0,0,.5],4*t);else if(h<.17)r*=.6+.25*g,S.set([.45+.5*g,0,0,.15],4*t);else if(h<.27&&n>.2)r*=.55+.3*g,S.set([0,r*(.1+.1*_),1,.45+.4*g],4*t);else if(h<.45&&t&&o){let e=4*(t-1),n=(g<.5?-1:1)*(.8*i+.5*b[e+1]);y.set([y[e]+d*n,y[e+1],y[e+2]-c*n],4*t)}r=Math.max(u,r),a&&!S[4*t+2]&&S.set([-a,0,0,.35],4*t);let v=.02+.5*(1-e.share)*(.4+.6*l())+.06*l();b.set([r,i,v,v+(1-v)*(.8+.2*l())],4*t),x.set([d,-c,e.reach*(.3+.7*Math.sqrt(n)),e.share],4*t)}),{count:h,root:y,form:b,lean:x,cut:S}}async function y({renderer:e,material:o=null,anchors:s,seed:d=6138,count:f,length:h=.6,radius:g,blunt:_=0,fall:y=1.5,drop:b=.0045,rows:x=44,columns:S=12,...C}={}){if(![y,b].every(e=>Number.isFinite(e)&&e>=0))throw RangeError(`Invalid drip size`);if(!Number.isInteger(x)||x<6||x>256||!Number.isInteger(S)||S<5||S>64)throw RangeError(`Invalid icicle mesh`);let w=v({anchors:s,seed:d,count:f,length:h,radius:g,blunt:_}),T=new i(1,0,y,b),E=o?.userData?.uniforms,D=p(T),O=await u({renderer:e??(o?.isNodeMaterial?{isWebGPURenderer:!0}:null),seed:d,frost:0,bubbles:.6,cracks:.2,scale:.4,depth:.09,ribs:.4,clarity:.9,...C,deform:D});E&&O.userData.uniforms.absorb.value.copy(E.absorb.value);let k=m(x,S);for(let[e,t]of[[`icRoot`,`root`],[`icForm`,`form`],[`icLean`,`lean`],[`icCut`,`cut`]])k.setAttribute(e,new n(w[t],4));k.instanceCount=w.count;let A=new r,j=new t;for(let e=0;e<w.count;e++){let[t,n,r]=w.root.subarray(4*e),[i,a]=w.form.subarray(4*e),o=a*3+.01+.12*i+w.lean[4*e+2]+1.2*w.cut[4*e+1];A.expandByPoint(j.set(t-o,n-i-y,r-o)).expandByPoint(j.set(t+o,n+.03+a,r+o))}k.boundingBox=A,k.boundingSphere=A.getBoundingSphere(new a);let M=l(new c(k,O));M.name=`Icicles`,M.castShadow=M.receiveShadow=!0;let N=!0;function P({freeze:e=T.x,seconds:t=T.y}={}){if(!N)throw Error(`Icicles disposed`);if(!Number.isFinite(e)||!Number.isFinite(t))throw RangeError(`Invalid icicle state`);T.x=Math.max(0,Math.min(1,e)),T.y=Math.max(0,t),M.visible=T.x>0}function F(){N&&(N=!1,M.removeFromParent(),k.dispose(),O.dispose())}return{object:M,mesh:M,material:O,plan:w,set:P,dispose:F,count:w.count}}var b=`
fn glazeHeight(level:f32,state:vec4f)->vec2f{
  let k:f32=clamp((level-.07)*state.z,0.,1.);
  let round:f32=sqrt(k*(2.-k));
  return mix(vec2f(k*k,2.*k*state.z),vec2f(round,state.z*(1.-k)/max(.2,round)*step(.0001,k)),state.w)*state.y;
}
fn icePlace($ARGS)->vec3f{
  return p+n*(.0015+glazeHeight(icState.x-1.+icGlaze.w,icState).x);
}
fn iceFacing($ARGS)->vec3f{
  let bend:vec3f=icGlaze.xyz*glazeHeight(icState.x-1.+icGlaze.w,icState).y;
  // A steep cover stays a soft shoulder, not a glinting wire.
  return normalize(n-bend/(1.+1.1*length(bend)));
}
fn iceMatter($ARGS)->vec4f{
  return vec4f(icState.x-1.+icGlaze.w,0.,icState.w,.5*(1.-smoothstep(.85,1.,icState.x)));
}`;async function x({renderer:n,geometry:r,thickness:o=.012,rim:d=7,cover:f=(e,t)=>t.y*.75+.25,seed:p=6138,snow:m=0,...h}={}){let g=r?.attributes?.position,_=r?.attributes?.normal,v=r?.index;if(!g||!_||!v)throw RangeError(`Expected an indexed geometry with normals`);if(![o,d].every(e=>Number.isFinite(e)&&e>0)||!Number.isFinite(m)||m<0||m>1)throw RangeError(`Invalid glaze`);let y=new Float32Array(4*g.count),x=new Float32Array(g.count),S=new t,C=new t,w=[new t,new t,new t];for(let e=0;e<g.count;e++)y[4*e+3]=Math.max(-1,Math.min(1,f(S.fromBufferAttribute(g,e),C.fromBufferAttribute(_,e))));let T=[new t,new t],E=new t;for(let e=0;e<v.count;e+=3){let t=[0,1,2].map(t=>v.getX(e+t));t.forEach((e,t)=>w[t].fromBufferAttribute(g,e)),C.crossVectors(T[0].subVectors(w[1],w[0]),T[1].subVectors(w[2],w[0]));let n=C.lengthSq();if(!(n<1e-20)){E.set(0,0,0);for(let e=0;e<3;e++)E.addScaledVector(S.crossVectors(C,T[0].subVectors(w[(e+2)%3],w[(e+1)%3])),y[4*t[e]+3]/n);for(let e of t){let t=Math.sqrt(n);x[e]+=t,y[4*e]+=E.x*t,y[4*e+1]+=E.y*t,y[4*e+2]+=E.z*t}}}for(let e=0;e<g.count;e++)if(x[e])for(let t=0;t<3;t++)y[4*e+t]/=x[e];let D=new i(1,o,d,m),O=new s;O.setAttribute(`position`,g.clone()),O.setAttribute(`normal`,_.clone()),O.setIndex(v.clone()),O.setAttribute(`icGlaze`,new e(y,4)),O.computeBoundingBox(),O.boundingBox.expandByScalar(o+.002),O.boundingSphere=O.boundingBox.getBoundingSphere(new a);let k=await u({renderer:n,seed:p,frost:0,cracks:.3,depth:.06,scale:.5,clarity:.3,leak:0,...h,film:new i(o,d,m,0),deform:{code:b,attributes:{icGlaze:`vec4f`},types:{icState:`vec4f`},uniforms:{icState:{value:D}}}}),A=l(new c(O,k));A.name=`Ice glaze`,A.receiveShadow=!0;let j=!0;return{object:A,mesh:A,material:k,set({freeze:e=D.x}={}){if(!j)throw Error(`Ice glaze disposed`);if(!Number.isFinite(e))throw RangeError(`Invalid glaze state`);D.x=Math.max(0,Math.min(1,e)),A.visible=D.x>0},dispose(){j&&(j=!1,A.removeFromParent(),O.dispose(),k.dispose())}}}export{x as n,y as t};