import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferAttribute,BufferGeometry,Group,Mesh} from 'three'
import {freeSwim,heightMap} from '../examples/swim.js'

function slab(y,x0,x1){
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array([x0,y,-2,x1,y,-2,x1,y,2,x0,y,2]),3))
  g.setIndex([0,2,1,0,3,2])
  return new Mesh(g)
}
function listeners(){
  const calls=new Map()
  return {calls,add:(type,fn)=>calls.set(type,fn)}
}

test('the obstacle map fills large triangles and honours its filter',()=>{
  const group=new Group(),rock=slab(1,0,1),dust=slab(1.8,-1,2)
  group.add(rock,dust)
  const height=heightMap(group,[-1,2],[-1,1],.1,2,o=>o===rock)
  assert.equal(height(.5,0),1)
  assert.equal(height(-.8,0),-Infinity)
  assert.equal(height(1.7,.4),-Infinity)
})

test('free swimming rises over an obstacle without entering it',()=>{
  const canvas=listeners(),page=listeners()
  globalThis.addEventListener=page.add
  globalThis.innerHeight=720
  const element={style:{},addEventListener:canvas.add}
  const camera={fov:58,position:{x:-.6,y:.5,z:0},rotation:{x:0,y:0,set(x,y){this.x=x;this.y=y}}}
  let started=0
  const ground=x=>x>0&&x<1?1:0
  const swim=freeSwim(element,camera,{ground,bounds:()=>({x:[-1,3],y:[.3,1.9],z:[-1,1],yaw:[-1.25,1.25]}),onStart:()=>started++})
  assert.equal(swim.active,false)
  page.calls.get('keydown')({code:'KeyD',preventDefault(){}})
  assert.equal(swim.active,true)
  for(let i=0;i<600;i++){
    swim.step(1/60)
    const p=camera.position
    assert.ok(p.y>ground(p.x)+.139,`inside the obstacle at ${p.x}, ${p.y}`)
  }
  assert.equal(started,1)
  assert.equal(camera.position.x,3)
  assert.ok(camera.position.y<=1.9)
  swim.end()
  assert.equal(swim.active,false)
  delete globalThis.addEventListener
  delete globalThis.innerHeight
})
