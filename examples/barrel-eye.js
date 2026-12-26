// Cache coordinates, in metres. Score a small sphere around the lens and
// the air corridor ahead. Prefer the nominal track to reduce jitter.
export function tubeEye(volume,R,x0,z0){
  const nx=20*R,plane=nx*8*R
  const rho=(a,b,c)=>volume[4*(a+b*nx+c*plane)]
  let best=-Infinity,X=x0,Y=2.85,Z=z0,clearance=0
  for(let k=-3;k<=3;k++)for(let j=-6;j<=6;j++)for(let i=-9;i<=9;i++){
    const x=x0+i*.13,y=2.85+j*.13,z=z0+k*.19
    const a=Math.round((x+10)*R-.5),b=Math.round(y*R-.5),c=Math.round(z*R-.5)
    let d2=Math.ceil(.42*R)**2,open=0
    const radius=Math.sqrt(d2)
    for(let dz=-radius;dz<=radius;dz++)for(let dy=-radius;dy<=radius;dy++)
      for(let dx=-radius;dx<=radius;dx++){
        const d=dx*dx+dy*dy+dz*dz
        if(d<d2&&rho(a+dx,b+dy,c+dz)>40)d2=d
      }
    for(;open<3*R&&rho(a,b,c-open)<48;open++);
    const d=Math.sqrt(d2)/R
    const score=Math.min(.35,d)*4+open/R*.08-.055*Math.hypot(i,j,k*1.6)
    if(score>best){X=x;Y=y;Z=z;best=score;clearance=d}
  }
  return [X,Y,Z,clearance]
}
