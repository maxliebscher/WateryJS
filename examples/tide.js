import { createWaterSpray } from '../src/spray.js'
import { createWaveTrain } from '../src/swash/waves.js'
import { BufferAttribute, MirroredRepeatWrapping } from 'three'
import { surfaceLayer } from '../src/living/layers.js'
import { paint, pixels, noiseField, randomStream } from '../src/living/field.js'

// Keep the finest wave samples next to the ledge. Vertex colours combine
// reflected skylight, the lee of the rock and the breaking contact line.
export function tide(scene, height, low, washAt) {
  const noise=noiseField(72), rand=randomStream(413)
  const texture=paint(low?768:1536)
  pixels(texture,(u,v,data,i)=>{
    const l=222+16*noise(u*153,v*315)+17*rand()
    data[i]=l; data[i+1]=l; data[i+2]=l; data[i+3]=255
  })
  const cells=low?96:156, side=cells+1
  const sea=surfaceLayer(texture.canvas,8,cells,true)
  // Beyond the inner eight metres a clamped border becomes a long
  // streak. Fold the fine ripples back and shear their offshore phase.
  const map=sea.mesh.material.map
  map.wrapS=map.wrapT=MirroredRepeatWrapping
  const geo=sea.mesh.geometry, p=geo.attributes.position, uv=geo.attributes.uv
  const colors=new BufferAttribute(new Float32Array(p.count*4),4)
  const shore=new Float32Array(p.count), foam=shore.slice()
  // Separate spatial phase from frame phase. Only the wave distorted
  // by its neighbour needs per-vertex trigonometry.
  const sinA=shore.slice(), cosA=shore.slice(), sinB=shore.slice(), cosB=shore.slice()
  geo.setAttribute('color',colors)
  sea.mesh.material.vertexColors=true
  sea.mesh.material.depthWrite=true
  sea.mesh.renderOrder=-3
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
    const phase=1.6*noise(x*1.2,z)+.48*noise(x*4,z*5)
    const a=3.1*z-.85*x+.55*phase+2.7, b=8*x-6*z+phase
    sinA[i]=Math.sin(a)
    cosA[i]=Math.cos(a)
    sinB[i]=Math.sin(b)
    cosB[i]=Math.cos(b)
    foam[i]=noise(x*5,z*5)+.46*noise(x*18,z*18)
  }
  // Advect air on the wave grid. A much finer film rides the same
  // displacements, so torn holes still reveal the underlying sea.
  const froth=paint(low?768:1536)
  pixels(froth,(u,v,d,i)=>{
    // Split the foam into long filaments and open cells within
    // them. The displacement varies across the breaking wave.
    const warp=noise(u*23,v*19)
    const x=151*u+3.46*warp+1.39*noise(53*u,49*v)
    const z=192*v+3.22*warp+1.74*noise(72*u,56*v)
    const fold=noise(x*.23,z*.83)+.39*noise(x*.51,z*2)
    const membrane=Math.exp(-21*Math.abs(noise(x*1.41,z*1.46)-.53))
    const grain=noise(x*4.5,z*4.5)
    const fill=Math.max(0,Math.min(1,(fold+.53*grain-.98)*4))
    const white=196+41*grain+17*membrane
    d[i]=white; d[i+1]=white+15; d[i+2]=white+13
    d[i+3]=255*Math.min(1,fill+membrane*(.74+fold)+.27*fold)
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
  let air=new Float32Array(p.count), next=air.slice()
  scene.add(sea.mesh,lace.mesh)
  // Sample the swash wave train at coarse intervals. The travelling
  // fronts have varying arrivals and slants, independent of the chop.
  const train=createWaveTrain({seed:218,anchor:-.22,period:3.7,jitter:.84,
    depth:.34,angle:-.22,spread:.65,low:.125,high:.194})
  const step=6, width=Math.ceil(cells/step)+1
  const samples=new Float32Array(width*width)
  const blocked=new Uint8Array(side)
  const spray=createWaterSpray({seed:321,budget:144,families:true,blend:true})
  scene.add(spray.object)
  let time=-1.24, lastHit=-Infinity
  return dt=>{
    time+=dt
    blocked.fill(0)
    let hit=-1, impulse=0
    for(let j=0;j<width;j++) for(let k=0;k<width;k++){
      const i=Math.min(cells,j*step)*side+Math.min(cells,k*step)
      const x=p.getX(i),z=p.getZ(i)
      samples[j*width+k]=train.elevation(x,time-(z+.8)/train.celerity)
    }
    const sa=Math.sin(-3*time),ca=Math.cos(-3*time)
    const sb=Math.sin(4*time),cb=Math.cos(4*time)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), z=p.getZ(i)
      const a=sinA[i]*ca+cosA[i]*sa, da=cosA[i]*ca-sinA[i]*sa
      const b=sinB[i]*cb+cosB[i]*sb, db=cosB[i]*cb-sinB[i]*sb
      const c=16*z+5*x+b-6*time, dc=Math.cos(c)
      const band=resolved[i]
      // Incoming swell shoals on the submerged shelf. A shorter
      // reflected train travels back out through the incident crest.
      const shelf=Math.max(0,Math.min(1,2.4*(shore[i]+.37)))
      const col=i%side, row=Math.floor(i/side)
      const u0=Math.min(width-2,Math.floor(col/step)), v0=Math.min(width-2,Math.floor(row/step))
      const q=v0*width+u0, fu=col/step-u0, fv=row/step-v0
      const top=samples[q]+fu*(samples[q+1]-samples[q])
      const bottom=samples[q+width]+fu*(samples[q+width+1]-samples[q+width])
      const swell=top+fv*(bottom-top)
      const cross=4.2*x+2.7*z-4.1*time+.71*a
      const crossSlope=.029*Math.cos(cross)
      const y=-.037+swell*(.92+.19*shelf)+.026*a+.029*Math.sin(cross)+band*(.013*b+.006*Math.sin(c))
      const sx=-.022*da+4.2*crossSlope+band*(.104*db+.03*dc)
      const sz=(bottom-top)*spacing[row]/step+.081*da+2.7*crossSlope+band*(-.078*db+.096*dc)
      const gap=y-shore[i]
      // Sweep shoreward. Stop the feeder at the first exposed ledge,
      // letting the runoff solver carry water beyond the breaking edge.
      const inland=blocked[col]
      const contact=inland?0:Math.max(0,1-Math.abs(gap)*5.4)
      if(gap<0) blocked[col]=1
      const speed=(y-p.getY(i))/Math.max(.001,dt)
      if(contact>0 && gap>-.022 && speed>0){
        washAt(x,z,y+Math.min(.03,.047*speed))
        const force=contact*speed*foam[i]
        if(force>impulse && Math.abs(x)<1.9 && z> -1.6){
          hit=i
          impulse=force
        }
      }

      const dx=.27*sx+.22*a, dz=-.44+.29*sz
      const u=Math.min(1,Math.abs(dx)*dt*spacing[i%side]), v=Math.min(1,-dz*dt*spacing[Math.floor(i/side)])
      const j=i+(dx<0?1:-1)
      const carried=i%side && i%side<cells && i+side<p.count?
        (1-v)*((1-u)*air[i]+u*air[j])+v*((1-u)*air[i+side]+u*air[j+side]):0
      const rise=Math.max(0,Math.min(1,sz*2+.32))
      const birth=contact*Math.max(0,foam[i]-.22+.88*rise+.16*b)
      next[i]=Math.min(1,carried*(1-1.26*dt)+dt*birth*24)
      tint.setW(i,Math.min(1,Math.sqrt(next[i])*(.54+.62*foam[i])))
      film.setXY(i,.5+.16*x+.013*dx,.5-.16*z+.011*b+.007*(a*db+da*b))
      // Evaluate a broken sky and the dark intertidal reflection
      // with the slope of the moving wave, including short capillaries.
      const chop=band*(.053*Math.cos(32*x+44*z+2*b-11*time+9*foam[i])+.079*Math.sin(22*z-17*x+12*time+3*foam[i]))
      const sky=Math.max(0,.34-.74*sz-.51*sx+chop)
      const glint=Math.max(0,1-24*((sx-.12+chop)**2+(sz+.31+chop)**2))
      const fourth=glint*glint*glint*glint
      const l=(sky*sky*.21+fourth*fourth*.45)*(1-.68*shelf)
      const light=.97+.18*a+.13*b+.8*swell
      // Resolve the actual bed through the near shelf. Deep extinction
      // and the reflected sky close the window farther offshore.
      const opacity=Math.min(1,.21+1.53*Math.max(0,gap)+1.9*l)
      colors.setXYZW(i,.009+l,.147*light+l,.181*light+l,opacity)
      p.setY(i,inland?Math.min(y,shore[i]-.07):y)
      uv.setXY(i,.5+x*.124+.007*sx+.043*z*(1-band),.5+z*.124+.009*sz)
    }
    if(hit>=0 && impulse>.14 && time-lastHit>.092){
      spray.impact(p.getX(hit),p.getY(hit),p.getZ(hit),time,Math.min(.82,impulse))
      lastHit=time
    }
    spray.update(time)
    const previous=air
    air=next
    next=previous
    tint.needsUpdate=film.needsUpdate=true
    p.needsUpdate=uv.needsUpdate=colors.needsUpdate=true
  }
}
