// Pool rows follow the river in both state buffers. Below them are
// L layers (top first) of velocity.xyz and void fraction, then foam.
export const receiving=/* wgsl */`
@group(0) @binding(5) var<storage,read_write> hit:array<vec4f>;
const B=N+M;
const F=B+L*M;
const W=charts+N+M;
const dz=.125;

// One workgroup per lane. Test the flight window in parallel, then
// visit only crossings in ascending age order, even after overtaking.
var<workgroup> crossings:array<atomic<u32>,8>;
var<workgroup> landed:array<vec4f,P>;
@compute @workgroup_size(64)
fn arrive(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) tid:u32){
  arrivals(i32(group.x),tid);
}
fn arrivals(i:i32,tid:u32){
  for(var age=i32(tid)+1;age<H;age+=64){
    for(var src=i32(bed[N+i].z);src<=i32(bed[N+X+i].z);src++){
      if(crosses(src,age)){
        atomicOr(&crossings[age/32],1u<<u32(age%32));
        break;
      }
    }
  }
  workgroupBarrier();
  if(tid==0u){collect(i);}
  workgroupBarrier();
  for(var j=i32(tid);j<P;j+=64){hit[j*X+i]=landed[j];}
}
fn crosses(i:i32,age:i32)->bool{
  let a=lip[slot(i,age)];
  return a.x>0. && a.y<=level+descent(f32(age)*dt) && a.y>level+descent(f32(age-1)*dt);
}
fn collect(column:i32){
  var strike=vec4f(0);
  for(var word=0;word<8;word++){
    var mask=atomicLoad(&crossings[word]);
    while(mask!=0u){
      let age=word*32+i32(firstTrailingBit(mask));
      mask&=mask-1u;
      // Several lanes may arrive at one notch on the same tick.
      // Only its owning workgroup deposits each parcel.
      for(var i=i32(bed[N+column].z);i<=i32(bed[N+X+column].z);i++){
        if(!crosses(i,age)){continue;}
        let a=lip[slot(i,age)];
        if(outlet(i,a)!=column){continue;}
        let t=f32(age)*dt;
        let p=path(i,a,t);
        let z=clamp((p.x-startZ)/dx,0.,f32(P-2));
        let row=i32(z);
        let v=g*travel(t);
        // The same birth labels that bunch up in the air modulate impulse,
        // never volume. Preserve the mean impulse over a train of clumps.
        let birth=i32(clock.tick)-age;
        let tuft=.61*field(i,birth,11.)+.39*field(i/3,birth+87,21.);
        let pulse=.09+1.47*tuft+.35*field(i,birth,38.);
        let packet=a.x*vec4f(1,p.z,v*pulse,min(1.,a.z+.035*v*v));
        strike+=a.x*vec4f(1,p.x,v*pulse,a.z);
        // Widen the unit-sum landing kernel with vertical arrival speed.
        // Fold off-grid weights back onto the wall. Sum remains exactly one.
        let s=smoothstep(1.,8.,v);
        let kernel=array<f32,3>(12.-6.*s,2.+2.*s,s);
        for(var d=-2;d<=2;d++){
          let weight=kernel[abs(d)]/16.;
          landed[clamp(row+d,0,P-1)]+=packet*(1.-fract(z))*weight;
          landed[clamp(row+d+1,0,P-1)]+=packet*fract(z)*weight;
        }
      }
    }
  }
  lip[impactSlot(column,0)]=strike;
}
fn nearCell(i:i32,j:i32)->i32{return clamp(i,0,X-1)+X*clamp(j,0,P-1);}
// A clamped three-tap gather is symmetric, including the end columns.
fn landing(i:i32,j:i32)->vec4f{
  return .25*(hit[nearCell(i-1,j)]+2.*hit[nearCell(i,j)]+hit[nearCell(i+1,j)]);
}
fn impulse(i:i32,j:i32)->f32{return landing(clamp(i,0,X-1),j).z;}

@compute @workgroup_size(64)
fn pool(@builtin(global_invocation_id) id:vec3u){
  poolCell(i32(id.x));
}
fn poolCell(k:i32){
  if(k>=M){return;}
  let i=k%X; let j=k/X;
  let jet=landing(i,j);
  let s=old[N+k];
  let drain=min(.25*dx/dt*s.x,5.6*max(0.,bed[N+k].x+s.x-level));
  let out=select(vec4f(0),s*drain/max(.00001,s.x),j==P-1);
  // Convert the vertical impulse into a radial pressure gradient.
  let push=vec2f(impulse(i-1,j)-impulse(i+1,j),impulse(i,j-1)-impulse(i,j+1));
  // Most horizontal impulse plunges with the jet (gasCell). Only
  // the surface fraction contributes to the depth-averaged setup.
  let force=vec4f(jet.x,vec2f(0,.29*jet.y)+.094*push,0)-out;
  var a=evolve(N+k,i,j,P,force);
  let plume=old[B+k];
  let rise=max(0.,plume.y+.31)*plume.w;
  a.w=min(a.x,a.w*(1.-dt*1.6)+dt*rise);
  next[N+k]=a;
  // Surface drift from the recent impact spreads rafts beyond the jet.
  let wake=old[F+k].y;
  let l=nearCell(i-1,j); let r=nearCell(i+1,j);
  let u=nearCell(i,j-1); let d=nearCell(i,j+1);
  // Surface outflow points away from local upwellings. Use the previous
  // tick on both sides so every face sees the same impulse.
  let spread=vec2f(old[W+l].w-old[W+r].w,old[W+u].w-old[W+d].w);
  let drift=s.yz/max(.001,s.x)+.58*plume.xz+1.14*spread+vec2f(0,.77*wake+.38*old[F+k].x);
  let vel=vec2f(select(drift.x,0.,i==0||i==X-1),select(drift.y,0.,j==0));
  material(N+k,i,j,P,vel/(1.+3.*old[W+k].w));
  let foam=old[F+k];
  // Advect both coverage and its first age moment. New foam starts at
  // age zero. Decay, diffusion and saturation act on both quantities.
  let adv=abs(vel.x)*(old[F+select(r,l,vel.x>0.)].xw-foam.xw)
         +abs(vel.y)*(old[F+select(d,u,vel.y>0.)].xw-foam.xw);
  // A damped short-wave residual carries the unsteady part of the jet
  // beyond the breaking zone. The conserved depth stays in the FV grid.
  let wave=old[W+k];
  let lap=old[W+l].x+old[W+r].x+old[W+u].x+old[W+d].x-4.*wave.x;
  let pulse=jet.z-wave.z;
  // A uniform displacement has zero Laplacian. Restore this mode too,
  // otherwise transient forcing leaves a broad permanent mound.
  let vertical=(wave.y+dt*(1.44*lap/(dx*dx)+14.*pulse-20.*wave.x))/(1.+dt*3.2);
  let boil=mix(wave.w,smoothstep(.12,1.14,jet.z)+.18*rise,dt*22.);
  next[W+k]=vec4f(wave.x+dt*vertical,vertical,mix(wave.z,jet.z,dt*4.),boil);
  let bank=1.-smoothstep(0.,.39,dx*f32(min(i,X-1-i)));
  let stretch=max(0.,old[B+r].x-old[B+l].x+old[B+d].z-old[B+u].z)/dx;
  let diffusion=old[F+l].xw+old[F+r].xw+old[F+u].xw+old[F+d].xw-4.*foam.xw;
  let source=vec2f(rise*6.8+jet.z*4.6*smoothstep(.025,.35,jet.z),foam.x);
  let froth=max(vec2f(0),(foam.xw+dt*(adv/dx+source+3.1*diffusion))/(1.+dt*(.81-.38*bank+.46*stretch)));
  let keep=select(0.,1./max(1.,froth.x),a.x>.001);
  next[F+k]=vec4f(froth.x*keep,max(foam.y-dt*.42,min(1.,jet.z)),foam.z+dt*dx*out.x,froth.y*keep);
}

fn layer(k:i32,y:i32)->vec4f{return old[B+k+M*clamp(y,0,L-1)];}
@compute @workgroup_size(64)
fn bubbles(@builtin(global_invocation_id) id:vec3u){
  gasCell(i32(id.x));
}
fn gasCell(index:i32){
  if(index>=L*M){return;}
  let k=index%M; let y=index/M;
  let i=k%X; let j=k/X;
  let s=old[N+k];
  if(s.x<=f32(y)*dz){next[B+index]=vec4f(0);return;}
  let c=old[B+index];
  let l=layer(nearCell(i-1,j),y); let r=layer(nearCell(i+1,j),y);
  let u=layer(nearCell(i,j-1),y); let d=layer(nearCell(i,j+1),y);
  let top=select(layer(k,y-1),vec4f(0),y==0);
  let low=select(layer(k,y+1),vec4f(0),y==L-1);
  let drift=vec4f(c.y,c.y,c.y,c.y+.31);
  let transport=(abs(c.x)*(select(r,l,c.x>0.)-c)+abs(c.z)*(select(d,u,c.z>0.)-c)
    +.09*(l+r+u+d-4.*c))/dx+abs(drift)*(select(top,low,drift>vec4f(0))-c)/dz;
  let jet=landing(i,j)*exp(-.9*f32(y))/dx;
  let current=s.yz/max(.001,s.x);
  let force=vec4f(current.x*3.,g*c.w-jet.z,current.y*3.+jet.y,jet.w*(1.-c.w));
  next[B+index]=clamp((c+dt*(force+transport))/(1.+dt*vec4f(3,5,3,.46)),
    vec4f(-3,-3,-3,0),vec4f(3,2,3,1));
}
// Disjoint writes: only the river touches age zero. Arrivals read ages
// 1..H-1 and publish a separate strike history. The dispatch boundary
// then makes the packet footprint visible to both receiving grids.
@compute @workgroup_size(64)
fn supply(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) tid:u32){
  let j=i32(group.x);
  if(j<X){arrivals(j,tid);}
  else{riverCell(64*(j-X)+i32(tid));}
}
@compute @workgroup_size(64)
fn receive(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x);
  if(k<M){poolCell(k);}
  else{gasCell(k-M);}
}
`
