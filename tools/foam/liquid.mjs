import {face} from '../../examples/inlet.js'
import {random} from '../../src/swash/beach.js'

// Staggered MAC velocities. Cell i owns its three negative faces.
// Space is measured in metres and the coordinate origin is at the still level.
export function liquid(res,seed,mesh=null){
  const bay=mesh?.scale===2,gravity=bay?4.905:9.81
  const h=1/res,n=2*res+2,m=res+2,slab=n*m,size=slab*n
  const grid=()=>new Float32Array(size)
  const kind=new Uint8Array(size),solid=new Uint8Array(size)
  const velocity=[grid(),grid(),grid()],weight=[grid(),grid(),grid()]
  const delta=[grid(),grid(),grid()],pressure=grid(),rhs=grid(),density=grid()
  const offsets=[1,n,slab],active=new Int32Array(size)
  const rand=random(seed)
  let count=0,cells=0
  const crest=new Float64Array(6),drive=new Float32Array(n)
  const bottom=-.4
  for(let k=0;k<n;k++)for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const x=(i-.5)*h-1,y=(j-.5)*h+bottom,z=(k-.5)*h-.5
    const id=i+n*j+slab*k
    if(!i||!j||!k||i===n-1||k===n-1||j===m-1||(mesh?mesh.at(x,y,z)<0:z<face(x,y)||y<floor(x,z)))solid[id]=2
  }
  function floor(x,z){
    return bottom+.043+.019*Math.sin(x*11+z)*Math.cos(14*z)+.045*Math.exp(-8*(z-.1)**2)
  }
  // Release a raised bank of water, with a shoreward impulse in its top half.
  function seedWater(write){
    let a=0
    for(let k=1;k<n-1;k++)for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
      if(solid[i+n*j+slab*k])continue
      for(let b=0;b<8;b++){
        const x=(i-.75+(b&1)*.5)*h-1
        const y=(j-.75+(b>>1&1)*.5)*h+bottom
        const z=(k-.75+(b>>2)*.5)*h-.5
        const surge=Math.exp(-9*(z-1.08+.14*x)**2)
        if(y>.087*surge||(mesh?mesh.at(x,y,z)<0:z<face(x,y)||y<floor(x,z)))continue
        if(write){
          positions[0][a]=x+(rand()-.5)*h*.18
          positions[1][a]=y+(rand()-.5)*h*.18
          positions[2][a]=z+(rand()-.5)*h*.18
          speeds[2][a]=-1.02*surge*Math.min(1,(y+.35)*4)
        }
        a++
      }
    }
    return a
  }
  count=seedWater(false)
  if(!count)throw Error("No space for liquid in this tank")
  const particles=()=>new Float32Array(count)
  const positions=[particles(),particles(),particles()],speeds=[particles(),particles(),particles()]
  seedWater(true)
  const [x,y,z]=positions,[u,v,w]=speeds
  // Trilinear splat and gather share the same staggered coordinates.
  function transfer(axis,send){
    const vel=velocity[axis],mass=weight[axis],change=delta[axis],speed=speeds[axis]
    const ox=axis===0?1:.5,oy=axis===1?1:.5,oz=axis===2?1:.5
    if(send){vel.fill(0);mass.fill(0)}
    for(let p=0;p<count;p++){
      const a=(x[p]+1)*res+ox,b=(y[p]-bottom)*res+oy,c=(z[p]+.5)*res+oz
      const i=a|0,j=b|0,k=c|0,fx=a-i,fy=b-j,fz=c-k
      const id=i+j*n+k*slab
      let pic=0,flip=0
      for(let t=0;t<8;t++){
        const index=id+(t&1)+(t&2?n:0)+(t&4?slab:0)
        const f=(t&1?fx:1-fx)*(t&2?fy:1-fy)*(t&4?fz:1-fz)
        if(send){
          vel[index]+=speed[p]*f
          mass[index]+=f
        }else{
          pic+=vel[index]*f
          flip+=change[index]*f
        }
      }
      if(!send)speed[p]=.955*(speed[p]+flip)+.045*pic
    }
    if(send)for(let i=0;i<size;i++)if(mass[i])vel[i]/=mass[i]
  }
  function occupancy(){
    kind.set(solid)
    density.fill(0)
    cells=0
    for(let p=0;p<count;p++){
      const a=(x[p]+1)*res+.5,b=(y[p]-bottom)*res+.5,c=(z[p]+.5)*res+.5
      const i=a|0,j=b|0,k=c|0,fx=a-i,fy=b-j,fz=c-k
      const id=i+j*n+k*slab
      const centre=id+(fx>=.5?1:0)+(fy>=.5?n:0)+(fz>=.5?slab:0)
      if(!kind[centre]){kind[centre]=1;active[cells++]=centre}
      for(let t=0;t<8;t++)density[id+(t&1)+(t&2?n:0)+(t&4?slab:0)]+=
        (t&1?fx:1-fx)*(t&2?fy:1-fy)*(t&4?fz:1-fz)*.125
    }
  }
  function divergence(i){
    return velocity[0][i+1]-velocity[0][i]+velocity[1][i+n]-velocity[1][i]+velocity[2][i+slab]-velocity[2][i]
  }
  let before=0,after=0
  function step(dt,time){
    occupancy()
    const swell=mesh?.swell,phase=2*Math.PI*time/((swell?.period??(bay?90:64))/24)
    // Oblique, broad wave packet. Ease off in the narrow western pocket
    // so the run-up travels along the wall instead of focusing in it.
    const forcing=bay?6.6:7.65*Math.max(.78,Math.min(1,Math.sqrt(20/res)))
    for(let i=0;i<n;i++){
      const lateral=(i-.5)*h-1
      // Concentrate the packet through the arch. The two shoulders
      // arrive at different times, sweeping the exposed steps in turn.
      if(swell){
        const off=lateral-swell.axis
        const packet=Math.max(0,Math.sin(phase+.17-.55*off))
        drive[i]=swell.force*(.54+.62*Math.exp(-6*off*off))*packet**4
        continue
      }
      drive[i]=forcing*(.92+.08*Math.tanh(5*lateral))*Math.max(0,Math.sin(phase+.15-.32*lateral))**3
    }
    for(let axis=0;axis<3;axis++){
      transfer(axis,true)
      const vel=velocity[axis],d=offsets[axis]
      delta[axis].set(vel)
      for(let i=d;i<size;i++){
        if(solid[i]||solid[i-d])vel[i]=0
        else if(axis===1)vel[i]-=gravity*dt
        else if(axis===2&&i>slab*(1.3*res)){
          const taper=Math.min(1,(Math.floor(i/slab)/res-1.3)*2.5)
          vel[i]-=dt*taper*(drive[i%n]+1.25*vel[i])
        }
      }
    }
    pressure.fill(0)
    before=after=0
    for(let t=0;t<cells;t++){
      const i=active[t]
      rhs[i]=-divergence(i)
      before+=rhs[i]**2
      rhs[i]+=Math.max(0,density[i]-1.05)*.14*h/dt
    }
    // Free air pressure is zero. Solid faces have zero flux.
    for(let s=0;s<Math.ceil(2.1*res);s++)for(let t=0;t<cells;t++){
      const i=active[t]
      let sum=0,degree=6
      for(let j=0;j<3;j++){
        const d=offsets[j]
        sum+=pressure[i-d]+pressure[i+d]
        degree-=+!!solid[i-d]+ +!!solid[i+d]
      }
      if(degree)pressure[i]+=1.62*((rhs[i]+sum)/degree-pressure[i])
    }
    for(let axis=0;axis<3;axis++){
      const vel=velocity[axis],d=offsets[axis],change=delta[axis]
      for(let i=d;i<size;i++){
        if(!solid[i]&&!solid[i-d])vel[i]+=pressure[i-d]-pressure[i]
        change[i]=vel[i]-change[i]
      }
      transfer(axis,false)
    }
    for(let t=0;t<cells;t++)after+=divergence(active[t])**2
    const skin=.12*h
    for(let p=0;p<count;p++){
      x[p]+=dt*u[p];y[p]+=dt*v[p];z[p]+=dt*w[p]
      if(Math.abs(x[p])>1-skin){x[p]=Math.sign(x[p])*(1-skin);u[p]=0}
      if(z[p]>1.5-skin){z[p]=1.5-skin;w[p]=0}
      if(mesh){
        mesh.collide(x,y,z,u,v,w,p,skin)
        // Slanted solids intersecting the tank can push a marker back
        // across a domain plane during projection.
        if(Math.abs(x[p])>1-skin){x[p]=Math.sign(x[p])*(1-skin);u[p]=0}
        if(z[p]>1.5-skin){z[p]=1.5-skin;w[p]=0}
        if(z[p]<-.5+skin){z[p]=-.5+skin;w[p]=Math.max(0,w[p])}
        if(y[p]<bottom+skin){y[p]=bottom+skin;v[p]=Math.max(0,v[p])}
        if(y[p]>.6-skin){y[p]=.6-skin;v[p]=0}
      }else{
        const bed=floor(x[p],z[p])+skin
        if(y[p]<bed){y[p]=bed;v[p]=Math.max(0,v[p])}
        if(y[p]>.6-skin){y[p]=.6-skin;v[p]=0}
        const wall=Math.max(-.5,face(x[p],y[p]))+skin
        if(z[p]<wall){
          z[p]=wall
          const nx=(face(x[p]-.005,y[p])-face(x[p]+.005,y[p]))*100
          const ny=(face(x[p],y[p]-.005)-face(x[p],y[p]+.005))*100
          const impulse=Math.max(0,-(u[p]*nx+v[p]*ny+w[p]))/(1+nx*nx+ny*ny)
          u[p]+=nx*impulse;v[p]+=ny*impulse;w[p]+=impulse
        }
      }
      if(y[p]>crest[0]){
        crest[0]=y[p];crest[1]=p;crest[2]=time+dt;crest[3]=0;crest[4]=v[p];crest[5]=0
      }
      if(p===crest[1]&&!crest[3]&&y[p]<=crest[0]-.1)crest[3]=time+dt-crest[2]
    }
  }
  function metrics(){
    let energy=0,volume=0
    for(let p=0;p<count;p++)energy+=.5*(u[p]**2+v[p]**2+w[p]**2)+gravity*(y[p]-bottom)
    for(let i=0;i<size;i++)volume+=density[i]
    let top=0
    for(let p=0;p<count;p++)if(z[p]<.55&&Math.abs(x[p])<.87)top=Math.max(top,y[p])
    return {top,count,volume:volume*h**3,energy:energy*h**3*125,peak:crest[0],lip:crest[1],lipY:y[crest[1]],
      fall:crest[3],ballistic:(crest[4]+Math.sqrt(crest[4]**2+.2*gravity))/gravity,
      before:Math.sqrt(before/cells)*res,after:Math.sqrt(after/cells)*res}
  }
  occupancy()
  return {mesh,crest,step,occupancy,metrics,positions,speeds,density,velocity,solid,n,m,slab,count}
}
