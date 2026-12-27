import {mkdirSync,readFileSync,writeFileSync,statSync,renameSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {readMesh,distanceGrid} from './mesh.mjs'
import {side,points,bedSide,layout,waterBytes,header,spray,maxBytes} from '../../examples/foam-web.js'

const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(x,hi))
const byte=x=>Math.round(clamp(x)*255)
function check(ok,msg){
  if(!ok)throw Error(msg)
}
function floats(bytes,offset,length,name){
  const data=new Float32Array(bytes.buffer,bytes.byteOffset+offset,length)
  for(let i=0;i<length;i++)if(!Number.isFinite(data[i]))throw Error(name+' non-finite value at '+i)
  return data
}
function read(path,size,limit=size){
  const n=statSync(path).size
  check(n>=size&&n<=limit,path+' unexpected byte count '+n)
  return readFileSync(path)
}
export function frameData(file,meta,index,vertices){
  const bytes=read(file+'.wfp',32,512*1024**2)
  const h=new Uint32Array(bytes.buffer,bytes.byteOffset,8)
  const [magic,key,n,faces,count,fps,res,seed]=h
  check(magic===0x31504657&&index===key&&fps===24&&res===meta.res&&seed===(meta.seed>>>0),file+' WFP1 header mismatch')
  check(n>=3&&faces&&bytes.length===32+24*n+12*faces+36*count+20480,file+' invalid WFP1 capacity')
  const position=floats(bytes,32,6*n,file)
  const indices=new Uint32Array(bytes.buffer,bytes.byteOffset+32+24*n,faces*3)
  for(let i=0;i<indices.length;i++)check(indices[i]<n,file+' triangle index outside surface')
  const particles=floats(bytes,32+24*n+12*faces,count*9,file)
  const field=(ext,num)=>floats(read(file+ext,num*4),0,num,file+ext)
  const jets=read(file+'.wfj',0,36*100000)
  check(jets.length%36===0,file+' partial jet')
  return {position,indices,particles,fields:field('.wfs',9*n),life:field('.wfl',n),air:field('.wfa',n),
    wet:read(file+'.wet',vertices),run:field('.wfr',vertices),jets:floats(jets,0,jets.length/4,file+'.wfj')}
}

// Sample every full-resolution triangle on a common XZ lattice. Retain
// the upper envelope and the nearest exit beneath it, including folds.
export function project(frame,solid){
  const {position:p,indices,fields,air,life}=frame
  const top=new Float32Array(points).fill(-1),bottom=new Float32Array(points).fill(-1)
  const data=new Float32Array(points*12),r=(side-1)/2
  const ns=new Float32Array(p.length/2)
  for(let f=0;f<indices.length;f+=3){
    const a=indices[f]*6,b=indices[f+1]*6,c=indices[f+2]*6
    const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2]
    const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2]
    for(let j=f;j<f+3;j++){
      const i=indices[j]*3
      ns[i]+=v*z-w*y;ns[i+1]+=w*x-u*z;ns[i+2]+=u*y-v*x
    }
  }
  for(let i=0;i<ns.length;i+=3){
    const len=Math.hypot(ns[i],ns[i+1],ns[i+2])||1
    ns[i]/=len;ns[i+1]/=len;ns[i+2]/=len
  }
  for(let pass=0;pass<2;pass++)for(let f=0;f<indices.length;f+=3){
    const a=indices[f],b=indices[f+1],c=indices[f+2]
    const x=(p[6*a]+1)*r,z=(.5-p[6*a+1])*r
    const dx=(p[6*b]-p[6*a])*r,dz=(p[6*a+1]-p[6*b+1])*r
    const ex=(p[6*c]-p[6*a])*r,ez=(p[6*a+1]-p[6*c+1])*r
    const det=dx*ez-ex*dz
    if(pass?det<=1e-10:det>=-1e-10)continue
    const right=Math.min(side-1,x+Math.max(0,dx,ex)),end=Math.min(side-1,z+Math.max(0,dz,ez))
    for(let j=Math.max(0,Math.ceil(z+Math.min(0,dz,ez)));j<=end;j++)
      for(let i=Math.max(0,Math.ceil(x+Math.min(0,dx,ex)));i<=right;i++){
        const u=((i-x)*ez-(j-z)*ex)/det,v=((j-z)*dx-(i-x)*dz)/det,w=1-u-v
        if(Math.min(u,v,w)<-1e-6)continue
        const k=i+j*side,o=12*k,h=w*p[6*a+2]+u*p[6*b+2]+v*p[6*c+2]
        if(pass){
          if(h<top[k]-.0001)bottom[k]=Math.max(bottom[k],h)
          continue
        }
        if(h<=top[k]||h<-.19)continue
        top[k]=h
        const sample=(arr,stride,d)=>w*arr[a*stride+d]+u*arr[b*stride+d]+v*arr[c*stride+d]
        data[o]=h
        data[o+2]=sample(ns,3,0)
        data[o+3]=-sample(ns,3,1)
        const rho=sample(fields,9,0),age=sample(fields,9,1),edge=sample(fields,9,2)
        const fold=clamp((rho-1.6)/5)*clamp(1.16-1.42*age)
        data[o+6]=clamp(sample(life,1,0)*clamp(.65+.43*edge-.5*age+.28*fold))
        data[o+7]=clamp(.66*fold+.34*sample(air,1,0))
        for(let l=0;l<2;l++){
          data[o+8+2*l]=sample(fields,9,3+3*l)-(i/r-1)
          data[o+9+2*l]=-sample(fields,9,4+3*l)-(j/r-.5)
        }
      }
  }
  // Extend beneath solids and through the half-cell margin. Never
  // connect a missing sample to the bottom of the tank.
  const queue=new Int32Array(points)
  let end=0
  for(let k=0;k<points;k++)if(top[k]>-.2){
    queue[end++]=k
    data[k*12+4]=clamp(top[k]-Math.max(-.4,bottom[k]))
  }
  check(end>points*.08,'Empty or insufficient water surface')
  for(let j=0;j<end;j++){
    const k=queue[j]
    for(const i of [k-side,k+side,k%side?k-1:-1,k%side<side-1?k+1:-1]){
      if(i<0||i>=points||top[i]>-.2)continue
      top[i]=top[k]
      data.copyWithin(i*12,k*12,k*12+12)
      queue[end++]=i
    }
  }
  for(let k=0;k<points;k++){
    const x=k%side,z=Math.floor(k/side),o=k*12
    const distance=solid.at(x/r-1,top[k],z/r-.5)
    data[o+5]=clamp(.5-distance/.14)
    let sum=0,num=0
    for(let j=Math.max(0,z-1);j<=Math.min(side-1,z+1);j++)
      for(let i=Math.max(0,x-1);i<=Math.min(side-1,x+1);i++){
        sum+=top[j*side+i];num++
      }
    data[o]=.56*top[k]+.44*sum/num
  }
  // Limit isolated spikes from spray or vertical cap faces. Relax the
  // hidden skirt more strongly than peaks surrounded by open water.
  const before=data.slice()
  for(let pass=0;pass<3;pass++){
    before.set(data)
    for(let k=0;k<points;k++){
      const o=12*k,x=k%side
      const a=x?o-12:o,b=x===side-1?o:o+12
      const c=k<side?o:o-12*side,d=k>=points-side?o:o+12*side
      const near=clamp(data[o+5]*2)
      for(const f of [0,2,3,4]){
        const mid=(before[a+f]+before[b+f]+before[c+f]+before[d+f])*.25
        const delta=before[o+f]-mid
        const mix=f===0?(.11+.58*near):(.18+.43*near)
        data[o+f]=mid+(1-mix)*(f?delta:clamp(delta,-.034,.034))
      }
    }
  }
  return data
}

function packRock(body,out,start,solid){
  const {positions:p,indices:t}=body,n=new Float32Array(p.length)
  for(let i=0;i<t.length;i+=3){
    const a=3*t[i],b=3*t[i+1],c=3*t[i+2]
    const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2]
    const x=p[c]-p[a],y=p[c+1]-p[a+1],z=p[c+2]-p[a+2]
    for(const j of [a,b,c]){
      n[j]+=v*z-w*y;n[j+1]+=w*x-u*z;n[j+2]+=u*y-v*x
    }
  }
  // Diffuse the normals on the welded cage before quantising them.
  // This removes diagonal highlights from irregular triangle fans.
  for(let pass=0;pass<3;pass++){
    const next=new Float32Array(n.length)
    for(let i=0;i<t.length;i++){
      const a=3*t[i],b=3*t[i%3===2?i-2:i+1]
      for(let d=0;d<3;d++)next[a+d]+=n[b+d]
    }
    for(let i=0;i<n.length;i++)n[i]=.45*n[i]+.55*next[i]/6
  }
  for(let j=0;j<p.length;j+=3){
    const o=header+10*(start+j/3)
    const length=Math.hypot(n[j],n[j+1],n[j+2])||1
    for(let d=0;d<3;d++){
      check(Math.abs(p[j+d])<2,'Rock outside quantisation bounds')
      out.writeInt16LE(Math.round(p[j+d]*16384),o+2*d)
      out[o+6+d]=byte(.5+.5*n[j+d]/length)
    }
    let light=0
    for(const s of [.05,.11,.23,.41]){
      light+=clamp(solid.at(p[j]+s*n[j]/length,p[j+1]+s*n[j+1]/length,p[j+2]+s*n[j+2]/length)/s)
    }
    out[o+9]=byte(.18+.205*light)
  }
}

function packFrame(out,offset,info,f,data,source){
  const wet=new Float32Array(source.length)
  const indices=new Uint16Array(out.buffer,header+10*info.rocks,info.indices)
  for(let k=0;k<wet.length;k++)wet[k]=clamp(Math.max(f.wet[source[k]]/255,f.run[source[k]]))
  const sum=new Float32Array(wet.length),degree=new Uint16Array(wet.length)
  for(let i=0;i<indices.length;i++){
    const a=indices[i],b=indices[i%3===2?i-2:i+1]
    sum[a]+=wet[b];degree[a]++
  }
  for(let k=0;k<data.length;k+=12){
    const o=offset+k
    out.writeUInt16LE(Math.round(clamp(data[k]+.4)*65535),o)
    out[o+2]=byte(.5+.5*data[k+2])
    out[o+3]=byte(.5+.5*data[k+3])
    for(let d=4;d<8;d++)out[o+d]=byte(data[k+d])
    for(let d=8;d<12;d++)out[o+d]=clamp(Math.round(128+data[k+d]*512),0,255)
  }
  for(let i=0;i<source.length;i++){
    out[offset+waterBytes+(i>>1)]|=Math.round(7*wet[i]+8*sum[i]/(degree[i]||1))<<(4*(i&1))
  }
  let used=0
  function launch(x,y,z,v,r){
    if(used===spray||Math.abs(x)>1||y<-.4||y>.6||z<-.5||z>1.5)return
    const o=offset+info.stride-8*spray+8*used++
    out.writeUInt16LE(Math.round((x+1)*32767.5),o)
    out.writeUInt16LE(Math.round((y+.4)*65535),o+2)
    out.writeUInt16LE(Math.round((z+.5)*32767.5),o+4)
    out[o+6]=clamp(Math.round(128+v*32),0,255)
    out[o+7]=byte(r)
  }
  const jets=f.jets,p=f.particles
  for(let i=0;i<jets.length&&used<64;i+=9){
    const t=jets[i+7],g=9.81/info.scale
    launch(jets[i]+t*jets[i+3],jets[i+2]+t*(jets[i+5]-.5*g*t),-jets[i+1]-t*jets[i+4],jets[i+5]-g*t,1)
  }
  let count=0
  for(let i=0;i<p.length;i+=9)if(p[i+8]===2)count++
  const step=Math.min(1,(spray-used)/(count||1))
  let weight=0
  for(let i=0;i<p.length;i+=9)if(p[i+8]===2){
    weight+=step
    if(weight>=1){
      weight--
      launch(p[i],p[i+2],-p[i+1],p[i+6],Math.min(.86,.13+p[i+3]*info.scale*114))
    }
  }
}

export function build(dir,output){
  const meta=JSON.parse(read(dir+'/scene.json',2,65536))
  const {first,last,metresPerUnit:scale=1,chartFrames,seed,res}=meta
  check(meta.format==='WFP1'&&meta.fields==='WFS2'&&meta.fps===24&&meta.mesh&&meta.life&&meta.fans&&meta.impact&&
    [1,2].includes(scale)&&chartFrames===8&&[seed,res,first,last,meta.frames].every(Number.isSafeInteger)&&
    first>=0&&last<meta.frames&&res>=12&&res<=128,'Expected mesh WFP1/WFS2 export')
  const scene=readMesh(join(dir,'scene.wgm'))
  check((scene.metresPerUnit??1)===scale,'Mesh scale mismatch')
  const rocks=scene.bodies.filter(b=>b.kind!=='bed')
  const total=list=>list.reduce((s,b)=>s+b.positions.length/3,0)
  const info=layout(last-first+1,total(rocks),rocks.reduce((s,b)=>s+b.indices.length,0))
  info.scale=scale
  const out=Buffer.alloc(info.length)
  out.write('WFW1')
  ;[side,info.count,info.rocks,info.indices,scale,chartFrames,first].forEach((v,i)=>out.writeUInt32LE(v,4+4*i))
  const solid=distanceGrid(scene.bodies,64)
  const source=[]
  let index=header+10*info.rocks,base=0
  for(const body of scene.bodies){
    const count=body.positions.length/3
    if(body.kind!=='bed'){
      const start=source.length
      packRock(body,out,start,solid)
      for(const i of body.indices){out.writeUInt16LE(i+start,index);index+=2}
      for(let i=0;i<count;i++)source.push(base+i)
    }
    base+=count
  }
  const bed=scene.bodies.filter(b=>b.kind==='bed')
  check(bed.length,'Missing bed')
  const floor=distanceGrid(bed,64)
  for(let z=0;z<bedSide;z++)for(let x=0;x<bedSide;x++){
    let h=0
    for(let i=0;i<4;i++)h=clamp(h-floor.at(2*x/(bedSide-1)-1,h,2*z/(bedSide-1)-.5),-.4,0)
    out[index++]=byte(-h*2)
    out[index++]=48
    out[index++]=128
  }
  // Paint a non-periodic relief atlas from gravel to cobbles. Keep
  // elevation separate for the refracted hit and the moving light.
  let state=seed
  function random(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  for(let i=0;i<7900;i++){
    const x=random()*bedSide,z=random()*bedSide
    const radius=1+(i/7900)**9*random()*23,b=.55+.4*random()
    const angle=random()*6.28,cs=Math.cos(angle),sn=Math.sin(angle)
    const light=.28+.64*random(),hue=random()
    for(let j=Math.max(0,Math.ceil(z-radius));j<=Math.min(bedSide-1,z+radius);j++)
      for(let k=Math.max(0,Math.ceil(x-radius));k<=Math.min(bedSide-1,x+radius);k++){
        const dx=(k-x)/radius,dz=(j-z)/radius
        const u=dx*cs+dz*sn,v=(dz*cs-dx*sn)/b
        const q=Math.abs(u)**2.4+Math.abs(v)**2.4
        if(q>=1)continue
        const o=info.start-bedSide**2*3+3*(k+j*bedSide)
        const height=Math.sqrt(1-q)
        out[o]=Math.max(0,out[o]-Math.round(radius*height))
        out[o+1]=byte(light*(.16+.63*height-.45*dx+.15*dz))
        out[o+2]=byte(hue)
      }
  }
  let peak=0
  for(let i=first;i<=last;i++){
    const file=join(dir,String(i).padStart(5,'0'))
    const f=frameData(file,meta,i,base)
    const data=project(f,solid)
    packFrame(out,info.start+(i-first)*info.stride,info,f,data,source)
    peak=Math.max(peak,f.position.length/6)
  }
  const packed=gzipSync(out,{level:6})
  check(packed.length<=maxBytes,'Compressed cache exceeds 12 MB')
  mkdirSync(dirname(output),{recursive:true})
  writeFileSync(output+'.part',packed)
  renameSync(output+'.part',output)
  return {frames:info.count,peak,bytes:packed.length,raw:out.length}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  if(process.argv.length!==4)throw Error('Usage: node tools/foam/web.mjs FILM_DIRECTORY OUTPUT.wfw')
  console.log(build(process.argv[2],process.argv[3]))
}
