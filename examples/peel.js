// Fixed topology in the translating contact frame. X is shoreward, Z along the crest.
export function decode(buffer,lite=false){
  const h=new DataView(buffer)
  const count=h.getUint32(4,true), stored=h.getUint32(8,true), cols=h.getUint32(12,true)
  const width=(cols-2)*2
  if(h.getUint32(0)!==0x57424c31||count!==24||stored!==145||![193,321].includes(cols)||
     buffer.byteLength<=20+count*stored*width*2||(buffer.byteLength-20-count*stored*width*2)%20)throw Error('Invalid phased surface')
  const input=new Int16Array(buffer,20,count*stored*width)
  const sources=new Float32Array(buffer,20+input.byteLength)
  // Refine only the silhouette visible through the near tube. Uniform
  // cubic interpolation preserves every original sample and end cap.
  const rows=stored+(lite?0:48),size=rows*width
  const data=lite?input:new Int16Array(count*size)
  if(!lite)for(let f=0;f<count;f++){
    let out=f*size
    for(let i=0;i<stored;i++){
      const start=(f*stored+i)*width
      data.set(input.subarray(start,start+width),out)
      out+=width
      if(i<38||i>=62)continue
      for(let step=1;step<=2;step++){
        const t=step/3
        for(let j=start;j<start+width;j++){
          const a=input[j-width],b=input[j],c=input[j+width],d=input[j+2*width]
          const v=b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
          data[out++]=Math.round(Math.max(-32768,Math.min(32767,v)))
        }
      }
    }
  }
  const stride=cols+2, length=rows*stride
  const positions=new Float32Array(length*3),normals=new Float32Array(length*3)
  const triangles=[]
  for(let i=0;i<rows-1;i++)for(let j=0;j<stride;j++){
    const a=i*stride+j,b=i*stride+(j+1)%stride
    triangles.push(a,a+stride,b,b,a+stride,b+stride)
  }
  // The terminal sections are horizontal. Fan from the lower rear corner.
  const end=length-stride
  for(let j=0;j<stride-2;j++){
    const a=(cols+1+j)%stride,b=(a+1)%stride
    triangles.push(cols,a,b,end+cols,end+b,end+a)
  }
  const index=new Uint16Array(triangles)
  function sample(t){
    const phase=(t%count+count)%count,i=Math.floor(phase),u=phase-i
    let a=size*i,b=size*((i+1)%count)
    for(let row=0;row<rows;row++){
      const section=lite||row<=38?row:row>=110?row-48:38+(row-38)/3
      const z=row===0?180:row===rows-1?-180:5-section/8
      for(let j=0;j<stride;j++){
        const k=(row*stride+j)*3
        if(j>0&&j<cols-1){
          positions[k]=(data[a]+u*(data[b]-data[a]))/4096
          positions[k+1]=(data[a+1]+u*(data[b+1]-data[a+1]))/4096
          a+=2;b+=2
        }else{
          positions[k]=j===0||j===cols+1?180:-180
          positions[k+1]=j>=cols?-6:2.4
        }
        positions[k+2]=z
      }
    }
    // Centred tangents avoid triangle diagonal highlights.
    for(let i=0;i<length;i++){
      const k=i*3,j=i%stride
      const l=j?k-3:k,r=j<cols-1?k+3:k
      const f=i>=stride?k-stride*3:k,g=i<length-stride?k+stride*3:k
      const dx=positions[r]-positions[l],dy=positions[r+1]-positions[l+1]
      const x=positions[f]-positions[g],y=positions[f+1]-positions[g+1],z=positions[f+2]-positions[g+2]
      const nx=z*dy,ny=-z*dx,nz=y*dx-x*dy
      const scale=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-20)
      normals[k]=nx*scale;normals[k+1]=j<cols?ny*scale:-1;normals[k+2]=nz*scale
    }
  }
  return {sample,index,positions,normals,sources,count,rows,stride,speed:h.getFloat32(16,true)}
}

// Intersect the actual interpolated row at lens height. The first interval
// in front of the rear wall ends at the lip if it reaches this height.
export function lens(wave){
  const p=wave.positions,begin=38*wave.stride*3
  let left=-Infinity,right=4
  for(let i=begin+3;i<begin+(wave.stride-3)*3;i+=3){
    const y=p[i+1],h=p[i-2]
    if((y>2.84)===(h>2.84))continue
    const x=p[i]+(p[i-3]-p[i])*(2.84-y)/(h-y)
    if(left===-Infinity)left=x
    else{right=x;break}
  }
  if(!Number.isFinite(left)||!(right-left>.23))throw Error('Insufficient tube clearance')
  const margin=Math.min(.29,(right-left)*.5)
  return Math.max(left+margin,Math.min(2.36,right-margin))
}
