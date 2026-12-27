import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'

export function readMesh(path){
  const bytes=readFileSync(path)
  const scene=JSON.parse(gunzipSync(bytes))
  if(scene.version!==1||!scene.bodies?.length)throw Error('Expected WGM version 1')
  if(scene.swell){
    const {period,force,axis}=scene.swell
    if(!Number.isInteger(period)||period<24||period>240||!Number.isFinite(force)||force<=0||
      force>12||!Number.isFinite(axis)||Math.abs(axis)>1)throw Error('Invalid swell')
  }
  for(const {positions:p,indices:t,kind} of scene.bodies){
    if(!['rock','bed','ledge'].includes(kind)||!p.length||!t.length||p.length%3||t.length%3||
      !p.every(Number.isFinite)||!t.every(i=>Number.isSafeInteger(i)&&i>=0&&3*i<p.length))
      throw Error('Invalid indexed solid')
  }
  return {...scene,bytes}
}

// Rasterise oriented crossings along three independent axes. A single
// missing face can spoil one vote. Union the winding intervals before
// seeding distances so hidden faces never create internal contact lines.
export function distanceGrid(bodies,r){
  const n=2*r+1,m=r+1,s=n*m,size=s*n
  const dims=[n,m,n],step=[1,n,s],origin=[-1,-.4,-.5]
  const votes=new Uint8Array(size),distance=new Float32Array(size).fill(1e6)
  const crossings=[]
  for(let axis=0;axis<3;axis++){
    const u=(axis+1)%3,v=(axis+2)%3
    const lines=Array.from({length:dims[u]*dims[v]},()=>[])
    for(let id=0;id<bodies.length;id++){
      const {positions:p,indices:t}=bodies[id]
      for(let f=0;f<t.length;f+=3){
        const a=t[f]*3,b=t[f+1]*3,c=t[f+2]*3
        const x=(p[a+u]-origin[u])*r,y=(p[a+v]-origin[v])*r
        const dx=(p[b+u]-p[a+u])*r,dy=(p[b+v]-p[a+v])*r
        const ex=(p[c+u]-p[a+u])*r,ey=(p[c+v]-p[a+v])*r
        const det=dx*ey-dy*ex
        if(Math.abs(det)<1e-12)continue
        const right=Math.min(dims[u]-1,Math.ceil(x+Math.max(0,dx,ex)))
        const top=Math.min(dims[v]-1,Math.ceil(y+Math.max(0,dy,ey)))
        for(let j=Math.max(0,Math.floor(y+Math.min(0,dy,ey)));j<=top;j++)
          for(let i=Math.max(0,Math.floor(x+Math.min(0,dx,ex)));i<=right;i++){
            // Offset shared-edge rays by a submicron amount.
            const h=i-x+.00000313,k=j-y+.00000771
            const l=(h*ey-k*ex)/det,q=(k*dx-h*dy)/det
            if(l<0||q<0||l+q>1)continue
            const z=((1-l-q)*p[a+axis]+l*p[b+axis]+q*p[c+axis]-origin[axis])*r
            lines[i+j*dims[u]].push({z,id,sign:Math.sign(det)})
          }
      }
    }
    const winding=new Int32Array(bodies.length)
    for(let line=0;line<lines.length;line++){
      const hits=lines[line]
      if(!hits.length)continue
      hits.sort((a,b)=>a.z-b.z)
      const base=line%dims[u]*step[u]+Math.floor(line/dims[u])*step[v],stride=step[axis]
      winding.fill(0)
      let inside=0,last=0
      for(const {z,id,sign} of hits){
        const end=Math.max(0,Math.min(dims[axis],Math.ceil(z)))
        if(inside)for(let k=last;k<end;k++)votes[base+k*stride]++
        const before=inside
        if(!winding[id])inside++
        winding[id]+=sign
        if(!winding[id])inside--
        if((before===0)!==(inside===0)&&end>0&&end<dims[axis])
          crossings.push(base+(end-1)*stride,stride,z-end+1)
        last=end
      }
      if(inside)for(let k=last;k<dims[axis];k++)votes[base+k*stride]++
    }
  }
  for(let i=0;i<crossings.length;i+=3){
    const a=crossings[i],b=a+crossings[i+1],t=crossings[i+2]
    if((votes[a]>=2)===(votes[b]>=2))continue
    distance[a]=Math.min(distance[a],t)
    distance[b]=Math.min(distance[b],1-t)
  }
  // Eight upwind sweeps of |grad d| = 1 in grid units.
  for(let sweep=0;sweep<8;sweep++){
    const dx=sweep&1?1:-1,dy=sweep&2?1:-1,dz=sweep&4?1:-1
    for(let k=dz>0?0:n-1;k>=0&&k<n;k+=dz)
      for(let j=dy>0?0:m-1;j>=0&&j<m;j+=dy)
        for(let i=dx>0?0:n-1;i>=0&&i<n;i+=dx){
          const p=i+n*j+s*k
          let a=Math.min(i?distance[p-1]:1e6,i<n-1?distance[p+1]:1e6)
          let b=Math.min(j?distance[p-n]:1e6,j<m-1?distance[p+n]:1e6)
          let c=Math.min(k?distance[p-s]:1e6,k<n-1?distance[p+s]:1e6)
          if(a>b){const t=a;a=b;b=t}
          if(b>c){const t=b;b=c;c=t}
          if(a>b){const t=a;a=b;b=t}
          let d=a+1
          if(d>b)d=(a+b+Math.sqrt(2-(a-b)**2))*.5
          if(d>c)d=(a+b+c+Math.sqrt(3-(a-b)**2-(b-c)**2-(c-a)**2))/3
          distance[p]=Math.min(distance[p],d)
        }
  }
  for(let i=0;i<size;i++)distance[i]*=(votes[i]>=2?-1:1)/r
  function at(x,y,z){
    const a=Math.max(0,Math.min(n-1.00001,(x+1)*r))
    const b=Math.max(0,Math.min(m-1.00001,(y+.4)*r))
    const c=Math.max(0,Math.min(n-1.00001,(z+.5)*r))
    const p=(a|0)+(b|0)*n+(c|0)*s,h=a-(a|0),k=b-(b|0),l=c-(c|0)
    return ((distance[p]*(1-h)+distance[p+1]*h)*(1-k)+(distance[p+n]*(1-h)+distance[p+n+1]*h)*k)*(1-l)+
      ((distance[p+s]*(1-h)+distance[p+s+1]*h)*(1-k)+(distance[p+s+n]*(1-h)+distance[p+s+n+1]*h)*k)*l
  }
  function collide(x,y,z,u,v,w,i,skin){
    const e=.45/r
    for(let pass=0;pass<3;pass++){
      const a=x[i],b=y[i],c=z[i],d=skin-at(a,b,c)
      if(d<=1e-7)return
      const nx=at(a+e,b,c)-at(a-e,b,c),ny=at(a,b+e,c)-at(a,b-e,c),nz=at(a,b,c+e)-at(a,b,c-e)
      const l=Math.max(1e-10,nx*nx+ny*ny+nz*nz)
      const move=d/Math.sqrt(l),j=Math.max(0,-(u[i]*nx+v[i]*ny+w[i]*nz))/l
      x[i]+=move*nx;y[i]+=move*ny;z[i]+=move*nz
      u[i]+=j*nx;v[i]+=j*ny;w[i]+=j*nz
    }
  }
  return {r,distance,at,collide}
}

// Drain down the steepest incident edge. No projection onto a height map.
export function surfaceFilm(bodies,res){
  const count=bodies.reduce((a,b)=>a+b.positions.length/3,0)
  const height=new Float32Array(count),next=new Float32Array(count),down=new Int32Array(count).fill(-1)
  const cell=new Int32Array(count).fill(-1),bytes=Buffer.alloc(count)
  const n=res*2+2,s=n*(res+2)
  let base=0
  for(const {positions:p,indices:t} of bodies){
    for(let i=0;i<t.length;i++){
      const a=t[i],b=t[i%3===2?i-2:i+1],old=down[base+a]
      if(p[3*b+1]<p[3*(old<0?a:old-base)+1])down[base+a]=base+b
    }
    for(let i=0;i<p.length;i+=3){
      const x=1+Math.floor((p[i]+1)*res),y=1+Math.floor((p[i+1]+.4)*res),z=1+Math.floor((p[i+2]+.5)*res)
      if(x>0&&x<n-1&&y>0&&y<=res&&z>0&&z<n-1)cell[base+i/3]=x+n*y+s*z
    }
    base+=p.length/3
  }
  function step(density){
    next.fill(0)
    for(let i=0;i<count;i++){
      const k=cell[i]
      const contact=k<0?0:Math.max(density[k],density[k-1],density[k+1],density[k-n],density[k+n],density[k-s],density[k+s])
      const h=contact>56?1:Math.max(0,height[i]-.009)
      const flux=down[i]<0?0:h*h*.18
      next[i]+=h-flux
      if(flux)next[down[i]]+=flux
    }
    for(let i=0;i<count;i++)bytes[i]=Math.round(255*(height[i]=Math.min(1,next[i])))
  }
  return {height,step,bytes}
}
