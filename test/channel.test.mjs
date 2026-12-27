import test from 'node:test'
import assert from 'node:assert/strict'
import {filmRadius} from '../tools/foam/film/particles.mjs'
import {readMesh} from '../tools/foam/mesh.mjs'
import {entrain} from '../tools/foam/air.mjs'

test('visible particles remain below four millimetres across scales and legacy inputs',()=>{
  for(const scale of [1,2]){
    for(const radius of [.00025,.00135,.002,.006,.01]){
      const size=filmRadius(radius,scale)
      assert.ok(size>0&&size<=radius&&2*size*scale<.004)
    }
  }
  const {metresPerUnit}=readMesh('public/channel.wgm')
  const air=entrain({mesh:{scale:metresPerUnit}},24,6138)
  const packed=new Uint16Array(air.capacity*4)
  const count=air.encode(packed,new Int8Array(packed.length))
  assert.ok(count>0)
  for(let i=3;i<4*count;i+=4)assert.ok(2*(packed[i]&1023)*1e-5*metresPerUnit<.004)
})

test('the sand bed shares vertices and has continuous normals under water',()=>{
  const {positions:p,indices:t}=readMesh('public/channel.wgm').bodies.find(b=>b.kind==='bed')
  const normals=new Map(),vertices=new Map()
  let adjacent=0
  for(let k=0;k<t.length;k+=3){
    const tri=t.slice(k,k+3)
    if(tri.some(i=>p[i*3+1]<-.4))continue
    const [a,b,c]=tri.map(i=>3*i)
    const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2]
    const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2]
    const n=[v*z-w*y,w*x-u*z,u*y-v*x],len=Math.hypot(...n)
    assert.ok(n[1]/len>.91)
    for(const i of tri){
      const key=p.slice(3*i,3*i+3).join()
      assert.equal(vertices.get(key)??i,i)
      vertices.set(key,i)
      const other=normals.get(i)
      if(other){
        assert.ok(n.reduce((dot,f,j)=>dot+f*other[j],0)/len>.98)
        adjacent++
      }
      normals.set(i,n.map(f=>f/len))
    }
  }
  assert.ok(adjacent>10000)
})

test('channel art stays in sync and the arch spans a wet passage',async()=>{
  const {distanceGrid}=await import('../tools/foam/mesh.mjs')
  const {readFileSync}=await import('node:fs')
  const {art,swell,bodies,bytes}=readMesh('public/channel.wgm')
  assert.deepEqual(art,JSON.parse(readFileSync('public/channel.json')))
  assert.ok(bytes.length<2e6)
  assert.equal(swell.period,96)
  assert.ok(art.cameras.channel.eye[1]<.35)
  const rock=distanceGrid([bodies[0]],48)
  assert.ok(rock.at(swell.axis,0,1.12)>.08)
  let roof=false
  for(let z=.85;z<1.38;z+=.025)
    if(rock.at(swell.axis,.58,z)<0)roof=true
  assert.ok(roof)
})
