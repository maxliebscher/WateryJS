import test from 'node:test'
import assert from 'node:assert/strict'
import {filmHistory} from '../tools/foam/film/life.mjs'
import {charts} from '../tools/foam/film/raft.mjs'

const drift=(x,y,z,v)=>{v[0]=.24;v[1]=-.12;v[2]=.048}
const parcel=i=>Float32Array.of(i*.01,i*.002,i*.005)
function sample(density,age){
  const field=new Float32Array(9)
  field[0]=density
  field[1]=age
  field[2]=1
  return field
}

test('drifting film takes at least one second to build and cannot flash on a density spike',()=>{
  const step=filmHistory(40)
  step(parcel(0),sample(0,0),[0],drift)
  for(let i=1;i<=24;i++){
    const field=sample(40,i/144)
    const alpha=step(parcel(i),field,[1],drift)[0]
    assert.ok(Math.abs(alpha-i/24)<1e-6)
    assert.ok(field[0]<=.36*i+1e-5)
  }
  for(let i=25;i<=28;i++){
    const field=sample(.01,1)
    const alpha=step(parcel(i),field,[0],drift)[0]
    assert.ok(field[1]<=i/144+1e-6)
    assert.ok(alpha>.95)
  }
})

test('old samples cannot restart a disconnected island after pre-roll',()=>{
  const step=filmHistory(20)
  assert.equal(step(parcel(0),sample(10,.5),[0],drift)[0],1)
  const field=sample(10,.5)
  assert.equal(step(parcel(25),field,[0],drift)[0],0)
  assert.equal(field[0],0)
})

test('air is aged over six seconds and only the youngest samples authorise growth',()=>{
  const transport=charts(12)
  const net={vertices:1,position:new Float32Array(3),normal:[0,1,0]}
  for(const time of [.5,1,3,5]){
    const source=new Uint8Array(1)
    const field=transport.fields({frame:0,res:16},net,[0,0,0,.001,0,0,0,time,0],1,source)
    assert.ok(Math.abs(field[1]-time/6)<1e-6)
    assert.equal(source[0],+(time<1))
  }
})
