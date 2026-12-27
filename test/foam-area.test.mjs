import test from 'node:test'
import assert from 'node:assert/strict'
import {areaHistory} from '../tools/foam/film/area.mjs'

test('an isolated advected footprint cannot grow when the samples spread',()=>{
  const limit=areaHistory(40)
  const triangles=Uint32Array.of(0,1,2,0,2,3,0,3,4,0,4,1)
  const move=(x,y,z,v)=>{v[0]=.24}
  let previous=Infinity
  for(let i=0;i<48;i++){
    const x=.01*i,r=.035+.009*Math.sin(i*.4)
    const points=Float32Array.of(x,0,0,x+r,0,0,x,0,r,x-r,0,0,x,0,-r)
    const field=new Float32Array(45)
    field[0]=4+Math.sin(.7*i)
    field[1]=i===47?.2:1
    const area=limit(points,triangles,field,move)
    // Independently integrate the four similar clipped triangles.
    const t=field[2]/(field[2]-field[11])
    assert.ok(Math.abs(area-2*r*r*t*t)<1e-8)
    if(i===47)assert.ok(area>previous)
    else assert.ok(area<=previous+1e-10)
    assert.ok(area>.0001)
    previous=area
  }
})

test('two fragments share their incoming area and can merge again',()=>{
  const limit=areaHistory(40)
  const points=Float32Array.of(-.02,0,0,.02,0,0,0,0,.03,0,0,-.03,-.05,0,0,.05,0,0)
  const faces=Uint32Array.of(0,1,2,1,0,3,0,2,4,0,4,3,1,5,2,1,3,5)
  const field=new Float32Array(54)
  function step(joined,density){
    field.fill(0)
    field[0]=field[9]=density
    field[1]=field[10]=1
    return limit(points,joined?faces:faces.subarray(6),field,()=>{})
  }
  const whole=step(true,2)
  const split=step(false,12)
  assert.ok(split>0&&split<=whole)
  assert.ok(field[2]>0&&field[11]>0)
  const merged=step(true,12)
  assert.ok(merged<=split&&merged>split*.99)
})
