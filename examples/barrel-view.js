import * as T from 'three'
import {decode,lens} from './peel.js'
import {light,water} from './barrel-light.js'

export async function startBarrel(){
  const params=new URLSearchParams(location.search)
  const lite=['lite','realtime'].includes(params.get('quality'))
  const response=await fetch(params.get('cache')||new URL('./peel.bin',import.meta.url))
  if(!response.ok)throw Error('Missing wave cache')
  const wave=decode(await response.arrayBuffer(),lite)
  const renderer=new T.WebGLRenderer({antialias:!lite,preserveDrawingBuffer:params.has('frame')})
  const canvas=renderer.domElement
  document.body.append(canvas)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.025,500)
  let seed=6138
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const bytes=new Uint8Array(256*256)
  for(let i=0;i<bytes.length;i++)bytes[i]=random()*256
  const grain=new T.DataTexture(bytes,256,256,T.RedFormat)
  grain.magFilter=T.LinearFilter
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.generateMipmaps=true
  grain.needsUpdate=true
  const uniforms={speed:{value:wave.speed},grain:{value:grain},time:{value:0},tube:{value:0}}
  const vertexShader=`
  varying vec3 world;
  varying vec3 N;
  varying float arc;
  void main(){
    arc=float(gl_VertexID%${wave.stride})*${13.68/(wave.stride-5)};
    world=position;
    N=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
  const surface=new T.BufferGeometry()
  const position=new T.BufferAttribute(wave.positions,3).setUsage(T.DynamicDrawUsage)
  const normal=new T.BufferAttribute(wave.normals,3).setUsage(T.DynamicDrawUsage)
  surface.setAttribute('position',position)
  surface.setAttribute('normal',normal)
  surface.setIndex(new T.BufferAttribute(wave.index,1))
  const ocean=new T.Mesh(surface,new T.ShaderMaterial({vertexShader,fragmentShader:water,uniforms,defines:lite?{LITE:1}:{}}))
  ocean.frustumCulled=false
  scene.add(ocean)
  scene.add(new T.Mesh(new T.SphereGeometry(290,32,16),new T.ShaderMaterial({
    uniforms,vertexShader,side:T.BackSide,fragmentShader:light+`
    void main(){gl_FragColor=vec4(sky(normalize(world-cameraPosition)),1.);}`
  })))

  // Persistent launch records. Only lanes with sustained lip contact emit.
  // Phase wraps while each drop is invisible. All drops share an absorbing
  // white scattering colour, so opacity composition commutes.
  const drops=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const count=lite?6500:24000, records=new Float32Array(count*4)
  const origins=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    const k=(i%(wave.sources.length/5))*5
    const delay=random()*.22
    records[4*i]=wave.sources[k]+delay
    records[4*i+1]=wave.sources[k+3]+(random()-.5)*.25+delay*wave.speed
    records[4*i+2]=random()
    records[4*i+3]=random()
    origins[3*i]=wave.sources[k+1]
    origins[3*i+1]=wave.sources[k+2]
    origins[3*i+2]=wave.sources[k+4]
  }
  drops.instanceCount=count
  drops.setAttribute('source',new T.InstancedBufferAttribute(origins,3))
  drops.setAttribute('launch',new T.InstancedBufferAttribute(records,4))
  const spray=new T.Mesh(drops,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time;
      attribute vec4 launch;
      attribute vec3 source;
      varying vec2 coord;
      varying float opacity;
      void main(){
        float t=fract(time-launch.x);
        float a=launch.z,b=launch.w;
        vec3 velocity=vec3(.8+a*3.,source.z*(.23+b*.73),1.5+3.4*a);
        vec3 p=vec3(source.xy,launch.y)+velocity*t;
        p.y-=4.905*t*t;
        velocity.y-=9.81*t;
        vec4 v=viewMatrix*vec4(p,1.);
        vec2 dir=normalize((viewMatrix*vec4(velocity,0.)).xy+vec2(.0001));
        float size=.0065/(1.-.8*fract(a*123.));
        bool mist=fract(b*45.)<.08;
        if(mist)size=.57;
        v.xy+=dir*position.y*(size+.022)+vec2(dir.y,-dir.x)*position.x*size;
        coord=uv*2.-1.;
        opacity=(mist ? .042 : .57)*smoothstep(0.,.07,t)*(1.-smoothstep(.48,.8,t))*smoothstep(2.07,2.32,p.y);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float opacity;
      void main(){gl_FragColor=vec4(.89,.97,1.,opacity*max(0.,1.-dot(coord,coord)));}`
  }))
  spray.frustumCulled=false
  scene.add(spray)

  let tube=params.get('view')==='tube',paused=params.has('frame'),slow=false
  let yaw=0,pitch=0,time=Number(params.get('frame')||0)
  function draw(t){
    wave.sample(t*24)
    position.needsUpdate=normal.needsUpdate=true
    uniforms.time.value=t
    uniforms.tube.value=+tube
    if(tube){
      const x=lens(wave)
      camera.position.set(x,2.84,.25)
      camera.lookAt(x+1.02+yaw,3.12+pitch,-6)
    }else{
      camera.position.set(8.28+Math.sin(yaw)*1.3,3.03+pitch,1.65+3*Math.sin(yaw))
      camera.lookAt(2.4,3.27,-2.35)
    }
    renderer.render(scene,camera)
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight
    camera.fov=tube?72:48
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1,(lite?720:1080)/innerHeight))
    renderer.setSize(innerWidth,innerHeight)
    draw(time)
  }
  addEventListener('resize',resize)
  resize()
  if(params.has('frame')){
    window.draw=t=>{draw(t);return canvas.toDataURL()}
  }else{
    const nav=document.createElement('nav')
    nav.innerHTML='<button>Outside</button><button>Tube</button><button>Pause</button><button>¼ speed</button>'
    document.body.append(nav)
    const [outside,inside,play,rate]=nav.children
    function controls(){
      outside.setAttribute('aria-pressed',!tube)
      inside.setAttribute('aria-pressed',tube)
      play.textContent=paused?'Play':'Pause'
      rate.setAttribute('aria-pressed',slow)
      resize()
    }
    outside.onclick=inside.onclick=e=>{tube=e.target===inside;yaw=pitch=0;controls()}
    play.onclick=()=>{paused=!paused;controls()}
    rate.onclick=()=>{slow=!slow;controls()}
    controls()
    canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
    canvas.onpointermove=e=>{
      if(!canvas.hasPointerCapture(e.pointerId))return
      yaw=T.MathUtils.clamp(yaw-e.movementX*.006,-.68,.68)
      pitch=T.MathUtils.clamp(pitch+e.movementY*.006,-.42,.74)
      if(paused)draw(time)
    }
    let last=performance.now()
    renderer.setAnimationLoop(now=>{
      if(!paused){
        time+=Math.min(.08,(now-last)/1000)*(slow ? .25 : 1)
        draw(time)
      }
      last=now
    })
  }
}
