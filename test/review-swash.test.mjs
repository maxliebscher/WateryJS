import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene } from 'three'
import { createSwashWater, createSwashSimulation, createSwash, createWaveTrain } from '../src/swash/index.js'
import { createOffshore } from '../src/swash/waves.js'
import { createBeach } from '../src/swash/beach.js'
import { body } from '../src/swash/shader.js'
import { readFileSync } from 'node:fs'

const seed = 6138
function glRenderer() {
  return { isWebGLRenderer: true, autoClear: true, capabilities: {}, extensions: { has: () => true },
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, setRenderTarget() {},
    getDrawingBufferSize: v => v.set(64, 64), getSize: v => v.set(64, 64), render() {}, clear() {} }
}
async function water(options = {}, renderer = glRenderer()) {
  const beach = createBeach({ seed }), train = createWaveTrain({ seed, anchor: 6, depth: .4 })
  const swash = createSwash({ beach, waves: train, cell: .14, rate: 60 })
  const offshore = createOffshore({ train, profile: z => beach.profileAt(0, z) - beach.level, edge: swash.minZ })
  return createSwashWater({ renderer, swash, offshore, ...options })
}

test('unused stone slots of the swash shader have no radius', async () => {
  const w = await water()
  assert.equal(w.material.uniforms.swStone5.value.w, 0)
  w.dispose()
})

test('a rejected change leaves the swash water as it was', async () => {
  const w = await water(), before = w.material.uniforms.swWater.value.x
  assert.throws(() => w.set({ turbidity: before + 1, foam: NaN }), RangeError)
  w.set({})
  assert.equal(w.material.uniforms.swWater.value.x, before)
  w.dispose()
  await assert.rejects(water({ turbidity: NaN }), RangeError)
})

test('swash water refuses a logarithmic depth buffer and knows a reversed one', async () => {
  await assert.rejects(water({}, { ...glRenderer(), capabilities: { logarithmicDepthBuffer: true } }), RangeError)
  const renderer = { ...glRenderer(), capabilities: { reversedDepthBuffer: true } }
  const w = await water({}, renderer), camera = new PerspectiveCamera()
  camera.position.set(0, 2, 5)
  w.render(new Scene(), camera, 1)
  assert.equal(w.material.uniforms.swFarGrid.value.z, 1)
  assert.match(body, /if\(swFarGrid\.z>\.5\)\{d=1\.-d;\}/)
  assert.equal(body.match(/read_swDepth\(/g).length, 1)
  w.dispose()
})

test('a splash that was taken away while preparing stays away', async () => {
  const w = await water(), object = new Scene()
  let ready
  const late = w.setSplash({ prepare: () => new Promise(resolve => { ready = resolve }) })
  await w.setSplash(null)
  ready(object)
  await late
  assert.ok(object.parent === null, 'the splash was added to the picture')
  w.dispose()
})

test('the CPU swash can be disposed like the GPU one', async () => {
  const sim = await createSwashSimulation({ backend: 'cpu', beach: createBeach({ seed }), waves: createWaveTrain({ seed }), cell: .14 })
  assert.equal(sim.disposed, false)
  sim.dispose()
  assert.equal(sim.disposed, true)
})

test('waves arrive far from the middle of a slanted train', () => {
  const train = createWaveTrain({ seed: 3, angle: .5, period: 4, jitter: .5 })
  for (const x of [-60, 60]) {
    let top = 0
    for (let t = 80; t < 120; t += .05) top = Math.max(top, train.elevation(x, t))
    assert.ok(top > .05, 'highest water at ' + x + ' m: ' + top)
  }
})

test('the swash picture gates its added layers and samples the offshore image at its centres', () => {
  assert.match(body, /farR\*=swWater\.z;/)
  assert.match(body, /\*min\(1\.,swWater\.y\);/)
  assert.match(body, /caustic\+=lines\*min\(1\.,swWater\.w\)/)
  assert.match(body, /read_swFarWave\(at,0\.\)/)
})

test('dry cells borrow their material without building a function each', () => {
  const solver = readFileSync(new URL('../src/swash/solver.js', import.meta.url), 'utf8')
  assert.doesNotMatch(solver, /const from = A =>/)
})
