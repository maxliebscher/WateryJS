import {DataTexture,LinearFilter} from 'three/webgpu'

// Average horizontal marker velocities in overlapping bins. Older
// density-only caches have no velocity channel.
export function surfaceFlow(res){
  const n=2*res,pixels=new Uint8Array(4*n*n)
  const map=new DataTexture(pixels,n,n)
  map.magFilter=map.minFilter=LinearFilter
  const bins=new Float32Array(pixels.length)
  function write(markers){
    bins.fill(0)
    for(let i=0;i<markers.length;i+=4){
      const x=markers[i]*n/65535,z=markers[i+2]*n/65535
      const u=markers[i+3]<<24>>24,v=markers[i+3]<<16>>24
      for(let j=Math.max(0,Math.floor(z)-1);j<=z+1&&j<n;j++){
        for(let k=Math.max(0,Math.floor(x)-1);k<=x+1&&k<n;k++){
          const w=1/(.4+(k+.5-x)**2+(j+.5-z)**2),q=4*(k+j*n)
          bins[q]+=u*w;bins[q+1]+=v*w;bins[q+2]+=w
        }
      }
    }
    for(let i=0;i<pixels.length;i+=4){
      pixels[i]=128+Math.round(bins[i]/(bins[i+2]||1))
      pixels[i+1]=128+Math.round(bins[i+1]/(bins[i+2]||1))
    }
    map.needsUpdate=true
  }
  return {map,write}
}
