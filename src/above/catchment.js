// One texel covers four metres. Each basin occupies one byte of a common
// filtered map. Depth is stored in metres with 3.125 cm precision.
import {relief} from './fields.js'

const N=512
const encode=d=>Math.max(0,Math.min(255,64+32*d))

// Flood inland from tidal outlets. Resolve pits by raising the hydraulic
// head just enough to drain to the lowest visited neighbour. Record the
// spill tree so the reverse traversal can sum rainfall through every fork.
export function drainage(height,width,outlets){
  const count=height.length
  const head=height.slice(), heap=new Int32Array(count), order=new Int32Array(count)
  const parent=new Int32Array(count).fill(-1)
  let size=0,used=0
  function insert(i){
    let k=size++
    while(k){
      const p=(k-1)>>1
      if(head[heap[p]]<=head[i])break
      heap[k]=heap[p]
      k=p
    }
    heap[k]=i
  }
  for(const i of outlets){
    parent[i]=i
    insert(i)
  }
  while(size){
    const i=heap[0],last=heap[--size]
    let k=0
    while(2*k+1<size){
      let j=2*k+1
      if(j+1<size && head[heap[j+1]]<head[heap[j]])j++
      if(head[last]<=head[heap[j]])break
      heap[k]=heap[j]
      k=j
    }
    heap[k]=last
    order[used++]=i
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
      const j=i+y*width+x
      if(i%width+x<0 || i%width+x>=width || j<0 || j>=count || parent[j]>=0)continue
      parent[j]=i
      head[j]=Math.max(height[j],head[i]+(x*y?.00141:.001))
      insert(j)
    }
  }
  const flux=new Float32Array(count).fill(1)
  const rank=new Uint8Array(count).fill(1),highest=new Uint8Array(count)
  while(used){
    const i=order[--used],j=parent[i]
    if(i===j)continue
    flux[j]+=flux[i]
    rank[j]=Math.max(rank[j],rank[i]+Number(highest[j]===rank[i]))
    highest[j]=Math.max(highest[j],rank[i])
  }
  return {flux,rank,parent}
}

function tidal(map,noise){
  const base=203, rows=N-base
  const h=new Float32Array(rows*N)
  const outlets=[49,252,433]
  for(let i=0;i<h.length;i++){
    const x=i%N,y=i>>9,k=4*(base*N+i)
    const distance=Math.min(Math.abs(x-outlets[0]),Math.abs(x-outlets[1]),Math.abs(x-outlets[2]))
    h[i]=.002*y+.004*distance+.0026*noise[k]+.002*noise[k+3]
  }
  let flow
  for(let cycle=0;cycle<3;cycle++){
    flow=drainage(h,N,outlets).flux
    for(let i=0;i<h.length;i++)h[i]-=.018*Math.log(1+flow[i])
  }
  const depth=new Float32Array(N*N).fill(-2)
  for(let i=0;i<h.length;i++){
    if(flow[i]<50)continue
    const scale=Math.sqrt(flow[i])
    const radius=.82+.045*scale
    const reach=Math.ceil(radius*1.6)
    for(let dy=-reach;dy<=reach;dy++)for(let dx=-reach;dx<=reach;dx++){
      if(i%N+dx<0 || i%N+dx>=N)continue
      const j=i+(base+dy)*N+dx
      const u=(dx*dx+dy*dy)/(radius*radius)
      const cut=(.58+.025*scale)*(1-u)-.21
      if(cut>depth[j])depth[j]=cut
    }
  }
  for(let i=0;i<depth.length;i++)map[4*i]=encode(depth[i])
}

export function catchment(){
  const data=new Uint8Array(4*N*N)
  const noise=relief(1874)
  tidal(data,noise)
  fan(data,noise)
  return data
}

// Route a sheet of inflow down a sloping alluvial fan. Each row receives
// both discharge and lateral momentum from the row above. Scour the fast
// threads and deposit sediment where a thread loses carrying capacity.
function fan(map,noise){
  const h=new Float32Array(N*N), flux=h.slice(), momentum=h.slice()
  for(let y=0;y<N;y++){
    const width=105+.23*(N-y)
    for(let x=0;x<N;x++){
      const i=y*N+x
      const u=(x-256)/width
      h[i]=.007*y+.52*u*u+.0037*noise[i*4+1]+.002*noise[i*4+3]
    }
  }
  for(let epoch=0;epoch<7;epoch++){
    flux.fill(0)
    momentum.fill(0)
    for(let x=0;x<N;x++)flux[N*(N-1)+x]=Math.exp(-((x-256)**2)/6820)
    for(let y=N-1;y>0;y--){
      for(let x=5;x<N-5;x++){
        const i=y*N+x,j=i-N,q=flux[i]
        if(q<.00001)continue
        const gradient=h[j-4]-h[j+4]
        const speed=.81*momentum[i]/q+.27*Math.tanh(gradient*5)+.052*(x-256)/175
        const left=.16+Math.min(.86,Math.max(0,-speed))*.65
        const right=.16+Math.min(.86,Math.max(0,speed))*.65
        const centre=1-left-right
        flux[j-1]+=q*left
        flux[j]+=q*centre
        flux[j+1]+=q*right
        momentum[j-1]+=speed*q*left
        momentum[j]+=speed*q*centre
        momentum[j+1]+=speed*q*right
      }
    }
    for(let i=4;i<h.length-4;i++){
      const q=flux[i],local=(flux[i-4]+flux[i+4])*.5
      h[i]+=.046*Math.tanh(.6*local-q)
      const discharge=.41*q+.29*local+.15*(flux[i-2]+flux[i+2])
      const depth=Math.log1p(discharge*3.2)*1.62-.82-Math.max(0,.15-discharge)*6
      const k=i*4+1
      map[k]=Math.max(encode(depth),map[k]*.91)
    }
  }
}
