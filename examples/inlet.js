import {fbm} from '../src/swash/beach.js'

const {sin,cos,abs,exp,max,hypot}=Math
export function wall(x){
  return max(.38-.75*abs(x-.47),.13-.84*abs(x+1.05),-.63)+.036*sin(15*x)+.016*sin(31*x)
}
function phase(x,z,t){
  return 4.3*t+4.1*z-.82*x+.45*sin(2.31*t+3*x)+.23*sin(6.7*x-1.6*t)
}
export function height(x,z,t){
  const d=z-wall(x),a=phase(x,z,t),b=phase(x,z-2*d,t)
  const surge=exp(-max(0,d)*3.6)
  return .053*sin(a)+.012*sin(2*a-1.4)+.022*sin(2.61*t+3*z+2*x)+
    surge*(.066*sin(b)+.03+.013*cos(7*x+t))+
    .005*sin(21*z+5*x+9*t)*cos(14*x-4*t)+.002*sin(48*z-13*t+7*x)
}
export function source(s,t,out){
  out.x=3*s-1.5
  out.z=wall(out.x)+.018
}
export function sample(x,z,t,out){
  const d=z-wall(x),a=phase(x,z,t),s=sin(a)
  const slope=(wall(x+.025)-wall(x-.025))*20
  const nz=1/hypot(1,slope),nx=-slope*nz
  const surge=exp(-max(0,d)*4)
  const incoming=.28*s+.105*sin(2.61*t+3*z+2*x)
  out.u=.052+.09*sin(6*z+3*t)+surge*nx*(.19+incoming)
  out.v=-incoming*(1-surge)+surge*(.16-.17*cos(a))+.05*sin(11*x+t)-.045
  out.nx=nx
  out.nz=nz
  out.distance=d*nz
  out.air=max(0,cos(a-.7)-.38)*8*(.55+.45*cos(x*14-2*t))*nz
}
export function relief(x,y){
  const split=abs(y-.56*x+.086+.033*sin(x*11))
  return wall(x)+.16*y+.12*(fbm(37,x*4,y*4,6)-.5)-.048*exp(-split*66)
}
