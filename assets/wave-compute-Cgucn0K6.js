import{c as e,d as t,l as n,n as r,o as i,u as a}from"./spectrum-DQ_T49wJ.js";var o=8;function s(e,t){let n=new Float32Array(4*Math.max(e/2,t));for(let t=0;t<e/2;t++){let r=2*Math.PI*t/e;n[t*4]=Math.cos(r),n[t*4+1]=Math.sin(r)}for(let e=0;e<t;e++){let r=-2*Math.PI*e/t;n[e*4+2]=Math.cos(r),n[e*4+3]=Math.sin(r)}return n}function c(e){return`
const N=${e}u;
const COUNT=N*N;
@group(0) @binding(0) var<storage,read> spectrum:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> rows:array<vec2f>;
@group(0) @binding(2) var<storage,read_write> surface:array<f32>;
@group(0) @binding(3) var<storage,read_write> photons:array<atomic<u32>>;
@group(0) @binding(4) var<storage,read_write> result:array<u32>;
struct Window { first:u32, rate:f32, focus:f32, heightScale:f32, frames:u32 }
@group(0) @binding(5) var<uniform> band:Window;
var<workgroup> data:array<vec2f,${e}>;

fn turn(a:vec2f,r:vec2f)->vec2f{
 return vec2f(r.x*a.x-r.y*a.y,r.y*a.x+r.x*a.y);
}

fn ifft(i:u32,w:vec2f)->vec2f{
 data[reverseBits(i)>>${32-Math.log2(e)}u]=w;
 workgroupBarrier();
 for(var span=1u;span<N;span*=2u){
   if(i<N/2u){
     let j=i%span;
     let a=(i/span)*(2u*span)+j;
     let l=data[a];
     let r=turn(data[a+span],spectrum[COUNT+j*N/(2u*span)].xy);
     data[a]=l+r;
     data[a+span]=l-r;
   }
   workgroupBarrier();
 }
 return data[i];
}

@compute @workgroup_size(${e})
fn east(@builtin(local_invocation_index) x:u32,@builtin(workgroup_id) g:vec3u){
 let k=x+N*g.x;
 let a=spectrum[k];
 let cycle=(i32(a.z)*i32(band.first+g.y))%i32(band.frames);
 let phase=spectrum[COUNT+u32(select(cycle,cycle+i32(band.frames),cycle<0))].zw;
 rows[k+COUNT*g.y]=ifft(x,turn(a.xy,phase));
}
@compute @workgroup_size(${e})
fn north(@builtin(local_invocation_index) y:u32,@builtin(workgroup_id) g:vec3u){
 let k=g.x+N*y+COUNT*g.y;
 surface[k]=ifft(y,rows[k]).x;
 atomicStore(&photons[k],0u);
}

fn slot(p:vec2i,slice:u32)->u32{
 let c=vec2u(p)&vec2u(N-1u);
 return c.x+N*c.y+COUNT*slice;
}

fn gradient(p:vec2i,slice:u32)->vec2f{
 let x=vec2i(1,0);
 let z=vec2i(0,1);
 return (band.rate*.5)*vec2f(surface[slot(p+x,slice)]-surface[slot(p-x,slice)],
   surface[slot(p+z,slice)]-surface[slot(p-z,slice)]);
}

// Conservative tent splats. Fixed-point atomics keep the answer independent
// of the order in which the refracted rays land on a patch of sand.
fn deposit(p:vec2i,slice:u32,w:f32){
 atomicAdd(&photons[slot(p,slice)],u32(round(w*16384.)));
}
@compute @workgroup_size(8,8)
fn focusRays(@builtin(global_invocation_id) id:vec3u){
 let p=vec2i(id.xy);
 let f=id.z;
 let slope=gradient(p,f);
 for(var j=-1;j<=1;j+=2){
   let dz=vec2i(0,j);
   let south=gradient(p+dz,f);
   for(var i=-1;i<=1;i+=2){
     let dx=vec2i(i,0);
     let normal=(slope*9.+gradient(p+dx,f)*3.+south*3.+gradient(p+dx+dz,f))*.0625;
     let bed=vec2f(p)+.25*vec2f(vec2i(i,j))+normal*band.focus;
     let q=vec2i(floor(bed));
     let t=fract(bed);
     deposit(q,f,(1.-t.x)*(1.-t.y));
     deposit(q+vec2i(1,0),f,t.x*(1.-t.y));
     deposit(q+vec2i(0,1),f,(1.-t.x)*t.y);
     deposit(q+vec2i(1),f,t.x*t.y);
   }
 }
}
@compute @workgroup_size(8,8)
fn finish(@builtin(global_invocation_id) id:vec3u){
 let q=vec2i(id.xy);
 let k=slot(q,id.z);
 let slope=gradient(q,id.z);
 let beam=f32(atomicLoad(&photons[k]))/65536.;
 let packed=vec4f(128.+slope*${n.slope}.,128.+surface[k]*band.heightScale,beam*${n.light}.);
 result[k]=pack4x8unorm(packed/255.);
}
`}async function l(e,t){e.pushErrorScope(`validation`),e.pushErrorScope(`out-of-memory`),e.pushErrorScope(`internal`);let n;try{n=t()}catch(e){n=Promise.reject(e)}let[r,...i]=await Promise.all([n,e.popErrorScope(),e.popErrorScope(),e.popErrorScope()]),a=i.find(Boolean);if(a)throw Error(a.message);return r}function u(e,n=t,r=null,i={}){return d([e],[n],r,0,i)}async function d(t,r=e,i=null,u=0,d={}){let{signal:f,device:p,gpu:m=globalThis.navigator?.gpu,allowFallback:h=!1}=d;f?.throwIfAborted();let{n:g,bytes:_,layerBytes:v,starts:y}=a(r,u,t);if(!t)throw TypeError(`Expected wave spectra`);let b=`Inland waves`,x;if(!p&&(x=await m?.requestAdapter(),f?.throwIfAborted(),!x||!h&&(x.info?.isFallbackAdapter||x.isFallbackAdapter)))return null;let S=[],C=p??await x.requestDevice({label:b});try{f?.throwIfAborted();let e=r.reduce((e,t)=>Math.max(e,t.frames),0),a=Math.min(o,e),u=t[0].byteLength,d=a*v,m=GPUBufferUsage,h=!!p&&!f&&!i&&_<=67108864,w=(e,t)=>{let n=C.createBuffer({label:b,size:e,usage:t});return S.push(n),n},T,E,D,O=await l(C,()=>{let t=C.createShaderModule({label:b,code:c(g)}),n=Array.from({length:6},(e,t)=>({binding:t,visibility:GPUShaderStage.COMPUTE,buffer:{type:t===5?`uniform`:t===0?`read-only-storage`:`storage`}})),i=C.createBindGroupLayout({entries:n,label:b}),a=C.createPipelineLayout({label:b,bindGroupLayouts:[i]});return T=[w(u+16*Math.max(g/2,e),m.STORAGE|m.COPY_DST),w(d*2,m.STORAGE),w(d,m.STORAGE),w(d,m.STORAGE),w(d,m.STORAGE|m.COPY_SRC),w(32,m.UNIFORM|m.COPY_DST)],E=w(h?v*r.reduce((e,t)=>e+t.frames,0):d,m.COPY_DST|m.MAP_READ),D=C.createBindGroup({label:b,layout:i,entries:T.map((e,t)=>({binding:t,resource:{buffer:e}}))}),Promise.all([`east`,`north`,`focusRays`,`finish`].map(e=>C.createComputePipelineAsync({label:b+` `+e,layout:a,compute:{module:t,entryPoint:e}})))}),k=new Uint8Array(_),A=new ArrayBuffer(32),j=new Uint32Array(A),M=new Float32Array(A,4,3);function N(e,i,o){let{length:c,focus:l,heightScale:d,frames:f}=r[e],p=Math.min(a,f-i);i||(M.set([g/c,(1-1/1.333)*l*g/c,d??n.height]),j[4]=f,C.queue.writeBuffer(T[0],0,t[e]),e&&f===r[e-1].frames||C.queue.writeBuffer(T[0],u,s(g,f))),j[0]=i,C.queue.writeBuffer(T[5],0,A);let m=C.createCommandEncoder({label:b}),h=m.beginComputePass({label:b});h.setBindGroup(0,D);for(let[e,t]of O.entries())h.setPipeline(t),e<2?h.dispatchWorkgroups(g,p):h.dispatchWorkgroups(g/8,g/8,p);h.end(),m.copyBufferToBuffer(T[4],0,E,o,p*v),C.queue.submit([m.finish()])}function P(e,t){try{k.set(new Uint8Array(E.getMappedRange(0,e)),t)}finally{E.unmap()}}if(h){let e=E.size;await l(C,()=>{for(let[e,{frames:t}]of r.entries())for(let n=0;n<t;n+=a)N(e,n,(y[e]+n)*v);return E.mapAsync(GPUMapMode.READ,0,e)}),P(e,0)}else for(let[e,{frames:t}]of r.entries())for(let n=0;n<t;n+=a){f?.throwIfAborted();let r=Math.min(a,t-n),o=r*v;await l(C,()=>(N(e,n,0),E.mapAsync(GPUMapMode.READ,0,o))),P(o,(y[e]+n)*v),f?.throwIfAborted(),i?.(y[e]+n+r),f?.throwIfAborted()}let F=x?.info??C.adapterInfo;return{data:k,device:{vendor:F?.vendor,architecture:F?.architecture}}}finally{for(let e of S)e.destroy();p||C.destroy()}}async function f({bands:t=e,spectra:n,seed:o=0,reverseWind:s=!1,extraLayers:c=0,backend:l=`auto`,device:u,gpu:f,signal:p,onProgress:m}={}){if(p?.throwIfAborted(),![`auto`,`webgpu`,`cpu`].includes(l))throw RangeError(`Unknown wave backend`);let h=a(t,c,n);t=t.map(e=>({...e}));let g=n??i(t,{seed:o,reverseWind:s}),_,v=!1,y=0,b=m&&(e=>{if(!(e<=y)){y=e;try{m(e,h.frames)}catch(e){throw v=!0,e}}});if(l!==`cpu`)try{let e=await d(g,t,b,c,{device:u,gpu:f,signal:p,allowFallback:l===`webgpu`});if(e)return{data:e.data,bands:t,layout:h,backend:`webgpu`,adapter:e.device};if(l===`webgpu`)throw Error(`WebGPU unavailable`)}catch(e){if(l===`webgpu`||v||p?.aborted)throw e;_=e?.message??String(e)}return{data:r(g,c,t,{signal:p,onProgress:b}),bands:t,layout:h,backend:`cpu`,issue:_}}export{f as n,d as r,u as t};