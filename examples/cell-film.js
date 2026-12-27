import {DataTexture,LinearFilter,Matrix4} from 'three/webgpu'

// A cell contributes only to a water fragment at the same camera depth.
// Resolve overlap in optical depth and compete for shared walls in pixels.
export function cellFilm(size){
  const pixels=new Uint8Array(size*size*4),map=new DataTexture(pixels,size,size)
  map.magFilter=map.minFilter=LinearFilter
  const wash=new Float32Array(size*size)
  const nearest=new Float32Array(size*size),second=new Float32Array(size*size)
  const layers=new Float32Array(size*size),depth=new Float32Array(size*size)
  const transform=new Matrix4()
  function write(frame,camera,net,shadow){
    const data=frame.bubbles,r=net.r,n=2*r+2,slab=n*(r+2),field=net.field
    camera.updateMatrixWorld()
    const m=transform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements
    const focal=camera.projectionMatrix.elements[5]*size*.5
    wash.fill(0);layers.fill(0);nearest.fill(2);second.fill(2);depth.fill(100)
    pixels.fill(0)
    for(let i=0;i<data.length;i+=4){
      let x=data[i]/32767.5-1,y=data[i+1]/65535-.4,z=data[i+2]/32767.5-.5
      // Newton projection onto the same trilinear iso-field as the water.
      // Reject dry or deeply submerged particles, including legacy frames.
      let supported=false,nx=0,ny=0,nz=0
      for(let pass=0;pass<3;pass++){
        const a=(x+1)*r+.5,b=(y+.4)*r+.5,c=(z+.5)*r+.5
        if(a<0||b<0||c<0||a>=n-1||b>=r+1||c>=n-1)break
        const base=(a|0)+(b|0)*n+(c|0)*slab
        const fx=a%1,fy=b%1,fz=c%1
        let rho=0,gx=0,gy=0,gz=0
        for(let t=0;t<8;t++){
          const value=field[base+(t&1)+(t&2?n:0)+(t&4?slab:0)]
          const i=t&1?fx:1-fx,j=t&2?fy:1-fy,k=t&4?fz:1-fz
          rho+=value*i*j*k
          gx+=value*(t&1?1:-1)*j*k
          gy+=value*i*(t&2?1:-1)*k
          gz+=value*i*j*(t&4?1:-1)
        }
        if(rho<14||rho>171)break
        if(Math.abs(rho-74)<5){
          const inv=1/(Math.sqrt(gx*gx+gy*gy+gz*gz)||1)
          nx=gx*inv;ny=gy*inv;nz=gz*inv
          supported=true
          break
        }
        const slope=gx*gx+gy*gy+gz*gz
        if(slope<160)break
        const s=(74-rho)/(r*slope)
        x+=gx*s;y+=gy*s;z+=gz*s
      }
      if(!supported)continue
      const d=m[3]*x+m[7]*y+m[11]*z+m[15]
      if(d<.02)continue
      const u=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/d)*size*.5-.5
      const v=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/d)*size*.5-.5
      const fresh=1-(data[i+3]>>10)/63
      const stored=(data[i+3]&1023)*.00001
      // Convert the older radius distribution by matching its quantiles.
      const radius=frame.film?stored:.0005+.0095*((stored-.0005)/.0095)**2.8
      const reach=(radius+.00075*fresh)*focal/d
      const basis=camera.matrixWorld.elements
      const sx=nx*basis[0]+ny*basis[1]+nz*basis[2]
      const sy=-nx*basis[4]-ny*basis[5]-nz*basis[6]
      const tilt=1/Math.max(.39,1-sx*sx-sy*sy)

      if(shadow){
        const sx=data[i]>>8,sz=data[i+2]>>8
        for(let j=Math.max(0,sz-2);j<=sz+2&&j<256;j++)for(let k=Math.max(0,sx-2);k<=sx+2&&k<256;k++){
          const index=4*(j*256+k)
          shadow[index]=Math.min(255,shadow[index]+32*fresh)
        }
      }
      // Fine interstitial bubbles ride the parent tangent plane. Their
      // scattering fades first, leaving the resolved air cell and gaps.
      const birth=frame.frame-(frame.airMotion?.[i+3]??frame.frame)
      let state=Math.imul(birth,0x535f)^Math.imul(data[i+3]&1023,0x7331)
      const grains=size<512?3:5
      const rise=frame.airMotion?Math.min(1,frame.airMotion[i+3]/8)**2:1
      if(!rise)continue
      for(let t=-1;t<=grains;t++){
        state=(Math.imul(state,1664525)+1013904223)>>>0
        const angle=state*1.46291808e-9
        const reachFilm=t>0?(.005+.009*fresh)*focal/d*Math.sqrt((state&65535)/65536):0
        const ax=Math.sin(angle),ay=Math.cos(angle)
        const cx=u+reachFilm*ax/camera.aspect
        const cy=v+reachFilm*ay
        const projected=t<0?(.007+.011*fresh)*focal/d:
          t?(.001+.0035*((state>>16)&255)/255)*focal/d:reach+.004*focal/d
        const width=Math.max(.62,projected*1.1/camera.aspect),height=Math.max(.62,projected*1.1)
        const density=rise*fresh*(t>0?Math.min(1,projected*projected):1)
        if(density<.03)continue
        for(let j=Math.max(0,Math.ceil(cy-height*1.19));j<=cy+height*1.19&&j<size;j++){
          for(let k=Math.max(0,Math.ceil(cx-width*1.19));k<=cx+width*1.19&&k<size;k++){
            const du=(k-cx)/width,dv=(j-cy)/height
            const stretch=du*ax+dv*ay
            const q=du*du+dv*dv+tilt*(du*sx+dv*sy)**2-.29*stretch**2
            if(q>=1)continue
            const index=k+j*size
            if(depth[index]<d-.045)continue
            if(depth[index]>d+.045){
              wash[index]=layers[index]=0
              nearest[index]=second[index]=2
            }
            depth[index]=Math.min(depth[index],d)
            if(t<0){
              wash[index]+=density*(1-q)**2
              continue
            }
            // A draining parent leaves a hollow bounded by its film.
            const wall=Math.max(0,1-Math.abs(q-.36)*3.9)*Math.max(0,.62+stretch)
            layers[index]+=density*(t?(1-q)**2:.95*wall+.55*fresh*(1-q)**2)
            if(q<nearest[index]){second[index]=nearest[index];nearest[index]=q}
            else if(q<second[index])second[index]=q
          }
        }
      }
    }
    for(let i=0;i<nearest.length;i++){
      const d=nearest[i]
      if(d>1&&wash[i]<.92)continue
      // Smooth union of overlapping parcels. Only a group can sustain
      // the thin film between individual bubble walls.
      const body=Math.min(1,Math.max(0,(wash[i]-.58)*.6))
      // A distinct unshared centre stays translucent. The difference
      // between the closest two cells leaves their common wall intact.
      const centre=Math.max(0,1-4*d)*Math.min(1,3*(second[i]-d))
      layers[i]=(layers[i]+body*(d>1?.31:.14))*(1-.83*centre)
      const coverage=Math.min(1,Math.max(0,(layers[i]-.16)*2.8))
      pixels[i*4]=Math.round(coverage*255)
      pixels[i*4+1]=d>1?0:140*Math.max(0,1-3*Math.min(1-d,second[i]-d))
      pixels[i*4+2]=255*(1-Math.exp(-layers[i]))
      pixels[i*4+3]=Math.min(255,Math.round(depth[i]*32*coverage))
    }
    map.needsUpdate=true
  }
  return {map,write}
}
