import test from 'node:test'
import assert from 'node:assert/strict'
import {flume,flight} from './fall-reference.mjs'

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
