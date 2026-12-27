import test from 'node:test'
import assert from 'node:assert/strict'
import {limitStrain} from './raft.mjs'
import {impact} from './impact.mjs'
import {filmHistory} from './life.mjs'

test('strain relaxation preserves drift and reduces both chart gradients',()=>{
  const positions=[0,0,0,1,0,0,0,0,1]
  const field=new Float32Array(27)
  for(const start of [3,6]){
    field.set([2,0,0],start)
    field.set([3,0,0],9+start)
    field.set([2,-1,0],18+start)
  }
  const original=field.slice()
  limitStrain(positions,[0,1,2],field)
  assert.deepEqual(field,original)
  for(const k of [3,6])field[9+k]+=6
  limitStrain(positions,[0,1,2],field)
  for(const k of [3,6]){
    assert.ok(Math.abs(field[9+k]-field[k])<1.6)
    assert.ok(Math.abs(field[k]+field[9+k]+field[18+k]-13)<1e-5)
  }
})

test('entrained air fades along a moving trajectory and leaves remote water clear',()=>{
  const step=filmHistory(40)
  const haze=new Float32Array(2)
  let last=1
  for(let i=0;i<24;i++){
    const field=new Float32Array(18)
    field[0]=i?0:10
    step([.01*i,0,0,.7,0,0],field,[1,0],(x,y,z,v)=>v.set([.24,0,0]),haze)
    assert.equal(haze[1],0)
    assert.ok(haze[0]>0&&haze[0]<last)
    last=haze[0]
  }
  assert.ok(last<.03)
})

test('impact spray requires a wet rising face, drains, repeats and stays under 4 mm',()=>{
  const res=20,n=2*res+2
  const scene={metresPerUnit:2,bodies:[{kind:'rock',positions:[0,0,0,.1,0,0,.1,-.05,0],indices:[0,1,2]}]}
  const run=()=>{
    const step=impact(scene,{at:x=>x+.01},res,6138)
    const density=new Uint8Array(n*n*(res+2))
    const speed=(x,y,z,v)=>v.set([0,0,1])
    const frame={density}
    assert.equal(step(frame,speed).drops.length,0)
    for(let i=0;i<density.length;i++)if(Math.floor(i/n)%(res+2)<=9)density[i]=120
    assert.equal(step(frame,(x,y,z,v)=>v.fill(0)).drops.length,0)
    const spray=[]
    for(let i=0;i<12;i++){
      const {drops}=step(frame,speed)
      for(const d of drops){
        assert.ok(d[6]>0&&4*d[6]<.004)
        spray.push([...d])
      }
    }
    assert.ok(spray.length>0)
    density.fill(0)
    let dry
    for(let i=0;i<100;i++)dry=step(frame,speed)
    assert.equal(dry.drops.length,0)
    assert.ok(Math.max(...dry.film)<.05)
    return spray
  }
  assert.deepEqual(run(),run())
})

test('impact fans shed 2–12 mm drops and expire in the absence of water',()=>{
  const res=20,n=2*res+2
  const scene={metresPerUnit:2,bodies:[{kind:'rock',positions:[0,0,0,.1,0,0,.1,-.05,0],indices:[0,1,2]}]}
  const step=impact(scene,{at:x=>x+.01},res,6138,true)
  const density=new Uint8Array(n*n*(res+2))
  const speed=(x,y,z,v)=>v.set([0,0,1])
  for(let i=0;i<density.length;i++)if(Math.floor(i/n)%(res+2)<=9)density[i]=120
  let sheets=0,large=0
  for(let i=0;i<12;i++){
    const {fans,drops,film}=step({density},speed)
    assert.ok(film[0]>0)
    for(const fan of fans){
      assert.equal(fan.length,9)
      assert.ok(fan.every(Number.isFinite))
      assert.ok(fan[5]>0&&fan[7]<=.24)
      sheets++
    }
    for(const d of drops){
      const mm=d[6]*4000
      assert.ok(mm>=2&&mm<=12)
      if(mm>4)large++
    }
  }
  assert.ok(sheets>0&&large>0)
  density.fill(0)
  for(let i=0;i<12;i++)step({density},speed)
  assert.equal(step({density},speed).fans.length,0)
})
