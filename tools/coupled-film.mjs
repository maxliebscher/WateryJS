import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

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
const reference=process.argv.find(a=>a.startsWith('--compare='))?.slice(10)
const width=motion?512:process.argv.includes('--native')?1920:software&&timingOnly?320:software?864:1920
const dir=process.argv.slice(2).find(arg=>!arg.startsWith('--'))||'fall-frames'
if(reference&&resolve(reference)===resolve(dir))throw Error('Use a separate output directory for comparisons')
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
    await page.goto(url+'&quality='+tier,{timeout:120000})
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
      if(result.available&&!software)for(const [view,passes] of Object.entries(byCamera.batched)){
        console.log(tier,view,'GPU median ms',Object.fromEntries(
          Object.entries(passes).map(([name,value])=>[name,value.median])))
      }
      const compute=result.available?computeBudget(summary):null
      const belowTarget=result.available&&tier==='high'
        ?Object.values(byCamera.batched).every(view=>view.sumMs.median<3):null
      report.tiers[tier]={...info,...result,summary,byCamera,compute,belowTarget:software?null:belowTarget}
      if(compute)console.log(tier,'compute median (ms)',compute.productionMs.median,
        'diagnostic shares (%)',compute.diagnosticPercent)
      console.log(tier,result.available?'timestamps collected':result.reason)
      await writeFile(dir+'/gpu-times.json',JSON.stringify(report,null,2))
    }
  }
  // Pixel comparisons use the actual encoded frames. No zoom, second
  // simulation or readback inside a timestamp interval.
  const comparisons=[]
  async function compare(frame,name){
    const paths=['side','pool'].map(view=>'/'+view+'/'+name)
    const inputs=reference?[...paths.map(p=>reference+p),...paths.map(p=>dir+p)]:paths.map(p=>dir+p)
    const files=await Promise.all(inputs.map(path=>readFile(path,'base64')))
    const result=await page.evaluate(async files=>{
      const canvas=document.createElement('canvas')
      const metrics=[]
      let sourceWidth,sourceHeight
      for(let i=0;i<files.length;i++){
        const image=new Image()
        image.src='data:image/png;base64,'+files[i]
        await image.decode()
        const w=image.width,h=image.height
        const a=Math.round(w*.42),b=Math.round(h*.58)
        if(!i){
          sourceWidth=w;sourceHeight=h
          canvas.width=a*files.length;canvas.height=b
        }
        if(w!==sourceWidth||h!==sourceHeight)throw Error('Use matching capture resolutions')
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        const x=Math.round(w*(i%2 ? .436 : .341)),y=Math.round(h*(i%2 ? .145 : .238))
        ctx.drawImage(image,x,y,a,b,a*i,0,a,b)
        const pixels=ctx.getImageData(a*i,0,a,b).data
        let white=0,edge=0,change=0
        const prior=i>=2?ctx.getImageData(a*(i-2),0,a,b).data:null
        for(let j=0;j<pixels.length;j+=4){
          const l=(pixels[j]+2*pixels[j+1]+pixels[j+2])/4
          if(l>220)white++
          if((j/4)%a)edge+=Math.abs(l-(pixels[j-4]+2*pixels[j-3]+pixels[j-2])/4)
          if(prior)change+=Math.abs(l-(prior[j]+2*prior[j+1]+prior[j+2])/4)
        }
        metrics.push({view:i%2?'pool':'side',reference:i<files.length-2,x,y,width:a,height:b,
          brightFraction:white/(a*b),horizontalContrast:edge/((a-1)*b),meanAbsoluteDifference:prior?change/(a*b):null})
      }
      return {metrics,png:canvas.toDataURL('image/png').split(',')[1]}
    },files)
    await mkdir(dir+'/near',{recursive:true})
    await writeFile(dir+'/near/'+name,Buffer.from(result.png,'base64'))
    comparisons.push({frame,metrics:result.metrics})
    await writeFile(dir+'/near/comparison.json',JSON.stringify({quality,width,comparisons},null,2))
  }
  if(!timingOnly){
    console.log(await load(quality))
    const views=study?['side']:['side','lip','pool']
    for(const name of views)await mkdir(dir+'/'+name,{recursive:true})
    for(let i=0;i<(motion?8:software?1:300);i++)for(const name of views){
      const data=await page.evaluate(([t,view])=>window.frame(t,view),[(software?Number(process.env.TIME||2.4):3)+i/(motion?3.5:30),name])
      if(failure)throw Error(failure)
      if(!data)throw Error('Missing capture')
      const file=String(i).padStart(4,'0')+'.png'
      await writeFile(dir+'/'+name+'/'+file,Buffer.from(data,'base64'))
      if(name==='pool'&&(i%60===0||i===299))await compare(i,file)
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
