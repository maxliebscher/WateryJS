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
  return data
}
