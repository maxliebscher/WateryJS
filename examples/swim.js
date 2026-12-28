// Free look and swimming for the example scenes. The guided camera keeps
// running until the first drag, wheel or movement key takes over.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const moves={KeyW:[0,0,1],ArrowUp:[0,0,1],KeyS:[0,0,-1],ArrowDown:[0,0,-1],KeyA:[-1,0,0],ArrowLeft:[-1,0,0],KeyD:[1,0,0],ArrowRight:[1,0,0],KeyE:[0,1,0],KeyQ:[0,-1,0]}

/** Tallest point per cell, as a cheap obstacle map. Large triangles are sampled inside. */
export function heightMap(group,[x0,x1],[z0,z1],cell=.12,ceiling=Infinity,solid=()=>true){
  const w=Math.ceil((x1-x0)/cell),d=Math.ceil((z1-z0)/cell)
  const map=new Float32Array(w*d).fill(-Infinity)
  function mark(x,y,z){
    if(y>ceiling)return
    const k=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell)
    if(k>=0&&j>=0&&k<w&&j<d&&y>map[j*w+k])map[j*w+k]=y
  }
  group.updateMatrixWorld(true)
  group.traverse(o=>{
    const p=o.isMesh&&!o.isInstancedMesh&&solid(o)&&o.geometry.attributes.position
    if(!p)return
    const a=p.array,m=o.matrixWorld.elements,index=o.geometry.index?.array
    const at=(i,r)=>a[i]*m[r]+a[i+1]*m[4+r]+a[i+2]*m[8+r]+m[12+r]
    if(!index){
      for(let i=0;i<p.count*3;i+=3)mark(at(i,0),at(i,1),at(i,2))
      return
    }
    for(let i=0;i<index.length;i+=3){
      const u=index[i]*3,v=index[i+1]*3,w=index[i+2]*3
      const uz=at(u,2),vz=at(v,2),wz=at(w,2)
      if(uz<z0&&vz<z0&&wz<z0||uz>z1&&vz>z1&&wz>z1)continue
      const ux=at(u,0),uy=at(u,1),vx=at(v,0),vy=at(v,1),wx=at(w,0),wy=at(w,1)
      const size=Math.max(Math.abs(ux-vx),Math.abs(vx-wx),Math.abs(wx-ux),Math.abs(uz-vz),Math.abs(vz-wz),Math.abs(wz-uz))
      const n=Math.min(40,Math.ceil(size/cell))
      for(let b=0;b<=n;b++)for(let c=0;b+c<=n;c++){
        const f=b/n,g=c/n,h=1-f-g
        mark(ux*h+vx*f+wx*g,uy*h+vy*f+wy*g,uz*h+vz*f+wz*g)
      }
    }
  })
  return (x,z)=>{
    const k=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell)
    let y=-Infinity
    for(let b=Math.max(0,j-1);b<=Math.min(d-1,j+1);b++)for(let c=Math.max(0,k-1);c<=Math.min(w-1,k+1);c++)y=Math.max(y,map[b*w+c])
    return y
  }
}

/** `bounds(camera.position)` returns [min,max] for x, y, z and yaw. */
export function freeSwim(canvas,camera,{bounds,ground,speed=.95,clearance=.14,onStart}){
  const keys=new Set(),touches=new Map(),velocity=[0,0,0]
  let free=false,yaw=0,pitch=0,yawTo=0,pitchTo=0,dolly=0
  camera.rotation.order='YXZ'
  function begin(){
    if(free)return
    free=true
    // YXZ Euler angles of the guided pose, so taking over never jumps.
    yaw=yawTo=camera.rotation.y
    pitch=pitchTo=camera.rotation.x
    velocity.fill(0)
    onStart?.()
  }
  function end(){
    free=false
    dolly=0
    keys.clear()
  }
  canvas.style.touchAction='none'
  canvas.style.cursor='grab'
  canvas.addEventListener('pointerdown',e=>{
    touches.set(e.pointerId,[e.clientX,e.clientY])
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor='grabbing'
  })
  canvas.addEventListener('pointermove',e=>{
    const last=touches.get(e.pointerId)
    if(!last)return
    const dx=e.clientX-last[0],dy=e.clientY-last[1]
    if(touches.size===2){
      const other=[...touches].find(([id])=>id!==e.pointerId)[1]
      const before=Math.hypot(last[0]-other[0],last[1]-other[1])
      const after=Math.hypot(e.clientX-other[0],e.clientY-other[1])
      begin()
      dolly+=(after-before)*.006
    }else if(dx||dy){
      begin()
      const rate=camera.fov*Math.PI/180/innerHeight
      yawTo+=dx*rate
      pitchTo=clamp(pitchTo+dy*rate,-1.35,1.35)
    }
    last[0]=e.clientX
    last[1]=e.clientY
  })
  function release(e){
    touches.delete(e.pointerId)
    if(!touches.size)canvas.style.cursor='grab'
  }
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('pointercancel',release)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    begin()
    dolly-=clamp(e.deltaY*(e.deltaMode===1?16:1),-120,120)*.0026
  },{passive:false})
  addEventListener('keydown',e=>{
    if(!moves[e.code]||e.ctrlKey||e.metaKey||e.altKey)return
    e.preventDefault()
    begin()
    keys.add(e.code)
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',()=>keys.clear())
  const depth=p=>ground(p.x,p.z)+clearance-p.y
  function step(dt){
    dt=Math.min(dt,.05)
    const limits=bounds(camera.position)
    yawTo=clamp(yawTo,...limits.yaw)
    const turn=1-Math.exp(-dt*14)
    yaw+=(yawTo-yaw)*turn
    pitch+=(pitchTo-pitch)*turn
    camera.rotation.set(pitch,yaw,0)
    let right=0,rise=0,ahead=0
    for(const key of keys){
      const m=moves[key]
      right+=m[0]
      rise+=m[1]
      ahead+=m[2]
    }
    const n=Math.max(1,Math.hypot(right,rise,ahead)),pull=dolly*(1-Math.exp(-dt*6))
    dolly-=pull
    ahead=ahead/n*speed+pull/Math.max(dt,.001)
    right*=speed/n
    rise*=speed/n
    const c=Math.cos(yaw),s=Math.sin(yaw),level=Math.cos(pitch)
    const goal=[c*right-s*level*ahead,rise+Math.sin(pitch)*ahead,-s*right-c*level*ahead]
    const follow=1-Math.exp(-dt*5)
    const p=camera.position
    for(const [i,axis] of [[0,'x'],[1,'y'],[2,'z']]){
      velocity[i]+=(goal[i]-velocity[i])*follow
      const old=p[axis],inside=Math.max(0,depth(p))
      p[axis]=clamp(old+velocity[i]*dt,Math.min(old,limits[axis][0]),Math.max(old,limits[axis][1]))
      // Slide along coral. A guided pose inside a cell may only leave it.
      if(depth(p)>inside){
        p[axis]=old
        velocity[i]=0
        // Glide over an obstacle in the way instead of stopping dead.
        if(i!==1&&goal[i])p.y=Math.min(Math.max(p.y,limits.y[1]),p.y+speed*.45*dt)
      }
    }
  }
  return {get active(){return free},step,end}
}
