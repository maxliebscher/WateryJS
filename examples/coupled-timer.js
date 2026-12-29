// Capture-only. Normal playback never splits passes, waits, or maps a buffer.
export async function benchmark(renderer, draw, samples, first) {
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
    desc.timestampWrites=timer.stamp('render'+renders++).timestampWrites
    try{return begin.call(this,desc)}
    finally{desc.timestampWrites=undefined}
  }
  async function frame(t,view,split){
    count=renders=0
    timer.split=split
    backend[key]=timer
    prototype.beginRenderPass=timedRender
    try{draw(t,view)}
    finally{
      prototype.beginRenderPass=begin
      delete backend[key]
    }
    if(!renders||!count)throw Error('No render passes measured')
    const enc=device.createCommandEncoder()
    enc.resolveQuerySet(querySet,0,count*2,resolve,0)
    enc.copyBufferToBuffer(resolve,0,read,0,count*16)
    device.queue.submit([enc.finish()])
    await read.mapAsync(GPUMapMode.READ)
    try{
      const data=new BigUint64Array(read.getMappedRange())
      const row={view,t,passes:{},sumMs:0}
      for(let i=0;i<count;i++){
        const elapsed=Number(data[i*2+1]-data[i*2])/1e6
        if(elapsed<0)throw Error('Inverted GPU timestamps')
        row.passes[names[i]]=(row.passes[names[i]]??0)+elapsed
        row.sumMs+=elapsed
      }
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
