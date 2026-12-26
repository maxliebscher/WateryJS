// Development only. Load the generator from a separate checkout.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const [repo,out='public/cove.wgm',detail='24']=process.argv.slice(2)
if(!repo)throw Error('Pass the GeoloJS checkout, output path and optional segments')
const {piece}=await import(pathToFileURL(resolve(repo,'src/index.js')))
const bodies=[]
const segments=Number(detail)
for(const [x,y,z,w,h,d] of [
  [-.52,.012,.42,.82,.86,.65],[.54,-.055,.46,.80,.77,.71],
  [-.84,-.14,.91,.47,.59,.63],[.91,-.14,.99,.47,.52,.65],
  [-.24,-.18,-.21,.53,.58,.41],[.57,-.1,-.12,.64,.65,.36],
  [0,.02,-.48,2.54,1.08,.46]
]){
  const ledge=w>2
  const {positions:p,indices}=piece({kind:ledge?'slab':'boulder',rock:'basalt',
    segments,weathering:.76,transport:.68,age:.89,seed:6721+bodies.length,size:[w,h,d]})
  for(let j=0;j<3;j++){
    let lo=Infinity,hi=-Infinity
    for(let i=j;i<p.length;i+=3){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i])}
    for(let i=j;i<p.length;i+=3)p[i]=((p[i]-lo)/(hi-lo)-.5)*[w,h,d][j]+[x,y,z][j]
  }
  for(let i=0;i<p.length;i+=3){
    const a=p[i],b=p[i+1],c=p[i+2]
    const layer=b+.12*a+.015*Math.sin(10*c+3*a)
    const cut=Math.exp(-90*Math.abs(a-.34*b+.07*Math.sin(6*b)+.48))
    const wear=.019*cut+(ledge?.033:.009)*Math.pow(.5+.5*Math.cos(53*layer),5)
    p[i+2]-=wear*(c-z)/d*2
    p[i]-=wear*(a-x)/w
  }
  bodies.push({kind:ledge?'ledge':'rock',positions:Array.from(p,v=>+v.toFixed(5)),indices:Array.from(indices)})
}
// Closed sand bed with a shallow scoured channel.
const n=40,positions=[],indices=[]
for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=i*.06-1.2,z=j*.06-.7
  positions.push(x,+(-.248-.073*Math.exp(-13*x*x)+.018*Math.cos(11*z+4*x)).toFixed(5),z)
  const k=i+j*(n+1)
  if(i&&j)indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
}
const ring=[]
for(let i=0;i<n;i++)ring.push(i)
for(let i=0;i<n;i++)ring.push(n+i*(n+1))
for(let i=0;i<n;i++)ring.push((n+1)**2-1-i)
for(let i=0;i<n;i++)ring.push((n-i)*(n+1))
const base=positions.length/3
positions.push(0,-.55,.5)
for(const k of ring)positions.push(positions[3*k],-.55,positions[3*k+2])
for(let i=0;i<ring.length;i++){
  const j=(i+1)%ring.length,a=base+i+1,b=base+j+1
  indices.push(ring[i],ring[j],a,a,ring[j],b,base,a,b)
}
bodies.push({kind:'bed',positions,indices})
const data=gzipSync(JSON.stringify({version:1,bodies}),{level:9})
writeFileSync(out,data)
console.log(data.length,'bytes',bodies.reduce((n,b)=>n+b.indices.length/3,0),'triangles')
