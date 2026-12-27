import test from 'node:test'
import assert from 'node:assert/strict'
import {createSeasonalIce} from 'wateryjs/ice'
import {freezeNoise,gasLayers} from '../src/ice/freeze.js'

test('seasonal gas maps repeat by seed with separate extinction and scatter',()=>{
  const bake=seed=>gasLayers(seed,192,3,false)
  const layers=bake(23)
  assert.deepEqual(layers,bake(23))
  assert.notDeepEqual(layers,bake(24))
  for(const layer of layers){
    assert.ok(layer.some((x,i)=>i%2===0&&x>0))
    assert.ok(layer.some((x,i)=>i%2===1&&x>0))
  }
  const noise=freezeNoise(23)
  assert.equal(noise(-.25,4),noise(255.75,4))
})

test('loads can be replayed and thicker ice resists failure',async t=>{
  const ice=await createSeasonalIce({kind:'puddle'})
  t.after(()=>ice.dispose())
  const release=ice.step(.1,0)
  assert.ok(release>0&&release<.7)
  assert.equal(ice.update(release),0)
  assert.ok(ice.update(release+.1)>0)
  assert.equal(ice.update(1),1)
  assert.equal(ice.update(0),0)
  ice.controls.thickness.value=.04
  assert.equal(ice.step(0,0),Infinity)
  assert.equal(ice.update(1),0)
  assert.throws(()=>ice.step(NaN,0),RangeError)
})

test('seasonal presets reject invalid setup',async()=>{
  for(const options of [{seed:NaN},{kind:'other'},{quality:'ultra'}])
    await assert.rejects(createSeasonalIce(options),RangeError)
})
