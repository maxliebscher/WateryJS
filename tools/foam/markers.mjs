// Retain near-interface liquid markers, including those outside the
// resolved density contour. Horizontal velocities are in 1/32 m/s.
export function markerWriter(sim,res){
  const [x,y,z]=sim.positions,[u,v,w]=sim.speeds
  const {density,n,slab}=sim
  const speed=v=>Math.max(-127,Math.min(127,Math.round(v*32)))
  function write(bytes,offset=0,vertical=0){
    let count=0
    for(let i=0;i<sim.count;i++){
      if(y[i]<-.18)continue
      const id=1+Math.floor((x[i]+1)*res)+n*(1+Math.floor((y[i]+.4)*res))+slab*(1+Math.floor((z[i]+.5)*res))
      if(density[id]>.73&&Math.min(density[id-1],density[id+1],density[id+n],density[id-n],
        density[id-slab],density[id+slab])>.36)continue
      if(bytes){
        const p=offset+8*count
        bytes.writeUInt16LE(Math.round((x[i]+1)*32767.5),p)
        bytes.writeUInt16LE(Math.round((y[i]+.4)*65535),p+2)
        bytes.writeUInt16LE(Math.round((z[i]+.5)*32767.5),p+4)
        bytes.writeInt8(speed(u[i]),p+6)
        bytes.writeInt8(speed(w[i]),p+7)
        bytes.writeInt8(speed(v[i]),vertical+count)
      }
      count++
    }
    return count
  }
  return write
}
