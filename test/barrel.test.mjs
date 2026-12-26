import test from 'node:test'
import assert from 'node:assert/strict'
import {createBarrel} from 'wateryjs/barrel'

test('barrel overturns and joins the forward sea on one grid',()=>{
  const wave=createBarrel()
  const grid=wave.group.children[0].geometry
  const {widthSegments:n,heightSegments:m}=grid.parameters
  const p=grid.attributes.position
  const at=j=>j*(n+1)+n/2
  assert.ok(p.getZ(at(0))>60)
  assert.ok(p.getZ(at(m/2))<p.getZ(at(m/4)))
  assert.ok(p.getZ(at(m*.75))>p.getZ(at(m/2)))
  const y=p.getY(at(m*.75))
  wave.update(2)
  assert.ok(p.getY(at(m*.75))<y-1)
  wave.dispose()
})

test('absolute time reproduces surface, spray and sheet in place',()=>{
  const wave=createBarrel({seed:37})
  wave.update(3)
  const arrays=wave.group.children.flatMap(m=>Object.values(m.geometry.attributes).map(a=>a.array))
  const saved=arrays.map(a=>a.slice())
  wave.update(.13)
  wave.update(3)
  let i=0
  for(const mesh of wave.group.children){
    for(const a of Object.values(mesh.geometry.attributes)){
      assert.equal(a.array,arrays[i])
      assert.ok(a.array.every(Number.isFinite))
      assert.deepEqual(a.array,saved[i++])
    }
  }
  wave.dispose()
})

test('film increases resolution and invalid options fail early',()=>{
  assert.throws(()=>createBarrel({quality:'low'}),RangeError)
  assert.throws(()=>createBarrel({seed:NaN}),RangeError)
  const film=createBarrel({quality:'film'})
  assert.ok(film.group.children[0].geometry.index.count/3>300000)
  film.dispose()
})
