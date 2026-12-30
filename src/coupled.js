import {createCascade} from './plunge.js'
import {swashTick} from './swash/solver.js'
import {hydraulics,shelfOutlets} from './plunge-flow.js'
import {receiving} from './plunge-pool.js'
import {fallLight} from './plunge-light.js'

// The existing cascade stays usable on WebGL and without compute support.
export async function createCoupledCascade({renderer,spill,bed,
  riverBed=(x,z)=>spill.crest(x),inflow=t=>1.2*Math.max(0,spill.head(t)-spill.stage+.17),
  ledges=[],quality='high',river=40,pool=72}){
  await renderer.init?.()
  if(renderer.isWebGLRenderer||renderer.backend?.isWebGLBackend||!renderer.backend?.device)
    return createCascade({spill,bed})
  const {createDisplay}=await import('./plunge-display.js')
  if(!['high','medium','low'].includes(quality))throw RangeError('Unknown cascade quality')
  const nx=Math.ceil(spill.width/.075-1e-8),cell=spill.width/nx
  const layers=6,rate=240,history=240,particles=quality==='high'?24576:quality==='medium'?16384:9216
  if(cell<.05 || nx>512 || spill.stage-spill.level>3.5 ||
    ![river,pool].every(n=>Number.isInteger(n)&&n>=4&&n<=512))
    throw RangeError('Outside coupled cascade domain')
  const domain={spill,nx,cell,river,pool,rate,history,layers,particles}
  const moving=inflow(0)>0
  const n=nx*river,m=nx*pool
  const terrain=new Float32Array(4*(n+m)),initial=new Float32Array(4*(2*n+(4+layers)*m))
  const rim=new Float64Array(nx).fill(NaN)
  let wet=0,stored=0,supplied=0
  for(let i=0;i<nx;i++){
    const x=spill.centre-spill.width/2+(i+.5)*cell,z=spill.lipZ(x)
    terrain[4*i+3]=spill.level
    for(const ledge of ledges){
      if(x>=ledge.left && x<=ledge.right){
        if(ledge.top>spill.level&&ledge.rim!=null){
          if(!Number.isFinite(ledge.rim)||ledge.rim<=spill.level)throw RangeError('Invalid shelf rim')
          rim[i]=Math.min(ledge.top,ledge.rim)
        }
        terrain[4*i+3]=ledge.top
        terrain[4*(i+nx)+3]=ledge.front
        // Lower rows carry the optional sampled wall instead of requiring
        // any host meshes or geometry imports in the water module.
        let front=ledge.front
        for(let j=0;j<pool;j++){
          const y=(Number.isFinite(rim[i])?rim[i]:ledge.top)-j*cell
          if(ledge.profile&&y>=spill.level)front=Math.max(front,ledge.profile(x,y))
          if(!Number.isFinite(front))throw RangeError('Invalid shelf profile')
          terrain[4*(n+j*nx+i)+3]=front
        }
        // Anticipate a projecting lower stone. A single high probe
        // must not turn a whole ribbon sideways within one grid cell.
        for(let j=pool-2;j>=0;j--){
          const k=4*(n+j*nx+i)+3
          terrain[k]=Math.max(terrain[k],terrain[k+4*nx]-.34*cell)
        }
      }
    }
    for(let j=0;j<river+pool;j++){
      const k=4*(i+nx*j)
      const floor=j>=river?bed(x,spill.start+cell*(j-river)):
        j===river-1?spill.crest(x):riverBed(x,z+cell*(j-river+1))
      const h=Math.max(0,(j>=river?spill.level:spill.head(0))-floor)
      if(!Number.isFinite(h+floor+z)||h>2)throw RangeError('Invalid cascade depth')
      terrain[k]=floor
      terrain[k+2]=z
      if(!j&&h>0){wet++;terrain[k+1]=1}
      initial[k]=h
      stored+=initial[k]*cell*cell
      if(j<river&&moving)initial[k+2]=h*1.2
    }
  }
  // Spare components of the pool bed hold the destination, the first
  // and last possible contributor, and the rim elevation for each lane.
  const outlets=shelfOutlets(rim,cell)
  for(let i=0;i<nx;i++){
    const k=4*(n+i)
    terrain[k+1]=outlets[i]
    terrain[k+2]=terrain[k+4*nx+2]=i
    terrain[k+4*nx+1]=Number.isFinite(rim[i])?rim[i]:terrain[4*i+3]
  }
  for(const [i,dest] of outlets.entries()){
    const k=4*(n+dest)+2
    terrain[k]=Math.min(i,terrain[k])
    terrain[k+4*nx]=Math.max(i,terrain[k+4*nx])
  }
  // Bake potential wake crests from the transverse edges of exposed
  // obstacles. bed.y carries the inlet mask only on the first row.
  for(let j=1;j<river-1;j++)for(let i=1;i<nx-1;i++){
    const k=j*nx+i
    if(initial[4*k]>0)continue
    for(let side=-1;side<=1;side+=2){
      if(initial[4*(k+side)]<=0)continue
      for(let d=1;d<=16&&j+d<river-1;d++){
        const center=i+side*(.8+.51*d)
        for(let x=Math.max(0,Math.floor(center)-2);x<=Math.min(nx-1,Math.ceil(center)+2);x++){
          const a=4*((j+d)*nx+x)+1
          terrain[a]=Math.max(terrain[a],Math.exp(-((x-center)**2)*.82-d*.096))
        }
      }
    }
  }
  // Signed stream function for the two separating edges of a boulder.
  // Reserve the first two rows of bed.w for the shelf dimensions.
  for(let j=1;j<river-2;j++)for(let i=1;i<nx-1;i++){
    const k=j*nx+i
    if(initial[4*k]>0||initial[4*(k+nx)]<=0)continue
    for(let side=-1;side<=1;side+=2){
      if(initial[4*(k+side)]<=0&&initial[4*(k+side+nx)]<=0)continue
      for(let d=1;d<=10&&j+d<river-1;d++)for(let x=Math.max(0,i-4);x<=Math.min(nx-1,i+4);x++){
        const a=4*((j+d)*nx+x)+3
        const radial=(x-i-side*.85)**2+.58*(d-3.5)**2
        terrain[a]+=side*Math.exp(-.32*radial)
      }
    }
  }
  if(!wet)throw RangeError('Dry inlet')
  const {device}=renderer.backend,{queue}=device
  const batch=128,stride=Math.max(256,device.limits.minUniformBufferOffsetAlignment)
  const offsets=Uint32Array.from({length:batch},(_,i)=>i*stride)
  const stamps=new Uint32Array(batch*stride/4),floats=new Float32Array(stamps.buffer)
  const U=GPUBufferUsage,buffers=[]
  let bytes=0,tick=0,disposed=false,display
  function buffer(size,usage=U.STORAGE|U.COPY_DST){
    const b=device.createBuffer({size,usage})
    buffers.push(b);bytes+=size
    return b
  }
  function dispose(){
    if(disposed)return
    disposed=true
    for(const b of buffers)b.destroy()
    display?.dispose()
  }
  try{
    const code=hydraulics(domain)+receiving+fallLight(domain)
    const module=device.createShaderModule({code})
    const visibility=GPUShaderStage.COMPUTE
    const entries=Array.from({length:8},(_,binding)=>({binding,visibility,
      buffer:{type:binding===0?'uniform':binding<3?'read-only-storage':'storage',hasDynamicOffset:binding===0}}))
    entries.push({binding:8,visibility,storageTexture:{format:'rgba16float'}})
    const groupLayout=device.createBindGroupLayout({entries})
    const layout=device.createPipelineLayout({bindGroupLayouts:[groupLayout]})
    const names=['reach','arrive','pool','bubbles','photons','extinction','particles','prefix','publish','scatter','supply','receive']
    const profilerKey=Symbol.for('wateryjs.cascade.profile')
    const stages=await Promise.all(names
      .map(entryPoint=>device.createComputePipelineAsync({label:entryPoint,layout,compute:{module,entryPoint}})))
    const uniform=buffer(stamps.byteLength,U.UNIFORM|U.COPY_DST)
    const floor=buffer(terrain.byteLength)
    const readable=U.STORAGE|U.COPY_DST|U.COPY_SRC
    const state=[buffer(initial.byteLength,readable),buffer(initial.byteLength,readable)]
    const lip=buffer(nx*history*16*5,readable),hit=buffer(m*16)
    const energy=buffer(4*(m*9+particles/2+32)),drops=buffer(48*particles)
    display=createDisplay(renderer,domain)
    const view=renderer.backend.get(display.atlas).texture.createView()
    const groups=state.map((s,i)=>{
      const entries=[uniform,floor,s,state[1-i],lip,hit,energy,drops].map((buffer,binding)=>({
        binding,resource:binding?{buffer}:{buffer,size:32}}))
      entries.push({binding:8,resource:view})
      return device.createBindGroup({layout:groupLayout,entries})
    })
    queue.writeBuffer(floor,0,terrain)
    const blocks=size=>Math.ceil(size/64)
    const work=[blocks(n),nx,blocks(m),blocks(m*layers),blocks(m),blocks(nx*history),
      blocks(particles),32+Math.ceil(m/128),blocks(n+m+nx*history),blocks(particles),
      nx+blocks(n),blocks(m*(layers+1))]
    const commands=[null]
    function reset(){
      queue.writeBuffer(state[0],0,initial)
      const encoder=device.createCommandEncoder()
      encoder.clearBuffer(lip);encoder.clearBuffer(hit)
      commands[0]=encoder.finish();queue.submit(commands)
      tick=0;supplied=0
    }
    reset()
    function update(seconds,camera){
      if(disposed)throw Error('Disposed cascade')
      const target=swashTick(seconds,rate)
      if(target>0x7fffffff)throw RangeError('Cascade clock overflow')
      display.clock.value=target/rate
      if(target<tick)reset()
      camera.updateWorldMatrix(true,false)
      const v=camera.matrixWorldInverse.elements
      do{
        const count=Math.min(batch-1,target-tick),last=tick+count===target
        for(let j=0;j<count;j++){
          const a=j*stride/4
          floats[a+1]=inflow((tick+j)/rate)/(wet*cell)
          if(!(floats[a+1]>=0&&floats[a+1]<=2))throw RangeError('Invalid inflow')
        }
        const encoder=device.createCommandEncoder()
        if(last)encoder.clearBuffer(energy)
        // Only the capture tool splits the batch for diagnostic timing.
        const profile=renderer.backend[profilerKey]
        const split=profile?.split
        let pass=split?null:encoder.beginComputePass(profile?.stamp('compute'))
        for(let j=0;j<=count;j++){
          if(j===count&&!last)break
          const a=j*stride/4
          stamps[a]=j<count?tick:Math.max(0,tick-1)
          floats[a+4]=v[2];floats[a+5]=v[6];floats[a+6]=v[10];floats[a+7]=v[14]
          if(!split)pass.setBindGroup(0,groups[tick%2],offsets,j,1)
          // Diagnostic frames keep separate timestamps for the four
          // component kernels. Production has two dependent stages.
          const first=j===count?4:split?0:10
          const end=j===count?10:split?4:12
          for(let f=first;f<end;f++){
            if(split){
              pass=encoder.beginComputePass(profile.stamp(names[f]))
              pass.setBindGroup(0,groups[tick%2],offsets,j,1)
            }
            pass.setPipeline(stages[f]);pass.dispatchWorkgroups(work[f])
            if(split)pass.end()
          }
          if(j<count){supplied+=floats[a+1]*wet*cell/rate;tick++}
        }
        if(!split)pass.end()
        queue.writeBuffer(uniform,0,stamps,0,(count+Number(last))*stride/4)
        commands[0]=encoder.finish();queue.submit(commands)
      }while(tick<target)
    }
    // Optional asynchronous audit. Never called by the render loop.
    async function measure(){
      if(disposed)throw Error('Disposed cascade')
      const at=tick,expected=stored+supplied
      const read=device.createBuffer({size:initial.byteLength+lip.size,usage:U.COPY_DST|U.MAP_READ})
      try{
        const encoder=device.createCommandEncoder()
        encoder.copyBufferToBuffer(state[at%2],0,read,0,initial.byteLength)
        encoder.copyBufferToBuffer(lip,0,read,initial.byteLength,lip.size)
        queue.submit([encoder.finish()])
        await read.mapAsync(GPUMapMode.READ)
        const data=new Float32Array(read.getMappedRange())
        let reach=0,basin=0,flight=0,outlet=0
        for(let i=0;i<n;i++)reach+=data[4*i]*cell*cell
        for(let i=0;i<m;i++){
          basin+=data[4*(i+n)]*cell*cell
          outlet+=data[4*(i+n+m*(1+layers))+2]
        }
        for(let age=0;age<Math.min(at,history);age++){
          const t=age/rate,drop=9.81*(t+Math.expm1(-.34*t)/.34)/.34
          for(let i=0;i<nx;i++){
            const k=initial.length+4*(nx*((at-1-age)%history)+i)
            if(data[k+1]>spill.level+drop)flight+=data[k]*cell/rate
          }
        }
        return {tick:at,reach,basin,flight,outlet,expected,error:reach+basin+flight+outlet-expected}
      }finally{read.destroy()}
    }
    return {measure,object:display.object,atlas:display.atlas,receiver:display.receiver,update,dispose,
      domain,bufferBytes:bytes,get tick(){return tick}}
  }catch(error){dispose();throw error}
}
