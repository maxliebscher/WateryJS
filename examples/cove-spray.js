import * as T from 'three'
import {fanPoints} from './foam-web.js'

// One release per contact. The same launch record drives a torn curtain,
// a cloud of fine mist and several streaks along ballistic trajectories.
export function makeFans(scene,uniforms,lite){
  const copies=lite?4:9
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array(fanPoints*8),8,copies)
  const geometry=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry(2,2,3,3)
  geometry.setIndex(plane.index)
  geometry.setAttribute('position',plane.attributes.position)
  geometry.setAttribute('source',new T.InterleavedBufferAttribute(buffer,4,0))
  geometry.setAttribute('launch',new T.InterleavedBufferAttribute(buffer,4,4))
  geometry.instanceCount=copies*fanPoints
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
    uniform sampler2D shade;
    uniform mat4 lightMatrix;
    varying float lit;
    attribute vec4 source,launch;
    uniform float metres,fade;
    varying vec2 q;
    varying float alpha,kind,seed;
    void main(){
      q=position.xy;
      kind=mod(float(gl_InstanceID),${copies}.);
      seed=launch.w;
      float age=source.w;
      vec3 v=launch.xyz;
      alpha=fade*smoothstep(0.,.03,age)*(1.-smoothstep(.15,.25,age));
      if(alpha==0.||v.y==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 tangent=normalize(vec3(v.z,0.,-v.x));
      vec3 offset=vec3(0.);
      float t=age;
      if(kind<.5){
        float u=.5+.5*q.y;
        t=max(0.,age-(1.-u)*.06);
        v.y*=.87-.26*q.x*q.x+.15*sin(8.*q.x+seed*31.);
        offset=tangent*q.x*(.021+.025*seed)*(.74+.26*u);
        alpha*=.51*(1.-smoothstep(.06,.14,age));
      }else if(kind<1.5){
        offset=vec3(q*.072,0.)*mat3(viewMatrix);
        alpha*=.052;
      }else{
        float a=seed*53.+kind*17.3;
        v+=vec3(cos(a),sin(3.*a),sin(a))*.53;
        alpha*=.53;
        vec3 velocity=v-vec3(0.,9.81*t,0.);
        vec3 across=cross(velocity,cameraPosition-source.xyz);
        offset=across/max(.01,length(across))*q.x*.00165+velocity*.0058*q.y;
      }
      vec3 p=source.xyz+(t*(v-vec3(0.,4.905*t,0.))+offset)/metres;
      vec3 uv=(lightMatrix*vec4(p,1.)).xyz*.5+.5;
      lit=smoothstep(-.002,.001,texture2D(shade,uv.xy).r-uv.z+.001);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    uniform sampler2D rockDepth,grain;
    uniform vec2 pixel;
    uniform vec3 sunColorTint,skyTint;
    varying float lit;
    varying vec2 q;
    varying float alpha,kind,seed;
    void main(){
      if(gl_FragCoord.z>texture2D(rockDepth,gl_FragCoord.xy*pixel).r)discard;
      float shape=max(0.,1.-dot(q,q));
      if(kind<.5){
        float d=texture2D(grain,q*.027+seed).r;
        shape*=smoothstep(.21,.56,d-.21*q.y);
      }
      gl_FragColor=vec4(sunColorTint*(.21+.89*lit)+skyTint*.73,alpha*shape);
      #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  scene.add(mesh)
  return buffer
}
