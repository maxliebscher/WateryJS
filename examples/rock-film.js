import {face} from './inlet.js'

// Millimetres of retained water. Rows increase downhill, from y=.6
// to still water. Advance by conservative fluxes between adjacent cells.
export function rockFilm(){
  const w=256,h=80,field=()=>new Float32Array(w*h)
  const height=field(),change=field(),groove=field(),slope=field()
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i+.5)/128-1,y=.6-(j+.5)*.0075,k=i+w*j
    const z=face(x,y)
    slope[k]=1/Math.hypot(1,(z-face(x,y-.0075))/.0075)
    groove[k]=Math.max(0,Math.min(1,(face(x-.012,y)+face(x+.012,y)-2*z)*47))
  }
  function step(density,res,high){
    const n=res*2+2,m=res+2
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i+.5)/128-1,y=.6-(j+.5)*.0075,k=i+w*j
      const a=1+Math.floor((x+1)*res),b=1+Math.floor((y+.4)*res)
      const c=1+Math.floor((face(x,y)+.5)*res)
      const wet=density[a+n*b+n*m*(c+1)]>76
      if(wet)height[k]=Math.max(height[k],.52+.22*groove[k])
      else if(high&&high[Math.round((x+1.5)*70)]>y*400)
        height[k]=Math.max(height[k],.18+.15*groove[k])
    }
    const dt=1/144
    for(let tick=0;tick<6;tick++){
      change.fill(0)
      for(let p=0;p<height.length;p++){
        const d=height[p]
        if(!d)continue
        // Viscous gravity film with contact retention in pits and a
        // bounded Courant number. Lateral transfer favours lower heads.
        const mobile=Math.max(0,d-.038-.08*groove[p])
        const flux=mobile*Math.min(.62,dt*9.81*slope[p]*mobile*mobile/(3*.0075))
        change[p]-=flux
        if(p+w<height.length)change[p+w]+=flux
        for(let side=-1;side<=1;side+=2){
          const q=p+side
          if((p/w|0)!==(q/w|0)||q<0||q>=height.length)continue
          const pull=Math.min(.14*mobile,.07*Math.max(0,d-height[q]+.5*(groove[q]-groove[p])))
          change[p]-=pull
          change[q]+=pull
        }
      }
      for(let p=0;p<height.length;p++)height[p]=Math.max(0,height[p]+change[p]-.044*dt)
    }
  }
  function write(out,offset=0){
    for(let p=0;p<height.length;p++)out[offset+p]=Math.min(255,Math.round(height[p]*160))
  }
  return {height,step,write}
}
