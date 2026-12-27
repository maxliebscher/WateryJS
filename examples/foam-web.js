// WFW1. All offsets are bytes in the uncompressed stream.
export const side=89,points=side*side,triangles=2*(side-1)**2,spray=256,bedSide=384
export const header=32,waterBytes=12*points,maxBytes=11999999
export function layout(count,rocks,indices){
  if(!Number.isInteger(count)||count<1||count>96||!Number.isInteger(rocks)||rocks<3||rocks>65535||
    !Number.isInteger(indices)||indices<3||indices%3||indices>600000)throw Error('Invalid web cache capacity')
  const start=header+rocks*10+indices*2+bedSide**2*3
  const stride=waterBytes+Math.ceil(rocks/2)+spray*8
  const length=start+stride*count
  if(length>maxBytes)throw Error('Web cache exceeds 12 MB')
  return {start,stride,length,count,rocks,indices}
}

export function inspect(bytes){
  if(bytes.length<header)throw Error('Short web header')
  const h=new DataView(bytes.buffer,bytes.byteOffset,header)
  if(h.getUint32(0)!==0x57465731||h.getUint32(4,true)!==side)throw Error('Expected WFW1')
  const info=layout(h.getUint32(8,true),h.getUint32(12,true),h.getUint32(16,true))
  info.scale=h.getUint32(20,true)
  info.period=h.getUint32(24,true)
  info.first=h.getUint32(28,true)
  if(![1,2].includes(info.scale)||info.period!==8)throw Error('Invalid film scale or period')
  return info
}

// Publish whole keys only. The player can start while later keys arrive.
export async function stream(response,ready){
  if(!response.ok)throw Error('Cannot fetch web cache: '+response.status)
  const reader=response.body.pipeThrough(new DecompressionStream('gzip')).getReader()
  let bytes=new Uint8Array(header),used=0,info,keys=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    let pos=0
    if(!info){
      pos=Math.min(header-used,value.length)
      bytes.set(value.subarray(0,pos),used)
      used+=pos
      if(used<header)continue
      info=inspect(bytes)
      const whole=new Uint8Array(info.length)
      whole.set(bytes)
      bytes=whole
    }
    if(used+value.length-pos>bytes.length)throw Error('Excess web data')
    bytes.set(value.subarray(pos),used)
    used+=value.length-pos
    const complete=Math.floor((used-info.start)/info.stride)
    if(complete>keys){
      keys=complete
      ready(bytes,info,keys)
    }
  }
  if(!info||used!==info.length)throw Error('Truncated web cache')
}

// Two staggered material charts reset only at zero weight. Hold the
// outgoing displacement across that single interval to avoid smearing.
export function interpolate(bytes,info,frame,surface,wet,drops){
  const {start,stride,count,first,period,rocks}=info
  const i=Math.floor(frame),j=(i+1)%count,t=frame-i,s=1-t
  const a=start+i*stride,b=start+j*stride
  const reset=(first+j)%period
  const u=j&&reset===0?0:t,v=j&&reset===period/2?0:t
  // Backward differences only use complete keys. Exclude the loop cut.
  const prev=i?a-stride:a
  for(let k=0;k<waterBytes;k+=12){
    const p=a+k,q=b+k
    surface[k]=((bytes[p]+256*bytes[p+1])*s+(bytes[q]+256*bytes[q+1])*t)/65535-.4
    const older=bytes[prev+k]+256*bytes[prev+k+1]
    const current=bytes[p]+256*bytes[p+1],next=bytes[q]+256*bytes[q+1]
    surface[k+1]=((current-older)*s+(j?next-current:0)*t)*24*info.scale/65535
    for(let d=2;d<8;d++)surface[k+d]=bytes[p+d]*s+bytes[q+d]*t
    for(let d=8;d<12;d++)surface[k+d]=(bytes[p+d]-128+(bytes[q+d]-bytes[p+d])*(d<10?u:v))/512
  }
  for(let k=0;k<rocks;k++){
    const p=waterBytes+(k>>1),shift=4*(k&1)
    wet[k]=(((bytes[a+p]>>shift)&15)*s+((bytes[b+p]>>shift)&15)*t)/15
  }
  for(let h=0;h<2;h++){
    let p=(h?b:a)+stride-spray*8
    for(let k=0;k<spray;k++,p+=8){
      const o=(k+spray*h)*4
      drops[o]=(bytes[p]+256*bytes[p+1])/32767.5-1
      drops[o+1]=(bytes[p+2]+256*bytes[p+3])/65535-.4+(t-h)*(bytes[p+6]-128)/768
      drops[o+2]=(bytes[p+4]+256*bytes[p+5])/32767.5-.5
      drops[o+3]=bytes[p+7]*(h?t:s)/255
    }
  }
}

// A bounded, seekable spray fan from each recent rising contact. Evaluate
// the short trajectories directly so pausing or scrubbing needs no state.
const ticks=6,slots=80
export const fanPoints=ticks*slots
export function contactSpray(bytes,info,frame,drops,fans){
  const {start,stride,scale,count}=info
  const head=Math.floor(frame)
  const fade=Math.min(1,count-frame)
  let o=8*spray
  drops.fill(0,o)
  if(fans)fans.fill(0)
  for(let key=head;key>0&&key>head-ticks;key--){
    const t=(frame-key)/24
    const base=start+key*stride
    const stop=o+slots*4
    // Walk the lattice in a scattered order, avoiding a first-row bias.
    for(let k=0,id=key*791%points;k<points&&o<stop;k++,id=(id+1531)%points){
      const p=base+12*id
      const contact=bytes[p+5]
      if(contact<44||contact>122)continue
      const y=bytes[p]+256*bytes[p+1]
      const rise=(y-bytes[p-stride]-256*bytes[p-stride+1])*24*scale/65535
      if(rise<.44)continue
      const hash=Math.imul(id+points*key,0x9e3779b1)>>>0
      const lift=.74+.47*Math.min(2,rise)+.62*(hash&255)/255
      // Contact increases towards rock. Launch back out along its
      // negative gradient, with a deterministic spread about that normal.
      const col=id%side,row=Math.floor(id/side)
      const dx=bytes[p+5-(col?12:0)]-bytes[p+5+(col<side-1?12:0)]
      const dz=bytes[p+5-(row?12*side:0)]-bytes[p+5+(row<side-1?12*side:0)]
      const seed=(hash>>>8&255)/255
      const angle=dx||dz?Math.atan2(dz,dx)+1.4*(seed-.5):seed*6.28
      const speed=.26+.19*Math.min(2,rise)+.38*(hash>>>16&255)/255
      const vx=speed*Math.cos(angle),vz=speed*Math.sin(angle)
      const x=2*col/(side-1)-1,z=2*row/(side-1)-.5
      if(fans){
        const i=(o-8*spray)*2
        fans[i]=x;fans[i+1]=y/65535-.4;fans[i+2]=z;fans[i+3]=t
        fans[i+4]=vx;fans[i+5]=lift;fans[i+6]=vz;fans[i+7]=seed
      }
      drops[o++]=x+vx*t/scale
      drops[o++]=y/65535-.4+t*(lift-4.905*t)/scale
      drops[o++]=z+vz*t/scale
      drops[o++]=fade*Math.min(1,48*t)*(1-4*t)*(.62+.37*(hash>>>24)/255)
    }
    o=stop
  }
}

// Replay the falling part of each contact plume into the local wet film.
// A short history keeps a damp mark above the receding tide even on seeks.
export function splashMarks(bytes,info,frame,levels){
  const {start,stride,count,scale}=info
  const head=Math.floor(frame)
  for(let key=head-2;key>0&&key>=head-15;key--){
    const t=(frame-key)/24
    const base=start+key*stride
    for(let id=0;id<points;id++){
      const p=base+12*id
      if(bytes[p+5]<44||bytes[p+5]>122)continue
      const h=bytes[p]+256*bytes[p+1]
      const rise=(h-bytes[p-stride]-256*bytes[p-stride+1])*24*scale/65535
      if(rise<.44)continue
      const lift=.74+.47*Math.min(2,rise)
      const fall=t-lift/9.81
      if(fall<=0)continue
      const weight=Math.min(1,fall*12)*Math.max(0,1-t*1.6)*Math.min(1,count-frame)
      const reach=h/65535+lift*lift/(19.62*scale)
      levels[4*id+2]=Math.max(levels[4*id+2],Math.round(255*Math.min(1,reach)))
      levels[4*id+3]=Math.max(levels[4*id+3],Math.round(255*weight))
    }
  }
}
