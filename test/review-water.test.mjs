import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3, Vector4 } from 'three'
import { createWater, createWaterWeather, createWaterUniforms, syncWaterUniforms } from '../src/index.js'
import { createWakeField } from '../src/wake-field.js'
import { createSkiffWater, createWaves, createHullForm, createWake } from '../src/skiff/index.js'
import { landSamples } from '../demo/skiff/terrain.js'

const text = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
function glRenderer() {
  return { isWebGLRenderer: true, autoClear: true, shadowMap: {}, capabilities: {}, extensions: { has: () => true },
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, setRenderTarget() {},
    getDrawingBufferSize: v => v.set(64, 64), getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {},
    render() {}, clear() {} }
}
const make = options => createWater({ renderer: glRenderer(), backend: 'cpu', ...options })

test('asking for another time does not rewind the weather the water runs', async () => {
  const field = createWaterWeather(), advance = field.advance, asked = []
  field.advance = seconds => { asked.push(seconds); return advance(seconds) }
  const water = await make({ weatherField: field, wind: .8, waves: 1, crossing: .2 })
  water.heightAt(0, 0, 2)
  assert.deepEqual(asked, [2], 'before the first drawing a query runs the weather')
  water.advance(10)
  asked.length = 0
  water.heightAt(0, 0, 3)
  water.columnAt(0, -.1, 0, 3)
  water.sunlight(0, -.1, 0, {}, 3)
  assert.deepEqual(asked, [])
  water.dispose()
})

test('a weather seek carries the gusts as far as playing does', () => {
  const state = { wind: .8, direction: .4, gust: 1 }
  const played = createWaterWeather(), sought = createWaterWeather()
  played.set(state)
  sought.set(state)
  for (let i = 0; i <= 600; i++) played.advance(i / 20)
  sought.advance(30)
  const a = {}, b = {}
  let worst = 0
  for (let x = -6; x <= 6; x += 2) for (let z = -6; z <= 6; z += 2) {
    played.sample(x, z, a)
    sought.sample(x, z, b)
    for (const key of Object.keys(a)) if (typeof a[key] === 'number') worst = Math.max(worst, Math.abs(a[key] - b[key]))
  }
  assert.ok(worst < .05, 'difference ' + worst)
})

test('CPU waves and sunlight follow the world origin of the water', async () => {
  const settings = { wind: .8, waves: 1, current: [0, 0], crossing: .2 }
  const moved = await make({ ...settings, originXZ: [137, -41] }), world = await make(settings)
  assert.notEqual(world.heightAt(1.3, -2.1, 4), 0)
  for (const [x, z] of [[0, 0], [1.3, -2.1], [-3, .7]]) {
    assert.ok(Math.abs(moved.heightAt(x, z, 4) - world.heightAt(x + 137, z - 41, 4)) < 1e-9)
    const a = moved.sunlight(x, -.3, z, {}, 4), b = world.sunlight(x + 137, -.3, z - 41, {}, 4)
    assert.ok(Math.abs(a.entryX + 137 - b.entryX) < 1e-6 && Math.abs(a.entryZ - 41 - b.entryZ) < 1e-6)
  }
  moved.dispose()
  world.dispose()
})

test('sunlight fills its records without building new ones', async () => {
  const water = await make({ wind: .8 }), out = {}
  water.sunlight(0, -.3, 0, out, 1)
  const assign = Object.assign
  let calls = 0
  Object.assign = (...args) => { calls++; return assign(...args) }
  try { water.sunlight(0, -.3, 0, out, 1.1) } finally { Object.assign = assign }
  assert.equal(calls, 0)
  water.dispose()
})

test('a compile that fails still releases its stand-in material', () => {
  assert.match(text('src/water.js'), /try \{ await compileAhead\([^\n]*plain\) \}\s*finally \{ plain\.dispose\(\) \}/)
})

test('the stream gate scales the vortices also in the wave surface', () => {
  assert.match(text('src/water.js'), /v\.x=vx\+\(v\.x-vx\)\*cfg\.stream/)
})

test('contact currents keep their code while the stream is gated or still', () => {
  let refs
  const native = { createWakePass(r) { refs = r; return new MeshBasicMaterial() } }
  const field = { minX: -1, minZ: -1, maxX: 1, maxZ: 1, width: 16, height: 16, range: 2 }
  const make = flow => createWakeField(native, {}, { value: null }, field, null, { current: [0, 0], flow, bank: null })
  const still = make(0)
  assert.ok(Number.isFinite(refs.wkFlow.value.w))
  still.dispose?.()
  const wake = make(1)
  wake.project(glRenderer(), null, 1, 1, .5)
  assert.ok(Math.abs(refs.wkTouch.value.z - 1 / (255 * field.range * .5 / 127)) < 1e-9)
  wake.project(glRenderer(), null, 1, 1, 0)
  assert.equal(refs.wkTouch.value.z, 0)
})

test('directions given as a Vector3 are read in x and z', () => {
  const uniforms = createWaterUniforms()
  syncWaterUniforms(uniforms, { windDir: new Vector3(0, 0, 1), flowDir: new Vector3(0, 0, -1) })
  assert.deepEqual([uniforms.uWindDir.value.x, uniforms.uWindDir.value.y], [0, 1])
  assert.equal(uniforms.uFlowDir.value.y, -1)
})

test('rain rings and breaker foam join up where the wave clock wraps', () => {
  const pass = text('src/pass.js')
  // 100 s of clock hold 183 epochs of one rain layer and 224 of the other.
  assert.match(pass, /t\*2\.24,width,vec2\(106\.\/224\.,164\.\/224\.\)/)
  assert.match(pass, /later-=128\.\*floor\(later\/128\.\);/)
  for (const step of [106 / 224, 164 / 224]) assert.ok(Math.abs(224 * step - Math.round(224 * step)) < 1e-9)
})

const sky = {
  sun: [.13, .239, -.96], sunColour: [1, .85, .62], intensity: 4.1, glow: 1.5,
  zenith: [.062, .15, .29], horizon: [.35,.53,.70], ambient: [.19,.25,.31], foamAmbient: 1.18,
  fog: [.275,.42,.56], density: .0047
}
// Emerald-olive fresh water: strong red and strong blue (dissolved organics)
// absorption per metre, a weak green-biased scattering for the deep channel.
const optics = { absorb: [.378,.208,.346], scatter: [.0048,.017,.011], caustics: .84, refraction: .095 }

async function skiff() {
  const renderer = glRenderer()
  return createSkiffWater({ renderer, waves: createWaves({ seed: 1 }), hull: createHullForm(), wake: createWake({ seed: 1, calm: true }),
    land: landSamples({ width: 16, height: 16 }), optics, sky, mirror: 0 })
}

test('the skiff water centres on the camera wherever its parent carries it', async () => {
  const water = await skiff(), scene = new Scene(), boat = new PerspectiveCamera(), camera = new PerspectiveCamera()
  boat.position.set(40, 2, -20)
  boat.add(camera)
  boat.updateMatrixWorld()
  water.render(scene, camera, 0)
  assert.ok(Math.abs(water.uniforms.uGrid.x - 40) < .2 && Math.abs(water.uniforms.uGrid.y + 20) < .2)
  water.dispose()
})

test('the skiff water moves to the scene that is drawn', async () => {
  const water = await skiff(), first = new Scene(), second = new Scene(), camera = new PerspectiveCamera()
  camera.position.y = 2
  water.render(first, camera, 0)
  water.render(second, camera, .1)
  assert.ok(water.mesh.parent === second, 'the water stayed in the first scene')
  water.dispose()
})
