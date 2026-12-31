import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshBasicMaterial, Scene } from 'three'
import { surfaceVariant, surfaceFeatures } from '../src/surface-variant.js'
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
