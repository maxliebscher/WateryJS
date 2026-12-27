import test from 'node:test'
import assert from 'node:assert/strict'
import {createReefLife} from 'wateryjs/reef-life'

test('reef sections share finite buffers and shoals rewind without rebuilding geometry',()=>{
  const reef=createReefLife({seed:423,light:true})
  const meshes=reef.group.children
  const tiles=meshes.filter(m=>m.frustumCulled&&m.geometry.attributes.bend)
  assert.ok(tiles.length>10)
  const {attributes}=tiles[0].geometry
  for(const a of Object.values(attributes))assert.ok(a.array.every(Number.isFinite))
  for(const {geometry:g} of tiles){
    assert.equal(g.attributes.position,attributes.position)
    assert.equal(g.index.count%3,0)
    assert.ok(g.index.array.every(i=>i<attributes.position.count))
    assert.ok(Number.isFinite(g.boundingSphere.radius))
  }
  const state=()=>meshes.map(m=>m.position.toArray())
  reef.update(1)
  const first=state()
  reef.update(2)
  assert.notDeepEqual(first,state())
  reef.update(1)
  assert.deepEqual(first,state())
  let disposed=0
  for(const mesh of meshes)mesh.geometry.addEventListener('dispose',()=>disposed++)
  reef.dispose()
  assert.equal(disposed,meshes.length)
})
