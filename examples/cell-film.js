import {DataTexture,LinearFilter} from 'three/webgpu'

// Weighted Voronoi competition on the exposed surface. Alpha carries
// elevation so a plunging lip cannot paint a second layer underneath it.
export function cellFilm(size){
  const pixels=new Uint8Array(size*size*4),map=new DataTexture(pixels,size,size)
  map.magFilter=map.minFilter=LinearFilter
  const nearest=new Float32Array(size*size),second=new Float32Array(size*size)
  function write(data){
    pixels.fill(0)
    nearest.fill(2)
    second.fill(2)
    for(let i=0;i<data.length;i+=4){
      const x=data[i]*size/65535-.5,z=data[i+2]*size/65535-.5
      const fresh=1-(data[i+3]>>10)/63
      const r=((data[i+3]&1023)*.00001+.0028*fresh)*size*.88
      const top=data[i+1]>>8
      for(let j=Math.max(0,Math.floor(z-r));j<=z+r&&j<size;j++){
        for(let k=Math.max(0,Math.floor(x-r));k<=x+r&&k<size;k++){
          const d=((k-x)**2+(j-z)**2)/(r*r)
          if(d>=1)continue
          const index=k+j*size,p=index*4
          pixels[p+2]=Math.min(255,pixels[p+2]+(1-d)*fresh*136)
          if(d<nearest[index]){
            second[index]=nearest[index]
            nearest[index]=d
            pixels[p+3]=top
          }else if(d<second[index])second[index]=d
        }
      }
    }
    for(let i=0;i<nearest.length;i++){
      const d=nearest[i]
      if(d>1)continue
      pixels[i*4]=Math.min(255,(1-d)*900)
      pixels[i*4+1]=255*Math.max(0,1-4*Math.min(1-d,second[i]-d))
    }
    map.needsUpdate=true
  }
  return {map,write}
}
