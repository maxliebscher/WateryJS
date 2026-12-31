import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MeshBasicMaterial, Object3D, PerspectiveCamera, Plane, Scene, Vector4, WebGPUCoordinateSystem } from 'three'
import { createContacts, fieldBody } from '../src/contact.js'
import { createDynamics, stepBody } from '../src/dynamics.js'
import { sampleWaveHeight } from '../src/buoyancy.js'
import { createImpactRing, MAX_IMPACTS } from '../src/impacts.js'
import { createWaterField } from '../src/ear.js'
import { mirrorCamera, createWaterMirror } from '../src/mirror.js'

const still = (x, z, out) => { out.x = 0; out.z = 0; return out }
const text = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('a contact sampled faster than the tick keeps its speed', () => {
  const contacts = createContacts(still)
  for (let i = 0; i <= 240; i++) contacts.set('a', { x: i / 240, z: 0 }, i / 240)
  assert.equal(contacts.state(1), 1)
  assert.ok(Math.abs(contacts.move[0] - 1) < .01, 'speed ' + contacts.move[0])
})

test('a contact released before it entered gives its slot back', () => {
  const contacts = createContacts(still)
  contacts.set('early', { x: 0, z: 0 }, 1)
  contacts.set('early', null, .5)
  for (let i = 0; i < 4; i++) contacts.set(i, { x: i, z: 0 }, 1)
  contacts.set(0, null, 10)
})

test('contact and dynamics passes read the maps at their texel centres', () => {
  for (const [body, site, maps] of [[fieldBody, 'ctSite', /read_ct(Wet|Field)\(([^,]+),/g],
    [stepBody, 'dsSite', /read_ds(Wet|Field)\(([^,]+),/g]]) {
    const reads = [...body.matchAll(maps)]
    assert.ok(reads.length > 1)
    for (const read of reads) assert.ok(read[2].startsWith(site + '('), read[0])
  }
})

test('an impulse is applied again when the clock is replayed past it', () => {
  let refs
  const value = () => ({ value: null })
  const u = { waBank: value(), waField: value(), waNoise: value(), waHistory: value(),
    waBankBounds: { value: new Vector4() }, waDynamics: { value: new Vector4() } }
  const native = { createStep(r) { refs = r; return new MeshBasicMaterial() } }
  const dynamics = createDynamics(native, u, { dispose() {} },
    { minX: -1, minZ: -1, maxX: 1, maxZ: 1, range: 1, width: 32, height: 32 }, 16)
  let hits = 0
  const renderer = { setRenderTarget() {}, render() { if (refs.dsA.value.z > 0) hits++ } }
  const cfg = { current: [0, 0], flow: 1, shoreFoam: 0, wind: 0, runup: 0, foamDrift: 0 }
  const events = Array.from({ length: 6 }, () => ({ x: 0, z: 0, strength: 0, time: 0, applied: false }))
  Object.assign(events[0], { strength: 1, time: .5 })
  const play = () => { for (let i = 0; i <= 40; i++) dynamics.advance(renderer, null, i / 60, events, cfg) }
  play()
  assert.equal(hits, 1)
  play()
  assert.equal(hits, 2)
})

test('buoyancy reads the horizontal axes of a Vector3 wind and current', () => {
  const at = options => sampleWaveHeight(3.1, -2.4, 1.7, { windSpeed: 4, ...options }).height
  assert.equal(at({ windDir: { x: 0, y: 0, z: 1 } }), at({ windDir: [0, 1] }))
  assert.equal(at({ windDir: [0, 1], flowDir: { x: 0, y: 0, z: 1 }, flowSpeed: 1 }),
    at({ windDir: [0, 1], flowDir: [0, 1], flowSpeed: 1 }))
})

test('buoyancy returns the height of the surface above the asked point', () => {
  const g = 9.81, waves = [[1, 0, 14, 1, .16], [.85, .52, 8.5, 1.15, .12], [.72, -.69, 4.8, 1.3, .09], [-.35, .93, 2.6, 1.45, .06]]
  // The vertex stage of the surface, for one rest point and wind along x.
  function moved(x, z, time, amp) {
    let px = x, py = 0, pz = z
    for (const [u, v, length, speed, steep] of waves) {
      const l = Math.hypot(u, v), dx = u / l, dz = v / l, k = 2 * Math.PI / length, s = steep * amp
      const f = k * (dx * x + dz * z - Math.sqrt(g / k) * speed * time), a = s / k
      px += dx * a * Math.cos(f); py += a * Math.sin(f); pz += dz * a * Math.cos(f)
    }
    return [px, py, pz]
  }
  // windAmp at 5 m/s in liquid water.
  const amp = .15 + 5 * .08
  let worst = 0
  for (let i = 0; i < 40; i++) {
    const [px, py, pz] = moved(i * .7, i * .3, 2, amp)
    const h = sampleWaveHeight(px, pz, 2, { windSpeed: 5, windDir: [1, 0] }).height
    worst = Math.max(worst, Math.abs(h - py))
  }
  assert.ok(worst < .005, 'error ' + worst)
})

test('an impact ring holds no more than the shader reads', () => {
  assert.equal(createImpactRing({ maxImpacts: 64 }).maxImpacts, MAX_IMPACTS)
})

test('a long-range source is heard from several cells away', () => {
  const field = createWaterField()
  field.add('pond', 100, 0, 0, 1, 200)
  assert.ok(field.listen({ x: 0, y: 0, z: 0 })[0] > 0)
})

test('the mirror copies the camera in the form the renderer will draw it', () => {
  const renderer = { coordinateSystem: WebGPUCoordinateSystem, getRenderTarget: () => null,
    getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0, setRenderTarget() {}, render() {}, clear() {} }
  const camera = new PerspectiveCamera()
  camera.position.set(0, 2, 4)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const mirror = createWaterMirror(renderer)
  mirror.capture(new Scene(), camera, 0, 8, 8)
  assert.equal(camera.coordinateSystem, WebGPUCoordinateSystem)
  mirror.dispose()
})

test('mirroring a camera reuses one plane', () => {
  const planes = new Set(), apply = Plane.prototype.applyMatrix4
  Plane.prototype.applyMatrix4 = function (...args) { planes.add(this); return apply.apply(this, args) }
  try {
    const camera = new PerspectiveCamera(), out = new PerspectiveCamera()
    camera.position.set(0, 2, 4)
    camera.updateMatrixWorld()
    for (let i = 0; i < 3; i++) mirrorCamera(camera, 0, out)
  } finally { Plane.prototype.applyMatrix4 = apply }
  assert.equal(planes.size, 1)
})

test('documented types and ranges match the code', () => {
  const peer = JSON.parse(text('package.json')).peerDependencies.three
  assert.equal(peer, '>=0.185.1 <0.189')
  assert.match(text('README.md'), /0\.185\.1 through 0\.188\.x/)
  assert.match(text('src/living/index.d.ts'), /update\(deltaSeconds: number\)/)
  assert.match(text('src/ice/seasonal.d.ts'), /'aerial'/)
  assert.match(text('src/ice/seasonal.d.ts'), /brash\?: boolean/)
})
