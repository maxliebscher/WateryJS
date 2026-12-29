import {swashTick} from '../src/swash/solver.js'

// Independent double precision reference, including closed flume boundaries.
export function flume(nx,nz,dx,rate,bed,initial,basin=false){
  let state=Float64Array.from(initial),next=state.slice(),tick=0
  const lambda=1/(rate*dx)
  function face(i,j,nx,nz){
    const h=state[3*i],d=state[3*j],b=Math.max(bed[i],bed[j])
    const a=Math.max(0,h+bed[i]-b),c=Math.max(0,d+bed[j]-b)
    const u=state[3*i+1]/Math.max(h,1e-5),v=state[3*i+2]/Math.max(h,1e-5)
    const w=state[3*j+1]/Math.max(d,1e-5),z=state[3*j+2]/Math.max(d,1e-5)
    const l=u*nx+v*nz,r=w*nx+z*nz
    const s=Math.max(Math.abs(l)+Math.sqrt(9.81*a),Math.abs(r)+Math.sqrt(9.81*c))
    const spill=basin?.095*Math.max(0,Math.abs(a-c)-.58*dx):0
    const out=Math.min(a*.25,a*lambda*(s+l)/2+(a>c?spill:0))
    const into=Math.min(c*.25,c*lambda*(s-r)/2+(c>a?spill:0))
    const p=lambda*9.81*(c*c-a*a)/4
    next[3*i]+=into-out
    next[3*i+1]+=into*w-out*u-p*nx
    next[3*i+2]+=into*z-out*v-p*nz
  }
  function wall(k,axis,sign){
    const h=state[3*k],index=3*k+axis
    const approach=Math.max(0,sign*state[index]/Math.max(.00001,h))
    next[index]-=lambda*sign*h*approach*(approach+Math.sqrt(9.81*h))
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
        if(!i)wall(k,1,-1)
        if(i===nx-1)wall(k,1,1)
        if(basin&&!j)wall(k,2,-1)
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


// A wet rectangular tank. Layers run from the surface downward.
export function tank(nx,nz,layers){
  const n=nx*nz,dt=1/240,dx=.075
  let a=new Float64Array(4*n*layers),b=a.slice(),foam=new Float64Array(n),out=foam.slice()
  function step(jet,current){
    for(let k=0;k<n;k++){
      const left=k%nx?k-1:k,right=k%nx===nx-1?k:k+1
      const up=k<n?k:k-n,down=k+n>=n?k:k+n
      const u=current+.32*a[4*k],v=.32*a[4*k+2]
      const adv=Math.abs(u)*(foam[u>0?left:right]-foam[k])+Math.abs(v)*(foam[v>0?up:down]-foam[k])
      const rise=Math.max(0,a[4*k+1]+.31)*a[4*k+3]
      const stretch=Math.max(0,a[4*right]-a[4*left]+a[4*down+2]-a[4*up+2])/dx
      const diffuse=foam[left]+foam[right]+foam[up]+foam[down]-4*foam[k]
      out[k]=Math.min(1,(foam[k]+dt*(adv/dx+rise*8+jet[k]*3+1.4*diffuse))/(1+dt*(1.15+.47*stretch)))
      for(let y=0;y<layers;y++){
        const i=4*(k+y*n),strength=jet[k]*Math.exp(-.9*y)/dx
        const src=[current*3,9.81*a[i+3]-strength,strength*.25,strength*.18*(1-a[i+3])]
        for(let c=0;c<4;c++){
          const j=i+c,drift=a[i+1]+(c===3?.31:0)
          const above=y?a[j-4*n]:0,below=y+1<layers?a[j+4*n]:0
          const l=a[j+4*(left-k)],r=a[j+4*(right-k)],p=a[j+4*(up-k)],q=a[j+4*(down-k)]
          const transport=(Math.abs(a[i])*((a[i]>0?l:r)-a[j])+Math.abs(a[i+2])*((a[i+2]>0?p:q)-a[j])
            +.09*(l+r+p+q-4*a[j]))/dx+Math.abs(drift)*((drift>0?below:above)-a[j])/.125
          const value=(a[j]+dt*(src[c]+transport))/(1+dt*[3,5,3,.46][c])
          b[j]=Math.max(c===3?0:-3,Math.min([3,2,3,1][c],value))
        }
      }
    }
    ;[a,b]=[b,a]
    ;[out,foam]=[foam,out]
    return {a,foam}
  }
  return step
}
