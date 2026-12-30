// Sampled rim elevations, with gaps between separate rock shelves.
// Merge minima within a jet footprint and divide at intervening ridges.
export function shelfOutlets(rim,spacing){
  const to=Int32Array.from(rim,(_,i)=>i)
  for(let i=0;i<rim.length;){
    if(!Number.isFinite(rim[i])){i++;continue}
    const start=i
    while(Number.isFinite(rim[i]))i++
    const lows=[]
    for(let k=start;k<i;){
      const first=k++
      while(k<i&&rim[k]===rim[first])k++
      if(first===start&&k===i)break // no preferred drain on a flat sill
      if((first===start||rim[first]<rim[first-1])&&(k===i||rim[first]<rim[k])){
        lows.push(Math.floor((first+k-1)/2))
      }
    }
    const outlets=[]
    for(const k of lows.sort((a,b)=>rim[a]-rim[b])){
      if(outlets.every(j=>Math.abs(k-j)*spacing>=.24))outlets.push(k)
    }
    outlets.sort((a,b)=>a-b)
    let left=start
    for(const [j,k] of outlets.entries()){
      let end=i
      if(j+1<outlets.length){
        end=k+1
        for(let l=end;l<outlets[j+1];l++)if(rim[l]>rim[end])end=l
      }
      to.fill(k,left,end)
      left=end
    }
  }
  return to
}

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
  // Only the subgrid tracers turn in these eddies. The finite-volume
  // discharges and measured lip flux remain the transport authority.
  let current=a.yz/max(.001,a.x);
  var drift=current;
  if(j>2 && j<R-1 && i>0 && i<X-1){
    let curl=vec2f(bed[k+X].w-bed[k-X].w,bed[k-1].w-bed[k+1].w);
    drift+=clamp(curl,vec2f(-1),vec2f(1))*min(.31,.44*length(current));
  }
  material(k,i,j,R,drift);
}
// Exact integral of dv/dt = gravity - beta*v.
fn travel(t:f32)->f32{return (1.-exp(-.34*t))/.34;}
fn descent(t:f32)->f32{return g*(t-travel(t))/.34;}
// Path coordinates (z, y) and their time derivatives. Distance dropped
// by the free jet parametrises the detour, keeping the landing tick exact.
// The run consumes at most 43% of the remaining flight distance.
// Surface adhesion diverts the normal momentum of shallow marginal
// trickles after release. Preserve the measured discharge and launch head.
fn peel(i:i32,a:vec4f)->f32{
  let bank=1.-smoothstep(0.,.52,dx*(.5+f32(min(i,X-1-i))));
  return a.w*(1.-.86*bank*(1.-smoothstep(.012,.097,a.x/max(.001,a.w))));
}
fn contactZ(i:i32,a:vec4f)->f32{
  let top=bed[i].w;
  let estimate=sqrt(2.*max(0.,a.y-top)/g);
  let guess=estimate*(1.+.34*estimate/6.);
  let contact=guess+(a.y-top-descent(guess))/max(.001,g*travel(guess));
  return bed[i].z+peel(i,a)*travel(contact);
}
// A fast launch can clear the entire ledge. Such parcels still land
// in their source column, even if neighbours drain into a notch.
fn drain(i:i32,start:f32)->i32{
  let dest=i32(bed[N+i].y);
  return select(i,dest,min(bed[N+i].w,bed[N+dest].w)-start>=dx);
}
fn outlet(i:i32,a:vec4f)->i32{
  if(i32(bed[N+i].y)==i || a.y<=bed[i].w){return i;}
  return drain(i,contactZ(i,a));
}
fn path(i:i32,a:vec4f,t:f32)->vec4f{
  let f=travel(t);
  let y=a.y-descent(t);
  let speed=peel(i,a);
  let free=vec4f(bed[i].z+speed*f,y,speed*(1.-.34*f),-g*f);
  let top=bed[i].w;
  if(top<=level || top>=a.y || y>top){return free;}
  let start=contactZ(i,a);
  let dest=drain(i,start);
  let gap=bed[N+dest].w-start;
  if(gap<=0.){return free;}
  let catchment=smoothstep(.0,dx,gap);
  let rim=bed[N+X+dest].y;
  let height=rim-level;
  let run=min(height*.43,gap);
  let fall=top-y;
  // A fraction of the incoming kinetic head piles up on the stone
  // and drains towards the lip. Limit the mound in shallow trickles.
  if(fall<run){
    let u=fall/run;
    let z=start+gap*u*(1.+.52*u*(1.-u));
    let head=min(.018*run,min(.11*(a.y-top),a.x/max(.01,a.w)));
    let mound=6.75*head*u*(1.-u)*(1.-u);
    let rise=(rim-top)*6.*u*(1.-u)*g*f/run+6.75*head*(1.-u)*(1.-3.*u)*g*f/run;
    return mix(free,vec4f(z,mix(top,rim,u*u*(3.-2.*u))+mound,g*f*(gap/run)*(1.+1.04*u-1.56*u*u),rise),catchment);
  }
  let u=(fall-run)/(top-level-run);
  let v=g*f*height/(top-level-run);
  // A thin film clings to the face before the lower break.
  let exit=max(0.,u-.27);
  // Match the horizontal tangent and speed at release. Blend into
  // the falling film over the first part of the secondary descent.
  let cling=fract(f32(dest)*.618);
  let arc=.018+.047*cling;
  let b=min(1.,u/arc);
  let drop=height*u*(.68+.32*u)*b*(2.-b);
  let nose=.48*gap/run*(top-level-run)*arc;
  let turn=nose*b*(1.-.5*b);
  let row=min(f32(P-1),drop/dx);
  let j=min(P-2,i32(row));
  let a0=bed[N+j*X+dest].w;
  let a1=bed[N+(j+1)*X+dest].w;
  let wall=mix(a0,a1,row-f32(j));
  let vy=-v*((.68+.64*u)*b*(2.-b)+2.*b*(1.-b)*(.68+.32*u));
  return mix(free,vec4f(wall+turn+.014*drop+height*.29*cling*exit*exit,rim-drop,
    g*f*.48*gap/run*(1.-b)+v*.58*cling*exit-vy*(.014+(a1-a0)/dx),vy),catchment);
}
fn parcel(i:i32,age:i32)->vec4f{
  let a=lip[slot(i,age)];
  let p=path(i,a,f32(age)*dt);
  return vec4f(p.xy,a.x/max(.001,length(p.zw)),a.z);
}
fn pinch(thickness:f32,t:f32)->f32{
  let radius=max(.0002,.5*thickness);
  let tau=sqrt(1000.*radius*radius*radius/.072);
  return smoothstep(5.,12.,t/tau);
}
`
}
