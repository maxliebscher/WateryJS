import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Euler, Float32BufferAttribute, Matrix3, Matrix4, MeshBasicMaterial, Quaternion, Scene, Vector3, Vector4 } from 'three'
import { surfaceVariant, surfaceFeatures, surfaceTests, surfaceState, settleSurface } from '../src/surface-variant.js'
import { compileTogether } from '../src/pipelines.js'
import { bring, runSliced } from '../src/ice/slices.js'
import { heap } from '../demo/boulder.js'
import { pruneSurface } from '../src/surface-prune.js'
import { createSurfaceSet } from '../src/surface-set.js'
import source from '../src/surface-wgsl.js'

test('surface specialization retains all reachable functions and the entry bindings', () => {
  const functions = s => new Set(Array.from(s.matchAll(/\bfn (\w+)\(/g),m=>m[1]))
  const original = functions(source)
  for (const medium of [false,true]) {
    for (const keep of [[],['port'],['sheet','roll'],['sheet','fall','mist','plume'],surfaceFeatures]) {
      const off = surfaceFeatures.filter(k=>!keep.includes(k))
      const code = pruneSurface(surfaceVariant(source,medium,off),medium)
      const live = functions(code)
      assert.ok(code.startsWith(source.slice(0,source.indexOf('{'))))
      assert.ok(live.has('waDive')===medium)
      assert.ok(live.has('waPanel')===keep.includes('diagnostics'))
      assert.ok(code.length<source.length*(keep.length===0?.6:1))
      for (const [,name] of code.matchAll(/\b(\w+)\s*\(/g)) {
        if (original.has(name)) assert.ok(live.has(name),name)
      }
    }
  }
})

test('literal pruning preserves alternate paths and independent calls', () => {
  const code = pruneSurface(`fn waterySurface() {
    if (false) { if (x) { dead(); } } else if (false || x) { live(); }
    if (!false) { live(); }
    if (false == x) { live(); }
  }
  fn live() {}
  fn dead() { orphan(); }
  fn orphan() {}`)
  assert.ok(!code.includes('dead') && !code.includes('orphan'))
  assert.ok(code.includes('else if (false || x)'))
  assert.equal(code.match(/live\(/g).length,4)
})

test('only a crossing warms a partner, and only once per variant', async () => {
  const uniforms = Object.fromEntries('waOptions waInspect waPort waMedium waChart waPlume waMistBox waShoreState waReservoirDepth waOccU0 waTouch'.split(' ').map(k=>[k,{value:{x:0,y:0,w:0}}]))
  let jobs=0
  const screen=new Scene()
  const set=createSurfaceSet({screen,uniforms,expected:()=>[],material:()=>new MeshBasicMaterial(),
    renderer:{isWebGPURenderer:true,async compileAsync(){jobs++}}})
  set.select(true,false)
  await set.prepare()
  set.drawn()
  assert.equal(jobs,1)
  uniforms.waPort.value.x=.1
  set.select(true,false)
  await set.prepare()
  set.drawn()
  set.drawn()
  // The partner waits for the picture that was just drawn.
  assert.equal(jobs,2)
  await new Promise(next=>setTimeout(next,90))
  assert.equal(jobs,3)
  set.select(true,true)
  await set.prepare()
  assert.equal(jobs,3)
  set.dispose()
  assert.equal(screen.children.length,0)
})

test('lagoon ground reuses the graph while switching the per-material uniform', async () => {
  const { groundMaterial } = await import('../src/lagoon/native.js')
  const { lagoonInputs, stoneSlots } = await import('../src/lagoon/inputs.js')
  const { Vector4, Texture } = await import('three')
  const u = Object.fromEntries(lagoonInputs.map(k=>[k,{value:new Vector4()}]))
  u.lgStones = {value:Array.from({length:stoneSlots},()=>new Vector4())}
  const maps = {caustic:new Texture(),swell:new Texture()}
  const sand = groundMaterial(u,new Vector4(0),maps)
  const stone = groundMaterial(u,new Vector4(1),maps)
  const tinted = groundMaterial(u,new Vector4(0),maps,true)
  const other = groundMaterial(u,new Vector4(0),{caustic:new Texture(),swell:new Texture()})
  assert.ok(sand!==stone && sand.fragmentNode===stone.fragmentNode)
  assert.ok(sand.fragmentNode!==tinted.fragmentNode && sand.fragmentNode!==other.fragmentNode)
  assert.ok(sand.customProgramCacheKey()===stone.customProgramCacheKey())
  const kind=sand.fragmentNode.parameters[3+lagoonInputs.indexOf('lgKind')]
  for (const [material,expected] of [[sand,0],[stone,1],[sand,0]]) {
    kind.update({material})
    assert.equal(kind.value.x,expected)
  }
})

test('settled comparisons read the settings and leave nothing of them behind', () => {
  const tests = surfaceTests(source)
  assert.ok(tests.length > 20)
  const uniforms = {}
  for (const { name } of tests) uniforms[name] ??= { value: new Vector4(1,1,1,1) }
  const state = surfaceState(tests,uniforms), code = settleSurface(source,tests,state)
  assert.ok(state.length === tests.length && surfaceTests(code).length === 0)
  const [first] = tests
  uniforms[first.name].value.setComponent(first.axis,first.op.startsWith('>') ? first.value-1 : first.value+1)
  assert.equal(surfaceState(tests,uniforms)[0],'0')
  uniforms[first.name].value.setComponent(first.axis,first.op.startsWith('>') ? first.value+1 : first.value-1)
  assert.equal(surfaceState(tests,uniforms)[0],'1')
})

test('held pipelines are collected, released and asked of the scene only', async () => {
  const calls = [], scene = new Scene()
  class Backend { constructor() { this.isWebGPUBackend = true }
    createRenderPipeline(object,promises) { calls.push(promises ? 'async' : 'sync'); promises?.push(Promise.resolve()) } }
  const renderer = { backend: new Backend() }, foreign = { scene: new Scene(), material: { name: '' } }
  await compileTogether(renderer,scene,() => {
    renderer.backend.createRenderPipeline({ scene },null)
    renderer.backend.createRenderPipeline(foreign,null)
  })
  renderer.backend.createRenderPipeline({ scene },null)
  assert.equal(calls.join(),'async,sync,sync')
  await assert.rejects(compileTogether(renderer,scene,() => { throw Error('host') }),/host/)
  assert.ok(!Object.hasOwn(renderer.backend,'createRenderPipeline'))
  let drawn = 0
  await compileTogether({},scene,() => drawn++)
  assert.equal(drawn,0)
})

test('work brought from a worker is used once and replaced when it fails', async () => {
  function* work() { yield; return 'here' }
  bring('test job',Promise.resolve('worker'))
  assert.equal(await runSliced(work(),'test job'),'worker')
  assert.equal(await runSliced(work(),'test job'),'here')
  bring('test job',Promise.reject(Error('no worker')))
  assert.equal(await runSliced(work(),'test job'),'here')
})

test('a heap of stones holds what the instances would draw', () => {
  const geometry = new BoxGeometry(1,.6,.8), count = geometry.attributes.position.count
  geometry.setAttribute('color',new Float32BufferAttribute(new Float32Array(3*count).fill(.5),3))
  const m = new Matrix4().compose(new Vector3(2,-1,.5),new Quaternion().setFromEuler(new Euler(.4,1.1,-.3)),new Vector3(1.5,.7,.9))
  const merged = heap([{ geometry, matrices: [...new Matrix4().elements,...m.elements], colours: [1,1,1,.2,.4,.6] }])
  const p = new Vector3(), q = new Vector3(), normals = new Matrix3().getNormalMatrix(m)
  assert.equal(merged.attributes.position.count,2*count)
  for (let i=0;i<count;i++) {
    p.fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(m)
    assert.ok(p.distanceTo(q.fromBufferAttribute(merged.attributes.position,count+i))<1e-5)
    p.fromBufferAttribute(geometry.attributes.normal,i).applyMatrix3(normals).normalize()
    assert.ok(p.distanceTo(q.fromBufferAttribute(merged.attributes.normal,count+i))<1e-5)
  }
  assert.ok(Math.abs(merged.attributes.color.array.at(-1)-.3)<1e-6)
  assert.equal(merged.index.array[geometry.index.count],count+geometry.index.array[0])
})
