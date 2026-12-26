// Six tetrahedra share the body diagonal. Every edge runs from one
// corner to a componentwise larger corner, including across cube faces.
const xyz=i=>[i&1,(i>>1)&1,i>>2]
const corners=Array.from({length:8},(_,i)=>xyz(i))
function patterns(mask){
  const triangles=[]
  for(const [a,b] of [[1,3],[1,5],[2,3],[2,6],[4,5],[4,6]]){
    const t=[0,a,b,7]
    const wet=t.filter(i=>mask>>i&1),dry=t.filter(i=>!(mask>>i&1))
    if(!wet.length||!dry.length)continue
    const edges=[]
    for(const i of wet)for(const j of dry)edges.push([Math.min(i,j),Math.max(i,j)])
    const mid=edges.map(([i,j])=>corners[i].map((x,d)=>x+corners[j][d]))
    const sub=(u,v)=>u.map((x,d)=>x-v[d])
    const [x,y,z]=sub(mid[1],mid[0]),[u,v,w]=sub(mid[2],mid[0])
    const dir=sub(corners[dry[0]],corners[wet[0]])
    const reverse=(y*w-z*v)*dir[0]+(z*u-x*w)*dir[1]+(x*v-y*u)*dir[2]<0
    function add(i,j,k){
      for(const e of reverse?[i,k,j]:[i,j,k])triangles.push(...edges[e])
    }
    add(0,1,2)
    if(edges.length===4)add(1,3,2)
  }
  return triangles
}
const lookup=Array.from({length:256},(_,i)=>patterns(i))
const sat=x=>Math.max(0,Math.min(1,x))
const ramp=x=>sat(x)**2*(3-2*sat(x))

// The stretched outer grid carries the same implicit surface through
// the shoulders of the wave to deep, nearly level water at the horizon.
function axis(start,count,r){
  const values=[]
  for(let i=0;i<count;i++)values.push(start+(i+.5)/r)
  let step=1/r
  while(values.at(-1)<650){
    values.unshift(values[0]-step)
    values.push(values.at(-1)+step)
    step*=1.24
  }
  return values
}

export function waveMesh(volume,r,width,field,frame){
  const R=2*r,nx=20*R,ny=8*R,nz=12*R
  const x=axis(-10,nx,R),z=axis(0,nz,R)
  const y=Array.from({length:ny},(_,i)=>(i+.5)/R)
  y.unshift(-14,-9,-2)
  const X=x.length,Y=y.length,Z=z.length,N=X*Y
  const planes=new Float32Array(2*N)
  const cache=new Int32Array(2*N*7)
  const row=new Float32Array(8)
  const ofs=Int32Array.from(corners,([a,b,c])=>a+X*b+N*c)
  const side=Math.min(6,width/2)-1.6/r
  let vertices=new Float32Array(8*100000),indices=new Uint32Array(600000),count=0,length=0
  const bounded=(a,n)=>Math.min(n-3,Math.max(2,a))
  function layer(k){
    const start=(k&1)*N
    cache.fill(0,7*start,7*(start+N))
    const dz=Math.max(0,Math.abs(z[k]-6)-side)
    const slice=bounded(Math.round((6+Math.max(-side,Math.min(side,z[k]-6)))*R-.5),nz)
    for(let i=0;i<X;i++){
      const dx=Math.max(0,Math.abs(x[i])-8)
      const fade=ramp(dx/4+dz/11)
      const phase=dz*.24+.18*Math.sin(dz*.83)*Math.min(1,dz)
      const station=bounded(Math.round((x[i]+10+phase)*R-.5),nx)
      const swell=Math.min(1,fade*3)*(1-ramp((dx+dz)/48))
      const level=2+swell*(.4*Math.exp(-((x[i]+phase)**2)/14)+.055*Math.sin(.69*x[i]+.37*z[k]-frame*.13))
      for(let j=0;j<Y;j++){
        const id=start+i+X*j
        if(!k||k===Z-1||!i||i===X-1||!j||j===Y-1){planes[id]=-1;continue}
        const h=y[j]
        const layer=bounded(j-3,ny)
        const rho=volume[4*(station+nx*(layer+ny*slice))]
        const sea=sat(.5+(level-h)*R*.58)
        // The reef and the undersea floor are inside the closed liquid.
        const m=Math.max(rho/200,sat((1.85-h)*R))
        planes[id]=(1-fade)*(m-.2947)+fade*(sea-.5)+.000013
      }
    }
  }
  function vertex(i,j,k,a,b,base){
    const slot=7*((base+ofs[a])%(2*N))+b-a-1
    if(cache[slot])return cache[slot]-1
    const t=Math.max(.001,Math.min(.999,row[a]/(row[a]-row[b])))
    const A=corners[a],B=corners[b]
    const px=x[i+A[0]]+(x[i+B[0]]-x[i+A[0]])*t
    const py=y[j+A[1]]+(y[j+B[1]]-y[j+A[1]])*t
    const pz=z[k+A[2]]+(z[k+B[2]]-z[k+A[2]])*t
    if(count*8===vertices.length){
      const next=new Float32Array(vertices.length*2)
      next.set(vertices);vertices=next
    }
    const p=count*8
    vertices[p]=px;vertices[p+1]=-pz;vertices[p+2]=py
    const cx=Math.max(0,Math.min(20*r-1.01,(px+10)*r-.5))
    const cy=Math.max(0,Math.min(8*r-1.01,py*r-.5))
    const cz=Math.max(0,Math.min(12*r-1.01,pz*r-.5))
    const dx=cx%1,dy=cy%1,dz=cz%1
    const taper=1-ramp((Math.abs(pz-6)-side)/1.8+Math.max(0,Math.abs(px)-8)/2)
    let weight=0,u=0,v=0,w=0,foam=0,grain=0
    for(let q=0;q<8;q++){
      const m=(q&1?dx:1-dx)*(q&2?dy:1-dy)*(q&4?dz:1-dz)
      const id=(cx|0)+(q&1)+20*r*((cy|0)+((q>>1)&1)+8*r*((cz|0)+(q>>2)))
      const wm=m*field.mass[id]
      weight+=wm
      u+=wm*field.u[id];v+=wm*field.v[id];w+=wm*field.w[id]
      grain+=wm*field.grain[id]
      foam+=m*field.bytes[4*id+2]/255
    }
    const norm=taper/Math.max(.001,weight)
    vertices[p+3]=u*norm;vertices[p+4]=-w*norm;vertices[p+5]=v*norm
    vertices[p+6]=taper*foam;vertices[p+7]=grain*norm
    cache[slot]=++count
    return count-1
  }
  layer(0)
  for(let k=0;k<Z-1;k++){
    layer(k+1)
    for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){
      const base=i+j*X+(k&1)*N
      let mask=0
      for(let a=0;a<8;a++){
        row[a]=planes[(base+ofs[a])%(2*N)]
        if(row[a]>0)mask|=1<<a
      }
      if(!mask||mask===255)continue
      const pattern=lookup[mask]
      if(length+pattern.length/2>indices.length){
        const next=new Uint32Array(indices.length*2)
        next.set(indices);indices=next
      }
      for(let s=0;s<pattern.length;s+=2)indices[length++]=vertex(i,j,k,pattern[s],pattern[s+1],base)
    }
  }
  return clean(vertices.subarray(0,count*8),indices.subarray(0,length),r)
}

// Keep connected fingers. Convert disconnected components below two
// cells in diameter into compact droplets with their own velocities.
function clean(vertices,indices,r){
  const n=vertices.length/8,parent=new Int32Array(n).fill(-1)
  function find(i){
    while(parent[i]>=0){
      if(parent[parent[i]]>=0)parent[i]=parent[parent[i]]
      i=parent[i]
    }
    return i
  }
  function join(a,b){
    a=find(a);b=find(b)
    if(a===b)return
    if(parent[a]>parent[b]){const c=a;a=b;b=c}
    parent[a]+=parent[b];parent[b]=a
  }
  for(let i=0;i<indices.length;i+=3){
    join(indices[i],indices[i+1]);join(indices[i],indices[i+2])
  }
  const spans=new Map()
  for(let i=0;i<n;i++){
    const root=find(i)
    if(parent[root]<-1500)continue
    let box=spans.get(root)
    if(!box){box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];spans.set(root,box)}
    for(let d=0;d<3;d++){
      const a=vertices[i*8+d]
      box[d]=Math.min(box[d],a);box[d+3]=Math.max(box[d+3],a)
    }
  }
  const drops=[]
  for(const [root,b] of spans){
    const size=Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2])
    if(size>=2/r)continue
    parent[root]=-2147483648
    drops.push((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,Math.min(.008,size*.14),
      vertices[root*8+3],vertices[root*8+4],vertices[root*8+5],0)
  }
  const remap=new Int32Array(n)
  let nv=0,ni=0
  for(let i=0;i<n;i++){
    if(parent[find(i)]===-2147483648){remap[i]=-1;continue}
    remap[i]=nv
    for(let d=0;d<8;d++)vertices[nv*8+d]=vertices[i*8+d]
    nv++
  }
  for(let i=0;i<indices.length;i+=3){
    if(remap[indices[i]]<0)continue
    for(let d=0;d<3;d++)indices[ni++]=remap[indices[i+d]]
  }
  return {vertices:vertices.subarray(0,nv*8),indices:indices.subarray(0,ni),drops}
}
