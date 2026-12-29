import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'

function summarize(rows){
  const summary={}
  const fields=new Set(rows.flatMap(r=>Object.keys(r.passes)))
  fields.add('sumMs')
  for(const key of fields){
    const times=rows.map(r=>key==='sumMs'?r.sumMs:r.passes[key]??0).sort((a,b)=>a-b)
    const n=times.length
    summary[key]={mean:times.reduce((a,b)=>a+b)/n,
      median:(times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2,p95:times[Math.ceil(n*.95)-1]}
  }
  return summary
}

// Keep the production batch and the instrumented breakdown separate.
// Percentages use means to include kernels below timer resolution.
function computeBudget(summary){
  const kernels=summary.diagnostic
  const cost=names=>names.reduce((ms,key)=>ms+kernels[key].mean,0)
  const groups={
    launch:cost(['reach','arrive']),
    basin:cost(['pool','bubbles']),
    lightAndSurface:cost(['photons','extinction','publish']),
    sprayAndOrdering:cost(['particles','prefix','scatter'])
  }
  const total=Object.values(groups).reduce((a,b)=>a+b,0)
  const shares={}
  for(const key of Object.keys(groups))shares[key]=total?100*groups[key]/total:null
  return {productionMs:summary.batched.compute,diagnosticMeanMs:groups,diagnosticPercent:shares}
}

const software=process.argv.includes('--software')
const timingOnly=process.argv.includes('--timings-only')
const study=process.argv.includes('--side')
const motion=study&&process.argv.includes('--motion')
const width=motion?512:software&&timingOnly?320:software?864:1920
const dir=process.argv.slice(2).find(arg=>!arg.startsWith('--'))||'fall-frames'
const tiers=['high','medium','low']
const quality=tiers.find(q=>process.argv.includes('--'+q))||'high'
const server=await createServer({server:{host:'127.0.0.1'}})
let browser
try{
  await server.listen()
  const args=['--enable-unsafe-webgpu']
  if(software)args.push('--enable-features=Vulkan','--enable-unsafe-swiftshader',
    '--use-angle=swiftshader','--use-vulkan=swiftshader','--disable-vulkan-surface','--use-webgpu-adapter=swiftshader')
  browser=await chromium.launch({args,executablePath:process.env.CHROME,
    channel:process.env.CHROME?undefined:'chrome',headless:software})
  const page=await browser.newPage({viewport:{width,height:width*9/16}})
  let failure
  await page.addInitScript(()=>{
    addEventListener('unhandledrejection',event=>{window.captureError=String(event.reason)})
  })
  page.on('console',m=>{console.log(m.text());if(m.type()==='error'||/GPUValidationError/.test(m.text()))failure=m.text()})
  page.on('pageerror',e=>{console.error(e);failure=e.message})
  const url=server.resolvedUrls.local[0]+'examples/coupled.html?film&width='+width+(software?'&quick':'')
  async function load(tier){
    await page.goto(url+'&quality='+tier)
    if(failure)throw Error(failure)
    await page.waitForFunction(()=>window.stats||window.captureError,null,{timeout:120000})
    const error=await page.evaluate(()=>window.captureError)
    if(error||failure)throw Error(error||failure)
    const [fallback,bufferBytes,atlasWidth,atlasHeight]=await page.evaluate(()=>window.stats)
    if(!software&&fallback)throw Error('Software adapter detected during hardware capture')
    return {fallback,bufferBytes,atlasWidth,atlasHeight}
  }
  if(timingOnly||(!software&&!study)){
    await mkdir(dir,{recursive:true})
    const report={width,height:width*9/16,software,unit:'ms',ticksPerFrame:8,
      notes:'Batched sums include the host scene and exclude inter-pass gaps, copies and PNG encoding. Diagnostic frames separate the paired hydraulic kernels. Prefix includes cumulative light columns. Diagnostic totals include extra pass overhead. Zeros can reflect timer quantization.',
      tiers:{}}
    for(const tier of tiers){
      const info=await load(tier)
      const result=await page.evaluate(n=>window.profile(n),software?1:20)
      if(failure)throw Error(failure)
      const summary={},byCamera={}
      if(result.available)for(const mode of ['batched','diagnostic']){
        const rows=result[mode]
        summary[mode]=summarize(rows)
        byCamera[mode]={}
        for(const view of ['side','lip','pool']){
          byCamera[mode][view]=summarize(rows.filter(row=>row.view===view))
        }
      }
      const compute=result.available?computeBudget(summary):null
      report.tiers[tier]={...info,...result,summary,byCamera,compute}
      if(compute)console.log(tier,'compute median (ms)',compute.productionMs.median,
        'diagnostic shares (%)',compute.diagnosticPercent)
      console.log(tier,result.available?'timestamps collected':result.reason)
      await writeFile(dir+'/gpu-times.json',JSON.stringify(report,null,2))
    }
  }
  if(!timingOnly){
    console.log(await load(quality))
    const views=study?['side']:['side','lip','pool']
    for(const name of views)await mkdir(dir+'/'+name,{recursive:true})
    for(let i=0;i<(motion?8:software?1:300);i++)for(const name of views){
      const data=await page.evaluate(([t,view])=>window.frame(t,view),[(software?Number(process.env.TIME||2.4):3)+i/(motion?3.5:30),name])
      if(failure)throw Error(failure)
      if(!data)throw Error('Missing capture')
      await writeFile(dir+'/'+name+'/'+String(i).padStart(4,'0')+'.png',Buffer.from(data,'base64'))
      if(failure)throw Error(failure)
    }
    if(software&&!study){
      const audit=await page.evaluate(()=>window.measure())
      console.log(audit)
      const repeat=await page.evaluate(async t=>{
        window.frame(t,'pool')
        const paused=await window.measure()
        window.frame(0,'lip')
        window.frame(t,'side')
        return [paused,await window.measure()]
      },Number(process.env.TIME||2.4))
      if(repeat.some(m=>JSON.stringify(m)!==JSON.stringify(audit)))throw Error('Replay mismatch')
      if(!(Math.abs(audit.error)<.0001*audit.expected))throw Error('Water balance failed')
    }
  }
  const captureError=await page.evaluate(()=>window.captureError)
  if(captureError)throw Error(captureError)
  if(failure)throw Error(failure)
}finally{await browser?.close();await server.close()}
