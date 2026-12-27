import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {side,points,triangles,waterBytes,spray,contactSpray,splashMarks,fanPoints,inspect,layout,interpolate,stream} from '../examples/foam-web.js'
import {frameData,project} from '../tools/foam/web.mjs'

const file=readFileSync('public/cove.wfw'),bytes=gunzipSync(file),info=inspect(bytes)
const out=new Float32Array(waterBytes),wet=new Float32Array(info.rocks),drops=new Float32Array(8*spray)
function seek(t){
  interpolate(bytes,info,t,out,wet,drops)
}

test('streamed sample fits budget, publishes complete keys and rejects truncation',async()=>{
  assert.equal(bytes.length,info.length)
  assert.equal(info.count,96)
  assert.ok(file.length<9000000&&bytes.length<12000000)
  assert.ok(layout(96,info.rocks,info.indices).length<12000000)
  assert.throws(()=>layout(97,3,3),/capacity/)
  assert.throws(()=>layout(96,65536,3),/capacity/)
  assert.throws(()=>layout(96,65535,510000),/12 MB/)
  assert.throws(()=>inspect(bytes.subarray(0,22)),/Short/)
  let last=0
  await stream(new Response(file),(data,meta,n)=>{
    assert.ok(n>last&&n<=info.count)
    const end=meta.start+meta.stride*n
    assert.deepEqual(data.subarray(end-128,end),new Uint8Array(bytes.buffer,bytes.byteOffset+end-128,128))
    last=n
  })
  assert.equal(last,info.count)
  await assert.rejects(stream(new Response(file.subarray(0,-10)),()=>{}))
})

test('fixed water topology covers the tank without clipping or empty frames',()=>{
  assert.ok(triangles<=16000&&points<65536)
  const before=new Float32Array(points)
  let motion=0
  for(let i=0;i<info.count;i++){
    seek(i)
    assert.ok(out.every(Number.isFinite)&&wet.every(Number.isFinite)&&drops.every(Number.isFinite))
    let open=0,foam=0,change=0
    for(let k=0;k<points;k++){
      const p=12*k,h=out[p]
      assert.ok(h>-.4&&h<.6)
      if(out[p+4]>24)open++
      if(out[p+6]>64)foam++
      if(k%side)assert.ok(Math.abs(h-out[p-12])<.25)
      if(k>=side)assert.ok(Math.abs(h-out[p-12*side])<.25)
      change+=Math.abs(h-before[k])
      before[k]=h
    }
    assert.ok(open>points*.35&&foam>20)
    if(i)assert.ok(change/points<.055)
    if(i)motion+=change/points
    const a=out[120]
    seek((i+1)%info.count)
    const b=out[120]
    seek(i+.5)
    assert.ok(Math.abs(out[120]-(a+b)/2)<1e-6)
  }
  assert.ok(motion>.04)
  seek(47)
  const fixed=out.slice()
  seek(0);seek(47)
  assert.deepEqual(out,fixed)
})

test('400k film vertices keep 32-bit indices and full coverage at frame 70',t=>{
  const dir=mkdtempSync(join(tmpdir(),'wfw-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const base=join(dir,'00070'),width=633,n=width**2,faces=2*(width-1)**2
  const wfp=Buffer.alloc(32+24*n+12*faces+20480)
  wfp.write('WFP1')
  ;[70,n,faces,0,24,80,6138].forEach((value,i)=>wfp.writeUInt32LE(value,4+4*i))
  const p=new Float32Array(wfp.buffer,32,6*n),idx=new Uint32Array(wfp.buffer,32+24*n,3*faces)
  let cursor=0
  for(let z=0;z<width;z++)for(let x=0;x<width;x++){
    const i=x+z*width
    p[6*i]=2*x/(width-1)-1;p[6*i+1]=.5-2*z/(width-1);p[6*i+2]=.04*z/(width-1)
    if(x&&z){idx.set([i-width-1,i-1,i,i-width-1,i,i-width],cursor);cursor+=6}
  }
  writeFileSync(base+'.wfp',wfp)
  for(const [suffix,length] of Object.entries({wfs:36*n,wfa:4*n,wfl:4*n,wfj:0,wfr:12,wet:3}))
    writeFileSync(base+'.'+suffix,Buffer.alloc(length))
  const read=()=>frameData(base,{res:80,seed:6138},70,3)
  const input=read(),solid={at:()=>1}
  const data=project(input,solid)
  assert.equal(data.length,waterBytes)
  assert.ok(data.at(-12)>.039&&data[0]<.001)
  assert.ok(data[4]>.39)
  assert.throws(()=>project({...input,indices:idx.subarray(0,3)},solid),/Empty/)
  idx[0]=n
  writeFileSync(base+'.wfp',wfp)
  assert.throws(read,/index/)
  idx[0]=0
  writeFileSync(base+'.wfp',wfp)
  writeFileSync(base+'.wfs',Buffer.alloc(1))
  assert.throws(read,/byte count/)
})

test('thickness stops at the underside of a lip above a second pool',()=>{
  const position=new Float32Array(16*6),indices=[]
  for(const [l,y] of [.14,.09,0,-.3].entries()){
    const k=4*l
    for(let i=0;i<4;i++)position.set([i%2*2-1,.5-2*(i>>1),y],6*(k+i))
    if(l%2===0)indices.push(k,k+2,k+1,k+2,k+3,k+1)
    else indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const data=project({position,indices,fields:new Float32Array(144),air:new Float32Array(16),
    life:new Float32Array(16)},{at:()=>1})
  assert.ok(Math.abs(data[4]-.05)<1e-5)
})

test('contact velocity is in metres per second and excludes the loop cut',()=>{
  seek(46)
  const past=out.slice()
  seek(47)
  let impacts=0
  for(let i=0;i<waterBytes;i+=12){
    const speed=(out[i]-past[i])*info.scale*24
    assert.ok(Math.abs(out[i+1]-speed)<1e-5)
    if(out[i+5]>28&&Math.abs(speed)>.3)impacts++
  }
  assert.ok(impacts>10)
  assert.ok(drops.some((v,i)=>i%4===3&&v>.5))
  assert.ok(wet.some(v=>v>.5))
  seek(0)
  for(let i=1;i<waterBytes;i+=12)assert.equal(out[i],0)
  seek(info.count-.00001)
  for(let i=1;i<waterBytes;i+=12)assert.ok(Math.abs(out[i])<.001)
})

test('contact spray is seekable and requires both rising water and a nearby rock',()=>{
  const fan=new Float32Array(8*spray+4*fanPoints)
  const base=8*spray
  contactSpray(bytes,info,47.5,fan)
  const impact=fan.slice()
  assert.ok(fan.filter((v,i)=>i%4===3&&v>0).length>20)
  assert.ok(fan.every(Number.isFinite))
  contactSpray(bytes,info,0,fan)
  assert.ok(fan.every(v=>v===0))
  contactSpray(bytes,info,47.5,fan)
  assert.deepEqual(fan,impact)
  const testBytes=Uint8Array.from(bytes)
  for(let f=42;f<=47;f++){
    const start=info.start+f*info.stride
    for(let i=0;i<waterBytes;i+=12)testBytes[start+i+5]=0
  }
  contactSpray(testBytes,info,47.5,fan)
  assert.ok(fan.subarray(base).every(v=>v===0))
  for(let f=41;f<47;f++){
    const src=info.start+47*info.stride
    testBytes.copyWithin(info.start+f*info.stride,src,src+waterBytes)
  }
  contactSpray(testBytes,info,47.5,fan)
  assert.ok(fan.subarray(base).every(v=>v===0))
})

test('rising contacts launch directional fans and their wet marks decay on seeks',()=>{
  const keys=new Uint8Array(info.length)
  const id=side*20+33,base=info.start+info.stride
  const p=base+12*id
  keys[p+5]=86
  keys[p+12+5]=160
  keys[p+1]=8
  const drops=new Float32Array(8*spray+4*fanPoints)
  const fans=new Float32Array(8*fanPoints)
  contactSpray(keys,info,2,drops,fans)
  const i=fans.findIndex((v,j)=>j%8===5&&v>0)
  assert.ok(i>=5&&fans[i-1]<0)
  const marks=new Uint8Array(4*points)
  splashMarks(keys,info,7,marks)
  assert.ok(marks[id*4+3]>0&&marks[id*4+2]>8)
  for(const frame of [18,0]){
    marks.fill(0)
    splashMarks(keys,info,frame,marks)
    assert.ok(marks.every(x=>x===0))
    contactSpray(keys,info,frame,drops,fans)
    assert.ok(fans.every(x=>x===0))
  }
})
