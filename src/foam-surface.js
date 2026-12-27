import {surfaceNet} from './foam-cache.js'

// The cache holds cell averages. Filter along the interface more than
// across it to keep the opposite sides of a folding sheet separate.
export function reconstruct(res,film,multiplePools=false){
  const n=2*res+2,m=res+2,slab=n*m
  const coarse=new Float32Array(n*slab)
  const scale=film?2:1,r=res*scale,N=2*r+2,M=r+2,S=N*M
  const field=new Float32Array(S*N)
  const a=new Float32Array(N*m*n),b=new Float32Array(S*n)
  const net=surfaceNet(r)
  function filter(f){
    for(let k=1;k<n-1;k++)for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
      const q=i+n*j+slab*k
      const x=f[q+1]-f[q-1],y=f[q+n]-f[q-n],z=f[q+slab]-f[q-slab]
      const den=1/(x*x+y*y+z*z+256)
      let sum=0,weight=0
      for(let w=-1;w<=1;w++)for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
        const d=u*x+v*y+w*z
        const k=1/((1+u*u+v*v+w*w)*(1+8*d*d*den))
        sum+=k*f[q+u+n*v+slab*w]
        weight+=k
      }
      coarse[q]=.57*f[q]+.43*sum/weight
    }
  }
  // Cubic B-spline evaluated a quarter cell either side of the centre.
  function sample(f,i,d){
    return (27*f[i-d]+235*f[i]+121*f[i+d]+(f[i+d+d]||0))/384
  }
  function refine(){
    for(let k=1;k<n-1;k++)for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
      const p=i+n*j+slab*k,q=2*i+N*(j+m*k)
      a[q-1]=sample(coarse,p,-1);a[q]=sample(coarse,p,1)
    }
    for(let k=1;k<n-1;k++)for(let j=1;j<m-1;j++)for(let i=1;i<N-1;i++){
      const p=i+N*(j+m*k),q=i+N*2*j+S*k
      b[q-N]=sample(a,p,-N);b[q]=sample(a,p,N)
    }
    for(let k=1;k<n-1;k++)for(let j=1;j<M-1;j++)for(let i=1;i<N-1;i++){
      const p=i+N*j+S*k,q=p+S*k
      field[q-S]=sample(b,p,-S);field[q]=sample(b,p,S)
    }
  }
  const drops=new Float32Array(4096*4)
  let dropCount=0
  // Correct positive level-set errors with the union of liquid marker
  // spheres. Unsupported fragments become spray, not detached mesh pieces.
  function sheets(markers){
    dropCount=0
    for(let i=0;i<markers.length;i+=4){
      const x=markers[i]/32767.5-1,y=markers[i+1]/65535-.4,z=markers[i+2]/32767.5-.5
      const u=(x+1)*r+.5,v=(y+.4)*r+.5,w=(z+.5)*r+.5
      const q=1+Math.floor((x+1)*res)+n*(1+Math.floor((y+.4)*res))+slab*(1+Math.floor((z+.5)*res))
      if(coarse[q]>102)continue
      if(coarse[q]<26){
        if(dropCount<4096&&y>0){
          const d=dropCount++*4
          drops[d]=x;drops[d+1]=y;drops[d+2]=z;drops[d+3]=Math.min(.00135,.06/res)
        }
        continue
      }
      // Taper the correction towards the spray threshold.
      const radius=scale*(.24+.25*Math.min(1,(coarse[q]-26)/42))
      for(let k=Math.max(1,Math.floor(w-2));k<=w+2&&k<N-1;k++)
        for(let j=Math.max(1,Math.floor(v-2));j<=v+2&&j<M-1;j++)
          for(let l=Math.max(1,Math.floor(u-2));l<=u+2&&l<N-1;l++){
            const id=l+N*j+S*k
            const phi=radius-Math.sqrt((l-u)**2+(j-v)**2+(k-w)**2)
            field[id]=Math.max(field[id],74+59*phi)
          }
    }
  }
  const queue=new Int32Array(field.length)
  const offsets=[1,N,S]
  function close(seed=130){
    // A mesh can partition the tank. Seed all dense interior samples
    // so a disconnected pool is not discarded as detached spray.
    // Six-connected flood from the bulk liquid. Remove orphan density
    // islands before meshing so stray voxels cannot look like boulders.
    let start=0,end=0
    const base=Math.floor(N/2)+Math.floor(.2*r)*N+Math.floor(1.25*r)*S
    if(multiplePools){
      for(let i=0;i<field.length;i++)if(field[i]>=seed){
        queue[end++]=i
        field[i]*=-1
      }
    }else{
      if(field[base]<74)return
      queue[end++]=base
      field[base]*=-1
    }
    while(start<end){
      const p=queue[start++]
      for(let j=0;j<3;j++){
        const d=offsets[j]
        if(field[p+d]>=74){field[p+d]*=-1;queue[end++]=p+d}
        if(field[p-d]>=74){field[p-d]*=-1;queue[end++]=p-d}
      }
    }
    for(let i=0;i<field.length;i++)field[i]=field[i]<0?-field[i]:field[i]>=74?0:field[i]
  }
  // An alternating sign quad would connect four triangles to one dual
  // edge. Fill its nearer negative corner. Each change can only add
  // liquid, so the queue is bounded by the number of grid samples.
  function resolveSaddles(){
    let start=0,end=0
    for(let i=0;i<field.length;i++)if(field[i]>=74)queue[end++]=i
    while(start<end){
      const p=queue[start++]
      for(let j=0;j<3;j++)for(let u=-1;u<=1;u+=2){
        const a=p+offsets[j]*u
        if(field[a]>=74)continue
        for(let v=-1;v<=1;v+=2){
          const d=offsets[(j+1)%3]*v,b=p+d
          if(field[b]<74&&field[a+d]>=74){
            const q=field[a]>field[b]?a:b
            field[q]=75
            queue[end++]=q
            if(q===a)break
          }
        }
      }
    }
  }
  // Filter the actual dual vertices as well as density. Crossing centroids
  // otherwise leave axis-aligned changes of slope on a smooth free surface.
  const work=new Float32Array(net.position.length),degree=new Uint16Array(work.length/3)
  const original=new Float32Array(field.length)
  function relax(count){
    const p=net.position,id=net.indices
    degree.fill(0,0,net.vertices)
    for(let i=0;i<count;i++)degree[id[i]]++
    for(let pass=0;pass<(film?4:2);pass++){
      work.fill(0,0,net.vertices*3)
      for(let i=0;i<count;i++){
        const a=id[i]*3,b=id[i%3===2?i-2:i+1]*3
        work[a]+=p[b];work[a+1]+=p[b+1];work[a+2]+=p[b+2]
      }
      for(let i=0;i<net.vertices*3;i++)p[i]+=.45*(work[i]/degree[Math.floor(i/3)]-p[i])
    }
    let sum=0
    for(let i=0;i<count;i+=3){
      const a=id[i]*3,b=id[i+1]*3,c=id[i+2]*3
      sum+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])+
        p[a+1]*(p[b+2]*p[c]-p[b]*p[c+2])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c])
    }
    return sum/6
  }
  function fit(target){
    original.set(field)
    let iso=90,lo=32,hi=144,prev=0,error=0,count=0
    for(let step=0;step<9;step++){
      // Normalize each trial so projection and meshing share one contour.
      for(let i=0;i<field.length;i++)field[i]=original[i]*(74/iso)
      // Keep the same dense seeds for every trial. A fixed limit after
      // normalization rejects all liquid at a high contour.
      close(Math.max(74,130*74/iso))
      resolveSaddles()
      count=net.build(field,74)
      const delta=relax(count)-target
      if(Math.abs(delta)<.00015*target)break
      if(delta>0)lo=iso
      else hi=iso
      const next=step?iso-delta*(iso-prev)/(delta-error):iso+delta*res*12
      prev=iso;error=delta
      iso=next>lo&&next<hi?next:(lo+hi)*.5
    }
    return count
  }
  function build(frame,volume=0){
    filter(frame.density)
    if(film)refine()
    else field.set(coarse)
    sheets(frame.markers)
    if(film){
      // Separable smoothing of the signed-distance correction.
      for(let j=0;j<3;j++){
        const d=offsets[j]
        for(let i=d;i<field.length-d;i++)queue[i]=Math.round(100*(field[i-d]+2*field[i]+field[i+d]))
        for(let k=1;k<N-1;k++)for(let y=1;y<M-1;y++){
          const row=k*S+y*N
          for(let x=1;x<N-1;x++)field[row+x]=.44*field[row+x]+queue[row+x]*.0014
        }
      }
    }
    if(volume>0)return fit(volume)
    close()
    resolveSaddles()
    return net.build(field,74)
  }
  return {...net,field,r,build,drops,get dropCount(){return dropCount},get vertices(){return net.vertices}}
}
