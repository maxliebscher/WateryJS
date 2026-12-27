import { BufferAttribute, MirroredRepeatWrapping } from 'three'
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
  const cells=low?92:152, side=cells+1
  const sea=surfaceLayer(texture.canvas,8,cells,false)
  // Beyond the inner eight metres a clamped border becomes a long
  // streak. Fold the fine ripples back and shear their offshore phase.
  const map=sea.mesh.material.map
  map.wrapS=map.wrapT=MirroredRepeatWrapping
  const geo=sea.mesh.geometry, p=geo.attributes.position, uv=geo.attributes.uv
  const colors=new BufferAttribute(new Float32Array(p.count*3),3)
  const shore=new Float32Array(p.count), foam=shore.slice()
  // Separate spatial phase from frame phase. Only the wave distorted
  // by its neighbour needs per-vertex trigonometry.
  const sinA=shore.slice(), cosA=shore.slice(), sinB=shore.slice(), cosB=shore.slice()
  geo.setAttribute('color',colors)
  sea.mesh.material.vertexColors=true
  // Concentrate the same number of samples in the surf zone. The
  // grid spacing changes offshore, so advection must use local metres.
  function stretch(x){
    return .66*x+.67*Math.sign(x)*Math.max(0,Math.abs(x)-2.53)**6
  }
  const spacing=new Float32Array(side), resolved=new Float32Array(p.count)
  for(let i=0;i<side;i++){
    const u=8*(i/cells-.5)
    spacing[i]=2/(stretch(u+8/cells)-stretch(u-8/cells))
  }
  for(let i=0;i<p.count;i++){
    const x=stretch(p.getX(i)), z=stretch(p.getZ(i))-.47
    p.setXYZ(i,x,0,z)
    shore[i]=Math.abs(x)<3&&Math.abs(z)<3?height(x,z):-.8
    // Fade unresolved short waves as the offshore triangles widen.
    const density=Math.min(spacing[i%side],spacing[Math.floor(i/side)])
    resolved[i]=Math.min(1,density*.086)
    const phase=5*noise(x*1.6,z*1.4)+2*noise(x*4,z*5)
    const a=4*z+1.6*x+.6*phase, b=8*x-6*z+phase
    sinA[i]=Math.sin(a)
    cosA[i]=Math.cos(a)
    sinB[i]=Math.sin(b)
    cosB[i]=Math.cos(b)
    foam[i]=noise(x*5,z*5)+.46*noise(x*18,z*18)
  }
  // Advect air on the wave grid. A much finer film rides the same
  // displacements, so torn holes still reveal the underlying sea.
  const froth=paint(low?512:1024)
  pixels(froth,(u,v,d,i)=>{
    // Split the foam into long filaments and open cells within
    // them. The displacement varies across the breaking wave.
    const warp=noise(u*23,v*19)
    const x=78*u+1.24*warp+.46*noise(53*u,49*v)
    const z=127*v+1.82*warp+.73*noise(72*u,56*v)
    const fold=noise(x*.23,z*.83)+.39*noise(x*.51,z*2)
    const membrane=Math.exp(-21*Math.abs(noise(x*1.41,z*1.46)-.53))
    const grain=noise(x*4.5,z*4.5)
    const fill=Math.max(0,Math.min(1,(fold+.26*grain-.84)*5))
    const white=196+41*grain+17*membrane
    d[i]=white; d[i+1]=white+15; d[i+2]=white+13
    d[i+3]=255*Math.min(1,fill+membrane*(.44+fold))
  })
  const lace=surfaceLayer(froth.canvas,8,cells)
  const skin=lace.mesh.geometry
  skin.setAttribute('position',p)
  const tint=new BufferAttribute(new Float32Array(p.count*4).fill(1),4)
  skin.setAttribute('color',tint)
  lace.mesh.material.vertexColors=true
  lace.mesh.material.polygonOffset=true
  lace.mesh.material.polygonOffsetFactor=-1
  const film=skin.attributes.uv
  let air=shore.slice(), next=shore.slice()
  scene.add(sea.mesh,lace.mesh)
  let time=0
  return dt=>{
    time+=dt
    const sa=Math.sin(-3*time),ca=Math.cos(-3*time)
    const sb=Math.sin(4*time),cb=Math.cos(4*time)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), z=p.getZ(i)
      const a=sinA[i]*ca+cosA[i]*sa, da=cosA[i]*ca-sinA[i]*sa
      const b=sinB[i]*cb+cosB[i]*sb, db=cosB[i]*cb-sinB[i]*sb
      const c=16*z+5*x+b-6*time, dc=Math.cos(c)
      const band=resolved[i]
      const y=-.034+.058*a+band*(.022*b+.012*Math.sin(c))
      const sx=.093*da+band*(.176*db+.06*dc)
      const sz=.232*da+band*(-.132*db+.192*dc)
      const gap=y-shore[i]
      const contact=Math.max(0,1-Math.abs(gap)*8)
      const dx=.27*sx+.22*a, dz=-.44+.29*sz
      const u=Math.min(1,Math.abs(dx)*dt*spacing[i%side]), v=Math.min(1,-dz*dt*spacing[Math.floor(i/side)])
      const j=i+(dx<0?1:-1)
      const carried=i%side && i%side<cells && i+side<p.count?
        (1-v)*((1-u)*air[i]+u*air[j])+v*((1-u)*air[i+side]+u*air[j+side]):0
      const birth=contact*Math.max(0,foam[i]+.37*da-.19)
      next[i]=Math.min(1,carried*(1-1.17*dt)+dt*birth*17)
      tint.setW(i,Math.sqrt(next[i])*(.8+.2*foam[i]))
      film.setXY(i,.5+.13*x+.017*dx,.5-.13*z+.013*sz+.006*(a*db+da*b))
      const sky=Math.max(0,.29-.74*sz-.36*sx)
      const glint=Math.max(0,1-26*((sx-.12)**2+(sz+.31)**2))
      const fourth=glint*glint*glint*glint
      const l=sky*sky*sky*.18+fourth*fourth*.13
      colors.setXYZ(i,.018+l,.101+l,.137+l)
      p.setY(i,y)
      uv.setXY(i,.5+x*.124+.007*sx+.043*z*(1-band),.5+z*.124+.009*sz)
    }
    const previous=air
    air=next
    next=previous
    tint.needsUpdate=film.needsUpdate=true
    p.needsUpdate=uv.needsUpdate=colors.needsUpdate=true
  }
}
