import { BufferAttribute } from 'three'
import { paint, pixels } from '../src/living/field.js'
import { surfaceLayer } from '../src/living/layers.js'

// Unwrap the wall in rings. The rim moves with the azimuth, while the
// mineral laminations and texture spacing follow the height of the ledge.
export function travertine(noise, random, low){
  function outline(c,s){
    return 1+.43*(noise(2*c,2*s)-.5)+.12*(noise(5*c,5*s)-.5)+.035*noise(11*c,11*s)
  }
  function deposit(x,z,b){
    // Local erosion must cross contour lines instead of stretching
    // every chip from the waterline all the way up the slope.
    const fault=noise(2*x+z,3*z-x)-.5
    const cut=.16*fault+.055*(noise(7*x,7*z)-.5)
    const wall=Math.tanh((b-1+cut)*3.7)
    const shelf=.013*Math.sin(29*wall+2*noise(4*x,4*z))
    const mound=Math.max(0,wall)*(.42*noise(x,z)+.1*noise(5*x,5*z))
    const lip=Math.exp(-44*(wall-.43)**2)
    const crust=noise(x*16+wall*5,z*13)+.52*noise(x*36,z*32)
    const raw=-.32+.64*wall+shelf+mound+.073*noise(x*9,z*9)+(.018+.043*lip)*crust
    // Accrete at successive standing water levels, flattening each shelf.
    const phase=raw*104+.91*noise(7*x,7*z)
    return raw-.0087*Math.sin(phase)*Math.exp(-24*raw*raw)
  }
  function elevation(x,z){
    const a=Math.atan2((z-.28)*.59,x*.42)
    const b=Math.hypot(x*.42,(z-.28)*.59)/outline(Math.cos(a),Math.sin(a))
    return deposit(x,z,b)
  }
  function radial(v){return 1+1.26*(v-.5)+2.96*(v-.5)**3}
  const strata=paint(low?768:1536)
  pixels(strata,(u,v,d,i)=>{
    const a=-u*Math.PI*2,c=Math.cos(a),s=Math.sin(a)
    const b=radial(v),r=b*outline(c,s),x=r*c/.42,z=.28+r*s/.59
    const h=deposit(x,z,b)
    // Bake world-space mineral grain into the one-to-one radial atlas.
    // The azimuth is undefined at the centre, where the bottom is silt.
    const grain=noise(x*22+h*9,z*22-h*15)+noise(x*75-z*15,h*69+z*28)
    const seam=19*Math.sin(99*h+4*noise(4*x,4*z))
    const lace=noise(37*x+3*h,39*z-6*h)+.44*noise(104*x,97*z)
    const flange=Math.max(0,Math.cos(104*h+lace*2))**3
    const rock=124+grain*53+seam+37*random()+Math.exp(-28*h*h)*(56*flange+79*(lace-.72))
    const silt=167+49*noise(x*2,z*2)
    const l=silt+(rock-silt)*Math.min(1,Math.max(0,2*(h+.63)))
    d[i]=l+8
    d[i+1]=l+5
    d[i+2]=l
    d[i+3]=255
  })
  const steps=low?196:400
  const layer=surfaceLayer(strata.canvas,10,steps,false)
  const geo=layer.mesh.geometry, {position:p,uv}=geo.attributes
  const color=new BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=1-uv.getY(i)
    const a=-u*Math.PI*2,c=Math.cos(a),s=Math.sin(a)
    const b=radial(v)
    const r=b*outline(c,s),x=r*c/.42,z=.28+r*s/.59
    const h=deposit(x,z,b)
    p.setXYZ(i,x,h,z)
  }
  geo.computeVertexNormals()
  const normal=geo.attributes.normal
  for(let i=0;i<p.count;i++){
    const h=p.getY(i),z=p.getZ(i)
    const sun=Math.max(0,.66*normal.getY(i)-.6*normal.getZ(i)-.45*normal.getX(i))
    const rim=Math.exp(-Math.abs(h-.05)*5.7)
    const light=(.28+.74*sun)*(.098+1.92*rim)*Math.max(.09,.89-.44*z)
    const transmit=Math.exp(5.8*Math.min(h,0))
    color.setXYZ(i,light*transmit,light*transmit+.059*(1-transmit),light*transmit+.073*(1-transmit))
  }
  geo.setAttribute('color',color)
  layer.mesh.material.vertexColors=true
  return {mesh:layer.mesh,elevation}
}
