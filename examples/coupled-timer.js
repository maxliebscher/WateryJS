// Capture-only. Normal playback never splits passes, waits, or maps a buffer.
// Validate the recorded commands independently of the scheduler's loop.
// A missing tick or an uninstrumented pass invalidates the sample.
export function checkCoverage(start,end,split,passes,dispatches){
  const perTick=split?['reach','arrive','pool','bubbles']:['supply','receive']
  const view=['photons','extinction','particles','prefix','publish','scatter']
  const expected=8*perTick.length+view.length
  if(end-start!==8 || passes!==(split?expected:1) || dispatches.length!==expected)
    throw Error('Incomplete waterfall timestamp coverage')
  const counts={}
  for(let i=0;i<expected;i++){
    const name=dispatches[i]
    if(name!==(i<8*perTick.length?perTick[i%perTick.length]:view[i-8*perTick.length]))
      throw Error('Unexpected waterfall dispatch '+name)
    counts[name]=(counts[name]??0)+1
  }
  return {startTick:start,endTick:end,ticks:end-start,computePasses:passes,dispatches:expected,counts}
}

// A depth copy may restart a stage. Track each interval, but reject
// an incomplete frame even if another stage produced extra intervals.
export function checkStages(passes){
  for(const name of ['canyonAndReach','curtainAndSpray','basinSurface','composite']){
    if(!Number.isFinite(passes[name]))throw Error('Missing capture stage '+name)
  }
}

export async function benchmark(renderer, draw, samples, first, fall) {
  const backend=renderer.backend,{device}=backend
  if(!device.features.has('timestamp-query'))return {available:false,reason:'timestamp-query unavailable'}
  const capacity=64,bytes=capacity*16
  const querySet=device.createQuerySet({type:'timestamp',count:2*capacity})
  const resolve=device.createBuffer({size:bytes,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})
  const read=device.createBuffer({size:bytes,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  const descriptors=Array.from({length:capacity},(_,i)=>({timestampWrites:{
    querySet,beginningOfPassWriteIndex:2*i,endOfPassWriteIndex:2*i+1
  }}))
  const names=new Array(capacity)
  let count=0,renders=0
  const timer={
    split:false,
    stamp(name){
      if(count===capacity)throw Error('Too many GPU passes for capture')
      names[count]=name
      return descriptors[count++]
    }
  }
  const key=Symbol.for('wateryjs.cascade.profile')
  const prototype=GPUCommandEncoder.prototype
  const begin=prototype.beginRenderPass
  // Depth copies can reopen a Three render pass with the same descriptor.
  // Assign a fresh pair at each actual begin, even on a restart.
  function timedRender(desc){
    if(desc.timestampWrites)throw Error('Concurrent timestamp measurement')
    if(!timer.stage)throw Error('Missing capture stage')
    renders++
    desc.timestampWrites=timer.stamp(timer.stage).timestampWrites
    try{return begin.call(this,desc)}
    finally{desc.timestampWrites=undefined}
  }
  const compute=prototype.beginComputePass
  const pass=GPUComputePassEncoder.prototype
  const setPipeline=pass.setPipeline,dispatch=pass.dispatchWorkgroups
  let passes=0,current=''
  const dispatched=[]
  function timedCompute(desc){
    if(desc?.timestampWrites?.querySet!==querySet)throw Error('Missing compute timestamps')
    passes++
    return compute.call(this,desc)
  }
  function pipeline(p){
    current=p.label
    return setPipeline.call(this,p)
  }
  function record(x,y,z){
    dispatched.push(current)
    return dispatch.call(this,x,y,z)
  }
  async function frame(t,view,split){
    const start=fall.tick
    dispatched.length=passes=0
    count=renders=0
    timer.stage=null
    timer.split=split
    backend[key]=timer
    prototype.beginRenderPass=timedRender
    prototype.beginComputePass=timedCompute
    pass.setPipeline=pipeline
    pass.dispatchWorkgroups=record
    try{draw(t,view)}
    finally{
      prototype.beginRenderPass=begin
      prototype.beginComputePass=compute
      pass.setPipeline=setPipeline
      pass.dispatchWorkgroups=dispatch
      delete backend[key]
    }
    const coverage=checkCoverage(start,fall.tick,split,passes,dispatched)
    if(!renders||!count)throw Error('No render passes measured')
    const enc=device.createCommandEncoder()
    enc.resolveQuerySet(querySet,0,count*2,resolve,0)
    enc.copyBufferToBuffer(resolve,0,read,0,count*16)
    device.queue.submit([enc.finish()])
    await read.mapAsync(GPUMapMode.READ)
    try{
      const data=new BigUint64Array(read.getMappedRange())
      const row={view,t,coverage,passes:{},sumMs:0}
      for(let i=0;i<count;i++){
        const elapsed=Number(data[i*2+1]-data[i*2])/1e6
        if(elapsed<0)throw Error('Inverted GPU timestamps')
        row.passes[names[i]]=(row.passes[names[i]]??0)+elapsed
        row.sumMs+=elapsed
      }
      checkStages(row.passes)
      row.computeSpanMs=Number(data[2*passes-1]-data[0])/1e6
      return row
    }finally{read.unmap()}
  }
  const batched=[],diagnostic=[]
  try{
    draw(first,'side')
    await device.queue.onSubmittedWorkDone()
    let index=0
    for(const view of ['side','lip','pool']){
      draw(first+(++index)/30,view)
      await device.queue.onSubmittedWorkDone()
      for(let n=0;n<samples;n++){
        batched.push(await frame(first+(++index)/30,view,false))
        diagnostic.push(await frame(first+(++index)/30,view,true))
      }
    }
    return {available:true,batched,diagnostic}
  }finally{read.destroy();resolve.destroy();querySet.destroy()}
}
