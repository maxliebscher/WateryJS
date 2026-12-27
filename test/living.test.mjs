import test from 'node:test'
import assert from 'node:assert/strict'
import { advectFilm } from '../src/living/film.js'
import { runoff } from '../src/living/foam.js'

test('film characteristics preserve area and leave the boundary anchored', () => {
  const h=.00001, base=new Float64Array([.48,.46,.48+h,.46,.48,.46+h,0,.4,1,.62])
  const uv=base.slice()
  advectFilm(uv,base,6)
  assert.deepEqual(uv.slice(6),base.slice(6))
  assert.ok(Math.abs(uv[0]-base[0])>.01)
  const area=(uv[2]-uv[0])*(uv[5]-uv[1])-(uv[4]-uv[0])*(uv[3]-uv[1])
  assert.ok(Math.abs(area/(h*h)-1)<.001)
  advectFilm(uv,base,0)
  assert.deepEqual(uv,base)
})

test('runoff drains open boundaries without wrapping between rows', () => {
  const state=runoff(new Float32Array(25),5)
  state.water[9]=1
  state.step(.03)
  assert.equal(state.water[10],0)
  assert.ok(state.water[8]>0)
  assert.ok(state.water.reduce((a,b)=>a+b)<1)
  assert.ok(state.water.every(x=>x>=0))
})

test('a hollow stays wet, evaporates and retains a mineral trace', () => {
  const h=new Float32Array(25).fill(.1)
  h[12]=0
  const state=runoff(h,5)
  state.wash(.04)
  for(let i=0;i<60;i++) state.step(1/60)
  assert.ok(state.water[12]>.03)
  assert.equal(state.wet[12],1)
  for(let i=0;i<900;i++) state.step(1/60)
  assert.equal(state.water[12],0)
  assert.equal(state.wet[12],0)
  assert.ok(state.salt[12]>0)
  state.wash(.06)
  state.step(.01)
  assert.equal(state.salt[12],0)
})
