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
  if(k==j){
    // Lateral walls and the upstream basin wall reflect normal momentum.
    // Inlet, crest and outlet have their own prescribed fluxes.
    let s=old[k];
    let u=max(0.,dot(s.yz,n)/max(.00001,s.x));
    let wall=n.x!=0. || (k>=N && n.y<0.);
    return vec4f(0,n*select(0.,s.x*u*(u+sqrt(g*s.x)),wall),0);
  }
  let a=old[k]; let b=old[j];
  let sill=max(bed[k].x,bed[j].x);
  let h=max(0.,a.x+bed[k].x-sill);
  let d=max(0.,b.x+bed[j].x-sill);
  let u=a.yzw/max(.00001,a.x); let v=b.yzw/max(.00001,b.x);
  let l=dot(u.xy,n); let r=dot(v.xy,n);
  let c=max(abs(l)+sqrt(g*h),abs(r)+sqrt(g*d));
  // Each donor can give at most one quarter of its column to this face.
  let cap=.25*dx/dt;
  // Exchange excess head across the shared sill in the pool. Reversing
  // the face exchanges donor and receiver, including their CFL caps.
  let excess=select(0.,max(0.,abs(h-d)-.58*dx)*.095*dx/dt,k>=N);
  let outflow=min(.5*(c+l)*h+select(0.,excess,h>d),cap*h);
  let inflow=min(.5*(c-r)*d+select(0.,excess,d>h),cap*d);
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
// Backtrace two material displacements, resetting them half a period
// apart. The chart being reset has zero optical weight.
const charts=N+(2+L)*M;
fn material(k:i32,i:i32,j:i32,rows:i32,v:vec2f){
  let off=charts+k;
  let c=old[off];
  let a=old[off+select(min(1,X-1-i),-min(i,1),v.x>0.)];
  let b=old[off+X*select(min(1,rows-1-j),-min(j,1),v.y>0.)];
  let d=c+dt*((abs(v.x)*(a-c)+abs(v.y)*(b-c))/dx-vec4f(v,v));
  let cycle=select(336u,120u,k>=N);
  let phase=(clock.tick+1u)%cycle;
  next[off]=vec4f(select(d.xy,vec2f(0),phase==0u),select(d.zw,vec2f(0),phase==cycle/2u));
}
// Secondary mist keeps four seconds of impacts. The water ledger still
// has one second of raw launches and never counts a splash twice.
fn impactSlot(i:i32,age:i32)->i32{
  return H*X+i+X*((i32(clock.tick%u32(4*H))+4*H-age)%(4*H));
}
fn slot(i:i32,age:i32)->i32{return i+X*((i32(clock.tick%u32(H))+H-age)%H);}
@compute @workgroup_size(64)
fn reach(@builtin(global_invocation_id) id:vec3u){
  riverCell(i32(id.x));
}
fn riverCell(k:i32){
  if(k>=N){return;}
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
  material(k,i,j,R,a.yz/max(.001,a.x));
}
// Exact integral of dv/dt = gravity - beta*v.
fn travel(t:f32)->f32{return (1.-exp(-.34*t))/.34;}
fn descent(t:f32)->f32{return g*(t-travel(t))/.34;}
// A projecting shelf turns part of the falling impulse downstream.
// The vertical clock stays common to the water ledger and the display.
fn shelf(i:i32,a:vec4f,t:f32)->vec2f{
  let h=bed[i].w;
  if(h<=level || h>=a.y){return vec2f(0);}
  let free=sqrt(2.*(a.y-h)/g);
  let contact=free*(1.+.34*free/6.);
  let time=t-contact;
  let gap=bed[i+X].w-bed[i].z-a.w*travel(contact);
  if(time<0. || gap<=0.){return vec2f(0);}
  let kick=min(2.8,.47*g*travel(contact))*smoothstep(0.,.14,gap);
  return vec2f(kick*travel(time),kick*exp(-.34*time));
}
fn parcel(i:i32,age:i32)->vec4f{
  let a=lip[slot(i,age)];
  let t=f32(age)*dt;
  let f=travel(t);
  let step=shelf(i,a,t);
  let speed=length(vec2f(a.w*(1.-.34*f)+step.y,g*f));
  return vec4f(bed[i].z+a.w*f+step.x,a.y-descent(t),a.x/max(.001,speed),a.z);
}
fn pinch(thickness:f32,t:f32)->f32{
  let radius=max(.0002,.5*thickness);
  let tau=sqrt(1000.*radius*radius*radius/.072);
  return smoothstep(5.,12.,t/tau);
}
`
}
