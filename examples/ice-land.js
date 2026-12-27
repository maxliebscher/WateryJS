import * as T from 'three'
import {freezeNoise} from '../src/ice/freeze.js'
import {ramp,randomStream} from '../src/ice/fracture.js'

export function landscape(kind,view,quality){
  if(kind==='lake')return {}
  const n=quality==='light'?768:1536,noise=freezeNoise(456),rand=randomStream(237)
  const data=new Uint8ClampedArray(n*n*4),map=new Uint8ClampedArray(data.length)
  const puddle=kind==='puddle',vessel=kind==='vessel',green=view==='brash'
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
    const x=i/n-.5,y=j/n-.5
    const a=noise(x*8,y*8),b=noise(x*37,y*37),c=noise(x*148,y*148),f=rand()-.5
    const grain=a*.56+b*.42+c*.36+f*.23
    let r,g,h,ice=1,rim=0
    if(vessel){
      const light=141-152*x+grain*32+58*ramp(.125,.19,y-.24*x*x)+36*ramp(.26,.32,Math.abs(x))+Math.sin(11*x+4*y)*21
      r=light;g=light-4;h=light-6
    }else{
      const u=x+.04*a,v=y+.035*b
      const d=Math.hypot(u*2.85,v*5.45)+.23*a+.14*b+.08*c
      const soil=1+grain*1.52
      r=93*soil;g=(puddle?72:85)*soil;h=(puddle?59:66)*soil
      if(puddle){
        const m=Math.hypot((x-.09)*2.65,(y+.008)*5.85)+a*.13+b*.036
        ice=ramp(1.05,.95,m+c*.13)
        const band=m*5.3
        const lip=Math.abs(band-Math.round(band))
        const hollow=ramp(.43,.92,m)
        const l=95+grain*32+58*hollow-42*ramp(.16,.04,lip)+65*ramp(.06,0,lip)
        if(ice>0){r=l;g=l+9;h=l+18}
        rim=ramp(.9,1.08,m+c*.14)
      }else if(d<1){
        const edge=ramp(.66,1,d)
        const lead=Math.abs(x-.036-y*.24-.003*b)
        ice=green?0:ramp(.004,.006,lead)*ramp(.97,.78,d+a*.23)
        const stream=y+.19-.91*x*x+.016*a
        const brash=green?ramp(.027,.001,Math.abs(stream))+.8*edge:0
        const l=ice*(187+grain*75)+brash*(126+grain*88)
        r=6+l;g=(green?48:16)+l;h=(green?33:15)+l
        rim=edge**6
      }else ice=0
    }
    data[k]=r;data[k+1]=g;data[k+2]=h;data[k+3]=255
    map[k]=255*ice;map[k+1]=255*rim;map[k+3]=255
  }
  function tile(bytes,srgb){
    const t=new T.DataTexture(new Uint8Array(bytes.buffer),n,n)
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
    if(srgb)t.colorSpace=T.SRGBColorSpace
    t.needsUpdate=true
    return t
  }
  return {bed:tile(data,true),cover:tile(map,false)}
}
