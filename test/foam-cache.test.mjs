import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {readFoamFrame,surfaceNet} from '../src/foam-cache.js'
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
  run('a',12)
  run('b',6)
  run('b',12,'--resume')
  for(let i=0;i<12;i++){
    const name=String(i).padStart(5,'0')+'.wfc'
    assert.deepEqual(readFileSync(join(dir,'a',name)),readFileSync(join(dir,'b',name)))
  }
})

test('FLIP conserves particle volume, reduces divergence and resolves the falling crest',()=>{
  const sim=liquid(20,6138)
  const initial=sim.metrics()
  let final
  for(let i=0;i<80;i++){
    sim.step(1/96,i/96)
    final=sim.metrics()
    assert.ok(Math.abs(final.volume-initial.volume)<1e-6)
    assert.ok(final.after<final.before)
    assert.ok(final.energy<initial.energy*1.04)
  }
  assert.ok(final.peak>.25&&final.fall>0)
  assert.ok(Math.abs(final.fall-final.ballistic)<.05)
})
