import test from 'node:test'
import assert from 'node:assert/strict'
import {distanceGrid,readMesh,surfaceFilm} from '../tools/foam/mesh.mjs'
import {liquid} from '../tools/foam/liquid.mjs'

function sphere(cx=0){
  const positions=[],indices=[],n=48
  for(let j=0;j<=n/2;j++)for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=2*Math.PI*j/n,r=.23*Math.sin(b)
    positions.push(cx+r*Math.cos(a),.23*Math.cos(b),.4+r*Math.sin(a))
    const p=j*n+i,q=j*n+(i+1)%n
    if(j)indices.push(p-n,p,q,q,q-n,p-n)
  }
  return {positions,indices}
}

// Extrude a U profile with a 16 cm slot from the top to y = 0.
function cleft(){
  const ring=[[-.3,-.3],[.3,-.3],[.3,.3],[.08,.3],[.08,0],[-.08,0],[-.08,.3],[-.3,.3]]
  const positions=[],indices=[]
  for(const z of [.1,.7])for(const [x,y] of ring)positions.push(x,y,z)
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    indices.push(i,j,i+8,j,j+8,i+8)
  }
  for(const [a,b,c] of [[0,1,4],[0,4,5],[1,2,4],[2,3,4],[0,5,7],[5,6,7]])
    indices.push(c,b,a,a+8,b+8,c+8)
  return {positions,indices}
}

const fixtures=[[sphere()],[cleft()],[sphere(-.12),sphere(.12)]]
test('sphere, slotted block and overlapping solids have signed metric distances',()=>{
  const [ball,block,pair]=fixtures.map(parts=>distanceGrid(parts,56))
  const near=(d,want)=>assert.ok(Math.abs(d-want)<.032,d+' expected '+want)
  for(const [x,y,z] of [[.09,0,.4],[.12,.14,.62],[-.25,.25,.19],[.03,.21,.56]])
    near(ball.at(x,y,z),Math.hypot(x,y,z-.4)-.23)
  near(block.at(0,.15,.4),.08)
  near(block.at(.13,.12,.4),-.05)
  near(block.at(0,-.08,.4),-.08)
  near(block.at(.34,.21,.74),Math.hypot(.04,.04))
  near(pair.at(0,0,.4),-Math.sqrt(.23**2-.12**2))
  near(pair.at(.42,0,.4),.07)
  const open=cleft()
  open.indices.splice(-3)
  near(distanceGrid([open],48).at(-.18,.13,.4),-.1)
})

test('closed tank conserves marker volume for each solid and passes water through the channel',()=>{
  const bodies=readMesh('public/channel.wgm').bodies
  for(const parts of [...fixtures,bodies]){
    const grid=distanceGrid(parts,40)
    const sim=liquid(12,6138,grid),initial=sim.metrics().volume
    const [x,y,z]=sim.positions,from=z.slice()
    for(let i=0;i<90;i++)sim.step(1/72,i/72)
    sim.occupancy()
    assert.ok(Math.abs(sim.metrics().volume-initial)<1e-6)
    if(parts===bodies){
      let through=0
      for(let i=0;i<x.length;i++)
        if(from[i]>.54&&z[i]<.34&&Math.abs(x[i])<.16&&y[i]>-.23)through++
      assert.ok(through>0,'no markers through gap')
    }
  }
})

test('wetness is stored separately for different heights and dries after contact',()=>{
  const film=surfaceFilm([cleft()],20),d=new Uint8Array(42*22*42)
  d[15+42*3+13*42*22]=192
  film.step(d)
  assert.ok(film.bytes[0]>0)
  assert.equal(film.bytes[7],0)
  d.fill(0)
  for(let i=0;i<130;i++)film.step(d)
  assert.equal(film.bytes[0],0)
})
