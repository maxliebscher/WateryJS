import {ior} from './lagoon/optics.js'

// Material coordinates are metres across the crest and seconds of
// release. Both the continuous surface and edge emission use this field.
export const strands=/* wgsl */`
fn filament(q:vec2f)->f32{
  let i=floor(q);
  let u=smoothstep(vec2f(0),vec2f(1),fract(q));
  let j=dot(i,vec2f(1.,139.))+vec4f(0,1,139,140);
  let h=fract(j*.176143);
  let a=fract((h+.327)*(h+5.73)*51.36);
  return 2.*mix(mix(a.x,a.y,u.x),mix(a.z,a.w,u.x),u.y)-1.;
}
fn ropes(laneX:f32,birth:f32)->vec3f{
  let q=vec2f(laneX,birth);
  let sweep=filament(q*vec2f(2.1,2.4));
  let bend=filament(q*vec2f(6.7,4.1)+sweep*.39);
  let x=laneX+.064*sweep+.024*bend+.016*filament(q*vec2f(11.,14.)+bend);
  let bundle=filament(vec2f(7.7*x,2.54*birth));
  let cord=filament(vec2f(24.*x,7.3*birth)+.27*bundle);
  return vec3f(x,.71*bundle+.33*cord+.23*sweep,cord);
}
`
export function fallLight({particles,spill}){
  return /* wgsl */`
${strands}
const D=${particles};
const groups=D/64;
const bins=32;
const counts=M*9;
const sun=vec3f(-1.32,.82,.59);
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
  // Project along the dominant solar axis instead of clamping the
  // entire upper fall to the last row of the horizontal receiver.
  let yz=p.yz-vec2f(level,startZ)-(p.x-left)*sun.yz/sun.x;
  let span=vec2f(4.,dx*f32(P))-dx*f32(X)*sun.yz/sun.x;
  let uv=yz/span*vec2f(f32(X),f32(P));
  return nearCell(i32(floor(uv.x)),i32(floor(uv.y)));
}
fn visibility(p:vec3f)->f32{
  return bitcast<f32>(atomicLoad(&energy[M*(1+slice(p.y))+project(p)]));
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
  let f=travel(t);
  let shear=g*f;
  // Deceleration against the face thickens the film. It cannot remove
  // air already entrained or stitch a torn mesh back across a recess.
  let incoming=length(vec2f(a.w*(1.-.34*f),shear));
  let neck=min(h,a.x/max(.001,incoming));
  let draw=max(0.,a.x/max(.00001,a.w*neck)-1.);
  let strain=draw*shear/(1.+15.*neck);
  return 1.-(1.-a.z)*exp(-strain*(.11+.19*density)-pinch(neck,t));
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
  var x=lane(i);
  if(bed[i].w>level && p.y<=bed[i].w){x=lane(outlet(i,a));}
  deposit(M*(1+slice(p.y))+project(vec3f(x,p.y,p.x)),
    (2.+75.*p.w+16.*spray)*a.x*dt/dx);
}

// Radial surface response to a sampled family of strong impacts. An
// expanding crest and trailing depression fade before the next release.
fn upwelling(i:i32,z:f32)->vec2f{
  var lift=vec2f(0);
  for(var d=-2;d<=2;d++){
    let group=i/5+d;
    if(group<0 || 5*group>=X){continue;}
    let now=i32(clock.tick);
    let age=(now+group*73)%149;
    let source=min(X-1,5*group+i32(5.*hash(now-age+group*31)));
    let hit0=lip[impactSlot(source,age)];
    if(hit0.x<=0.){continue;}
    let t=f32(age)*dt;
    let delta=vec2f(dx*f32(i-source),z-hit0.y/hit0.x-.23*t);
    let r=length(delta);
    let radius=.037+.93*t;
    let u=(r-radius)/(.054+.082*t);
    let weight=(1.-smoothstep(8.*dx,10.*dx,r))*smoothstep(.41,2.1,hit0.z)*smoothstep(0.,.104,t)*(1.-smoothstep(.19,.62,t));
    let crest=exp(-u*u);
    lift+=weight*vec2f(.078*crest-.043*exp(-(u+1.45)*(u+1.45)),.46*crest);
  }
  // Longer rings sampled from the strike history, independent of the
  // foam tracers. Overlap two generations and taper both endpoints.
  let lane0=min(X-1,(i/8)*8+4);
  for(var m=-1;m<=1;m++){
    let source=lane0+8*m;
    if(source<0 || source>=X){continue;}
    let age=(i32(clock.tick)+source*31)%(2*H);
    for(var k=age;k<4*H;k+=2*H){
      let strike=lip[impactSlot(source,k)];
      let t=f32(k)*dt;
      let r=length(vec2f(dx*f32(i-source),z-strike.y/max(.0001,strike.x)));
      let trail=1.31*t-r;
      let pulse=smoothstep(.15,1.34,strike.z)*smoothstep(.21,.56,r)*smoothstep(.0,.32,t)*
        (1.-smoothstep(8.*dx,11.*dx,abs(dx*f32(i-source))))*(1.-smoothstep(2.9,4.,t));
      lift.x+=.014*pulse*sin(15.*trail)*exp(-2.3*trail*trail)/(1.+.51*r*r);
    }
  }
  return lift;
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
    var wet=0.;var light=1.;var thickness=s.x;
    var z=bed[i].z+f32(j-R+1)*dx;
    if(j>=R){
      z=startZ+f32(j-R)*dx-select(0.,dx*1.85,j==R);
      let foam=old[F+k-N];
      air+=foam.x+.38*old[B+k-N].w;
      let wave=old[W+k-N];
      let churn=field(i/2,i32(clock.tick)-11*j,34.)-.5;
      let m=k-N;
      // Pack the lower two metres of the light volume in the unused
      // third atlas column above the curtain. The receiver interpolates
      // between the four slab centres on the sheltered rocks.
      let through=vec4f(bitcast<f32>(atomicLoad(&energy[M+m])),
        bitcast<f32>(atomicLoad(&energy[2*M+m])),
        bitcast<f32>(atomicLoad(&energy[3*M+m])),
        bitcast<f32>(atomicLoad(&energy[4*M+m])));
      textureStore(atlas,vec2i(2*X+i,j-R),through);
      let around=old[W+nearCell(i-1,m/X)].w+old[W+nearCell(i+1,m/X)].w+
        old[W+nearCell(i,m/X-1)].w+old[W+nearCell(i,m/X+1)].w;
      let fresh=.64*wave.w+.09*around;
      let dome=smoothstep(.03,.83,fresh);
      thickness=fresh;
      y+=wave.x/(1.+8.*abs(wave.x))+dome*(.032+.11*churn)+fresh*.051*churn;
      let ring=upwelling(i,z);
      y+=ring.x;
      air=air*(.72+.28*smoothstep(.04,.28,foam.w))+.94*fresh+ring.y;
      wet=foam.w/max(.001,foam.x);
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
      let eddy=select(0.,min(1.,abs(bed[k].w)),j>1);
      let wake=max(eddy,select(0.,bed[k].y,j>0))*smoothstep(.16,1.08,length(s.yz)/s.x);
      let head= min(.053,.42*dot(s.yz,s.yz)/(g*s.x*s.x));
      let ahead=bed[min(N-1,k+X)].x;
      let front=max(ahead,bed[k+min(2,R-1-j)*X].x-.048)-bed[k].x;
      let shore=max(bed[k-min(i,1)].x,bed[k+min(1,X-1-i)].x);
      let edge=max(shore,bed[max(i,k-X)].x);
      let collar=smoothstep(-.046,.107,edge-y)*smoothstep(.0,.056,s.x);
      let upstream=smoothstep(.018,.19,front)*smoothstep(.0,.13,s.x);
      let seam=smoothstep(0.,2.6,f32(R-1-j));
      let bow=upstream*smoothstep(.06,.84,speed+.68*side);
      y+=seam*(wake*(.013+head)*(.73+.88*fold)+bow*min(.09,.048+head)+collar*(.021+.042*field(i/2,i32(clock.tick)+j*9,67.)));
      y-=.024*seam*exp(-.55*f32(R-1-j));
      air+=.53*smoothstep(.11,.76,side)*smoothstep(.36,1.44,speed)+.34*wake;
      wet=seam*min(1.,.59*wake+.91*bow+.81*collar);
    }
    if(j<R){
      // Ease into the free jet without changing its measured launch
      // height. Reduce the optical path and whitecap coverage at the bend.
      let approach=smoothstep(.0,3.2,f32(R-1-j));
      thickness*=.34+.66*approach;
      wet*=approach;
      air*=approach;
    }
    // Extend neighbouring wet elevations through the host's rock mesh.
    var displacement=old[charts+k];
    var coverage=smoothstep(0.,.003,s.x);
    if(s.x<.0001){
      var sum=0.;var count=0.;var nearby=vec4f(0);
      for(var dz0=-2;dz0<=2;dz0++){
        for(var di=-2;di<=2;di++){
          let b=k+di+X*dz0;
          if(i+di>=0 && i+di<X && b>=0 && b<N+M && (b<N)==(k<N) && old[b].x>.003){
            let w=1./f32(di*di+dz0*dz0);
            nearby+=w*old[charts+b];
            count+=w;sum+=w*(old[b].x+bed[b].x);
          }
        }
      }
      if(count>0.){
        y=sum/count;
        displacement=nearby/count;
        if(j>0 && j<R-2){wet=min(1.,.55*count);}
        coverage=select(0.,1.,count>=1. && bed[k].x>=y);
      }else{y=select(level,level+f32(${spill.stage-spill.level}),j<R);}
    }
    textureStore(atlas,vec2i(i,R+P+H+j),displacement);
    // Continue the outer half cells beneath the host bank.
    let margin=select(0.,dx*.5,j>=R);
    let x=lane(i)+select(0.,margin,i==X-1)-select(0.,margin,i==0);
    storeVertex(i,j,vec4f(x,y,z,coverage),vec4f(air,light,wet,thickness));
    return;
  }
  let age=j-R-P;
  let p=parcel(i,age);
  let t=f32(age)*dt;
  let a=lip[slot(i,age)];
  let birth=i32(clock.tick)-age;
  let bundle=field(i,birth,38.);
  let air=entrained(a,p.z,t,bundle);
  let cover=smoothstep(.0001,.004,p.z)*smoothstep(.0,.001,a.x);
  // A dry lane must not pin the wet neighbour's flight to the crest.
  var pos=vec3f(lane(i),p.y,p.x);
  if(a.x<.001){
    let l=max(0,i-1);let r=min(X-1,i+1);
    let adjacent=select(l,r,lip[slot(l,age)].x<lip[slot(r,age)].x);
    let edge=parcel(adjacent,age);
    pos=vec3f(lane(i),edge.y,edge.x);
  }
  // A shared lateral velocity keeps neighbouring launches together.
  let sweep=filament(vec2f(2.1*lane(i),2.4*f32(birth)*dt));
  let drift=travel(t)*smoothstep(.0,.23,t);
  let scatter=air*(bundle-.5);
  pos.x+=drift*(.134*sweep+.074*scatter);
  pos.z+=drift*(.072*sweep+.071*scatter);
  // Clear the air from the running film. A launch missing the slab
  // retains its free-flight opacity all the way to the pool.
  let height=bed[i].w;
  var film=0.;var torn=0.;var jet=1.;
  var dest=i;
  if(height>level && a.y>height && a.y-descent(t)<height){
    let start=contactZ(i,a);
    dest=drain(i,start);
    let rim=bed[N+X+dest].y;
    let gap=bed[N+dest].w-start;
    let hit=smoothstep(.0,dx,gap);
    let run=min((rim-level)*.43,gap);
    let fall=height-a.y+descent(t);
    let edge=hit*smoothstep(.0,max(.001,run),fall);
    let drop=max(0.,rim-p.y);
    film=hit*smoothstep(.0,.038,fall)*(1.-smoothstep(.012,.14,drop));
    torn=edge*smoothstep(.012,.14,drop);
    // Gather the wetted width into the notch before peeling off.
    // The metre-scale launch coordinate stays intact for advection.
    let width=.032+.21*smoothstep(.015,.31,a.x)*(.19+.81*bundle);
    let strand=lane(dest)+(lane(i)-lane(dest))*width;
    pos.x=mix(pos.x,strand+.016*sweep+.046*torn*(bundle-.5),edge);
    pos.z=mix(pos.z,p.x+.007*sweep,edge);
    let lengthM=.074+.28*hash(dest+369)+.19*bundle;
    jet=1.-hit*smoothstep(.36*lengthM,lengthM,drop);
  }
  textureStore(atlas,vec2i(i+2*X,j),vec4f(film,torn,jet,lane(dest)));
  let clearance=pos.y-surface(dest,i32((pos.z-startZ)/dx));
  storeVertex(i,j,vec4f(pos,cover*smoothstep(.0,.09,clearance)),vec4f(air,visibility(pos),t,p.z));
}

fn bin(p:vec3f)->i32{return clamp(i32(dot(clock.view,vec4f(p,1))*3.+32.),0,bins-1);}
@compute @workgroup_size(64)
fn particles(@builtin(global_invocation_id) id:vec3u){
  let k=i32(id.x); let i=k%X;let now=i32(clock.tick);
  let row=k/X;
  var tag=0.;var label=hash(k);var billow=0.;
  var pos=vec3f(0);var axis=vec3f(0);var radius=0.;var opacity=0.;
  if(k< D/3){
    // 149 is coprime to 240. Partial groups cover the entire flight.
    let age=(now+row*149+i*59)%H;
    let birth=now-age;
    let seed=k+birth*617;
    let r=hash(seed);let w=hash(seed+73)-.5;let u=hash(seed+145)-.5;
    let a=lip[slot(i,age)];
    let t=(f32(age)+hash(seed+30))*dt;
    let f=travel(t);
    let bundle=field(i,birth,38.);
    let stream=path(i,a,t);
    let speed=length(stream.zw);
    let air=entrained(a,a.x/max(.001,speed),t,bundle);
    let origin=lane(i)+dx*w;
    let edge=ropes(origin,f32(birth)*dt);
    let split=air*smoothstep(.12,.43,t);
    let sweep=filament(vec2f(2.1*origin,2.4*f32(birth)*dt));
    let scatter=air*(bundle-.5);
    let vx=.134*sweep+.074*scatter+w*.62*split;
    let spread=.072*sweep+.071*scatter+u*.56*split;
    pos=vec3f(origin+f*vx,stream.y,stream.x+f*spread);
    label=hash(seed+431);
    radius=.00017*exp2(5.45*r);
    axis=vec3f(vx,stream.w,stream.z+spread)*.0034;
    opacity=split*smoothstep(.001,.043,a.x)*(1.-smoothstep(.08,.47,abs(edge.y+.21)));
    if(r<.016){
      radius=.135+.13*split;
      tag=2.;billow=t;axis=vec3f(0);
      opacity=.094*split*smoothstep(.002,.084,a.x);
    }
    // Converge on the film at the stone. Branches retain their release
    // label as they peel away, with a matching tangent on each ribbon.
    let top=bed[i].w;
    if(top>level && stream.w!= -g*f && stream.y>top && tag==0.){
      // Redirect edge samples over the cushion. Their parent parcel
      // supplies the speed and release time, including on grazing paths.
      let elapsed=max(0.,top-a.y+descent(t))/max(.01,g*f);
      let kick=abs(w)*g*f*.65;
      let lift=elapsed*(kick-.5*g*elapsed);
      pos+=vec3f(w*elapsed,max(0.,lift),u*elapsed);
      axis=vec3f(w,stream.w+kick-g*elapsed,stream.z+u)*.002;
      opacity*=smoothstep(.0,.018,lift);
    }
    if(top>level && stream.y<=top && stream.w!= -g*f){
      let dest=outlet(i,a);
      let drop=max(0.,bed[N+X+dest].y-stream.y);
      let exit=max(0.,drop-.19*(top-level));
      let branch=vec2f(.32*w+.043*sweep,.17*u+.045*edge.z);
      let slope=2.*exit/max(.01,top-level);
      let offset=branch*(.19+exit*slope*.5);
      pos.x=lane(dest)+dx*w*.29+offset.x+.046*(bundle-.5);
      pos.z=stream.x+.009+offset.y;
      axis=vec3f(vx-branch.x*slope*stream.w,stream.w,stream.z-branch.y*slope*stream.w)
        *(.00063+.00119*r);
      // The pinned film flattens against the stone. Do not project its
      // full falling cross section sideways across the shelf.
      let cling=1.-smoothstep(.0,.11,drop);
      // The wide mist samples must never inherit bead opacity.
      if(tag==0.){
        opacity=mix(opacity,.79*smoothstep(.001,.12,a.x),.74)*(1.-cling);
      }else{
        opacity*=.18;
      }
      radius*=1.33-.58*cling;
    }
    let gap=pos.y-surface(i32((pos.x-left)/dx),i32((pos.z-startZ)/dx));
    // Stop the projected leading end too, including the radius of the quad.
    let reach=max(0.,gap-.004);
    let span=radius+length(axis);
    let clip=min(1.,reach/max(.001,span));
    radius*=clip;axis*=clip;
    opacity*=smoothstep(0.,.04,gap);
  }else if(k<D*7/8){
    let age=(now+i32(hash(k)*156.))%156;
    let t=f32(age)*dt;
    let a=lip[impactSlot(i,age)];
    let seed=k+271*(now-age);
    let r=hash(seed+4);
    label=hash(seed+479);
    let burst=field(i/3,now-age,23.)*smoothstep(.16,1.52,a.z);
    let kick=min(3.12,sqrt(a.z)*(1.35+2.38*burst));
    let theta=6.283185*mix(hash(seed+29),field(i/2,now-age,19.),.69*burst);
    let speed=kick*(.34+hash(seed+81)*.64);
    let radial=vec2f(cos(theta),sin(theta))*speed*(.28+burst*.29);
    let z=a.y/max(.0001,a.x);
    let base=surface(i,i32((z-startZ)/dx));
    let arc=t*(speed-4.905*t);
    // Fronts from adjacent samples share a launch and form a broken crown.
    let crown=hash(seed+85)<.53 && burst>.29;
    let rim=vec2f(cos(theta),sin(theta))*(.046+t*.65);
    let offset=select(radial*t,rim,crown);
    let lift=select(arc,t*(kick*(.67+.12*hash(seed+9))-4.905*t),crown);
    pos=vec3f(lane(i)+offset.x,base+lift,z+offset.y);
    radius=.000128*exp2(5.58*r)*select(1.,2.84,crown);
    let trajectory=select(vec3f(radial.x,speed-9.81*t,radial.y),
      vec3f(.65*cos(theta),kick*(.67+.12*hash(seed+9))-9.81*t,.65*sin(theta)),crown);
    // One sixtieth second shutter. Each side of the quad spans half.
    axis=trajectory/120.;
    if(label<.34 && !crown){radius=0.;axis=vec3f(0);}
    opacity=smoothstep(.21,1.01,a.z)*smoothstep(.0,.04,lift)*(1.-smoothstep(.38,.64,t))*select(.86,1.27,crown);
  }else if(k<D*31/32){
    // Skip inactive lanes before evaluating airflow. The zero-sized
    // slots still participate in the common stable depth sort.
    if(k%6==row%6){
      // Long-lived drifting droplets are integrated as optically thin puffs.
      // A label and its source stay fixed for the entire four-second orbit.
      let age=(now+i32(hash(k)*f32(4*H)))%(4*H);
      let t=f32(age)*dt;
      let a=lip[impactSlot(i,age)];
      let seed=k+(now-age)*257;
      label=hash(seed+451);
      // Neighbouring puffs share an eddy tied to the strike, with
      // independent speeds so it stretches as it drifts.
      let phase=6.283185*field(i/4,now-age,83.)+1.6*(label-.5);
      let speed=.59+.53*hash(seed+5);
      let reach=t*speed;
      let swirl=sin(t*3.4+phase)*min(1.,t*1.72);
      let z=a.y/max(.0001,a.x);
      let wind=smoothstep(.02,1.8,a.z);
      let lift=t*(.06+.18*label+.082*wind)+.135*swirl;
      let drift=vec2f(.09+.79*cos(phase),.57+.43*sin(phase))*reach*(.72+.57*wind);
      pos=vec3f(lane(i)+drift.x+.27*swirl,level+.088+lift,z+drift.y);
      radius=.144+(.18+.078*wind)*min(1.,t)+.093*label;
      opacity=.157*smoothstep(.09,1.17,a.z)*(1.-smoothstep(.21,2.39,reach))*(1.-smoothstep(2.6,3.98,t));
      tag=2.;billow=t;
    }
  }else{
    let j=i32(hash(k)*f32(min(P,22)));
    let cycle=fract(hash(k+31)-f32(now)*dt*.83);
    let depth=.29*cycle;
    let gas=layer(j*X+i,i32(depth/dz));
    pos=vec3f(lane(i)+(hash(k+7)-.5)*dx,surface(i,j)-depth,startZ+f32(j)*dx);
    let pop=1.-smoothstep(0.,.047,cycle);
    radius=(.002+.008*hash(k+47))*(1.+.73*pop);
    opacity=smoothstep(.01,.18,gas.w)*(1.-pop);
    tag=3.;
  }
  if(k>=D/3 && k<D*31/32 && opacity>0.){
    let crossSection=select(3.141593,.054,tag==2.)*radius*radius*opacity*(24576./f32(D));
    deposit(M*(1+slice(pos.y))+project(pos),crossSection/(dx*dx));
  }
  // Limit near-camera mist overdraw. The particle density still casts
  // shadows when the camera is inside a puff.
  if(tag==2. && radius>0.){
    let depth=-dot(clock.view,vec4f(pos,1));
    opacity*=smoothstep(1.48*radius,3.8*radius,depth);
  }
  if(opacity<.0005){radius=0.;axis=vec3f(0);}
  drops[3*k]=vec4f(pos,radius);
  drops[3*k+1]=vec4f(axis,opacity);
  drops[3*k+2]=vec4f(label,tag,billow,0.);
  atomicAdd(&energy[counts+bin(pos)*groups+k/64],1u);
}

// One independent parallel scan per depth bin. Each thread owns a
// short contiguous span. The final counts fit after the histogram.
var<workgroup> scan:array<u32,128>;
const ends=counts+bins*groups;
@compute @workgroup_size(128)
fn prefix(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) tid:u32){
  let b=i32(group.x);
  // Particle and surface lookups share the same light columns. The
  // raw optical weights have no readers after the deposition passes.
  if(b>=bins){
    let k=(b-bins)*128+i32(tid);
    if(k<M){
      var tau=0.;
      for(var layerIndex=8;layerIndex>0;layerIndex--){
        let at=M*layerIndex+k;
        tau+=f32(atomicLoad(&energy[at]))/65536.;
        atomicStore(&energy[at],bitcast<u32>(exp(-tau*.53)));
      }
    }
    return;
  }
  let span=(groups+127)/128;
  let start=i32(tid)*span;
  let stop=min(start+span,groups);
  let first=counts+b*groups;
  var sum=0u;
  for(var j=start;j<stop;j++){sum+=atomicLoad(&energy[first+j]);}
  scan[tid]=sum;
  workgroupBarrier();
  for(var d=1u;d<128u;d*=2u){
    var value=scan[tid];
    if(tid>=d){value+=scan[tid-d];}
    workgroupBarrier();
    scan[tid]=value;
    workgroupBarrier();
  }
  if(tid==127u){atomicStore(&energy[ends+b],scan[tid]);}
  var base=scan[tid]-sum;
  for(var j=start;j<stop;j++){base+=atomicExchange(&energy[first+j],base);}
}
var<workgroup> members:array<atomic<u32>,64>;
var<workgroup> sizes:array<u32,32>;
@compute @workgroup_size(64)
fn scatter(@builtin(global_invocation_id) id:vec3u,@builtin(local_invocation_index) tid:u32){
  let k=i32(id.x);let p=drops[3*k];let b=bin(p.xyz);
  if(tid<32u){sizes[tid]=atomicLoad(&energy[ends+i32(tid)]);}
  let word=b*2+i32(tid/32u);
  let bit=1u<<(tid%32u);
  atomicOr(&members[word],bit);
  workgroupBarrier();
  var rank=i32(atomicLoad(&energy[counts+b*groups+k/64]));
  for(var j=0;j<b;j++){rank+=i32(sizes[j]);}
  rank+=i32(countOneBits(atomicLoad(&members[word])&(bit-1u)));
  if(tid>=32u){rank+=i32(countOneBits(atomicLoad(&members[word-1])));}
  let shape=drops[3*k+1];
  let light=.58+.32*visibility(p.xyz)+.06*hash(k)+.062*(1.-smoothstep(.05,1.05,p.y-level));
  let alpha=clamp(shape.w*24576./f32(D),0.,1.);
  let magnitude=floor(sqrt(alpha)*63.+.5)*32.+floor(min(1.,light)*31.);
  let packed=select(magnitude,-magnitude,k>=D*31/32);
  let pitch=max(i32(X),32);
  let coord=vec2i(rank%pitch,2*(R+P)+H+rank/pitch);
  textureStore(atlas,coord,p);
  textureStore(atlas,coord+vec2i(pitch,0),vec4f(shape.xyz,packed));
  textureStore(atlas,coord+vec2i(2*pitch,0),drops[3*k+2]);
}
`
}
