import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createBarrel,indexBarrel} from 'wateryjs/barrel'
import {simulation} from '../tools/barrel/flip.mjs'

test('wet pressure projection reduces divergence and retains parcels',()=>{
  const sim=simulation(3,14,true)
  const n=sim.particles.length
  sim.frame()
  const initial=sim.stats.energy
  for(let f=1;f<54;f++)sim.frame()
  assert.equal(sim.particles.length,n)
  assert.ok(sim.particles.every(Number.isFinite))
  assert.ok(sim.stats.after<.15*sim.stats.before)
  assert.ok(sim.stats.energy<initial*1.05&&sim.stats.energy>initial*.85)
  let overhang=false
  for(let x=0;x<sim.nx;x++){
    let transitions=0
    for(let y=1;y<sim.ny;y++){
      const i=x+y*sim.nx
      if(sim.wet[i]&&!sim.wet[i-sim.nx])transitions++
    }
    if(transitions>=2)overhang=true
  }
  assert.ok(overhang)
})

test('worker restart restores FLIP history bit for bit',()=>{
  const root=mkdtempSync(join(tmpdir(),'watery-'))
  try{
    function run(name,end){
      const path=join(root,name)
      execFileSync(process.execPath,['tools/barrel/bake.mjs',path,'2','73',String(end)])
      return readFileSync(join(path,'state'))
    }
    run('resume',2)
    assert.deepEqual(run('resume',4),run('direct',4))
  }finally{rmSync(root,{recursive:true,force:true})}
})

test('sample seeks independently and shares density between quality levels',async()=>{
  const file=readFileSync(new URL('../examples/barrel.wbc',import.meta.url))
  const cache=file.buffer.slice(file.byteOffset,file.byteOffset+file.length)
  assert.ok(cache.byteLength<2e6)
  assert.throws(()=>indexBarrel(cache.slice(0,-1)))
  assert.throws(()=>createBarrel({cache,quality:'low'}))
  const a=createBarrel({cache}),b=createBarrel({cache,quality:'film'})
  const f=await a.decode(12)
  assert.ok(f.volume.length===4*20*8*12*a.resolution**3)
  assert.ok(f.drops.length>0)
  a.update(await a.decode(1))
  a.update(f)
  assert.deepEqual(await b.decode(12),f)
  a.dispose()
  b.dispose()
})

test('WebGPU initialization uses identical CPU markers and supports a shortened crest',()=>{
  const cpu=simulation(3,6138,false)
  const gpu=simulation(3,6138,false,{initialOnly:true})
  assert.deepEqual(cpu.particles,gpu.particles)
  const short=simulation(3,6138,false,{initialOnly:true,width:4})
  assert.equal(short.nz,12)
  assert.ok(short.particles.length<gpu.particles.length)
})

test('moving windows do not compress stationary air pockets',async()=>{
  const {airPockets}=await import('../tools/barrel/pockets.mjs')
  const {measure,vent}=airPockets(3,16)
  const m=new Float32Array(60*24*36)
  const at=(z,y)=>z*60*24+y*60+32
  m[at(12,5)]=m[at(12,10)]=1
  measure(m,3)
  m.fill(0)
  m[at(13,5)]=m[at(13,10)]=1
  measure(m,2)
  assert.equal(vent[13],0)
  m[at(13,10)]=0
  m[at(13,7)]=1
  measure(m,2)
  assert.ok(vent[13]>0)
})

test('offline packing doubles resolution and yields a valid independent gzip member',async()=>{
  const root=mkdtempSync(join(tmpdir(),'watery-'))
  try{
    const out=join(root,'wave.wbc')
    execFileSync(process.execPath,['tools/barrel/bake.mjs',root,'2','22','24'])
    execFileSync(process.execPath,['tools/barrel/pack.mjs',root,out,'24','24'])
    const cache=readFileSync(out)
    const a=createBarrel({cache:cache.buffer.slice(cache.byteOffset,cache.byteOffset+cache.byteLength)})
    assert.equal(a.resolution,4)
    const frame=await a.decode(0)
    assert.equal(frame.volume.length,4*20*8*12*4**3)
    assert.ok(frame.volume.some((x,i)=>i%4===0&&x>110))
    a.dispose()
  }finally{rmSync(root,{recursive:true,force:true})}
})
