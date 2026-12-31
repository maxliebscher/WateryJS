const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./native-I2S6EK6-.js","./three.core-BkCwB-2w.js","./three.webgpu-JlT9n-Db.js","./three.tsl-DNG-aDn0.js","./inputs-C4V0-K5h.js","./meadow-CxjRlkcm.js","./bed-KzFGIVuH.js","./plant-data-BEJWZw15.js"])))=>i.map(i=>d[i]);
import{B as e,Co as t,Dr as n,Fs as r,Gi as i,I as a,In as o,Is as s,It as c,Jr as l,Kr as u,Nn as d,Ps as f,Pt as p,Q as m,So as h,V as g,Zi as _,Zr as v,ba as y,do as b,et as x,jr as S,lo as C,pn as w}from"./three.core-BkCwB-2w.js";import{i as T,n as E,r as D,t as O}from"./inputs-C4V0-K5h.js";import{d as k,o as A,s as j}from"./spectrum-DQ_T49wJ.js";import{t as M}from"./fft-YDDTvmId.js";import{t as N}from"./preload-helper-HclGiUj8.js";import{n as P}from"./BufferGeometryUtils-DYJN1Lnt.js";import{n as F,t as I}from"./rig-DTcT5TCC.js";function L(e,t,n){let r=Math.max(n-Math.abs(e-t),0);return Math.min(e,t)-.25*r*r/n}function R(e=0){let t=new o(1,4);t.deleteAttribute(`normal`),t.deleteAttribute(`uv`);let n=P(t,1e-5);t.dispose();let i=n.attributes.position,a=new r,s=[],c=[],l=e*2.39,d=.28*Math.cos(l),f=.19*Math.sin(l+.58);for(let e=0;e<i.count;e++){a.fromBufferAttribute(i,e);let{x:t,y:n,z:r}=a,o=Math.tanh(12*(r+.37*t-.19-.14*Math.sin(l))),p=(e,i,a,o)=>o/Math.max(.15,t*e+n*i+r*a),m=.958+.065*Math.sin(t*5.31+2.17*r+l)*Math.cos(3.2*n-2.42*t)+.027*Math.sin(9.82*r+5.88*n-l)+.024*Math.sin(11.9*t+3.33*r+l);m=L(m,p(d,1,f,.752-.079*o+.021*Math.sin(t*11+l)),.17),m=L(m,p(.82,.59,-.34,.73+.065*o),.104),m=L(m,p(-.34,.36,-.86,.823+.064*Math.sin(l)),.154),m=L(m,p(-.92,-.22,.31,.869+.03*Math.cos(l)),.092),a.multiplyScalar(m),a.y=Math.min(.932,a.y),a.z*=.938+.044*Math.sin(l);let h=u.smoothstep(a.y,-.35,.61),g=(1-.23*(1-u.smoothstep(Math.abs(a.y+t*d+r*f-.32),0,.084)))*(.775+.226*h+.059*Math.cos(4*t-3*r+l)+.031*o);c.push(g,g*(1.025-.044*h),g*(.924+.043*h)),s.push(t,r),i.setXYZ(e,a.x,a.y,a.z)}return n.setAttribute(`uv`,new w(s,2)),n.setAttribute(`color`,new w(c,3)),n.computeVertexNormals(),n.computeBoundingSphere(),n}function ee(e,t,n,i){let o=new a,s=new r,u=new r;if(t.length!==4*n*n)throw RangeError(`Survey size`);for(let t of e){if(!t?.geometry?.attributes?.position||!t.geometry.attributes.normal)throw TypeError(`Expected meshes with positions and normals`);t.updateWorldMatrix(!0,!1),o.expandByObject(t)}for(let e=0;e<t.length;e+=4)t[e+1]=c.toHalfFloat(-65504),t[e+2]=t[e+3]=0;if(o.isEmpty()){i.set(0,0,0,0);return}o.expandByScalar(.04),i.set(o.min.x,o.min.z,1/(o.max.x-o.min.x),1/(o.max.z-o.min.z));let d=new Float32Array(n*n).fill(-1/0),f=new l;for(let r of e){let{index:e,attributes:{position:a,normal:o}}=r.geometry;f.getNormalMatrix(r.matrixWorld);let l=new Float32Array(a.count*5);for(let e=0;e<a.count;e++){s.fromBufferAttribute(a,e).applyMatrix4(r.matrixWorld),u.fromBufferAttribute(o,e).applyMatrix3(f).normalize();let t=e*5;l[t]=(s.x-i.x)*i.z*n-.5,l[t+1]=(s.z-i.y)*i.w*n-.5,l[t+2]=s.y,l[t+3]=u.x,l[t+4]=u.z}let p=t=>5*(e?e.getX(t):t);for(let r=0;r<(e?.count??a.count);r+=3){let e=p(r),i=p(r+1),a=p(r+2),o=l[e],s=l[e+1],u=l[i],f=l[i+1],m=l[a],h=l[a+1],g=(u-o)*(h-s)-(f-s)*(m-o);if(Math.abs(g)<1e-8)continue;let _=Math.max(0,Math.ceil(Math.min(o,u,m))),v=Math.min(n-1,Math.floor(Math.max(o,u,m))),y=Math.max(0,Math.ceil(Math.min(s,f,h))),b=Math.min(n-1,Math.floor(Math.max(s,f,h)));for(let r=y;r<=b;r++)for(let p=_;p<=v;p++){let _=((p-o)*(h-s)-(r-s)*(m-o))/g,v=((r-s)*(u-o)-(p-o)*(f-s))/g,y=1-_-v;if(Math.min(y,_,v)<-1e-6)continue;let b=y*l[e+2]+_*l[i+2]+v*l[a+2],x=r*n+p;b<=d[x]||(d[x]=b,t[x*4+1]=c.toHalfFloat(b),t[x*4+2]=c.toHalfFloat(y*l[e+3]+_*l[i+3]+v*l[a+3]),t[x*4+3]=c.toHalfFloat(y*l[e+4]+_*l[i+4]+v*l[a+4]))}}}}var z=2*Math.PI,B=(e,t)=>e<t/2?e:e-t,V=Object.freeze({period:48,swell:Object.freeze({scale:.5,shortest:2.4,size:128}),ripple:Object.freeze({scale:1.15,shortest:.2,longest:4.5,size:256})});function H(e,t,n,r){let{scale:i,shortest:a,longest:o=1/0,size:s}=n,c=t.n,l=t.length;if(!Number.isInteger(s)||s<c||s&s-1)throw RangeError(`Wave grid must be a power of two, at least the spectrum width`);if(!Number.isFinite(i)||!(i>=0)||!(a>0)||!(o>a))throw RangeError(`Invalid wave band filter`);let u=[],d=[],f=[],p=[],m=new Uint8Array(s),h=z/a,g=z/o,_=0;for(let t=0;t<c;t++)for(let n=0;n<c;n++){let a=4*(n+t*c),v=e[a],y=e[a+1];if(!v&&!y)continue;let b=B(n,c),x=B(t,c),S=z*Math.hypot(b,x)/l,C=i/(1+(S/h)**8);if(Number.isFinite(o)&&(C*=1-1/(1+(S/g)**8)),C<1e-4)continue;let w=(b+s)%s,T=(x+s)%s;u.push(w+T*s),d.push(v*C),f.push(y*C),p.push(z*e[a+2]/r),m[T]=1,_+=.5*(v*v+y*y)*C*C}let v=Int32Array.from(u),y=Float64Array.from(d),b=Float64Array.from(f),x=Float64Array.from(p),S=s*s,C=l/s,w=s-1,T=0,E,D,O,k,A,j,N;function P(){let e=new Float32Array(4*S);for(let t=0;t<v.length;t++){let n=4*v[t];e[n]=y[t],e[n+1]=b[t],e[n+2]=x[t]}return{size:s,spacing:C,coefficients:e}}function F(){if(A||(A=new Float32Array(S),j=new Float32Array(S),N=new Float32Array(S)),E===void 0)return;let e=E;D?(O.fill(0),k.fill(0)):(D=M(s),O=new Float64Array(S),k=new Float64Array(S));let t=e-Math.floor(e/r)*r;for(let e=0;e<v.length;e++){let n=x[e]*t,r=Math.cos(n),i=Math.sin(n),a=v[e];O[a]+=y[e]*r+b[e]*i,k[a]+=b[e]*r-y[e]*i}D.grid(O,k,m);let n=.5/C;T=0;for(let e=0;e<s;e++){let t=e*s,r=(e+1&w)*s,i=(e-1&w)*s;for(let e=0;e<s;e++){let a=t+e,o=O[a];A[a]=o,Math.abs(o)>T&&(T=Math.abs(o)),j[a]=(O[t+(e+1&w)]-O[t+(e-1&w)])*n,N[a]=(O[r+e]-O[i+e])*n}}E=void 0}return{length:l,size:s,spacing:C,modes:v.length,rms:Math.sqrt(_),encode:P,evaluate(e,t=!1){E=e,t||F()},get ready(){return E===void 0},get height(){return F(),A},get slopeX(){return F(),j},get slopeZ(){return F(),N},get bound(){return F(),T}}}function U(e,t,n,r){let i=Math.floor(n),a=Math.floor(r),o=n-i,s=r-a,c=t-1,l=i+1&c,u=(a+1&c)*t,d=i&c,f=(a&c)*t;return(1-s)*((1-o)*e[d+f]+o*e[l+f])+s*((1-o)*e[d+u]+o*e[l+u])}function te({seed:e=0,period:t=V.period,swell:n={},ripple:r={}}={}){if(!Number.isInteger(e)||e<0||e>4294967295)throw RangeError(`Expected an unsigned 32-bit seed`);if(!(t>=8&&t<=600))throw RangeError(`Wave period must be 8–600 s`);let i={...k,period:t,length:n.length??k.length},a={...j,period:t,length:r.length??j.length},[o,s]=A([i,a],{seed:e}),c={swell:H(o,i,{...V.swell,...n},t),ripple:H(s,a,{...V.ripple,...r},t)},l=NaN;function u(e,t=!1){if(!Number.isFinite(e))throw RangeError(`Expected finite seconds`);return e===l&&(t||c.swell.ready&&c.ripple.ready)?!1:(c.swell.evaluate(e,t),c.ripple.evaluate(e,t),l=e,!0)}function d(e,t,n={}){let r=c.swell,i=c.ripple,a=e/r.spacing,o=t/r.spacing,s=e/i.spacing,l=t/i.spacing;return n.height=U(r.height,r.size,a,o)+U(i.height,i.size,s,l),n.slopeX=U(r.slopeX,r.size,a,o)+U(i.slopeX,i.size,s,l),n.slopeZ=U(r.slopeZ,r.size,a,o)+U(i.slopeZ,i.size,s,l),n}return{...c,period:t,seed:e,update:u,sample:d,get time(){return l},get bound(){return c.swell.bound+c.ripple.bound}}}var W=1.333,ne=Object.freeze({absorption:Object.freeze([.368,.098,.049]),scattering:.107,anisotropy:.842,diffuse:Object.freeze([.24,.12,.085])}),re=Object.freeze({sun:Object.freeze([1,.956,.875]),irradiance:2.84,watts:1e3,ambient:Object.freeze([.251,.495,.682]),bounce:.32,zenith:Object.freeze([.14,.29,.54]),horizon:Object.freeze([.56,.64,.72]),haze:395}),ie=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2];function G(e){let t=Math.hypot(e[0],e[1],e[2]);if(!(t>1e-12))throw RangeError(`Expected a non-zero vector`);return[e[0]/t,e[1]/t,e[2]/t]}function K(e,t,n){let r=ie(t,e),i=1-n*n*(1-r*r);if(i<0)return null;let a=n*r+Math.sqrt(i);return[n*e[0]-a*t[0],n*e[1]-a*t[1],n*e[2]-a*t[2]]}function ae(e,t){let n=t*t*(1-e*e);if(n>=1)return 1;let r=Math.sqrt(1-n),i=(t*e-r)/(t*e+r),a=(e-t*r)/(e+t*r);return .5*(i*i+a*a)}Math.asin(1/W);function oe(e){let t=G(e);if(t[1]<=.05)throw RangeError(`The lagoon study needs the sun above the horizon`);let n=K([-t[0],-t[1],-t[2]],[0,1,0],1/W),r=[-n[0],-n[1],-n[2]],i=1-ae(t[1],1/W);return{air:t,water:r,cosAir:t[1],cosWater:r[1],transmittance:i,beam:i*t[1]/r[1]}}function q(e,t,n,r=[0,0]){let i=e.air,a=Math.hypot(t,1,n),o=K([-i[0],-i[1],-i[2]],[-t/a,1/a,-n/a],1/W);return r[0]=o[0]/-o[1]+e.water[0]/e.water[1],r[1]=o[2]/-o[1]+e.water[2]/e.water[1],r}function se(e,t=1e-4){let n=q(e,t,0),r=q(e,-t,0),i=q(e,0,t),a=q(e,0,-t);return[(n[0]-r[0])/(2*t),(i[0]-a[0])/(2*t),(n[1]-r[1])/(2*t),(i[1]-a[1])/(2*t)]}function ce(e,t,n=ne){let r=[.2126,.7152,.0722],i=0;for(let a=0;a<3;a++)i+=r[a]*Math.exp(-n.diffuse[a]*e/t.cosWater);return i}var le=Object.freeze({depths:Object.freeze([.62,1.35,2.5]),cap:7,margin:12,texels:1024});function ue(e,t,n={}){let{depths:r,cap:i,margin:a,texels:o}={...le,...n};if(!Array.isArray(r)||r.length!==3||!r.every((e,t)=>e>0&&(!t||e>r[t-1])))throw RangeError(`Expected three increasing layer depths`);if(!(i>1)||!Number.isInteger(a)||a<2||!Number.isInteger(o)||o<64)throw RangeError(`Invalid caustic settings`);let s=e.ripple,c=s.size,l=s.length,u=l/c,d=c-1,f=c+2*a+1,p=f*f,m=new Float32Array(c*c),h=new Float32Array(c*c),g=new Float32Array(c*c),_=new Float32Array(c*c),v=new Float32Array(c*c),y=new Float32Array(c*c),b=r.map(e=>({depth:e,position:new Float32Array(p*3),intensity:new Float32Array(p),scale:1,reach:0,peak:0})),x=new Int32Array(p);for(let e=0;e<f;e++)for(let t=0;t<f;t++)x[t+e*f]=(t-a&d)+(e-a&d)*c;for(let e of b)for(let t=0;t<f;t++)for(let n=0;n<f;n++){let r=3*(n+t*f);e.position[r]=(n-a)*u,e.position[r+1]=(t-a)*u}let S=new Uint32Array((f-1)*(f-1)*6);for(let e=0,t=0;e<f-1;e++)for(let n=0;n<f-1;n++){let r=n+e*f,i=r+1,a=r+f+1,o=r+f;S[t++]=r,S[t++]=i,S[t++]=a,S[t++]=r,S[t++]=a,S[t++]=o}let C=t.air,w=t.water[0]/t.water[1],T=t.water[2]/t.water[1],E=-C[0],D=-C[1],O=-C[2],k=1/W,A=0;function j(){let e=s.slopeX,t=s.slopeZ;for(let n=0;n<c*c;n++){let r=1/Math.sqrt(e[n]*e[n]+1+t[n]*t[n]),i=-e[n]*r,a=r,o=-t[n]*r,s=i*E+a*D+o*O,c=1-k*k*(1-s*s),l=k*s+Math.sqrt(Math.max(c,0)),u=k*E-l*i,d=k*D-l*a,f=k*O-l*o;m[n]=u/-d+w,h[n]=f/-d+T}let n=.5/u;for(let e=0;e<c;e++)for(let t=0;t<c;t++){let r=t+e*c,i=(t+1&d)+e*c,a=(t-1&d)+e*c,o=t+(e+1&d)*c,s=t+(e-1&d)*c;g[r]=(m[i]-m[a])*n,_[r]=(m[o]-m[s])*n,v[r]=(h[i]-h[a])*n,y[r]=(h[o]-h[s])*n}}function M(e){let t=e.depth,n=e.position,r=e.intensity,o=0;for(let e=0;e<p;e++){let s=x[e],c=t*m[s],l=t*h[s],d=e%f,p=(e-d)/f;n[3*e]=(d-a)*u+c,n[3*e+1]=(p-a)*u+l;let b=Math.abs(Math.abs(c)>Math.abs(l)?c:l);b>o&&(o=b);let S=(1+t*g[s])*(1+t*y[s])-t*t*_[s]*v[s],C=1/Math.max(Math.abs(S),1e-4);r[e]=C/(1+C/i)}let s=0;for(let e=a;e<a+c;e++)for(let t=a;t<a+c;t++){let i=t+e*f,a=i+1,o=i+f+1,c=i+f;s+=J(n,r,i,a,o)+J(n,r,i,o,c)}let d=l*l/s,b=0;for(let e=0;e<p;e++)r[e]*=d,r[e]>b&&(b=r[e]);e.scale=d,e.reach=o,e.peak=b}function N(){j();for(let e of b)M(e);A++}function P(e,t,n){let r=b[e],i=r.position,o=r.intensity;t-=Math.floor(t/l)*l,n-=Math.floor(n/l)*l;let s=r.reach+1.5*u,c=Math.max(0,Math.floor((t-s)/u)+a),d=Math.min(f-2,Math.floor((t+s)/u)+a),p=Math.max(0,Math.floor((n-s)/u)+a),m=Math.min(f-2,Math.floor((n+s)/u)+a),h=0;for(let e=p;e<=m;e++)for(let r=c;r<=d;r++){let a=r+e*f,s=a+1,c=a+f+1,l=a+f;h+=de(i,o,a,s,c,t,n)+de(i,o,a,c,l,t,n)}return h}function F(e,t,n){let r=t/l*o-.5,i=n/l*o-.5,a=Math.floor(r),s=Math.floor(i),c=r-a,u=i-s,d=(t,n)=>P(e,(t+.5)*l/o,(n+.5)*l/o);return(1-u)*((1-c)*d(a,s)+c*d(a+1,s))+u*((1-c)*d(a,s+1)+c*d(a+1,s+1))}function I(e,t=96){let n=0;for(let r=0;r<t;r++)for(let i=0;i<t;i++)n+=P(e,(i+.5)*l/t,(r+.5)*l/t);return n/(t*t)}return{layers:b,index:S,side:f,count:p,length:l,texels:o,margin:a,update:N,irradiance:P,sample:F,mean:I,get version(){return A},get stats(){return b.map(e=>({depth:e.depth,scale:e.scale,peak:e.peak,reach:e.reach}))}}}function J(e,t,n,r,i){let a=e[3*n],o=e[3*n+1],s=e[3*r],c=e[3*r+1],l=e[3*i],u=e[3*i+1];return .5*Math.abs((s-a)*(u-o)-(l-a)*(c-o))*(t[n]+t[r]+t[i])/3}function de(e,t,n,r,i,a,o){let s=e[3*n],c=e[3*n+1],l=e[3*r],u=e[3*r+1],d=e[3*i],f=e[3*i+1],p=(u-f)*(s-d)+(d-l)*(c-f);if(p===0)return 0;let m=((u-f)*(a-d)+(d-l)*(o-f))/p,h=((f-c)*(a-d)+(s-d)*(o-f))/p,g=1-m-h;return m>=0&&h>=0&&g>=0?m*t[n]+h*t[r]+g*t[i]:0}var Y=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function fe(e,t,n){let[r,i,a]=n;return t<r?1+(e[0]-1)*Y(0,r,t):t<i?e[0]+(e[1]-e[0])*(t-r)/(i-r):t<a?e[1]+(e[2]-e[1])*(t-i)/(a-i):e[2]+(1-e[2])*Y(a,a*2.6,t)}function pe(e,t,n){if(n[3]<=0)return 1;let r=e[0]-n[0],i=e[1]-n[1],a=e[2]-n[2],o=r*r+i*i+a*a,s=r*t[0]+i*t[1]+a*t[2],c=o-n[3]*n[3],l=s*s-c,u=Math.sqrt(Math.max(0,n[3]*n[3]-l))-n[3],d=-s-Math.sqrt(Math.max(l,0));if(s>=0)return 1;let f=Math.min(1,Math.max(0,4*u/Math.max(d,1e-4)));return f*f*(3-2*f)}function me({sea:e,caustics:t,sun:n,level:r=0,spheres:i=[],sky:a=re}){let o=t.layers.map(e=>e.depth),s=se(n);return function(c,l,u,d=[0,1,0]){if(![c,l,u,...d].every(Number.isFinite))throw RangeError(`Expected a finite receiver`);let f=r-l,p=[c,l,u];if(f<=0){let e=1;for(let t of i)e*=pe(p,n.air,t);let t=Math.max(0,d[0]*n.air[0]+d[1]*n.air[1]+d[2]*n.air[2]);return{irradiance:a.watts*t*e,flat:a.watts*t*e,focus:1,swell:1,shade:e,depth:f,medium:`air`}}let m=n.water,h=c+m[0]/m[1]*f,g=u+m[2]/m[1]*f,_=e.swell,v=h/_.spacing,y=g/_.spacing,b=(e,t,n)=>U(e,_.size,t,n),x=b(_.slopeX,v,y),S=b(_.slopeZ,v,y),C=(b(_.slopeX,v+1,y)-x)/_.spacing,w=(b(_.slopeZ,v+1,y)-S)/_.spacing,T=(b(_.slopeX,v,y+1)-x)/_.spacing,E=(b(_.slopeZ,v,y+1)-S)/_.spacing,D=s[0]*x+s[1]*S,O=s[2]*x+s[3]*S,k=1+f*(s[0]*C+s[1]*w),A=f*(s[0]*T+s[1]*E),j=f*(s[2]*C+s[3]*w),M=1+f*(s[2]*T+s[3]*E),N=Math.min(1.8,Math.max(.55,1/Math.max(k*M-A*j,.3))),P=h-f*D,F=g-f*O,I=[0,1,2].map(e=>t.sample(e,P,F)),L=fe(I,f,o)*N,R=1;for(let e of i)R*=pe(p,m,e);let ee=Math.max(0,d[0]*m[0]+d[1]*m[1]+d[2]*m[2]),z=a.watts*n.beam*ce(f,n)*ee*R;return{irradiance:z*L,flat:z,focus:L,swell:N,layers:I,shade:R,depth:f,medium:`water`,map:[P,F]}}}var X=e=>[...O.map(e=>`uniform vec4 `+e+`;`),`uniform vec4 lgStones[6];`,...e.map(e=>`uniform highp sampler2D `+e+`;`)].join(`
`),he=`
#define LG_PI 3.14159265
#define LG_IOR 1.333
float lgHash(vec2 p){
  vec3 q=fract(vec3(p.x,p.y,p.x)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float lgNoise(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  float a=lgHash(i),b=lgHash(i+vec2(1.,0.)),c=lgHash(i+vec2(0.,1.)),d=lgHash(i+vec2(1.,1.));
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
vec3 lgNoiseD(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);
  float a=lgHash(i),b=lgHash(i+vec2(1.,0.)),c=lgHash(i+vec2(0.,1.)),d=lgHash(i+vec2(1.,1.));
  float k1=b-a,k2=c-a,k4=a-b-c+d;
  return vec3(a+k1*u.x+k2*u.y+k4*u.x*u.y,du*vec2(k1+k4*u.y,k2+k4*u.x));
}
float lgFresnel(float ci,float eta){
  float st=eta*eta*(1.-ci*ci);
  if(st>=1.)return 1.;
  float ct=sqrt(1.-st);
  float rs=(eta*ci-ct)/(eta*ci+ct),rp=(ci-eta*ct)/(ci+eta*ct);
  return .5*(rs*rs+rp*rp);
}
// Warm grey sand: broad patches, grain and dark specks. Below the pixel
// footprint the specks are replaced by their mean, never by noise.
vec3 lgSandColour(vec3 p,float fp){
  float broad=.6*lgNoise(p.xz*.31+3.7)+.4*lgNoise(p.xz*1.7);
  vec3 c=mix(vec3(.39,.273,.163),vec3(.73,.508,.317),broad);
  float fine=1.-smoothstep(.001,.009,fp);
  float grain=lgNoise(p.xz*95.)-.5;
  float speck=smoothstep(.72,.93,lgNoise(p.xz*172.));
  c*=1.+grain*.29*fine;
  c*=1.-.235*mix(.04,speck,fine);
  return c;
}
// Small wind-sorted ripples in patches and grain relief, as a slope.
vec2 lgSandSlope(vec2 xz,float fp){
  float turn=1.7*lgNoise(xz*.17+9.1);
  vec2 dir=vec2(cos(turn),sin(turn));
  vec3 w=lgNoiseD(xz*1.9);
  float ph=48.*dot(xz,dir)+3.*w.x;
  float zone=smoothstep(.35,.75,lgNoise(xz*.45+1.3));
  float amp=.0036*zone*(1.-smoothstep(.01,.035,fp));
  vec2 g=amp*cos(ph)*(48.*dir+5.7*w.yz);
  vec3 n1=lgNoiseD(xz*31.);
  g+=n1.yz*.017*(1.-smoothstep(.004,.014,fp));
  return g;
}
vec3 lgStoneColour(vec3 p,float fp){
  vec2 q=p.xz+p.y*vec2(.71,-.37);
  float n=.55*lgNoise(q*7.)+.45*lgNoise(q*19.+5.);
  vec3 c=mix(vec3(.256,.228,.201),vec3(.591,.525,.455),n);
  float fine=1.-smoothstep(.0015,.008,fp);
  float dark=smoothstep(.69,.935,lgNoise(q*156.+p.y*vec2(-83.5,108.3)));
  c*=1.-.37*mix(.035,dark,fine);
  return c;
}
vec3 lgLandColour(vec3 p){
  float n=.5*lgNoise(p.xz*.05)+.3*lgNoise(p.xz*.21)+.2*lgNoise(p.xz*.9);
  return mix(vec3(.335,.325,.305),vec3(.425,.425,.415),n);
}
// Caustic layers are depth samples of one photon mesh; blend between them,
// fade from flat water at the surface and blur out below the last layer.
float lgLayerMix(vec3 c,float d){
  if(d<lgLayers.x)return mix(1.,c.r,smoothstep(0.,lgLayers.x,d));
  if(d<lgLayers.y)return mix(c.r,c.g,(d-lgLayers.x)/(lgLayers.y-lgLayers.x));
  if(d<lgLayers.z)return mix(c.g,c.b,(d-lgLayers.y)/(lgLayers.z-lgLayers.y));
  return mix(c.b,1.,smoothstep(lgLayers.z,lgLayers.z*2.6,d));
}
// Irradiance of the refracted sun relative to flat water at a receiver
// depth. The entry point of the sun ray on the mean surface indexes the
// ripple map; the long swell tilts it (sway) and focuses it (Jacobian).
float lgFocus(vec3 p,float depth,vec2 gx,vec2 gy){
  vec2 entry=p.xz+lgSunW.xz/lgSunW.y*depth;
  float texel=2.*lgTiles.w,metre=lgTiles.y*texel;
  vec2 su=entry/lgTiles.y+lgTiles.w;
  vec3 s0=textureLod(lgSwell,su,0.).xyz;
  vec3 s1=textureLod(lgSwell,su+vec2(texel,0.),0.).xyz;
  vec3 s2=textureLod(lgSwell,su+vec2(0.,texel),0.).xyz;
  vec4 m=lgSwellM;
  vec2 shift=vec2(m.x*s0.y+m.y*s0.z,m.z*s0.y+m.w*s0.z);
  vec2 ex=(s1.yz-s0.yz)/metre,ez=(s2.yz-s0.yz)/metre;
  float a=1.+depth*(m.x*ex.x+m.y*ex.y),b=depth*(m.x*ez.x+m.y*ez.y);
  float c=depth*(m.z*ex.x+m.w*ex.y),d=1.+depth*(m.z*ez.x+m.w*ez.y);
  float swell=clamp(1./max(a*d-b*c,.3),.55,1.8);
  vec2 u=(entry-depth*shift)/lgTiles.x;
  // Finite solar disc and receiver footprint. At depth even a
  // magnified receiver sees a blur, not a single projected ray.
  float footprint=max(depth*.0079/lgTiles.x,max(length(gx),length(gy)));
  float level=log2(max(1.,footprint*float(textureSize(lgCaustic,0).x)));
  vec3 layers=textureLod(lgCaustic,u,level).rgb;
  vec3 average=textureLod(lgCaustic,vec2(.5),16.).rgb;
  return lgLayerMix(layers/max(average,vec3(.01)),depth)*swell;
}
float lgSphereShadow(vec3 ro,vec3 rd,vec4 s){
  if(s.w<=0.)return 1.;
  vec3 oc=ro-s.xyz;
  float b=dot(oc,rd),c=dot(oc,oc)-s.w*s.w,h=b*b-c;
  float d=sqrt(max(0.,s.w*s.w-h))-s.w;
  float t=-b-sqrt(max(h,0.));
  if(b>=0.)return 1.;
  return smoothstep(0.,1.,4.*d/max(t,1e-4));
}
float lgSphereOcclusion(vec3 p,vec3 n,vec4 s){
  if(s.w<=0.)return 1.;
  vec3 r=s.xyz-p;
  float l=length(r);
  if(l<s.w*1.05)return 1.;
  return 1.-.8*max(dot(n,r/l),0.)*s.w*s.w/(l*l);
}
float lgShadow(vec3 p,vec3 l){
  float s=1.;
  for(int i=0;i<6;i++)s*=lgSphereShadow(p,l,lgStones[i]);
  return s;
}
// Irradiance/pi under water at depth: refracted beam (focused, shadowed),
// attenuated sky light from the dome and light returned by the sand.
vec3 lgUnder(vec3 n,float depth,float focus,float shade,float ao){
  vec3 beam=lgSunColor.rgb*(lgSun.w*lgSunW.w)*exp(-lgDown.rgb*depth/lgSunW.y);
  vec3 sky=lgSkyE.rgb*.92*exp(-lgDown.rgb*depth);
  float dome=.58+.42*n.y,bounce=lgSkyE.w*(.5-.5*n.y);
  // Filmic shoulder on the resolved beam, retaining the underlying
  // radiometric measurement for probes. Suppress isolated fold flashes.
  float film=.504+.27*min(1.22,focus)+1.52*(1.-exp(-.65*max(0.,focus-1.16)));
  return (beam*max(dot(n,lgSunW.xyz),0.)*film*shade+(sky*dome+(sky+beam*lgSunW.y)*bounce)*ao)/LG_PI;
}
vec3 lgAirLit(vec3 n,float shade,float ao){
  return (lgSunColor.rgb*lgSun.w*max(dot(n,lgSun.xyz),0.)*shade+lgSkyE.rgb*(.58+.42*n.y)*ao)/LG_PI;
}
`,Z=`
vec4 lgGround(vec3 p,vec3 geo,vec3 tint,vec3 dpx,vec3 dpy){
  vec3 n=normalize(geo);
  float fp=max(length(dpx),length(dpy));
  float depth=lgLevel.x-p.y;
  bool leaf=lgKind.x>1.5,stone=lgKind.x>.5&&!leaf;
  vec3 albedo;
  if(leaf){
    // Double-sided tissue transmits part of the backlight. Diffuse
    // wrap softens thin edges without a transparent pass or sorting.
    n=normalize(n*sign(dot(n,lgSunW.xyz))+.29*lgSunW.xyz);
    albedo=tint;
  }else if(stone){
    albedo=lgStoneColour(p,fp);
    vec3 b=lgNoiseD(p.xz*23.+p.y*11.);
    n=normalize(n+vec3(b.y,0.,b.z)*.05*(1.-smoothstep(.003,.012,fp)));
  }else{
    albedo=lgSandColour(p,fp)*tint;
    vec2 g=lgSandSlope(p.xz,fp)*clamp(n.y*2.-1.,0.,1.);
    n=normalize(n-vec3(g.x,0.,g.y));
    float above=p.y-lgLevel.x;
    albedo*=1.-.28*smoothstep(-.03,.03,above)*(1.-smoothstep(.12,.7,above));
    albedo=mix(albedo,lgLandColour(p),smoothstep(.8,3.5,above));
  }
  vec3 l=depth>0.?lgSunW.xyz:lgSun.xyz;
  float shade=stone?1.:lgShadow(p,l),ao=1.;
  if(!stone&&!leaf)for(int i=0;i<6;i++)ao*=lgSphereOcclusion(p,n,lgStones[i]);
  vec3 radiance;
  if(depth>0.){
    float focus=lgFocus(p,depth,dpx.xz/lgTiles.x,dpy.xz/lgTiles.x);
    radiance=albedo*lgUnder(n,depth,focus,shade,ao);
    if(leaf){
      // A waxy edge catches the light on both sides of a ribbon.
      vec3 v=normalize(lgEye.xyz-p);
      float rim=1.-abs(dot(normalize(geo),v));
      float sheen=rim*rim*(.17+.13*min(1.7,focus));
      float lobe=clamp(dot(n,normalize(v+lgSunW.xyz)),0.,1.);
      lobe*=lobe;lobe*=lobe;lobe*=lobe;
      float gleam=(sheen+.31*lobe*lobe)*shade;
      radiance=radiance*vec3(1.23,1.04,1.12)+sqrt(max(albedo,vec3(0.)))*vec3(.39,.55,.57)*gleam;
    }
  }else radiance=albedo*lgAirLit(n,shade,ao);
  // Distance code: 1/(1+d/8). Averaging under MSAA stays monotone.
  return vec4(radiance,1./(1.+length(p-lgEye.xyz)*.125));
}
`,ge=`
vec3 lgRay(vec2 uv){return normalize(lgFwd.xyz+(2.*uv.x-1.)*lgRight.xyz+(2.*uv.y-1.)*lgUp.xyz);}
vec3 lgProject(vec3 p){
  vec3 r=p-lgEye.xyz;
  float z=dot(r,lgFwd.xyz);
  vec2 ndc=vec2(dot(r,lgRight.xyz)/(lgRight.w*lgRight.w),dot(r,lgUp.xyz)/(lgUp.w*lgUp.w))/max(z,1e-4);
  return vec3(.5+.5*ndc,z);
}
vec4 lgOpaqueAt(vec2 uv){return textureLod(lgOpaque,uv,0.);}
float lgDistance(float a){return a>1e-5?8.*(1./a-1.):1e5;}
vec3 lgWaves(vec2 xz,float detail){
  vec3 a=textureLod(lgSwell,xz/lgTiles.y+lgTiles.w,0.).xyz;
  vec3 b=textureLod(lgRipple,xz/lgTiles.x+lgTiles.z,0.).xyz;
  return a+b*detail;
}
float lgDetail(float t,float pxa){return 1.-smoothstep(.012,.06,t*pxa);}
float lgSide(vec3 o,vec3 d,float t,float side,float pxa){
  return side*(o.y+d.y*t-lgLevel.x-lgWaves(o.xz+d.xz*t,lgDetail(t,pxa)).x);
}
// First crossing of the moving surface after t0 inside the wave slab.
float lgSurface(vec3 o,vec3 d,float t0,float t1,float side,float pxa){
  float dy=abs(d.y)<1e-5?1e-5:d.y;
  float ta=(lgLevel.x+lgLevel.z-o.y)/dy,tb=(lgLevel.x-lgLevel.z-o.y)/dy;
  float lo=max(t0,min(ta,tb)),hi=min(t1,max(ta,tb));
  if(lo>=hi)return -1.;
  float pt=lo,pf=lgSide(o,d,lo,side,pxa);
  if(pf>=0.)return lo;
  for(int i=1;i<=24;i++){
    float s=float(i)/24.,t=lo+(hi-lo)*s*s;
    float f=lgSide(o,d,t,side,pxa);
    if(f>=0.){
      float a=pt,b=t,fa=pf,fb=f;
      for(int k=0;k<5;k++){
        float m=a+(b-a)*clamp(fa/(fa-fb),.15,.85);
        float fm=lgSide(o,d,m,side,pxa);
        if(fm>=0.){b=m;fb=fm;}else{a=m;fa=fm;}
      }
      return a+(b-a)*fa/(fa-fb);
    }
    pt=t;pf=f;
  }
  return -1.;
}
float lgBedHeight(vec2 xz){
  vec2 u=(xz-lgBedBox.xy)*lgBedBox.zw;
  float inside=step(0.,u.x)*step(0.,u.y)*step(u.x,1.)*step(u.y,1.);
  return mix(lgBedInfo.x,textureLod(lgBedMap,clamp(u,0.,1.),0.).x,inside);
}
float lgTraceBed(vec3 o,vec3 d,float tmax){
  float pt=0.;
  for(int i=1;i<=16;i++){
    float s=float(i)/16.,t=tmax*s*s;
    vec3 p=o+d*t;
    if(p.y<lgBedHeight(p.xz)){
      float a=pt,b=t;
      for(int k=0;k<6;k++){
        float m=.5*(a+b);
        vec3 q=o+d*m;
        if(q.y<lgBedHeight(q.xz))b=m;else a=m;
      }
      return .5*(a+b);
    }
    pt=t;
  }
  return -1.;
}
vec3 lgSolid(vec2 xz){
  vec2 u=(xz-lgSolidBox.xy)*lgSolidBox.zw;
  if(lgSolidBox.z<=0.||min(min(u.x,u.y),min(1.-u.x,1.-u.y))<0.)return vec3(-65504.,0.,0.);
  return textureLod(lgBedMap,u,0.).gba;
}
// Restrict the fine survey to intervals near actual objects. The ray
// returns the first intersection even when the object is off screen.
float lgReceiver(vec3 o,vec3 d,float floorT,float limit){
  if(lgSolidBox.z<=0.)return floorT;
  float best=floorT>0.?floorT:limit;
  for(int i=0;i<6;i++){
    vec4 sphere=lgStones[i];
    vec3 dp=sphere.xyz-o;
    float mid=dot(d,dp),r=1.72*sphere.w;
    float disc=r*r-dot(dp,dp)+mid*mid;
    if(disc<=0.||mid+r<=0.||mid-r>=best)continue;
    float extent=sqrt(disc);
    float start=max(0.,mid-extent),end=min(best,mid+extent);
    float a=start;
    for(int j=1;j<=10;j++){
      float t=mix(start,end,float(j)*.1);
      vec3 p=o+d*t;
      if(p.y<lgSolid(p.xz).x){
        float b=t;
        for(int k=0;k<6;k++){
          float m=.5*(a+b);
          vec3 q=o+d*m;
          if(q.y<lgSolid(q.xz).x)b=m;else a=m;
        }
        best=b;
        break;
      }
      a=t;
    }
  }
  return best<limit?best:floorT;
}
vec3 lgBedNormal(vec2 xz){
  float e=lgBedInfo.y;
  float hx=lgBedHeight(xz+vec2(e,0.))-lgBedHeight(xz-vec2(e,0.));
  float hz=lgBedHeight(xz+vec2(0.,e))-lgBedHeight(xz-vec2(0.,e));
  return normalize(vec3(-hx,2.*e,-hz));
}
// The bed where the opaque pass never saw it: same albedo, light and focus.
vec3 lgBedLight(vec3 b,float fp){
  vec3 solid=lgSolid(b.xz);
  bool objectHit=abs(solid.x-b.y)<.012;
  vec3 n=objectHit?normalize(vec3(solid.y,sqrt(max(.002,1.-dot(solid.yz,solid.yz))),solid.z)):lgBedNormal(b.xz);
  float depth=lgLevel.x-b.y;
  vec3 albedo=objectHit?lgStoneColour(b,fp):lgSandColour(b,fp);
  if(!objectHit&&lgBedInfo.z>0.){
    vec2 uv=(b.xz-lgCoverBox.xy)*lgCoverBox.zw;
    if(min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))>0.){
      vec4 c=textureLod(lgCover,uv,0.);
      albedo=albedo*(1.-c.a)+c.rgb;
    }
  }
  float shade=objectHit?1.:lgShadow(b,depth>0.?lgSunW.xyz:lgSun.xyz);
  vec3 radiance=vec3(0.);
  if(depth<=0.)radiance=mix(albedo,lgLandColour(b),smoothstep(.8,3.5,-depth))*lgAirLit(n,shade,1.);
  else{
    float g=max(fp,.002)/lgTiles.x;
    radiance=albedo*lgUnder(n,depth,lgFocus(b,depth,vec2(g,0.),vec2(0.,g)),shade,1.);
  }
  return radiance;
}
// Radiance leaving a bed point. Reuse the opaque pass where it saw that
// very point (screen position and distance agree), else shade it here.
vec3 lgBedRadiance(vec3 b,float fp){
  vec3 s=lgProject(b);
  float edge=smoothstep(0.,lgBedInfo.z>0.?.135:.02,min(min(s.x,s.y),min(1.-s.x,1.-s.y)));
  float trust=0.;
  vec3 seen=vec3(0.);
  if(s.z>lgEye.w&&edge>0.){
    vec4 o=lgOpaqueAt(s.xy);
    float want=length(b-lgEye.xyz);
    trust=edge*(1.-smoothstep(.005,.021,abs(lgDistance(o.a)-want)/(want+.3)));
    // A refracted ray can meet the crown before the surveyed sand.
    // Accept that nearer opaque hit only inside the submerged canopy.
    if(lgBedInfo.z>0. && b.y<lgLevel.x){
      float gap=want-lgDistance(o.a);
      float lift=gap*max(.22,abs(b.y-lgEye.y)/max(want,.001));
      float keep=1.-smoothstep(lgBedInfo.z*.83,lgBedInfo.z,lift);
      if(gap>0.)trust=max(trust,edge*keep);
    }
    seen=o.rgb;
  }
  if(trust>.995)return seen;
  return mix(lgBedLight(b,fp),seen,trust);
}
vec3 lgSky(vec3 r){
  float y=max(r.y,1e-5);
  vec3 c=mix(lgHorizon.rgb,lgZenith.rgb,pow(y,.6));
  float mu=max(dot(r,lgSun.xyz),0.);
  c+=lgSunColor.rgb*(.05*pow(mu,5.)+.22*pow(mu,48.));
  float az=atan(r.x,r.z);
  float top=lgHorizon.w+dot(lgLandA,sin(vec4(2.,3.,5.,7.)*az+lgLandP));
  float hill=(1.-smoothstep(top-.004,top+.004,r.y))*step(-.08,r.y);
  return mix(c,mix(vec3(.30,.297,.287),lgHorizon.rgb*.92,.42),hill);
}
vec3 lgGlint(vec3 r,float rough){
  float a=rough*rough;
  float lobe=exp(-(1.-dot(r,lgSun.xyz))/a)/(2.*LG_PI*a);
  return lgSunColor.rgb*lgSun.w*min(lobe,24.);
}
vec3 lgSeg(vec3 x,float len){vec3 s=max(x,vec3(1e-3));return (1.-exp(-s*len))/s;}
// Sight line through water from a: attenuated colour plus the light
// scattered into it (sun beam once, diffuse field with reduced extinction).
vec3 lgWater(vec3 colour,vec3 a,vec3 d,float len){
  vec3 ab=lgAbsorb.rgb;
  float b=lgAbsorb.w,g=lgDown.w,mu=lgSunW.y;
  vec3 c=ab+b;
  float z=max(lgLevel.x-a.y,0.);
  vec3 kb=lgDown.rgb/mu;
  vec3 beam=lgSunColor.rgb*(lgSun.w*lgSunW.w)*exp(-kb*z);
  vec3 sky=lgSkyE.rgb*.92*exp(-lgDown.rgb*z);
  float cs=dot(d,lgSunW.xyz);
  float hg=(1.-g*g)/(4.*LG_PI*pow(max(1.+g*g-2.*g*cs,1e-4),1.5));
  vec3 single=beam*mix(1./(4.*LG_PI),hg,.55)*lgSeg(c-kb*d.y,len);
  vec3 multi=(sky+beam*mu)*(.5/LG_PI)*lgSeg(ab+b*(1.-g)-lgDown.rgb*d.y,len);
  return colour*exp(-c*len)+b*single+b*(1.-g)*multi;
}
vec3 lgAir(vec3 colour,float len){return mix(colour,lgHorizon.rgb*.95,1.-exp(-len/lgZenith.w));}
// Seen from below: Snell's window into the sky, total internal reflection
// of the lit bed outside it, Fresnel in between.
vec3 lgBelow(vec3 s,vec3 d,vec3 n,float fp){
  float ci=max(dot(d,n),.02);
  vec3 rr=reflect(d,-n);
  rr.y=min(rr.y,-.02);
  rr=normalize(rr);
  float f=lgFresnel(ci,LG_IOR);
  vec3 up=vec3(0.);
  if(f<1.){
    vec3 rt=refract(d,-n,LG_IOR);
    up=(lgSky(rt)+lgGlint(rt,.012+fp*.6))*(LG_IOR*LG_IOR);
  }
  float tb=lgReceiver(s,rr,lgTraceBed(s,rr,45.),45.);
  vec3 down=tb>0.?lgWater(lgBedRadiance(s+rr*tb,fp+tb*.003),s,rr,tb):lgWater(vec3(0.),s,rr,1e5);
  return f*down+(1.-f)*up;
}
// Seen from above: sky and shore reflection, the refracted lit bed through
// the water column.
vec3 lgAbove(vec3 s,vec3 d,vec3 n,float fp){
  float ci=max(-dot(d,n),.02);
  vec3 rr=reflect(d,n);
  rr.y=abs(rr.y);
  float f=lgFresnel(ci,1./LG_IOR);
  vec3 refl=lgSky(rr)+lgGlint(rr,.02+fp*.6);
  vec3 rt=refract(d,n,1./LG_IOR);
  float tb=lgReceiver(s,rt,lgTraceBed(s,rt,60.),60.);
  vec3 bed=tb>0.?lgWater(lgBedRadiance(s+rt*tb,fp),s,rt,tb):lgWater(vec3(0.),s,rt,1e5);
  return f*refl+(1.-f)*bed/(LG_IOR*LG_IOR);
}
// The camera sits in a small dome port of radius lgLevel.y. Its medium is
// decided per pixel at the port, which yields one clean moving split line.
vec3 lgShade(vec2 uv){
  vec3 eye=lgEye.xyz,d=lgRay(uv);
  float pxa=2.*lgUp.w*lgScreen.w,port=lgLevel.y;
  vec3 p0=eye+d*port;
  float gap=p0.y-lgLevel.x-lgWaves(p0.xz,1.).x;
  bool wet=gap<0.;
  vec4 o=lgOpaqueAt(uv);
  float dist=lgDistance(o.a),has=o.a>1e-5?1.:0.;
  float ts=lgSurface(eye,d,port,min(dist,600.),wet?1.:-1.,pxa);
  vec3 col;
  if(ts>0.){
    vec3 s=eye+d*ts;
    vec3 w=lgWaves(s.xz,lgDetail(ts,pxa));
    vec3 n=normalize(vec3(-w.y,1.,-w.z));
    float fp=ts*pxa;
    if(wet)col=lgWater(lgBelow(s,d,n,fp),p0,d,max(ts-port,0.));
    else col=lgAir(lgAbove(s,d,n,fp),ts);
  }else if(wet)col=lgWater(o.rgb*has,p0,d,max(dist-port,0.));
  else col=has>.5?lgAir(o.rgb,dist):lgSky(d);
  if(wet && lgBedInfo.w>0.){
    // Integrate low-frequency caustics over three short sections of
    // the camera ray, reusing the existing photon field and its mips.
    float extent=min(5.,max(0.,(ts>0.?ts:dist)-port));
    vec2 l=lgSunW.xz/lgSunW.y;
    vec2 start=(p0.xz+l*(lgLevel.x-p0.y))/lgTiles.x;
    vec2 stepRay=(d.xz-l*d.y)*extent/lgTiles.x;
    vec3 mean=max(textureLod(lgCaustic,vec2(.5),16.).rgb,vec3(.01));
    float glow=0.;
    for(int k=0;k<3;k++){
      float t=(float(k)+.5)/3.;
      vec3 beam=textureLod(lgCaustic,start+stepRay*t,4.+t).rgb/mean;
      float focus=lgLayerMix(beam,lgLevel.x-p0.y-d.y*t*extent);
      glow+=min(1.75,max(0.,focus-.77));
    }
    float scatter=lgAbsorb.w*lgSun.w*lgSunW.w*lgBedInfo.w;
    col+=vec3(.071,.22,.262)*scatter*glow*smoothstep(.35,3.8,extent)*(1.+d.y);
  }
  float px=port*pxa;
  float line=1.-smoothstep(.4*px,1.9*px,abs(gap));
  float lip=1.-smoothstep(0.,1.1*px,abs(gap-2.2*px));
  return col*(1.-.62*line)+lgHorizon.rgb*.2*lip;
}
`,_e=`
varying vec3 lgWorld;
varying vec3 lgNormalW;
varying vec3 lgTint;
#ifdef LG_OCCLUSION
varying vec2 lgSandUV;
#endif
#ifdef LG_DETAIL
varying vec3 lgRest;
varying vec3 lgDirection;
varying float lgStrength;
#endif
#ifdef LG_FOLIAGE
attribute vec4 lagoonRoot;
attribute vec4 lagoonHabit;
attribute vec4 lagoonRange;
#if LG_BED_SLOPE
attribute vec2 lagoonSlope;
#endif
uniform vec4 lgLevel;
uniform vec4 lgEye;
#endif
void main(){
  vec3 q=position,n=normal;
  #ifdef LG_OCCLUSION
    lgSandUV=uv;
  #endif
  #ifdef USE_COLOR
    lgTint=color;
  #else
    lgTint=vec3(1.);
  #endif
  #ifdef LG_FOLIAGE
    vec4 r=lagoonRoot,h=lagoonHabit;
    #ifdef LG_DETAIL
      lgRest=position/.089;
      lgDirection=normal;
      lgStrength=clamp(1.04-1.5*h.w,.39,1.);
    #endif
    float t=lgLevel.w,f=uv.x;
    float wave=sin(dot(r.xz,vec2(1.42,.75))-t*1.21265476+f*.86);
    float eddy=sin(dot(r.xz,vec2(-.82,2.4))-t*.74141587+f*.61);
    float load=(.34+.72*wave+.29*eddy)*h.w;
    vec2 bend=vec2(.93,.36)*(load/(1.+.55*load*load));
    mat2 rot=mat2(h.x,h.y,-h.y,h.x);
    vec4 window=lagoonRange;
    float d=distance(lgEye.xyz,(modelMatrix*vec4(r.xyz,1.)).xyz);
    float cover=smoothstep(window.x,window.y,d)*(1.-smoothstep(window.z,window.w,d));
    float size=cover*(1.71-.71*cover);
    vec2 planar=(rot*q.xz+bend*(q.y*f))*size;
    q=r.xyz+vec3(planar.x,q.y*(1.-dot(bend,bend)*f*f*.59)*min(1.,2.*size),planar.y)*r.w;
    vec2 lateral=rot*n.xz;
    n=vec3(lateral.x,n.y-dot(lateral,bend)*f*1.45,lateral.y);
    #if LG_BED_SLOPE
      vec2 slope=lagoonSlope*uv.y;
      q.y+=dot(planar,slope)*r.w;
      n.xz-=slope*n.y;
    #endif
    lgTint*=h.z*mix(.22,1.29,smoothstep(.06,.91,f));
  #endif
  vec4 w=modelMatrix*vec4(q,1.);
  lgWorld=w.xyz;
  lgNormalW=normalize(transpose(inverse(mat3(modelMatrix)))*n);
  gl_Position=projectionMatrix*viewMatrix*w;
}
`,ve=[X([`lgCaustic`,`lgSwell`]),he,Z,`varying vec3 lgWorld;`,`varying vec3 lgNormalW;`,`varying vec3 lgTint;`,`
  #ifdef LG_OCCLUSION
    uniform sampler2D lgOcclusion;
    varying vec2 lgSandUV;
  #endif
  #ifdef LG_DETAIL
    uniform sampler2D lgDetail;
    varying vec3 lgRest;
    varying vec3 lgDirection;
    varying float lgStrength;
  #endif
  void main(){
    vec3 tint=lgTint;
    #ifdef LG_OCCLUSION
      tint*=mix(vec3(1.),texture2D(lgOcclusion,lgSandUV).rrr,vec3(1.,.93,.84));
    #endif
    #ifdef LG_DETAIL
      vec3 w=normalize(lgDirection); w*=w;
      vec4 d=texture2D(lgDetail,lgRest.yz)*w.x+texture2D(lgDetail,lgRest.xz)*w.y+texture2D(lgDetail,lgRest.xy)*w.z;
      float shade=(d.a-.5)*.8+(d.b-.5)*.67+(d.g*.32-d.r*.86)*.46;
      tint*=max(.08,1.+shade*lgStrength);
    #endif
    gl_FragColor=lgGround(lgWorld,lgNormalW,tint,dFdx(lgWorld),dFdy(lgWorld));
  }`].join(`
`),ye=`varying vec2 lgCoord; void main(){lgCoord=uv;gl_Position=vec4(position.xy,0.,1.);}`,be=[X([`lgCaustic`,`lgSwell`,`lgOpaque`,`lgRipple`,`lgBedMap`,`lgCover`]),he,ge,`varying vec2 lgCoord;`,`void main(){gl_FragColor=vec4(lgShade(lgCoord),1.);`,`#include <tonemapping_fragment>`,`#include <colorspace_fragment>`,`}`].join(`
`),xe=c.toHalfFloat,Se=xe(1);async function Ce({renderer:e,seed:r=0,level:a=0,sun:o=[-.3,.85,.42],port:c=.24,bed:l,stones:u=[],land:g=null,sea:w={},caustics:E={},samples:k=4,backend:A=`auto`,signal:j}={}){if(!e?.isWebGPURenderer&&!e?.isWebGLRenderer)throw TypeError(`Expected a Three.js renderer`);if(!Number.isFinite(a)||!(c>0&&c<1))throw RangeError(`Invalid level or port`);if(!l||typeof l.height!=`function`||!(l.maxX>l.minX)||!(l.maxZ>l.minZ))throw TypeError(`Expected a bed {minX,maxX,minZ,maxZ,height(x,z)}`);if(j?.throwIfAborted(),![`auto`,`cpu`,`webgpu`].includes(A))throw RangeError(`Unsupported lagoon backend`);let M=!!e.isWebGPURenderer;if(M){if(await e.init(),!e.backend?.isWebGPUBackend)throw TypeError(`For WebGL 2 use THREE.WebGLRenderer, not the WebGPU fallback backend`)}else if(!e.capabilities?.isWebGL2||!e.extensions.has(`EXT_color_buffer_float`))throw Error(`The lagoon needs WebGL 2 with float colour buffers`);let P=M?await N(()=>import(`./native-I2S6EK6-.js`),__vite__mapDeps([0,1,2,3,4]),import.meta.url):null,F=te({seed:r,...w}),I=[F.swell,F.ripple],L=e.backend?.device?.limits,R=M&&A!==`cpu`&&I.every(({size:e})=>e<=256&&e<=L.maxComputeInvocationsPerWorkgroup&&e<=L.maxComputeWorkgroupSizeX&&8*e+4<=L.maxComputeWorkgroupStorageSize&&16*e*e<=L.maxStorageBufferBindingSize);if(A===`webgpu`&&!R)throw RangeError(`Lagoon wave grids exceed WebGPU backend limits`);let z=w.speed??1;if(!Number.isFinite(z)||z<0)throw RangeError(`Invalid wave clock rate`);let B=oe(o),V=ue(F,B,E),H=re,U=ne,W=V.layers.map(e=>e.depth),ie=E.cap??le.cap,G={};for(let e of O)G[e]={value:new s};G.lgStones={value:Array.from({length:6},()=>new s)},G.lgSun.value.set(...B.air,H.irradiance),G.lgSunW.value.set(...B.water,B.beam),G.lgSunColor.value.set(...H.sun,0),G.lgSkyE.value.set(...H.ambient,H.bounce),G.lgZenith.value.set(...H.zenith,H.haze),G.lgHorizon.value.set(...H.horizon,g?g.base:-2),G.lgAbsorb.value.set(...U.absorption,U.scattering),G.lgDown.value.set(...U.diffuse,U.anisotropy),G.lgTiles.value.set(F.ripple.length,F.swell.length,.5/F.ripple.size,.5/F.swell.size),G.lgLayers.value.set(...W,ie),G.lgSwellM.value.set(...se(B)),g&&(G.lgLandA.value.set(...g.amplitudes),G.lgLandP.value.set(...g.phases));let K=[];function ae(e){if(!Array.isArray(e)||e.length>6)throw RangeError(`At most 6 stone spheres`);K.length=0;for(let t=0;t<6;t++){let n=e[t];if(n&&![n.x,n.y,n.z,n.radius].every(Number.isFinite))throw RangeError(`Invalid stone sphere`);G.lgStones.value[t].set(n?.x??0,n?.y??0,n?.z??0,n?Math.max(0,n.radius):0),n&&K.push([n.x,n.y,n.z,n.radius])}}ae(u);function q(e){let t=R?new P.StorageTexture(e,e):new p(new Uint16Array(e*e*4),e,e,y,d);return t.type=d,t.flipY=!1,t.needsUpdate=!0,t.wrapS=t.wrapT=b,t.magFilter=t.minFilter=n,t.generateMipmaps=!1,t.name=`Lagoon waves `+e,t}let ce=q(F.swell.size),J=q(F.ripple.size);function de(e,t){let n=e.image.data,{height:r,slopeX:i,slopeZ:a}=t;for(let e=0,t=0;e<r.length;e++,t+=4)n[t]=xe(r[e]),n[t+1]=xe(i[e]),n[t+2]=xe(a[e]),n[t+3]=Se;e.needsUpdate=!0}let Y=l.size??512,fe=l.deep??-4,pe=new Uint16Array(Y*Y*4);for(let e=0,t=0;e<Y;e++)for(let n=0;n<Y;n++,t+=4){let r=l.minX+(n+.5)/Y*(l.maxX-l.minX),i=l.minZ+(e+.5)/Y*(l.maxZ-l.minZ);pe[t]=xe(l.height(r,i)),pe[t+3]=Se}let X=new p(pe,Y,Y,y,d);X.wrapS=X.wrapT=m,X.magFilter=X.minFilter=n,X.generateMipmaps=!1,X.needsUpdate=!0,G.lgBedBox.value.set(l.minX,l.minZ,1/(l.maxX-l.minX),1/(l.maxZ-l.minZ)),G.lgBedInfo.value.set(fe,1.5*(l.maxX-l.minX)/Y,0,0);function he(e){if(We(),!Array.isArray(e)||e.length!==K.length)throw RangeError(`Expected one mesh per shadow sphere`);ee(e,pe,Y,G.lgSolidBox.value),X.needsUpdate=!0}let Z=new C(V.texels,V.texels,{type:d,samples:E.samples??0,depthBuffer:!1,generateMipmaps:!0,minFilter:S,magFilter:n});Z.texture.wrapS=Z.texture.wrapT=b,Z.texture.name=`Lagoon caustics`;let ge=new h,Ce=new i(0,V.length,V.length,0,-1,1),we=T(V),Te=V.layers.map(({depth:e},t)=>new s(e,Number(t===0),Number(t===1),Number(t===2))),Ee=M?[P.photonMaterial(G,Te,J)]:Te.map(e=>D(G,e,J));Ee.forEach((e,t)=>{e.name=M?`Lagoon photons`:`Lagoon photon mesh `+t;let n=new v(we,e);M&&(n.count=Te.length),n.frustumCulled=!1,ge.add(n)});let Q=new C(1,1,{type:d,samples:k,depthBuffer:!0,generateMipmaps:!1,minFilter:n,magFilter:n});Q.texture.name=`Lagoon opaque radiance`;let $={caustic:Z.texture,swell:ce,ripple:J,opaque:Q.texture,bed:X},De={lgCaustic:{value:$.caustic},lgSwell:{value:$.swell},lgRipple:{value:$.ripple},lgOpaque:{value:$.opaque},lgBedMap:{value:$.bed},lgCover:{value:$.bed}},Oe=[],ke=M?P.compositeMaterial(G,$):new t({name:`Lagoon water`,uniforms:{...G,...De},vertexShader:ye,fragmentShader:be,depthTest:!1,depthWrite:!1}),Ae=new h,je=new i(-1,1,1,-1,0,1),Me=new v(new _(2,2),ke);Me.frustumCulled=!1,Ae.add(Me);function Ne(e){if(We(),e){let{map:t,minX:n,minZ:r,maxX:i,maxZ:a,height:o}=e;if(!t?.isTexture||![n,r,i,a,o].every(Number.isFinite)||!(Number.isFinite(e.shafts??0)&&(e.shafts??0)>=0)||!(i>n&&a>r&&o>0))throw TypeError(`Expected a canopy texture, bounds and height`);G.lgCoverBox.value.set(n,r,1/(i-n),1/(a-r))}G.lgBedInfo.value.z=e?.height??0,G.lgBedInfo.value.w=e?.shafts??0,De.lgCover.value=e?.map??X,M&&($.coverNode.value=De.lgCover.value)}function Pe(e=`sand`,{vertexColors:n=!1,bedSlope:r=!1,detailMap:i=null,occlusionMap:a=null}={}){let o=e===`foliage`;if(e!==`sand`&&e!==`stone`&&!o)throw RangeError(`Ground kind is sand, stone or foliage`);if(a&&(e!==`sand`||!a.isTexture))throw TypeError(`Expected a sand occlusion texture`);if(i&&(!o||!i.isTexture))throw TypeError(`Expected a foliage detail texture`);let c=new s(o?2:+(e===`stone`),0,0,0),l=M?P.groundMaterial(G,c,$,o||n,r,i,a):new t({vertexColors:o||n,defines:o?{LG_FOLIAGE:1,LG_BED_SLOPE:+!!r}:{},name:`Lagoon ground`,uniforms:{...G,lgKind:{value:c},lgCaustic:De.lgCaustic,lgSwell:De.lgSwell},vertexShader:_e,fragmentShader:ve,blending:0});return!M&&a&&(l.defines.LG_OCCLUSION=1,l.uniforms.lgOcclusion={value:a}),!M&&i&&(l.defines.LG_DETAIL=1,l.uniforms.lgDetail={value:i}),o&&(l.side=2,l.name=`Lagoon foliage`),Oe.push(l),l}let Fe=!1,Ie=0,Le=NaN,Re=!0,ze=NaN,Be,Ve;try{if(R){let{createLagoonTransform:t}=await N(async()=>{let{createLagoonTransform:e}=await import(`./transform-B3RTP3vk.js`);return{createLagoonTransform:e}},[],import.meta.url);j?.throwIfAborted();let n=[ce,J].map(t=>(e.initTexture(t),e.backend.get(t).texture));Be=await t(e.backend.device,I.map(e=>e.encode()),n,{signal:j})}j?.throwIfAborted()}catch(e){throw Qe(),e}let He=new f,Ue=new x;function We(){if(Fe)throw Error(`Lagoon has been disposed`)}function Ge(e){if(We(),!Number.isFinite(e))throw RangeError(`Expected finite seconds`);let t=e*z;F.update(t,R),Ve!==t&&(R?Be.update(t-Math.floor(t/F.period)*F.period):(de(ce,F.swell),de(J,F.ripple)),Ve=t,Re=!0),Le=e,G.lgLevel.value.set(a,c,R?0:F.bound+.003,e%1e3)}function Ke(e,t,n){e.updateMatrixWorld();let r=e.matrixWorld.elements,i=Math.tan(e.fov*Math.PI/360)/e.zoom,a=i*e.aspect,o=Math.hypot(r[0],r[1],r[2]),s=Math.hypot(r[4],r[5],r[6]),c=Math.hypot(r[8],r[9],r[10]);G.lgEye.value.set(r[12],r[13],r[14],e.near),G.lgFwd.value.set(-r[8]/c,-r[9]/c,-r[10]/c,e.far),G.lgRight.value.set(r[0]/o*a,r[1]/o*a,r[2]/o*a,a),G.lgUp.value.set(r[4]/s*i,r[5]/s*i,r[6]/s*i,i),G.lgScreen.value.set(t,n,1/t,1/n)}function qe(t,n,r,i=null){if(!t?.isScene)throw TypeError(`Expected a Three.js scene`);if(!n?.isPerspectiveCamera)throw TypeError(`Expected a perspective camera`);Ge(r);let a=e.getRenderTarget(),o=e.autoClear,s=e.getClearAlpha(),c=e.getActiveCubeFace?.()??0,l=e.getActiveMipmapLevel?.()??0;e.getClearColor(Ue),e.autoClear=!0,e.setClearColor(0,0);try{Re&&=(e.setRenderTarget(Z),e.render(ge,Ce),!1),i?He.set(i.width,i.height):e.getDrawingBufferSize(He);let r=Math.max(1,Math.round(He.x)),o=Math.max(1,Math.round(He.y));(Q.width!==r||Q.height!==o)&&Q.setSize(r,o),Ke(n,r,o),e.setRenderTarget(Q),e.render(t,n),i===a?e.setRenderTarget(i,c,l):e.setRenderTarget(i),e.render(Ae,je),Ie++}finally{e.setRenderTarget(a,c,l),e.autoClear=o,e.setClearColor(Ue,s)}}let Je={};function Ye(e,t){if(We(),!Number.isFinite(e)||!Number.isFinite(t))throw RangeError(`Expected finite coordinates`);return Number.isFinite(Le)||Ge(0),a+F.sample(e,t,Je).height}let Xe=me({sea:F,caustics:V,sun:B,level:a,spheres:K,sky:H});function Ze(e,t,n,r){return We(),Number.isFinite(Le)||Ge(0),ze!==F.time&&(V.update(),ze=F.time),Xe(e,t,n,r)}function Qe(){if(!Fe){Fe=!0,Be?.dispose(),we.dispose();for(let e of Ee)e.dispose();for(let e of Oe)e.dispose();ke.dispose(),Me.geometry.dispose(),Z.dispose(),Q.dispose(),ce.dispose(),J.dispose(),X.dispose()}}return{groundMaterial:Pe,render:qe,update:Ge,heightAt:Ye,irradiance:Ze,setStones:ae,setReceivers:he,setCanopy:Ne,dispose:Qe,sea:F,caustics:V,sun:B,level:a,port:c,uniforms:G,get time(){return Le},get stats(){return{renderer:M?`webgpu`:`webgl2`,frame:Ie,time:Le,disposed:Fe,port:c,sea:{modes:F.swell.modes+F.ripple.modes,period:z===0?null:F.period/z,backend:R?`webgpu`:`cpu`,bytes:Be?.bytes??0,version:Be?.version,bound:F.swell.ready&&F.ripple.ready?F.bound:null},caustics:{texels:V.texels,vertices:V.count*V.layers.length,layers:ze===F.time?V.stats:null,gpu:!0},opaque:{width:Q.width,height:Q.height,samples:k}}}}}var we=(e,t,n)=>Math.min(n,Math.max(t,e)),Te=(e,t,n)=>{let r=we((n-e)/(t-e),0,1);return r*r*(3-2*r)};function Ee(e,t,n){let r=Math.imul(e,374761393)^Math.imul(t,668265263)^Math.imul(n,1274126177);return r=Math.imul(r^r>>>13,1274126177),((r^r>>>16)>>>0)/4294967296}function Q(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i,s=a*a*(3-2*a),c=o*o*(3-2*o);return(1-c)*((1-s)*Ee(r,i,n)+s*Ee(r+1,i,n))+c*((1-s)*Ee(r,i+1,n)+s*Ee(r+1,i+1,n))}var $=Object.freeze({base:.046,amplitudes:Object.freeze([.017,.011,.007,.004]),phases:Object.freeze([1.1,4,2.3,.7]),radius:178}),De=[[.031,-.751,.152,.119,.13,.6,0],[-1.2,-3,.1,.072,.085,2.1,1],[1.6,-3.7,.14,.1,.12,4.2,2],[-2.7,-6.4,.22,.14,.18,1.3,3],[2.49,-3.21,.415,.36,.362,5.1,1],[.85,-8.6,.25,.16,.2,.4,2]];function Oe(t=6138){let n=t%1e5,i=(e,t,r)=>Q(e,t,n*7+r);function a(e,t){let n=e-3.5,r=t+1,a=-.36*n-.933*r,o=-.933*n+.36*r+.01*a*a-.25*Math.sin(a*.32),s=-.505-.05*Math.max(a,0)+.012*Math.min(a,0)+.06*(i(e*.25,t*.25,3)-.5),c=-1.95-.125*Math.max(0,-t-3)-.125*Math.max(0,-e-2)+.14*(i(e*.18,t*.18,5)-.5),l=1-Math.exp(-((o/(o>=0?2.6:1.7))**2));return s+((o>=0?c:-3.6)-s)*l}function o(e,t){let n=a(e,t),r=2*Math.PI/1.35*(.6*e+.8*t)+2.2*i(e*.4,t*.4,7);n+=.02*Math.sin(r)*we((-n-.55)/.5,0,1),n+=.05*(i(e*.6,t*.6,9)-.5);let o=-3+.6*(i(e*.03,t*.03,13)-.5);n+=(o-n)*Te(28,70,Math.hypot(e,t+6));let s=Math.hypot(e,t);if(s>92){let r=$.radius*E($,Math.atan2(e,t)),a=we((s-104)/74,0,1),o=-3+(r+3)*a**1.35+1.6*(i(e*.045,t*.045,11)-.5)*a+.5*(i(e*.2,t*.2,15)-.5)*a;n+=(o-n)*Te(92,108,s)}return n}function s(e,t,n=new r){let i=.04;return n.set(o(e-i,t)-o(e+i,t),2*i,o(e,t-i)-o(e,t+i)).normalize()}function c(t=384,n=300,i=[0,-4]){let a=e=>n*(.05*e+.95*e*e*e),c=new Float32Array(t*t*3),l=new Float32Array(t*t*3),u=new r;for(let e=0,n=0;e<t;e++)for(let r=0;r<t;r++,n+=3){let d=i[0]+a(2*r/(t-1)-1),f=i[1]+a(2*e/(t-1)-1);c[n]=d,c[n+1]=o(d,f),c[n+2]=f,s(d,f,u),l[n]=u.x,l[n+1]=u.y,l[n+2]=u.z}let d=new Uint32Array((t-1)*(t-1)*6);for(let e=0,n=0;e<t-1;e++)for(let r=0;r<t-1;r++){let i=r+e*t;d[n++]=i,d[n++]=i+t,d[n++]=i+1,d[n++]=i+1,d[n++]=i+t,d[n++]=i+t+1}let f=new g;return f.setAttribute(`position`,new e(c,3)),f.setAttribute(`normal`,new e(l,3)),f.setIndex(new e(d,1)),f.computeBoundingSphere(),f}let l=De.map(([e,t,n,r,i,a,s])=>{let c=1/0;for(let r=0;r<9;r++){let a=r/9*2*Math.PI;c=Math.min(c,o(e+Math.cos(a)*n*.8,t+Math.sin(a)*i*.8))}c=Math.min(c,o(e,t));let l=Math.max(c+.22*r,o(e,t)-.17*r);return{x:e,y:l,z:t,size:[n,r,i],yaw:a,form:s,shadow:{x:e,y:l+.35*r,z:t,radius:.82*(n+i)/2}}});function u(e,t){let n=[new v(c(),e)];n[0].name=`Lagoon floor`;let r=new Map;for(let e of l){r.has(e.form)||r.set(e.form,R(e.form));let i=new v(r.get(e.form),t);i.position.set(e.x,e.y,e.z),i.scale.set(...e.size),i.rotation.y=e.yaw,i.name=`Stone`,n.push(i)}return n}function d(e){e.updateMatrixWorld(!0);let t=e.geometry.attributes.position,n=e.geometry.attributes.normal,i=-1,a=-1/0,o=new r;for(let n=0;n<t.count;n++)o.fromBufferAttribute(t,n).applyMatrix4(e.matrixWorld),o.y>a&&(a=o.y,i=n);let s=new r().fromBufferAttribute(t,i).applyMatrix4(e.matrixWorld),c=new r().fromBufferAttribute(n,i).transformDirection(e.matrixWorld);return{x:s.x,y:s.y,z:s.z,normal:[c.x,c.y,c.z]}}return{level:0,height:o,normal:s,land:$,stones:l,meshes:u,receiver:d,shadows:l.map(e=>e.shadow),bed:{minX:-40,maxX:40,minZ:-60,maxZ:20,size:512,deep:-3,height:o}}}async function ke({r:e,scene:t,camera:n,params:r,seed:i,fixed:a,inputs:o,invalidate:s,quality:c={level:1}}){let l=Oe(i),u=[-.546,.822,.23],d=await Ce({renderer:e,seed:i,backend:r.get(`fft`)??`auto`,sun:u,sea:{swell:{scale:.85},ripple:{length:4.12,scale:.82,shortest:.13,longest:1.85},speed:.18},caustics:{depths:[.88,1.54,2.07],margin:20,texels:c.level===2?1024:768,samples:4},level:l.level,bed:l.bed,stones:l.shadows,land:l.land}),f=d.groundMaterial(`sand`),p=d.groundMaterial(`stone`),m=l.meshes(f,p);for(let e of m)t.add(e);d.setReceivers(m.slice(1));let h=l.receiver(m[1]),g=I({height:l.height,stones:l.shadows}),_=-1/0,v=null,y=new AbortController,b=new Map,x,S,C=null,w=!1,T=e=>e===`meadow`||e===`garden`?e:e===`coral`||e===`glide`?`reef`:null;function E(e){let t=e?.bed;if(t&&(t.setQuality(c.level),c.level===2&&e===b.get(`garden`)))return e.detail??=e.pack(y.signal,`corals`).then(e=>{w||t.addCorals(e,e=>d.groundMaterial(`foliage`,{bedSlope:!0,detailMap:e}),oe(u).water,e=>d.groundMaterial(`sand`,{vertexColors:!0,occlusionMap:e}))}).catch(t=>{w||(e.detail=null,console.warn(`Using standard coral detail`,t))}).finally(()=>{w||s()})}function D(e){let n={};return b.set(e,n),n.ready=N(async()=>{let{meadowPack:e,createMeadow:t}=await import(`./meadow-CxjRlkcm.js`);return{meadowPack:e,createMeadow:t}},__vite__mapDeps([5,1,6,7]),import.meta.url).then(async({meadowPack:r,createMeadow:i})=>{let a=await r(y.signal,e);if(w)return;let o=e===`garden`,s=o?d.groundMaterial(`foliage`,{bedSlope:!0}):x??=d.groundMaterial(`foliage`);S??=d.groundMaterial(`sand`,{vertexColors:!0}),n.bed=i(a,l,m[0],s,S,{bare:f,reef:e===`reef`,garden:o}),t.add(n.bed.group),n.pack=r,await E(n)}).catch(e=>{n.error=e}).finally(()=>{w||s()}),n}let O=T(r.get(`view`));if(O){let e=D(O);if(await e.ready,e.error)throw M(),e.error}function k(e,r,i){if(!Number.isFinite(e))throw RangeError(`Expected finite seconds`);Object.hasOwn(F,i)||(i=`reef`),e<_&&g.rewind();let c=performance.now(),l=v===null?0:(c-v)/1e3;v=c;let u=g.apply(n,i,e,r,o,l),f=T(i),p=f?b.get(f)??D(f):null;if(p?.error)throw p.error;let m=p?.bed??null;m!==C&&(C?.update(n,!1),C=m,E(p),d.setCanopy(C?.cover??null)),C?.update(n,!0),d.render(t,n,e),_=e,u&&!a&&s()}function A(){Number.isFinite(d.time)||d.update(0);let e=d.irradiance(h.x,h.y,h.z,h.normal);return{study:`lagoon`,value:e.irradiance,unit:`W/m²`,focus:e.focus,depth:e.depth,receiver:`stone crown`}}function j(){g.reset(),_=-1/0}function M(){if(!w){w=!0,y.abort();for(let e of b.values())e.bed?.dispose();b.clear();for(let e of m)t.remove(e),e.geometry.dispose();d.dispose()}}return{water:d,draw:k,proof:A,reset:j,dispose:M,setQuality(){for(let e of b.values())e.bed===C&&E(e)},resize(){s()},hint:`WASD to swim · E / Q to rise or dive · Drag to look`,receiver:h,site:l,rig:g,get meadow(){return b.get(`meadow`)?.bed},get reef(){return b.get(`reef`)?.bed},get garden(){return b.get(`garden`)?.bed}}}export{ke as build};