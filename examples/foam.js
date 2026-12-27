import {stream} from './foam-web.js'
import {createView} from './foam-view.js'

const params=new URLSearchParams(location.search)
const fixed=params.has('frame'),lite=params.get('quality')==='lite'
let steps=params.get('view')==='steps',loaded=0,screen,frame=0,playing=!fixed,speed=1
let art
const file=params.get('cache')||new URL('../cove.wfw',location.href)
const status=document.querySelector('output')
const controls=document.querySelector('nav')
const [channel,close,toggle,slow,quality]=controls.querySelectorAll('button')
const seek=controls.querySelector('input')

function start(bytes,info){
  screen=createView(bytes,info,lite,art)
  const {count}=info
  const duration=count-1+8
  let last=performance.now(),drag=false
  function draw(t){
    frame=Math.max(0,Math.min(t,loaded-1))
    // Give the last-to-first bridge eight ticks instead of a one-frame cut.
    const blend=(t-count+1)/8
    if(blend>0&&loaded===count)frame=count-1+Math.min(.999999,blend*blend*(3-2*blend))
    screen.draw(frame)
    if(!fixed&&seek.valueAsNumber!==Math.floor(frame))seek.valueAsNumber=Math.floor(frame)
  }
  function camera(value){
    steps=value
    channel.setAttribute('aria-pressed',!steps)
    close.setAttribute('aria-pressed',steps)
    screen.pose(steps)
    screen.draw(frame)
  }
  let tick=0
  function animate(now){
    if(playing){
      tick+=(now-last)*.024*speed
      if(loaded<count)tick=Math.min(tick,loaded-1)
      draw(tick%=duration)
    }
    last=now
    requestAnimationFrame(animate)
  }
  window.renderAt=t=>draw(t*24)
  camera(steps)
  if(fixed)draw(Number(params.get('frame')))
  else{
    controls.hidden=false
    seek.max=loaded-1
    channel.onclick=()=>camera(false)
    close.onclick=()=>camera(true)
    toggle.onclick=()=>{
      playing=!playing
      toggle.textContent=playing?'Pause':'Play'
    }
    slow.onclick=()=>{
      speed=speed===1?.25:1
      slow.setAttribute('aria-pressed',speed===.25)
    }
    quality.setAttribute('aria-pressed',lite)
    quality.onclick=()=>{
      const url=new URL(location.href)
      url.searchParams.set('view',steps?'steps':'channel')
      if(lite)url.searchParams.delete('quality')
      else url.searchParams.set('quality','lite')
      location.assign(url)
    }
    seek.oninput=()=>{
      playing=false;toggle.textContent='Play'
      draw(tick=seek.valueAsNumber)
    }
    const canvas=screen.canvas
    canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)}
    canvas.onlostpointercapture=()=>{drag=false}
    canvas.onpointermove=e=>{
      if(!drag)return
      screen.pose(steps,-e.movementX*.004,e.movementY*.004)
      if(!playing)screen.draw(frame)
    }
    canvas.onwheel=e=>{
      screen.pose(steps,0,0,e.deltaY*.0007)
      if(!playing)screen.draw(frame)
    }
    requestAnimationFrame(animate)
  }
  addEventListener('resize',()=>{screen.resize();screen.draw(frame)})
  window.ready=true
  status.hidden=true
}

try{
  art=await (await fetch(new URL('../channel.json',location.href))).json()
  await stream(await fetch(file),(bytes,info,keys)=>{
    loaded=keys
    if(!fixed)seek.max=keys-1
    if(fixed&&(!Number.isInteger(+params.get('frame'))||+params.get('frame')<0||+params.get('frame')>=info.count))
      throw Error('Frame outside web cache')
    if(!screen&&keys>=(fixed?info.count:Math.min(5,info.count)))start(bytes,info)
  })
}catch(error){
  playing=false
  window.failure=error.message
  status.hidden=false
  status.textContent='Could not play the cove. '+error.message
  console.error(error)
}
