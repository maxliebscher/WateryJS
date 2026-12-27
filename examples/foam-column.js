// Follow the liquid down to its first exit. Do not count the pool
// beneath a detached lip as part of the same optical path.
export function measureColumns(net,out){
  const {r,field,position:p,vertices}=net,n=2*r+2,slab=n*(r+2)
  for(let i=0;i<vertices;i++){
    const x=(p[3*i]+1)*r+.5,y=(p[3*i+1]+.4)*r+.5,z=(p[3*i+2]+.5)*r+.5
    const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz
    let j=Math.floor(y),d=0,prev=74
    for(let k=ix+n*j+slab*iz;j>0;j--,k-=n){
      const a=field[k]+fx*(field[k+1]-field[k])
      const b=field[k+slab]+fx*(field[k+slab+1]-field[k+slab])
      const rho=a+fz*(b-a)
      if(rho<74&&d>0){
        d+=(prev-74)/(prev-rho)
        break
      }
      d=y-j
      prev=rho
    }
    out[i]=Math.max(.25,d)/r
  }
}
