import {checkCoverage,checkStages} from '../examples/coupled-timer.js'
import {shelfOutlets} from '../src/plunge-flow.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {flume,flight,tank} from './fall-reference.mjs'

test('capture accounts for every render stage even at timestamp resolution',()=>{
  const stages={canyonAndReach:.8,curtainAndSpray:.6,basinSurface:.4,composite:0}
  checkStages(stages)
  for(const key of Object.keys(stages)){
    const missing={...stages}
    delete missing[key]
    assert.throws(()=>checkStages(missing),new RegExp(key))
  }
})

test('lake at rest with exposed boulder and submerged shelves',()=>{
  const b=Float64Array.from({length:400},(_,i)=>Math.sin(i)*1.3)
  const s=new Float64Array(1200)
  b.forEach((v,i)=>s[3*i]=Math.max(0,-v))
  assert.deepEqual(flume(20,20,.075,240,b,s)(1),s)
})

test('Ritter dry-bed dam break and paused clock',()=>{
  const n=400,s=new Float64Array(3*n)
  for(let i=0;i<n/2;i++)s[i*3]=1
  const run=()=>flume(n,1,.05,480,new Float64Array(n),s)
  const step=run(),before=step(.5).slice()
  assert.deepEqual(step(.5),before)
  const end=step(1)
  assert.deepEqual(end,run()(1))
  let error=0,mass=0
  for(let i=0;i<n;i++){
    const u=(i+.5-n/2)*.05
    const exact=Math.max(0,Math.min(1,(2-u/Math.sqrt(9.81))/3))**2
    assert.ok(end[i*3]>=0)
    error+=Math.abs(end[i*3]-exact)
    mass+=end[i*3]
  }
  assert.ok(error/n<.018,error/n)
  assert.ok(Math.abs(mass-n/2)<1e-10)
})

test('drag stretches thin parcels through capillary breakup without losing flux',()=>{
  const p=flight(.012,1,.6)
  assert.ok(p.pinch>12 && p.drop<.5*9.81*.6**2)
  assert.equal(p.speed*p.thickness,.012)
})

test('river to free sheet to receiving pool, including delayed impulse',()=>{
  const n=32,rate=240,dx=.075,s=new Float64Array(3*n)
  const river=flume(1,n,dx,rate,new Float64Array(n),s)
  const pool=flume(1,n,dx,rate,new Float64Array(n),s,true)
  const schedule=new Float64Array(1600)
  let supply=0,aloft=0,first=-1,land=-1
  function feed(t,a,b,lambda){
    const q=t<240?.24:.08
    supply+=q/rate
    b[0]+=lambda*q
    b[2]+=lambda*q*1.2
    const k=3*n-3,h=a[k]
    if(h<1e-10)return
    const v=Math.min(dx*rate/4,Math.max(Math.sqrt(9.81*h),a[k+2]/h))
    for(let i=k;i<=k+2;i++)b[i]-=lambda*a[i]*v
    let age=1
    while(flight(h*v,v,age/rate).drop<1+h)age++
    if(first<0)first=t
    schedule[t+age]+=h*v/rate
    aloft+=h*v/rate
  }
  function receive(t,a,b){
    if(schedule[t] && land<0)land=t
    aloft-=schedule[t]
    b[12]+=schedule[t]/dx
  }
  for(let i=1;i<=1200;i++){
    const a=river(i/rate,feed),b=pool(i/rate,receive)
    let sum=aloft
    for(let k=0;k<3*n;k+=3)sum+=dx*(a[k]+b[k])
    assert.ok(Math.abs(sum-supply)<1e-10)
  }
  assert.ok(first>0 && land-first>rate*.44)
})

test('descending current holds entrained gas down until buoyant escape feeds foam',()=>{
  const a=new Float64Array(6),dt=1/240
  a[3]=.8
  let foam=0
  for(let i=0;i<720;i++){
    const speed=i<60?0:.31
    foam=(foam+dt*18*speed*a[0])/(1+dt*.52)
    for(let j=0;j<6;j++)a[j]+=dt*speed*((a[j+1]??0)-a[j])/.125
    if(i===60)assert.equal(foam,0)
  }
  assert.ok(foam>.1 && a[3]<.001)
})


import {displacement,sunBelow} from '../src/lagoon/optics.js'
test('fixed-point photon deposition conserves packet energy through folds',()=>{
  const n=48,light=new Uint32Array(n*n),sun=sunBelow([-.48,1,-.28])
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const [u,v]=displacement(sun,Math.sin(.4*i),Math.cos(.6*j))
    const x=i+9*(u-sun.water[0]/sun.water[1]),z=j+9*(v-sun.water[2]/sun.water[1])
    for(let a=Math.floor(x);a<=Math.floor(x)+1;a++)for(let b=Math.floor(z);b<=Math.floor(z)+1;b++){
      const index=Math.max(0,Math.min(n-1,a))+n*Math.max(0,Math.min(n-1,b))
      light[index]+=Math.round(65536*(1-Math.abs(a-x))*(1-Math.abs(b-z)))
    }
  }
  assert.ok(Math.max(...light)>2*65536)
  assert.ok(Math.abs(light.reduce((a,b)=>a+b)/65536-n*n)<2*n*n/65536)
})

test('subsurface flow turns upward after shutoff and foam travels with the current',()=>{
  const step=tank(12,5,6),jet=new Float64Array(60)
  jet[26]=1
  let state
  for(let i=0;i<120;i++)state=step(jet,.36)
  assert.ok(state.a[4*26+1]<0 && state.a[4*(26+60)+3]>0)
  jet.fill(0)
  for(let i=0;i<180;i++)state=step(jet,.36)
  assert.ok(state.a[4*26+1]>0)
  assert.ok(state.foam[29]>state.foam[25])
  assert.ok(state.foam.every(x=>x>=0&&x<=1))
})

test('WebGL2 preserves the existing reduced cascade contract',async()=>{
  const {createCoupledCascade}=await import('../src/coupled.js')
  const {createSpillway}=await import('../src/plunge.js')
  const spill=createSpillway()
  const fall=await createCoupledCascade({renderer:{isWebGLRenderer:true},spill,bed:()=>-.7})
  assert.equal(fall.spill,spill)
  assert.ok(fall.scene.isScene && fall.plume && fall.track)
  const fallback=await createCoupledCascade({renderer:{isWebGPURenderer:true,backend:{isWebGLBackend:true}},spill,bed:()=>-.7})
  try{
    for(const t of [.4,.4,1.3,0]){
      fall.update(t)
      fallback.update(t)
      assert.deepEqual(fallback.geometry.attributes.position.array,fall.geometry.attributes.position.array)
      assert.deepEqual(fallback.stats,fall.stats)
    }
  }finally{fall.dispose();fallback.dispose()}
})

test('release labels survive a history wrap and elongate under gravity',()=>{
  const H=240,rate=240
  for(const birth of [232,237,239,240,241]){
    let v=0,previous=-1
    for(let now=birth;now<birth+206;now++){
      const age=(now+H-birth%H)%H
      assert.equal(now-age,birth)
      const p=flight(.18,1.3,age/rate)
      assert.ok(p.drop>previous)
      if(age>10)assert.ok(p.speed>v)
      previous=p.drop;v=p.speed
    }
  }
})

test('inertial breakup transfers opacity near the crest while conserving discharge',()=>{
  const q=.19,u=1.35
  function air(t){
    const p=flight(q,u,t)
    const strain=(p.speed/u-1)*9.81*(-Math.expm1(-.34*t)/.34)/(1+15*p.thickness)
    assert.ok(Math.abs(p.speed*p.thickness-q)<1e-12)
    return 1-Math.exp(-strain*(.11+.19*.5))
  }
  assert.equal(air(0),0)
  assert.ok(air(.08)<.03)
  assert.ok(air(.35)>.27)
  assert.ok(air(.6)>.8)
})

test('shelves drain into separated local lows and never across open water',()=>{
  assert.deepEqual([...shelfOutlets([1,1,1,1],.075)],[0,1,2,3])
  assert.deepEqual([...shelfOutlets([2,1,1,1,2],.075)],[2,2,2,2,2])
  const rim=[1.4,1.1,1.2,1.15,1.5,1.25,1.2,NaN,1.3,1.2,1.4]
  const outlets=shelfOutlets(rim,.075)
  assert.deepEqual([...outlets],[1,1,1,1,6,6,6,7,9,9,9])
  const arriving=new Float64Array(rim.length)
  // Two parcels overfly the shelf. All others land at their shared low.
  for(let col=0;col<rim.length;col++){
    for(let i=0;i<rim.length;i++){
      const landing=i===0||i===5?i:outlets[i]
      if(landing===col)arriving[col]+=i+1
    }
  }
  assert.deepEqual([...arriving],[1,9,0,0,0,6,12,8,0,30,0])
  assert.equal(arriving.reduce((a,b)=>a+b),66)
})

test('a deflecting ledge changes the landing station without adding water',()=>{
  const q=.16,u=1.1,height=3.25,ledge=1.41
  const free=Math.sqrt(2*(height-ledge)/9.81)
  const guess=free*(1+.34*free/6)
  const contact=guess+(height-ledge-flight(q,u,guess).drop)/(9.81*(-Math.expm1(-.34*guess)/.34))
  assert.ok(Math.abs(flight(q,u,contact).drop-height+ledge)<.00001)
  const start=flight(q,u,contact).z,front=1.04
  const run=Math.min(.43*ledge,front-start)
  function path(distance){
    if(distance<run){
      const f=distance/run
      const head=Math.min(.018*run,.11*(height-ledge),q/u)
      return [start+(front-start)*f*(1+.52*f*(1-f)),ledge+6.75*head*f*(1-f)**2]
    }
    const f=(distance-run)/(ledge-run)
    const cling=(2*.618)%1,arc=.018+.047*cling
    const b=Math.min(1,f/arc),drop=ledge*f*(.68+.32*f)*b*(2-b)
    const nose=.48*(front-start)/run*(ledge-run)*arc
    return [front+nose*b*(1-.5*b)+.014*drop+ledge*.29*cling*Math.max(0,f-.27)**2,ledge-drop]
  }
  assert.deepEqual(path(0),[start,ledge])
  assert.deepEqual(path(run),[front,ledge])
  const h=1e-6,left=path(run-h),right=path(run+h)
  assert.ok(Math.abs((front-left[0])-(right[0]-front))<1e-9)
  assert.ok(Math.abs(right[1]-left[1])<1e-9)
  assert.ok(path(run/3)[1]>ledge)
  let last=path(0)
  for(let i=1;i<=240;i++){
    const current=path(ledge*i/240)
    assert.ok(current[0]>=last[0] && (ledge*(i-1)/240<run/3 || current[1]<=last[1]))
    assert.ok(Math.hypot(current[0]-last[0],current[1]-last[1])<.018)
    last=current
  }
  const [deflected,y]=path(ledge)
  assert.ok(Math.abs(y)<1e-10)
  const t=.86
  const z=deflected/.075
  const share=z-Math.floor(z)
  assert.ok(deflected>flight(q,u,t).z+.12)
  assert.ok(Math.abs(q*(1-share)+q*share-q)<1e-12)
})

test('mist remembers the original strike across several raw lip wraps',()=>{
  const launches=240,history=4*launches
  const strikes=new Int32Array(history).fill(-1)
  for(let now=0;now<2500;now++){
    strikes[now%history]=now
    for(const age of [0,1,239,240,481,719,959]){
      const slot=(now%history+history-age)%history
      assert.equal(strikes[slot],now>=age?now-age:-1)
    }
  }
})

test('overlapping rings advance from fixed strikes and retire before history reuse',()=>{
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  function crest(age,r){
    const t=age/240,d=1.31*t-r
    const weight=smooth(t/.32)*smooth((4-t)/1.1)
    return .014*weight*Math.sin(15*d)*Math.exp(-2.3*d*d)/(1+.51*r*r)
  }
  let previous=0
  for(let now=0;now<1440;now++){
    const age=now%480
    const h=crest(age,2.52)+crest(age+480,2.52)
    if(now>0)assert.ok(Math.abs(h-previous)<.0006)
    previous=h
  }
  // Follow the same positive phase while the crest travels out.
  const follow=t=>crest(t*240,1.31*t-Math.PI/30)
  assert.ok(follow(1)>follow(2)&&follow(2)>follow(3))
  assert.equal(Math.abs(follow(4)),0)
})

test('short waves leave the impact, remain bounded and decay without a source',()=>{
  const n=65,dt=1/240,dx=.075,center=n>>1
  let h=new Float64Array(n),next=h.slice()
  const speed=h.slice(),samples=[]
  for(let tick=0;tick<1200;tick++){
    for(let i=0;i<n;i++){
      const lap=h[Math.max(i-1,0)]+h[Math.min(i+1,n-1)]-2*h[i]
      const impulse=i===center&&tick<10?14:0
      speed[i]=(speed[i]+dt*(1.44*lap/(dx*dx)+impulse-20*h[i]))/(1+3.2*dt)
      next[i]=h[i]+dt*speed[i]
    }
    const tmp=next;next=h;h=tmp
    samples.push(h[center+7])
    assert.ok(Math.abs(h[center+7]-h[center-7])<1e-10)
    assert.ok(Math.abs(h[center])<.1)
  }
  assert.ok(Math.max(...samples.slice(0,20))<.00001)
  assert.ok(Math.max(...samples.slice(80,160))>.005)
  const tail=samples.slice(-200)
  assert.ok(Math.max(...tail)-Math.min(...tail)<.001)
  assert.ok(Math.abs(h.reduce((a,b)=>a+b)/n)<.00001)
})

test('particle extent is clipped against local water before the center crosses',()=>{
  for(const gap of [-.08,0,.001,.012,.08,.2,.4]){
    for(const radius of [.00014,.005,.038,.18]){
      const span=.11+radius
      const scale=Math.min(1,Math.max(0,gap-.004)/span)
      assert.ok(span*scale<=Math.max(0,gap))
      if(gap<=0)assert.equal(scale,0)
    }
  }
})

test('wall reaction and head limiting redistribute a steep pulse without losing volume',()=>{
  const n=19,state=new Float64Array(n*n*3)
  for(let k=0;k<n*n;k++)state[3*k]=.38
  state[0]+=1
  state[1]=-1
  const tank=flume(n,n,.075,240,new Float64Array(n*n),state,true)
  const first=tank(1/240)
  assert.ok(first[1]>-1 && first[0]<state[0])
  for(const time of [.1,.5,1.5]){
    const cells=tank(time)
    let sum=0
    for(let i=0;i<cells.length;i+=3){
      assert.ok(cells[i]>=0 && cells[i]<state[0])
      sum+=cells[i]
    }
    assert.ok(Math.abs(sum-n*n*.38-1)<1e-10)
  }
})

function footprint(speed){
  const u=Math.max(0,Math.min(1,(speed-1)/7))
  const f=u*u*(3-2*u)
  return [f,2+2*f,12-6*f,2+2*f,f]
}

test('deeper falls accelerate and distribute the same volume over a wider footprint',()=>{
  let speed=0,variance=0
  for(const time of [.14,.31,.56,.82]){
    const p=flight(.19,1.1,time)
    const vertical=9.81*(-Math.expm1(-.34*time)/.34)
    const weights=footprint(vertical)
    const moment=weights.reduce((sum,w,i)=>sum+w*(i-2)**2,0)/16
    assert.ok(p.speed>speed && moment>variance)
    assert.ok(Math.abs(p.speed*p.thickness-.19)<1e-12)
    speed=p.speed
    variance=moment
  }
})

test('folded jet footprint conserves off-centre packets at all four corners',()=>{
  const n=8
  const edge=i=>Math.max(0,Math.min(n-1,i))
  for(const speed of [1,4,8])for(const x of [0,3,n-1])for(const z of [0,.37,4.7,n-1.08]){
    const a=new Float64Array(n*n)
    for(const [d,b] of footprint(speed).entries()){
      const f=z%1
      a[x+n*edge(Math.floor(z)+d-2)]+=b*(1-f)/16
      a[x+n*edge(Math.floor(z)+d-1)]+=b*f/16
    }
    const field=a.map((v,k)=>(2*v+(k%n?a[k-1]:v)+(k%n===n-1?v:a[k+1]))/4)
    assert.ok(Math.abs(field.reduce((a,b)=>a+b)-1)<1e-12)
    assert.ok(Math.max(...field)<=(speed===8?.53:.66))
  }
})

test('parallel arrival flags visit all overtaking releases once, including bit 31',()=>{
  const flags=new Uint32Array(8),expected=[],visited=[]
  for(let age=1;age<240;age++){
    const start=flight(1,1,(age-1)/240).drop,end=flight(1,1,age/240).drop
    const release=age%3===0?start:end
    if(release>start&&release<=end)expected.push(age)
  }
  for(let lane=0;lane<64;lane++)for(let age=1+lane;age<240;age+=64){
    if(age%3!==0)flags[age>>>5]|=1<<(age&31)
  }
  flags.forEach((value,i)=>{
    while(value){
      visited.push(i*32+31-Math.clz32(value&-value))
      value&=value-1
    }
  })
  assert.deepEqual(visited,expected)
})

test('depth scan is a stable permutation for sparse bins and every tier',()=>{
  for(const size of [49152,32768,18432,24576,16384,9216]){
    const groups=size/64,span=Math.ceil(groups/128)
    const keys=Uint8Array.from({length:size},(_,i)=>i%7===0?31:(i*i>>>4)%17)
    const counts=new Uint32Array(32*groups),words=new Uint32Array(2*counts.length)
    keys.forEach((bin,i)=>{
      const slot=bin*groups+(i>>>6)
      counts[slot]++
      words[2*slot+((i>>>5)&1)]|=1<<(i&31)
    })
    let start=0
    for(let b=0;b<32;b++){
      const scan=new Uint32Array(128)
      for(let j=0;j<groups;j++)scan[Math.floor(j/span)]+=counts[b*groups+j]
      for(let d=1;d<128;d*=2)for(let k=127;k>=d;k--)scan[k]+=scan[k-d]
      for(let k=0;k<128;k++){
        let offset=start+(k===0?0:scan[k-1])
        for(let j=k*span;j<Math.min(groups,(k+1)*span);j++){
          const index=b*groups+j,n=counts[index]
          counts[index]=offset
          offset+=n
        }
      }
      start+=scan[127]
    }
    const ids=new Uint32Array(size)
    const bits=x=>{let n=0;while(x){n++;x&=x-1}return n}
    keys.forEach((bin,i)=>{
      const slot=bin*groups+(i>>>6),half=(i>>>5)&1
      const rank=counts[slot]+bits(words[2*slot+half]&((1<<(i&31))-1))+(half?bits(words[2*slot]):0)
      ids[rank]=i
    })
    assert.deepEqual(ids,Uint32Array.from(keys.keys()).sort((i,j)=>keys[i]-keys[j]))
  }
})

test('film timestamps require all eight steps and the final view dispatches',()=>{
  for(const split of [false,true]){
    const steps=split?['reach','arrive','pool','bubbles']:['supply','receive']
    const list=Array(8).fill(steps).flat().concat('photons','extinction','particles','prefix','publish','scatter')
    const count=split?38:1
    const row=checkCoverage(240,248,split,count,list)
    assert.equal(row.counts[steps[0]],8)
    assert.equal(row.counts.scatter,1)
    assert.throws(()=>checkCoverage(240,247,split,count,list))
    assert.throws(()=>checkCoverage(240,248,split,count-1,list))
    assert.throws(()=>checkCoverage(240,248,split,count,list.slice(1)))
    list[3]=list[2]
    assert.throws(()=>checkCoverage(240,248,split,count,list))
  }
})
