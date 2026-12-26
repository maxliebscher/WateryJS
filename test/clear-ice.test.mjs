import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {MeshStandardNodeMaterial} from 'three/webgpu'
import {iceMarks,createClearIce} from 'wateryjs/ice/clear'

const sample=file=>readFileSync(new URL('../examples/ice/'+file,import.meta.url))
const meta=JSON.parse(sample('scene.json')),light=sample('light.bin')

test('optical bake matches the small cache after a partial restart',t=>{
  const out=mkdtempSync(join(tmpdir(),'watery-'))
  t.after(()=>rmSync(out,{force:true,recursive:true}))
  const run=(...options)=>execFileSync(process.execPath,['tools/film/bake.mjs','--res','128','--out',out,...options])
  run()
  unlinkSync(join(out,'WIC2e-6138-128-glide-32.json'))
  unlinkSync(join(out,'WIC2e-6138-128-7.raw'))
  run('--resume')
  for(const name of ['light.bin','scene.json'])assert.deepEqual(readFileSync(join(out,name)),sample(name))
  assert.ok(light.length+sample('scene.json').length<2000000)
})

test('flux, depth grading and six seconds of continuous travel',()=>{
  const area=meta.n**2
  for(let i=0;i<3;i++){
    const plane=light.subarray(i*area,(i+1)*area)
    assert.ok(Math.abs(plane.reduce((a,b)=>a+(b/72)**2,0)/area-1)<.01)
  }
  const [r,g,b]=meta.loss.map(x=>Math.exp(-5*x))
  assert.ok(r<g&&g<b&&r<.04)
  assert.equal(meta.views.glide.length,144)
  for(const [i,frame] of meta.views.glide.entries()){
    if(i)assert.ok(Math.abs(24*(meta.views.glide[i-1][2]-frame[2])-2)<.0001)
    for(let j=0;j<meta.sparkles.glide[i].length;j+=2)assert.ok(meta.marks.chips[meta.sparkles.glide[i][j]])
  }
})

test('inclusions stay inside both slab boundaries and host materials remain owned',async()=>{
  for(const thickness of [.1,.15,.2]){
    const marks=iceMarks({thickness})
    for(const [,y,,,h] of marks.air)assert.ok(y+h<0&&y-h>-thickness)
  }
  await assert.rejects(createClearIce({light,n:32}),RangeError)
  const ice=await createClearIce({...meta,light})
  const host=new MeshStandardNodeMaterial()
  assert.equal(ice.submerged(host),host)
  const flakes=ice.object.children.find(m=>m.count===meta.marks.chips.length)
  const buffer=flakes.instanceMatrix.array
  const radius=buffer[0]
  ice.update([0,240])
  assert.ok(Math.abs(buffer[0])>Math.abs(radius))
  ice.update([])
  assert.equal(buffer[0],radius)
  assert.equal(buffer,flakes.instanceMatrix.array)
  host.addEventListener('dispose',()=>assert.fail('host disposed'))
  ice.dispose()
  ice.dispose()
})

test('transport fans contain six populated strata and remain below the ice',()=>{
  const boles=meta.wood.filter(row=>row[6]>=.028)
  assert.equal(boles.length,1202)
  const layers=new Uint16Array(6)
  let standing=0
  for(const [x,y,z,u,v,w,r] of boles){
    const verticalRadius=r*Math.hypot(u-x,w-z)/Math.hypot(u-x,v-y,w-z)
    assert.ok(Math.max(y,v)+verticalRadius< -meta.marks.thickness)
    if(y===-10.7){standing++;continue}
    const k=Math.floor((-y-1.24)/1.35)
    if(k>=0)layers[k]++
    assert.ok(Math.hypot(u-x,w-z)<10)
  }
  assert.ok(standing>20)
  assert.ok(layers.every(n=>n>80))
})

test('groove widths, adjacent tracks and directional crumbs survive the cache',()=>{
  const {cuts,chips}=meta.marks
  assert.ok(cuts.every(row=>row[4]>=.002&&row[4]<=.015))
  assert.ok(cuts.some(row=>row[4]>.012))
  assert.ok(cuts.some(row=>row[4]===.002))
  assert.ok(chips.every(row=>Number.isFinite(row[3])&&row[2]>0))
  assert.ok(chips.filter(row=>row[2]<.0015).length>chips.length/2)
  const a=iceMarks({seed:77}),b=iceMarks({seed:77})
  assert.deepEqual(a.cuts,b.cuts)
  assert.deepEqual(a.chips,b.chips)
  assert.notDeepEqual(a.cuts,iceMarks({seed:78}).cuts)
})
