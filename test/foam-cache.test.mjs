import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {readFoamFrame,surfaceNet} from '../src/foam-cache.js'
import {reconstruct} from '../src/foam-surface.js'
import {rockFilm} from '../examples/rock-film.js'
import {liquid} from '../tools/foam/liquid.mjs'

test('sample cache is bounded, valid and has a changing 3D surface',()=>{
  const base='public/wet-foam/'
  const meta=JSON.parse(readFileSync(base+'index.json'))
  const net=surfaceNet(meta.res)
  let bytes=0,peak=0
  for(let i=0;i<meta.frames;i++){
    const packed=readFileSync(base+String(i).padStart(5,'0')+'.wfc')
    bytes+=packed.length
    const frame=readFoamFrame(Uint8Array.from(gunzipSync(packed)).buffer)
    assert.equal(frame.frame,i)
    assert.equal(frame.res,meta.res)
    peak=Math.max(peak,frame.bubbles.length/4)
    for(let j=3;j<frame.bubbles.length;j+=4){
      const r=frame.bubbles[j]&1023
      assert.ok(r>=50&&r<=1000)
    }
    const count=net.build(frame.density)
    assert.ok(count>0)
    for(let j=0;j<count;j++)assert.ok(net.indices[j]<net.vertices)
    assert.ok(net.normal.subarray(0,net.vertices*3).every(Number.isFinite))
  }
  assert.ok(peak>1000&&bytes<2000000)
  assert.throws(()=>readFoamFrame(new ArrayBuffer(16)),/Invalid/)
})

test('checkpoint continuation matches uninterrupted water and bubble bytes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'watery-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const run=(folder,frames,...extra)=>execFileSync(process.execPath,['tools/foam/bake.mjs',
    '--out',join(dir,folder),'--frames',String(frames),'--seed','198','--res','12',...extra])
  const net=reconstruct(12,true)
  let large=0,total=0
  run('a',12)
  const {volume}=JSON.parse(readFileSync(join(dir,'a','index.json')))
  assert.ok(volume>1&&volume<1.3)
  const exportFrame=folder=>execFileSync(process.execPath,['tools/film/export.mjs',
    join(dir,'a'),join(dir,folder),'2','2'])
  exportFrame('movie')
  exportFrame('repeat')
  const skin=readFileSync(join(dir,'movie','00002.wfs'))
  assert.deepEqual(skin,readFileSync(join(dir,'repeat','00002.wfs')))
  const file=readFileSync(join(dir,'movie','00002.wfp'))
  assert.deepEqual(file,readFileSync(join(dir,'repeat','00002.wfp')))
  assert.equal(file.toString('ascii',0,4),'WFP1')
  const nv=file.readUInt32LE(8),nt=file.readUInt32LE(12),np=file.readUInt32LE(16)
  assert.ok(nv>0&&nt>0&&np>0)
  assert.equal(skin.length,nv*36)
  const fields=new Float32Array(skin.buffer,skin.byteOffset,nv*9)
  assert.ok(fields.every(Number.isFinite))
  assert.ok(fields.some((x,i)=>i%9===0&&x>1))
  assert.ok(fields.some((x,i)=>i%9===3&&Math.abs(x-file.readFloatLE(32+24*Math.floor(i/9)))>.0001&&fields[i-3]>1))
  assert.equal(file.length,32+nv*24+nt*12+np*36+20480)
  const data=new Float32Array(file.buffer,file.byteOffset+32,nv*6)
  assert.ok(data.every(Number.isFinite))
  assert.ok(data.some((x,i)=>i%6===5&&Math.abs(x)>.01))
  const points=new Float32Array(file.buffer,file.byteOffset+32+nv*24+nt*12,np*9)
  assert.ok(points.every(Number.isFinite))
  for(let i=0;i<points.length;i+=9){
    assert.ok(points[i+3]>=.0005&&points[i+3]<=.01)
    assert.ok([0,1,2].includes(points[i+8]))
  }
  run('b',6)
  run('b',12,'--resume')
  for(let i=0;i<12;i++){
    const name=String(i).padStart(5,'0')+'.wfc'
    const packed=readFileSync(join(dir,'a',name))
    assert.deepEqual(packed,readFileSync(join(dir,'b',name)))
    const frame=readFoamFrame(Uint8Array.from(gunzipSync(packed)).buffer)
    assert.equal(frame.film.length,20480)
    assert.ok(frame.markers.length>0)
    assert.equal(frame.vertical.length,frame.markers.length/4)
    assert.equal(frame.airMotion.length,frame.bubbles.length)
    assertClosed(net,frame,volume)
    for(let j=3;j<frame.bubbles.length;j+=4){
      if((frame.bubbles[j]&1023)>300)large++
      total++
    }
  }
  assert.ok(total>0&&large/total<.3)
})

function assertClosed(net,frame,volume){
  const count=net.build(frame,volume),edges=new Map()
  if(volume){
    // Integral of x over the oriented YZ projection of each face.
    const p=net.position
    let enclosed=0
    for(let i=0;i<count;i+=3){
      const a=3*net.indices[i],b=3*net.indices[i+1],c=3*net.indices[i+2]
      enclosed+=(p[a]+p[b]+p[c])*((p[b+1]-p[a+1])*(p[c+2]-p[a+2])-
        (p[c+1]-p[a+1])*(p[b+2]-p[a+2]))/6
    }
    assert.ok(Math.abs(enclosed/volume-1)<.001)
  }
  assert.ok(count>0)
  for(let i=0;i<count;i++){
    const a=net.indices[i],b=net.indices[i%3===2?i-2:i+1]
    const key=Math.min(a,b)*net.vertices+Math.max(a,b)
    edges.set(key,(edges.get(key)||0)+1)
  }
  for(const uses of edges.values())assert.equal(uses,2)
}

test('legacy volume reconstructs as a closed film surface',()=>{
  const net=reconstruct(20,true)
  for(const name of ['00000','00013','00022','00039']){
    const data=gunzipSync(readFileSync('public/wet-foam/'+name+'.wfc'))
    const frame=readFoamFrame(Uint8Array.from(data).buffer)
    assert.equal(frame.film,null)
    assertClosed(net,frame,volume)
  }
})

test('rock film drains downhill and evaporates without a source',()=>{
  const film=rockFilm(),dry=new Uint8Array(42*42*22)
  film.height[128]=.8
  film.step(dry,20)
  assert.ok(film.height[384]>0)
  assert.ok(film.height.reduce((a,b)=>a+b,0)<.8)
  for(let i=0;i<6;i++){
    film.step(dry,20)
    assert.ok(film.height.every(x=>Number.isFinite(x)&&x>=0))
  }
})

test('FLIP conserves particle volume, reduces divergence and resolves the falling crest',()=>{
  const sim=liquid(20,6138)
  const initial=sim.metrics()
  let final
  for(let i=0;i<320;i++){
    sim.step(1/96,i/96)
    final=sim.metrics()
    assert.ok(Math.abs(final.volume-initial.volume)<1e-6)
    assert.ok(final.after<final.before)
    assert.ok(final.energy<initial.energy*1.06)
  }
  assert.ok(final.peak>.25&&final.peak<.4&&final.fall>0)
  // The lip remains supported by water while the surge passes.
  assert.ok(final.fall>=final.ballistic&&final.fall<1.6*final.ballistic)
})
