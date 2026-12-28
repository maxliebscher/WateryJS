import{n as e}from"./three.module-Bs83duHW.js";import{B as t,Co as n,Dr as r,Fo as i,Hn as a,Ht as o,Kr as s,Ps as c,Pt as l,Qt as u,So as d,Un as f,Us as p,V as m,Yi as h,Zi as g,Zr as _,do as v,jr as y,oo as b}from"./three.core-BkCwB-2w.js";function x(e,t){let n=e.sources.length/5,r=Math.floor((t?1e4:4e4)/n),i=n*r,a=new Float32Array(i*4),o=new Float32Array(i*3),s=new Float32Array(i*4),c=812;function l(){return c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296}for(let t=0;t<i;t++){let i=t%n*5,c=Math.floor(t/n),u=(c+l())/r,d=u*2*Math.PI+2*i;a[4*t]=e.sources[i]+u,a[4*t+1]=e.sources[i+3]+.15*Math.sin(5*d)+.29*l(),a[4*t+2]=l(),a[4*t+3]=l(),o[3*t]=e.sources[i+1]+.095*Math.cos(4*d),o[3*t+1]=e.sources[i+2];let f=e.sources[i+4];o[3*t+2]=f;let p=c%5==0,m=a[4*t+2],h=a[4*t+3];s[4*t]=p?1.8+m*2.7:1+m*2.5,s[4*t+1]=p?1.1+.18*f+h:.39*f+2.35*h+.68*Math.sin(d*4),s[4*t+2]=p?-.65-1.6*m:1.65+2.7*m+.48*Math.cos(3*d),s[4*t+3]=p?.42:.82}return{count:i,records:a,origins:o,motion:s}}var S=`
  uniform float time;
  attribute vec4 launch;
  attribute vec4 motion;
  varying float distanceM;
  attribute vec3 source;
  varying vec2 coord;
  varying float opacity;
  varying float shade;
  void main(){
    float t=fract(time-launch.x);
    float a=launch.z,b=launch.w;

    vec3 velocity=motion.xyz;
    vec3 p=vec3(source.xy,launch.y)+velocity*t;
    p.y-=4.905*t*t;
    velocity.y-=9.81*t;
    vec4 v=viewMatrix*vec4(p,1.);
    distanceM=-v.z;
    vec2 speed=(viewMatrix*vec4(velocity,0.)).xy;
    vec2 dir=normalize(speed+vec2(.0001));
    float size=.006/(1.-.78*fract(a*123.));
    bool mist=fract(b*45.)<.08;
    if(mist)size=.24+.37*a;
    #ifdef LITE
      size*=1.78;
    #endif
    v.xy+=dir*position.y*(size+.011*length(speed))+vec2(dir.y,-dir.x)*position.x*size;
    coord=uv*2.-1.;
    float age=t/motion.w;
    opacity=(mist ? .041 : .59)*smoothstep(0.,.09,age)*(1.-smoothstep(.62,1.,age))*smoothstep(1.94,2.25,p.y);
    float roll=sin(7.*p.z+3.*p.y-6.283*time)*cos(6.*p.x-12.566*time);
    shade=smoothstep(1.79,3.44,p.y+.59*roll+.26*a);
    gl_Position=projectionMatrix*v;
  }`,C=`
  uniform sampler2D waterDepth;
  uniform vec2 inverseSize;
  varying float distanceM;
  varying vec2 coord;
  varying float opacity;
  varying float shade;
  void main(){
    float r=dot(coord,coord);
    if(r>1.||opacity<.001)discard;
    float depth=texture2D(waterDepth,gl_FragCoord.xy*inverseSize).r;
    float gap=.025*500./(500.-depth*(500.-.025))-distanceM;
    float contact=smoothstep(0.,.14,gap);
    float light=clamp(shade+.18*coord.y+.17*r,0.,1.);
    vec3 c=mix(vec3(.55,.74,.8),vec3(.96,.98,.99),light);
    gl_FragColor=vec4(c,contact*opacity*(1.-r));
  }`;function ee(e,t=!1){let n=new DataView(e),r=n.getUint32(4,!0),i=n.getUint32(8,!0),a=n.getUint32(12,!0),o=(a-2)*2;if(n.getUint32(0)!==1463962673||r!==24||i!==145||![193,321].includes(a)||e.byteLength<=20+r*i*o*2||(e.byteLength-20-r*i*o*2)%20)throw Error(`Invalid phased surface`);let s=new Int16Array(e,20,r*i*o),c=new Float32Array(e,20+s.byteLength),l=t?(a+3)/2:a,u=t?(i+1)/2:i+48,d=u*(l-2)*2,f=new Int16Array(r*d);if(t){let e=0;for(let t=0;t<r;t++)for(let n=0;n<i;n+=2){let r=(t*i+n)*o;for(let t=r;t<r+o;t+=4)f[e++]=s[t],f[e++]=s[t+1]}}if(!t)for(let e=0;e<r;e++){let t=e*d;for(let n=0;n<i;n++){let r=(e*i+n)*o;if(f.set(s.subarray(r,r+o),t),t+=o,!(n<38||n>=62))for(let e=1;e<=2;e++){let n=e/3;for(let e=r;e<r+o;e++){let r=s[e-o],i=s[e],a=s[e+o],c=s[e+2*o],l=i+.5*n*(a-r+n*(2*r-5*i+4*a-c+n*(3*(i-a)+c-r)));f[t++]=Math.round(Math.max(-32768,Math.min(32767,l)))}}}}for(let e=1;e<(t?19:38);e++){let n=5-e/(t?4:8),i=Math.min(1,(n-.25)/1.18,Math.max(0,4.875-n)),a=i*i*(3-2*i);for(let t=0;t<l-2;t++){let n=7-10*t/(l-3),i=Math.min(1,Math.max(0,(5.32-n)/4.3)),o=2.07+2.31*i*i*(3-2*i);for(let i=0;i<r;i++){let r=i*d+e*(l-2)*2+t*2;f[r]=Math.round(f[r]+a*(4096*n-f[r])),f[r+1]=Math.round(f[r+1]+a*(4096*o-f[r+1]))}}}let p=2*(l-2),m=new Int16Array(p);for(let e=0;e<r;e++)for(let n=0;n<(t?2:6);n++){let n=e*d+(t?19:38)*p;for(let e=n-(t?6:12)*p;e<n;e+=p)for(let r=0;r<p;r++){let i=r+e,a=f[i];e>n-(t?6:12)*p&&(f[i]=Math.round((m[r]+2*a+f[i+p])*.25)),m[r]=a}}let h=l+2,g=u*h,_=new Float32Array(g*3),v=new Float32Array(g*3),y=new Float32Array(g),b=[];for(let e=0;e<u-1;e++)for(let t=0;t<h;t++){let n=e*h+t,r=e*h+(t+1)%h;b.push(n,n+h,r,r,n+h,r+h)}let x=g-h;for(let e=0;e<h-2;e++){let t=(l+1+e)%h,n=(t+1)%h;b.push(l,t,n,x+l,x+n,x+t)}let S=new Uint16Array(b);function C(e){let n=(e%r+r)%r,i=Math.floor(n),a=n-i,o=d*i,s=d*((i+1)%r);for(let e=0;e<u;e++){let n=t?2*e:e<=38?e:e>=110?e-48:38+(e-38)/3,r=e===0?180:e===u-1?-180:5-n/8;for(let t=0;t<h;t++){let n=(e*h+t)*3;t>0&&t<l-1?(_[n]=(f[o]+a*(f[s]-f[o]))/4096,_[n+1]=(f[o+1]+a*(f[s+1]-f[o+1]))/4096,o+=2,s+=2):(_[n]=t===0||t===l+1?180:-180,_[n+1]=t>=l?-6:2.4),_[n+2]=r}}for(let e=0;e<u;e++){let t=e*h;w(_,y,t+1,t+l-2);let n=42/l;for(let e=t+2;e<t+l-1;e++)y[e]=Math.min(y[e],y[e-1]+n);for(let e=t+l-3;e>t;e--)y[e]=Math.min(y[e],y[e+1]+n)}for(let e=h;e<g;e++)y[e]=Math.min(y[e],y[e-h]+.32);for(let e=g-h-1;e>=0;e--)y[e]=Math.min(y[e],y[e+h]+.32);for(let e=0;e<g;e++){let t=e*3,n=e%h,r=n?t-3:t,i=n<l-1?t+3:t,a=e>=h?t-h*3:t,o=e<g-h?t+h*3:t,s=_[i]-_[r],c=_[i+1]-_[r+1],u=_[a]-_[o],d=_[a+1]-_[o+1],f=_[a+2]-_[o+2],p=f*c,m=-f*s,y=d*s-u*c,b=1/Math.sqrt(p*p+m*m+y*y+1e-20);v[t]=p*b,v[t+1]=n<l?m*b:-1,v[t+2]=y*b}}return{sample:C,thickness:y,lensRow:t?19:38,index:S,positions:_,normals:v,sources:c,count:r,rows:u,stride:h,speed:n.getFloat32(16,!0)}}function te(e){let t=e.positions,n=e.lensRow*e.stride*3,r=-1/0,i=4;for(let a=n+3;a<n+(e.stride-3)*3;a+=3){let e=t[a+1],n=t[a-2];if(e>2.84==n>2.84)continue;let o=t[a]+(t[a-3]-t[a])*(2.84-e)/(n-e);if(r===-1/0)r=o;else{i=o;break}}if(!Number.isFinite(r)||!(i-r>.23))throw Error(`Insufficient tube clearance`);let a=Math.min(.29,(i-r)*.5);return Math.max(r+a,Math.min(2.36,i-a))}function w(e,t,n,r){for(let i=n;i<=r;i++)t[i]=e[3*i+1]+6;for(let i=n;i<r;i++){if(e[3*i]>=e[3*i+3])continue;let n=i;for(;i<r&&e[3*i]<e[3*i+3];)i++;let a=i;for(let o=i;o>=n;o--){let n=e[3*o];for(;a<r&&e[3*a+3]>n;)a++;if(a===r||e[3*a]<n)break;let i=e[3*a]-e[3*a+3];if(i>0){let r=e[3*a+1]+(e[3*a+4]-e[3*a+1])*(e[3*a]-n)/i;t[o]=Math.max(0,r-e[3*o+1])}}let o=i;for(a=i+1;a<=r&&e[3*a]>=e[3*n]&&e[3*a]<e[3*a-3];a++){let r=e[3*a];for(;o>n+1&&e[3*o-3]>r;)o--;let i=(e[3*o]-r)/(e[3*o]-e[3*o-3]);t[a]=Math.max(0,e[3*a+1]-e[3*o+1]-i*(e[3*o-2]-e[3*o+1]))}}}var T=`
uniform sampler2D grain;
uniform float time;
uniform float tube;
uniform float speed;
varying vec3 world;
float n(vec2 p){return texture2D(grain,p/256.).r;}
float fb(vec2 p){
  return
  #ifdef LITE
    .65*n(p)+.35*n(p*2.13)
  #else
    .54*n(p)+.27*n(p*2.13)+.13*n(p*4.3)+.06*n(p*8.9)
  #endif
  ;
}
vec3 sky(vec3 d){
  float h=max(0.,d.y);
  vec3 c=mix(vec3(.81,.89,.94),vec3(.18,.55,.88),smoothstep(.0,.68,h));
  vec2 p=d.xz/(h+.13)*4.7;
  c=mix(c,vec3(.98),.66*smoothstep(.555,.76,fb(p))*smoothstep(.02,.2,h));
  float a=atan(d.z,d.x);
  float q=abs(a+1.99);
  if(tube>.5)q=abs(a+1.32);
  float ridge=(.083+.095*fb(vec2(a*17.,2.)))*(1.-smoothstep(.04,.53,q));
  if(d.y<0.)c=vec3(.66,.8,.88);
  if(d.y<ridge&&ridge>.001&&d.y>-.009){
    float slope=fb(vec2(42.*a+18.*h,62.*h));
    c=mix(vec3(.12,.27,.36),vec3(.45,.71,.29),smoothstep(.25,1.,h/ridge)*slope);
    c=mix(c,vec3(.55,.73,.81),.11);
  }
  return c;
}
`,ne=T+`
varying vec3 N;
varying float arc;
varying float depthM;
void main(){
  vec3 eye=normalize(cameraPosition-world);
  vec3 normal=normalize(N);
  float high=smoothstep(2.15,4.4,world.y);
  float curl=1.-smoothstep(3.,5.,world.x);
  vec2 p=vec2(world.z-speed*time,arc-3.1*time);
  p+=.19*vec2(fb(p*3.),fb(p*3.+18.));
  float lines=fb(p*vec2(45.,6.));
  vec2 w=world.xz*vec2(17.,8.)+vec2(time*6.,-time*7.);
  vec2 rip=vec2(fb(w),fb(w+41.))-.5;
  normal=normalize(normal+vec3(rip.x*.21,(lines-.5)*.11,rip.y*.16+(lines-.5)*.19*curl));
  float fres=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
  vec3 refl=reflect(-eye,normal);
  // Spectral attenuation through the actual folded section.
  vec3 trans=exp(-vec3(2.35,.93,1.18)*depthM);
  float veil=fb(p*vec2(4.,1.7));
  float under=max(0.,-normal.y);
  float sun=clamp(dot(normal,normalize(vec3(.4,.8,-.25))),0.,1.);
  vec3 base=mix(vec3(.009,.20,.27),vec3(.01,.47,.45),high);
  base=mix(base,vec3(.035,.38,.43),smoothstep(3.2,6.,world.x));
  base+=vec3(.08,.14,.12)*sun;
  base+=vec3(.47,.37,.38)*trans*(.56+.68*veil)*(.64+.36*under);
  base+=vec3(.35,.22,.2)*under*tube*(.27+veil);
  base+=vec3(.0,.045,.045)*tube*curl;
  base+=vec3(.18,.22,.2)*(veil-.5)*curl*(1.-.59*tube);
  base+=vec3(.125,.153,.14)*(lines-.5)*curl;
  base+=vec3(.1,.13,.13)*rip.x;
  base+=vec3(.03,.07,.07)*curl*tube*high;
  base*=1.-.23*curl*(1.-high)*(1.-tube);
  vec3 skyLight=mix(vec3(.06,.32,.4),vec3(.72,.86,.96),smoothstep(-.04,.45,refl.y));
  skyLight=mix(skyLight,sky(refl),.36*sun*high*smoothstep(.04,.3,refl.y));
  vec3 c=mix(base,skyLight,.036+.44*fres+.27*sun*high);
  c+=vec3(.17,.24,.28)*pow(max(0.,dot(refl,normalize(vec3(-.6,.24,-.76)))),510.);
  vec2 lace=p*vec2(5.,4.);
  float fine=fb(lace*2.);
  float vein=abs(fb(lace+fine*2.)-.49);
  float foam=(1.-smoothstep(.009,.051,vein))*smoothstep(.44,.67,fb(p*1.65)+.13*fine);
  float wash=smoothstep(-1.9,.45,world.z)*(1.-smoothstep(4.,7.,world.x))*(1.-high);
  float mask=max(wash,.49*curl*(1.-high)+.07);
  c=mix(c,vec3(.82,.95,1.),foam*mask*mix(.82,.14,tube));
  float churn=(1.-smoothstep(.2,1.15,abs(world.z-.25)))*smoothstep(3.65,4.35,world.x)
             *(1.-smoothstep(4.5,5.55,world.x))*(1.-smoothstep(2.12,2.52,world.y));
  c=mix(c,vec3(.69,.85,.88),churn*(.36+.6*veil));
  float spent=smoothstep(-.32,.95,world.z)*(1.-smoothstep(2.9,4.38,world.y));
  float trail=spent*smoothstep(3.,4.7,world.x)*(1.-smoothstep(5.,7.,world.x));
  c=mix(c,vec3(.73,.88,.92),spent*(.07+.20*veil)+trail*(.1+.58*foam+.18*fine));
  float glint=pow(max(0.,dot(refl,normalize(vec3(.24,.08,-1.)))),15.);
  c+=tube*glint*vec3(.33,.37,.38)*smoothstep(.49,.81,rip.x+.5)*smoothstep(.08,.84,normal.y)*(1.-high);
  float distanceToSea=length(world.xz);
  c=mix(c,vec3(.56,.71,.83),.39*tube*smoothstep(4.,12.,distanceToSea)*(1.-high));
  c=mix(c,vec3(.66,.8,.88),smoothstep(7.,46.,distanceToSea));
  vec3 shoulder=max(c-.64,0.);
  c=min(c,.64)+.345*(1.-exp(-shoulder/.345));
  gl_FragColor=vec4(c,1.);
}`;async function E(){let w=new URLSearchParams(location.search),E=[`lite`,`realtime`].includes(w.get(`quality`)),re=await fetch(w.get(`cache`)||new URL(``+new URL(`peel-DyZIzRRd.bin`,import.meta.url).href,``+import.meta.url));if(!re.ok)throw Error(`Missing wave cache`);let D=ee(await re.arrayBuffer(),E),O=new e({antialias:!E,preserveDrawingBuffer:w.has(`frame`)}),k=O.domElement;document.body.append(k);let A=new d,j=new h(46,1,.025,500),M=6138;function ie(){return M=Math.imul(M,1664525)+1013904223>>>0,M/4294967296}let N=new Uint8Array(65536);for(let e=0;e<N.length;e++)N[e]=ie()*256;let P=new l(N,256,256,b);P.magFilter=r,P.minFilter=y,P.wrapS=P.wrapT=v,P.generateMipmaps=!0,P.needsUpdate=!0;let F={speed:{value:D.speed},grain:{value:P},time:{value:0},tube:{value:0}},I=`
  attribute float column;
  varying float depthM;
  varying vec3 world;
  varying vec3 N;
  varying float arc;
  void main(){
    arc=float(gl_VertexID%${D.stride})*${13.68/(D.stride-5)};
    depthM=column;
    world=position;
    N=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,L=new m,ae=new t(D.positions,3).setUsage(u),oe=new t(D.normals,3).setUsage(u),R=new t(D.thickness,1).setUsage(u);L.setAttribute(`column`,R),L.setAttribute(`position`,ae),L.setAttribute(`normal`,oe),L.setIndex(new t(D.index,1));let z=new _(L,new n({vertexShader:I,fragmentShader:ne,uniforms:F,defines:E?{LITE:1}:{}}));z.frustumCulled=!1,A.add(z),A.add(new _(new i(290,32,16),new n({uniforms:F,vertexShader:I,side:1,fragmentShader:T+`
    void main(){gl_FragColor=vec4(sky(normalize(world-cameraPosition)),1.);}`})));let B=new f().copy(new g(1,1)),V=new d,H=new p(1,1,{depthTexture:new o(1,1)}),U=new c;F.waterDepth={value:H.depthTexture},F.inverseSize={value:U};let W=new _(new g(2,2),new n({depthTest:!1,depthWrite:!1,uniforms:{surface:{value:H.texture}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 v;uniform sampler2D surface;
      void main(){gl_FragColor=texture2D(surface,v);}`}));W.frustumCulled=!1,V.add(W);let{count:se,origins:ce,records:le,motion:ue}=x(D,E);B.instanceCount=se,B.setAttribute(`motion`,new a(ue,4)),B.setAttribute(`source`,new a(ce,3)),B.setAttribute(`launch`,new a(le,4));let G=new _(B,new n({uniforms:F,transparent:!0,depthWrite:!1,defines:E?{LITE:1}:{},vertexShader:S,fragmentShader:C}));G.frustumCulled=!1,V.add(G);let K=w.get(`view`)===`tube`,q=w.has(`frame`),J=!1,Y=0,X=0,Z=Number(w.get(`frame`)||0);function Q(e){if(D.sample(e*24),R.needsUpdate=ae.needsUpdate=oe.needsUpdate=!0,F.time.value=e,F.tube.value=+K,K){let e=te(D);j.position.set(e,2.84,.25),j.lookAt(e+1.02+Y,3.12+X,-6)}else j.position.set(8.28+Math.sin(Y)*1.3,3.03+X,1.65+3*Math.sin(Y)),j.lookAt(2.4,3.27,-2.35);O.setRenderTarget(H),O.render(A,j),O.setRenderTarget(null),O.render(V,j)}function $(){j.aspect=innerWidth/innerHeight,j.fov=K?72:48,j.updateProjectionMatrix(),O.setPixelRatio(Math.min(1,1080/innerHeight)*(E?.5:1)),O.setSize(innerWidth,innerHeight),H.setSize(k.width,k.height),U.set(1/k.width,1/k.height),Q(Z)}if(addEventListener(`resize`,$),$(),w.has(`frame`))window.draw=e=>(Q(e),k.toDataURL());else{let e=document.createElement(`nav`);e.innerHTML=`<button>Outside</button><button>Tube</button><button>Pause</button><button>¼ speed</button>`,document.body.append(e);let[t,n,r,i]=e.children;function a(){t.setAttribute(`aria-pressed`,!K),n.setAttribute(`aria-pressed`,K),r.textContent=q?`Play`:`Pause`,i.setAttribute(`aria-pressed`,J),$()}t.onclick=n.onclick=e=>{K=e.target===n,Y=X=0,a()},r.onclick=()=>{q=!q,a()},i.onclick=()=>{J=!J,a()},a(),k.onpointerdown=e=>k.setPointerCapture(e.pointerId),k.onpointermove=e=>{k.hasPointerCapture(e.pointerId)&&(Y=s.clamp(Y-e.movementX*.006,-.68,.68),X=s.clamp(X+e.movementY*.006,-.42,.74),q&&Q(Z))};let o=performance.now();O.setAnimationLoop(e=>{q||(Z+=Math.min(.08,(e-o)/1e3)*(J?.25:1),Q(Z)),o=e})}}export{E as startBarrel};