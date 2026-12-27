const mix=(a,b,u)=>a+(b-a)*u
export function streamNoise(seed){
  const n=256, a=new Float32Array(n*n)
  let r=(seed|0)||1
  for(let i=0;i<a.length;i++){
    r^=r<<13; r^=r>>>17; r^=r<<5
    a[i]=r/2147483648
  }
  const sample=(x,z)=>{
    const i=Math.floor(x),j=Math.floor(z),p=i&255,q=(i+1)&255
    const l=(j&255)*n,h=((j+1)&255)*n
    const f=x-i,w=z-j,u=f*f*(3-2*f),v=w*w*(3-2*w)
    return mix(mix(a[l+p],a[l+q],u),mix(a[h+p],a[h+q],u),v)
  }
  sample.lattice=a
  return sample
}
