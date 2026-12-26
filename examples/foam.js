import * as T from 'three/webgpu'
import {attribute,cameraPosition,vec2,vec3,float,positionWorld,normalWorld,texture,uniform,
  smoothstep,mix,normalize,dot,reflect,pow,max,abs} from 'three/tsl'
import {createWetFoam} from '../src/wet-foam.js'
import {random,fbm} from '../src/swash/beach.js'
import {height,contact,face,source,sample} from './inlet.js'

const params=new URLSearchParams(location.search),view=params.get('view')||'rock'
const film=params.get('quality')==='film',clay=view==='clay',mask=view==='foam-only'
const seed=Number(params.get('seed')||6138),rand=random(seed)
const renderer=new T.WebGPURenderer({forceWebGL:params.has('gl'),antialias:true})
await renderer.init()
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.02,30)
camera.position.set(.13,.59,1.98)
camera.lookAt(0,0,.32)
if(view==='raft-close'){
  camera.position.set(.18,.26,1.08)
  camera.lookAt(.16,0,.43)
}else if(view==='eye'||view==='far'){
  camera.position.set(.4,1.7,view==='eye'?3:5.7)
  camera.lookAt(0,0,.5)
}
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
const clock=uniform(0)
function grid(width,depth,n,m){
  const g=new T.PlaneGeometry(width,depth,n,m)
  const mat=new T.MeshBasicNodeMaterial()
  mat.side=T.DoubleSide
  const mesh=new T.Mesh(g,mat)
  scene.add(mesh)
  return mesh
}
function map(size){
  const tex=new T.DataTexture(new Uint8Array(size*size*4),size,size)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
const grain=map(512),bed=map(512),stones=map(512)
// Pack shaded, broken gravel into a submerged plane.
for(let i=0;i<3200;i++){
  const x=rand()*512,y=rand()*512,r=3+rand()**3*23,h=r*(.45+.53*rand()),tone=.3+rand()*.7
  for(let j=Math.max(0,Math.floor(y-h));j<y+h&&j<512;j++)
    for(let k=Math.max(0,Math.floor(x-r));k<x+r&&k<512;k++){
      const a=(k-x)/r,b=(j-y)/h,d=a*a+b*b
      if(d<1)stones.image.data[4*(j*512+k)]=255*tone*Math.max(0,.62*Math.sqrt(1-d)-.46*a-.25*b)
    }
}
for(let i=0;i<512*512;i++){
  const x=i%512/512,z=(i>>9)/512
  for(let k=0;k<3;k++){
    grain.image.data[4*i+k]=rand()*255
    bed.image.data[4*i+k]=255*fbm(seed+k,x*19,z*19,5)
  }
}
grain.wrapS=grain.wrapT=T.RepeatWrapping
const p=positionWorld,eye=normalize(cameraPosition.sub(p))
const sun=normalize(vec3(-.59,.78,.28))
const rock=grid(9,4,420,160)
const rp=rock.geometry.attributes.position
const exposure=new T.BufferAttribute(new Float32Array(rp.count),1)
rock.geometry.setAttribute('exposure',exposure)
const line=new T.BufferAttribute(new Float32Array(rp.count),1)
rock.geometry.setAttribute('line',line)
const stain=new T.BufferAttribute(new Float32Array(rp.count),1)
rock.geometry.setAttribute('stain',stain)
for(let i=0;i<rp.count;i++)rp.setZ(i,face(rp.getX(i),rp.getY(i)))
rock.geometry.computeVertexNormals()
for(let i=0;i<rp.count;i++){
  const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i)
  let visibility=1
  for(let d=.026;d<1;d*=1.24){
    const blocker=face(x-.59*d,y+.78*d)-z-.28*d
    visibility=Math.min(visibility,Math.max(0,.82-blocker*7/d))
  }
  exposure.array[i]=visibility
}
// Reuse the rock depth and its sun visibility along reflected rays.
const atlas=map(512)
for(let j=0;j<512;j++)for(let i=0;i<512;i++){
  const x=i/511*4-2,y=j/511*2-.5
  const k=Math.round((2-y)*40)*421+Math.round((x+4.5)*420/9)
  const normal=rock.geometry.attributes.normal
  const value=Math.max(0,-.59*normal.getX(k)+.78*normal.getY(k)+.28*normal.getZ(k))
  const offset=(j*512+i)*4
  atlas.image.data[offset]=Math.min(255,Math.max(0,(face(x,y)+1)*127.5))
  atlas.image.data[offset+1]=Math.min(255,255*value*exposure.array[k])
}
const stone=p.xy.add(p.z.mul(.37))
const grit=texture(grain,stone.mul(.53)).xyz.sub(.5)
const chips=texture(grain,stone.mul(.162)).xyz.sub(.5)
const drain=texture(grain,p.xy.mul(vec2(.28,.014)).add(vec2(0,clock.mul(.0018)))).x
const dy=p.y.sub(attribute('line','float'))
const wet=float(1).sub(smoothstep(.01,.105,p.y.sub(attribute('stain','float')).sub(drain.mul(drain).mul(.067))))
const rn=normalize(normalWorld.add(grit.mul(.53)).add(chips.mul(.39)))
const light=max(0,dot(rn,sun)).mul(attribute('exposure','float').mul(.82).add(.18))
const glitter=pow(max(0,dot(rn,normalize(sun.add(eye)))),60).mul(wet).mul(1.7).mul(drain)
const shade=smoothstep(-.31,.23,p.x.add(p.y.mul(.54))).mul(smoothstep(-.11,.19,p.y).mul(.73).add(.27))
const granite=vec3(.62,.57,.53).mul(light.mul(1.31).add(.067)).mul(float(1).sub(wet.mul(.68)))
  .add(glitter).mul(shade.mul(.91).add(.09)).add(vec3(.002,.005,.009))
rock.material.colorNode=mask?vec3(.003):clay?vec3(light.mul(.6).add(.18)):granite.add(vec3(.29,.41,.49).mul(float(1).sub(smoothstep(.001,.006,abs(dy)))))

const res=film?1024:512,field=map(res)
const ocean=grid(8,5,film?640:320,film?400:200)
ocean.geometry.rotateX(-Math.PI/2).translate(0,0,1.5)
const op=ocean.geometry.attributes.position
const normals=ocean.geometry.attributes.normal,cols=ocean.geometry.parameters.widthSegments+1
const spacing=8/(cols-1)
const uv=p.xz.add(vec2(2,1)).div(4)
const raft=texture(field,uv).r
const cast=texture(field,uv.add(vec2(-.006,.003))).r
const ripples=texture(bed,uv.mul(.82).add(vec2(.07,.08))).xyz.sub(.5).add(texture(grain,p.xz.mul(vec2(.043,.115)).add(vec2(clock.mul(.005),clock.mul(.024)))).xyz.sub(.5).mul(.34))
const n=normalize(normalWorld.add(ripples.mul(.37)))
const ray=reflect(eye.negate(),n)
const fresnel=pow(float(1).sub(max(0,dot(n,eye))),4).mul(.87).add(.023)
const sky=smoothstep(.13,.25,ray.y.sub(ray.x.mul(.37)))
const towards=max(.18,ray.z.negate())
let distance=max(0,p.z).div(towards)
for(let i=0;i<3;i++){
  const point=p.add(ray.mul(distance))
  const depth=texture(atlas,point.xy.mul(vec2(.25,.5)).add(vec2(.5,.25))).r.mul(2).sub(1)
  distance=mix(distance,max(0,p.z.sub(depth)).div(towards),.68)
}
const hit=p.add(ray.mul(distance))
const exposureAtHit=texture(atlas,hit.xy.mul(vec2(.25,.5)).add(vec2(.5,.25))).g
const mirror=vec3(.75,.68,.59).mul(exposureAtHit).mul(smoothstep(-.06,.22,hit.y)).mul(smoothstep(-.29,.21,hit.x))
const reflection=mix(vec3(.006,.011,.015).add(mirror),vec3(.38,.57,.72),
  sky.mul(smoothstep(.35,.8,hit.y).add(float(1).sub(smoothstep(-.63,-.23,hit.x))).min(1)))
const bottom=texture(bed,uv.add(n.xz.mul(.062))).xyz
const refracted=uv.add(n.xz.mul(.048)).add(bottom.xy.mul(.024))
const pebble=texture(stones,refracted.add(ripples.xy.mul(.012))).r
const gravel=pebble.mul(texture(grain,p.xz.mul(.14)).r.mul(.39).add(.77))
const pool=float(1).sub(smoothstep(.07,.59,abs(p.x.add(.29))))
const caustic=pow(bottom.r,3).mul(gravel).mul(pool).mul(2.4)
const water=vec3(.001,.019,.025).add(vec3(.002,.54,.35).mul(caustic)).mul(float(1).sub(cast.mul(.7)))
const glint=pow(max(0,dot(ray,sun)),130).mul(1.7)
const base=mix(water,reflection,fresnel).add(glint)
const coverage=smoothstep(.07,.57,raft)
const fresh=texture(field,uv).g
const foamColor=mix(vec3(.115,.23,.29),vec3(.81,.88,.92),fresh).mul(raft.mul(.48).add(.45))
ocean.material.colorNode=mask?vec3(coverage):clay?vec3(dot(n,sun).mul(.43).add(.21).add(coverage.mul(.17))):mix(base,foamColor,coverage)

const foam=createWetFoam({seed,quality:film?'film':'realtime',source,sample})
const layers=film?15:5
const bubble=new T.MeshBasicNodeMaterial()
const spheres=new T.InstancedMesh(new T.IcosahedronGeometry(1,film?1:0),bubble,foam.x.length*layers)
spheres.frustumCulled=false
scene.add(spheres)
const rim=pow(float(1).sub(max(0,dot(normalWorld,eye))),2)
const spec=pow(max(0,dot(normalWorld,normalize(eye.add(sun)))),32)
bubble.transparent=true
bubble.opacityNode=clay||mask?float(1):rim.mul(film?.35:.51).add(film?.31:.48)
bubble.colorNode=mask?vec3(rim.mul(.44).add(.48)):clay?vec3(dot(normalWorld,sun).mul(.28).add(.52)):
  vec3(.019,.065,.09).mul(dot(normalWorld,sun).mul(.39).add(.62)).add(rim.mul(film?.38:.63)).add(spec.mul(film?.48:.79))
const matrix=new T.Matrix4()
// Match the diagonal of PlaneGeometry, even on a steep face.
function surface(x,z){
  const u=(x+4)/spacing,v=(z+1)/spacing
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+j*cols
  if(i<0||i>=cols-1||j<0||k+cols+1>=op.count)return height(x,z,clock.value)
  return a+b<=1?op.getY(k)*(1-a-b)+op.getY(k+1)*a+op.getY(k+cols)*b:
    op.getY(k+cols+1)*(a+b-1)+op.getY(k+cols)*(1-a)+op.getY(k+1)*(1-b)
}
function update(t){
  clock.value=t
  foam.advance(t)
  for(let i=0;i<op.count;i++)op.setY(i,height(op.getX(i),op.getZ(i),t))
  op.needsUpdate=true
  for(let i=0;i<op.count;i++){
    const left=i%cols?i-1:i,right=(i+1)%cols?i+1:i
    const front=i>=cols?i-cols:i,back=i+cols<op.count?i+cols:i
    const dx=(op.getY(left)-op.getY(right))/((right-left)*spacing)
    const dz=(op.getY(front)-op.getY(back))*cols/((back-front)*spacing)
    const length=1/Math.sqrt(1+dx*dx+dz*dz)
    normals.setXYZ(i,dx*length,length,dz*length)
  }
  normals.needsUpdate=true
  for(let i=0;i<421;i++){
    const x=rp.getX(i),y=height(x,contact(x,t),t)
    let high=y
    for(let s=1;s<=16;s++){
      const earlier=t-s*.08
      high=Math.max(high,height(x,face(x,0),earlier)-s*.006)
    }
    for(let j=i;j<rp.count;j+=421){
      line.array[j]=y
      stain.array[j]=high
    }
  }
  line.needsUpdate=stain.needsUpdate=true
  const data=field.image.data
  data.fill(0)
  // Narrow films span tensile contacts. Their opacity goes to zero
  // before the neighbour leaves the compact support of the pair force.
  for(let k=0;k<foam.linkCount;k+=2){
    const i=foam.links[k],j=foam.links[k+1]
    const x=foam.x[i],z=foam.z[i],dx=foam.x[j]-x,dz=foam.z[j]-z
    const d=Math.sqrt(dx*dx+dz*dz)
    const fade=Math.min(1,foam.age[i]*10,foam.age[j]*10,
      (foam.life[i]-foam.age[i])*2,(foam.life[j]-foam.age[j])*2)
    const ink=122*fade*Math.max(0,1-d/.04)
    const steps=Math.ceil(d*res/4)
    for(let s=1;s<steps;s++){
      const u=(x+dx*s/steps+2)*res/4-.5,v=(z+dz*s/steps+1)*res/4-.5
      const a=Math.floor(u),b=Math.floor(v)
      if(a<0||b<0||a>=res-1||b>=res-1)continue
      for(let h=b;h<=b+1;h++)for(let g=a;g<=a+1;g++){
        const index=4*(h*res+g)
        data[index]=Math.min(255,data[index]+ink*(1-Math.abs(g-u))*(1-Math.abs(h-v)))
      }
    }
  }
  let count=0
  for(let i=0;i<foam.count;i++){
    if(!foam.life[i])continue
    const x=foam.x[i],z=foam.z[i],age=foam.age[i],a=age/foam.life[i]
    const fade=Math.min(1,age*10,(1-a)*5)
    const cx=(x+2)*res/4-.5,cz=(z+1)*res/4-.5,r=foam.radius[i]*res*.53
    for(let j=Math.max(0,Math.ceil(cz-r));j<=cz+r&&j<res;j++)
      for(let k=Math.max(0,Math.ceil(cx-r));k<=cx+r&&k<res;k++){
        const w=1-((j-cz)**2+(k-cx)**2)/(r*r)
        if(w<=0)continue
        const index=4*(j*res+k)
        data[index]=Math.min(255,data[index]+w*w*fade*(167-105*a))
        data[index+1]=Math.min(255,data[index+1]+w*w*fade*172*Math.exp(-age*1.36))
      }
    for(let j=0;j<layers;j++){
      const angle=foam.key[i]*71+j*2.4,dr=.012*Math.sqrt(j/layers)
      const bx=x+dr*Math.cos(angle),bz=z+dr*Math.sin(angle)
      const radius=fade*(.0005+.0095*((foam.key[i]+j*.618)%1)**3*(.39+.61*Math.sqrt(a)))
      matrix.makeScale(radius,radius,radius).setPosition(bx,surface(bx,bz)+radius*.27,bz)
      spheres.setMatrixAt(count++,matrix)
    }
  }
  spheres.count=count
  spheres.instanceMatrix.needsUpdate=true
  field.needsUpdate=true
}
function renderAt(t){
  update(t+3)
  renderer.render(scene,camera)
}
window.renderAt=renderAt
renderAt(Number(params.get('frame')||0))
window.ready=true
console.log(renderer.backend.isWebGPUBackend?'webgpu':'webgl2',renderer.info.render.drawCalls,renderer.info.render.triangles,spheres.count)
if(!params.has('frame')){
  const start=performance.now()
  renderer.setAnimationLoop(()=>renderAt((performance.now()-start)/1000))
}
