import {makeFans} from './cove-spray.js'
import * as T from 'three'
import {side,points,bedSide,header,spray,fanPoints,splashMarks,contactSpray,interpolate} from './foam-web.js'
import {distanceSky,water,surfaceVertex,stone,stoneVertex} from './cove-light.js'

export function createView(bytes,info,lite,art){
  const renderer=new T.WebGLRenderer({antialias:!lite,preserveDrawingBuffer:new URLSearchParams(location.search).has('frame')})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.012,12)
  const canvas=renderer.domElement
  document.body.append(canvas)
  scene.background=new T.Color(0x102029)
  function map(data,n,format=T.RGBAFormat){
    const t=new T.DataTexture(data,n,n,format)
    t.magFilter=t.minFilter=T.LinearFilter
    t.needsUpdate=true
    return t
  }
  let seed=6138
  const pixels=new Uint8Array(256*256*4)
  for(let i=0;i<pixels.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    pixels[i]=seed>>>24
  }
  // Periodic pore distances in the unused noise channel. Phase and
  // scale variation come from the two transported material charts.
  for(let i=3;i<pixels.length;i+=4)pixels[i]=255
  for(let i=0;i<3300;i++){
    const x=256*((pixels[4*i]/256+i*.618)%1),y=256*((pixels[4*i+1]/256+i*.38197)%1)
    const radius=1.2+pixels[4*i+2]/55
    for(let v=Math.floor(y-radius);v<=y+radius;v++)for(let u=Math.floor(x-radius);u<=x+radius;u++){
      const index=4*((u&255)+256*(v&255))+3
      pixels[index]=Math.min(pixels[index],255*Math.hypot(u-x,v-y)/radius)
    }
  }
  const grain=map(pixels,256)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  const terrain=new Uint8Array(bedSide**2*4)
  let k=info.start-bedSide**2*3
  for(let i=0;i<terrain.length;i+=4){
    terrain[i]=bytes[k++];terrain[i+1]=bytes[k++];terrain[i+2]=bytes[k++];terrain[i+3]=255
  }
  // Draw the rock cage once for the background and submerged toe.
  const cliffs=new T.Scene()
  cliffs.background=scene.background
  const shore=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),
    colorSpace:T.SRGBColorSpace})
  scene.background=shore.texture
  const levels=new Uint8Array(4*points),level=map(levels,side)
  const uniforms={rockDepth:{value:shore.depthTexture},rockLight:{value:shore.texture},
    pixel:{value:new T.Vector2()},clipRange:{value:new T.Vector2(camera.near,camera.far)},
    wind:{value:new T.Vector2()},phase:{value:0},metres:{value:info.scale},
    bottom:{value:map(terrain,bedSide)},level:{value:level},grain:{value:grain}}
  for(const name of ['sun','sunColor','sky','horizon','stone','seam','sea','sand'])
    uniforms[name+'Tint']={value:new T.Vector3(...art[name])}
  uniforms.sunTint.value.normalize()
  uniforms.power={value:art.energy}
  function add(geometry,vertexShader,fragmentShader,pass=scene){
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
      side:T.DoubleSide,defines:lite?{LITE:1}:{}}))
    mesh.frustumCulled=false
    pass.add(mesh)
  }
  const rock=new T.BufferGeometry(),view=new DataView(bytes.buffer)
  const xyz=new Float32Array(info.rocks*3),normal=new Float32Array(xyz.length)
  const ao=new Float32Array(info.rocks),wet=new T.BufferAttribute(new Float32Array(info.rocks),1)
  for(let i=0;i<info.rocks;i++){
    const p=header+i*10
    for(let d=0;d<3;d++){
      xyz[i*3+d]=view.getInt16(p+2*d,true)/16384
      normal[i*3+d]=bytes[p+6+d]/127.5-1
    }
    ao[i]=bytes[p+9]/255
  }
  const faces=new Uint16Array(bytes.buffer,header+10*info.rocks,info.indices)
  for(const id of faces)if(id>=info.rocks)throw Error('Invalid rock index')
  rock.setIndex(new T.BufferAttribute(faces,1))
  rock.setAttribute('position',new T.BufferAttribute(xyz,3))
  rock.setAttribute('normal',new T.BufferAttribute(normal,3))
  rock.setAttribute('occlusion',new T.BufferAttribute(ao,1))
  rock.setAttribute('moisture',wet)
  add(rock,stoneVertex,stone,cliffs)
  // Static occluders only. Cache the sun view once for both rock and water.
  const light=new T.OrthographicCamera(-1.6,1.6,1.6,-1.6,.1,8)
  light.position.copy(uniforms.sunTint.value).multiplyScalar(4)
  light.position.z+=.5
  light.lookAt(0,0,.5)
  const size=lite?512:1536
  const shade=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size)})
  cliffs.overrideMaterial=new T.MeshBasicMaterial({side:T.DoubleSide})
  renderer.setRenderTarget(shade)
  renderer.render(cliffs,light)
  renderer.setRenderTarget(null)
  cliffs.overrideMaterial.dispose()
  cliffs.overrideMaterial=null
  uniforms.shade={value:shade.depthTexture}
  uniforms.lightMatrix={value:new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)}
  add(new T.PlaneGeometry(2,2),distanceSky.vertex,distanceSky.fragment,cliffs)
  // Continue the mouth with a widening skirt. Share the boundary row
  // so the last solver triangles and the incoming train cannot split.
  const rows=56
  const sea=new T.PlaneGeometry(2,2,side-1,side-1+rows)
  sea.rotateX(-Math.PI/2)
  const grid=sea.attributes.position
  for(let j=0;j<side+rows;j++){
    const d=Math.max(0,j-side+1)/rows
    for(let i=0;i<side;i++)grid.setXYZ(j*side+i,
      (2*i/(side-1)-1)*(1+3*d*d),0,j<side?2*j/(side-1)-.5:1.5+1.6*d+4*d*d)
  }
  uniforms.tide={value:0}
  uniforms.fade={value:1}
  const surface=new T.InterleavedBuffer(new Float32Array(12*(points+side*rows)),12)
  for(const [name,offset] of [['wave',0],['layer',4],['chart',8]])
    sea.setAttribute(name,new T.InterleavedBufferAttribute(surface,4,offset))
  add(sea,surfaceVertex,water)
  const drops=new T.InterleavedBuffer(new Float32Array(8*spray+4*fanPoints),4)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.InterleavedBufferAttribute(drops,3,0))
  geo.setAttribute('weight',new T.InterleavedBufferAttribute(drops,1,3))
  const dust=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{rockDepth:uniforms.rockDepth,pixel:uniforms.pixel},
    transparent:true,depthWrite:false,vertexShader:`
    uniform vec2 pixel;
    attribute float weight;
    varying float alpha;
    void main(){
      alpha=weight;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      gl_PointSize=clamp((.003+.005*weight)/(pixel.y*gl_Position.w),2.25,7.);
    }`,fragmentShader:`
    uniform sampler2D rockDepth;
    uniform vec2 pixel;
    varying float alpha;
    void main(){
      if(gl_FragCoord.z>texture2D(rockDepth,gl_FragCoord.xy*pixel).r)discard;
      vec2 q=gl_PointCoord*2.-1.;
      gl_FragColor=vec4(.85,.96,1.,alpha*.57*max(0.,1.-dot(q,q)));
    }`
  }))
  dust.frustumCulled=false
  scene.add(dust)
  const fans=makeFans(scene,uniforms,lite)
  let yaw=0,pitch=0,zoom=1,steps=false
  function pose(close,dx=0,dy=0,dz=0){
    if(close!==steps){yaw=pitch=0;zoom=1;steps=close}
    yaw=T.MathUtils.clamp(yaw+dx,-.16,.16)
    pitch=T.MathUtils.clamp(pitch+dy,-.04,.24)
    zoom=T.MathUtils.clamp(zoom+dz,.83,1.04)
    const {at:target,eye,lens}=steps?art.cameras.steps:art.cameras.channel
    const x=eye[0]-target[0],y=eye[1]-target[1],z=eye[2]-target[2]
    const theta=Math.atan2(x,z)+yaw,phi=Math.atan2(y,Math.hypot(x,z))+pitch
    const r=Math.hypot(x,y,z)*zoom
    camera.position.set(target[0]+r*Math.sin(theta)*Math.cos(phi),
      target[1]+r*Math.sin(phi),target[2]+r*Math.cos(theta)*Math.cos(phi))
    camera.lookAt(...target)
    camera.fov=2*Math.atan(18/lens/Math.max(1.13,camera.aspect))*180/Math.PI
    camera.updateProjectionMatrix()
  }
  function resize(){
    camera.aspect=innerWidth/innerHeight
    const ratio=lite?Math.min(1,960/innerWidth,640/innerHeight):1
    renderer.setSize(Math.round(innerWidth*ratio),Math.round(innerHeight*ratio),false)
    shore.setSize(canvas.width,canvas.height)
    uniforms.pixel.value.set(1/canvas.width,1/canvas.height)
    canvas.style.cssText='width:100%;height:100vh;touch-action:none;cursor:grab'
    pose(steps)
  }
  resize()
  const {count,first,period}=info
  function draw(frame){
    interpolate(bytes,info,frame,surface.array,wet.array,drops.array)
    for(let j=0;j<rows;j++)surface.array.copyWithin(12*(points+j*side),12*(points-side),12*points)
    contactSpray(bytes,info,frame,drops.array,fans.array)
    fans.needsUpdate=true
    levels.fill(0)
    for(let i=0;i<points;i++){
      levels[4*i]=Math.round(255*(surface.array[i*12]+.4))
      levels[4*i+1]=Math.min(255,Math.max(0,-surface.array[i*12+1]*240))
    }
    splashMarks(bytes,info,frame,levels)
    wet.needsUpdate=surface.needsUpdate=drops.needsUpdate=level.needsUpdate=true
    const end=count-1
    // Close the wind path over the same eight source ticks as the wave.
    const bridge=Math.max(0,frame-end)
    const angle=2*Math.PI*(frame+7*bridge)/(end+8)
    uniforms.fade.value=1-bridge
    uniforms.tide.value=angle
    const radius=(end+8)/(48*Math.PI)
    uniforms.wind.value.set(Math.sin(angle)*radius,(1-Math.cos(angle))*radius)
    const weight=Math.sin(Math.PI*(first+Math.min(frame,end))/period)**2
    uniforms.phase.value=weight*(1-bridge)+bridge*Math.sin(Math.PI*first/period)**2
    renderer.setRenderTarget(shore)
    renderer.render(cliffs,camera)
    renderer.setRenderTarget(null)
    renderer.render(scene,camera)
  }
  return {draw,pose,resize,canvas}
}
