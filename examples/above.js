import {drawFlight} from './above-flight.js'
import {createLandscape} from '../src/above/index.js'
const canvas=document.querySelector('canvas')
const [place,view]=document.querySelectorAll('select')
const button=document.querySelector('button')
const query=new URLSearchParams(location.search)
const light=query.has('light')
const adapter=query.has("gpu")?await navigator.gpu?.requestAdapter():null
const device=await adapter?.requestDevice()
const landscape=await createLandscape(canvas,{light,device})
place.selectedIndex=Number(query.get('place'))
view.selectedIndex=Number(query.get('view'))
let frameId
let time=Number(query.get('t')),playing=!query.has('t'),last=performance.now()
function draw(){
  drawFlight(landscape,time,place.selectedIndex,view.selectedIndex)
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
    frameId=requestAnimationFrame(tick)
  }
  last=now
}
button.onclick=()=>{
  playing=!playing
  button.textContent=playing?'Pause':'Play'
  if(playing){
    last=performance.now()
    frameId=requestAnimationFrame(tick)
  }else cancelAnimationFrame(frameId)
}
if(!playing)button.textContent='Play'
place.onchange=view.onchange=draw
window.onresize=resize
if(query.has('clean'))document.querySelector('nav').hidden=true
resize()
last=performance.now()
if(playing)frameId=requestAnimationFrame(tick)
