import {swashTick} from '../src/swash/solver.js'

// Independent double precision reference, including closed flume boundaries.
export function flume(nx,nz,dx,rate,bed,initial){
  let state=Float64Array.from(initial),next=state.slice(),tick=0
  const lambda=1/(rate*dx)
  function face(i,j,nx,nz){
    const h=state[3*i],d=state[3*j],b=Math.max(bed[i],bed[j])
    const a=Math.max(0,h+bed[i]-b),c=Math.max(0,d+bed[j]-b)
    const u=state[3*i+1]/Math.max(h,1e-5),v=state[3*i+2]/Math.max(h,1e-5)
    const w=state[3*j+1]/Math.max(d,1e-5),z=state[3*j+2]/Math.max(d,1e-5)
    const l=u*nx+v*nz,r=w*nx+z*nz
    const s=Math.max(Math.abs(l)+Math.sqrt(9.81*a),Math.abs(r)+Math.sqrt(9.81*c))
    const out=a*Math.min(.25,lambda*(s+l)/2),into=c*Math.min(.25,lambda*(s-r)/2)
    const p=lambda*9.81*(c*c-a*a)/4
    next[3*i]+=into-out
    next[3*i+1]+=into*w-out*u-p*nx
    next[3*i+2]+=into*z-out*v-p*nz
  }
  function advance(time,edge){
    const goal=swashTick(time,rate)
    while(tick<goal){
      next.set(state)
      for(let j=0,k=0;j<nz;j++)for(let i=0;i<nx;i++,k++){
        if(i)face(k,k-1,-1,0)
        if(i<nx-1)face(k,k+1,1,0)
        if(j)face(k,k-nx,0,-1)
        if(j<nz-1)face(k,k+nx,0,1)
      }
      edge?.(tick,state,next,lambda)
      const temp=state;state=next;next=temp;tick++
    }
    return state
  }
  return advance
}

export function flight(q,v,t){
  const f=-Math.expm1(-.34*t)/.34
  const speed=Math.hypot(v*(1-.34*f),9.81*f)
  const thickness=q/speed
  return {z:v*f,drop:9.81*(t-f)/.34,speed,thickness,
    pinch:t/Math.sqrt(1000*(thickness/2)**3/.072)}
}

