// A heavy fall into the sea sends out wave packets and leaves foam at the
// impact and on the advancing crests. All depend only on elapsed time.

// Keep the newest three events. A long calving front can have a delayed
// second source without evicting an earlier fall on the other side of a bay.
const eventLimit=3
export const burstSlots=2*eventLimit
export const burstKeys=Array.from({length:burstSlots},(_,i)=>['burstA'+i,'burstB'+i]).flat()
// a: x, z, age, height. b: speed, wave length, foam radius, energy left.
const source=`
fn seaBurst(p:vec2f,a:vec4f,b:vec4f)->vec4f{
  if(a.w<=.0){return vec4f(.0);}
  let d:vec2f=p-a.xy;
  let r:f32=max(.01,length(d));
  let s:f32=a.z;
  let u:f32=r-b.x*s;
  var w:f32=.62*b.y;
  if(u<0.){w=b.y*(1.3+.045*s);}
  let k:f32=6.2831853/b.y;
  let bell:f32=exp(-u*u/(w*w));
  let thin:f32=b.w*a.w/sqrt(1.+r/b.y)*bell;
  let o:f32=clamp(r/(.9*b.y),0.,1.);
  let wave:f32=thin*o*o*(3.-2.*o);
  let swell:f32=thin*6.*o*(1.-o)/(.9*b.y)-.5*wave/(b.y+r);
  // Trailing waves are shorter. Differentiate the local phase as well as
  // the envelope so that the lighting follows the displaced surface.
  let tail:f32=min(.0,u)/w;
  let phase:f32=k*u*(1.-.24*tail);
  let crest:f32=cos(phase);
  let reach:f32=.42*b.y;
  let dome:f32=-a.w*1.5*exp(-.5*s)*sin(1.45*s)*exp(-r*r/(reach*reach));
  let slope:f32=swell*crest+wave*(-2.*u/(w*w)*crest-k*(1.-.48*tail)*sin(phase))-2.*r/(reach*reach)*dome;
  let collar:f32=b.z*(1.-exp(-.42*s));
  let disc:f32=(1.-smoothstep(.19*collar,collar+.01,r))*smoothstep(.0,.54,s)*exp(-s*.043);
  let trail:f32=smoothstep(-1.26,-.21,tail)*(1.-smoothstep(-.21,.06,u/w));
  let spill:f32=(bell*max(.0,crest)*.82+.53*trail)*exp(-.135*s)*smoothstep(.0,1.8,s);
  let foam:f32=max(disc,spill)*min(1.,.46*a.w)*(1.-smoothstep(80.,100.,s));
  return vec4f(wave*crest+dome,slope*d.x/r,slope*d.y/r,foam);
}`
const sum=fn=>burstKeys.filter((_,i)=>i%2===0).map((a,i)=>`${fn}(p,${a},burstB${i})`).join('+')
const args=burstKeys.map(k=>k+':vec4f').join(',')
export const burstHelpers=source+`
fn seaBursts(p:vec2f,${args})->vec4f{return ${sum('seaBurst')};}
`
// Backtrack floating froth. A crest moves faster than the water it carries.
// The drift starts locally when the front arrives and dies with the foam.
export const burstDrift=`
fn seaDrift(p:vec2f,a:vec4f,b:vec4f)->vec2f{
  if(a.w<=.0){return vec2f(.0);}
  let d:vec2f=p-a.xy;
  let r:f32=length(d);
  let behind:f32=(b.x*a.z-r)/b.y;
  let travel:f32=smoothstep(-.21,.71,behind)*smoothstep(.0,1.3,a.z)*(1.-smoothstep(38.,80.,a.z));
  return d*(min(.24,1.73*a.w/(r+.01))*travel);
}
fn seaDrifts(p:vec2f,${args})->vec2f{return ${sum('seaDrift')};}
`


const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
/** Host twin of the shader: height, slopes and foam of one burst. */
function pulse(x,z,a,b,out){
  const dx=x-a.x,dz=z-a.y,r=Math.max(.01,Math.sqrt(dx*dx+dz*dz)),s=a.z,u=r-b.x*s
  const w=u<0?b.y*(1.3+.045*s):.62*b.y,k=6.2831853/b.y
  const bell=Math.exp(-u*u/(w*w)),tail=Math.min(0,u)/w,phase=k*u*(1-.24*tail),crest=Math.cos(phase)
  const thin=b.w*a.w/Math.sqrt(1+r/b.y)*bell,o=Math.min(1,r/(.9*b.y)),wave=thin*o*o*(3-2*o)
  const reach=.42*b.y,dome=-a.w*1.5*Math.exp(-.5*s)*Math.sin(1.45*s)*Math.exp(-r*r/(reach*reach))
  const y=wave*crest+dome
  // Brash and icebergs take many height samples but need no foam or slope.
  if(!out)return y
  const swell=thin*6*o*(1-o)/(.9*b.y)-.5*wave/(b.y+r)
  const slope=swell*crest+wave*(-2*u/(w*w)*crest-k*(1-.48*tail)*Math.sin(phase))-2*r/(reach*reach)*dome
  const collar=b.z*(1-Math.exp(-.42*s))
  out.dx=slope*dx/r;out.dz=slope*dz/r
  const disc=(1-step(.19*collar,collar+.01,r))*step(0,.54,s)*Math.exp(-s*.043)
  const trail=step(-1.26,-.21,tail)*(1-step(-.21,.06,u/w))
  const spill=(bell*Math.max(0,crest)*.82+.53*trail)*Math.exp(-.135*s)*step(0,1.8,s)
  out.foam=Math.max(disc,spill)*Math.min(1,.46*a.w)*(1-step(80,100,s))
  return y
}
export function burstAt(x,z,a,b,out={}){
  out.height=pulse(x,z,a,b,out)
  return out
}
const life=100
/** Keeps the list of bursts and fills the shader slots for a given time. */
export function createBursts(slots){
  const list=[],live=[],q={}
  function source({x=0,z=0,at=0,height=2,length=40,speed=9,foam=45}){
    if(![x,z,at,height,length,speed,foam].every(Number.isFinite)||height<0||height>20||length<=0||speed<=0||foam<0)
      throw RangeError('Invalid sea burst')
    return {x,z,at,height,length,speed,foam}
  }
  function add(options={}){
    const b=source(options)
    if(options.secondary){
      b.secondary=source(options.secondary)
      if(b.secondary.at<b.at||b.secondary.at>=b.at+life)throw RangeError('Secondary burst outside the first burst lifetime')
    }
    list.push(b);list.sort((a,b)=>b.at-a.at)
    return ()=>{const i=list.indexOf(b);if(i>=0)list.splice(i,1)}
  }
  // The newest ones win. Nothing is kept from the last call.
  function update(t,ox=0,oz=0){
    live.length=0
    let active=0
    for(const b of list){
      if(t<b.at||t>=(b.secondary??b).at+life)continue
      if(t<b.at+life)live.push(b)
      if(b.secondary&&t>=b.secondary.at)live.push(b.secondary)
      if(++active===eventLimit)break
    }
    for(let i=0;i<slots.length;i++){
      const b=live[i],[a,c]=slots[i]
      if(!b){a.set(0,0,0,0);c.set(1,1,0,0);continue}
      const s=t-b.at
      a.set(b.x-ox,b.z-oz,s,b.height)
      c.set(b.speed,b.length,b.foam,step(0,2.4,s)*Math.exp(-s*.028)*(1-step(.8*life,life,s)))
    }
  }
  function heightAt(x,z){
    let h=0
    for(let i=0;i<live.length;i++)h+=pulse(x,z,slots[i][0],slots[i][1])
    return h
  }
  function sample(x,z,out){
    out.height=out.dx=out.dz=out.foam=0
    for(let i=0;i<live.length;i++){
      burstAt(x,z,slots[i][0],slots[i][1],q)
      out.height+=q.height;out.dx+=q.dx;out.dz+=q.dz;out.foam+=q.foam
    }
    return out
  }
  return {add,update,heightAt,sample,clear(){list.length=live.length=0},get live(){return live.length}}
}
