import {random} from './swash/beach.js'

const clamp=x=>Math.min(1,Math.max(0,x))
const cell=.04, stride=160
// Surface in metres. sample writes the horizontal water velocity, the
// impact intensity and the signed clearance to the nearest solid.
export function createWetFoam({seed=1,quality='realtime',sample,source,stiffness=.5,
  viscosity=.5,cohesion=80,drag=.5,maxAirFraction=.5,capacity=6000}={}){
  if(typeof sample!=='function'||typeof source!=='function'||!['film','realtime'].includes(quality)||
    !(maxAirFraction>=0&&maxAirFraction<=1)||!Number.isInteger(capacity)||capacity<1||![stiffness,viscosity,cohesion,drag].every(v=>Number.isFinite(v)&&v>=0))
    throw new RangeError('Invalid wet foam configuration')
  const film=quality==='film', steps=film?9:1, dt=1/(50*steps)
  const field=()=>new Float32Array(capacity)
  const x=field(),z=field(),u=field(),v=field(),age=field(),life=field(),radius=field(),key=field()
  const links=new Int32Array(capacity*6)
  let linkCount=0
  const ax=field(),az=field(),next=new Int32Array(capacity),head=new Int32Array(stride*stride)
  const flow={u:0,v:0,air:0,distance:0,nx:0,nz:0},point={x:0,z:0}
  let tick=0,cursor=0,count=0,rand=random(seed)
  function emit(t){
    // Sample a front by arc parameter. Adjacent parcels share birth time
    // and momentum, but survive independently when a neck stretches.
    for(let k=0;k<32;k++){
      source((k+rand())/32,t,point)
      sample(point.x,point.z,t,flow)
      const fraction=maxAirFraction*clamp((flow.air-.025)/9.975)
      if(rand()>=Math.min(1,2*fraction))continue
      const n=2+Math.floor(rand()*6)
      for(let j=0;j<n;j++){
        let tries=0
        while(life[cursor]>0&&tries++<capacity)cursor=(cursor+1)%capacity
        if(tries>=capacity)return
        const i=cursor
        count=Math.max(i+1,count)
        x[i]=point.x+(rand()-.5)*.043
        z[i]=point.z+(rand()-.5)*.044
        u[i]=flow.u
        v[i]=flow.v
        age[i]=0
        life[i]=1.7+rand()*3.6
        key[i]=rand()
        radius[i]=.006+.008*rand()
      }
    }
  }
  // Wrap only the hash table. The distance test rejects unrelated cells.
  function bucket(a,b){
    return ((a%stride+stride)%stride)+stride*((b%stride+stride)%stride)
  }
  function integrate(t,connect){
    linkCount=0
    head.fill(-1)
    for(let i=0;i<count;i++){
      if(!life[i])continue
      age[i]+=dt
      if(age[i]>=life[i]){life[i]=0;continue}
      sample(x[i],z[i],t,flow)
      const push=Math.max(0,.004-flow.distance)
      x[i]+=push*flow.nx
      z[i]+=push*flow.nz
      ax[i]=(flow.u-u[i])*drag*12
      az[i]=(flow.v-v[i])*drag*12
      const a=Math.floor(x[i]/cell),b=Math.floor(z[i]/cell)
      for(let h=b-1;h<=b+1;h++)for(let g=a-1;g<=a+1;g++){
        for(let j=head[bucket(g,h)];j!==-1;j=next[j]){
          const dx=x[j]-x[i],dz=z[j]-z[i],d2=dx*dx+dz*dz
          if(d2>=cell*cell||d2<1e-12)continue
          const d=Math.sqrt(d2),w=1-d/cell,gap=d-radius[i]-radius[j]
          if(connect&&gap>0&&linkCount<links.length){
            links[linkCount++]=i
            links[linkCount++]=j
          }
          const force=w*gap*(gap<0?stiffness*1250:cohesion)/d
          const fx=dx*force+(u[j]-u[i])*viscosity*w*6
          const fz=dz*force+(v[j]-v[i])*viscosity*w*6
          ax[i]+=fx
          az[i]+=fz
          ax[j]-=fx
          az[j]-=fz
        }
      }
      const bin=bucket(a,b)
      next[i]=head[bin]
      head[bin]=i
    }
    for(let i=0;i<count;i++)if(life[i]){
      u[i]+=ax[i]*dt
      v[i]+=az[i]*dt
      x[i]+=u[i]*dt
      z[i]+=v[i]*dt
    }
  }
  function advance(time){
    if(!Number.isFinite(time)||time<0)throw new RangeError('Invalid foam time')
    const end=Math.floor(time*50+1e-8)
    if(!Number.isSafeInteger(end))throw new RangeError('Outside foam clock')
    if(end<tick){
      tick=cursor=count=linkCount=0
      life.fill(0)
      rand=random(seed)
    }
    while(tick<end){
      emit(tick/50)
      for(let s=0;s<steps;s++)integrate(tick/50+s*dt,tick===end-1&&s===steps-1)
      tick++
    }
  }
  return {advance,links,get linkCount(){return linkCount},get count(){return count},x,z,u,v,age,life,radius,key}
}
