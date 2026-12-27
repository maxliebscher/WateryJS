const common=`
uniform sampler2D grain;
uniform vec2 wind;
varying vec3 p,N;
uniform vec3 sunTint,sunColorTint,skyTint,horizonTint,stoneTint,seamTint,seaTint,sandTint;
uniform float power;
uniform sampler2D shade;
uniform mat4 lightMatrix;
#define sun sunTint
float visibility(vec3 point){
  vec3 q=(lightMatrix*vec4(point,1.)).xyz*.5+.5;
  float total=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
    total+=smoothstep(-.002,.001,texture2D(shade,q.xy+vec2(float(i),float(j))*.0016).r-q.z+.001);
  return total/9.;
}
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
  float air=smoothstep(.0,.39,r.y);
  float veil=smoothstep(.53,.79,fb(r.xz*6.+r.y*vec2(4.,12.)));
  return mix(horizonTint,skyTint,air)+.17*veil+sunColorTint*pow(max(0.,dot(r,sun)),24.);
}
vec3 offshore(vec3 ray){
  float distanceFactor=1./max(.025,-ray.y+.024);
  vec2 q=vec2(ray.x*1.6,distanceFactor)*vec2(16.,1.4);
  float wave=fb(q+wind*3.)+.32*fb(q*vec2(3.,4.)-wind*7.);
  float rim=smoothstep(-.097,0.,ray.y);
  return mix(seaTint,horizonTint,.017+.17*rim+.28*pow(wave,4.));
}
`
export const distanceSky={
  vertex:`
  varying vec3 direction;
  void main(){
    direction=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
    gl_Position=vec4(position.xy,.99999,1.);
  }`,
  fragment:common+`
  varying vec3 direction;
  void main(){
    vec3 ray=normalize(direction);
    vec3 farSea=offshore(ray);
    gl_FragColor=vec4(mix(farSea,sky(ray),smoothstep(-.001,.001,ray.y)),1.);
    #include <colorspace_fragment>
  }`
}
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
  vec3 axes=N*N/max(.01,dot(N,N));
  vec3 fleck=texture2D(grain,p.xy*1.41).rgb*axes.z+texture2D(grain,p.xz*1.63).rgb*axes.y+texture2D(grain,p.yz*1.77).rgb*axes.x-.5;
  float pits=fb(q*157.)*.55+.45*(.5+fleck.g);
  float layer=p.y-.057*p.x+.013*sin(6.*p.z+2.*p.x)+.008*(m-.5)+.003*veins;
  float bedding=fb(vec2(4.*q.x,layer*39.)+veins*.21);
  float fracture=abs(sin(layer*39.+1.48*bedding+.5*m))*.024;
  float crack=smoothstep(.001,.007,fracture);
  vec2 line=texture2D(level,((p.xz+vec2(1.,.5))*44.+.5)/89.).rg;
  float above=p.y+.4-line.x;
  vec2 wall=vec2(p.x+.43*p.z+.003*veins,p.y);
  float channels=fb(wall*vec2(106.,10.));
  float retention=smoothstep(.22,.91,wet+.31*(channels-.5)+.19*(veins-.5));
  float runoff=retention*smoothstep(.49,.77,channels)*(.21+.79*line.y);
  float film=max(retention,1.-smoothstep(.0,.018+.022*channels,above));
  // Microfacets in flowing water have a second, mobile normal.
  float pulse=sin(wall.y*159.+wind.x*7.+wind.y*6.+8.*channels);
  vec3 facets=vec3(veins-.5,pits-.5,m-.5);
  vec3 n=normalize(N+fleck*mix(.48,.26,film)+facets*.39+
    runoff*vec3(.39*pulse,.32*(channels-.5),.09*pulse));
  float light=max(0.,dot(n,sun));
  vec2 shift=wind*.012;
  vec2 sheet=texture2D(grain,p.xy*.93+shift).rg*axes.z
            +texture2D(grain,p.xz*1.04+shift).rg*axes.y
            +texture2D(grain,p.zy*.89+shift).rg*axes.x-.5;
  float moving=clamp(.24+runoff+.49*line.y,0.,1.);
  vec3 skin=normalize(n+film*vec3(sheet.x,.85*sheet.y,.31*sheet.x)*(.57+.36*moving));
  vec3 mineral=mix(seamTint,stoneTint,.28+.35*crack+.53*(bedding-.34)+.11*sin(127.*layer+.9*m));
  mineral*=.32+.48*m+.51*veins+.42*fleck.z+.46*pits;
  float lit=visibility(p+.003*n);
  vec3 c=mineral*(vec3(.18,.212,.27)+lit*light*sunColorTint*power*.32)*mix(.28,1.,ao);
  c*=mix(1.,.26,film);
  c*=1.-.39*runoff;
  float rough=mix(.68,.15,film)-.025*runoff;
  float gloss=pow(max(0.,dot(skin,normalize(sun+eye))),2./(rough*rough));
  float grazing=pow(1.-clamp(dot(eye,n),0.,1.),5.);
  vec3 r=reflect(-eye,skin);
  c+=ao*film*(sunColorTint*lit*gloss*(.086+.23*runoff+.07*line.y)*(.37+1.5*pits*pits)+
    sky(r)*(.013+.22*grazing+.016*moving));
  c*=mix(.53,1.,smoothstep(-.04,.008,above));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
export const surfaceVertex=`
attribute vec4 wave,layer,chart;
varying vec4 film,flow;
varying float speed;
varying vec3 p,N;
void main(){
  p=vec3(position.x,wave.x,position.z);
  vec2 slope=wave.zw/127.5-1.;
  N=normalize(vec3(slope.x,sqrt(max(.035,1.-dot(slope,slope))),slope.y));
  film=layer/255.;
  speed=wave.y;
  flow=chart*.69+p.xzxz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export const water=common+`
uniform sampler2D bottom,rockDepth,rockLight;
uniform vec2 pixel,clipRange;
float eyeDepth(float d){
  return clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,d);
}
uniform float phase,metres;
varying vec4 film,flow;
varying float speed;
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
  vec2 screen=gl_FragCoord.xy*pixel;
  float gap=(eyeDepth(texture2D(rockDepth,screen).r)-1./gl_FragCoord.w)*metres;
  float aa=clamp(.65*fwidth(gap),.0008,.009);
  if(gap < -aa)discard;
  float bank=1.-smoothstep(.0,.11,gap);
  float surge=max(smoothstep(.14,.85,abs(speed)),smoothstep(.011,.10,film.w));
  float shoreAir=surge*smoothstep(.0,.38,film.y);
  float cover=clamp(film.z*1.28+shoreAir*.72,0.,1.15);
  cover*=mix(1.,.36+.64*surge,bank);
  // Shorter chart displacements on steep walls limit stretching.
  float steep=smoothstep(.22,.74,length(N.xz));
  vec2 tilt=vec2(.54,.84)*p.y*metres*steep*.13;
  a=mix(a,uv,.68*steep)+tilt;
  b=mix(b,uv,.68*steep)+tilt;
  float foam=mix(lace(b,cover,film.w),lace(a,cover,film.w),phase);
  vec2 drift=mix(b,a,phase);
  // A second section through the pores breaks combing at vertical folds.
  vec2 crossUV=vec2(dot(drift,vec2(.71,-.71)),p.y*metres+.21*drift.y);
  float breakup=texture2D(grain,crossUV*.68).a;
  foam*=mix(1.,smoothstep(.06,.48,breakup),.84*steep);
  vec2 ripple=texture2D(grain,(drift*vec2(8.,23.)+mat2(1.7,-3.3,3.3,1.7)*wind)/256.).rg-.5;
  ripple+=.52*(texture2D(grain,(uv*vec2(32.,63.)+mat2(-3.,4.,-4.,-3.)*wind)/256.).rg-.5);
  vec3 n=normalize(mix(N,vec3(0.,1.,0.),.58*smoothstep(.16,.51,film.y))+vec3(ripple.x,0.,ripple.y)*(.39-.27*foam));
  vec3 ray=reflect(-eye,n);
  vec3 refr=refract(-eye,n,.7502);
  float down=max(.38,-refr.y);
  float path=mix(film.x,max(.19,film.x),bank)/down;
  vec2 hit=p.xz+path*refr.xz;
  vec3 stone=texture2D(bottom,(hit+vec2(1.,.5))*.5).rgb;
  path=min(path,max(.005,p.y+.5*stone.r)/down);
  hit=p.xz+path*refr.xz;
  stone=texture2D(bottom,(hit+vec2(1.,.5))*.5).rgb;
  // Soft relief normals across adjacent samples keep cobble edges continuous.
  vec2 bedUV=(hit+vec2(1.,.5))*.5;
  vec2 delta=vec2(1.45/384.,0.);
  vec3 east=texture2D(bottom,bedUV+delta).rgb;
  vec3 west=texture2D(bottom,bedUV-delta).rgb;
  vec3 north=texture2D(bottom,bedUV+delta.yx).rgb;
  vec3 south=texture2D(bottom,bedUV-delta.yx).rgb;
  stone=mix(stone,(east+west+north+south)*.25,.68);
  vec3 normal=normalize(vec3(east.r-west.r,.055,north.r-south.r));
  float pool=(1.-smoothstep(-.4,.46,hit.x+.16*fb(hit*5.)))*(.27+1.12*fb(hit*6.));
  float line=abs(fb(hit*18.+.55*wind)-.49);
  float caustic=.71+.92*exp(-19.*line);
  vec3 bed=mix(vec3(.067,.18,.17),vec3(.29,.48,.43),stone.b)*(.21+stone.g*.91);
  float lit=visibility(p);
  bed*=mix(vec3(.64,.77,.89),sandTint*4.,stone.b)*(.21+.79*lit);
  bed*=caustic*(.35+1.14*pool)*(.48+.86*max(0.,dot(normal,sun)));
  bed*=1.-.49*smoothstep(.15,.83,cover);
  vec3 trans=exp(-vec3(4.5,1.61,1.24)*path*metres);
  vec3 c=mix(vec3(.001,.012,.017)+pool*seaTint*.36,bed,trans);
  float fresnel=.0204+.9796*pow(1.-clamp(dot(eye,n),0.,1.),5.);
  // Mirror the arch and walls using the static occlusion along the water.
  float shore=(1.-lit)*.58+.33*smoothstep(.35,.8,abs(ray.x));
  c=mix(c,mix(sky(ray),vec3(.046,.044,.036),shore),fresnel);
  c+=lit*pow(max(0.,dot(ray,sun)),260.)*vec3(1.8,1.6,1.36);
  c=mix(c,vec3(.16,.44,.44),film.w*.44);
  vec3 air=vec3(.69,.8,.82)*(.55+.35*max(0.,dot(n,sun))+.18*film.w);
  float dense=smoothstep(.15,.92,cover);
  air*=.87+.19*dense;
  air*=mix(vec3(.58,.68,.78),vec3(1.,.98,.91),lit);
  c=mix(c,air,foam*(.77+.22*film.w));
  vec3 toe=texture2D(rockLight,screen).rgb;
  float lip=exp(-abs(gap-.007)/(.003+aa));
  float thickness=smoothstep(-aa,.043,gap);
  vec3 submerged=toe*vec3(.39,.73,.77)+vec3(.002,.016,.02);
  c=mix(submerged,c,mix(smoothstep(.03,.24,gap),1.,foam));
  c=mix(toe,c,thickness);
  c+=lip*(.024+.095*fresnel)*smoothstep(-aa,aa,gap);
  c=mix(c,offshore(-eye),smoothstep(1.09,1.48,p.z));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
