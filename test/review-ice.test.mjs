import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MeshBasicMaterial, PerspectiveCamera } from 'three'
import { MeshStandardNodeMaterial } from 'three/webgpu'
import { createIceEdge, createIceMaterial, createIceView, createGlacier, createCascadeIce, createPackIce,
  winterGrid } from 'wateryjs/ice'
import { createClearIce } from 'wateryjs/ice/clear'
import { createCascade, createSpillway } from '../src/index.js'
import { createPackField } from '../src/ice/pack-field.js'
import { createOceanSpectrum, createOceanProbes } from '../src/offshore/index.js'

test('clear ice follows a highlight list that the host refills', async () => {
  const ice = await createClearIce()
  const flakes = ice.object.children.find(m => m.isInstancedMesh), buffer = flakes.instanceMatrix.array
  const rest = buffer[0], hits = [0, 240]
  ice.update(hits)
  const lit = buffer[0]
  assert.notEqual(lit, rest)
  hits[1] = 0
  ice.update(hits)
  assert.equal(buffer[0], rest)
  ice.dispose()
})

test('probing the ice edge at another time leaves the drawn ice alone', async () => {
  const edge = await createIceEdge()
  edge.load({ at: 1 })
  edge.update(1.2)
  const drawn = edge.state
  edge.query(-.2, -.01, {}, 6)
  assert.equal(edge.time, 1.2)
  assert.deepEqual(edge.state.age, drawn.age)
  edge.dispose()
})

test('a winter grid starts with water in both kept days', () => {
  const grid = winterGrid(8, 6)
  const water = grid.sample(0)[3]
  assert.ok(Math.abs(water - .87) < 1e-6, 'water ' + water)
})

test('a glacier hands a supplied material back as it got it', async () => {
  const material = new MeshStandardNodeMaterial()
  const glacier = await createGlacier({ material, seed: 9, width: 160, height: 40, depth: 400, bergs: 0, brash: 0, detail: .5 })
  assert.equal(material.vertexColors, true)
  glacier.dispose()
  assert.equal(material.vertexColors, false)
})

test('a frozen fall keeps its clock when only the wetness changes', async () => {
  const cascade = createCascade({ spill: createSpillway(), bed: x => -.5 + .2 * x * x, accelerate: false })
  const ice = await createCascadeIce({ cascade, mesh: { columns: 96, rows: 48, pool: [48, 40] } })
  assert.ok(ice.icicles)
  let seen
  ice.icicles.set = state => { seen = state.seconds }
  ice.set({ freeze: .5, seconds: 7 })
  ice.set({ wet: .4 })
  assert.equal(seen, 7)
  ice.dispose()
  cascade.dispose()
})

test('a disposed ice material leaves its view', async () => {
  const view = createIceView()
  let linked = 0
  const link = view.link
  view.link = (...args) => {
    linked++
    const unlink = link(...args)
    return unlink && (() => { linked--; unlink() })
  }
  const material = await createIceMaterial({ renderer: { isWebGPURenderer: true }, within: view })
  assert.equal(linked, 1)
  material.dispose()
  assert.equal(linked, 0)
  view.dispose()
})

test('the node ice turns its normal on back faces', () => {
  const source = readFileSync(new URL('../src/ice/solid.js', import.meta.url), 'utf8')
  assert.match(source, /N0=negateOnBackSide\(/)
})

test('pack ice compares its camera without building strings', async () => {
  const renderer = { autoClear: true, shadowMap: { autoUpdate: true }, target: null,
    getRenderTarget() { return this.target }, setRenderTarget(t) { this.target = t }, render() {} }
  const sea = { pack: createPackField(0), probes: createOceanProbes(createOceanSpectrum({ n: 32, seed: 9 })) }
  const pack = await createPackIce({ renderer, sea, material: new MeshBasicMaterial(), extent: [90, 80], size: 9, seed: 41 })
  const camera = new PerspectiveCamera()
  camera.updateMatrixWorld()
  assert.equal(pack.update(0, { camera }), true)
  const join = Array.prototype.join
  let joins = 0
  Array.prototype.join = function (...args) { joins++; return join.apply(this, args) }
  try {
    assert.equal(pack.update(0, { camera }), false)
    camera.position.x = 1
    camera.updateMatrixWorld()
    assert.equal(pack.update(0, { camera }), true)
  } finally { Array.prototype.join = join }
  assert.equal(joins, 0)
  pack.dispose()
})
