// Serialise seeks so a slow request can't replace a more recent frame.
export function player(frames,show,buffer,lite){
  const bar=document.createElement('form')
  bar.className='transport'
  bar.innerHTML=`<button type="button">Pause</button>
    <input type="range" min="0" max="${frames-1}" value="0" aria-label="Frame">
    <select aria-label="Speed"><option value="1">1×</option><option value=".5">½×</option><option value=".25">¼×</option></select>
    <a>${lite?'Full':'Lite'}</a>`
  document.body.append(bar)
  const [toggle,seek,speed]=bar.elements
  const url=new URL(location.href)
  if(lite)url.searchParams.delete('quality')
  else url.searchParams.set('quality','lite')
  bar.querySelector('a').href=url.href
  let playing=true,start=performance.now(),offset=0,busy=false,dirty=false
  function reset(){
    offset=seek.valueAsNumber
    start=performance.now()
    toggle.textContent=playing?'Pause':offset===frames-1?'Replay':'Play'
    if(!busy)requestAnimationFrame(step)
  }
  toggle.onclick=()=>{
    playing=!playing
    if(playing&&seek.valueAsNumber===frames-1)seek.value=0
    reset()
  }
  seek.oninput=()=>{playing=false;reset()}
  speed.onchange=reset
  addEventListener('resize',()=>{dirty=true;reset()})
  let last=0
  async function step(){
    if(busy)return
    busy=true
    // Do not skip an entire short break on a slow first draw.
    const ticks=Math.floor((performance.now()-start)*.024*Number(speed.value))
    const i=Math.min(frames-1,offset+(playing?Math.min(ticks,last-offset+2):0))
    if(i!==last||dirty){
      dirty=false
      seek.value=i
      if(playing)buffer(i)
      await show(i)
      last=i
    }
    busy=false
    if(playing&&i===frames-1&&seek.valueAsNumber===i){
      playing=false
      toggle.textContent='Replay'
    }
    if(playing||dirty||last!==seek.valueAsNumber)requestAnimationFrame(step)
  }
  reset()
}
