import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'

const software=process.argv.includes('--software')
const timingOnly=process.argv.includes('--timings-only')
const study=process.argv.includes('--side')
const motion=study&&process.argv.includes('--motion')
const width=motion?512:software?864:1920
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
    await page.waitForFunction(()=>window.stats)
    const [fallback,bufferBytes,atlasWidth,atlasHeight]=await page.evaluate(()=>window.stats)
    if(!software&&fallback)throw Error('Software adapter detected during hardware capture')
    return {fallback,bufferBytes,atlasWidth,atlasHeight}
  }
  if(timingOnly||(!software&&!study)){
    await mkdir(dir,{recursive:true})
    const report={width,height:width*9/16,software,unit:'ms',ticksPerFrame:8,
      notes:'Batched sums include the host scene and exclude inter-pass gaps, copies and PNG encoding. Diagnostic passes split dispatches on alternate frames and sum each kernel over the frame. Zeros can reflect timer quantization.',
      tiers:{}}
    for(const tier of tiers){
      const info=await load(tier)
      const result=await page.evaluate(n=>window.profile(n),software?1:20)
      if(failure)throw Error(failure)
      const summary={}
      if(result.available)for(const mode of ['batched','diagnostic']){
        const rows=result[mode]
        const fields=new Set(rows.flatMap(r=>Object.keys(r.passes)))
        fields.add('sumMs')
        summary[mode]={}
        for(const key of fields){
          const times=rows.map(r=>key==='sumMs'?r.sumMs:r.passes[key]??0).sort((a,b)=>a-b)
          summary[mode][key]={mean:times.reduce((a,b)=>a+b)/times.length,
            median:times[Math.floor(times.length/2)],p95:times[Math.ceil(times.length*.95)-1]}
        }
      }
      report.tiers[tier]={...info,...result,summary}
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
