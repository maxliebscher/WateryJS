import {relief,seaAtlas} from './fields.js'
import {scene} from './scene.js'

const vertex = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D field;
uniform highp sampler2DArray sea;
uniform vec4 camera,settings;
out vec4 color;
vec4 noiseAt(vec2 uv){return textureLod(field,uv,0.)-.5;}
vec4 wave(vec2 uv,float time,float band){
  float count=float(textureSize(sea,0).z/2);
  float frame=fract(time)*count;
  float a=floor(frame);
  vec4 v=mix(textureLod(sea,vec3(uv,a+count*band),0.),
    textureLod(sea,vec3(uv,mod(a+1.,count)+count*band),0.),fract(frame));
  return (v*255.-128.)/346.;
}
${scene}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*settings.zw)*1.12/settings.w;
  color=vec4(shade(uv,camera,settings),1.);
}`

function webgl(canvas,atlas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false})
  if(!gl)throw new Error('WebGL 2 required')
  const program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))
    throw new Error(gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)).join('\n')+gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const field=gl.createTexture(), sea=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,field)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,relief())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,sea)
  gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,atlas.size,atlas.size,2*atlas.frames,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas.data)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.uniform1i(gl.getUniformLocation(program,'sea'),1)
  const camera=gl.getUniformLocation(program,'camera'),settings=gl.getUniformLocation(program,'settings')
  return {
    render(time,place,x,y,height,pitch){
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.uniform4f(camera,x,y,height,pitch)
      gl.uniform4f(settings,time,place,canvas.width,canvas.height)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
    dispose(){
      gl.deleteTexture(field)
      gl.deleteTexture(sea)
      gl.deleteProgram(program)
    }
  }
}

export async function createLandscape(canvas,{light=false,device}={}){
  if(device){
    const {native}=await import("./native.js")
    return native(canvas,seaAtlas(light),device)
  }
  return webgl(canvas,seaAtlas(light))
}
