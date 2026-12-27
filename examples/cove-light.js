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
    total+=smoothstep(-.0006,.00025,texture2D(shade,q.xy+vec2(float(i),float(j))*.00084).r-q.z+.00064);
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
  // Project the ray onto the distant ocean. Filter capillaries near
  // the horizon where many wavelets fall within a single pixel.
  vec2 x=cameraPosition.xz+ray.xz*cameraPosition.y/max(.002,-ray.y);
  float nearSea=smoothstep(.002,.047,-ray.y);
  vec2 u=x*vec2(4.,15.);
  float chop=noise2(u+wind*3.)+.46*noise2(u*2.7-wind*4.)-.73;
  float sheen=clamp(.19+.26*chop*nearSea+.095*sin(x.y*6.+x.x+wind.x)*nearSea,.035,.68);
  return mix(seaTint,sky(vec3(ray.x,.19,ray.z)),sheen);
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
  vec4 line=texture2D(level,((p.xz+vec2(1.,.5))*44.+.5)/89.);
  float above=p.y+.4-line.x;
  vec2 wall=vec2(p.x+.43*p.z+.003*veins,p.y);
  float channels=fb(wall*vec2(106.,10.));
  float splash=line.w*(1.-smoothstep(-.022,.022,p.y+.4-line.z));
  float retention=smoothstep(.10,.74,wet+.86*splash+.31*(channels-.5)+.19*(veins-.5));
  float stream=fb(wall*vec2(235.,15.)+vec2(.1*veins,wind.x*3.));
  float runoff=retention*smoothstep(.47,.68,channels+.35*(stream-.5))*(.09+.65*line.y+.26*splash);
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
  float lamina=fb(vec2(q.x*24.,layer*385.+veins*1.6));
  mineral*=.61+.82*lamina+.21*fleck.g;
  float lit=visibility(p+.003*n);
  vec3 c=mineral*(vec3(.18,.212,.27)+lit*light*sunColorTint*power*.32)*mix(.28,1.,ao);
  c*=mix(1.,.17,film);
  c*=1.-.39*runoff;
  float rough=mix(.68,.108,film)-.025*runoff;
  float gloss=pow(max(0.,dot(skin,normalize(sun+eye))),2./(rough*rough));
  float grazing=pow(1.-clamp(dot(eye,n),0.,1.),5.);
  vec3 r=reflect(-eye,skin);
  c+=ao*film*(sunColorTint*lit*gloss*(.16+.48*runoff+.07*line.y)*(.37+1.5*pits*pits)+
    sky(r)*(.013+.22*grazing+.016*moving));
  c+=runoff*mix(horizonTint,sky(r),.36)*smoothstep(.56,.8,stream)*.14;
  c*=mix(.53,1.,smoothstep(-.04,.008,above));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
export const surfaceVertex=`
attribute vec4 wave,layer,chart;
uniform float tide;
vec3 train(vec2 x){
  float a=3.7*x.y-.92*x.x+tide+.72;
  float b=7.1*x.y+2.7*x.x+2.*tide;
  float c=13.*x.y-5.3*x.x+3.*tide;
  float d=21.*x.y+13.*x.x+5.*tide;
  float e=33.*x.y-12.*x.x+6.*tide;
  return vec3(.064*sin(a)+.019*sin(b)+.007*sin(c)+.003*sin(d)+.002*sin(e),
    -.059*cos(a)+.051*cos(b)-.037*cos(c)+.039*cos(d)-.024*cos(e),
    .237*cos(a)+.135*cos(b)+.091*cos(c)+.063*cos(d)+.066*cos(e));
}
varying vec4 film,flow;
varying float speed;
varying vec3 p,N;
void main(){
  p=vec3(position.x,wave.x,position.z);
  vec2 slope=wave.zw/127.5-1.;
  N=normalize(vec3(slope.x,sqrt(max(.035,1.-dot(slope,slope))),slope.y));
  vec3 swell=train(p.xz);
  float join=smoothstep(1.13,2.14,p.z);
  float dz=max(0.,p.z-1.5);
  float extension=dz/(1.+dz*12.);
  p.y=mix(p.y-extension*N.z/max(.62,N.y),swell.x,join);
  N=normalize(mix(N,vec3(-swell.y,1.,-swell.z),join));
  film=mix(layer/255.,vec4(.83,0.,0.,0.),join);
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
  float region=fb(x*4.);
  x+=vec2(.031,.012)*(region-.5);
  float broad=mix(fb(x*7.),fb(x*17.),smoothstep(.26,.64,region));
  float fine=fb(x*32.+broad*2.);
  float cell=abs(fine-.49);
  float edge=cover+1.32*(broad-.5)+.54*(fine-.5)-.21;
  float rim=1.-smoothstep(.009,.041,cell);
  float body=smoothstep(.48,.78,edge);
  float pores=mix(texture2D(grain,x*.54+broad*.016).a,
    texture2D(grain,x*1.54+fine*.012).a,smoothstep(.31,.67,region));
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
  // Sample the charts separately. Mixing coordinates sweeps across
  // unrelated pores whenever one chart resets.
  float thinning=mix(fb(b*3.1),fb(a*3.1),phase);
  float cover=clamp(film.z*(.56+.81*thinning+.14*surge)+shoreAir*.68,0.,1.1);
  cover*=mix(1.,.36+.64*surge,bank);
  // Blend independent side projections instead of stretching top UVs
  // down a lip. Use the actual triangle normal when filtering hid a fold.
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  if(face.y<0.)face=-face;
  vec3 wall=abs(face.y)<abs(N.y)?face:N;
  float steep=1.-smoothstep(.52,.92,wall.y);
  float foam=mix(lace(b,cover,film.w),lace(a,cover,film.w),phase);
  vec2 drift=mix(b,a,phase);
  float sideWeight=smoothstep(.4,.83,abs(wall.x));
  float drop=p.y*metres+.19*dot(drift-uv,vec2(.7,.7));
  vec2 sideX=vec2(uv.x,drop),sideZ=vec2(uv.y,drop);
  vec2 pattern=vec2(54.,17.);
  float chute=mix(fb(sideX*pattern+wind*5.),fb(sideZ*pattern+wind*5.),sideWeight);
  if(steep>0.){
    float wash=max(cover,.49*surge)+.31*chute;
    float sideLace=mix(lace(sideX,wash,film.w),lace(sideZ,wash,film.w),sideWeight);
    foam=mix(foam,sideLace,steep);
  }
  vec2 ripple=texture2D(grain,(drift*vec2(8.,23.)+mat2(1.7,-3.3,3.3,1.7)*wind)/256.).rg-.5;
  ripple+=.52*(texture2D(grain,(uv*vec2(32.,63.)+mat2(-3.,4.,-4.,-3.)*wind)/256.).rg-.5);
  vec2 run=mix(texture2D(grain,(sideX*pattern+wind*6.)/256.).rg,
    texture2D(grain,(sideZ*pattern+wind*6.)/256.).rg,sideWeight)-.5;
  vec3 n=normalize(N+vec3(ripple.x,0.,ripple.y)*(.39-.27*foam)
    +steep*vec3(run.x,.74*run.y,-run.x)*.46);
  if(dot(n,eye)<0.)n=-n;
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
  c=mix(c,seaTint,smoothstep(1.1,2.18,p.z));
  float fresnel=.0204+.9796*pow(1.-clamp(dot(eye,n),0.,1.),5.);
  fresnel*=1.-.73*steep;
  // Mirror the arch and walls using the static occlusion along the water.
  float shore=(1.-lit)*.58+.33*smoothstep(.35,.8,abs(ray.x));
  c=mix(c,mix(sky(ray),vec3(.046,.044,.036),shore),fresnel);
  c+=lit*pow(max(0.,dot(ray,sun)),260.)*vec3(1.8,1.6,1.36);
  c=mix(c,vec3(.16,.44,.44),film.w*.44);
  c=mix(c,vec3(.03,.113,.126)*(.28+1.6*chute),.62*steep);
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
  c=mix(c,offshore(-eye),smoothstep(2.6,6.6,p.z));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
