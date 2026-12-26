import {createFan} from './barrel-sheet.js'
import {createPlume} from './barrel-spray.js'
import {BufferAttribute,Group,Mesh,PlaneGeometry} from 'three'
import {streamNoise} from './plunge.js'
import {waterMaterial} from './barrel-material.js'

const sat=x=>Math.min(1,Math.max(0,x))
function ramp(x){
  const u=sat(x)
  return u*u*(3-2*u)
}

// Coordinates travel with the peel. X along the crest, +Z shoreward.
// A circular inner wall joins the trough tangentially. The outside
// streamline returns around the tip and runs down the back of the swell.
export function createBarrel({seed=6138,quality='realtime'}={}){
  if(!Number.isInteger(seed)||!['film','realtime'].includes(quality))throw RangeError('Invalid barrel options')
  const film=quality==='film',noise=streamNoise(seed)
  const nx=film?520:220,ny=film?360:144
  const grid=new PlaneGeometry(1,1,nx,ny)
  const position=grid.attributes.position
  const flow=new BufferAttribute(new Float32Array(position.count*4),4)
  grid.setAttribute('flow',flow)
  const material=waterMaterial(noise,film)
  const group=new Group(),water=new Mesh(grid,material)
  water.frustumCulled=false
  const plume=createPlume(noise,material.userData.grain,film)
  const fan=createFan(noise,material.userData.grain,film)
  group.add(water,plume.mesh,fan.mesh)
  function update(t){
    plume.update(t)
    fan.update(t-2.45)
    const peel=t*5.4,burst=ramp((t-1.42)*2.1)*(1-ramp((t-2.6)*1.2))
    for(let i=0;i<=nx;i++){
      const u=2*i/nx-1,x=17*u+82*u**9,X=x+peel
      const fade=ramp((16-Math.abs(x))/10)
      const phase=x+.65*noise(X*.53,t)
      const close=ramp((2-phase)/4+burst*1.6)
      const lift=ramp((13-phase)/9)
      const radius=1.72+.15*noise(X*.26,t*.38)-.74*burst*ramp((7-phase)/6)
      const end=2.35+1.3*lift+1.05*close+.05*noise(X*4,t*3)
      const tipZ=radius*(1-Math.sin(end)),tipY=radius*(1-Math.cos(end))-close*1.78*ramp((end-3.4)/1.25)
      for(let j=0;j<=ny;j++){
        const k=j*(nx+1)+i,v=j/ny
        let z,y,s,depth
        if(v<.25){
          const q=1-v*4
          z=radius+6*q+80*q**5
          y=0
          s=radius-z
          depth=5
        }else if(v<=.75){
          const a=(v-.25)*2*end
          z=radius*(1-Math.sin(a))
          y=radius*(1-Math.cos(a))-close*1.78*ramp((a-3.4)/1.25)
          s=a*radius
          depth=.055+4*(1-ramp((a-1.5)/2.8))
        }else{
          const q=(v-.75)*4
          z=tipZ+.55*Math.sin(Math.PI*q)-5*q*q-87*q**7
          y=tipY+(3.95-tipY)*ramp(q*3.1)
          y*=Math.exp(-(Math.max(0,-z)**2)/43)
          s=end*radius+q*7
          depth=.08+q*2
        }
        const lip=ramp((v-.55)*6)*(1-ramp((v-.75)*4))
        // Integrate travel time at 2 m/s in the trough, accelerating
        // to 4.8 m/s over the first two metres of the wall.
        const travel=s<0?s*.5:s<2?Math.log1p(.7*s)/1.4:Math.log(2.4)/1.4+(s-2)/4.8
        const label=(travel-t)*2
        const b=label+.19*noise(X*.9,label*.7)
        y+=.022*noise(X*1.3,b*1.9)+.013*noise(X*6,b*5)+lip*.115*noise(X*5,b)
        z+=lip*.078*noise(X*4,b*2)
        const flat=(.45-v)*10+80*Math.max(0,1-v*4)**5-87*Math.max(0,v*4-3)**7
        position.setXYZ(k,x,y*fade,z*fade+(1-fade)*flat)
        const shear=lip*(2.5*Math.sin(.124*b)+.16*noise(X*1.1,b*1.7))
        flow.setXYZW(k,X+shear,b,depth,lip)
      }
    }
    position.needsUpdate=flow.needsUpdate=true
  }
  function dispose(){fan.dispose();plume.dispose();grid.dispose();material.userData.grain.dispose();material.dispose()}
  update(0)
  return {group,update,dispose}
}
