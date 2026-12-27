// Transport two sets of material coordinates backwards through a rolling
// history of MAC marker velocities. Restart each chart only at zero weight.
const r=28,n=2*r+2,slab=n*(r+2)
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export function charts(period=24){
  const history=Array.from({length:period},()=>new Float32Array(4*n*slab))
  const speed=new Float32Array(3)
  function record(frame){
    const grid=history[frame.frame%period],m=frame.markers
    grid.fill(0)
    for(let i=0;i<m.length;i+=4){
      const a=1+Math.floor(m[i]*2*r/65535),b=1+Math.floor(m[i+1]*r/65535),c=1+Math.floor(m[i+2]*2*r/65535)
      const p=4*(a+b*n+c*slab)
      grid[p]+=(m[i+3]<<24>>24)/32
      grid[p+1]+=(frame.vertical?.[i/4]??0)/32
      grid[p+2]+=(m[i+3]<<16>>24)/32
      grid[p+3]++
    }
  }
  function sample(frame,x,y,z){
    const a=clamp((x+1)*r+.5,.5,n-1.5),b=clamp((y+.4)*r+.5,.5,r+.5),c=clamp((z+.5)*r+.5,.5,n-1.5)
    const p=(a|0)+(b|0)*n+(c|0)*slab,grid=history[frame%period]
    let u=0,v=0,w=0,s=0
    for(let h=0;h<8;h++){
      const q=4*(p+(h&1)+(h&2?n:0)+(h&4?slab:0))
      const weight=(h&1?a%1:1-a%1)*(h&2?b%1:1-b%1)*(h&4?c%1:1-c%1)
      u+=grid[q]*weight;v+=grid[q+1]*weight;w+=grid[q+2]*weight;s+=grid[q+3]*weight
    }
    const inv=1/Math.max(.01,s)
    speed[0]=u*inv;speed[1]=v*inv;speed[2]=w*inv
  }
  function fields(frame,net,points,count,source){
    const head=new Int32Array(22*12*22).fill(-1),next=new Int32Array(count)
    const index=(x,y,z)=>1+Math.floor((x+1)*10)+22*(1+Math.floor((y+.4)*10)+12*(1+Math.floor((z+.5)*10)))
    for(let i=0;i<count;i++){
      const k=i*9,p=index(points[k],points[k+2],-points[k+1])
      next[i]=head[p];head[p]=i
    }
    const data=new Float32Array(net.vertices*9)
    const f=frame.frame,ages=[Math.min(f,f%period),Math.min(f,(f+period/2)%period)]
    const steps=Math.max(...ages)
    for(let i=0;i<net.vertices;i++){
      const k=i*3,p=i*9
      let x=net.position[k],y=net.position[k+1],z=net.position[k+2]
      if(y<-.2)continue
      const cell=index(x,y,z)
      let rho=0,old=0
      for(let c=-1;c<=1;c++)for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
        for(let j=head[cell+a+22*(b+12*c)];j>=0;j=next[j]){
          const q=j*9
          // Stretch the footprint along the local current. The maximum
          // support radius stays within one hash cell.
          const dx=points[q]-x,dy=points[q+2]-y,dz=points[q+1]+z
          const u=points[q+4],v=points[q+6],w=points[q+5]
          const along=dx*u+dy*v+dz*w
          // Reciprocal axes preserve the footprint when the current
          // accelerates. A fixed circular kernel is recovered at rest.
          const speed2=u*u+v*v+w*w
          const parallel=along*along/Math.max(1e-12,speed2)
          const stretch=1+1.35*speed2/(speed2+.065)
          const d=((dx*dx+dy*dy+dz*dz-parallel)*stretch+parallel/stretch)/.00189
          if(d>=1)continue
          const weight=(1-d)**3
          if(points[q+7]<1&&weight>.015)source[i]=1
          rho+=weight;old+=weight*Math.min(1,points[q+7]/6)
        }
      }
      data[p]=rho*(16/frame.res)**2
      data[p+1]=old/(rho||1)
      data[p+2]=net.normal[k+1]
      for(let j=0;j<=steps;j++){
        for(let h=0;h<2;h++)if(ages[h]===j){
          const q=p+3+3*h
          data[q]=x;data[q+1]=-z;data[q+2]=y
        }
        if(j===steps)break
        sample(f-j,x,y,z)
        x-=speed[0]/24;y-=speed[1]/24;z-=speed[2]/24
      }
    }
    return data
  }
  return {record,fields}
}

// Limit the *difference* in backtrace displacement across shared edges.
// Uniform translations pass through unchanged. Relaxing opposite endpoints
// together avoids a separate seam where a long, thin triangle meets a raft.
export function limitStrain(position,indices,field){
  const n=field.length/9
  const rest=new Float32Array(indices.length)
  for(let i=0;i<indices.length;i++){
    const a=indices[i]*3,b=indices[i%3===2?i-2:i+1]*3
    rest[i]=.57*Math.sqrt((position[a]-position[b])**2+
      (position[a+1]-position[b+1])**2+(position[a+2]-position[b+2])**2)
  }
  for(const start of [3,6]){
    const d=new Float32Array(n*3)
    for(let i=0;i<n;i++){
      const p=3*i,k=i*9+start
      if(position[p+1]<-.2)continue
      d[p]=field[k]-position[p]
      d[p+1]=field[k+1]+position[p+2]
      d[p+2]=field[k+2]-position[p+1]
    }
    for(let pass=0;pass<8;pass++){
      for(let j=0;j<indices.length;j++){
        const i=pass%2?indices.length-j-1:j
        const a=indices[i]*3,b=indices[i%3===2?i-2:i+1]*3
        const x=d[a]-d[b],y=d[a+1]-d[b+1],z=d[a+2]-d[b+2]
        const length=x*x+y*y+z*z
        if(length<=rest[i]*rest[i])continue
        const t=.5*(1-rest[i]/Math.sqrt(length))
        d[a]-=x*t;d[b]+=x*t
        d[a+1]-=y*t;d[b+1]+=y*t
        d[a+2]-=z*t;d[b+2]+=z*t
      }
    }
    for(let i=0;i<n;i++){
      const p=i*3,k=i*9+start
      field[k]=position[p]+d[p]
      field[k+1]=-position[p+2]+d[p+1]
      field[k+2]=position[p+1]+d[p+2]
    }
  }
}
