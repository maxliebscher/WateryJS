import {spawnSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'

export function plan([view='tube',first='50',last=first,samples='96',mode='render',...extra]){
  if(!['tube','outside','headland','sheet','collapse'].includes(view) ||
     !['render','build','export'].includes(mode) || extra.length ||
     ![first,last,samples].every(x=>/^[1-9]\d*$/.test(x)&&Number.isSafeInteger(+x)) ||
     +first<32 || +last>79 || +first>+last)
    throw Error('Expected view, first and last frame (32..79), samples and render|export|build')
  const root='.barrel-cache'
  const raw=root+'/g14', peel=root+'/peel15', film=root+'/film15', impact=root+'/impact16-stable'
  const steps=[]
  if(mode==='build')steps.push([process.execPath,'tools/barrel/gpu.mjs',raw,'14','6138','80','16'])
  if(mode!=='render'){
    steps.push([process.execPath,'tools/film/peel.mjs',raw,peel],
      [process.execPath,'tools/film/wave-export.mjs',peel,film,'32','79'],
      [process.execPath,'tools/film/impact.mjs',peel,impact,'32','79','8000000'])
  }
  steps.push(['blender','-b','--factory-startup','--python-exit-code','1','--python',
    'tools/film/wave.py','--',film,view,first,last,root+'/png17/'+view,samples])
  return {steps,impact}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const {steps,impact}=plan(process.argv.slice(2))
  for(const [command,...args] of steps){
    const result=spawnSync(command,args,{stdio:'inherit',env:{...process.env,WATERY_IMPACT:impact}})
    if(result.error)throw result.error
    if(result.status!==0)process.exit(result.status??1)
  }
}
