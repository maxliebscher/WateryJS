import test from 'node:test'
import assert from 'node:assert/strict'
import {plan} from '../tools/film/render.mjs'

test('film render reuses the stable exports by default',()=>{
  const {steps,impact}=plan([])
  assert.equal(steps.length,1)
  assert.equal(impact,'.barrel-cache/impact16-stable')
  assert.deepEqual(steps[0].slice(-6),['.barrel-cache/film15','tube','50','50','.barrel-cache/png17/tube','96'])
})
test('film build keeps full simulation history for short shots',()=>{
  const args=['headland','52','57','8']
  const {steps}=plan([...args,'build'])
  assert.deepEqual(steps.slice(1),plan([...args,'export']).steps)
  assert.deepEqual(steps[0].slice(-4),['14','6138','80','16'])
  assert.deepEqual(steps[2].slice(-2),['32','79'])
  assert.deepEqual(steps[3].slice(-3),['32','79','8000000'])
  for(const invalid of [['bad'],['tube','56','52'],['tube','80'],[...args,'bad']])
    assert.throws(()=>plan(invalid))
})
