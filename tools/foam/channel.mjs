// Development only. GeoloJS returns closed, indexed solids in Y-up space.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const [repo,out='public/channel.wgm']=process.argv.slice(2)
const {piece,formation}=await import(pathToFileURL(resolve(repo,'src/index.js')))
const art=JSON.parse(readFileSync(new URL('../../public/channel.json',import.meta.url)))
const bodies=[]
const [ax,az,width,height,form,turn,toe]=[-.15,1.12,2.19,1.16,'seaArch',.19,.13]
function block(x,y,z,w,h,d,angle,kind='slab'){
  const arch=kind==='arch'
  const {positions:p,indices}=arch?formation({kind,form,seed:73,lod:'near',rock:'sandstone'}):
    piece({kind,rock:'sandstone',segments:16,weathering:.38,transport:.08,age:.5,seed:150+bodies.length,size:[w,h,d]})
  for(let j=0;j<3;j++){
    let lo=Infinity,hi=-Infinity
    for(let i=j;i<p.length;i+=3){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i])}
    for(let i=j;i<p.length;i+=3)p[i]=((p[i]-lo)/(hi-lo)-.5)*[w,h,d][j]
  }
  for(let i=0;i<p.length;i+=3){
    const u=p[i],v=p[i+1],s=p[i+2]
    const a=x+Math.cos(angle)*u+Math.sin(angle)*s,c=z-Math.sin(angle)*u+Math.cos(angle)*s
    const b=y+v+.057*a+.013*Math.sin(6*c+2*a)
    const cut=.009*Math.pow(.5+.5*Math.cos((b-.057*a)*73+2*c),4)
    p[i]=a-cut*u/w
    p[i+1]=b
    p[i+2]=c-cut*s/d
  }
  bodies.push({kind:arch?'rock':'ledge',positions:Array.from(p,v=>+v.toFixed(5)),indices:Array.from(indices)})
}
block(ax,height/2-.17,az,width,height,.48,turn,'arch')
const side=Math.sign(toe)
block(.79*side,.02,.32,.71,.83,1.41,.07)
block(.65*side,-.06,.33,.79,.49,1.12,-.09)
block(toe+.29*side,-.131,.401,.67,.39,.69,-.22)
block(toe+.26*side,-.173,.19,.54,.31,.51,.08)
block(-.81*side,-.018,.46,.74,.72,1.05,-.13)
block(-.63*side,-.125,.16,.58,.41,.76,.31)
block(-.46*side,-.144,-.15,.42,.33,.43,.14,'talus')
const n=80,positions=[],indices=[]
for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=i*2.4/n-1.2,z=j*2.4/n-.7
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
const data=gzipSync(JSON.stringify({version:1,metresPerUnit:2,art,swell:{period:96,force:6.9,axis:ax},bodies}),{level:9})
writeFileSync(out,data)
console.log(data.length,'bytes',bodies.reduce((n,b)=>n+b.indices.length/3,0),'triangles')
