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
  for(let k=0;k<waterBytes;k+=12){
    const p=a+k,q=b+k
    surface[k]=((bytes[p]+256*bytes[p+1])*s+(bytes[q]+256*bytes[q+1])*t)/65535-.4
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
