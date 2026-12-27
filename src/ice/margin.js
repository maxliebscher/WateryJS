import {BufferGeometry,Float32BufferAttribute} from 'three'
import {randomStream} from './fracture.js'

// One indexed patch in the same local XY frame as the bed. The shader
// adds local Z to the shared anchor elevation encoded in V.
// U above 1 marks a relief feature and encodes its baked light level.
export function iceMargin(cover,size,seed,light,puddle=false){
  const {data,width:n}=cover.image,r=randomStream(seed+8921)
  const xyz=[],uv=[],ids=[]
  let anchor=0
  function vertex(x,y,h,light){
    xyz.push(x*size,-y*size,h*size)
    uv.push(2+light,anchor)
    return uv.length/2-1
  }
  // Anchor each detail to its host triangle. Match the fixed mip and
  // bilinear texture coordinates used for displacement in the vertex shader.
  const spacing=1.12/(light?192:448)
  function sample(i,j,channel=3){
    const x=Math.min(n-1,Math.max(0,(i*spacing+.5)*n-.5))
    const y=Math.min(n-1,Math.max(0,(j*spacing+.5)*n-.5))
    const u=Math.min(n-2,Math.floor(x)),v=Math.min(n-2,Math.floor(y)),a=x-u,b=y-v
    const k=4*(u+n*v)+channel
    return (data[k]*(1-a)+data[k+4]*a)*(1-b)
      +(data[k+4*n]*(1-a)+data[k+4*n+4]*a)*b
  }
  function elevation(i,j){
    const wet=puddle?0:sample(i,j,2)/255
    return (sample(i,j)-64)/255*(puddle?.042:.059-.056*wet)*size
  }
  function surface(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    const left=elevation(i,j+1),right=elevation(i+1,j)
    return u+v<=1?elevation(i,j)*(1-u-v)+left*v+right*u
      :elevation(i+1,j+1)*(u+v-1)+left*(1-u)+right*(1-v)
  }
  if(puddle){
    // A chipped shelf rides up over the inner lip. Reuse the optical
    // coordinates of the impact plates for its top, bevel and sides.
    const corners=[[-.023,.014],[-.008,.031],[.008,.028],[.015,.009],
      [.026,-.003],[.017,-.021],[.005,-.026],[-.018,-.015]]
    const cx=.268,cy=-.094
    // A unit bias distinguishes fixed shelf vertices from impact pieces.
    anchor=1+surface(cx/spacing,cy/spacing)
    const cap=vertex(cx,cy,.008,2)
    for(const [x,y] of corners){
      const h=.008-.21*y+.08*x
      vertex(cx+x*.93,cy+y*.93,h,2.77)
      vertex(cx+x,cy+y,h-.0018,3)
      vertex(cx+x,cy+y,h-.011,2.44)
    }
    for(let i=0;i<corners.length;i++){
      const a=cap+1+3*i,b=cap+1+3*((i+1)%corners.length)
      ids.push(cap,a,b,a,a+1,b,b,a+1,b+1,a+1,a+2,b+1,b+1,a+2,b+2)
    }
    // Bent ribbons of winter grass and angular gravel on exposed mud.
    for(let i=0;i<(light?4400:12600);i++){
      const x=r()-.5,y=.59*(r()-.5)
      const k=4*(Math.floor((x+.5)*n)+n*Math.floor((y+.5)*n))
      if(data[k]>24||Math.abs(x)>.49)continue
      anchor=surface(x/spacing,y/spacing)
      const t=r()*6.28
      const length=.0008+.005*r()**4,h=length*(.38+r()*.45)
      const shade=.12+.36*r()**3
      if(r()<.07&&data[k+3]>145){
        const blades=3+Math.floor(6*r())
        for(let j=0;j<blades;j++){
          const a=t+2.6*(r()-.5),u=Math.cos(a),v=Math.sin(a)
          const w=.00023+r()*.00054,l=.004+.021*r()**2
          const root=vertex(x-v*w,y+u*w,-.003,.018)
          vertex(x+v*w,y-u*w,-.003,.026)
          vertex(x+.37*l*u-v*w,y+.37*l*v+u*w,l*.48,shade+.12)
          vertex(x+.37*l*u+v*w,y+.37*l*v-u*w,l*.48,shade+.17)
          vertex(x+l*u,y+l*v,l*(.14+.59*r()),shade+.25)
          for(const [a,b,c] of [[0,1,2],[2,1,3],[2,3,4]])
            ids.push(root+a,root+b,root+c,root+c,root+b,root+a)
        }
      }else{
        const base=vertex(x,y,h,shade)
        for(let j=0;j<6;j++){
          const a=t-j*Math.PI/3
          const l=length*(.5+.66*r())
          vertex(x+Math.cos(a)*l,y+Math.sin(a)*l,-.0011,.042)
          ids.push(base,base+j+1,base+(j+1)%6+1)
        }
      }
    }
    // Older sedge clumps stand beyond the trampled edge. Sample a
    // separate stream so adding distant stems preserves the bank detail.
    const grass=randomStream(seed+318)
    for(let i=0;i<(light?340:760);i++){
      const x=grass()*.93-.465,y=grass()*.91-.455
      const k=4*(Math.floor((x+.5)*n)+n*Math.floor((y+.5)*n))
      if(data[k]>4||data[k+3]<126)continue
      anchor=surface(x/spacing,y/spacing)
      const reach=.012+.067*grass()**2
      const wind=grass()-.3
      for(let j=0;j<11;j++){
        const a=grass()*6.28,dx=Math.cos(a),dy=Math.sin(a)
        const h=reach*(.27+.79*grass()),lean=.12+.85*grass()
        const base=uv.length/2,shade=.11+.33*grass()
        for(let l=0;l<=4;l++){
          const t=l*.25,bend=h*t*t
          const px=x+dx*(.002+lean*bend)+wind*bend
          const py=y+dy*(.002+lean*bend)
          const z=h*t*(1-.64*t*t*lean)-.002
          const w=.00091*(1-.92*t)
          vertex(px-dy*w,py+dx*w,z,shade*t+.034)
          vertex(px+dy*w,py-dx*w,z,shade*t+.061)
          if(l){
            const b=base+2*l
            ids.push(b-2,b-1,b,b,b-1,b+1,b,b-1,b-2,b+1,b-1,b)
          }
        }
      }
    }
    // Cross the last wet contour with fans of tapered crystals.
    // The local gradient aims each fan towards the liquid.
    for(let i=0;i<(light?34000:98000);i++){
      const x=r()*.73-.25,y=r()*.5-.25
      const k=4*(Math.floor((x+.5)*n)+n*Math.floor((y+.5)*n))
      if(data[k]<4||data[k]>248||r()>.19+.72*data[k+2]/255)continue
      const dx=data[k+8]-data[k-8],dy=data[k+8*n]-data[k-8*n]
      const axis=Math.atan2(dy,dx)
      const span=.003+.019*r()**2
      anchor=surface(x/spacing,y/spacing)
      const count=2+Math.floor(10*r()**1.4)
      const spread=.18+r()*.96
      const tilt=(r()-.5)*.49
      for(let j=0;j<count;j++){
        const angle=axis+tilt+(j/count-.5)*spread+.12*r()
        const c=Math.cos(angle),s=Math.sin(angle)
        const w=.00022+r()*.00061,l=span*(.32+.81*r())
        const root=vertex(x+s*w,y-c*w,-.0002,-.44)
        vertex(x-s*w,y+c*w,.0001,-.38)
        const h=.0004+l*(.05+.19*r())
        const bx=x+c*l*.58,by=y+s*l*.58
        vertex(bx,by,h,-.14)
        vertex(x+c*l,y+s*l,h*(.45+r()),-.07)
        ids.push(root,root+1,root+2,root+2,root+1,root+3)
        if(l>.007&&r()<.52){
          const fork=angle+(r()<.5?1:-1)*(.22+.59*r())
          const base=vertex(bx+s*w,by-c*w,h*.82,-.34)
          vertex(bx+Math.cos(fork)*l*.48,by+Math.sin(fork)*l*.48,h*1.52,-.09)
          ids.push(base,root+2,base+1,base+1,root+2,base)
        }
      }
    }
  }else for(let i=0;i<(light?24000:62000);i++){
    const x=r()-.5,y=(r()-.5)*.57
    const k=4*(Math.floor((x+.5)*n)+n*Math.floor((y+.5)*n))
    if(!data[k+2]||data[k]<18||data[k]>239&&data[k+1]<9)continue
    const ice=data[k]/255
    if(r()>ice*.83+.15)continue
    const pieces=1+Math.floor(r()**2*6)
    for(let piece=0;piece<pieces;piece++){
      const cx=x+.011*(r()-.5),cy=y+.005*(r()-.5)
      anchor=surface(cx/spacing,cy/spacing)
      const a=.00022+.003*r()**4,b=a*(.21+r()*.62),t=r()*Math.PI
      const c=Math.cos(t),s=Math.sin(t),sides=4+Math.floor(4*r())
      const h=.000042+a*(.023+.065*r()),shade=(.12+.27*r())*(.41+ice)
      const tilt=(.3+r()*.49),cap=vertex(cx,cy,h,shade)
      const base=xyz.length/3
      for(let j=0;j<sides;j++){
        const angle=-j*Math.PI*2/sides
        const u=Math.cos(angle)*(.51+.49*r()),v=Math.sin(angle)*(.64+.36*r())
        const dx=a*u*c-b*v*s,dy=a*u*s+b*v*c
        const rim=Math.max(0,(-.25*dx-.97*dy)/a)
        vertex(cx+dx,cy+dy,h*(.78+tilt*u+.14*Math.sin(angle*7+t)),shade*(.68+.37*v)+.47*rim)
        vertex(cx+dx*.96,cy+dy*.96,-h*1.6,.048)
      }
      for(let j=0;j<sides;j++){
        const p=base+2*j,q=base+2*((j+1)%sides)
        ids.push(cap,p,q)
        ids.push(p,p+1,q,q,p+1,q+1)
      }
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(ids)
  return geo
}

// Branched hoar grows from the same wind deposits as the surface shader.
// Encode light in U and the snow threshold for each colony in V.
export function frostFlowers(grain,size,seed,light){
  const {data,width:n}=grain.image,r=randomStream(seed+811)
  const xyz=[],uv=[],ids=[]
  const density=(x,y)=>data[4*((Math.floor(x*n)&(n-1))+n*(Math.floor(y*n)&(n-1)))+2]/255-.5
  for(let i=0;i<(light?5800:16800);i++){
    const x=r(),y=.18+r()*.68
    const deposit=density(.56*x,1.3*y)+.32*density(.6*x,4*y)
    if(deposit<.26)continue
    const threshold=Math.max(.055,.54-deposit)
    const radius=.002+r()**2*.008
    const origin=(x-.5)*size,z=(.5-y)*size
    const branches=5+Math.floor(6*r())
    for(let j=0;j<branches;j++){
      const a=j*2.4+r()*.22,c=Math.cos(a),s=Math.sin(a)
      const length=radius*(.38+r()),h=radius*(.28+r()*.95)
      const w=length*(.065+r()*.13),base=uv.length/2
      const u=origin+c*length*.53,v=z+s*length*.53
      xyz.push(origin,z,0,u+s*w,v-c*w,h*.41,u,v,h*.78,
        u-s*w,v+c*w,h*.41,origin+c*length,z+s*length,h)
      for(const shade of [.14,.39,.87,.58,1.22])uv.push(2+shade,threshold)
      // Project each raised blade onto the sheet along the low sun.
      // Keep the footprint just above the plane to avoid depth ties.
      const tx=c*length+h*1.6,ty=s*length-h*6.2
      const scale=w*1.6/Math.max(.0001,Math.hypot(tx,ty))
      const dx=ty*scale,dy=-tx*scale
      xyz.push(origin,z,0,origin+tx*.39+dx,z+ty*.39+dy,.00013,
        origin+tx*.4,z+ty*.4,.00014,origin+tx*.39-dx,z+ty*.39-dy,.00013,
        origin+tx,z+ty,.00013)
      for(const shade of [1.78,1.2,1.49,1.2,1.21])uv.push(shade,threshold)
      for(const k of [0,1,2,0,2,3,1,4,2,2,4,3])ids.push(base+5+k)
      for(const k of [0,1,2,0,2,3,1,4,2,2,4,3])ids.push(base+k)
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(ids)
  return geo
}
