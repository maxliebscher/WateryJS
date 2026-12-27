import {fbm} from '../src/swash/beach.js'

const {sin,cos,abs,exp,max,hypot}=Math
function phase(x,z,t){
  return 4.3*t+4.1*z-.82*x+.45*sin(2.31*t+3*x)+.23*sin(6.7*x-1.6*t)
}
export function height(x,z,t){
  const d=z-(.32-.42*Math.sqrt((x-.46)**2+.02)),a=phase(x,z,t),b=phase(x,z-2*d,t)
  const surge=exp(-.5*(d+Math.sqrt(d*d+.009))*3.6)
  return .053*sin(a)+.012*sin(2*a-1.4)+.022*sin(2.61*t+3*z+2*x)+
    surge*(.052*sin(b)+.03+.013*cos(7*x+t))+
    .005*sin(21*z+5*x+9*t)*cos(14*x-4*t)+.002*sin(48*z-13*t+7*x)
}
export function source(s,t,out){
  out.x=3*s-1.5
  out.z=contact(out.x,t)+.014
}
export function sample(x,z,t,out){
  const d=z-contact(x,t),a=phase(x,z,t),s=sin(a)
  const slope=(contact(x+.025,t)-contact(x-.025,t))*20
  const nz=1/hypot(1,slope),nx=-slope*nz
  const surge=exp(-max(0,d)*4)
  const incoming=.28*s+.105*sin(2.61*t+3*z+2*x)
  out.u=.055+.16*sin(8*z+3*t)+.07*sin(13*x-6*z+t)+surge*nx*(.14+incoming)
  out.v=-incoming*(1-surge)+surge*(.57-.42*cos(a))+.082*sin(11*x+t)-.014
  out.nx=nx
  out.nz=nz
  out.distance=d*nz
  out.air=max(0,cos(a-.7)-.38)*17*(.59+.55*cos(x*14-2*t))*nz
}
export function relief(x,y){
  const split=abs(y-.56*x+.086+.033*sin(x*11))
  const cut=abs(y+.84*x-.32+.017*sin(17*x))
  const tilt=x+.26*y+.045*sin(8*y)
  const shoulder=max(.38-.75*abs(tilt-.47),.13-.84*abs(tilt+1.05),-.63)
  return shoulder+.16*y-.46*y*y+.19*(fbm(37,x*3+y,y*3,6)-.5)
    -.044*exp(-split*63)-.031*exp(-cut*54)+.028*sin(15*x+6*y)
}

// Cache the same rock triangles used by the renderer. Intersect each
// column with the moving surface before sampling the contact normal.
const columns=421,rows=161,profile=new Float32Array(columns*rows)
for(let j=0;j<rows;j++)for(let i=0;i<columns;i++)
  profile[j*columns+i]=relief(i*9/420-4.5,2-j/40)
export function face(x,y){
  const u=Math.min(419.99999,max(0,(x+4.5)*420/9)),v=Math.min(159.99999,max(0,(2-y)*40))
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+j*columns
  return a+b<=1?profile[k]*(1-a-b)+profile[k+1]*a+profile[k+columns]*b:
    profile[k+columns+1]*(a+b-1)+profile[k+columns]*(1-a)+profile[k+1]*(1-b)
}
const contour=new Float32Array(columns)
let previous
export function contact(x,t){
  if(t!==previous){
    previous=t
    for(let i=0;i<columns;i++){
      const q=i*9/420-4.5
      let z=face(q,0)
      for(let j=0;j<3;j++)z=face(q,height(q,z,t))
      contour[i]=z
    }
  }
  const u=Math.min(419.99999,max(0,(x+4.5)*420/9)),i=Math.floor(u)
  return contour[i]+(contour[i+1]-contour[i])*(u-i)
}
