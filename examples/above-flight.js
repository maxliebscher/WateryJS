// Absolute seconds. Both height and horizontal travel ease at the turnaround.
export function drawFlight(landscape,time,place,view){
  const north=place===3?434:place===0?161:0
  if(view===5)return landscape.render(time,place,place===0?-778:0,place===0?-34:north,160,Math.PI/2)
  if(view===4)return landscape.render(time,place,place===0?-376:place===4?86:0,place===0?-169:place===4?178:north,332,Math.PI/2)
  const descent=.5-.5*Math.cos(time*Math.PI/100)
  const height=view===0?1050:view===1?5000*Math.pow(.0004,descent):view===2?50:2
  const u=Math.min(1,Math.sqrt(height/1050))
  const k=u*u*(3-2*u)
  const pitch=.115+(Math.PI/2-.115)*u*(2-u)
  const east=place===1?18:0
  const pass=place===0&&view===1?Math.exp(-1.6*Math.log(height/376)**2):0
  return landscape.render(time,place,east*(1-k)+393*pass,north*(1-k)-305*pass-height/Math.tan(pitch),height,pitch)
}
