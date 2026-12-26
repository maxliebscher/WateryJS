// Transport two sets of material coordinates backwards through a rolling
// history of MAC marker velocities. Restart each chart only at zero weight.
const r=28,n=2*r+2,slab=n*(r+2),period=24
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export function charts(){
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
  function fields(frame,net,points,count){
    const head=new Int32Array(42*22*42).fill(-1),next=new Int32Array(count)
    const index=(x,y,z)=>1+Math.floor((x+1)*20)+42*(1+Math.floor((y+.4)*20)+22*(1+Math.floor((z+.5)*20)))
    for(let i=0;i<count;i++){
      const k=i*9,p=index(points[k],points[k+2],-points[k+1])
      next[i]=head[p];head[p]=i
    }
    const data=new Float32Array(net.vertices*9)
    const f=frame.frame,ages=[Math.min(f,f%period),Math.min(f,(f+period/2)%period)]
    for(let i=0;i<net.vertices;i++){
      const k=i*3,p=i*9
      let x=net.position[k],y=net.position[k+1],z=net.position[k+2]
      if(y<-.17||net.normal[k+1]<-.65)continue
      const cell=index(x,y,z)
      let rho=0,old=0
      for(let c=-1;c<=1;c++)for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
        for(let j=head[cell+a+42*(b+22*c)];j>=0;j=next[j]){
          const q=j*9
          const d=((points[q]-x)**2+(points[q+2]-y)**2+(points[q+1]+z)**2)/.0025
          if(d>=1)continue
          const w=(1-d)**3
          rho+=w;old+=w*points[q+7]
        }
      }
      data[p]=rho*(20/frame.res)**2
      data[p+1]=old/(rho||1)
      data[p+2]=net.normal[k+1]
      for(let j=0;j<=Math.max(...ages);j++){
        for(let h=0;h<2;h++)if(ages[h]===j){
          const q=p+3+3*h
          data[q]=x;data[q+1]=-z;data[q+2]=y
        }
        if(j===Math.max(...ages))break
        sample(f-j,x,y,z)
        x-=speed[0]/24;y-=speed[1]/24;z-=speed[2]/24
      }
    }
    return data
  }
  return {record,fields}
}
