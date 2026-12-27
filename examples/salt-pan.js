import { BufferAttribute } from 'three'
import { noiseField, randomStream, pixels, paint } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'

export function saltPan(low){
  const n=noiseField(486),rand=randomStream(73)
  const atlas=paint(low?768:1536)
  // Distance to the bisector of the closest two brine pockets. Keep a
  // shared height and pigment field for the crust and its mineral fringe.
  let height,red,green,blue
  function deposit(x,z){
    const u=x*1.72+.091*n(x*7,z*8)+.026*n(x*37,z*36)
    const v=z*1.72+.13*n(x*6,z*4)+.034*n(x*19,z*17)
    const a=Math.floor(u),b=Math.floor(v)
    let first=9,second=9,cell=0
    for(let i=a-1;i<=a+1;i++) for(let j=b-1;j<=b+1;j++){
      const dx=i+.1+.8*n(i,j)-u, dz=j+.1+.8*n(j+90,i-42)-v
      const d=dx*dx+dz*dz
      if(d<first){
        second=first
        first=d
        cell=n(i+69,j)
      }else if(d<second) second=d
    }
    const edge=Math.sqrt(second)-Math.sqrt(first)
    const grain=n(53*x,61*z)+.4*n(x*146,z*141)
    const salt=n(3*x,4*z)+.36*n(x*13,z*17)+.29*grain
    const width=.038+.15*salt**3
    const crest=Math.exp(-((edge/width)**2))
    const dry=Math.max(0,Math.min(1,(salt-.95+.42*cell-.53*edge)*5))
    const rim=Math.max(dry,Math.min(1,crest*2.7))
    height=.042*crest*(.56+.64*grain)+.014*rim+.006*dry*grain
    const pink=Math.min(1,Math.max(0,(n(.61*x,.75*z)+cell*.53-.54)*3))
    const light=69*cell+29*grain+23*salt
    const crust=158+52*grain+47*crest
    red=(48+123*pink+light*.43)*(1-rim)+crust*rim
    green=(108-63*pink+light)*(1-rim)+(crust+5)*rim
    blue=(122-59*pink+light*.91)*(1-rim)+(crust+2)*rim
  }
  pixels(atlas,(u,v,d,i)=>{
    deposit(6*u-3,6*v-3)
    const fleck=rand()*14
    d[i]=red+fleck; d[i+1]=green+fleck; d[i+2]=blue+fleck; d[i+3]=255
  })
  const layer=surfaceLayer(atlas.canvas,6,low?170:360,false)
  const geo=layer.mesh.geometry, p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    deposit(p.getX(i),p.getZ(i))
    p.setY(i,height)
  }
  geo.computeVertexNormals()
  const normal=geo.attributes.normal, rgb=new BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
    const l=.42+Math.max(0,.61*normal.getY(i)-.71*normal.getX(i)-.31*normal.getZ(i))
    rgb.setXYZ(i,l,l,l)
  }
  geo.setAttribute('color',rgb)
  layer.mesh.material.vertexColors=true
  return {...layer,update(){}}
}
