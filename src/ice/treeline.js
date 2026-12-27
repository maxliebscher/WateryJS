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
      // Exposed patches grow scrub, while the sheltered pockets retain
      // tall spires. Break up both canopy height and local density.
      const shelter=.5+.3*Math.cos(a*15+layer)+.2*Math.sin(a*41-layer)
      const scrub=r()>shelter+.16
      const scale=scrub?.22+.39*r():.69+.38*shelter
      const crown=Math.min(height-foot-1,height*(.18+.32*r())*(.44+ridge)*scale)
      const lean=(r()-.5)*crown*.12
      const spread=scrub?.28+.36*r():.075+.165*r()
      const trunk=.07+.31*r()
      const shade=.73+.27*r()
      for(let j=0;j<foot+crown;j++){
        const t=Math.max(0,(j-foot)/crown)
        const shape=scrub?Math.sqrt(t*(1-t)):Math.pow(1-t,.87)
        const branch=shape*crown*spread*(.37+.74*r())
        const radius=j<foot?5:t<trunk?.5:branch
        for(let dx=-Math.ceil(radius);dx<=Math.ceil(radius);dx++){
          const pixel=Math.floor(x+lean*t+dx+width)%width
          const k=(j*width+pixel)*4+layer
          const cover=Math.min(1,Math.max(0,radius+.6-Math.abs(dx)))
          data[k]=Math.max(data[k],cover*255*shade)
        }
      }
    }
  }
  return {data,width,height}
}
