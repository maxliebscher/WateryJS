import {randomStream} from './fracture.js'

// Cylindrical winter skyline. Store the opacity of each depth band
// independently so haze and the reflected footprint can vary by view.
export function winterSkyline(seed,width=4096){
  const height=width/32,data=new Uint8Array(width*height*4)
  const r=randomStream(seed+397)
  for(let layer=0;layer<3;layer++){
    const count=[2200,1240,670][layer]
    for(let i=0;i<count;i++){
      const x=r()*width,a=x*2*Math.PI/width
      const ridge=.5+.24*Math.sin(a*7+layer)+.18*Math.cos(23*a+layer*7)
      const foot=Math.floor(height*(2-layer)*(.03+.14*ridge))
      const crown=height*(.18+.32*r())*(.44+ridge)
      const lean=(r()-.5)*crown*.12
      const spread=.065+.19*r()
      for(let j=0;j<foot+crown;j++){
        const t=Math.max(0,(j-foot)/crown)
        const branch=(1-t)*crown*spread*(.43+.64*r())
        const radius=j<foot?5:j<foot+crown*.12?.5:branch
        for(let dx=-Math.ceil(radius);dx<=Math.ceil(radius);dx++){
          const pixel=Math.floor(x+lean*t+dx+width)%width
          const k=(j*width+pixel)*4+layer
          const cover=Math.min(1,Math.max(0,radius+.6-Math.abs(dx)))
          data[k]=Math.max(data[k],cover*255)
        }
      }
    }
  }
  return {data,width,height}
}
