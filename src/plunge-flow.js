// Hydrostatic reconstruction. A cell sees its own hydrostatic pressure
// subtracted on every face, including walls. State = h, hu, hw, h*air.
export function hydraulics({nx,river,pool,cell,rate,history,spill,layers}){
  return /* wgsl */`
const X=${nx};
const R=${river};
const P=${pool};
const H=${history};
const L=${layers};
const N=X*R;
const M=X*P;
const dx=f32(${cell});
const dt=1./f32(${rate});
const level=f32(${spill.level});
const left=f32(${spill.centre-spill.width/2});
const startZ=f32(${spill.start});
const g=9.81;
struct Clock { tick:u32, inputQ:f32, pad:vec2f, view:vec4f }
@group(0) @binding(0) var<uniform> clock:Clock;
@group(0) @binding(1) var<storage,read> bed:array<vec4f>;
@group(0) @binding(2) var<storage,read> old:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> next:array<vec4f>;
@group(0) @binding(4) var<storage,read_write> lip:array<vec4f>;

fn face(k:i32,j:i32,n:vec2f)->vec4f{
  if(k==j){return vec4f(0);}
  let a=old[k]; let b=old[j];
  let sill=max(bed[k].x,bed[j].x);
  let h=max(0.,a.x+bed[k].x-sill);
  let d=max(0.,b.x+bed[j].x-sill);
  let u=a.yzw/max(.00001,a.x); let v=b.yzw/max(.00001,b.x);
  let l=dot(u.xy,n); let r=dot(v.xy,n);
  let c=max(abs(l)+sqrt(g*h),abs(r)+sqrt(g*d));
  // Each donor can give at most one quarter of its column to this face.
  let cap=.25*dx/dt;
  let outflow=min(.5*(c+l),cap)*h;
  let inflow=min(.5*(c-r),cap)*d;
  return outflow*vec4f(1,u)-inflow*vec4f(1,v)+vec4f(0,.25*g*(d*d-h*h)*n,0);
}
fn evolve(k:i32,i:i32,j:i32,rows:i32,boundary:vec4f)->vec4f{
  let fx=face(k,k-min(i,1),vec2f(-1,0))+face(k,k+min(X-1-i,1),vec2f(1,0));
  let fz=face(k,k-X*min(j,1),vec2f(0,-1))+face(k,k+X*min(rows-1-j,1),vec2f(0,1));
  let s=old[k]+dt/dx*(boundary-fx-fz);
  let h=max(0.,s.x);
  let vel=s.yz/max(.00001,h);
  let speed=length(vel);
  let drag=max(1.+dt*.006*speed/max(.001,h),speed/4.);
  return vec4f(h,h*vel/drag,clamp(s.w,0.,h));
}
fn slot(i:i32,age:i32)->i32{return i+X*((i32(clock.tick%u32(H))+H-age)%H);}
@compute @workgroup_size(64)
fn reach(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); if(k>=N){return;}
  let i=k%X; let j=k/X;
  var source=vec4f(0);
  if(j==0){
    let q=clock.inputQ*bed[k].y;
    source=vec4f(q,0,q*1.2,0);
  }
  let s=old[k];
  if(j==R-1){
    let v=min(.25*dx/dt,max(s.z/max(.00001,s.x),sqrt(g*s.x)));
    let q=s.x*v;
    lip[slot(i,0)]=vec4f(q,s.x+bed[k].x,s.w/max(.00001,s.x),v);
    source=-v*s;
  }
  var a=evolve(k,i,j,R,source);
  let shear=length(a.yz-s.yz)/max(.001,a.x);
  a.w=min(a.x,a.w*(1.-dt)+a.x*.04*max(0.,shear-.012));
  next[k]=a;
}
// Exact integral of dv/dt = gravity - beta*v.
fn travel(t:f32)->f32{return (1.-exp(-.34*t))/.34;}
fn descent(t:f32)->f32{return g*(t-travel(t))/.34;}
fn parcel(i:i32,age:i32)->vec4f{
  let a=lip[slot(i,age)];
  let t=f32(age)*dt;
  let f=travel(t);
  let speed=length(vec2f(a.w*(1.-.34*f),g*f));
  return vec4f(bed[i].z+a.w*f,a.y-descent(t),a.x/max(.001,speed),a.z);
}
fn pinch(thickness:f32,t:f32)->f32{
  let radius=max(.0002,.5*thickness);
  let tau=sqrt(1000.*radius*radius*radius/.072);
  return smoothstep(5.,12.,t/tau);
}
`
}

