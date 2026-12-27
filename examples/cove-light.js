const common=`
uniform sampler2D grain;
uniform vec2 wind;
varying vec3 p,N;
const vec3 sun=vec3(-.78,.53,.33);
float noise2(vec2 uv){return texture2D(grain,uv/256.).x;}
float fb(vec2 uv){
  mat2 r=mat2(1.59,1.31,-1.31,1.59);
  float a=.56*noise2(uv)+.29*noise2(r*uv);
  #ifdef LITE
    return a/.85;
  #else
    return a+.15*noise2(r*r*uv);
  #endif
}
vec3 sky(vec3 r){
  float gap=smoothstep(-.2,.46,r.y+.21*r.x+.16*fb(r.xz*4.));
  return mix(vec3(.012,.026,.034),vec3(.54,.71,.83),gap);
}
`
export const stoneVertex=`
attribute float occlusion,moisture;
varying float ao,wet;
varying vec3 p,N;
void main(){
  p=position;N=normal;ao=occlusion;wet=moisture;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export const stone=common+`
uniform sampler2D level;
varying float ao,wet;
void main(){
  vec3 eye=normalize(cameraPosition-p);
  vec2 q=vec2(p.x+.47*p.z,p.y+.35*p.z-.13*p.x);
  float m=fb(q*9.), veins=fb(q*42.+.7*m);
  vec3 axes=N*N;
  vec3 fleck=texture2D(grain,p.xy*1.41).rgb*axes.z+texture2D(grain,p.xz*1.63).rgb*axes.y+texture2D(grain,p.yz*1.77).rgb*axes.x-.5;
  float pits=fb(q*157.);
  float fracture=abs(.23-p.y+.29*p.x-.15*p.z+.032*m+.007*veins);
  float crack=smoothstep(.001,.007,fracture);
  float y=texture2D(level,(p.xz+vec2(1.,.5))*.5).r-.4;
  float runs=fb(q*vec2(83.,9.));
  float film=max(1.-smoothstep(.004,.023,p.y-y-.022*(runs-.5)),
    smoothstep(.34,.81,wet+.35*(runs-.5)+.25*(veins-.5)));
  vec3 n=normalize(N+fleck*mix(.61,.44,film)+vec3(veins-.5,pits-.5,m-.5)*.49);
  float light=max(0.,dot(n,sun));
  float pale=smoothstep(-.21,.05,p.x)*smoothstep(.044,.27,p.y+.064*m);
  vec3 mineral=mix(vec3(.092,.10,.118),vec3(.46,.415,.356),pale);
  mineral*=.44+.51*m+.47*veins+.29*fleck.z+.24*pits;
  mineral=mix(mineral,vec3(.089,.12,.063),.44*smoothstep(.62,.85,veins+.13*m+fleck.y*.27)*smoothstep(.1,.27,p.y));
  vec3 c=mineral*(vec3(.12,.165,.205)+light*vec3(1.32,1.21,1.12))*mix(.18,1.,ao)*(.54+.46*crack);
  c*=mix(1.,.21,film);
  // Colonies gather in sheltered pockets within the intertidal strip.
  float colony=smoothstep(.43,.64,fb(p.xy*15.+p.z*8.))*(1.-smoothstep(.025,.081,abs(p.y-.018)));
  vec2 shell=vec2(p.x+.27*p.z+.23*p.y,p.y-.41*p.z)*vec2(1.46,.74);
  float ridge=texture2D(grain,shell*1.72+fleck.xy*.003).a;
  float mussel=colony*(1.-smoothstep(.42,.81,ridge));
  c=mix(c,vec3(.008,.015,.022)+vec3(.042,.065,.082)*ridge+vec3(.23)*pow(max(0.,fleck.x*2.),9.),mussel);
  float glint=max(0.,dot(n,normalize(sun+eye)));
  vec3 r=reflect(-eye,n);
  c+=ao*film*(vec3(1.,.91,.73)*pow(glint,280.)*.57+
    sky(r)*(.012+.22*pow(1.-max(0.,dot(eye,n)),5.)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
export const surfaceVertex=`
attribute vec4 wave,layer,chart;
varying vec4 film,flow;
varying vec3 p,N;
void main(){
  p=vec3(position.x,wave.x,position.z);
  vec2 slope=wave.zw/127.5-1.;
  N=normalize(vec3(slope.x,sqrt(max(.035,1.-dot(slope,slope))),slope.y));
  film=layer/255.;
  flow=chart*.69+p.xzxz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export const water=common+`
uniform sampler2D bottom;
uniform float phase,metres;
varying vec4 film,flow;
float lace(vec2 x,float cover,float fold){
  float broad=fb(x*12.);
  float fine=fb(x*32.+broad*2.);
  float cell=abs(fine-.49);
  float edge=cover+1.32*(broad-.5)+.54*(fine-.5)-.21;
  float rim=1.-smoothstep(.009,.041,cell);
  float body=smoothstep(.48,.78,edge);
  float pores=texture2D(grain,x*.94+broad*.009).a;
  float holes=max(smoothstep(.50,.62,fine-.06*fold),1.-smoothstep(.27,.59,pores+.11*fold));
  return max(rim*smoothstep(.35,.69,edge),body*(1.-holes))*smoothstep(.018,.23,cover);
}
void main(){
  vec3 eye=normalize(cameraPosition-p);
  vec2 uv=p.xz*metres;
  vec2 a=flow.xy*metres,b=flow.zw*metres;
  float cover=film.z*.91;
  float foam=mix(lace(b,cover,film.w),lace(a,cover,film.w),phase);
  float bank=smoothstep(.29,.52,film.y);
  foam=max(foam,bank*smoothstep(.31,.67,fb(uv*52.)));
  vec2 drift=mix(b,a,phase);
  vec2 ripple=texture2D(grain,(drift*vec2(8.,23.)+mat2(1.7,-3.3,3.3,1.7)*wind)/256.).rg-.5;
  ripple+=.52*(texture2D(grain,(uv*vec2(32.,63.)+mat2(-3.,4.,-4.,-3.)*wind)/256.).rg-.5);
  vec3 n=normalize(mix(N,vec3(0.,1.,0.),.58*smoothstep(.16,.51,film.y))+vec3(ripple.x,0.,ripple.y)*(.29-.18*foam));
  vec3 ray=reflect(-eye,n);
  vec3 refr=refract(-eye,n,.7502);
  float down=max(.38,-refr.y);
  float path=mix(film.x,max(.19,film.x),bank)/down;
  vec2 hit=p.xz+path*refr.xz;
  vec3 stone=texture2D(bottom,(hit+vec2(1.,.5))*.5).rgb;
  path=min(path,max(.005,p.y+.5*stone.r)/down);
  hit=p.xz+path*refr.xz;
  stone=texture2D(bottom,(hit+vec2(1.,.5))*.5).rgb;
  float pool=(1.-smoothstep(-.37,.28,hit.x+.17*fb(hit*5.)))*(.36+1.23*fb(hit*6.));
  float line=abs(fb(hit*18.+.55*wind)-.49);
  float caustic=.69+.85*exp(-22.*line);
  vec3 bed=mix(vec3(.06,.19,.175),vec3(.27,.47,.38),stone.b)*(.09+stone.g*1.35);
  bed*=caustic*(.11+1.26*pool);
  vec3 trans=exp(-vec3(4.5,1.61,1.24)*path*metres);
  vec3 c=mix(vec3(.001,.012,.017)+pool*vec3(.002,.032,.036),bed,trans);
  float fresnel=.0204+.9796*pow(1.-clamp(dot(eye,n),0.,1.),5.);
  float shore=(1.-smoothstep(.03,.36,p.z))*(1.-smoothstep(-.57,.06,ray.z));
  c=mix(c,mix(sky(ray),vec3(.046,.044,.036),shore),fresnel);
  c+=pow(max(0.,dot(ray,sun)),260.)*vec3(1.8,1.6,1.36);
  c=mix(c,vec3(.16,.44,.44),film.w*.44);
  vec3 air=vec3(.69,.8,.82)*(.55+.35*max(0.,dot(n,sun))+.18*film.w);
  c=mix(c,air,foam*(.73+.24*film.w));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
