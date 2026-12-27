export const light=`
uniform sampler2D grain;
uniform float time;
uniform float tube;
uniform float speed;
varying vec3 world;
float n(vec2 p){return texture2D(grain,p/256.).r;}
float fb(vec2 p){
  return
  #ifdef LITE
    .65*n(p)+.35*n(p*2.13)
  #else
    .54*n(p)+.27*n(p*2.13)+.13*n(p*4.3)+.06*n(p*8.9)
  #endif
  ;
}
vec3 sky(vec3 d){
  float h=max(0.,d.y);
  vec3 c=mix(vec3(.81,.89,.94),vec3(.18,.55,.88),smoothstep(.0,.68,h));
  vec2 p=d.xz/(h+.13)*4.7;
  c=mix(c,vec3(.98),.66*smoothstep(.555,.76,fb(p))*smoothstep(.02,.2,h));
  float a=atan(d.z,d.x);
  float q=abs(a+1.99);
  if(tube>.5)q=abs(a+1.32);
  float ridge=(.083+.095*fb(vec2(a*17.,2.)))*(1.-smoothstep(.04,.53,q));
  if(d.y<0.)c=vec3(.66,.8,.88);
  if(d.y<ridge&&ridge>.001&&d.y>-.009){
    float slope=fb(vec2(42.*a+18.*h,62.*h));
    c=mix(vec3(.12,.27,.36),vec3(.45,.71,.29),smoothstep(.25,1.,h/ridge)*slope);
    c=mix(c,vec3(.55,.73,.81),.11);
  }
  return c;
}
`
export const water=light+`
varying vec3 N;
varying float arc;
void main(){
  vec3 eye=normalize(cameraPosition-world);
  vec3 normal=normalize(N);
  float high=smoothstep(2.15,4.4,world.y);
  float curl=1.-smoothstep(3.,5.,world.x);
  vec2 p=vec2(world.z-speed*time,arc-3.1*time);
  p+=.19*vec2(fb(p*3.),fb(p*3.+18.));
  float lines=fb(p*vec2(45.,6.));
  vec2 w=world.xz*vec2(17.,8.)+vec2(time*6.,-time*7.);
  vec2 rip=vec2(fb(w),fb(w+41.))-.5;
  normal=normalize(normal+vec3(rip.x*.21,(lines-.5)*.11,rip.y*.16+(lines-.5)*.19*curl));
  float fres=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
  vec3 refl=reflect(-eye,normal);
  vec3 base=mix(vec3(.01,.265,.33),vec3(.005,.51,.55),high);
  base=mix(base,vec3(.025,.405,.46),smoothstep(3.2,6.,world.x));
  float filaments=smoothstep(.56,.74,lines);
  float thin=smoothstep(2.76,3.6,world.y)*(1.-smoothstep(3.8,4.5,world.y));
  base+=vec3(.18,.21,.18)*thin*(.55+.45*max(0.,-normal.y));
  base+=vec3(.1,.13,.11)*((lines-.5)*curl+rip.x*.39);
  float under=clamp(-N.y,0.,1.);
  float lip=smoothstep(2.6,3.08,world.x)*smoothstep(2.7,3.25,world.y)*(1.-smoothstep(3.52,4.24,world.y));
  base*=1.-.28*curl*(1.-smoothstep(2.76,3.42,world.y))*(1.-tube);
  base+=vec3(.105,.18,.16)*lip*(.5+lines)+vec3(.11,.14,.12)*tube*under;
  base+=vec3(.18,.26,.27)*under*lip;
  float rim=smoothstep(.28,.92,under)*smoothstep(2.62,3.04,world.x);
  float veil=fb(p*vec2(4.,1.7));
  base+=mix(vec3(.045,.15,.13),vec3(.16,.18,.17),tube)*thin*veil;
  base+=vec3(.041,.068,.078)*filaments*high;
  base+=vec3(.09,.13,.14)*rim*(.6+veil);
  vec3 c=mix(base,mix(vec3(.045,.31,.38),mix(vec3(.62,.85,.96),vec3(.21,.56,.81),max(0.,refl.y)),smoothstep(.0,.32,refl.y)),.052+.37*fres);
  c+=vec3(.17,.24,.28)*pow(max(0.,dot(refl,normalize(vec3(-.6,.24,-.76)))),510.);
  vec2 lace=p*vec2(5.,4.);
  float fine=fb(lace*2.);
  float vein=abs(fb(lace+fine*2.)-.49);
  float foam=(1.-smoothstep(.009,.051,vein))*smoothstep(.44,.67,fb(p*1.65)+.13*fine);
  float wash=smoothstep(-1.9,.45,world.z)*(1.-smoothstep(4.,7.,world.x))*(1.-high);
  float mask=max(wash,.49*curl*(1.-high)+.07);
  c=mix(c,vec3(.82,.95,1.),foam*mask*mix(.82,.27,tube));
  c=mix(c,vec3(.66,.8,.88),smoothstep(7.,46.,length(world.xz)));
  gl_FragColor=vec4(c,1.);
}`
