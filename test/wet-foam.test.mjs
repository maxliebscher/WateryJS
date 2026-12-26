import test from 'node:test'
import assert from 'node:assert/strict'
import {createWetFoam} from 'wateryjs/wet-foam'
import {source,sample} from '../examples/inlet.js'

function release(s,t,p){
  p.x=s
  p.z=0
}
function pulse(x,z,t,f){
  f.air=t===0?10:0
  f.u=t===0?0:.2
  f.v=0
  f.nx=0
  f.nz=1
  f.distance=z
}

for(const quality of ['film','realtime']){
  test(quality+' replays fixed ticks and reuses buffers',()=>{
    const options={quality,source:release,sample:pulse,seed:7,capacity:128}
    const a=createWetFoam(options),b=createWetFoam(options)
    const storage=a.x
    a.advance(.02)
    const centre=()=>a.x.reduce((s,x)=>s+x,0)/a.count
    const initial=centre()
    a.advance(.8)
    for(let i=1;i<=20;i++)b.advance(i/25)
    assert.equal(a.count,128)
    assert.deepEqual(a.x,b.x)
    a.advance(.04)
    a.advance(.8)
    assert.deepEqual(a.z,b.z)
    assert.equal(a.x,storage)
    assert.ok(a.z.every(z=>z>=0))
    assert.ok(Math.abs(centre()-initial-.124)<.008)
    a.advance(6)
    assert.ok(a.life.every(x=>x===0))
  })
}
test('quiet water cannot generate foam',()=>{
  const foam=createWetFoam({source:release,sample(x,z,t,f){f.air=.025}})
  foam.advance(1)
  assert.equal(foam.count,0)
  assert.throws(()=>foam.advance(NaN),RangeError)
  assert.throws(()=>createWetFoam({source,sample,cohesion:-1}),RangeError)
})
test('parcels persist through backwash and separate with the current',()=>{
  const foam=createWetFoam({source,sample,seed:6138})
  foam.advance(3)
  const before=foam.z.slice(),ids=foam.key.slice()
  let survivors=0,drift=0
  foam.advance(4.76)
  for(let i=0;i<foam.count;i++){
    if(!foam.life[i]||foam.key[i]!==ids[i])continue
    survivors++
    drift+=Math.abs(foam.z[i]-before[i])
  }
  assert.ok(survivors>500)
  assert.ok(drift/survivors>.05)
})

test('only live neighbours span a film and zero air disables release',()=>{
  const foam=createWetFoam({source:release,sample:pulse})
  foam.advance(.1)
  assert.ok(foam.linkCount>0)
  for(let i=0;i<foam.linkCount;i++)assert.ok(foam.life[foam.links[i]]>0)
  foam.advance(0)
  assert.equal(foam.linkCount,0)
  const quiet=createWetFoam({source:release,sample:pulse,maxAirFraction:0})
  quiet.advance(.1)
  assert.equal(quiet.count,0)
})
