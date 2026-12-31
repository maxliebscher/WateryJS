// Compare actual node outputs with the original code in the same browser.
// Substitute only changed modules in memory. Keep the checkout untouched.
import { baseline } from './start-reference.mjs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const pages = {
  lagoon:'study=lagoon', creek:'scene=creek', snell:'scene=lake&view=snell', shore:'scene=shore'
}
const selected = process.argv.slice(2).filter(k=>!k.startsWith('--'))
const args = ['--enable-unsafe-webgpu']
if (process.argv.includes('--software')) args.push('--enable-features=Vulkan','--enable-unsafe-swiftshader',
  '--use-angle=swiftshader','--use-vulkan=swiftshader','--disable-vulkan-surface','--use-webgpu-adapter=swiftshader')
const browser = await chromium.launch({args,executablePath:process.env.CHROMIUM})
// The progress callback forces the original, one-pack-at-a-time path.
// Include partial packs, a band boundary and an unused extra layer.
async function compareAtlas(base) {
  const page = await browser.newPage()
  const url = base+'readback.html'
  await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto(url)
  const stats = await page.evaluate(async()=>{
    const {bakeWaveAtlas}=await import('/src/wave-compute.js')
    const {waterBands}=await import('/src/spectrum.js')
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    try {
      const bands=waterBands.map((b,i)=>({...b,n:32,frames:i?13:37}))
      const options={device,backend:'webgpu',bands,extraLayers:1,seed:6138}
      const a=await bakeWaveAtlas({...options,onProgress(){}})
      const b=await bakeWaveAtlas(options)
      let max=0
      for (let i=0;i<a.data.length;i++) max=Math.max(max,Math.abs(a.data[i]-b.data[i]))
      return {bytes:a.data.length,max,distinct:new Set(a.data).size}
    } finally { device.destroy() }
  })
  console.log('Atlas',stats)
  assert.ok(stats.distinct>20 && stats.max===0)
  await page.close()
}

async function sample(original,names) {
  const expose = { name:'readback', transform(code,id) {
    if (/\/demo\/(main|water-lab)\.js$/.test(id)) return code+'\nwindow.OutputTarget=T.RenderTarget'
  }}
  const server = await createServer({plugins:original?[baseline,expose]:[expose],logLevel:'error',server:{host:'127.0.0.1',hmr:false}})
  const result = {}
  try {
    await server.listen()
    if (!original) await compareAtlas(server.resolvedUrls.local[0])
    for (const name of names) {
      assert.ok(Object.hasOwn(pages,name))
      const page = await browser.newPage({viewport:{width:256,height:144}})
      const errors = []
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{ if (/GPUValidationError|TSL:/.test(m.text())) errors.push(m.text().slice(0,200)) })
      await page.goto(server.resolvedUrls.local[0]+'?gpu&frame=2.1&seed=6138&bake=cpu&lean&dpr=1&'+pages[name],{waitUntil:'commit'})
      await page.waitForFunction(()=>window.failure||window.ready,null,{timeout:120000})
      result[name] = await page.evaluate(async()=>{
        if (window.failure) throw Error(window.failure)
        if (!study.r.backend.isWebGPUBackend) throw Error('Expected native WebGPU')
        const {r,scene,camera,water}=study
        const target = new OutputTarget(256,144)
        try {
          water.render(scene,camera,2.1,target)
          return Array.from(await r.readRenderTargetPixelsAsync(target,0,0,256,144))
        } finally { target.dispose() }
      })
      assert.ok(new Set(result[name]).size>20,'Blank output for '+name)
      assert.ok(errors.length===0,errors.join('\n'))
      console.log(original?'261a222':'working tree',name)
      await page.close()
    }
  } finally { await server.close() }
  return result
}
try {
  const names = selected.length?selected.filter(k=>k!=='atlas'):Object.keys(pages)
  const before = await sample(true,names), after = await sample(false,names)
  for (const name of names) {
    const a=before[name], b=after[name]
    assert.equal(a.length,b.length)
    let sum=0, max=0, changed=0
    const colours = new Set()
    for (let i=0;i<a.length;i++) {
      if (i%4===3) continue
      colours.add(a[i])
      const error=Math.abs(a[i]-b[i])
      sum+=error
      max=Math.max(max,error)
      if (error) changed++
    }
    const mean=sum/(a.length*.75)
    console.log({name,pixels:a.length/4,changed,max,mean})
    assert.ok(colours.size>20 && max<=1 && mean<.01,'Unexpected or blank image for '+name)
  }
} finally { await browser.close() }
