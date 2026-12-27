// Keep the optical history on moving water. Forward scatter a vertex to
// its predicted next position, then gather the nearest surviving sample
// on the new triangulation. Velocities use the film coordinate system.
export function filmHistory(res){
  const reach=1.15/res
  const key=(x,y,z)=>Math.floor(x/reach)+1024*(Math.floor(y/reach)+1024*Math.floor(z/reach))
  let previous=null
  const v=new Float32Array(3)
  return function advance(position,field,source,velocity,mist){
    const count=field.length/9
    const next=new Map(),coverage=new Float32Array(count)
    for(let i=0;i<count;i++){
      const p=3*i,q=9*i
      const x=position[p],y=position[p+1],z=position[p+2]
      if(y<-.2||field[q+2]<-.32)continue
      const mass=field[q],age=field[q+1]
      let old
      if(previous){
        const id=key(x,y,z)
        let best=reach*reach
        for(let c=-1;c<=1;c++)for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
          for(let t=previous.get(id+a+1024*(b+1024*c));t;t=t.link){
            const d=(t.x-x)**2+(t.y-y)**2+(t.z-z)**2
            if(d<best){best=d;old=t}
          }
        }
      }
      // The first cache frame has a simulated pre-roll. Later unmatched
      // old samples cannot restart a raft after a missed projection.
      if(previous&&!old?.opacity&&!source[i])field[q]=0
      const target=Math.min(1,field[q]/2.2)
      const opacity=old?.opacity??(previous?0:Math.min(target,age*6))
      coverage[i]=Math.max(0,Math.min(opacity+1/24,Math.max(opacity-1/96,target)))
      if(old?.opacity){
        // Limit loss from a failed projection and keep the age of a
        // surviving raft stable when the underlying samples change.
        field[q]=Math.max(old.mass*.90,Math.min(old.mass+.36,mass))
        field[q+1]=Math.min(1,Math.max(old.age-1/96,Math.min(old.age+1/144,age)))
      }else if(previous)field[q]=Math.min(.36,field[q])
      velocity(x,y,z,v,0)
      // Entrained microbubbles trail a compressed front briefly. Reuse
      // the same forward correspondence as the coverage envelope.
      const plume=Math.min(1,Math.max(0,(mass-1.8)/6))*Math.max(0,1-age)*
        Math.min(1,.48+Math.abs(v[2])*2)
      const haze=Math.min(1,(old?.haze??plume)*.87+.22*plume)
      if(mist)mist[i]=haze
      const a=x+v[0]/24,b=y+v[2]/24,c=z-v[1]/24,id=key(a,b,c)
      next.set(id,{x:a,y:b,z:c,haze,opacity:coverage[i],mass:field[q],age:field[q+1],link:next.get(id)})
    }
    previous=next
    return coverage
  }
}
