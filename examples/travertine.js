import { BufferAttribute } from 'three'
import { paint, pixels } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'

// Steps share world coordinates with the optical depth field. Vary their
// widths independently so shallow shelves can overtake an older rim.
export function travertine(noise, random, low){
  function rise(x){
    const t=Math.max(0,Math.min(1,x))
    return t*t*(3-2*t)
  }
  function elevation(x,z){
    const fault=noise(1.7*x,1.9*z)-.5
    const cut=.22*fault+.077*(noise(6*x,6*z)-.5)
    const b=Math.hypot(.43*x,.56*(z-.22))+cut+.16*(noise(x,z)-.5)
    const bowl=.72*rise((b-.39+.17*fault)*5)
    const shelf=.36*rise((b-.66+.09*noise(x*3,z*3))*11)
    const lip=.21*rise((b-.86)*16)
    const bank=.18*rise((b-1.04)*16)+.31*rise((b-1.18)*3)*noise(x,z)
    return -1.285+bowl+shelf+lip+bank+.048*noise(13*x,13*z)+.019*noise(39*x,39*z)
  }
  const strata=paint(low?768:1536)
  pixels(strata,(u,v,d,i)=>{
    const x=8*u-4,z=8*v-4,h=elevation(x,z)
    const grain=noise(x*32,z*32)+.64*noise(x*94,z*91)
    const seam=Math.sin(128*h+5*noise(x*6,z*6))
    const rim=Math.exp(-18*Math.abs(h-.04))
    const mineral=noise(3*x,4*z)+.23*grain
    const mat=rise((mineral-.48)*3)*Math.exp(-14*Math.abs(h+.041))
    const rust=rise((mineral-.53)*4)*Math.exp(-9*Math.abs(h-.13))
    const l=141+57*grain+23*seam+39*rim+28*random()
    d[i]=l+17-103*mat
    d[i+1]=l-13-103*rust-45*mat
    d[i+2]=l-31-112*rust-119*mat
    d[i+3]=255
  })
  const layer=surfaceLayer(strata.canvas,8,low?156:304,false)
  const geo=layer.mesh.geometry, p=geo.attributes.position
  const color=new BufferAttribute(new Float32Array(p.count*3),3)
  function extend(x){
    return x+Math.sign(x)*Math.max(0,Math.abs(x)-3.4)**2*6
  }
  for(let i=0;i<p.count;i++){
    const x=extend(p.getX(i)),z=extend(p.getZ(i))
    p.setXYZ(i,x,elevation(x,z),z)
  }
  geo.computeVertexNormals()
  const normal=geo.attributes.normal
  for(let i=0;i<p.count;i++){
    const h=p.getY(i), depth=Math.max(0,-h)
    const sun=Math.max(0,.66*normal.getY(i)-.6*normal.getZ(i)-.45*normal.getX(i))
    const light=(.25+sun)*(.83+.46*Math.exp(-10*Math.abs(h)))*Math.max(.4,1-.23*p.getZ(i))
    color.setXYZ(i,light*Math.exp(-6*depth),light*Math.exp(-2.2*depth),light*Math.exp(-.96*depth))
  }
  geo.setAttribute('color',color)
  layer.mesh.material.vertexColors=true
  return {mesh:layer.mesh,elevation}
}
