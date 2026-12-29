import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'

const software=process.argv.includes('--software')
const width=software?768:1920
const dir=process.argv[2]||'fall-frames'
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
  page.on('console',m=>{console.log(m.text());if(m.type()==='error'||/GPUValidationError/.test(m.text()))failure=m.text()})
  page.on('pageerror',e=>{console.error(e);failure=e.message})
  await page.goto(server.resolvedUrls.local[0]+'examples/coupled.html?film&width='+width)
  if(failure)throw Error(failure)
  await page.waitForFunction(()=>window.stats)
  console.log(await page.evaluate(()=>window.stats))
  const views=['side','lip','pool']
  for(const name of views)await mkdir(dir+'/'+name,{recursive:true})
  for(let i=0;i<(software?1:300);i++)for(const name of views){
    const data=await page.evaluate(([t,view])=>window.frame(t,view),[(software?Number(process.env.TIME||.85):3)+i/30,name])
    if(failure)throw Error(failure)
    await writeFile(dir+'/'+name+'/'+String(i).padStart(4,'0')+'.png',Buffer.from(data,'base64'))
    if(failure)throw Error(failure)
  }
  if(software){
    const audit=await page.evaluate(()=>window.measure())
    console.log(audit)
    if(!(Math.abs(audit.error)<.0001*audit.expected))throw Error('Water balance failed')
  }
}finally{await browser?.close();await server.close()}
