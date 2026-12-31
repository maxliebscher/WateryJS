// Run from the repository root. Two JSON records per page, a cold and a warm
// visit in one fresh browser. Times are ms from navigation.
// --build=<dir> only writes the instrumented bundle, --dist=<dir> measures one.
import { baseline } from './start-reference.mjs'
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const pages = {
  ...Object.fromEntries('creek rapids falls lake rain shore'.split(' ').map(k => [k,'?scene='+k])),
  snell:'?scene=lake&view=snell&env=original', ride:'?scene=shore&study=barrel&view=ride',
  frost:'?scene=falls&study=frost',
  ...Object.fromEntries('swash lagoon mangrove swell offshore skiff connected freeze icicles glacier pack'.split(' ').map(k => [k,'?study='+k])),
  ...Object.fromEntries('lab courses still barrel reef-life ice ice-studies living above'.split(' ').map(k => [k,'examples/'+k+'.html']))
}
const options = process.argv.slice(2), selected = options.filter(k => !k.startsWith('--'))
const software = options.includes('--software')
const value = key => options.find(k=>k.startsWith(`--${key}=`))?.slice(key.length+3)
const args = ['--enable-unsafe-webgpu']
if (software) args.push('--enable-features=Vulkan','--enable-unsafe-swiftshader','--use-angle=swiftshader',
  '--use-vulkan=swiftshader','--disable-vulkan-surface','--use-webgpu-adapter=swiftshader')

// Instrument the pinned Three build in a temporary production bundle only.
const plugin = {
  name:'start-profile',
  transform(code,id) {
    if (!id.endsWith('/three.webgpu.js')) return
    if (!code.includes('this.prebuild();')) throw Error('Check NodeBuilder hooks for this revision')
    return code.replace(/async buildAsync\(\) \{\s*this\.prebuild\(\);[\s\S]*?this\.buildUpdateNodes\(\);/,section=>
      section.replaceAll('await yieldToMain();','const paused=performance.now();await yieldToMain();idle+=performance.now()-paused;'))
      .replaceAll('this.prebuild();','const startBuild=performance.now();let idle=0;this.prebuild();')
      .replaceAll('this.buildUpdateNodes();','this.buildUpdateNodes();globalThis.recordBuild(this,startBuild,idle);')
  }
}
function observe() {
  const now = () => performance.now()
  const data = window.profile = {graphs:[],shaders:[],pipelines:[],dispatches:[],readbacks:[],frames:0,worstGap:null,errors:[]}
  const sources = new Map(), modules = new WeakMap()
  function source(code) {
    if (!sources.has(code)) sources.set(code,sources.size)
    return sources.get(code)
  }
  window.recordBuild = (builder,start,idle) => {
    const ms = now()-start-idle
    const stages = [builder.vertexShader,builder.fragmentShader,builder.computeShader].filter(Boolean).map(source)
    data.graphs.push({start,ms,idle,name:builder.material?.name || builder.material?.type,stages})
  }
  // Animation callbacks show main-thread stalls, submissions show missing pictures.
  data.gaps = []
  const gap = (kind,from,to) => { if (data.firstFrame && from >= data.firstFrame && to-from > 34) data.gaps.push([kind,Math.round(from),Math.round(to-from)]) }
  let tick = now()
  requestAnimationFrame(function next() { const t = now(); gap('raf',tick,t); tick = t; requestAnimationFrame(next) })
  new PerformanceObserver(l=>{ for (const e of l.getEntries()) (data.tasks ??= []).push([Math.round(e.startTime),Math.round(e.duration)]) }).observe({type:'longtask',buffered:true})
  let previous, acquired = false
  function frame(queue) {
    const t = now()
    data.frames++
    if (previous !== undefined) { data.worstGap = Math.max(data.worstGap,t-previous); gap('submit',previous,t) }
    previous = t
    data.firstSubmit ??= t
    if (data.frames !== 1) return
    const presented = () => requestAnimationFrame(() => { data.firstFrame = now() })
    if (!queue) return presented()
    queue.onSubmittedWorkDone().then(() => {
      data.firstGPU = now()
      presented()
    },e => { data.errors.push(String(e)); window.failure = 'First submission failed' })
  }
  function wrap(proto,key,run) {
    const original = proto[key]
    proto[key] = function(...args) { return run(() => original.apply(this,args),args[0],this) }
  }
  if (window.GPUDevice) {
    wrap(GPUBuffer.prototype,'mapAsync',(call,mode,buffer) => {
      if (data.frames || !(mode & GPUMapMode.READ)) return call()
      const row = {label:buffer.label,bytes:buffer.size,start:now()}
      data.readbacks.push(row)
      const result = call()
      result.then(()=>{ row.ms = now()-row.start },e=>{ row.error = String(e) })
      return result
    })
    wrap(GPUCanvasContext.prototype,'getCurrentTexture',(call,_,ctx) => {
      if (ctx.canvas.isConnected) acquired = true
      return call()
    })
    wrap(GPUQueue.prototype,'submit',(call,_,queue) => {
      const result = call()
      if (acquired) {
        acquired = false
        frame(queue)
      }
      return result
    })
    wrap(GPUDevice.prototype,'createShaderModule',(call,d,device) => {
      const start = now(), result = call(), ms = now()-start
      const info = device.adapterInfo
      data.adapter ??= [info.vendor,info.architecture,info.description,info.isFallbackAdapter]
      modules.set(result,data.shaders.length)
      data.shaders.push({start,ms,label:d.label,id:source(d.code),bytes:new TextEncoder().encode(d.code).length})
      return result
    })
    const pipelines = new WeakMap(), active = new WeakMap()
    wrap(GPUComputePassEncoder.prototype,'setPipeline',(call,pipeline,pass) => {
      active.set(pass,pipelines.get(pipeline))
      return call()
    })
    for (const method of ['dispatchWorkgroups','dispatchWorkgroupsIndirect']) {
      wrap(GPUComputePassEncoder.prototype,method,(call,_,pass) => {
        if (!data.frames) data.dispatches.push({start:now(),pipeline:active.get(pass)})
        return call()
      })
    }
    for (const kind of ['Render','Compute']) for (const suffix of ['','Async']) {
      const method = 'create'+kind+'Pipeline'+suffix
      wrap(GPUDevice.prototype,method,(call,d) => {
        const stages = [d.vertex,d.fragment,d.compute].filter(Boolean).map(s => [modules.get(s.module),s.entryPoint])
        const row = {method,label:d.label,stages,start:now()}
        const index = data.pipelines.push(row)-1
        const result = call()
        const end = pipeline => {
          row.ms = now()-row.start
          if (pipeline) pipelines.set(pipeline,index)
        }
        if (suffix) result.then(end,e => { end(); data.errors.push(String(e)) })
        else end(result)
        return result
      })
    }
  }
  // Legacy examples have no WGSL. Count one default-framebuffer draw per animation tick.
  let drawn = false
  for (const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
    wrap(WebGL2RenderingContext.prototype,key,(call,_,gl) => {
      const result = call()
      if (!drawn && gl.canvas.isConnected && !gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)) {
        drawn = true
        frame()
        requestAnimationFrame(() => { drawn = false })
      }
      return result
    })
  }
}
async function measure(name,base) {
  const browser = await chromium.launch({args,executablePath:process.env.CHROMIUM,headless:!options.includes('--headed')})
  try {
    const context = await browser.newContext({viewport:software?{width:480,height:270}:{width:1920,height:1080}})
    // Start the GPU process first, as it is in any browser that is already open.
    const idle = await context.newPage()
    await idle.route('**/idle.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await idle.goto(base+'idle.html')
    await idle.evaluate(async()=>{ await (await navigator.gpu?.requestAdapter())?.requestDevice() })
    for (const visit of options.includes('--cold') ? ['cold'] : ['cold','warm']) await open(name,base,context,visit)
  } finally { await browser.close() }
}
async function open(name,base,context,visit) {
  const url = new URL(pages[name],base)
  url.searchParams.set(name==='living'?'webgpu':'gpu','1')
  const errors = [], page = await context.newPage()
  try {
    page.on('console',m => {
      if (m.location().url.endsWith('/favicon.ico')) return
      if (m.type()==='error' || /GPUValidationError/.test(m.text())) errors.push(m.location().url+' '+m.text().slice(0,500))
    })
    page.on('pageerror',e => errors.push(e.message))
    await page.addInitScript(observe)
    await page.goto(url.href,{waitUntil:'commit'})
    await page.waitForFunction(() => window.failure || window.profile?.firstFrame,null,{timeout:90000})
      .catch(e => errors.push(e.message))
    await page.waitForTimeout(software?2000:4000)
    await page.waitForFunction(()=>window.failure || window.profile.pipelines.every(r=>r.ms!==undefined),null,{timeout:30000})
      .catch(e=>errors.push(e.message))
    const p = await page.evaluate(() => ({...window.profile,failure:window.failure,surface:(window.ready?.surface??window.study?.water?.stats?.surface)?.shown,marks:performance.getEntriesByType('mark').map(m=>[m.name,m.startTime])}))
    p.errors.push(...errors)
    p.loaded = await page.evaluate(() => performance.getEntriesByType('resource').reduce((t,e)=>Math.max(t,e.responseEnd),0))
    p.graphMs = p.graphs.reduce((sum,g)=>sum+g.ms,0)
    p.backend = p.adapter ? 'webgpu' : p.frames ? 'webgl2' : 'unknown'
    p.pipelineCount = p.pipelines.length
    p.pending = p.pipelines.filter(r=>r.ms===undefined).length
    // three asks again for a pipeline it has when a shared material changes
    // sides. That one is in the cache and says nothing about the start.
    const known = new Set(), fresh = p.pipelines.filter(r => {
      const key = [r.label,...r.stages.map(([module,entry]) => p.shaders[module]?.id+entry)].join('/')
      return known.has(key) && !r.method.endsWith('Async') ? false : known.add(key)
    })
    p.lastPipeline = p.pending ? null : fresh.reduce((t,r)=>Math.max(t,r.start+r.ms),0)
    p.readyEstimate = p.firstFrame && !p.pending ? Math.max(p.firstFrame,p.lastPipeline,...p.marks.filter(([k])=>k.endsWith('ready')).map(([,t])=>t)) : null
    p.repeatBuilds = p.graphs.length-new Set(p.graphs.map(g=>g.stages.join('/'))).size
    p.beforeFirst = p.pipelines.filter(r=>r.start<=p.firstSubmit).length
    console.log(JSON.stringify({name,visit,baseline:options.includes('--baseline'),...p}))
  } finally { await page.close() }
}
const kept = value('build') ?? value('dist')
const outDir = kept ? resolve(kept) : await mkdtemp(join(tmpdir(),'watery-profile-'))
let server
try {
  if (!value('dist')) await build({base:'./',plugins:options.includes('--baseline')?[baseline,plugin]:[plugin],build:{outDir,emptyOutDir:true},logLevel:'error'})
  if (value('build')) process.exit()
  server = await preview({build:{outDir},preview:{host:'127.0.0.1',port:Number(value('port') ?? 4173)},logLevel:'error'})
  for (const name of selected.length?selected:Object.keys(pages)) {
    if (!Object.hasOwn(pages,name)) throw Error('Unknown page '+name)
    await measure(name,server.resolvedUrls.local[0]).catch(e => console.log(JSON.stringify({name,error:e.message})))
  }
} finally {
  await server?.close()
  if (!kept) await rm(outDir,{recursive:true,force:true})
}
