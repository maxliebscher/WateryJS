// Secondary spray and draining water live only in the film export.
// Positions are solver XYZ until packed for Blender.
export function impact(scene,mesh,res,seed,bursts=false){
  const scale=scene.metresPerUnit??1,h=1/res
  const n=scene.bodies.reduce((sum,b)=>sum+b.positions.length/3,0)
  const down=new Int32Array(n).fill(-1),xyz=new Float32Array(n*3)
  const active=[],film=new Float32Array(n),incoming=new Float32Array(n)
  let offset=0
  for(const body of scene.bodies){
    const t=body.indices
    xyz.set(body.positions,3*offset)
    if(body.kind!=='bed'){
      for(let j=0;j<t.length;j++){
        const a=t[j]+offset,b=t[j%3===2?j-2:j+1]+offset
        if(xyz[3*b+1]<xyz[3*(down[a]<0?a:down[a])+1])down[a]=b
      }
      for(let j=offset;j<offset+body.positions.length/3;j++){
        const x=xyz[j*3],y=xyz[j*3+1],z=xyz[j*3+2]
        if(Math.abs(x)<.98&&z>-.48&&z<1.48&&y>-.12&&y<.56)active.push(j)
      }
    }
    offset+=body.positions.length/3
  }
  const drops=[],fans=[],speed=new Float32Array(3)
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  return function step(frame,velocity){
    const width=res*2+2,slab=width*(res+2)
    const density=(x,y,z)=>frame.density[1+Math.floor((x+1)*res)+
      width*(1+Math.floor((y+.4)*res))+slab*(1+Math.floor((z+.5)*res))]||0
    incoming.fill(0)
    for(let i=fans.length-1;i>=0;i--){
      const fan=fans[i]
      fan[7]+=1/24
      if(fan[7]>Math.min(.24,1.8*fan[5]*scale/9.81))fans.splice(i,1)
    }
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i]
      d[1]-=.5*9.81/(24*24*scale)
      for(let k=0;k<3;k++)d[k]+=d[3+k]/24
      d[4]-=9.81/(24*scale)
      d[7]+=1/24
      if(d[7]>.48||Math.abs(d[0])>=1||d[2]<-.5||d[2]>1.5||d[1]>.6||
        mesh.at(d[0],d[1],d[2])<d[6]||density(d[0],d[1],d[2])>75)drops.splice(i,1)
    }
    for(const i of active){
      const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2]
      const a=mesh.at(x+h,y,z)-mesh.at(x-h,y,z)
      const b=mesh.at(x,y+h,z)-mesh.at(x,y-h,z)
      const c=mesh.at(x,y,z+h)-mesh.at(x,y,z-h)
      const inv=1/Math.max(.00001,Math.sqrt(a*a+b*b+c*c))
      const u=x+a*inv*h,v=y+b*inv*h,w=z+c*inv*h
      let mass=film[i]*.964
      if(density(u,v,w)>30){
        velocity(u,v,w,speed,0)
        const rise=speed[2],slam=Math.max(0,(-speed[0]*a-rise*b+speed[1]*c)*inv)
        const impulse=scale*Math.max(0,rise+(scene.swell?1.28:.9)*slam)
        mass=Math.min(1,mass+.43*impulse)
        if(impulse>.35&&density(u,v+1.4*h,w)<62&&random()<Math.min(.6,(impulse-.35)*.45)){
          if(bursts){
            // A fan shares one impulse. Resolve its trailing sheet for a
            // few frames, then let the rim continue as ballistic drops.
            const side=Math.max(.00001,Math.hypot(a,c)),nx=a/side,nz=c/side
            const launch=Math.min(3.4,.51+1.12*impulse)/scale
            const width=(.016+.037*random())/scale
            const dx=.16*speed[0]+.38*launch*nx,dz=-.16*speed[1]+.38*launch*nz
            if(impulse>.67&&side>.00001&&density(u,v+h,w)<75&&mesh.at(u,v+h,w)>0)
              fans.push([u,-w,v+h,dx,-dz,launch,width,1/48,random()*6.28])
            const amount=Math.ceil(Math.min(23,7+8*impulse))
            for(let j=0;j<amount;j++){
              const t=random()*2-1,radius=(.001+.005*random()**3)/scale
              const spread=t*launch*.56,flight=.48+.85*random()
              const d=[u+t*width*nz,v+h*(.8+random()*.7),w-t*width*nx,
                dx+spread*nz,launch*flight,dz-spread*nx,radius,0]
              if(mesh.at(d[0],d[1],d[2])>radius&&density(d[0],d[1],d[2])<75)drops.push(d)
            }
          }else{
            const kick=(.21+.53*random())*impulse/scale
            const d=[u,v+h,w,.56*speed[0]+kick*a*inv,(.37+random()*.61)*impulse/scale,
              -.56*speed[1]+kick*c*inv,(.0004+.00148*random()**2)/scale,0]
            if(mesh.at(d[0],d[1],d[2])>d[6]&&density(d[0],d[1],d[2])<75)drops.push(d)
          }
        }
      }
      const flux=down[i]<0?0:mass*(.16+.48*mass)
      if(flux)incoming[down[i]]+=flux
      incoming[i]+=mass-flux
    }
    for(const i of active)film[i]=Math.min(1,incoming[i])
    return {drops,film,fans}
  }
}
