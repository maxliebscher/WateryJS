import {face} from '../../examples/inlet.js'

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
export function entrain(sim,res,seed){
  const {mesh,density,n,slab,velocity,positions,speeds}=sim
  const small=mesh?.scale===2
  const capacity=Math.floor(27*res*res),field=()=>new Float32Array(capacity)
  const x=field(),y=field(),z=field(),u=field(),v=field(),w=field(),age=field(),life=field(),radius=field()
  const state=new Uint32Array([seed,0]),next=new Int32Array(capacity)
  // A bin must cover two radii and the 5 mm cohesion range. Fine
  // meshes pack many more parcels in the same footprint.
  const bins=small?clamp(res,40,140):40,width=2*bins+4,height=bins+4
  const head=new Int32Array(width*height*width).fill(-1)
  const touched=new Int32Array(capacity)
  let used=0
  const rand=()=>((state[0]=Math.imul(state[0],1664525)+1013904223)>>>0)/4294967296
  function spawn(dt){
    // Stratified sampling of impacts and plunging water in partially filled cells.
    const trials=Math.ceil(res*res*645*dt)
    for(let s=0;s<trials;s++){
      const p=Math.floor(rand()*sim.count)
      const a=positions[0][p],b=positions[1][p],c=positions[2][p]
      if(b<-.12||c>(mesh?.swell?1.18:.79)||Math.abs(a)>.94)continue
      const id=1+Math.floor((a+1)*res)+n*(1+Math.floor((b+.4)*res))+slab*(1+Math.floor((c+.5)*res))
      const slam=(mesh?mesh.at(a,b,c):c-face(a,b))<.11&&speeds[1][p]>.22
      const plunge=speeds[1][p]<-.4&&density[id]<.89&&density[id-n]>.48
      // Converging near-surface flow entrains a ribbon as the lip curls.
      const fold=b>.045&&density[id]<1.05&&density[id+n]<.42&&
        (velocity[2][id]-velocity[2][id+slab])*res>1.3&&Math.abs(speeds[2][p])>.14
      if(!slam&&!plunge&&!fold)continue
      const rate=clamp((Math.abs(speeds[1][p])-.025)*7,0,10)
      if(rand()>(fold?.48:.5*rate/10))continue
      // Short entrainment segments follow the tangent of an impact.
      // Smaller packets let the advancing fold feed a continuous band.
      const amount=fold?26+Math.floor(19*rand()):9+Math.floor(24*rand())
      const slope=slam&&mesh?clamp((mesh.at(a-.01,b,c)-mesh.at(a+.01,b,c))/
        (mesh.at(a,b,c+.01)-mesh.at(a,b,c-.01)||.0001),-10,10):slam?(face(a+.015,b)-face(a-.015,b))/.03:0
      const length=(fold?.16:slam?.104:.065)/Math.sqrt(1+slope*slope)
      for(let j=0;j<amount;j++){
        let i=state[1],tries=0
        while(life[i]&&tries++<capacity)i=(i+1)%capacity
        if(tries>=capacity)return
        state[1]=(i+1)%capacity
        const offset=(rand()-.5)*length
        x[i]=a+offset
        y[i]=b-rand()*(mesh?.swell&&plunge ? .076 : .042)
        z[i]=c+offset*slope+(rand()-.5)*(fold?.062:.026)
        u[i]=speeds[0][p];v[i]=speeds[1][p];w[i]=speeds[2][p]
        age[i]=0;life[i]=mesh?.swell?1.15+rand()*2.9:1.7+rand()*4.6
        radius[i]=small?.00025+.0007*rand()**3:.0005+.0095*rand()**7
      }
    }
  }
  // Initial remnants of earlier crests, at the resting surface. Most
  // drain during pre-roll. Later replenishment comes only from impacts.
  for(let k=0;k<12;k++){
    const a=rand()*1.55-.78,c=.49+rand()*.63,tilt=rand()-.5
    for(let j=0;j<Math.floor(res*res*.18);j++){
      const i=state[1]++,d=(rand()-.5)*.19
      x[i]=a+d;y[i]=-.018;z[i]=c+tilt*d+(rand()-.5)*.05
      age[i]=.6+rand();life[i]=6.4+rand()*2.2
      radius[i]=small?.00025+.0007*rand()**3:.0005+.0095*rand()**7
    }
  }
  function sample(f,a,b,c){
    const i=a|0,j=b|0,k=c|0,fx=a-i,fy=b-j,fz=c-k
    const id=i+n*j+slab*k
    let value=0
    for(let t=0;t<8;t++)value+=f[id+(t&1)+(t&2?n:0)+(t&4?slab:0)]*
      (t&1?fx:1-fx)*(t&2?fy:1-fy)*(t&4?fz:1-fz)
    return value
  }
  function step(dt){
    spawn(dt)
    for(let i=0;i<capacity;i++)if(life[i]){
      age[i]+=dt
      if(age[i]>=life[i]||Math.abs(x[i])>.985||y[i]<-.36||y[i]>.57||z[i]<-.48||z[i]>1.47){
        life[i]=0
        continue
      }
      const a=(x[i]+1)*res+.5,b=(y[i]+.4)*res+.5,c=(z[i]+.5)*res+.5
      const rho=sample(density,a,b,c)
      const drag=1-Math.exp(-dt*24)
      u[i]+=(sample(velocity[0],a+.5,b,c)-u[i])*drag
      v[i]+=(sample(velocity[1],a,b+.5,c)-v[i])*drag
      w[i]+=(sample(velocity[2],a,b,c+.5)-w[i])*drag
      // Buoyant slip below the surface, then capillary attachment along
      // the local density gradient. A bubble exposed to air collapses within one step.
      if(rho<.075){life[i]=0;continue}
      else if(rho>.8)v[i]+=dt*(3+radius[i]*380)
      else{
        const gx=sample(density,a-.45,b,c)-sample(density,a+.45,b,c)
        const gy=sample(density,a,b-.45,c)-sample(density,a,b+.45,c)
        const gz=sample(density,a,b,c-.45)-sample(density,a,b,c+.45)
        const correction=(rho-.395)*Math.min(.6,dt*62)/(res*Math.max(.1,gx*gx+gy*gy+gz*gz))
        x[i]+=correction*gx;y[i]+=correction*gy;z[i]+=correction*gz
      }
      x[i]+=dt*u[i];y[i]+=dt*v[i];z[i]+=dt*w[i]
      if(mesh)mesh.collide(x,y,z,u,v,w,i,radius[i])
      else z[i]=Math.max(z[i],face(x[i],y[i])+radius[i])
    }
    for(let pass=0;pass<3;pass++)pack(dt,pass===0)
  }
  function pack(dt,forces){
    while(used)head[touched[--used]]=-1
    for(let i=0;i<capacity;i++)if(life[i]){
      const a=clamp(Math.floor((x[i]+1)*bins)+2,1,width-2)
      const b=clamp(Math.floor((y[i]+.4)*bins)+2,1,height-2)
      const c=clamp(Math.floor((z[i]+.5)*bins)+2,1,width-2)
      const id=a+width*(b+height*c)
      for(let k=-1;k<=1;k++)for(let h=-1;h<=1;h++)for(let g=-1;g<=1;g++)
        for(let j=head[id+g+width*(h+height*k)];j!==-1;j=next[j]){
          const dx=x[j]-x[i],dy=y[j]-y[i],dz=z[j]-z[i],d2=dx*dx+dy*dy+dz*dz
          const touch=radius[i]+radius[j]
          if(d2<1e-14||d2>(touch+.005)**2)continue
          const d=Math.sqrt(d2),gap=d-touch
          if(gap<0){
            const s=.5*gap/d
            x[i]+=dx*s;y[i]+=dy*s;z[i]+=dz*s
            x[j]-=dx*s;y[j]-=dy*s;z[j]-=dz*s
          }
          if(forces){
            const strength=dt*165*Math.max(0,gap)*(1-Math.max(0,gap)/.005)/d
            const f=Math.min(.09,dt*5)
            const ax=dx*strength+(u[j]-u[i])*f,ay=dy*strength+(v[j]-v[i])*f,az=dz*strength+(w[j]-w[i])*f
            u[i]+=ax;v[i]+=ay;w[i]+=az
            u[j]-=ax;v[j]-=ay;w[j]-=az
          }
        }
      if(head[id]===-1)touched[used++]=id
      next[i]=head[id];head[id]=i
    }
  }
  function encode(out,motion){
    let p=0
    for(let i=0;i<capacity;i++)if(life[i]){
      const k=p
      motion[k]=clamp(Math.round(u[i]*32),-127,127)
      motion[k+1]=clamp(Math.round(v[i]*32),-127,127)
      motion[k+2]=clamp(Math.round(w[i]*32),-127,127)
      motion[k+3]=Math.min(127,Math.round(age[i]*24))
      out[p++]=clamp(Math.round((x[i]+1)*32767.5),0,65535)
      out[p++]=clamp(Math.round((y[i]+.4)*65535),0,65535)
      out[p++]=clamp(Math.round((z[i]+.5)*32767.5),0,65535)
      out[p++]=Math.round(radius[i]*1e5)|(Math.round(63*age[i]/life[i])<<10)
    }
    return p/4
  }
  return {step,encode,capacity,arrays:[state,x,y,z,u,v,w,age,life,radius]}
}
