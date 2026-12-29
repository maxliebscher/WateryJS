// Pool rows follow the river in both state buffers. Below them are
// L layers (top first) of velocity.xyz and void fraction, then foam.
export const receiving=/* wgsl */`
@group(0) @binding(5) var<storage,read_write> hit:array<vec4f>;
const B=N+M;
const F=B+L*M;
const dz=.125;

// One writer per streamline, including when a thicker parcel overtakes
// another one. The half-open crossing test never deposits twice.
@compute @workgroup_size(32)
fn arrive(@builtin(global_invocation_id) id:vec3u){
  let i=i32(id.x); if(i>=X){return;}
  for(var j=0;j<P;j++){hit[j*X+i]=vec4f(0);}
  var strike=vec4f(0);
  for(var age=1;age<H;age++){
    let a=lip[slot(i,age)];
    let t=f32(age)*dt;
    if(a.x<=0. || a.y>level+descent(t) || a.y<=level+descent(f32(age-1)*dt)){continue;}
    let p=parcel(i,age);
    let z=clamp((p.x-startZ)/dx,0.,f32(P-2));
    let k=i+X*i32(z);
    let v=g*travel(t);
    let packet=a.x*vec4f(1,a.w*exp(-.34*t)+shelf(i,a,t).y,v,min(1.,a.z+.035*v*v));
    strike+=a.x*vec4f(1,p.x,v,a.z);
    hit[k]+=packet*(1.-fract(z));
    hit[k+X]+=packet*fract(z);
  }
  lip[H*X+slot(i,0)]=strike;
}
fn nearCell(i:i32,j:i32)->i32{return clamp(i,0,X-1)+X*clamp(j,0,P-1);}
fn impulse(i:i32,j:i32)->f32{return hit[nearCell(i,j)].z;}

@compute @workgroup_size(64)
fn pool(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); if(k>=M){return;}
  let i=k%X; let j=k/X;
  let jet=hit[k];
  let s=old[N+k];
  let drain=min(.25*dx/dt*s.x,2.*max(0.,bed[N+k].x+s.x-level));
  let out=select(vec4f(0),s*drain/max(.00001,s.x),j==P-1);
  // Convert the vertical impulse into a radial pressure gradient.
  let push=vec2f(impulse(i-1,j)-impulse(i+1,j),impulse(i,j-1)-impulse(i,j+1));
  let force=vec4f(jet.x,vec2f(0,jet.y)+.18*push,0)-out;
  var a=evolve(N+k,i,j,P,force);
  let plume=old[B+k];
  let rise=max(0.,plume.y+.31)*plume.w;
  a.w=min(a.x,a.w*(1.-dt*1.6)+dt*rise);
  next[N+k]=a;
  // Surface drift from the recent impact spreads rafts beyond the jet.
  let wake=old[F+k].y;
  let vel=s.yz/max(.001,s.x)+.43*plume.xz+vec2f(0,.39*wake);
  material(N+k,i,j,P,vel);
  let foam=old[F+k];
  let l=nearCell(i-1,j); let r=nearCell(i+1,j);
  let u=nearCell(i,j-1); let d=nearCell(i,j+1);
  let adv=abs(vel.x)*(old[F+select(r,l,vel.x>0.)].x-foam.x)
         +abs(vel.y)*(old[F+select(d,u,vel.y>0.)].x-foam.x);
  let stretch=max(0.,old[B+r].x-old[B+l].x+old[B+d].z-old[B+u].z)/dx;
  let froth=(foam.x+dt*(adv/dx+rise*12.+jet.z*4.+7.2*(old[F+l].x+old[F+r].x+old[F+u].x+old[F+d].x-4.*foam.x)))/(1.+dt*(.7+.42*stretch));
  next[F+k]=vec4f(select(0.,min(1.,froth),a.x>.001),max(foam.y-dt*.12,min(1.,jet.z)),foam.z+dt*dx*out.x,0);
}

fn layer(k:i32,y:i32)->vec4f{return old[B+k+M*clamp(y,0,L-1)];}
@compute @workgroup_size(64)
fn bubbles(@builtin(global_invocation_id) id:vec3u){
  let index=i32(id.x); if(index>=L*M){return;}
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
  let jet=hit[k]*exp(-.9*f32(y))/dx;
  let current=s.yz/max(.001,s.x);
  let force=vec4f(current.x*3.,g*c.w-jet.z,current.y*3.+jet.y,jet.w*(1.-c.w));
  next[B+index]=clamp((c+dt*(force+transport))/(1.+dt*vec4f(3,5,3,.46)),
    vec4f(-3,-3,-3,0),vec4f(3,2,3,1));
}
`
