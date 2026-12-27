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
  assert.ok(attributes.relief.array.includes(-1))
  assert.ok(attributes.relief.array.includes(1))
  assert.equal(attributes.relief.count,attributes.position.count)
  for(const {geometry:g} of tiles){
    assert.equal(g.attributes.position,attributes.position)
    assert.equal(g.index.count%3,0)
    assert.ok(g.index.array.every(i=>i<attributes.position.count))
    const {center,radius}=g.boundingSphere
    assert.ok(Number.isFinite(radius))
    const {position,bend}=attributes
    for(const i of g.index.array){
      const distance2=(position.getX(i)-center.x)**2+(position.getY(i)-center.y)**2+(position.getZ(i)-center.z)**2
      assert.ok(distance2<=(radius-1.07*Math.abs(bend.getX(i)))**2)
    }
  }
  const state=()=>meshes.map(m=>m.position.toArray())
  reef.update(1)
  const first=state()
  const school=meshes.find(m=>m.isInstancedMesh)
  const buffer=school.instanceMatrix.array
  const initial=buffer.slice()
  assert.ok(initial.every(Number.isFinite))
  // Members take the turn at different times rather than rotating as a unit.
  const heading=i=>Math.atan2(-buffer[16*i+2],buffer[16*i])
  assert.ok(Math.abs(heading(0)-heading(school.count-1))>.01)
  reef.update(2)
  assert.notDeepEqual(first,state())
  assert.equal(buffer,school.instanceMatrix.array)
  assert.notDeepEqual(initial,buffer)
  reef.update(1)
  assert.deepEqual(first,state())
  assert.deepEqual(initial,buffer)
  let disposed=0
  for(const mesh of meshes)mesh.geometry.addEventListener('dispose',()=>disposed++)
  reef.dispose()
  assert.equal(disposed,meshes.length)
})
