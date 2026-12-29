import {ior} from './lagoon/optics.js'

export function fallLight({particles}){
  return /* wgsl */`
const D=${particles};
const groups=D/64;
const bins=32;
const counts=M*9;
const sun=vec3f(-.48,1.,-.28);
@group(0) @binding(6) var<storage,read_write> energy:array<atomic<u32>>;
@group(0) @binding(7) var<storage,read_write> drops:array<vec4f>;
@group(0) @binding(8) var atlas:texture_storage_2d<rgba16float,write>;

fn surface(i:i32,j:i32)->f32{
  let k=N+nearCell(i,j);
  return old[k].x+bed[k].x;
}
fn deposit(k:i32,w:f32){atomicAdd(&energy[k],u32(round(w*65536.)));}
@compute @workgroup_size(64)
fn photons(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); if(k>=M){return;}
  let i=k%X; let j=k/X;
  let n=normalize(vec3f(surface(i-1,j)-surface(i+1,j),2.*dx,surface(i,j-1)-surface(i,j+1)));
  let r=refract(-normalize(sun),n,1./${ior});
  let p=vec2f(f32(i),f32(j))+r.xz*old[N+k].x/(-r.y*dx);
  let a=vec2i(floor(p)); let f=fract(p);
  deposit(nearCell(a.x,a.y),(1.-f.x)*(1.-f.y));
  deposit(nearCell(a.x+1,a.y),f.x*(1.-f.y));
  deposit(nearCell(a.x,a.y+1),(1.-f.x)*f.y);
  deposit(nearCell(a.x+1,a.y+1),f.x*f.y);
}
fn slice(y:f32)->i32{return clamp(i32((y-level)*4.),0,7);}
fn project(p:vec3f)->i32{
  let uv=(p.xz-(p.y-level)*sun.xz-vec2f(left,startZ))/dx;
  return nearCell(i32(floor(uv.x)),i32(round(uv.y)));
}
fn visibility(p:vec3f)->f32{
  let k=project(p);var tau=0.;
  for(var j=slice(p.y);j<8;j++){
    tau+=f32(atomicLoad(&energy[M*(1+j)+k]))/65536.;
  }
  return exp(-tau);
}
fn lane(i:i32)->f32{return left+(f32(i)+.5)*dx;}
fn hash(k:i32)->f32{
  var h=u32(k)*370603u+51787u;
  h=(h^(h>>13u))*1442695041u;
  return f32(h>>8u)/16777216.;
}
@compute @workgroup_size(64)
fn extinction(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); if(k>=X*H){return;}
  let i=k%X; let age=k/X;
  let a=lip[slot(i,age)];
  if(a.x<=0.){return;}
  let p=parcel(i,age);
  if(p.y<level){return;}
  let spray=pinch(p.z,f32(age)*dt);
  deposit(M*(1+slice(p.y))+project(vec3f(lane(i),p.y,p.x)),
    (2.+75.*p.w+28.*spray)*a.x*dt/dx);
}

fn storeVertex(i:i32,j:i32,p:vec4f,c:vec4f){
  textureStore(atlas,vec2i(i,j),p);
  textureStore(atlas,vec2i(i+X,j),c);
}
@compute @workgroup_size(64)
fn publish(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); if(k>=N+M+X*H){return;}
  let i=k%X;let j=k/X;
  if(j<R+P){
    let s=old[k];
    var y=s.x+bed[k].x;
    var air=s.w/max(s.x,.001);
    var wet=0.;var light=1.;
    var z=bed[i].z+f32(j-R+1)*dx;
    if(j>=R){
      z=startZ+f32(j-R)*dx;
      let foam=old[F+k-N];
      air+=foam.x+.45*old[B+k-N].w;
      y+=.024*foam.x*(hash(k)-.5);
      wet=foam.y;
      light=f32(atomicLoad(&energy[k-N]))/65536.*visibility(vec3f(lane(i),y,z));
    }
    // Extend neighbouring wet elevations through the host's rock mesh.
    if(s.x<.0001){
      var sum=0.;var count=0.;
      for(var d=0;d<4;d++){
        let b=k+array<i32,4>(-1,1,-X,X)[d];
        if(b>=0 && b<N+M && (b<N)==(k<N) && abs(b%X-i)<=1 && old[b].x>.0001){
          count+=1.;sum+=old[b].x+bed[b].x;
        }
      }
      if(count>0.){y=sum/count+.008;}
    }
    storeVertex(i,j,vec4f(lane(i),y,z,smoothstep(0.,.003,s.x)),vec4f(air,light,wet,s.x));
    return;
  }
  let age=j-R-P;
  let p=parcel(i,age);
  let t=f32(age)*dt;
  let a=lip[slot(i,age)];
  let phase=(f32(clock.tick)-f32(age))/21.;
  let seed=i+X*i32(floor(phase));
  let noise=mix(hash(seed),hash(seed+X),smoothstep(0.,1.,fract(phase)))-.5;
  let neck=pinch(p.z,t);
  let strand=smoothstep(.0,.018,p.z);
  let air=min(1.,p.w+neck+(1.-strand)*t*2.+t*t*(.6+noise*.95)*a.w/(.7+14.*p.z));
  let pos=vec3f(lane(i)+noise*t*.078+neck*dx*(.5-f32(i%2))*.8,max(level-.05,p.y),p.x+noise*t*.18);
  // Contract the material strip into a ligament before breakup.
  // Multiply its optical thickness by the inverse surviving width.
  let width=max(.06,1.-neck);
  let cover=smoothstep(.0001,.003,p.z)*(1.-neck)*smoothstep(level-.05,level,p.y);
  storeVertex(i,j,vec4f(pos,cover),vec4f(air,visibility(pos),neck,p.z/width));
}

// Histogram by workgroup and camera-space depth. A local rank preserves
// the input order inside each bin even on replay.
fn bin(p:vec3f)->i32{return clamp(i32(dot(clock.view,vec4f(p,1))*3.+32.),0,bins-1);}
@compute @workgroup_size(64)
fn particles(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); let i=k%X; let r=hash(k);
  var p=vec4f(0);
  if(k<D/4){
    let age=1+(i32(clock.tick)+k/X*13+i*7)%(H-1);
    let s=parcel(i,age);
    let t=f32(age)*dt;
    let broken=pinch(s.z,t);
    let volume=lip[slot(i,age)].x*dx*dt*broken;
    p=vec4f(lane(i)+(r-.5)*t*.36,s.y,s.x+(hash(k+1)-.5)*t*.48,
        select(0.,min(.006,pow(volume*.23873,1./3.)),s.y>level));
  }else if(k<3*D/4){
    let period=96;
    let age=(i32(clock.tick)+i32(96.*r))%period;
    let t=f32(age)*dt;
    let a=lip[H*X+slot(i,age)];
    let kick=sqrt(a.z)*1.8;
    let v=kick*(.34+hash(k+3));
    let z=a.y/max(.0001,a.x);
    let y=t*(v-4.905*t);
    p=vec4f(lane(i)+(hash(k+89)-.5)*t*2.,surface(i,i32((z-startZ)/dx))+y,z+t*(hash(k+1)*2.-.5),
      select(0.,.002+.004*hash(k+9),y>.0 && kick>.4 && hash(k+41)<min(.9,a.z)));
  }else{
    let j=i32(r*f32(min(P,20)));
    let m=j*X+i;
    let depth=hash(k+31)*.42;
    let gas=layer(m,i32(depth/dz));
    let offset=fract(f32(clock.tick)*dt*(.31+gas.y)+r);
    p=vec4f(lane(i)+(hash(k+7)-.5)*dx,surface(i,j)-depth+dx*(offset-.5),
      startZ+f32(j)*dx,.006*smoothstep(.015,.25,gas.w));
  }
  if(k>=D/4 && k<3*D/4 && p.w>0.){
    // Project the sphere cross sections of secondary spray samples.
    // The sample weight compensates for thinning at medium quality.
    let opacity=3.141593*p.w*p.w*(4096./f32(D))/(dx*dx);
    deposit(M*(1+slice(p.y))+project(p.xyz),opacity);
  }
  drops[k]=p;
  atomicAdd(&energy[counts+bin(p.xyz)*groups+k/64],1u);
}
@compute @workgroup_size(1)
fn prefix(){
  var total=0u;
  for(var j=0;j<bins*groups;j++){
    total+=atomicExchange(&energy[counts+j],total);
  }
}
@compute @workgroup_size(64)
fn scatter(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); let p=drops[k];let b=bin(p.xyz);
  var rank=i32(atomicLoad(&energy[counts+b*groups+k/64]));
  for(var j=k/64*64;j<k;j++){rank+=select(0,1,bin(drops[j].xyz)==b);}
  let scale=sqrt(4096./f32(D));
  textureStore(atlas,vec2i(rank%X,R+P+H+rank/X),vec4f(p.xyz,p.w*scale));
}
`
}

