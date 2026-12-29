import {ior} from './lagoon/optics.js'

export function fallLight({particles}){
  return /* wgsl */`
const D=${particles};
const groups=D/64;
const bins=32;
const counts=M*9;
const sun=vec3f(-.48,1.,-.8);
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
fn slice(y:f32)->i32{return clamp(i32((y-level)*2.),0,7);}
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
// A label is fixed to a strand and its release instant through the whole flight.
fn field(i:i32,birth:i32,span:f32)->f32{
  let u=f32(birth)/span;
  let k=i+X*i32(floor(u));
  return mix(hash(k),hash(k+X),smoothstep(0.,1.,fract(u)));
}
fn entrained(a:vec4f,h:f32,t:f32,density:f32)->f32{
  let draw=max(0.,a.x/max(.00001,a.w*h)-1.);
  let shear=g*travel(t);
  let strain=draw*shear/(1.+15.*h);
  return 1.-(1.-a.z)*exp(-strain*(.11+.19*density)-pinch(h,t));
}
@compute @workgroup_size(64)
fn extinction(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); if(k>=X*H){return;}
  let i=k%X; let age=k/X;
  let a=lip[slot(i,age)];
  if(a.x<=0.){return;}
  let p=parcel(i,age);
  if(p.y<level){return;}
  let spray=entrained(a,p.z,f32(age)*dt,.5);
  deposit(M*(1+slice(p.y))+project(vec3f(lane(i),p.y,p.x)),
    (2.+75.*p.w+16.*spray)*a.x*dt/dx);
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
      air+=foam.x+.38*old[B+k-N].w;
      let churn=field(i,i32(clock.tick)+41*j,34.)-.5;
      y+=foam.x*(.13*churn+.056*foam.y)+.018*old[B+k-N].y;
      wet=foam.y;
      light=f32(atomicLoad(&energy[k-N]))/65536.*visibility(vec3f(lane(i),y,z));
    }
    if(j==R-1 && s.x>.0001){
      // Use the exact same elevation for both sides of the launch seam.
      let a=lip[slot(i,0)];
      if(a.x>0.){y=a.y;}
    }
    if(j<R && s.x>.001){
      let chart=old[charts+k];
      let f=abs(2.*f32((clock.tick+1u)%336u)/336.-1.);
      let fold=mix(field(i,i32((z+chart.y)*240.),54.),field(i,i32((z+chart.w)*240.),54.),f)-.5;
      y+=.016*fold*min(1.,f32(R-1-j)*.5)*smoothstep(.03,.16,s.x);
      let side=abs(s.y)/s.x;
      let speed=s.z/s.x;
      air+=.43*smoothstep(.11,.76,side)*smoothstep(.36,1.44,speed);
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
    textureStore(atlas,vec2i(i,R+P+H+j),old[charts+k]);
    storeVertex(i,j,vec4f(lane(i),y,z,smoothstep(0.,.003,s.x)),vec4f(air,light,wet,s.x));
    return;
  }
  let age=j-R-P;
  let p=parcel(i,age);
  let t=f32(age)*dt;
  let a=lip[slot(i,age)];
  let birth=i32(clock.tick)-age;
  let bundle=field(i,birth,38.);
  let air=entrained(a,p.z,t,bundle);
  let cover=smoothstep(.0001,.004,p.z)*(1.-smoothstep(.42,.88,air));
  // A dry lane must not pin the wet neighbour's flight to the crest.
  var pos=vec3f(lane(i),p.y,p.x);
  if(a.x<.001){
    let l=max(0,i-1);let r=min(X-1,i+1);
    let adjacent=select(l,r,lip[slot(l,age)].x<lip[slot(r,age)].x);
    let edge=parcel(adjacent,age);
    pos=vec3f(lane(i),edge.y,edge.x);
  }
  storeVertex(i,j,vec4f(pos,cover),vec4f(air,visibility(pos),t,p.z));
}

fn bin(p:vec3f)->i32{return clamp(i32(dot(clock.view,vec4f(p,1))*3.+32.),0,bins-1);}
@compute @workgroup_size(64)
fn particles(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); let i=k%X;let now=i32(clock.tick);
  let row=k/X;
  var pos=vec3f(0);var axis=vec3f(0);var radius=0.;var opacity=0.;
  if(k< D*2/3){
    // 149 is coprime to 240. Partial groups cover the entire flight.
    let age=(now+row*149+i*59)%H;
    let birth=now-age;
    let seed=k+birth*617;
    let r=hash(seed);let w=hash(seed+73)-.5;let u=hash(seed+145)-.5;
    let a=lip[slot(i,age)];
    let s=parcel(i,age);
    let t=(f32(age)+hash(seed+30))*dt;
    let f=travel(t);
    let bundle=field(i,birth,38.);
    let tuft=field(i,birth,11.);
    let fine=field(i,birth,2.);
    let air=entrained(a,s.z,t,bundle);
    let draw=1.-a.w/max(.001,length(vec2f(a.w,g*f)));
    let split=air*draw;
    let spray=r<.38;
    let haze=r<.032;
    let fan=select(.06+.13*tuft,.76,spray)*split;
    let step=shelf(i,a,t);
    let vx=(bundle-.5)*.6+(tuft-.5)*.116+w*fan;
    let vz=a.w+split*((tuft-.5)*.42+u*fan);
    let vy=-g*f;
    pos=vec3f(lane(i)+f*vx+dx*w*(1.-.8*split)+w*step.x*.81,a.y-descent(t)+step.x*u*.61,bed[i].z+f*vz+step.x*(1.+u*.56));
    let size=clamp(sqrt(a.x/.17),.1,1.5);
    let clump=.42+.72*tuft+.25*fine;
    radius=select(.025*clump*(.32+.94*r*r)*size,.0012+.0039*r/.38,spray);
    axis=vec3f(vx+w*step.y*.81,vy+step.y*u*.61,vz+step.y)*select(.009+.009*tuft,.005,spray);
    opacity=smoothstep(.04,.63,air)*smoothstep(.001,.033,a.x)*select(.6,.21,spray);
    if(haze){radius=.081;opacity*=.22;axis*=4.;}
    opacity*=smoothstep(-.05,.05,pos.y-surface(i,i32((pos.z-startZ)/dx)));
  }else if(k< D*31/32){
    let age=(now+i32(hash(k)*156.))%156;
    let t=f32(age)*dt;
    let a=lip[H*X+slot(i,age)];
    let seed=k+271*(now-age);
    let r=hash(seed+4);
    let mist=r<.26;
    let burst=field(i/3,now-age,23.);
    let kick=min(4.,sqrt(a.z)*(1.56+1.64*burst));
    let theta=hash(seed+29)*6.283185;
    let speed=kick*(.41+hash(seed+81)*.53);
    let radial=vec2f(cos(theta),sin(theta))*speed*(.28+burst*.29);
    let z=a.y/max(.0001,a.x);
    let base=surface(i,i32((z-startZ)/dx));
    let arc=t*(speed-4.905*t);
    let rise=select(arc,t*(.68+hash(seed+88)),mist);
    let drift=select(radial,radial*.46+vec2f(.44,.19),mist);
    pos=vec3f(lane(i)+drift.x*t,base+rise,z+drift.y*t);
    radius=select(.0014+.0085*pow(r,5.),.074+.225*t,mist);
    axis=select(vec3f(radial.x,speed-9.81*t,radial.y)*.006,vec3f(0,.04,0),mist);
    opacity=smoothstep(.02,.72,a.z)*smoothstep(-.02,.04,rise)*(1.-smoothstep(.38,.64,t))*select(.61,.021,mist);
  }else{
    let j=i32(hash(k)*f32(min(P,22)));
    let depth=.036+.29*fract(hash(k+31)-f32(now)*dt*.83);
    let gas=layer(j*X+i,i32(depth/dz));
    pos=vec3f(lane(i)+(hash(k+7)-.5)*dx,surface(i,j)-depth,startZ+f32(j)*dx);
    radius=.003+.004*hash(k+47);opacity=smoothstep(.03,.25,gas.w);
  }
  if(k>=D*2/3 && k<D*31/32 && opacity>0.){
    let crossSection=3.141593*radius*radius*opacity*(49152./f32(D));
    deposit(M*(1+slice(pos.y))+project(pos),crossSection/(dx*dx));
  }
  if(opacity<.0005){radius=0.;axis=vec3f(0);}
  drops[2*k]=vec4f(pos,radius);
  drops[2*k+1]=vec4f(axis,opacity);
  atomicAdd(&energy[counts+bin(pos)*groups+k/64],1u);
}

// Compute independent bin totals before scanning the groups within each bin.
var<workgroup> totals:array<u32,32>;
@compute @workgroup_size(32)
fn prefix(@builtin(local_invocation_index) id:u32){
  let first=counts+i32(id)*groups;
  var total=0u;
  for(var j=0;j<groups;j++){total+=atomicLoad(&energy[first+j]);}
  totals[id]=total;
  workgroupBarrier();
  var base=0u;
  for(var i=0u;i<id;i++){base+=totals[i];}
  for(var j=0;j<groups;j++){base+=atomicExchange(&energy[first+j],base);}
}
var<workgroup> bucket:array<i32,64>;
@compute @workgroup_size(64)
fn scatter(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x);let p=drops[2*k];let b=bin(p.xyz);
  bucket[k%64]=b;
  workgroupBarrier();
  var rank=i32(atomicLoad(&energy[counts+b*groups+k/64]));
  for(var j=0;j<k%64;j++){rank+=select(0,1,bucket[j]==b);}
  let shape=drops[2*k+1];
  let light=.60+.25*visibility(p.xyz)+.092*hash(k)+.12*(1.-smoothstep(.05,1.05,p.y-level));
  let alpha=clamp(shape.w*49152./f32(D),0.,1.);
  let magnitude=floor(sqrt(alpha)*63.+.5)*32.+floor(min(1.,light)*31.);
  let packed=select(magnitude,-magnitude,k>=D*31/32);
  let pitch=max(i32(X),32);
  let coord=vec2i(rank%pitch,2*(R+P)+H+rank/pitch);
  textureStore(atlas,coord,p);
  textureStore(atlas,coord+vec2i(pitch,0),vec4f(shape.xyz,packed));
}
`
}
