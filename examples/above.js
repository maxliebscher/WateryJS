import {createLandscape} from '../src/above/index.js'
const canvas=document.querySelector('canvas')
const [place,view]=document.querySelectorAll('select')
const button=document.querySelector('button')
const query=new URLSearchParams(location.search)
const light=query.has('light')
const landscape=await createLandscape(canvas,{light})
place.selectedIndex=Number(query.get('place'))
view.selectedIndex=Number(query.get('view'))
let time=Number(query.get('t')),playing=!query.has('t'),last=performance.now()
function draw(){
  const i=place.selectedIndex
  const flight=.5-.5*Math.cos(time*Math.PI/100)
  const h=view.selectedIndex===0?1050:view.selectedIndex===1?5000*Math.pow(.0004,flight):view.selectedIndex===2?50:2
  const pitch=.115+1.456*Math.min(1,Math.sqrt(h/900))
  const k=Math.min(1,h/1000)
  const north=i===3?365:i===0?161:0
  if(view.selectedIndex===5)return landscape.render(time,i,i===0?-778:0,i===0?-34:north,160,Math.PI/2)
  if(view.selectedIndex===4)return landscape.render(time,i,i===0?-376:0,i===0?-169:north,332,Math.PI/2)
  landscape.render(time,i,i===1?18*(1-k):0,(1-k)*north-h/Math.tan(pitch),h,pitch)
}
function resize(){
  const scale=Math.min(devicePixelRatio, (light?810:1440)/innerHeight)
  canvas.width=Math.round(innerWidth*scale)
  canvas.height=Math.round(innerHeight*scale)
  draw()
}
function tick(now){
  if(playing){
    time+=(now-last)*.001
    draw()
    requestAnimationFrame(tick)
  }
  last=now
}
button.onclick=()=>{
  playing=!playing
  button.textContent=playing?'Pause':'Play'
  if(playing)tick(performance.now())
}
if(!playing)button.textContent='Play'
place.onchange=view.onchange=draw
window.onresize=resize
if(query.has('clean'))document.querySelector('nav').hidden=true
resize()
if(playing)requestAnimationFrame(tick)
