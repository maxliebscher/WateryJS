const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.webgpu-H5aKrF68.js","./three.core-BkCwB-2w.js","./three.webgpu-JlT9n-Db.js","./three.tsl-BaY8kUiE.js","./three.tsl-DNG-aDn0.js"])))=>i.map(i=>d[i]);
import{t as e}from"./spray-CinkA3wP.js";import{B as t,Co as n,Dr as r,Fo as i,Fs as a,Ht as o,Is as s,It as c,Nn as l,Pn as u,Ps as d,Pt as f,Q as p,Qr as m,Ts as h,V as g,Wt as _,Yr as v,Z as y,Zr as b,ba as x,do as S,et as C,gn as w,jn as T,lo as E,mn as D,oi as O,oo as k,pi as A,pn as j,sn as M,ua as N}from"./three.core-BkCwB-2w.js";import{t as P}from"./mirror-C4PViU1y.js";import{n as F}from"./microstructure-DpWbTdMt.js";import{a as ee,c as I,i as L,n as R,o as z,r as B,s as V,t as H}from"./boat-1AHFID4L.js";import{t as U}from"./preload-helper-HclGiUj8.js";import{a as W,t as G}from"./boulder-BnKJoioo.js";var K=9.81,q=1e3;function te(e){return .12*V(.7,3,e)*(1-.5*V(3.6,7.5,e))}function ne(e,t,n,r){let i=te(r);if(i<=0)return 0;let a=e.length,o=Math.max(0,n),s=t+.55*o,c=.95*Math.exp(-(((s-.33*a)/.42)**2)),l=-.75*Math.exp(-(((s+.06*a)/.85)**2)),u=-.55*Math.exp(-(((s+.5*a+.25)/.55)**2));return i*(c+l+u)*Math.exp(-o/.75)}function J(e){let t=e.length,n=e=>String(+e.toPrecision(7)).replace(/^(-?)\./,`$10.`).replace(/^-?\d+$/,`$&.0`);return`
float selfWave(float s, float xo, float amp) {
  float o = max(xo, 0.0);
  float sf = s + 0.55 * o;
  float a = (sf - ${n(.33*t)}) / 0.42;
  float b = (sf + ${n(.06*t)}) / 0.85;
  float c = (sf + ${n(.5*t+.25)}) / 0.55;
  return amp * (0.95 * exp(-a * a) - 0.75 * exp(-b * b) - 0.55 * exp(-c * c)) * exp(-o / 0.75);
}
`}function re({hull:e,water:t,ground:n=null,thrust:r=1500,maxSteer:i=.52,mass:a=null}={}){if(!e?.points||typeof t!=`function`)throw TypeError(`Expected a hull form and a water height function`);let o=a??q*e.volume,s=e.length,c=e.beam,l=o*(c*c+e.depth*e.depth)/12*1.6,u=o*s*s/12*1.25,d=o*(s*s+c*c)/12*1.3,f=o*1.06,p=o*1.7,m=e.half+.2-e.centre,h=.84*Math.sqrt(q*K*e.plane*o)/e.plane,g=e.points.map(t=>({...t,s:t.s-e.centre})),_={};function v(e=0,t=0,n=0){return Object.assign(_,{x:e,z:t,y:0,heading:n,pitch:0,roll:0,u:0,v:0,r:0,w:0,q:0,p:0,thrust:0,motor:0,accel:0,wetted:0,lift:0,time:0}),_}v();function y(e){let t=Math.abs(e);return Math.sign(e)*(42*t+21*t*t+360*Math.exp(-(((t-3.3)/1.25)**2))*V(0,1.5,t))}let b={x:0,z:0};function x(e,t=b){let n=-Math.sin(_.heading),r=-Math.cos(_.heading),i=Math.cos(_.heading),a=-Math.sin(_.heading);return t.x=_.x+n*e.s+i*e.x,t.z=_.z+r*e.s+a*e.x,t}function S(a,s,c){let v=Math.max(-1,Math.min(1,c.throttle)),b=Math.max(-1,Math.min(1,c.steer)),S=Math.hypot(_.u,_.v),C=v>=0?r*v*(1-.32*Math.min(1,Math.max(0,_.u)/9)):r*.5*v;_.thrust+=(C-_.thrust)*(1-Math.exp(-a/.32));let w=b*i,T=1.5*a;_.motor+=Math.max(-T,Math.min(T,w-_.motor));let E=_.thrust,D=E*Math.sin(_.motor),O=E*Math.cos(_.motor)-y(_.u),k=D-(95+120*Math.abs(_.u)+2e3*Math.abs(_.v))*_.v,A=m*D-(240+230*Math.abs(_.u))*_.r*(1+.6*Math.abs(_.r))-2600*_.r*Math.abs(_.r)+18*_.u*_.v,j=(O-f*_.v*_.r)/f,M=(k+p*_.u*_.r)/p;if(_.u+=j*a,_.v+=M*a,_.r+=A/d*a,_.accel=j,n){let t=x({s:e.half*.6-e.centre,x:0},{x:0,z:0}),r=-n(t.x,t.z);if(r<.45){let e=V(.45,.05,r);_.u-=_.u*Math.min(1,6*e*a),_.v-=_.v*Math.min(1,6*e*a),_.r-=_.r*Math.min(1,4*e*a)}}let N=-Math.sin(_.heading),P=-Math.cos(_.heading),F=Math.cos(_.heading),ee=-Math.sin(_.heading);_.x+=(N*_.u+F*_.v)*a,_.z+=(P*_.u+ee*_.v)*a,_.heading+=_.r*a;let I=te(S),L=Math.cos(_.pitch),R=Math.sin(_.pitch),z=Math.cos(_.roll),B=Math.sin(_.roll),H=.5*q*S*S,U=.5-.85*V(2.6,7.2,S),W=-o*K,G=0,J=0,re=0,Y=0;for(let n of g){let r=_.x+N*n.s+F*n.x,i=_.z+P*n.s+ee*n.x,a=_.y+n.y*L*z+n.s*R-n.x*B,o=t(r,i,s)+(I>0?ne(e,n.s+e.centre,0,S):0)-a;if(o<=0)continue;let c=_.w+n.s*_.q*L-n.x*_.p*z,l=q*K*n.area*Math.min(o,n.top)-h*n.area*c,u=H*.032*n.area*Math.exp(-(((n.s-U)/.95)**2))*V(0,.04,o);l+=u,Y+=u,re+=n.area,W+=l,G+=l*n.s,J-=l*n.x}G+=(E*.47+o*Math.max(0,j)*.405*V(.5,1.65,S)*(1-V(2.6,5,S)))*L,J-=620*Math.tanh(420*_.u*_.r/620),_.w+=W/o*a,_.q+=G/u*a-_.q*Math.min(1,1.2*a),_.p+=J/l*a-_.p*Math.min(1,1.8*a),_.y+=_.w*a,_.pitch+=_.q*a,_.roll+=_.p*a,_.wetted=re,_.lift=Y,_.time=s}return{state:_,mass:o,reset:v,step:S,drag:y,where:x,get speed(){return Math.hypot(_.u,_.v)},axes(e={}){return e.fx=-Math.sin(_.heading),e.fz=-Math.cos(_.heading),e.rx=Math.cos(_.heading),e.rz=-Math.sin(_.heading),e}}}function Y(e,t,n,r,i={}){let a=t.nearest(e.x,e.z,n),o=t.at(a+r,{}),s=Math.atan2(-(o.x-e.x),-(o.z-e.z))-e.heading;return s=Math.atan2(Math.sin(s),Math.cos(s)),i.progress=a,i.error=s,i.steer=Math.max(-1,Math.min(1,1.9*s-.9*e.r)),i}var ie=.3,ae=.32;function X(e){return .4+.6*I(e*.8,4.7)}function oe({cells:e=320,cell:t=.42,trail:n=96,interval:r=.1,particles:i=1400,seed:a=1,calm:o=!1}={}){if(!Number.isInteger(e)||e<32||e>1024||!(Number.isFinite(t)&&t>0))throw RangeError(`Invalid foam grid`);let s=e,c=s*s,l=t*t,u=n*r-.2,d=new Float32Array(c),f=new Float32Array(c),p=new Float32Array(c),m=new Float32Array(c),h=new Float32Array(c),g=new Float32Array(c),_=new Uint8Array(c*4);for(let e=0;e<c*4;e+=4)_[e+2]=128,_[e+3]=128;let v=s+7>>3,y=v*v,b=new Uint8Array(y),x=new Uint16Array(y),S=new Uint8Array(y),C=new Uint16Array(y),w=new Uint8Array(y),T=new Uint16Array(y),E=0,D=0,O=0,k=0,A=new Float32Array(n*8),j=new Float32Array(i*8),M,N,P,F,L,R,z,B,H,U,W=e=>(e%s+s)%s;function G(e,t){let n=b[e];n||(x[E++]=e),b[e]=n|t}function K(e){D||O++,w[e]||(w[e]=1,T[D++]=e)}function q(){for(let e=0;e<E;e++){let t=x[e];b[t]=0,K(t);let n=t%v,r=t/v|0,i=n<<3,a=i+8<s?i+8:s,o=r<<3,c=o+8<s?o+8:s;for(let e=o;e<c;e++){let t=e*s;d.fill(0,t+i,t+a),f.fill(0,t+i,t+a),p.fill(0,t+i,t+a),m.fill(0,t+i,t+a)}}E=0}function te(e=0,n=0){M=ee(a^659918),q(),k++,A.fill(0),j.fill(0),N=Math.floor(e/t)-(s>>1),P=Math.floor(n/t)-(s>>1),F=0,L=0,R=-1/0,z=0,U=0,B=0,H=0}te();function ne(e){let t=W(e),n=t>>3;for(let e=0;e<v;e++){let r=e*v+n;if(!b[r])continue;K(r);let i=e<<3,a=i+8<s?i+8:s;for(let e=i;e<a;e++){let n=e*s+t;d[n]=f[n]=p[n]=m[n]=0}}}function J(e){let t=W(e),n=t>>3,r=t*s;for(let e=0;e<v;e++){let t=n*v+e;if(!b[t])continue;K(t);let i=e<<3,a=i+8<s?i+8:s;for(let e=r+i;e<r+a;e++)d[e]=f[e]=p[e]=m[e]=0}}function re(e,n){let r=Math.floor(e/t)-(s>>1),i=Math.floor(n/t)-(s>>1);if(!(Math.abs(r-N)<6&&Math.abs(i-P)<6)){if(Math.abs(r-N)>=s||Math.abs(i-P)>=s)q();else{for(let e=N;e<N+s;e++)(e<r||e>=r+s)&&ne(e);for(let e=P;e<P+s;e++)(e<i||e>=i+s)&&J(e)}N=r,P=i}}function Y(e,n,r,i,a,o){if(!i&&!a)return;let c=Math.max(r,t*.75),u=2*c,h=Math.max(N+1,Math.floor((e-u)/t)),g=Math.min(N+s-2,Math.floor((e+u)/t)),_=Math.max(P+1,Math.floor((n-u)/t)),y=Math.min(P+s-2,Math.floor((n+u)/t));if(h>g||_>y)return;let b=l/(Math.PI*c*c),x=Math.cos(2*o),S=Math.sin(2*o),C=(i?3:0)|!!a;for(let r=_;r<=y;r++){let o=(r+.5)*t-n,u=W(r),_=u*s,y=(u>>3)*v;for(let n=h;n<=g;n++){let r=(n+.5)*t-e,s=Math.exp(-(r*r+o*o)/(c*c))*b;if(s<1e-4)continue;let u=W(n),h=_+u;d[h]+=i*s/l,f[h]+=a*s/l,p[h]+=i*s*x,m[h]+=i*s*S;let g=y+(u>>3);G(g,C),K(g)}}}function oe(e,t,n,r,a,o,s,c){let l=F*8;j[l]=e,j[l+1]=t,j[l+2]=n,j[l+3]=r,j[l+4]=0,j[l+5]=a,j[l+6]=o,j[l+7]=s+1e3*Math.round(c*10),F=(F+1)%i}function se(e,t,i,a,o,s){if(i-R<r-1e-6)return;R=i,k++;let c=L*4,l=(n+L)*4;A[c]=e,A[c+1]=t,A[c+2]=i,A[c+3]=a>.45?a:0,A[l]=o,A[l+1]=s,A[l+2]=0,A[l+3]=0,L=(L+1)%n}let Z={};function ce(e,t,n,r){let i=e.state,a=Math.hypot(i.u,i.v);e.axes(Z);let{fx:s,fz:c,rx:l,rz:u}=Z,d=Math.atan2(c,s),f=t.centre,p=t.half,m=-p-f,h=(e,t)=>[i.x+s*e+l*t,i.z+c*e+u*t],g=Math.abs(i.thrust)/1500,_=h(p*.82-f,0);se(_[0],_[1],r,a,l,u);let v=i.thrust<0,[y,b]=h(m-(v?-.9:.32),Math.sin(i.motor)*(o?-.3:.25)),x=I(r*2.7,3.1);if(o?Y(y,b,.5,0,n*(.02+.8*g),d):Y(y,b,.3+.031*a,n*1.05*g*(.26+x),n*(.018+3.2*g),d),!v&&!o){let[e,t]=h(m-1.6,Math.sin(i.motor)*.7);Y(e,t,.43+.05*a,n*1.62*g*x,n*2.45*g,d)}let S=V(1.4,4.6,a)*(.55+.45*Math.min(1,g*1.3));for(let e of[-1,1]){let f=V(.28,.72,I(r*1.9+e*17.3,e*4.1+2)),p=V(.12,.5,(o?e:-e)*i.r)*V(1.8,4.5,a),g=o?.78-.62*p:.25,_=(o?.45:1)*(150*S*(g+(1-g)*f)+(o?60*f:140)*p)*n;for(;_>0&&!(_<1&&M()>_);){--_;let n=e*(o?.8+M()*.16:.44+M()*.48)*t.beam*.5,[r,i]=h(m+.15-M()*.5,n),f=e*(o?.3+.16*M():.14+.29*M())*a*.76+e*p*.6,g=a*(.06+.12*M());oe(r,i,l*f+s*g,u*f+c*g,1.6+M()*1.4,(o?2:1)*(.5+.7*M()),d,1.5)}}let C=V(3,6,a);if(C>0)for(let e of[-1,1]){let i=V(.5,.85,I(r*2.1+e*9.1,11+e)),m=(o?12:34)*C*i*n;for(;m>0&&!(m<1&&M()>m);){--m;let n=p*(.05+.3*M())-f,[r,i]=h(n,e*(t.breadth(n+f)+.06)),o=.62+.25*M(),g=.3*a*(.6+.6*M());oe(r,i,(l*e*Math.sin(o)-s*Math.cos(o)*.35)*g,(u*e*Math.sin(o)-c*Math.cos(o)*.35)*g,1+M()*.9,.12+.25*M(),d,1.4)}}let w=V(1,3,-i.accel)*V(.8,2.5,a),T=120*w*n;for(;T>0&&!(T<1&&M()>T);){--T;let e=(M()*1.2-.95)*p-f,n=M()<.5?-1:1,[r,i]=h(e,n*(t.breadth(e+f)+.1));oe(r,i,l*n*.55+s*a*.5,u*n*.55+c*a*.5,2.5+M(),.7+.6*M(),d,1.2)}w>0&&Y(y,b,1,n*1.2*w,n*1.5*w,d)}function le(e){if(!(e>=0&&Number.isFinite(e)))throw RangeError(`Expected finite elapsed seconds`);if(e){H=0;for(let t=0;t<i;t++){let n=t*8;if(j[n+4]>=j[n+5])continue;H++;let r=j[n+7],i=Math.round(r/1e3)/10,a=r-1e3*Math.round(r/1e3),s=Math.exp(-e/i);j[n]+=j[n+2]*e,j[n+1]+=j[n+3]*e,j[n+2]*=s,j[n+3]*=s,j[n+4]+=e;let c=1-V(.6,1,j[n+4]/j[n+5]);Y(j[n],j[n+1],o?.34+.2*j[n+4]:.26+.12*j[n+4],j[n+6]*e*.06*c,j[n+6]*e*.03*c*(1-V(0,1.2,j[n+4])),a)}if(U+=e,++z%4==0){let e=Math.min(24,Math.max(1,Math.ceil(.09*U/(.24*l))));for(let t=0;t<e;t++)ue(U/e);U=0}B++}}function ue(e){if(!E)return;let t=Math.min(.24,.035*e/l),n=Math.min(.24,.09*e/l),r=Math.exp(-e/(o?4.5:24)),i=Math.exp(-e/3.2),a=r,c=1-Math.exp(-e/2.2),u=0;for(let e=0;e<E;e++){let t=x[e];if(S[t]||(S[t]=1,C[u++]=t),b[t]&1){let e=t%v,n=t/v|0,r=n*v+(e?e-1:v-1),i=n*v+(e+1<v?e+1:0),a=(n?n-1:v-1)*v+e,o=(n+1<v?n+1:0)*v+e;S[r]||(S[r]=1,C[u++]=r),S[i]||(S[i]=1,C[u++]=i),S[a]||(S[a]=1,C[u++]=a),S[o]||(S[o]=1,C[u++]=o)}}for(let e=0;e<u;e++){let a=C[e],o=a%v,l=a/v|0,u=o<<3,p=u+8<s?u+8:s,m=l<<3,_=m+8<s?m+8:s;for(let e=m;e<_;e++){let a=(e+1<s?e+1:0)*s,o=(e?e-1:s-1)*s,l=e*s;for(let e=u;e<p;e++){let u=l+e,p=d[u],m=f[u],_=e?u-1:u+s-1,v=e<s-1?u+1:l;if(!p&&!m&&!d[_]&&!d[v]&&!d[a+e]&&!d[o+e]&&!f[_]&&!f[v]&&!f[a+e]&&!f[o+e]){h[u]=0,g[u]=0;continue}let y=d[_]+d[v]+d[a+e]+d[o+e]-4*p,b=f[_]+f[v]+f[a+e]+f[o+e]-4*m,x=p+t*y,S=(m+n*b)*i;x+=.35*m*(1-i),x*=r,x>1&&(x-=(x-1)*c),h[u]=x<1e-6?0:x,g[u]=S<1e-6?0:S}}}E=0;for(let e=0;e<u;e++){let t=C[e];S[t]=0;let n=b[t],r=n&2,i=t%v,o=t/v|0,c=i<<3,l=c+8<s?c+8:s,u=o<<3,_=u+8<s?u+8:s,y=0,w=0;for(let e=u;e<_;e++){let t=e*s;for(let e=c;e<l;e++){let n=t+e,i=h[n],o=g[n];if(d[n]=i,f[n]=o,(i||o)&&(y=1),r){let e=p[n]*a,t=m[n]*a;p[n]=e,m[n]=t,(e||t)&&(w=2)}}}let T=y|w;b[t]=T,T&&(x[E++]=t),(n||T)&&K(t)}ne(N+s-1),J(P+s-1)}function de(e,t,i,a=0){let o=0;for(let s=0;s<n;s++){let c=s*4,l=A[c+3],d=i-A[c+2];if(l<=0||d<a||d<=0||d>u)continue;let f=e-A[c],p=t-A[c+1],m=Math.sqrt(f*f+p*p),h=.62+ie*l*d,g=m-h,_=Math.min(3.4,Math.max(.55,.085*l*l))*(1+.06*d),v=g>0?.3*_:.9*_+.08*h;if(g>3*v||-g>3*v)continue;let y=(n+s)*4,b=(f*A[y]+p*A[y+1])/Math.max(m,.001),x=.062*V(.6,2.8,l)*(1-.35*V(4.5,8,l))*l*r*Math.exp(-d/5.5)/(1+.2*h)*Math.abs(b)**1.5*X(A[c+2]);o+=x*Math.exp(-(g*g)/(v*v))*Math.cos(2*Math.PI/_*g+ae*A[c+2]*l)*(1-V(.75*u,u,d))}return o}function fe(e,n,r={}){let i=e/t-.5,a=n/t-.5,o=Math.floor(i),c=Math.floor(a),l=i-o,u=a-c,p=o>N&&c>P&&o<N+s-2&&c<P+s-2,m=(e,t,n)=>e[W(n)*s+W(t)],h=e=>(1-u)*((1-l)*m(e,o,c)+l*m(e,o+1,c))+u*((1-l)*m(e,o,c+1)+l*m(e,o+1,c+1));return r.foam=p?h(d):0,r.air=p?h(f):0,r}function pe(e=0,n=0,r=6){let i=0,a=0,o=0,c=0,u=r*r;for(let r=P;r<P+s;r++){let l=W(r)*s,p=(r+.5)*t-n;for(let n=N;n<N+s;n++){let r=l+W(n),s=d[r];if(o+=f[r],s<=0)continue;let m=Math.min(1,s);i+=m,s>c&&(c=s);let h=(n+.5)*t-e;h*h+p*p>u&&(a+=m)}}return{cover:i*l,behind:a*l,air:o*l,peak:c,particles:H}}function me(){for(let e=0;e<D;e++){let t=T[e];w[t]=0;let n=t%v,r=t/v|0,i=n<<3,a=i+8<s?i+8:s,o=r<<3,c=o+8<s?o+8:s;for(let e=o;e<c;e++){let t=e*s+i,n=t*4,r=e*s+a;for(;t<r;t++,n+=4){let e=d[t],r=f[t];_[n]=e>=2?255:Math.round(e*127.5),_[n+1]=r>=1?255:Math.round(r*255);let i=p[t],a=m[t],o=Math.sqrt(i*i+a*a);_[n+2]=o>1e-5?Math.round(127.5+127*i/o):128,_[n+3]=o>1e-5?Math.round(127.5+127*a/o):128}}}return D=0,_}return{cells:s,cell:t,trail:n,interval:r,life:u,calm:o,rings:A,packed:_,reset:te,recenter:re,deposit:Y,emit:ce,step:le,heightAt:de,sample:fe,measure:pe,pack:me,get window(){return{minX:N*t,minZ:P*t,size:s*t}},get version(){return B},get foamRevision(){return O},get ringRevision(){return k},get particles(){return H},get bytes(){return d.byteLength+f.byteLength+p.byteLength+m.byteLength+h.byteLength+g.byteLength+_.byteLength+A.byteLength+j.byteLength+b.byteLength+x.byteLength+S.byteLength+C.byteLength+w.byteLength+T.byteLength}}}function se({hull:e,waves:t,wake:n,ground:r=null,start:i={x:0,z:0,heading:0},helm:a,rate:o=60,substeps:s=4,onTick:c=null,ownWake:l=1.2,maxSteps:u=36e3}={}){if(typeof a!=`function`)throw TypeError(`Expected a helm(time, craft) -> {throttle, steer}`);if(c!=null&&typeof c!=`function`)throw TypeError(`Expected onTick function or null`);if(!Number.isFinite(o)||o<=0||!Number.isFinite(1/o))throw RangeError(`Expected finite rate > 0`);if(!Number.isInteger(s)||s<1||s>256)throw RangeError(`Expected 1–256 substeps`);if(!Number.isSafeInteger(u)||u<1)throw RangeError(`Invalid maxSteps`);if(!Number.isFinite(l)||l<0)throw RangeError(`Expected finite ownWake >= 0`);if(!i||typeof i!=`object`||!Number.isFinite(i.x)||!Number.isFinite(i.z)||!Number.isFinite(i.heading))throw RangeError(`Expected finite start {x, z, heading}`);let{x:d,z:f,heading:p}=i,m=re({hull:e,ground:r,water:(e,r,i)=>t.heightAt(e,r,i)+n.heightAt(e,r,i,l)}),h=-1;function g(){m.reset(d,f,p),n.reset(d,f),c?.reset?.(m),h=0}g();function _(t){let r=1/o,i=r/s,l=t/o,u=a(l,m);for(let e=1;e<=s;e++)m.step(i,l-r+e*i,u);n.emit(m,e,r,l),n.step(r),n.recenter(m.state.x,m.state.z),c?.(l,r,m)}function v(e){if(!Number.isFinite(e)||e<0)throw RangeError(`Expected a time ≥ 0`);let t=Math.floor(e*o+1e-6);if(!Number.isSafeInteger(t)||t<0)throw RangeError(`Time exceeds safe tick range`);let n=t<h,r=t-(n?0:h);if(r>u)throw RangeError(`Time advance requires ${r} steps (max ${u})`);for(n&&g();h<t;)_(++h);return{ran:r,rewound:n}}return{craft:m,reset:g,advance:v,get time(){return h/o},get tick(){return h},rate:o}}var Z={float:`f32`,vec2:`vec2f`,vec3:`vec3f`,vec4:`vec4f`,int:`i32`,bool:`bool`},ce=[`rt`,`map`,`depth`,`fetch`];function le({uniforms:e,textures:t,source:n,entry:r}){if(!Array.isArray(e)||!e.every(e=>/^u[A-Z]\w*$/.test(e)))throw TypeError(`Uniform names are u + capital`);if(!t||!Object.entries(t).every(([e,t])=>/^t[A-Z]\w*$/.test(e)&&ce.includes(t)))throw TypeError(`Texture names are t + capital with a known kind`);if(typeof n!=`string`||!RegExp(`\\b`+r+`\\(`).test(n))throw TypeError(`Missing entry `+r)}var ue=`
#ifndef saturate
#define saturate(a) clamp(a, 0.0, 1.0)
#endif
#define atan2 atan
#define inverseSqrt inversesqrt
float select(float a, float b, bool c) { return c ? b : a; }
vec2 select(vec2 a, vec2 b, bool c) { return c ? b : a; }
vec3 select(vec3 a, vec3 b, bool c) { return c ? b : a; }
vec4 select(vec4 a, vec4 b, bool c) { return c ? b : a; }
`;function de(e){le(e);let{uniforms:t,textures:n,source:r}=e,i=t.map(e=>`uniform vec4 `+e+`;`);for(let[e,t]of Object.entries(n))i.push(`uniform `+(t===`rt`||t===`map`?``:`highp `)+`sampler2D `+e+`;`);let a=r.replace(/texLod\((\w+),\s*(\w+),\s*(\w+)\)/g,`textureLod($1, $2, $3)`).replace(/texRT\((\w+),\s*([^,()]+)\)/g,`texture($1, $2)`).replace(/texMap\((\w+),\s*([^,()]+)\)/g,`texture($1, $2)`).replace(/texDepth\((\w+),\s*([^,()]+)\)/g,`texture($1, $2).r`).replace(/texFetch\((\w+),\s*([^,()]+),\s*([^,()]+)\)/g,`texelFetch($1, ivec2($2, $3), 0)`);return ue+i.join(`
`)+`
`+a}function fe(e){return e.replace(/^[ \t]*(float|vec2|vec3|vec4|void|bool|int)[ \t]+(\w+)[ \t]*\(([^)]*)\)[ \t]*\{/gm,(e,t,n,r)=>{let i=r.trim()?r.split(`,`).map(e=>{let[t,n,r]=e.trim().split(/\s+/);if(!Z[t]||!n||r)throw SyntaxError(`Unsupported parameter `+e);return n+`: `+Z[t]}).join(`, `):``;return`fn `+n+`(`+i+`)`+(t===`void`?``:` -> `+Z[t])+` {`}).replace(/^const[ \t]+(float|vec2|vec3|vec4|int)[ \t]+(\w+)[ \t]*=/gm,(e,t,n)=>`const `+n+`: `+Z[t]+` =`).replace(/for[ \t]*\([ \t]*int[ \t]+(\w+)[ \t]*=/g,`for (var $1: i32 =`).replace(/^([ \t]*)(float|vec2|vec3|vec4|int|bool)[ \t]+(\w+)[ \t]*=/gm,(e,t,n,r)=>t+`var `+r+`: `+Z[n]+` =`).replace(/\bvec([234])\(/g,`vec$1f(`).replace(/\bfloat\(/g,`f32(`).replace(/\bint\(/g,`i32(`)}function pe(e,t){let n=e.indexOf(`{`,t),r=0;for(let t=n;t<e.length;t++)if(e[t]===`{`)r++;else if(e[t]===`}`&&--r===0)return[n,t+1];throw SyntaxError(`Unbalanced braces`)}function me(e){le(e);let{uniforms:t,textures:n,source:r,entry:i}=e,a=(e,t)=>`textureSampleLevel(`+e+`, `+e+`_s, vec2f((`+t+`).x, 1.0 - (`+t+`).y), 0.0)`,o=(e,t)=>`textureLoad(`+e+`, clamp(vec2i(vec2f((`+t+`).x, 1.0 - (`+t+`).y) * vec2f(textureDimensions(`+e+`))), vec2i(0), vec2i(textureDimensions(`+e+`)) - vec2i(1)), 0)`,s=fe(r.replace(/texLod\((\w+),\s*(\w+),\s*(\w+)\)/g,`textureSampleLevel($1, $1_s, $2, $3)`).replace(/texRT\((\w+),\s*([^,()]+)\)/g,(e,t,n)=>a(t,n.trim())).replace(/texMap\((\w+),\s*([^,()]+)\)/g,(e,t,n)=>`textureSampleLevel(`+t+`, `+t+`_s, `+n.trim()+`, 0.0)`).replace(/texDepth\((\w+),\s*([^,()]+)\)/g,(e,t,n)=>o(t,n.trim())).replace(/texFetch\((\w+),\s*([^,()]+),\s*([^,()]+)\)/g,`textureLoad($1, vec2i($2, $3), 0)`)),c=s.search(RegExp(`fn `+i+`\\(`));if(c<0)throw SyntaxError(`Entry is not a function`);let[l,u]=pe(s,c),d=s.slice(c,l),f=d.match(/\(([^)]*)\)/)[1].trim(),p=t.map(e=>`p_`+e+`: vec4f`);for(let[e,t]of Object.entries(n))p.push(e+`: `+(t===`depth`?`texture_depth_2d`:`texture_2d<f32>`)),(t===`rt`||t===`map`)&&p.push(e+`_s: sampler`);let m=d.replace(/\(([^)]*)\)/,`(`+[f,...p].filter(Boolean).join(`, `)+`)`)+`{
`+t.map(e=>`  `+e+` = p_`+e+`;`).join(`
`)+s.slice(l+1,u),h=t.map(e=>`var<private> `+e+`: vec4f;`).join(`
`);return m+`
`+h+`
`+s.slice(0,c)+s.slice(u)}function he({uniforms:e,textures:t}){let n=e.map(e=>({name:e,kind:`uniform`}));for(let[e,r]of Object.entries(t))n.push({name:e,kind:r}),(r===`rt`||r===`map`)&&n.push({name:e,kind:`sampler`});return n}var ge=[`uCamPos`,`uCamFwd`,`uCamRight`,`uCamUp`,`uProj`,`uSunDir`,`uSunCol`,`uSkyZen`,`uSkyHor`,`uFog`,`uAbsorb`,`uScatter`,`uAmbient`,`uBoatA`,`uBoatB`,`uBoatC`,`uBoat`,`uDrive`,`uFoam`,`uLand`],_e={tColour:`rt`,tDepth:`depth`,tMirror:`rt`,tFoam:`map`,tLand:`map`,tGrain:`map`};function ve(e,t,n=[0,0,0]){let r=Math.max(e[1],0)**.55,i=Math.max(0,e[0]*t.sun[0]+e[1]*t.sun[1]+e[2]*t.sun[2]),a=t.glow*(.05*i**4+.16*i**32+.9*i**900),o=Math.min(1,Math.max(0,(e[1]+.08)/.09)),s=o*o*(3-2*o);for(let e=0;e<3;e++){let i=t.horizon[e]+(t.zenith[e]-t.horizon[e])*r+t.sunColour[e]*a;n[e]=t.horizon[e]*.86+(i-t.horizon[e]*.86)*s}return n}var ye=e=>`
// The wake lies on the track the hull has run, so it bends with a turn.
float trackBend(float d) {
  float e = clamp(d, 0.0, 6.0);
  return -uDrive.w * e - 0.5 * uDrive.z * e * e;
}
// Where the water peeled off the chine lies: at the skin up to the transom,
// then out into the shoulder.
float peelLine(float d) {
  return 0.63 + 0.31 * max(d, 0.0) + 0.19 * smoothstep(0.0, 1.6, d);
}
// Load of the outer side in a hard turn.
float outerSide(float x) {
  return 1.0 + 0.75 * clamp(x * 2.0, -1.0, 1.0) * clamp(1.3 * uDrive.z * uBoat.x, -1.0, 1.0);
}
// Crest of the V that the motor leg cuts; p is (across, behind the transom).
float legCrest(vec2 p) {
  float a = p.y - 0.10;
  float b = abs(p.x + 0.04 * sin(uDrive.y));
  float off = (b - 0.045 - 0.44 * max(a, 0.0)) / (0.075 + 0.07 * max(a, 0.0));
  return exp(-off * off) * smoothstep(-0.11, 0.0, a) * exp(-max(a, 0.0) / 0.27);
}
// Distance from the middle of the boil in units of its size.
float boilReach(vec2 p) {
  float at = 0.62 + 0.38 * smoothstep(1.0, 5.0, uBoat.x);
  float bx = (p.x + sin(uDrive.y) * at - trackBend(at)) / 0.40;
  float bz = (p.y - at) / 0.50;
  return length(vec2(bx, bz));
}
float sternRelief(vec3 q, vec2 P) {
  float d = q.z - ${e.half.toFixed(4)};
  if (d < -1.8 || d > 4.5 || abs(q.x) > 3.0) {
    return 0.0;
  }
  float run = smoothstep(0.8, 4.6, uBoat.x);
  float push = smoothstep(0.02, 0.6, uDrive.x);
  float x = q.x - trackBend(d);
  float ax = abs(x);
  float lump = valueNoise(P * 2.7);
  // The hull leaves a short hollow that closes again behind it.
  float h = -0.065 * run * smoothstep(-0.9, -0.2, d) * (1.0 - smoothstep(0.10, 0.85, d)) * (1.0 - smoothstep(0.40, 0.68, ax));
  float lipOff = (ax - peelLine(d) - 0.03) / (0.085 + 0.05 * max(d, 0.0));
  h = h + 0.062 * run * outerSide(x) * (0.55 + 0.9 * lump) * exp(-lipOff * lipOff) * smoothstep(-1.3, -0.1, d) * (1.0 - smoothstep(0.5, 3.4, d));
  h = h + 0.115 * run * (0.7 + 0.6 * uBoat.z) * legCrest(vec2(q.x, d));
  float reach = boilReach(vec2(q.x, d));
  h = h + 0.15 * push * (0.45 + 0.55 * run) * (0.75 + 0.5 * uBoat.z) * (0.72 + 0.56 * lump) * exp(-reach * reach);
  h = h + 0.045 * push * run * (0.4 + 1.2 * lump) * exp(-9.0 * ax * ax) * smoothstep(0.9, 1.6, d) * (1.0 - smoothstep(1.8, 4.2, d));
  // At rest only rings walk away from the leg.
  float still = length(vec2(q.x, d - 0.16));
  h = h + 0.0045 * (1.0 - smoothstep(0.4, 1.5, uBoat.x)) * cos(17.0 * still - 4.2 * uCamPos.w) * exp(-2.4 * still) * smoothstep(0.03, 0.16, still);
  return h;
}
`;function be(e,t){return e.shader()+J(e)+`
vec3 toBoat(vec3 p) {
  vec4 q = vec4(p.x, p.y, p.z, 1.0);
  return vec3(dot(uBoatA, q), dot(uBoatB, q), dot(uBoatC, q));
}
${t?ye(e):``}float selfAt(vec2 p) {
  vec3 b = toBoat(vec3(p.x, 0.0, p.y));
  float s = -b.z;
  float width = hullBreadth(clamp(s,-${(.5*e.length-.001).toFixed(4)},${(.5*e.length-.001).toFixed(4)}));
  float xo = abs(b.x) - width * smoothstep(-${(.5*e.length+1.6).toFixed(4)},-${(.5*e.length).toFixed(4)},s);
  return selfWave(s, xo, uBoat.y)${t?` + sternRelief(b, p)`:``};
}
`}function xe({waves:e,hull:t,trail:n,interval:r,life:i,calm:a=!1}){return{uniforms:[`uCamPos`,`uGrid`,`uBoatA`,`uBoatB`,`uBoatC`,`uBoat`,`uDrive`],textures:{tTrail:`fetch`},entry:`liftGrid`,source:z+e.geometryShader()+be(t,a)+`
const int TRAIL = ${n};
const float TRAIL_DT = ${r.toFixed(4)};
const float TRAIL_LIFE = ${i.toFixed(4)};
const float RING_PHASE = ${ae.toFixed(4)};


vec4 liftGrid(vec3 vertex) {
  float t = uCamPos.w;
  vec2 P = vec2(vertex.x,vertex.z)+uGrid.xy;
  float fp = vertex.y;
  vec3 q = toBoat(vec3(P.x,0.,P.y));
  float level = swellAt(P,t,fp);
  if (length(q)>100.0 || uBoat.w<.5) {
    return vec4(level,0.,0.,0.);
  }
  float lift = 0.0;
  float broken = 0.0;
  // Trail rings: the divergent wake left where it was made.
  vec2 ringG = vec2(0.0, 0.0);
  for (int i = 0; i < TRAIL; i++) {
    vec4 smp = texFetch(tTrail, i, 0);
    float age = t - smp.z;
    if (smp.w <= 0.0 || age <= 0.0 || age > TRAIL_LIFE) {
      continue;
    }
    vec2 d = P - vec2(smp.x, smp.y);
    float r = length(d);
    float U = smp.w;
    float R = 0.62 + 0.3 * U * age;
    float lam = clamp(0.085 * U * U, 0.55, 3.4) * (1.0 + 0.06 * age);
    float rho = r - R;
    float wdt = select(0.9 * lam + 0.08 * R, 0.3 * lam, rho > 0.0);
    if (abs(rho) > 3.0 * wdt) {
      continue;
    }
    vec4 axis = texFetch(tTrail, i, 1);
    float side = abs(dot(d, vec2(axis.x, axis.y))) / max(r, 0.001);
    float H = 0.062 * smoothstep(0.6, 2.8, U) * (1.0 - 0.35 * smoothstep(4.5, 8.0, U));
    float seg = 0.4 + 0.6 * valueNoise(vec2(smp.z * 0.8, 4.7));
    float amp = H * U * TRAIL_DT * exp(-age / 5.5) / (1.0 + 0.2 * R) * (1.0 - smoothstep(0.75 * TRAIL_LIFE, TRAIL_LIFE, age)) * pow(side, 1.5) * seg;
    float vis = 1.0 - smoothstep(${a?`0.06, 0.17`:`0.16, 0.42`}, fp / lam);
    float k = 6.2831853 / lam;
    float e = exp(-(rho * rho) / (wdt * wdt));
    float ph = k * rho + RING_PHASE * smp.z * U;
    float cs = cos(ph);
    float sn = sin(ph);
    float dr = amp * e * (-2.0 * rho / (wdt * wdt) * cs - k * sn);
    ringG = ringG + d * (dr * vis / max(r, 0.001));
    lift = lift + amp * e * cs * vis;
    broken = broken + amp * e * k * vis;
  }

  float attached = selfAt(P);
  float heel = smoothstep(1.3,2.4,q.z) * (1.0 - smoothstep(3.0,7.0,q.z));
  float side = ${a?`q.x - trackBend(q.z - ${t.half.toFixed(4)})`:`q.x`};
  float xoff = abs(side) - ${a?`.80 - .37`:`.73 - .32`} * (q.z - 1.9);
  float shoulder = exp(-${a?`4.3`:`7.3`}*xoff*xoff);
  float centre = exp(-1.4*side*side);
  float motor = smoothstep(1.3,5.4,uBoat.x) * heel;
  float rumble = valueNoise(P*3.4+vec2(.21,-1.23)*t);
  lift = lift + motor*(.081*shoulder-.034*centre+${a?`.026`:`.052`}*(rumble-.5)*(centre+shoulder));
  float dhdx = -.081*${a?`8.6`:`14.6`}*xoff*shoulder*sign(side)+.034*2.8*side*centre;
  ringG = ringG + motor*dhdx*vec2(uBoatA.x,uBoatA.z);
  return vec4(level+lift+attached,ringG.x,ringG.y,broken);
}
`}}var Se=`
    // Behind a turn the foam still lies along the track it was laid on. Taking
    // the boat's axis there would comb it across and turn it with the helm.
    vec2 axis = vec2(uBoatC.x,uBoatC.z);
    vec2 laid = (vec2(fm.z,fm.w)*2.0-1.0)*smoothstep(.2,1.4,sternDist) + vec2(axis.x*axis.x-axis.y*axis.y,2.0*axis.x*axis.y)*.15;
    float turned = .5*atan2(laid.y,laid.x);
    vec2 aft = vec2(cos(turned),sin(turned));
    aft = aft*select(-1.0,1.0,dot(aft,axis) > 0.0);
    vec2 across = vec2(aft.y,-aft.x) * clamp(wx*2.2,-1.0,1.0);
    float age = min(sternDist/max(uBoat.x,1.5),2.6);
    vec2 reachOut = across * (.36*uFoam.w);
    vec2 uvIn = fuv-reachOut;
    vec2 uvOut = fuv+reachOut;
    float inner = texMap(tFoam,uvIn).x;
    float outer = texMap(tFoam,uvOut).x;
    float edge = 1.7*(inner-outer)/(inner+outer+.06);
    float rim = (abs(wx)-line)/(.55*band+.03);
    edge = clamp(mix(edge,rim,young),-1.0,1.0)*smoothstep(.2,.6,abs(wx));
    float lead = smoothstep(.0,.75,edge);
    vec2 flow = normalize(aft+across*(.3+.55*lead))*(.10+.075*age)*.42;
    // Crumbs smaller than the water runs past in a fraction of a frame would
    // only flash; they join their neighbours as the boat gets faster.
    float tearMip = max(1.3, log2(max(.01,135.0*length(vec2(fp,.005*uBoat.x)))));
    vec2 uv0 = (P+.2*drift-across*(.6-.6*exp(-.9*age)))*.42;
    vec2 uvA = uv0+flow;
    vec2 uvB = uv0-flow;
    vec2 uvC = uvA+flow;
    vec2 uvD = uvB-flow;
    vec4 b = texLod(tGrain,uv0,tearMip);
    float streak = .24*b.z+.21*(texLod(tGrain,uvA,tearMip).z+texLod(tGrain,uvB,tearMip).z)+.17*(texLod(tGrain,uvC,tearMip).z+texLod(tGrain,uvD,tearMip).z);
    float fill = 1.0-exp(-1.5*mass);
    float body = 1.1*fill-.67+3.4*(streak-.5)+.25*(b.z-.5)-.05*age;
    float border = mix(.24,.08,lead)+min(.3,fp*2.2);
    cover = smoothstep(.15,.4,fill)*smoothstep(-border,border,body)*(.92-.2*smoothstep(2.6,4.6,sternDist));
    lip = lead*smoothstep(-.02,.08,body)*(1.0-smoothstep(.06,.26,body))*(1.0-.6*smoothstep(1.0,2.2,age));
    tone = .47+.17*smoothstep(.0,.7,body)+.6*(b.z-.5)+.36*lip;
    bub = clamp(air*.8*(.45+.9*streak)+fill*.3,.0,.9);
    grad = grad + (vec2(b.x,b.y)-.5)*(.16*air+.12*fill);
    variance = variance + .013*air+.005*cover;
`,Ce=e=>`  float d = q.z-${e.half.toFixed(4)};
  float wx = q.x-trackBend(d);
  float load = outerSide(wx);
  float line = peelLine(d);
  float band = .07+.24*smoothstep(-.7,.9,d)+.13*max(d,0.0);
  float sternDist = max(0.0,q.z-1.6);
  float skin = .8*nearEdge+.035;
  float rail = (1.0-smoothstep(.0,.07+.10*speed,abs(abs(q.x)-skin)))*smoothstep(-1.68,-.2,q.z)*(1.0-smoothstep(1.5,2.15,q.z));
  float jet = 1.0-smoothstep(.02,band*(.6+.4*load),abs(abs(wx)-line));
  float young = jet*load*smoothstep(-1.1,.0,d)*(1.0-smoothstep(2.0,6.0,d));
`,we=`  float boil = 0.0;
  float lip = 0.0;
  if (abs(wx) < 2.2 && d > -0.6 && d < 5.2) {
    float push = smoothstep(.02,.6,uDrive.x)*uBoat.w;
    float reach = boilReach(vec2(q.x,d));
    float wander = valueNoise(P*1.15+3.7)-.5;
    float fray = valueNoise(P*3.1)-.5+1.1*(chopTex.z-.5);
    float aft = (d-.75)/(2.1+.9*speed+1.3*wander);
    float wide = (.30+.10*speed)*(1.0-.55*aft)+.26*fray;
    float tongue = (1.0-smoothstep(.1,max(.16,wide),abs(wx+.42*wander*smoothstep(.1,.7,aft)+sin(uDrive.y)*.7)))*smoothstep(-.1,.12,aft)*(1.0-smoothstep(.45,1.0,aft));
    float crown = smoothstep(.30,.72,exp(-.8*reach*reach)+.5*fray)*smoothstep(.06,.3,exp(-.8*reach*reach))*(.6+.8*uBoat.z);
    float cut = legCrest(vec2(q.x,d))*speed*uBoat.w;
    float ring = length(vec2(q.x,d-.16))-.17;
    float rest = (1.0-speed)*uBoat.w*exp(-ring*ring*110.0);
    boil = push*exp(-.55*reach*reach);
    air = clamp(air+.95*boil+.8*push*speed*tongue+.6*rest+.5*cut,0.0,1.0);
    mass = mass+min(1.0,1.7*push)*(1.35*crown*(.55+.45*speed)+1.05*speed*tongue)+2.8*cut*(.6+.8*swellTex.z)+.95*rest;
    // Glassy water where the hull has just left it.
    float glass = speed*smoothstep(-.1,.05,d)*(1.0-smoothstep(.25,.75,d))*(1.0-smoothstep(.35,.62,abs(q.x)));
    mass = mass*(1.0-.9*glass*(1.0-min(1.0,2.0*cut)));
  }
`;function Te({waves:e,hull:t,calm:n=!1}){return z+e.shader()+be(t,n)+`
vec3 skyColour(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 up = mix(uSkyHor.rgb, uSkyZen.rgb, pow(h, 0.55));
  float mu = max(dot(d, uSunDir.xyz), 0.0);
  vec3 glow = uSunCol.rgb / max(uSunDir.w, 0.001) * uSunCol.w * (0.05 * pow(mu, 4.0) + 0.16 * pow(mu, 32.0) + 0.9 * pow(mu, 900.0));
  return mix(uSkyHor.rgb * 0.86, up + glow, smoothstep(-0.08, 0.01, d.y));
}
float boatShade(vec3 p) {
  vec3 L = uSunDir.xyz;
  float ly = max(L.y, 0.05);
  vec3 a = toBoat(p + L * ((0.1 - p.y) / ly));
  vec3 b = toBoat(p + L * ((0.42 - p.y) / ly));
  vec3 c = toBoat(p + L * ((0.62 - p.y) / ly));
  float wa = min(hullBreadth(clamp(-a.z,-${(t.half-.01).toFixed(4)},${(t.half-.01).toFixed(4)})) - abs(a.x),${(t.half-.01).toFixed(4)}-abs(a.z));
  float wb = min(hullBreadth(clamp(-b.z,-${(t.half-.01).toFixed(4)},${(t.half-.01).toFixed(4)})) - abs(b.x),${(t.half-.01).toFixed(4)}-abs(b.z));
  float sm = -c.z + ${(t.half+.2).toFixed(4)};
  float wm = .23-length(vec2(c.x,.79*sm));
  float occ = max(max(smoothstep(-.21,.26,wa), smoothstep(-.42,.51,wb)),.62*smoothstep(-.58,.44,wm));
  return 1.0 - .973 * occ * step(0.5, uBoat.w);
}

vec4 shadeWater(vec3 world, vec3 wakeData) {
  float t = uCamPos.w;
  vec3 eye = uCamPos.xyz;
  vec3 toEye = eye - world;
  float dist = length(toEye);
  vec3 V = toEye / dist;
  vec2 P = vec2(world.x, world.z);
  vec3 q = toBoat(world);
  if (uBoat.w > 0.5) {
    if (hullInside(q) > -0.004) {
      discard;
    }
  }
  float zv = dot(-toEye, uCamFwd.xyz);
  vec2 ndc = vec2(dot(-toEye, uCamRight.xyz) / (zv * uCamFwd.w * uCamRight.w), dot(-toEye, uCamUp.xyz) / (zv * uCamFwd.w));
  vec2 coord = ndc * 0.5 + 0.5;
  float fp = dist * uCamUp.w / max(sqrt(max(V.y, 0.0)), 0.1);

  // Wind waves (filtered by footprint) and their unresolved variance.
  float gain = waveGain(P, t);
${n?`  // Waves below a hand's breadth cross into a plaid on the sun path. Filter
  // them early; their slope still widens the lobe as unresolved variance.
  vec4 wv = waveField(P, t, fp*1.3+.08, gain);`:`  vec4 wv = waveField(P, t, fp, gain);`}
  float variance = wv.w;
  vec2 grad = vec2(wv.x, wv.y);

  vec2 ringG = vec2(wakeData.x,wakeData.y);
  grad = grad + ringG;

  // The hull's own wave system: bow pressure crest, side trough, stern hollow.
  if (${n?``:`uBoat.y > 0.0005 && `}uBoat.w > 0.5 && length(q) < ${n?`7.5`:`12.0`}) {
    float ex = ${n?`0.045`:`0.07`};
${n?`    // Three samples, centred on the triangle they span.
    float h0 = selfAt(P - vec2(ex, ex) * 0.667);
    float hx = selfAt(P + vec2(1.333, -0.667) * ex) - h0;
    float hz = selfAt(P + vec2(-0.667, 1.333) * ex) - h0;`:`    float hx = selfAt(P + vec2(ex, 0.0)) - selfAt(P - vec2(ex, 0.0));
    float hz = selfAt(P + vec2(0.0, ex)) - selfAt(P - vec2(0.0, ex));`}
    grad = grad + vec2(hx, hz) / (2.0 * ex);
  }

  // Two moving ripple bands with different headings. Each is a filtered
  // slope field. Move subpixel energy into the lobe, not into flashing pixels.
  vec2 slopeUV = P * vec2(.242, .357) + vec2(.029,-.046) * t + grad * .085;
  vec2 crossUV = vec2(.78 * P.x - .62 * P.y, .62 * P.x + .78 * P.y) * .636 + vec2(-.049,-.018) * t;
  float largeMip = max(0.0, log2(max(.01, 84.0 * fp)));
  float smallMip = max(0.0, log2(max(.01, 162.8 * fp)));
  vec4 swellTex = texLod(tGrain, slopeUV, largeMip);
  vec4 chopTex = texLod(tGrain, crossUV, smallMip);
  vec2 shortA = vec2(swellTex.x,swellTex.y) - .5;
  vec2 shortB = vec2(chopTex.x,chopTex.y) - .5;
  vec2 capillary = shortA * vec2(.152,.227) + vec2(.78*shortB.x+.62*shortB.y,-.62*shortB.x+.78*shortB.y) * .151;
  grad = grad + capillary * (.54 + .47 * gain);
  variance = variance + .0013 * smoothstep(1.0,4.0,smallMip);

  // Local material coordinates are independent of the direction stored
  // in each wake texel. Rotating world positions by a varying flow angle
  // near a turn would create discontinuities and long, stretched streaks.
  vec2 lobeUV = P * .166 + vec2(.005,-.009) * t;
  vec4 eddyTex = texLod(tGrain, lobeUV, largeMip);
  vec2 ripple = vec2(eddyTex.x,eddyTex.y)-.5;
  vec2 drift = ripple*.50 + (vec2(swellTex.z,chopTex.z)-.5)*.23;
  vec2 fuv = (P + drift) * uFoam.w;
  vec4 fm = texMap(tFoam, fuv);
  vec2 rel = (P - vec2(uFoam.x, uFoam.y)) * uFoam.w;
  float win = smoothstep(0.0,.04,rel.x)*smoothstep(0.0,.04,rel.y)*(1.0-smoothstep(.96,1.0,rel.x))*(1.0-smoothstep(.96,1.0,rel.y));
  float mass = fm.x * 2.0 * win;
  float air = fm.y * win;
  float speed = smoothstep(.7,4.9,uBoat.x);
  float nearEdge = max(0.0,hullBreadth(-q.z));
  float beside = abs(q.x) - nearEdge;
${n?Ce(t):`  float rail = (1.0-smoothstep(.0,.24 + .33*speed,abs(beside))) * smoothstep(-1.68,-.58,q.z)*(1.0-smoothstep(1.8,2.25,q.z));
  float sternDist = max(0.0,q.z-1.6);
  float jet = 1.0-smoothstep(.02,.24+.083*sternDist,abs(abs(q.x)-.65-.271*sternDist));
  float young = jet*smoothstep(1.38,2.5,q.z)*(1.0-smoothstep(2.6,6.6,q.z));
`}  float attached = (rail * .68 + young*1.07) * speed * uBoat.w;
  float crush = smoothstep(.19,.74,wakeData.z)*smoothstep(.043,.212,length(ringG));
  mass = mass + attached * (.35+.47*swellTex.z)+.18*crush;
  air = clamp(air + attached * .36, 0.0,1.0);
${n?we:``}  float cover = 0.0;
  float bub = 0.0;
  float tone = 1.0;
  if (mass > .001 || air > .001) {
${n?Se:`    vec2 od = vec2(fm.z,fm.w) * 2.0 - 1.0;
    float ang = .5 * atan2(od.y,od.x);
    vec2 dir = vec2(cos(ang),sin(ang));
    vec2 uv0 = (P + .095*ripple) * .427 + vec2(t*.012, t*.019);
    vec2 uv1 = (P + .052*ripple) * 1.071 + vec2(t*.018, t*.023);
    vec2 uv2 = (P + .029*ripple) * 2.183 + vec2(t*.035, t*.029);
    vec2 trailLo = uv0 - dir*.068;
    vec2 trailHi = uv0 + dir*.068;
    float foamMip = max(0.0, log2(max(.01,109.0*fp)));
    float poreMip = max(0.0, log2(max(.01, 235.0*fp)));
    float mistMip = max(0.0, log2(max(.01, 488.0*fp)));
    vec4 a = texLod(tGrain,uv0,foamMip);
    vec4 b = texLod(tGrain,uv1,poreMip);
    vec4 c = texLod(tGrain,uv2,mistMip);
    float filament = .5*(texLod(tGrain,trailHi,foamMip).z+texLod(tGrain,trailLo,foamMip).z);
    float fibre = .37*a.z+.20*filament+.27*b.z+.16*c.z;
    float mixture = (.381*mass + .14*air) * (.54+.80*eddyTex.z);
    float holes = clamp((b.w-.51)*.277+(c.w-.51)*.16,-.28,.27);
    float broken = mixture+(fibre-.5)*1.45+holes+.075*crush;
    float border = .315+min(.3,fp*2.7);
    cover = smoothstep(.02,.295,mixture)*smoothstep(.335-border,.335+border,broken);
    tone = .455+.36*b.w+.27*(a.z-.5);
    cover = cover*(.735+.16*c.w);
    bub = clamp((air*.79+mass*.144)*(.35+fibre*.91+.30*eddyTex.z),.0,.97);
    grad = grad + (vec2(b.x,c.y)-.5)*(.37*air+.125*mass);
    variance = variance + .013*air+.005*cover;
`}  }
  vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));

  // Reflection and the sun.
  vec3 L = uSunDir.xyz;
  float NdV = max(dot(N, V), 0.02);
  float fres = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
  vec3 Rv = reflect(-V, N);
  vec3 refl = skyColour(vec3(Rv.x, abs(Rv.y), Rv.z));
${n?`  // The finest ripples cut a mirrored dark hull into flakes. They blur it
  // instead; broken water behind the stern hardly mirrors at all.
  vec2 nh = -(grad-.8*capillary*(.54+.47*gain));
`:`  vec2 nh = vec2(N.x, N.z);`}
  vec2 mshift = vec2(dot(nh, vec2(uCamRight.x, uCamRight.z)), -dot(nh, vec2(uCamFwd.x, uCamFwd.z))) * (0.22 / (1.0 + 0.03 * dist));
  vec2 mc = clamp(vec2(coord.x, 1.0 - coord.y) + mshift, vec2(0.002, 0.002), vec2(0.998, 0.998));
  vec3 mirror = texRT(tMirror, mc).rgb;
  refl = mix(refl,mirror,uSkyZen.w${n?`*(1.0-.75*min(1.0,boil+.6*bub))`:``});
  refl = refl * mix(.76,1.0,smoothstep(.08,.38,NdV));
  vec3 Hh = normalize(L + V);
  float NdH = max(dot(N, Hh), 0.0);
  float NdL = max(dot(N, L), 0.0);
${n?`  // A wider, quieter sun path: the finest ripples spread the lobe instead of
  // sparkling one by one.
  vec2 broad = grad - .65 * capillary * (.54 + .47 * gain);
  N = normalize(vec3(-broad.x,1.0,-broad.y));
  NdH = max(dot(N,Hh),0.0);
  NdL = max(dot(N,L),0.0);
`:``}  float a2 = ${n?`.0018 + .46`:`.00062 + .68`} * variance;
  float dd = NdH * NdH * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * dd * dd);
  float fs = 0.02 + 0.98 * pow(1.0 - max(dot(Hh, V), 0.0), 5.0);
  float kk = 0.5 * sqrt(a2);
  float G = NdL / (NdL * (1.0 - kk) + kk) * (NdV / (NdV * (1.0 - kk) + kk));
  float spec = ${n?`D * fs * G / (4.0 * NdV)`:`min(D * fs * G / (4.0 * NdV), 14.0)`};${n?`
  spec = .42 * spec / (1.0 + .5 * spec);`:``}

  // Refraction: bed colour, its depth and the path inside the water.
  float d0 = texDepth(tDepth, coord);
  float zo = uProj.y / (mix(d0, d0 * 2.0 - 1.0, uProj.z) + uProj.x);
  float thick0 = max(zo - zv, 0.0);
  vec2 rofs = vec2(dot(N, uCamRight.xyz), dot(N, uCamUp.xyz)) * (uAbsorb.w * min(thick0, 2.5) / max(zv, 1.0));
  vec2 rc = coord - rofs;
  float d1 = texDepth(tDepth, rc);
  float zr = uProj.y / (mix(d1, d1 * 2.0 - 1.0, uProj.z) + uProj.x);
  bool bad = zr < zv + 0.01;
  rc = select(rc, coord, bad);
  zr = select(zr, zo, bad);
  vec3 bed = texRT(tColour, rc).rgb;
  vec2 rn = rc * 2.0 - 1.0;
  vec3 ray = normalize(uCamFwd.xyz + uCamRight.xyz * (rn.x * uCamFwd.w * uCamRight.w) + uCamUp.xyz * (rn.y * uCamFwd.w));
  vec3 bedP = eye + ray * (zr / max(dot(ray, uCamFwd.xyz), 0.05));
  float depthB = max(-bedP.y, 0.0);
  // In-water path along the refracted ray (Snell, n = 1.333), not the
  // straight screen ray: grazing views see through a shorter column.
  float cosT = sqrt(max(1.0 - (1.0 - NdV * NdV) / 1.7778, 0.04));
  float under = min(length(bedP - world), depthB / cosT);
  vec3 mid = world + (bedP - world) * min(0.35, 1.2 / max(under, 0.001));

  // Sun visibility under water: hull footprint and terrain along the sun ray.
  float csWater = sqrt(.4375+.5625*L.y*L.y);
  vec3 entryShift = vec3(.75*L.x/csWater,1.0,.75*L.z/csWater);
  float visB = boatShade(bedP + entryShift*depthB);
  float visM = boatShade(mid + entryShift*max(0.0,-mid.y));
  float lb = 1.0;
  float lm = 1.0;
  for (int k = 0; k < 9; k++) {
    float sd = 0.5 + float(k * k) * 0.45;
    vec3 sa = bedP + L * sd;
    vec3 sb = mid + L * sd;
    vec2 ua = (vec2(sa.x, sa.z) - vec2(uLand.x, uLand.y)) * vec2(uLand.z, uLand.w);
    vec2 ub = (vec2(sb.x, sb.z) - vec2(uLand.x, uLand.y)) * vec2(uLand.z, uLand.w);
    float ha = texMap(tLand, ua).x;
    float hb = texMap(tLand, ub).x;
    lb = min(lb, smoothstep(-0.2, 0.3 + 0.04 * sd, sa.y - ha));
    lm = min(lm, smoothstep(-0.2, 0.3 + 0.04 * sd, sb.y - hb));
  }
  visB = visB * lb;
  visM = visM * lm;
  float visS = boatShade(world+vec3(.39*shortA.x,.035*shortA.y,.36*shortB.x))*lm;

  // Caustics from the curvature of the waves where the sun ray entered.
  float ct = sqrt(max(1.0 - (1.0 - L.y * L.y) / 1.7778, 0.05));
  vec2 lh = vec2(L.x, L.z) / max(length(vec2(L.x, L.z)), 0.0001);
  vec2 ent = vec2(bedP.x, bedP.z) + lh * (depthB * sqrt(1.0 - ct * ct) / ct);
  vec2 distort = vec2(valueNoise(ent*.63),valueNoise(ent*.76+8.3))-.5;
  vec4 wb = waveField(ent+.42*distort,t*.36,fp*1.4+depthB*.027+.048,waveGain(ent,t));
  float J = 1.0 + min(depthB,2.0) * .415 * wb.z;
  float caust = (inverseSqrt(J * J + 0.04) - 1.0) * smoothstep(0.03, 0.35, depthB) * (1.0 - smoothstep(6.0, 14.0, depthB));
  caust = max(caust, -0.6) * visB * uScatter.w;

  // Absorption, in-scattering and bubbles.
  vec3 Tdown = exp(-uAbsorb.rgb * (depthB / ct));
  vec3 Tview = exp(-uAbsorb.rgb * under);
  vec3 lit = uSunCol.rgb * (max(L.y, 0.0) * (0.25 + 0.75 * visM)) + uAmbient.rgb;
  vec3 inscat = uScatter.rgb * lit * (1.0 - Tview);
  float patchy = valueNoise(vec2(bedP.x,bedP.z)*.81)+.5*valueNoise(vec2(bedP.x,bedP.z)*2.63);
  float solar = mix(.36,1.0,visB);
  vec3 water = bed * (.72 + .35*patchy) * solar * (1.0 + caust) * Tdown * Tview + inscat;
  float proximity = 1.0-smoothstep(.7,1.68,abs(q.x));
  water = water*(1.0-.52*proximity*(1.0-smoothstep(1.42,3.8,abs(q.z))));
  vec3 aerated = mix(vec3(.25,.55,.44),vec3(.69,.86,.78),.32*bub)*lit*.34;
  water = mix(water, aerated, bub * .36);
${n?`  // The boil glows pale green from below; hull and leg darken the water they touch.
  water = mix(water, vec3(.34,.60,.49)*lit*.40, .62*boil);
  float touch = max(smoothstep(-.16,.0,hullInside(q)),1.0-smoothstep(.02,.12,length(vec2(max(abs(q.x)-.03,0.0),max(abs(d-.16)-.05,0.0)))))*uBoat.w;
  water = water*(1.0-.45*touch);
  refl = refl*(1.0-.4*touch);`:``}

  vec3 col = mix(water, refl, fres);
  col = col + uSunCol.rgb * (spec * visS * .63 * (1.0 - cover) * (1.0-.84*bub));
  vec3 foamCol = ${n?`mix(vec3(.72,.87,.82),vec3(.95,.96,.94),lip)`:`vec3(0.86, 0.9, 0.9)`} * tone * (uSunCol.rgb * (max(L.y, 0.0) * (0.2 + 0.8 * visS) * 0.8) + uAmbient.rgb * uAmbient.w);
  col = mix(col, foamCol, cover);
  float fogA = uFog.w * dist;
  col = mix(col, uFog.rgb, 1.0 - exp(-fogA * fogA));
  return vec4(col, 1.0);
}
`}function Ee(e=.105,n=11,r=860){if(!(e>=.04&&e<=.5&&n>=4&&n<24&&r>n&&r<5e3))throw RangeError(`Grid bounds`);let i=[0];for(let t=0;t<r;)t+=e+Math.max(0,t-n)*.079,i.push(t);let a=[...i.slice(1).reverse().map(e=>-e),...i],o=a.length,s=a.map((e,t)=>Math.max(e-a[Math.max(0,t-1)],a[Math.min(o-1,t+1)]-e)),c=new Float32Array(3*o*o),l=new Uint32Array(6*(o-1)*(o-1)),u=0;for(let e=0,t=0;e<o;e++)for(let n=0;n<o;n++,t++)c[t*3]=a[n],c[t*3+1]=Math.max(s[n],s[e]),c[t*3+2]=a[e],n!==o-1&&e!==o-1&&(l[u++]=t,l[u++]=t+o,l[u++]=t+1,l[u++]=t+1,l[u++]=t+o,l[u++]=t+o+1);let d=new g;return d.setAttribute(`position`,new t(c,3)),d.setIndex(new t(l,1)),d}function De(e){let{width:t,height:n,data:i}=e,a=new Uint16Array(t*n);for(let e=0;e<a.length;e++)a[e]=c.toHalfFloat(Math.max(-60,Math.min(60,i[e])));let o=new f(a,t,n,k,l);return o.magFilter=o.minFilter=r,o.wrapS=o.wrapT=p,o.generateMipmaps=!1,o.needsUpdate=!0,o.name=`Skiff terrain heights`,o}async function Oe({renderer:e,waves:t,hull:i,wake:c,land:u,optics:p,sky:m,mirror:g=.5}={}){let _=!!e?.isWebGPURenderer;if(!_&&!e?.isWebGLRenderer)throw TypeError(`Expected a Three.js renderer`);if(_&&(await e.init(),!e.backend?.isWebGPUBackend))throw TypeError(`For WebGL 2 use WebGLRenderer, not the compatibility backend`);if(!t?.shader||!i?.shader||!c?.pack||!u?.data)throw TypeError(`Expected waves, hull, wake and land`);let y=_||e.extensions.has(`EXT_color_buffer_float`)||e.extensions.has(`EXT_color_buffer_half_float`),C=y?l:h,w=new E(1,1,{type:C,depthTexture:new o(1,1),minFilter:r,magFilter:r,generateMipmaps:!1});w.texture.name=`Skiff opaque colour`;let T=g>0?P(e,{type:C,filtered:!1}):null,O=new f(c.packed,c.cells,c.cells,x,h);O.wrapS=O.wrapT=S,O.magFilter=O.minFilter=r,O.generateMipmaps=!1,O.needsUpdate=!0,O.name=`Skiff foam field`;let k=new f(c.rings,c.trail,2,x,D);k.magFilter=k.minFilter=A,k.generateMipmaps=!1,k.needsUpdate=!0,k.name=`Skiff wave trail`;let j=De(u),M=Object.fromEntries(ge.map(e=>[e,new s]));M.uGrid=new s;let N=F(),ee={tColour:w.texture,tDepth:w.depthTexture,tMirror:w.texture,tFoam:O,tTrail:k,tLand:j,tGrain:N},L={uniforms:ge,textures:_e,entry:`shadeWater`,source:Te({waves:t,hull:i,calm:c.calm})},R=xe({waves:t,hull:i,trail:c.trail,interval:c.interval,life:c.life,calm:c.calm}),z=.105,B,V=null;if(_){let[{NodeMaterial:e},t]=await Promise.all([U(()=>import(`./three.webgpu-H5aKrF68.js`),__vite__mapDeps([0,1,2]),import.meta.url),U(()=>import(`./three.tsl-BaY8kUiE.js`),__vite__mapDeps([3,4,2,1]),import.meta.url)]);V={};let n=t.positionGeometry,r=t.wgslFn(me(R))(n,...R.uniforms.map(e=>t.uniform(M[e])),t.texture(k)).toVar(),i=t.uniform(M.uGrid),a=t.vec3(n.x.add(i.x),r.x,n.z.add(i.y)).toVar(),o=[t.varying(a,`vBoatWater`),t.varying(r.yzw,`vBoatWaves`)];for(let e of he(L))if(e.kind===`uniform`)o.push(t.uniform(M[e.name]));else if(e.kind===`sampler`)o.push(t.sampler(V[e.name]));else{let n=t.texture(ee[e.name]);n.getUniformHash=()=>n.uuid,V[e.name]=n,o.push(n)}B=new e,B.positionNode=a,B.fragmentNode=t.wgslFn(me(L))(...o)}else{let e={};for(let t of Object.keys(M))e[t]={value:M[t]};for(let[t,n]of Object.entries(ee))e[t]={value:n};let t=de(R)+`
varying vec3 vWorld;
varying vec3 vBoatWaves;
void main(){
  vec4 field = liftGrid(position);
  vWorld = vec3(position.x+uGrid.x,field.x,position.z+uGrid.y);
  vBoatWaves = field.yzw;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1.0);
}`;B=new n({uniforms:e,vertexShader:t,fragmentShader:de(L)+`
varying vec3 vWorld;
varying vec3 vBoatWaves;
void main() {
  gl_FragColor = shadeWater(vWorld, vBoatWaves);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`})}B.name=`WateryJS skiff water`;let H=new b(Ee(z),B);H.name=`WateryJS skiff water`,H.frustumCulled=!1,H.visible=!1,H.castShadow=H.receiveShadow=!1;function W(e,t){V?V[e].value=t:B.uniforms[e].value=t}function G(e){M.uAbsorb.set(...e.absorb,e.refraction??.06),M.uScatter.set(...e.scatter,e.caustics??1)}function K(e){let t=new a(...e.sun).normalize();M.uSunDir.set(t.x,t.y,t.z,e.intensity),M.uSunCol.set(e.sunColour[0]*e.intensity,e.sunColour[1]*e.intensity,e.sunColour[2]*e.intensity,e.glow),M.uSkyZen.set(...e.zenith,M.uSkyZen.w),M.uSkyHor.set(...e.horizon,0),M.uAmbient.set(...e.ambient,e.foamAmbient??1.1),M.uFog.set(...e.fog,e.density)}G(p),K(m),M.uLand.set(u.minX,u.minZ,1/(u.maxX-u.minX),1/(u.maxZ-u.minZ));let q=new d,ne=new v,J=0,re=-1,Y=-1,ie=!1,ae=!1,X=[],oe=[],se=[];function Z(e,t,{load:n=Math.min(.7,t/7),motor:r=0,yaw:i=0,slip:a=0}={}){if(!e){M.uBoat.set(0,0,0,0);return}e.updateWorldMatrix(!0,!1),ne.copy(e.matrixWorld).invert();let o=ne.elements;M.uBoatA.set(o[0],o[4],o[8],o[12]),M.uBoatB.set(o[1],o[5],o[9],o[13]),M.uBoatC.set(o[2],o[6],o[10],o[14]),M.uBoat.set(t,te(t),M.uBoat.z,1);let s=Math.max(1.5,t),c=(e,t)=>Math.max(-t,Math.min(t,e));M.uDrive.set(c(n,1),r,c(i/s,.3),c(a/s,.35))}function ce(t,n){t.updateMatrixWorld();let r=t.matrixWorld.elements,i=t.projectionMatrix.elements,a=-r[8],o=-r[9],s=-r[10],c=Math.hypot(a,o,s),l=Math.hypot(r[0],r[1],r[2]),u=Math.hypot(r[4],r[5],r[6]),d=e.getRenderTarget();d?q.set(d.width,d.height):e.getDrawingBufferSize(q);let f=1/i[5];M.uCamPos.set(r[12],r[13],r[14],n),M.uBoat.z=I(n*1.9,9.1),M.uCamFwd.set(a/c,o/c,s/c,f),M.uCamRight.set(r[0]/l,r[1]/l,r[2]/l,i[5]/i[0]),M.uCamUp.set(r[4]/u,r[5]/u,r[6]/u,2*f/Math.max(1,q.y)),M.uProj.set(i[10],i[14],+!_,t.far)}function le(e){let t=X.length;X.push(e),oe[t]=e.autoUpdate,se[t]=e.needsUpdate}function ue(t,n,r,i=null){if(ae)throw Error(`Water disposed`);if(!Number.isFinite(r))throw RangeError(`Expected finite seconds`);X.length=0,_?t.traverse(e=>{e.isLight&&e.castShadow&&e.shadow&&le(e.shadow)}):le(e.shadowMap),ce(n,r),M.uGrid.set(Math.round(M.uCamPos.x/z)*z,Math.round(M.uCamPos.z/z)*z,z,0);let a=Math.max(1,q.x),o=Math.max(1,q.y);(w.width!==a||w.height!==o)&&w.setSize(a,o),(c.foamRevision??c.version)!==re&&(c.pack(),O.needsUpdate=!0,re=c.foamRevision??c.version),(c.ringRevision??c.version)!==Y&&(k.needsUpdate=!0,Y=c.ringRevision??c.version);let s=c.window;M.uFoam.set(s.minX,s.minZ,s.size,1/s.size);let l=H;for(;l.parent;)l=l.parent;l!==t&&t.add(H);let u=i?.visible,d=e.getRenderTarget(),f=e.autoClear,p=e.getActiveCubeFace?.()??0,m=e.getActiveMipmapLevel?.()??0;try{e.autoClear=!0,H.visible=!1,i&&(i.visible=!1);for(let e of X)e.autoUpdate=!1,e.needsUpdate=!0;let r=null;T&&M.uCamPos.y>.05&&(r=T.capture(t,n,0,Math.max(1,Math.round(a*g)),Math.max(1,Math.round(o*g)))),ie=!!r,r&&W(`tMirror`,r),M.uSkyZen.w=+!!ie,e.setRenderTarget(w),e.render(t,n),H.visible=!0,i&&(i.visible=u),e.setRenderTarget(d,p,m),e.render(t,n)}finally{H.visible=!1,i&&(i.visible=u),e.autoClear=f;for(let e=0;e<X.length;e++)X[e].autoUpdate=oe[e],X[e].needsUpdate=se[e];X.length=0,e.setRenderTarget(d,p,m)}J++}function fe(){ae||(ae=!0,H.removeFromParent(),H.geometry.dispose(),B.dispose(),w.dispose(),T?.dispose(),O.dispose(),k.dispose(),j.dispose(),N.dispose())}return{mesh:H,uniforms:M,render:ue,boat:Z,setOptics:G,setSky:K,dispose:fe,get stats(){return{renderer:_?`webgpu`:`webgl2`,hdr:y,mirrored:ie,frame:J,width:w.width,height:w.height,foamCells:c.cells,trail:c.trail,wakeBytes:c.bytes,disposed:ae}}}}var Q={cx:-10,cz:-128,ax:122,az:97},ke=[{x:-74,z:-178,r:15,h:7},{x:52,z:-212,r:22,h:11},{x:-18,z:-232,r:9,h:4}];function Ae(e){let t=Math.min(1,Math.max(0,(22-e)/52));return .8-3*Math.sin(Math.PI*t)+.9*Math.sin(e*.031)*V(20,60,e)}function je(e){return 10.2+1.6*Math.sin(e*.093+1.3)+1*Math.sin(e*.21)}function Me(e,t){return .5*I(e,t)+.28*I(e*2.03+7.1,t*2.03-3.3)+.14*I(e*4.1-2.2,t*4.1+9.4)+.08*I(e*8.3,t*8.3)}function Ne(e,t,n){let r=.8829,i=.4695,a=(r*e-i*t)/n,o=(i*e+r*t)/n*1.3,s=Math.floor(a),c=Math.floor(o),l=81,u=81;for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let n=s+t,r=c+e,i=n+.15+.7*L(n*1.7,r*3.1),d=r+.15+.7*L(n*5.3+11,r*.7-4),f=(i-a)*(i-a)+(d-o)*(d-o);f<l?(u=l,l=f):f<u&&(u=f)}return Math.sqrt(u)-Math.sqrt(l)}function Pe(e,t){let n=je(t)-Math.abs(e-Ae(t)),r=t>-60?n:-99,i=(e-Q.cx)/Q.ax,a=(t-Q.cz)/Q.az,o=(1-Math.hypot(i,a))*Math.min(Q.ax,Q.az),s=Math.max(6-Math.abs(r-o),0)/6,c=Math.max(r,o)+s*s*6*.25;for(let n of ke)c=Math.min(c,Math.hypot(e-n.x,t-n.z)-n.r);return c+3.2*(Me(e/11,t/11)-.5)+1.1*(I(e/3.4,t/3.4)-.5)}function Fe(e,t){let n=(e-Q.cx)/Q.ax,r=(t-Q.cz)/Q.az;return V(0,28,(1-Math.hypot(n,r))*Math.min(Q.ax,Q.az))}function Ie(e,t,n=null){let r=Pe(e,t),i=Fe(e,t),a=Math.exp(-(((r+3)/7)**2)),o=0;for(let n of ke)o+=n.h*Math.exp(-((e-n.x)**2+(t-n.z)**2)/(n.r*n.r)*1.6);let s=1,c=0;if(a+o>1e-4){let n=Ne(e+31,t-17,2.1),r=.55+.45*I(e/7,t/7)+.12*(I(e/2.3+5,t/2.3)-.5);s=Ne(e,t,4.6),c=V(.015,.16,s)**.45*r*(.82+.18*V(.01,.1,n))}let l;if(r>=0){let n=3.1+19*i;l=-(.85*(1-Math.exp(-r/1.3))+(n-.85)*V(1.2,7+26*i,r)),l+=.16*(Me(e/2.6,t/2.6)-.5)+.05*(I(e*1.4,t*1.4)-.5)}else{let n=-r;l=.32*(1-Math.exp(-n/.7))+1.3*V(.4,6,n)+2.2*V(5,18,n)+(9+26*Me(e/60,t/60))*V(16,90,n)*(.4+.6*Me(e/23,t/23))}return l+=a*(.95*c-.35)*(1-.6*i),l+=o*(.7+.3*c),n&&(n.shore=r,n.slab=c,n.bank=a,n.open=i,n.crack=s),l}function Le(e,t,n,r,i,a){let o=[],s=e;for(;s<t;){o.push(s);let e=s<n?n-s:s>r?s-r:0;s+=Math.min(a,i*1.065**(e/i*.2)+e*.045)}return o.push(t),o}function Re(e){let n=Le(-260,260,-27,27,.36,7),r=Le(-330,115,-48,62,.36,7),i=n.length,a=r.length,o=new Float32Array(i*a*3),s=new Float32Array(i*a*3),c={};for(let e=0;e<a;e++)for(let t=0;t<i;t++){let a=n[t],l=r[e],u=(e*i+t)*3,d=Ie(a,l,c);o[u]=a,o[u+1]=d,o[u+2]=l;let f=Me(a/4.5,l/4.5),p=I(a*1.7,l*1.7),m=.5+.5*(I(a/17+4,l/17)-.5)*2,h=V(.5,.72,I(a/5.5+.5*d,l/9+13)),g=.3+.06*m+.045*h,_=.302+.028*m+.012*h,v=.306-.03*m-.03*h,y=1-V(.015,.12,c.crack),b=.84+.28*f+.07*p-.42*y*c.bank;d<0&&(g=.34+.025*m,_=.322+.015*m,v=.285,b*=.9+.14*V(-2.5,-.3,d));let x=1-V(0,.22,d);b*=1-.34*x*V(-.4,0,d);let S=V(14,60,-c.shore);g+=(.3-g)*S,_+=(.3-_)*S,v+=(.295-v)*S,s[u]=g*b,s[u+1]=_*b,s[u+2]=v*b}let l=new Uint32Array((i-1)*(a-1)*6),u=0;for(let e=0;e<a-1;e++)for(let t=0;t<i-1;t++){let n=e*i+t,r=n+1,a=n+i,o=a+1;t+e&1?(l[u++]=n,l[u++]=a,l[u++]=r,l[u++]=r,l[u++]=a,l[u++]=o):(l[u++]=n,l[u++]=a,l[u++]=o,l[u++]=n,l[u++]=o,l[u++]=r)}let d=new g;d.setAttribute(`position`,new t(o,3)),d.setAttribute(`color`,new t(s,3)),d.setIndex(new t(l,1)),d.computeVertexNormals(),d.computeBoundingSphere();let f=new b(d,new O({vertexColors:!0,roughness:.93,metalness:0}));return f.name=`Skiff terrain`,f.receiveShadow=f.castShadow=!0,f}function ze({minX:e=-96,maxX:t=96,minZ:n=-170,maxZ:r=80,width:i=256,height:a=336}={}){let o=new Float32Array(i*a);for(let s=0;s<a;s++)for(let c=0;c<i;c++)o[s*i+c]=Ie(e+(t-e)*c/(i-1),n+(r-n)*s/(a-1));return{minX:e,maxX:t,minZ:n,maxZ:r,width:i,height:a,data:o}}function Be(e){let n=ee(e^356382),r=[0,1,2,3].map(t=>G({index:31+t,id:`skiff-`+t,seed:e*7+t*131,rock:t&1?`granite`:`limestone`,kind:t%3?`boulder`:`pebble`,lod:`mid`,weathering:.46,age:.74,transport:.69+.03*t,broken:+(t===1)})),i=[],o=1.2,s=new Map,c=(e,t)=>e*73856093^t*19349663,l=(e,t,n)=>{let r=Math.floor((e-n-1.6)/o),i=Math.floor((e+n+1.6)/o),a=Math.floor((t-n-1.6)/o),l=Math.floor((t+n+1.6)/o);for(let o=r;o<=i;o++)for(let r=a;r<=l;r++)for(let i of s.get(c(o,r))??[])if(Math.hypot(i.x-e,i.z-t)<(i.r+n)*1.08)return!1;return!0};for(let e=0;e<9e3&&i.length<520;e++){let e=-44+n()*100,t=n()<.5?-1:1,a=Ae(e)+t*(4+n()*14),u=Pe(a,e);if(u<-2.5||u>6.5)continue;let d=Ie(a,e);if(d<-2.2)continue;let f=u<1.2&&n()<.12?.55+n()*.7:.1+n()**2.2*.42;if(!l(a,e,f))continue;let p={x:a,z:e,r:f,y:d,kind:Math.floor(n()*r.length),yaw:n()*6.283,tilt:(n()-.5)*.3,tone:n()};i.push(p);let m=Math.floor(a/o),h=Math.floor(e/o);s.has(c(m,h))||s.set(c(m,h),[]),s.get(c(m,h)).push(p)}let u=new O({...W({side:160}),vertexColors:!0,normalScale:new d(.8,.8),roughness:.8,metalness:0}),f=new v,p=new N,m=new M,h=new C,_=new a,y=new a,x=[[.5,12],[.22,6],[0,3]],S=new Map,w=e=>{let t=x.find(([t])=>e.r>=t)[1],n=e.kind*16+t;return S.has(n)||S.set(n,r[e.kind].geometry(t,-.2)),S.get(n)},T=0,E=0;for(let e of i){let t=w(e);T+=t.attributes.position.count,E+=t.index.count}let D={position:new Float32Array(3*T),normal:new Float32Array(3*T),color:new Float32Array(3*T),uv:new Float32Array(2*T)},k=new Uint32Array(E),A=0,j=0;for(let e of i){let t=w(e),n=t.attributes.position.array,r=t.attributes.normal.array,i=t.attributes.color.array,a=t.index.array;p.setFromEuler(m.set(e.tilt,e.yaw,e.tilt*.6));let o=2.1*e.r,s=e.r*(.3+.15*e.tone);f.compose(_.set(e.x,e.y+e.r*.55-s,e.z),p,y.set(o,o,o));let c=.62+.36*L(e.x*3.1,e.z*1.7),l=h.setRGB(c*(.97+.2*e.tone),c,c*(1.05-.25*e.tone)).toArray(),u=f.elements;for(let e=0;e<n.length;e+=3)for(let t=0;t<3;t++){let a=3*A+e+t;D.position[a]=u[t]*n[e]+u[4+t]*n[e+1]+u[8+t]*n[e+2]+u[12+t],D.normal[a]=(u[t]*r[e]+u[4+t]*r[e+1]+u[8+t]*r[e+2])/o,D.color[a]=i[e+t]*l[t]}D.uv.set(t.attributes.uv.array,2*A);for(let e=0;e<a.length;e++)k[j++]=A+a[e];A+=n.length/3}for(let e of S.values())e.dispose();let P=new g;for(let[e,n]of Object.entries(D))P.setAttribute(e,new t(n,e===`uv`?2:3));P.setIndex(new t(k,1)),P.computeBoundingSphere();let F=new b(P,u);return F.name=`Skiff stones`,F.castShadow=F.receiveShadow=!0,F.userData.count=i.length,F}function Ve(e){let t=new T;t.name=`Skiff ridges`;for(let[n,r]of[{z:-372,h:70,k:.0065,tone:.33},{z:-428,h:120,k:.0042,tone:.36},{z:-300,h:34,k:.011,tone:.3,x0:-520,x1:-150},{z:-320,h:42,k:.009,tone:.31,x0:170,x1:560}].entries()){let i=r.x0??-760,a=r.x1??760,o=Math.round((a-i)/6),s=[],c=[];for(let t=0;t<=o;t++){let l=i+(a-i)*t/o,u=r.h*(.35+.65*Me(l*r.k+n*13+e%97,n*3.3)**1.6)*V(i-1,i+90,l)*(1-V(a-90,a+1,l)),d=r.z+30*(I(l*.004,n)-.5);if(s.push(l,-6,d+25,l,u*.55,d+8,l,u,d),t<o){let e=t*3;c.push(e,e+3,e+1,e+1,e+3,e+4,e+1,e+4,e+2,e+2,e+4,e+5)}}let l=new g;l.setAttribute(`position`,new j(s,3)),l.setIndex(c),l.computeVertexNormals();let u=new b(l,new O({color:new C(r.tone,r.tone*1.02,r.tone*1.06),roughness:1}));u.name=`Skiff ridge `+n,t.add(u)}return t}function He({start:e=[.8,22],loop:t={x:-30,z:-98,r:37}}={}){let n=[];for(let t=e[1];t>=-32;t-=.5)n.push([Ae(t),t]);let r=[t.x+t.r,t.z],i=n[n.length-1],a=Math.hypot(r[0]-i[0],r[1]-i[1]);for(let e=.5;e<a;e+=.5){let t=e/a,o=t*t*(3-2*t);n.push([i[0]+(r[0]-i[0])*o,i[1]+(r[1]-i[1])*t])}let o=[0];for(let e=1;e<n.length;e++)o.push(o[e-1]+Math.hypot(n[e][0]-n[e-1][0],n[e][1]-n[e-1][1]));let s=o[o.length-1],c=2*Math.PI*t.r;function l(e,r={}){if(e<=s){let t=0,i=o.length-1;for(;i-t>1;){let n=t+i>>1;o[n]<=e?t=n:i=n}let a=Math.max(0,(e-o[t])/Math.max(1e-6,o[i]-o[t]));return r.x=n[t][0]+(n[i][0]-n[t][0])*a,r.z=n[t][1]+(n[i][1]-n[t][1])*a,r}let i=-(e-s)/t.r;return r.x=t.x+t.r*Math.cos(i),r.z=t.z+t.r*Math.sin(i),r}let u={};function d(e,t,n=0,r=4,i=30){let a=n,o=1/0;for(let s=Math.max(0,n-r);s<=n+i;s+=.25){l(s,u);let n=(u.x-e)**2+(u.z-t)**2;n<o&&(o=n,a=s)}return a}function f(e,t){return d(e,t,0,0,s+c)}return{at:l,nearest:d,nearestAll:f,leadLength:s,loopLength:c,loop:t}}var Ue={chase:{back:7.38,side:.16,up:2.45,ahead:2.55,lookY:-.26},high:{back:5.85,side:1.25,up:6.75,ahead:2.2,lookY:0},top:{back:4.3,side:2.3,up:9.75,ahead:.52,lookY:0},stern:{back:5.95,side:-1.25,up:4.15,ahead:-.4,lookY:-.15}};function We({ground:e}){let t={heading:0,rate:0,x:0,z:0,slow:0};function n(e){let n=e.state;Object.assign(t,{heading:n.heading,rate:0,x:n.x,z:n.z,slow:n.heading})}function r(e,n){let r=n.state,i=r.heading-t.heading;i=Math.atan2(Math.sin(i),Math.cos(i));let a=2.4;t.rate+=(a*a*i-2*a*t.rate)*e,t.heading+=t.rate*e;let o=r.heading-t.slow;o=Math.atan2(Math.sin(o),Math.cos(o)),t.slow+=o*(1-Math.exp(-e/2.6));let s=1-Math.exp(-e/.18);t.x+=(r.x-t.x)*s,t.z+=(r.z-t.z)*s}r.reset=n;function i(n,r,i,a,o=t){let s=Ue[r]??Ue.chase,c=r===`high`?o.slow:o.heading,l=-Math.sin(c),u=-Math.cos(c),d=Math.cos(c),f=-Math.sin(c),p=o.x+l*s.ahead,m=o.z+u*s.ahead,h=s.lookY,g=o.x-l*s.back+d*s.side,_=o.z-u*s.back+f*s.side,v=g-p,y=s.up-h,b=_-m,x=Math.hypot(v,y,b),S=Math.atan2(v,b),C=Math.asin(y/x);S+=i?.yaw??0,C=Math.min(1.5,Math.max(.03,C+(i?.pitch??0)));let w=a<1?1+.95*(1-a):1;x*=Math.min(2.7,Math.max(.42,i?.zoom??1))*w,v=x*Math.cos(C)*Math.sin(S),y=x*Math.sin(C),b=x*Math.cos(C)*Math.cos(S);let T=p+v,E=h+y,D=m+b;E=Math.max(E,e(T,D)+.9,.5),n.position.set(T,E,D),n.up.set(0,1,0),n.lookAt(p,h,m),n.updateMatrixWorld()}return{state:t,tick:r,reset:n,place:i}}var Ge={x:.8,z:22,heading:0},Ke=.84;function qe(e){let t=new Set,n={manual:!1,lever:0,last:-1,resume:-1e9,from:0,progress:0,keysAfter:1/0},r=(...e)=>e.some(e=>t.has(e));function i(){Object.assign(n,{manual:!1,lever:0,last:-1,resume:-1e9,from:0,progress:0})}function a(t,i){let a=i.state,o=t>n.keysAfter,s=o&&r(`KeyW`,`ArrowUp`),c=o&&r(`KeyS`,`ArrowDown`),l=o&&r(`KeyA`,`ArrowLeft`),u=o&&r(`KeyD`,`ArrowRight`),d=1/60;if((s||c||l||u)&&(n.manual||(n.lever=Math.max(0,a.thrust/1500)),n.manual=!0,n.last=t),n.manual){s&&(n.lever=Math.min(1,n.lever+.6*d)),c&&(n.lever=Math.max(0,n.lever-1.2*d));let r=n.lever;c&&n.lever===0&&(r=a.u>.25?-.8:0);let i=l?1:u?-1:0;return t-n.last>4.5&&(n.manual=!1,n.resume=t,n.from=n.lever,n.progress=e.nearestAll(a.x,a.z)),{throttle:r,steer:i}}let f=V(1.5,2.45,t),p=(Ke+.12*(1-V(3,5.5,t)))*f;t-n.resume<2.8&&(p=n.from+(p-n.from)*V(n.resume,n.resume+2.8,t));let m=Y(a,e,n.progress,9+.9*Math.max(0,a.u),{});return n.progress=Math.max(n.progress,m.progress),{throttle:p,steer:m.steer*V(1.6,2.4,t)}}return{state:n,held:t,control:a,reset:i}}function Je({seed:e=6138}={}){let t=R(),n=B({seed:e,wind:[-.26,.966],slope:.107,count:26,gust:.32,shelter:{origin:[0,15],axis:[0,-1],from:-6,to:42,calm:.53}}),r=oe({seed:e,calm:!0}),i=He(),a=We({ground:Ie}),o=qe(i),s=new Float32Array(1920),c=0,l=new Float64Array(12),u=new Float64Array(12),d={boat:{},rig:{}};function f(e){u.set(l);let t=a.state;l.set([e.x,e.y,e.z,e.pitch,e.heading,e.roll,e.motor,c,t.x,t.z,t.heading,t.slow])}function p(e){let t=Math.max(0,Math.min(1,e*60-h.tick)),n=e=>l[e]+(l[e]-u[e])*t,r=e=>l[e]+Math.atan2(Math.sin(l[e]-u[e]),Math.cos(l[e]-u[e]))*t,i=d.boat,a=d.rig;return i.x=n(0),i.y=n(1),i.z=n(2),i.pitch=n(3),i.heading=r(4),i.roll=n(5),i.motor=n(6),i.spin=r(7),a.x=n(8),a.z=n(9),a.heading=r(10),a.slow=r(11),d}function m(e,t,n){let r=n.state,i=Math.round(e*60)%240*8;c=(c+t*r.thrust*.05)%(2*Math.PI);let o=Math.sin(r.heading),l=Math.cos(r.heading);s[i]=e,s[i+1]=r.x,s[i+2]=r.z,s[i+3]=r.heading,s[i+4]=Math.hypot(r.u,r.v),s[i+5]=l*r.v-o*r.u,s[i+6]=-l*r.u-o*r.v,s[i+7]=r.r,a.tick(t,n),f(r)}m.reset=e=>{c=0,s.fill(-1),a.reset(e),o.reset(),f(e.state),f(e.state)};let h=se({hull:t,waves:n,wake:r,ground:Ie,start:Ge,helm:o.control,onTick:m});function g(e,t={}){let n=Math.floor(e*60+1e-6),r=n%240*8,i=e-n/60;return e<0||Math.abs(s[r]-n/60)>.001?null:(t.x=s[r+1]+i*s[r+5],t.z=s[r+2]+i*s[r+6],t.heading=s[r+3]+i*s[r+7],t.speed=s[r+4],t)}function _(){let e=h.craft.state,t=r.measure(e.x,e.z,6);return{study:`skiff`,value:+t.behind.toFixed(4),unit:`m² foam cover left behind (> 6 m from the hull)`,cover:+t.cover.toFixed(4),aeration:+t.air.toFixed(4),peak:+t.peak.toFixed(3),particles:t.particles,speed:+Math.hypot(e.u,e.v).toFixed(3),heading:+e.heading.toFixed(4),trim:+(e.pitch*180/Math.PI).toFixed(3),roll:+(e.roll*180/Math.PI).toFixed(3),heave:+e.y.toFixed(4),thrust:+e.thrust.toFixed(1),x:+e.x.toFixed(3),z:+e.z.toFixed(3),time:h.time,manual:o.state.manual}}return{hull:t,waves:n,wake:r,route:i,rig:a,helm:o,voyage:h,pose:g,display:p,proof:_,get spin(){return c}}}var Ye=new a(.13,.239,-.96).normalize(),$={sun:Ye.toArray(),sunColour:[1,.85,.62],intensity:4.1,glow:1.5,zenith:[.062,.15,.29],horizon:[.35,.53,.7],ambient:[.19,.25,.31],foamAmbient:1.18,fog:[.275,.42,.56],density:.0047},Xe={absorb:[.378,.208,.346],scatter:[.0048,.017,.011],caustics:.84,refraction:.095};function Ze(){let e=new i(470,96,48),n=e.attributes.position,r=new Float32Array(n.count*3),a=[0,0,0],o=[0,0,0];for(let e=0;e<n.count;e++){let t=Math.hypot(n.getX(e),n.getY(e),n.getZ(e));a[0]=n.getX(e)/t,a[1]=n.getY(e)/t,a[2]=n.getZ(e)/t,ve(a,$,o),r.set(o,e*3)}e.setAttribute(`color`,new t(r,3));let s=new b(e,new m({vertexColors:!0,side:1,fog:!1,depthWrite:!1}));s.name=`Skiff sky`,s.renderOrder=-10,s.frustumCulled=!1;let c=new b(new y(2.6,32),new m({color:new C(26,22,16),fog:!1,depthWrite:!1}));return c.position.copy(Ye).multiplyScalar(455),c.lookAt(0,0,0),c.renderOrder=-9,s.add(c),s}async function Qe({r:t,scene:n,camera:r,params:i,seed:a,fixed:o,inputs:s,invalidate:c,quality:l}){let f=Je({seed:a});t.toneMappingExposure=.92,r.fov=43,r.updateProjectionMatrix();let{hull:p,waves:m,wake:h,rig:g,helm:v,voyage:y}=f;n.fog=new w(new C(...$.fog),$.density),n.background=new C(...$.horizon);let b=Ze();n.add(b),n.add(Re(a),Be(a),Ve(a));let x=new _(new C(...$.sunColour),$.intensity);x.castShadow=!0,x.shadow.mapSize.set(2048,2048),Object.assign(x.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:260}),x.shadow.camera.updateProjectionMatrix(),x.shadow.bias=-4e-4,x.shadow.normalBias=.03,n.add(x,x.target),n.add(new u(new C(.46,.62,.8),new C(.25,.24,.17),1.05));let S=H(p);n.add(S.group);let T={};function E(e,t,n){let r=f.pose(t,T);if(!r||r.speed<3.4)return null;let i=-Math.sin(r.heading),a=-Math.cos(r.heading),o=Math.cos(r.heading),s=-Math.sin(r.heading),c=p.half*.33-p.centre,l=e.x*(p.breadth(c+p.centre)+.115);n.x=r.x+i*c+o*l,n.z=r.z+a*c+s*l,n.y=m.heightAt(n.x,n.z,t)+.038;let u=r.speed*.22;return n.vx=i*u+o*l*1.45,n.vz=a*u+s*l*1.45,n}E.cacheLaunch=!0;let D=e({seed:a,budget:64,track:E,families:!0,pause:.3,blend:!0,emitters:[-1,1].map(e=>({x:e,z:0,radius:.055,speed:1.83,size:.009}))}),O=new d;n.add(D.object);let k=await Oe({renderer:t,waves:m,hull:p,wake:h,land:ze(),optics:Xe,sky:$,mirror:l?.level===2?.75:.5}),A={yaw:0,pitch:0,zoom:1},j=!o;function M(e,i,a){if((!Number.isFinite(e)||e<0)&&(e=0),v.held.clear(),!o)for(let e of s.keys)v.held.add(e);v.state.keysAfter=e<y.time-1e-9?e:y.time,y.advance(e).rewound&&D.clear();let c=y.craft.state,l=f.display(e),u=l.boat;S.group.position.set(u.x,u.y,u.z),S.group.rotation.set(u.pitch,u.heading,-u.roll,`YXZ`),S.motor.rotation.y=-u.motor,S.prop.rotation.z=u.spin,x.target.position.set(u.x,0,u.z-4),x.position.copy(x.target.position).addScaledVector(Ye,120),x.target.updateMatrixWorld(),Object.assign(A,{yaw:s.yaw||0,pitch:s.pitch||0,zoom:s.zoom||1}),g.place(r,a,A,r.aspect,l.rig),b.position.copy(r.position),D.update(e,r,t.getDrawingBufferSize(O).height),j&&t.isWebGPURenderer&&(D.object.count=1,D.object.visible=!0),j=!1,k.boat(S.frame,Math.hypot(c.u,c.v),{load:Math.abs(c.thrust)/1500,motor:u.motor,yaw:c.r,slip:c.v}),k.render(n,r,e,D.object)}function N(){y.reset(),D.clear(),v.state.keysAfter=1/0}function P(){k.dispose(),D.dispose(),x.shadow.dispose(),n.traverse(e=>{if(e.isInstancedMesh&&e.dispose(),e.geometry?.dispose?.(),e.material)for(let t of[].concat(e.material))t.dispose()})}return{water:k,draw:M,proof:()=>({...f.proof(),renderer:k.stats.renderer}),reset:N,dispose:P,hint:`W / S throttle and brake · A / D steer · Drag to look`,resize(){},sim:f}}export{Qe as build,Xe as optics,$ as sky};