import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'

test('headland crop retains exact records and remaps faces and ID32 labels',t=>{
  const dir=mkdtempSync(join(tmpdir(),'headland-')),out=join(dir,'out')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const film=join(dir,'00071.wwf'),impact=join(dir,'00071.wwa')
  writeFileSync(join(dir,'scene.json'),JSON.stringify({seed:17,r:1,track:{slope:-3,intercept:86}}))
  const f=Buffer.alloc(64+4*32+12),a=Buffer.alloc(64+3*20)
  f.write('WWF1')
  ;[71,4,1,0,1,22,0].forEach((n,i)=>f.writeInt32LE(n,4+4*i))
  for(let i=0;i<4;i++){
    const p=64+i*32
    f.writeFloatLE(i?3.5:-9,p)
    f.writeFloatLE(-5-i*.1,p+4)
    f.writeFloatLE(i===1?2.45:2.3,p+8)
  }
  ;[1,2,3].forEach((n,i)=>f.writeInt32LE(n,192+4*i))
  a.write('WWA4')
  ;[71,0,3,3,0,0,1,250000,17,22,0].forEach((n,i)=>a.writeInt32LE(n,4+4*i))
  a.write('ID32AGE1',48)
  for(let i=0;i<3;i++){
    a.writeUInt16LE(i===1?3000:40500,64+16*i)
    a.writeUInt16LE(7500+i,66+16*i)
    a.writeUInt16LE(15000,68+16*i)
    a.writeUInt32LE(500+i,112+4*i)
  }
  writeFileSync(film,f)
  writeFileSync(impact,a)
  execFileSync(process.execPath,['tools/film/crop.mjs',film,impact,out])
  const mesh=gunzipSync(readFileSync(join(out,'00071.wwf.gz')))
  assert.equal(mesh.readUInt32LE(8),3)
  assert.deepEqual(mesh.subarray(64,160),f.subarray(96,192))
  assert.deepEqual([0,1,2].map(i=>mesh.readUInt32LE(160+i*4)),[0,1,2])
  const water=gunzipSync(readFileSync(join(out,'00071.wwa.gz')))
  assert.equal(water.readUInt32LE(12),2)
  assert.deepEqual(water.subarray(64),Buffer.concat([a.subarray(64,80),a.subarray(96,116),a.subarray(120)]))
})
