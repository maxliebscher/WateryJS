import dawn from './dawn.json'
import rocks from './basalt.json'
import {launches,spindrift,sprayVertex,sprayFragment} from './barrel-spray.js'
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
  const uniforms={
    sunDir:{value:new T.Vector3(...dawn.sun).normalize()},
    sunlight:{value:new T.Vector3(...dawn.light)},
    horizon:{value:new T.Vector3(...dawn.horizon)},
    zenith:{value:new T.Vector3(...dawn.zenith)},
    cloudScale:{value:dawn.cloudScale},
    rate:{value:1},
    speed:{value:wave.speed},grain:{value:grain},time:{value:0},tube:{value:0}}
  const vertexShader=`
  attribute float column;
  varying float depthM;
  varying vec3 world;
  varying vec3 N;
  varying float arc;
  void main(){
    arc=float(gl_VertexID%${wave.stride})*${13.68/(wave.stride-5)};
    depthM=column;
    world=(modelMatrix*vec4(position,1.)).xyz;
    N=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`
  const surface=new T.BufferGeometry()
  const position=new T.BufferAttribute(wave.positions,3).setUsage(T.DynamicDrawUsage)
  const normal=new T.BufferAttribute(wave.normals,3).setUsage(T.DynamicDrawUsage)
  const column=new T.BufferAttribute(wave.thickness,1).setUsage(T.DynamicDrawUsage)
  surface.setAttribute('column',column)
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

  const basalt=new T.ShaderMaterial({uniforms,vertexShader:`
    uniform float tube;
    varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      // Let the two distant benches descend into the water at the inlet.
      if(tube>.5 && world.z < -104.){
        float reach=world.x+1.6*sin(world.z*.7)+.8*sin(world.x*1.7);
        float taper=smoothstep(24.,53.,reach);
        world.y*=1.-.96*taper;
      }
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,fragmentShader:light+`
    void main(){
      vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
      float rim=max(0.,dot(normal,sunDir));
      float fissure=fb(world.xy*vec2(2.,.38)+world.z);
      float stratum=fb(world.xz*.84+world.y*.08);
      float joint=smoothstep(.24,.54,stratum);
      float slope=.5+.5*normal.x;
      float wet=exp(-.31*max(0.,world.y-2.));
      vec3 rock=vec3(.085,.124,.17)+vec3(.13,.14,.17)*joint*(.3+slope);
      rock+=sunlight*(.08*fissure+.32*rim*fissure);
      rock*=1.-.52*wet;
      float distanceM=length(world-cameraPosition);
      float haze=.065+.36*smoothstep(74.,185.,distanceM)+.19*wet;
      vec3 air=mix(zenith,horizon,.27+.58*wet);
      gl_FragColor=vec4(mix(rock,air,haze),1.);
    }`})
  const shapes={}
  for(const [name,x,y,z,w,h,d] of dawn.coast){
    if(!shapes[name]){
      const shape=new T.BufferGeometry()
      shape.setAttribute('position',new T.Float32BufferAttribute(rocks[name].positions,3))
      shape.setIndex(rocks[name].indices)
      shapes[name]=shape
    }
    const cliff=new T.Mesh(shapes[name],basalt)
    cliff.position.set(x,y,z)
    cliff.scale.set(w,h,d)
    scene.add(cliff)
  }

  const composite=new T.Scene()
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
  const inverseSize=new T.Vector2()
  uniforms.waterDepth={value:target.depthTexture}
  uniforms.inverseSize={value:inverseSize}
  const background=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms:{surface:{value:target.texture}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D surface;
      void main(){gl_FragColor=texture2D(surface,v);}`
  }))
  background.frustumCulled=false
  composite.add(background)
  for(const {count,origins,records,motion} of [launches(wave,lite),spindrift(wave,lite,dawn.offshore)]){
    const drops=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
    drops.instanceCount=count
    drops.setAttribute('motion',new T.InstancedBufferAttribute(motion,4))
    drops.setAttribute('source',new T.InstancedBufferAttribute(origins,3))
    drops.setAttribute('launch',new T.InstancedBufferAttribute(records,4))
    const spray=new T.Mesh(drops,new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,
      defines:lite?{LITE:1}:{},
      vertexShader:sprayVertex,fragmentShader:sprayFragment
    }))
    spray.frustumCulled=false
    composite.add(spray)
  }

  let tube=params.get('view')==='tube',paused=params.has('frame'),slow=false
  let yaw=0,pitch=0,time=Number(params.get('frame')||0)
  function draw(t){
    wave.sample(t*24)
    column.needsUpdate=position.needsUpdate=normal.needsUpdate=true
    uniforms.time.value=t
    uniforms.tube.value=+tube
    uniforms.rate.value=slow ? .25 : 1
    const {eye,aim}=tube?dawn.tube:dawn.outside
    if(tube){
      const x=lens(wave,eye[1],eye[0])
      camera.position.set(x,eye[1],eye[2])
      camera.lookAt(x+aim[0]-eye[0]+yaw,aim[1]+pitch,aim[2])
    }else{
      camera.position.set(eye[0]+Math.sin(yaw)*1.3,eye[1]+pitch,eye[2]+3*Math.sin(yaw))
      camera.lookAt(aim[0],aim[1],aim[2])
    }
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(composite,camera)
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight
    camera.fov=(tube?dawn.tube:dawn.outside).fov
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1,1080/innerHeight)*(lite ? .5 : 1))
    renderer.setSize(innerWidth,innerHeight)
    target.setSize(canvas.width,canvas.height)
    inverseSize.set(1/canvas.width,1/canvas.height)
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
