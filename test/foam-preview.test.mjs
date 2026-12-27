import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute} from 'three'
import {contacts} from '../examples/foam-spray.js'
import {measureColumns} from '../examples/foam-column.js'

test('a folded lip stops transmitting through water at the first air gap',()=>{
  const r=20,n=2*r+2,field=new Float32Array(n*n*(r+2))
  const net={field,r,vertices:1,position:[0,.1,0]}
  const out=new Float32Array(1)
  field.fill(148)
  measureColumns(net,out)
  const deep=out[0]
  for(let z=0;z<n;z++)field.fill(0,n*(8+(r+2)*z),n*(9+(r+2)*z))
  measureColumns(net,out)
  assert.ok(deep>.45)
  assert.ok(Math.abs(out[0]-.1)<1e-6)
})

test('spray requires rising contact and deduplicates shared rock vertices',()=>{
  const rock=new BufferGeometry()
  rock.setAttribute('position',new Float32BufferAttribute([0,.1,0,0,.1,0],3))
  rock.setAttribute('normal',new Float32BufferAttribute([0,0,1,0,0,1],3))
  const emit=contacts(rock,20)
  const dry={density:new Uint8Array(42*42*22)}
  const surge={density:dry.density.slice()}
  surge.density[21+42*11+42*22*11]=180
  assert.equal(emit(surge,dry).length,1)
  assert.equal(emit(surge,surge).length,0)
  assert.equal(emit(dry,surge).length,0)
})
