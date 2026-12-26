import test from 'node:test'
import assert from 'node:assert/strict'
import {areaHistory} from '../tools/film/area.mjs'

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
