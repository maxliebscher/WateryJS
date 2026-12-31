import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DepthTexture, Matrix4, PerspectiveCamera, Scene } from 'three'
import { createHullForm } from '../src/skiff/hull.js'
import { selfWaveShader } from '../src/skiff/craft.js'
import { createContactField } from '../src/offshore/contact-field.js'
import { createOpenSea, createOcean, createOceanSpectrum } from '../src/offshore/index.js'
import { foamRunup } from '../src/offshore/spectrum.js'
import { createRunout, createSurfZone, createShoreMemory } from '../src/index.js'
import { createSWERippleField, createWaterAudioBus } from '../src/sota-water.js'
import { createWaterSpray } from '../src/spray.js'
import { createSplash, createSurfSplash } from '../src/splash.js'
import { createSurfZone as surfZone } from '../src/surf-zone.js'

const text = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
function glRenderer() {
  const state = { target: null, face: 0, mip: 0, calls: [] }
  return { state, isWebGLRenderer: true, autoClear: true, shadowMap: {}, extensions: { has: () => true },
    getRenderTarget: () => state.target, getActiveCubeFace: () => state.face, getActiveMipmapLevel: () => state.mip,
    setRenderTarget(...args) { state.calls.push(args) }, getDrawingBufferSize: v => v.set(64, 64), getClearAlpha: () => 1,
    getClearColor: c => c, setClearColor() {}, render() {}, clear() {} }
}

test('hull shader code writes floats where numbers come out whole', () => {
  const hull = createHullForm({ length: 4, beam: 2, depth: 1, draft: .25 })
  for (const code of [hull.shader(), selfWaveShader(hull)]) assert.doesNotMatch(code, /[=(+\-*/] ?\d+(?![\w.])/)
})

test('a contact field stays stable over steps longer than half a cell', () => {
  const field = createContactField({ cell: .2, speed: 3 })
  field.splat(0, 0, .2)
  const top = () => field.h.reduce((a, v) => Math.max(a, Math.abs(v)), 0), peak = top()
  for (let i = 0; i < 40; i++) field.advance(.1)
  assert.ok(peak > 0 && top() < peak, peak + ' -> ' + top())
})

test('nothing stays on the outer row and column of a contact field', () => {
  const field = createContactField({ minX: -2, minZ: -2, width: 4, depth: 4, cell: .5, flow: [2, 0], diffusion: 0 })
  let left = 0
  for (let i = 0; i < 30; i++) {
    if (i < 10) field.splat(.5, 0, .1, 1)
    field.advance(.1)
    for (let k = 0; k < field.foam.length; k++) {
      const x = k % field.columns, z = Math.floor(k / field.columns)
      if (!x || !z || x === field.columns - 1 || z === field.rows - 1) left = Math.max(left, Math.abs(field.foam[k]), Math.abs(field.h[k]))
    }
  }
  assert.equal(left, 0)
})

test('an open sea accepts a physics grid finer than its spectrum', async () => {
  const sea = await createOpenSea({ renderer: glRenderer(), physicsGrid: 128 })
  sea.dispose()
})

test('a sea capture gives the host back its cube face and mip level', async () => {
  const renderer = glRenderer(), sea = await createOpenSea({ renderer, scene: true })
  const host = new Scene(), camera = new PerspectiveCamera()
  Object.assign(renderer.state, { target: { width: 32, height: 32 }, face: 3, mip: 1 })
  sea.capture(host, camera)
  assert.deepEqual(renderer.state.calls.at(-1), [renderer.state.target, 3, 1])
  sea.dispose()
})

function oceanField() {
  const probes = []
  return { probes, columns: 2, rows: 2, cell: 1, range: .5, bytes: 16, pack() {},
    rect: (out = []) => Object.assign(out, [-10, -10, .05, .05]),
    sample(x, z, out) { probes.push([x, z]); out.h = 0; return out } }
}
const oceanCamera = () => ({ matrixWorld: new Matrix4(), updateMatrixWorld() {} })
const plan = { half: 15, beam: 6, startX: 3, fullness: 2.2, stern: 4, halfBreadth: () => 3 }
const grid = { fine: 1, step: 1, growth: 1, extent: 2 }

test('spectral foam runs through the time a jump skipped', async () => {
  const spectrum = createOceanSpectrum({ n: 32, depth: 30 })
  const sea = { spectrum, scale: 1, flow: [0, 0], windGain: 1, swellGain: 1, stats: () => ({ significantHeight: 1, kept: 0 }),
    sample(x, z, t, out) { out.y = 0; return out } }
  const ocean = await createOcean({ renderer: glRenderer(), sea, field: oceanField(), plan, grid, sprayBudget: 4 })
  ocean.update({ camera: oceanCamera(), seconds: 0 })
  const before = ocean.stats.steps
  ocean.update({ camera: oceanCamera(), seconds: 9 })
  assert.ok(ocean.stats.steps - before > 5, 'steps ' + (ocean.stats.steps - before))
  assert.ok(foamRunup(1, 1.01) === foamRunup(2, 2.01), 'a small step allocates nothing')
  ocean.dispose()
})

test('the sea probes the contact film where it draws it, and reuses its spray vectors', async () => {
  const sea = { scale: 1, flow: [1, 0], table: { count: 0, geometric: 0 }, stats: () => ({ significantHeight: 1, kept: 0 }),
    sample(x, z, t, out) { out.y = 0; return out } }
  const field = oceanField()
  const ocean = await createOcean({ renderer: glRenderer(), sea, field, plan, grid, sprayBudget: 4 })
  ocean.update({ camera: oceanCamera(), seconds: 0, drift: 2 })
  ocean.heightAt(5, 1)
  assert.deepEqual(field.probes.at(-1), [3, 1])
  const seen = [], source = { budget: 4, pack(a, b, from, ahead, right) { seen.push([from, ahead, right]); return 0 } }
  ocean.uploadSpray(source)
  ocean.uploadSpray(source)
  for (let i = 0; i < 3; i++) assert.ok(seen[0][i] === seen[1][i], 'vector ' + i + ' was rebuilt')
  assert.doesNotMatch(/function pack\([\s\S]*?\n  \}/.exec(text('src/offshore/spray.js'))[0], /look\(/)
  ocean.dispose()
})

test('one caller aborting a runout preparation leaves the others their result', async () => {
  const run = createRunout(createSurfZone(), { warm: 0, cell: .13, minX: -1, maxX: 1 })
  let finish
  const gate = new Promise(resolve => { finish = resolve })
  const renderer = { isWebGPURenderer: true, backend: { isWebGPUBackend: false }, init: () => gate }
  const cancel = new AbortController()
  const first = run.prepare(renderer, cancel.signal), second = run.prepare(renderer)
  cancel.abort()
  finish()
  await assert.rejects(first, { name: 'AbortError' })
  await second
  run.dispose()
})

test('shore memory replays a long jump in full and refuses more than a day', () => {
  const memory = createShoreMemory({ minX: 0, maxX: .2, minZ: 0, maxZ: .2, cell: .05, ground: () => 0, low: -.1, high: .1 })
  let calls = 0
  memory.advance(700, () => { calls++; return 0 })
  assert.equal(calls, 700 * 20 + 1)
  assert.throws(() => memory.advance(1e6, 0), RangeError)
})

test('a pond on high ground still loses water by seepage', () => {
  const at = 1024
  const hollow = (x, z) => at - .1 + .125 * x - .06 * Math.exp(-1.7 * (((x - .7) / .2) ** 2 + (z / .16) ** 2))
  const memory = createShoreMemory({ minX: 0, maxX: 1.6, minZ: -.4, maxZ: .4, cell: .02, ground: hollow,
    low: at - .06, high: at + .06, swash: .01, drying: 3, seep: .0006, seed: 7 })
  const fall = t => at + (t < 1 ? .06 : t < 5 ? .06 - .12 * (t - 1) / 4 : -.06)
  memory.advance(7, fall)
  const first = memory.hollows[0].surface
  memory.advance(11, fall)
  const drop = first - memory.hollows[0].surface
  assert.ok(drop > .0015 && drop < .0033, 'drop ' + drop)
})

test('queued ripple impulses keep their place when the window moves', () => {
  const field = createSWERippleField({ size: 64, worldExtent: 64 })
  const move = field.updateCenter
  field.addImpulse(4, 0)
  move.call(field, 8, 0)
  const view = field.getImpulseBuffer()
  assert.equal(view.count, 1)
  assert.ok(Math.abs(view.data[0] - (.5 - 4 / 64)) < 1e-6, 'u ' + view.data[0])
})

test('a listener that leaves during an event does not silence the next one', () => {
  const bus = createWaterAudioBus()
  let heard = 0
  const once = () => bus.off('submerge', once)
  bus.on('submerge', once)
  bus.on('submerge', () => heard++)
  assert.equal(bus.emit('submerge'), 2)
  assert.equal(heard, 1)
  assert.equal(bus.emit('submerge'), 1)
})

test('the ripple obstacle mask is not carried along with the water', () => {
  const reads = [...text('src/sota-water.js').matchAll(/texture\(uObstacleMap, (\w+)/g)].map(m => m[1])
  assert.equal(reads.length, 5)
  assert.ok(reads.every(at => at === 'vUv'), reads.join())
})

test('spray finds a camera carried by its parent', () => {
  const spray = createWaterSpray({ emitters: [{ x: 0, z: 0 }], budget: 32 })
  const lens = new PerspectiveCamera(), carried = new PerspectiveCamera(), boat = new PerspectiveCamera()
  lens.position.set(0, .5, 1)
  boat.position.copy(lens.position)
  boat.add(carried)
  const drawn = camera => {
    spray.update(.3, camera, 720)
    const mesh = spray.object
    return [mesh.count, ...mesh.instanceMatrix.array.slice(0, 16 * mesh.count)]
  }
  lens.updateMatrixWorld()
  const free = drawn(lens)
  assert.ok(free[0] > 0)
  assert.deepEqual(drawn(carried), free)
  spray.dispose()
})

test('a tall fall keeps its drops for as long as they fly', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(0, .5, 1)
  camera.updateMatrixWorld()
  const height = emitters => {
    const track = (source, t, out) => Object.assign(out, { x: 0, y: 2, z: 0, vx: 0, vy: 0, vz: 0, duration: source.flight || .6 })
    const spray = createWaterSpray({ emitters, budget: 256, track })
    let low = Infinity
    for (let i = 0; i < 90; i++) {
      spray.update(i / 30, camera, 720)
      const a = spray.object.instanceMatrix.array
      for (let k = 0; k < spray.object.count; k++) low = Math.min(low, a[16 * k + 13])
    }
    spray.dispose()
    return low
  }
  const short = height([{ x: 0, z: 0, fall: true }]), tall = height([{ x: 0, z: 0, fall: true, flight: 1.4 }])
  assert.ok(tall < short - 1, short + ' ' + tall)
})

test('a cascade counts its torn jet tips at the time it shows', () => {
  // The lazy count runs only behind a GPU sheet: check its clock in the source.
  const body = /function diagnostics\(\)\{[\s\S]*?\n  \}/.exec(text('src/plunge.js'))[0]
  assert.match(body, /t=stats\.t-age/)
})

test('a splash disposed while preparing does not hand out a mesh', async () => {
  const splash = await createSplash({ renderer: { isWebGPURenderer: true }, source: createSurfSplash(surfZone()), budget: 500 })
  const pending = splash.prepare(new DepthTexture(1, 1))
  splash.dispose()
  await assert.rejects(pending, /disposed/)
})
