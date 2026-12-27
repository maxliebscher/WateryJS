import { BufferAttribute } from 'three'
import { surfaceLayer } from '../src/living/layers.js'
import { paint, pixels, noiseField, randomStream } from '../src/living/field.js'

// Keep the finest wave samples next to the ledge. Vertex colours combine
// reflected skylight, the lee of the rock and the breaking contact line.
export function tide(scene, height, low) {
  const noise=noiseField(72), rand=randomStream(413)
  const texture=paint(low?768:1536)
  pixels(texture,(u,v,data,i)=>{
    const x=u*24,z=v*24
    const a=noise(x,z), b=noise(x*4+a,z*6-a)
    const streak=noise(x*12+b*3,z*14+a*3)
    const white=Math.max(0,streak+.43*b+.6*a-.99)
    const l=154+53*b+32*rand()+white*160
    data[i]=l; data[i+1]=l; data[i+2]=l; data[i+3]=255
  })
  const sea=surfaceLayer(texture.canvas,8,low?144:256,false)
  const geo=sea.mesh.geometry, p=geo.attributes.position, uv=geo.attributes.uv
  const colors=new BufferAttribute(new Float32Array(p.count*3),3)
  const shore=new Float32Array(p.count), foam=shore.slice(), phase=shore.slice()
  geo.setAttribute('color',colors)
  sea.mesh.material.vertexColors=true
  function stretch(x){ return x+.32*Math.sign(x)*Math.max(0,Math.abs(x)-2.4)**6 }
  for(let i=0;i<p.count;i++){
    const x=stretch(p.getX(i)), z=stretch(p.getZ(i))
    p.setXYZ(i,x,0,z)
    shore[i]=Math.abs(x)<3&&Math.abs(z)<3?height(x,z):-.8
    phase[i]=5*noise(x*1.6,z*1.4)+2*noise(x*4,z*5)
    foam[i]=noise(x*5,z*5)+.46*noise(x*18,z*18)
  }
  scene.add(sea.mesh)
  let time=0
  return dt=>{
    time+=dt
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), z=p.getZ(i)
      const a=4*z+1.6*x-3*time+.6*phase[i],b=8*x-6*z+4*time+phase[i],c=16*z+5*x+Math.sin(b)-6*time
      const y=-.034+.058*Math.sin(a)+.022*Math.sin(b)+.012*Math.sin(c)
      const sx=.093*Math.cos(a)+.176*Math.cos(b)+.06*Math.cos(c)
      const sz=.232*Math.cos(a)-.132*Math.cos(b)+.192*Math.cos(c)
      const gap=y-shore[i]
      const contact=Math.max(0,1-Math.abs(gap)*2.65)
      const lace=Math.max(0,Math.min(1,3*(foam[i]+.23*Math.sin(c)+.53*contact-.98)))
      const sky=Math.max(0,.29-.74*sz-.36*sx)**3
      const glint=Math.max(0,1-16*((sx-.12)**2+(sz+.31)**2))**5
      const l=.84*lace*(.06+contact)+sky*.32+glint*.56
      colors.setXYZ(i,.018+l,.101+l,.137+l)
      p.setY(i,y)
      uv.setXY(i,.5+x*.124+.007*sx,.5+z*.124+.009*sz)
    }
    p.needsUpdate=uv.needsUpdate=colors.needsUpdate=true
  }
}
