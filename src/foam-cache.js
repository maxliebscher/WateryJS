export function readFoamFrame(buffer){
  const header=new DataView(buffer)
  const res=header.getUint16(4,true),bubbles=header.getUint32(12,true)
  const magic=header.getUint32(0),size=(res*2+2)**2*(res+2)
  const motion=magic===0x57464334,legacy=magic===0x57464332
  const wet=legacy?0:20480,offset=228+size+bubbles*8+wet
  const markers=(buffer.byteLength-offset-(motion?bubbles*4:0))/(motion?9:8)
  if((!legacy&&!motion&&magic!==0x57464333)||res<12||res>128||header.getUint16(6,true)!==24||
      markers<0||!Number.isInteger(markers)||(legacy&&markers!==0))throw new Error('Invalid foam frame')
  return {res,film:wet?new Uint8Array(buffer,offset-wet,wet):null,
    markers:new Uint16Array(buffer,offset,markers*4),
    vertical:motion?new Int8Array(buffer,offset+markers*8,markers):null,
    airMotion:motion?new Int8Array(buffer,offset+markers*9,bubbles*4):null,
    high:new Uint8Array(buffer,16+size+bubbles*8,211),frame:header.getUint32(8,true),
    density:new Uint8Array(buffer,16,size),
    bubbles:new Uint16Array(buffer,16+size,bubbles*4)}
}

// One vertex per crossing cube, at the centroid of its edge crossings.
// Stitch the four incident cubes around each crossed positive axis.
export function surfaceNet(res){
  const n=2*res+2,m=res+2,slab=n*m
  const ids=new Int32Array(n*slab),offsets=[1,n,slab]
  const capacity=Math.min(ids.length,60*res*res)
  const position=new Float32Array(capacity*3),normal=new Float32Array(capacity*3)
  const indices=new Uint32Array(capacity*18)
  const sums=new Float32Array(capacity*3)
  let vertices=0,count=0
  function build(field,iso=84){
    vertices=count=0
    ids.fill(-1)
    for(let k=0;k<n-1;k++)for(let j=0;j<m-1;j++)for(let i=0;i<n-1;i++){
      const q=i+n*j+slab*k
      let code=0
      for(let t=0;t<8;t++)if(field[q+(t&1)+(t&2?n:0)+(t&4?slab:0)]>=iso)code|=1<<t
      if(!code||code===255)continue
      if(vertices>=capacity)throw Error('Surface capacity exceeded')
      let x=0,y=0,z=0,dx=0,dy=0,dz=0,w=0
      for(let a=0;a<3;a++){
        const d=offsets[a],bit=1<<a
        for(let t=0;t<8;t++){
          if(t&bit)continue
          const v=q+(t&1)+(t&2?n:0)+(t&4?slab:0)
          const b=field[v],c=field[v+d]
          if(!a)dx+=b-c
          else if(a===1)dy+=b-c
          else dz+=b-c
          if((b>=iso)===(c>=iso))continue
          const s=(iso-b)/(c-b)
          x+=a===0?s:t&1
          y+=a===1?s:t>>1&1
          z+=a===2?s:t>>2
          w++
        }
      }
      const p=vertices*3,l=1/(Math.sqrt(dx*dx+dy*dy+dz*dz)||1)
      position[p]=(i+x/w-.5)/res-1
      position[p+1]=(j+y/w-.5)/res-.4
      position[p+2]=(k+z/w-.5)/res-.5
      normal[p]=dx*l;normal[p+1]=dy*l;normal[p+2]=dz*l
      ids[q]=vertices++

      for(let a=0;a<3;a++){
        if((!i&&a!==0)||(!j&&a!==1)||(!k&&a!==2))continue
        if((field[q]>=iso)===(field[q+offsets[a]]>=iso))continue
        const u=offsets[(a+1)%3],v=offsets[(a+2)%3]
        const b=ids[q-u],c=ids[q-u-v],d=ids[q-v]
        if(b<0||c<0||d<0)continue
        indices[count++]=ids[q];indices[count++]=field[q]>=iso?b:d;indices[count++]=c
        indices[count++]=ids[q];indices[count++]=c;indices[count++]=field[q]>=iso?d:b
      }
    }
    // Smooth only across actual edges. Opposite sides of an overturning
    // sheet may be closer in space than adjacent samples on the same side.
    sums.fill(0,0,vertices*3)
    for(let i=0;i<count;i++){
      const p=indices[i]*3,q=indices[i%3===2?i-2:i+1]*3
      const w=Math.max(0,normal[p]*normal[q]+normal[p+1]*normal[q+1]+normal[p+2]*normal[q+2])
      sums[p]+=normal[q]*w
      sums[p+1]+=normal[q+1]*w
      sums[p+2]+=normal[q+2]*w
    }
    for(let p=0;p<vertices*3;p+=3){
      const x=normal[p]*2+sums[p],y=normal[p+1]*2+sums[p+1],z=normal[p+2]*2+sums[p+2]
      const inv=1/(Math.sqrt(x*x+y*y+z*z)||1)
      normal[p]=x*inv;normal[p+1]=y*inv;normal[p+2]=z*inv
    }
    return count
  }
  return {build,position,normal,indices,get vertices(){return vertices}}
}
