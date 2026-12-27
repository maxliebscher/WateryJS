import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,lens} from '../examples/peel.js'

const file=readFileSync(new URL('../examples/peel.bin',import.meta.url))
const w=decode(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
test('phased web surface stays within budget and closes every oriented edge',()=>{
  assert.ok(file.length<=8e6)
  const edges=new Set(),n=w.positions.length/3
  for(let i=0;i<w.index.length;i+=3)for(let j=0;j<3;j++){
    const a=w.index[i+j],b=w.index[i+(j+1)%3]
    assert.ok(a!==b&&a<n&&b<n)
    assert.ok(!edges.has(a*n+b))
    edges.add(a*n+b)
  }
  for(const key of edges)assert.ok(edges.has((key%n)*n+Math.floor(key/n)))
  assert.equal(n-edges.size/2+w.index.length/3,2)
})
test('every phase and midpoint has finite normals and nondegenerate triangles',()=>{
  const {positions:p,index}=w
  for(let t=0;t<w.count;t+=.5){
    w.sample(t)
    assert.ok(w.normals.every(Number.isFinite))
    for(let i=0;i<index.length;i+=3){
      const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
      const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
      const u=p[c]-p[a],v=p[c+1]-p[a+1],s=p[c+2]-p[a+2]
      const area=(y*s-z*v)**2+(z*u-x*s)**2+(x*v-y*u)**2
      if(!(area>1e-14))assert.fail('collapsed triangle '+i/3+' at '+t)
    }
  }
})
test('tube lens fits the air interval throughout the loop',()=>{
  for(let t=0;t<w.count;t+=.0625){
    w.sample(t)
    const x=lens(w)
    assert.ok(x>1&&x<4)
    const p=w.positions
    for(let i=38*w.stride*3;i<(39*w.stride-3)*3;i+=3){
      assert.ok(Math.hypot(p[i]-x,p[i+1]-2.84)>.08)
    }
  }
})
test('loop interpolates the last section back to the first without a cut',()=>{
  w.sample(0)
  const start=w.positions.slice()
  w.sample(w.count)
  assert.deepEqual(w.positions,start)
  w.sample(w.count-1)
  const end=w.positions.slice()
  w.sample(-.5)
  for(let i=0;i<end.length;i++)assert.equal(w.positions[i],(start[i]+end[i])/2)
})
test('web spray records contain contact phases and launch speeds',()=>{
  assert.ok(w.sources.length>0&&w.sources.length%5===0)
  assert.ok(w.sources.every(Number.isFinite))
  for(let i=0;i<w.sources.length;i+=5){
    assert.ok(w.sources[i]>=0&&w.sources[i]<1)
    assert.ok(w.sources[i+3]>=0)
    assert.ok(w.sources[i+4]>=5&&w.sources[i+4]<=11)
  }
  assert.throws(()=>decode(file.buffer.slice(file.byteOffset,file.byteOffset+file.length-4)),/Invalid phased/)
})
