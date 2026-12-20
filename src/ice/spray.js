// A splash and the air it entrains share a release clock. Analytic paths
// allow reverse playback and arbitrary seeks without a particle simulation.
import {BufferAttribute,BufferGeometry,DataTexture,DynamicDrawUsage,LinearFilter,LinearMipmapLinearFilter,
  Mesh,MeshBasicMaterial,Vector3} from 'three'
import {randomStream,ramp} from './fracture.js'

// Sky reflection at the upper rim, a dark refracted core and a lower caustic.
// The second cell is an air bubble viewed through water.
function lenses(){
  const n=64,data=new Uint8Array(8*n*n)
  for(let k=0;k<2;k++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,r=Math.hypot(u,v)
    const rim=ramp(.59,.87,r),shine=Math.exp(-22*((u+.30)**2+(v-.55)**2))
    const crescent=Math.exp(-108*(r-.68)**2)*ramp(.16,.68,-v+.34*u)
    const f=.032+rim*.28+.85*shine+.61*crescent+.17*ramp(-.1,.67,k?-v:v)
    const p=(y*2*n+k*n+x)*4
    data[p]=Math.min(255,195*f);data[p+1]=Math.min(255,235*f);data[p+2]=Math.min(255,255*f+9)
    data[p+3]=255*(1-ramp(.86,.99,r))*Math.min(1,(k?.23:.39)+.63*rim+shine+crescent)
  }
  const map=new DataTexture(data,2*n,n)
  map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter;map.needsUpdate=true
  return map
}

export function createFractureSpray(seed){
  const rand=randomStream(seed^0x73c1),drops=[]
  for(let fan=0;fan<30;fan++){
    const exit=fan>=24,angle=(rand()-.5)*4.65,at=exit?.09+.104*rand():.044+.29*rand()
    const speed=(.29+.59*rand())*(exit?.52:1),spread=.09+.28*rand()
    for(let j=0;j<10;j++){
      const air=j>=5,a=angle+.52*(rand()-.5),r=.033+.021*rand()
      const dx=Math.cos(a),dz=Math.sin(a),s=spread*(.43+.75*rand()),vy=speed*(.69+.6*rand())
      const radius=.00035+(air?.0027:.00165)*rand()**2
      drops.push({exit,air,at:at+.063*rand(),x:r*dx-.023,z:r*dz,dx:dx*s,dz:dz*s,vy,radius,
        rise:.038+radius*36,spin:rand()*6.28,light:.72+.73*rand()})
    }
  }
  const n=drops.length,geometry=new BufferGeometry(),index=[]
  const attribute=(name,size)=>{
    const a=new BufferAttribute(new Float32Array(4*n*size),size).setUsage(DynamicDrawUsage)
    geometry.setAttribute(name,a)
    return a
  }
  const pos=attribute('position',3),uv=attribute('uv',2),color=attribute('color',4)
  for(let i=0;i<4*n;i+=4)index.push(i,i+1,i+2,i,i+2,i+3)
  geometry.setIndex(index);geometry.setDrawRange(0,0)
  const material=new MeshBasicMaterial({map:lenses(),transparent:true,depthWrite:false,vertexColors:true})
  const mesh=new Mesh(geometry,material)
  mesh.name='Ice break · droplets and entrained air';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=4
  const normal=new Vector3(),right=new Vector3(),up=new Vector3(),lastEye=new Vector3()
  let previous
  function update(state,eye,strike){
    if(previous===state&&lastEye.equals(eye))return
    previous=state;lastEye.copy(eye)
    const age=state.free,out=state.t-state.detach-.11
    // Include the last delays in each fan as well as the bubble lifetime.
    if(age<=0||age>1.7&&(out<0||out>1.56)){mesh.visible=false;geometry.setDrawRange(0,0);return}
    let count=0
    for(const d of drops){
      const t=(d.exit?out:age)-d.at
      if(t<=0||t>1.3)continue
      let x=strike.z+d.x,z=strike.w+d.z,y,alpha,vx=0,vy=0,vz=0
      if(d.air){
        // Water carries air down next to the sinking fragment. The larger
        // bubbles escape first; the last tiny ones collect under the lip.
        const h=.19*(1-Math.exp(-5*t))
        x+=h*d.dx+.0028*Math.sin(16*t+d.spin);z+=h*d.dz+.003*Math.cos(13*t+d.spin)
        y=-.006-(.022+.077*d.vy)*(1-Math.exp(-17*t))+t*d.rise
        if(y>=-.002)continue
        alpha=ramp(0,.045,t)*(1-ramp(1.05,1.3,t))*ramp(.002,.012,-y)
        if(eye.y>=0)alpha*=.38*Math.exp(26*y)
      }else{
        y=.003+d.vy*t-4.905*t*t
        if(y<=0||eye.y<0)continue
        x+=d.dx*t;z+=d.dz*t;vx=d.dx;vy=d.vy-9.81*t;vz=d.dz
        alpha=ramp(0,.014,t)*ramp(0,.005,y)
      }
      if(alpha<.01)continue
      normal.set(eye.x-x,eye.y-y,eye.z-z).normalize()
      right.set(normal.z,0,-normal.x)
      if(right.lengthSq()<1e-8)right.set(1,0,0)
      else right.normalize()
      up.crossVectors(normal,right)
      // Stretch only along the projected velocity. Lighting stays upright.
      const a=vx*right.x+vz*right.z,b=vx*up.x+vy*up.y+vz*up.z,scale=d.radius*(d.exit?.73:1)
      const glint=(d.air?1.06:1.55)*d.light
      for(let j=0;j<4;j++){
        const sx=j===1||j===2?1:-1,sy=j>1?1:-1,k=4*count+j
        const stretch=1.6*(a*sx+b*sy),u=scale*(sx+a*stretch),v=scale*(sy+b*stretch)
        pos.setXYZ(k,x+right.x*u+up.x*v,y+up.y*v,z+right.z*u+up.z*v)
        uv.setXY(k,(d.air?.75:.25)+.245*sx,.5+.49*sy)
        color.setXYZW(k,glint,glint,glint,alpha)
      }
      count++
    }
    geometry.setDrawRange(0,count*6);mesh.visible=count!==0
    if(count)for(const attr of [pos,uv,color]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,4*count*attr.itemSize);attr.needsUpdate=true
    }
  }
  return {mesh,update,dispose(){mesh.removeFromParent();geometry.dispose();material.map.dispose();material.dispose()}}
}
