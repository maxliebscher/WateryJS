// Local east, north, up coordinates in metres. Positive depth is submerged.
export const scene = `
float sat(float v){return clamp(v,0.,1.);}
float line(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*sat(dot(p-a,d)/dot(d,d)));
}
float mole(vec2 p){
  return min(line(p,vec2(-690.,-350.),vec2(-428.,-80.)),
             line(p,vec2(-428.,-80.),vec2(-340.,-52.)));
}
float bed(vec2 p,float place,vec4 n,vec4 f){
  vec2 q=p+67.*n.xy+5.*f.xy;
  float x=q.x;
  float y=q.y;
  if(place<.5){
    float r=length((q-vec2(-190.,-550.))*vec2(.73,1.));
    float spit=abs(r-570.)-max(7.,52.-.09*x)+max(0.,x-465.)*.75;
    float head=max(x+525.,y+175.)+125.*n.z+50.*f.z;
    float bars=sin(.038*r+.009*x+3.*n.w);
    return min(min(spit*.045+bars*1.35+.9*f.y,head*.18),.52*(mole(p)-9.+3.*f.z));
  }
  if(place<1.5){
    float stem=x+92.*sin(.009*y)+93.*n.z;
    float creek=abs(stem);
    float fork=abs(abs(x+157.*n.y+68.*n.w)-.74*(y+240.));
    float limb=abs(fork-abs(87.*n.x+58.*n.z+.24*y+16.*f.y));
    float twig=abs(limb-abs(65.*n.y+22.*f.x));
    float bank=max(1.7-fork*.064,max(1.15-limb*.103,.91-twig*.149));
    return max(-.38,max(3.-creek*.07,bank))-.69+.66*n.w-.021*min(y+114.,0.);
  }
  if(place<2.5){
    float spread=1.2+sat((500.-y)/900.)*3.4;
    float channel=abs(x/spread+48.*sin(y*.006)+95.*n.y);
    float braid=abs(sin(x*.028/spread+y*.002+2.7*n.z+f.z*.29));
    return max(3.2-.038*channel,3.6-5.8*braid-.008*abs(x/spread))-.66+1.21*n.w-.017*min(y+260.,0.);
  }
  if(place<3.5){
    float r=length(q*vec2(.76,1.));
    float river=min(abs(r-430.)+max(0.,-x-280.)*.65,length(vec2(max(x+300.,0.),abs(y)-365.)));
    float ring=length((q+vec2(160.,0.))*vec2(.65,1.));
    float scroll=sin(.081*ring+.004*x+1.6*n.w+f.y)*smoothstep(80.,225.,ring)*(1.-smoothstep(350.,485.,r));
    float lake=abs(length((q+vec2(80.,0.))*vec2(1.,.72))-116.)+max(x+46.,0.);
    return max(max(6.-.086*river,1.65-lake*.074),-.78+.66*scroll+.89*n.z);
  }
  float pool=min(length(q*vec2(1.32,.81))-392.,length(q-vec2(514.,245.))-137.);
  return -.021*pool+3.4*n.z+.48*f.z;
}
vec3 shade(vec2 uv,vec4 cam,vec4 env){
  float t=env.x;
  float place=env.y;
  float pitch=cam.w;
  vec3 ray=normalize(vec3(uv.x,cos(pitch)+uv.y*sin(pitch),-sin(pitch)+uv.y*cos(pitch)));
  vec3 sky=mix(vec3(.82,.86,.86),vec3(.23,.48,.68),smoothstep(0.,.65,ray.z));
  if(ray.z>=0.){return sky;}
  float dist=cam.z/max(.0001,-ray.z);
  vec2 p=cam.xy+ray.xy*dist;
  vec4 n=noiseAt(p/2540.);
  vec4 f=noiseAt(p/174.);
  vec4 g=noiseAt(vec2(.82*p.x+.57*p.y,.82*p.y-.57*p.x)/27.3);
  float d=bed(p,place,n,f)+.038*g.r;
  float wind=sat(.54+n.x+f.z*.4);
  vec4 w=wave(p/26.4,t/6.4,0.)+.65*wave(p/5.82,t/5.6,1.);
  vec2 slope=w.xy*(.65+wind);
  float phase=.22*(p.y+.15*p.x+15.*n.x)+t*1.13;
  slope.y+=.052*cos(phase);
  float grass=smoothstep(.03,.24,n.z+.36*f.w+.25*g.x);
  vec3 sand=vec3(.87,.815,.69);
  vec3 bottom=mix(sand,vec3(.135,.23,.145),grass);
  vec3 deep=vec3(.012,.095,.15);
  vec3 absorb=vec3(.38,.16,.135);
  vec2 drift=vec2(.32,-.61)*t;
  vec2 current=p+vec2(318.*place,0.)-drift+vec2(57.,22.)*n.xy;
  vec4 eddy=noiseAt(current/vec2(382.,805.));
  vec4 flow=noiseAt((current+eddy.xy*44.)/vec2(720.,2150.));
  float silt=smoothstep(-.16,.27,flow.x+.35*flow.y+.19*eddy.z-.00019*p.y-.06);
  if(place>.5 && place<3.5){
    bottom=vec3(.42,.384,.29);
    deep=mix(vec3(.053,.151,.142),vec3(.52,.46,.32),silt*(1.-smoothstep(2.1,2.9,place))*(.19+.57*(1.-smoothstep(-530.,-70.,p.y))));
    absorb=vec3(1.47,1.05,1.22);
  }
  if(place>3.5){deep=vec3(.037,.135,.064);}
  vec3 water=mix(deep,bottom,exp(-absorb*max(d,0.)/max(.68,-ray.z)));
  vec3 normal=normalize(vec3(-slope,1.));
  vec3 refl=reflect(ray,normal);
  float fresnel=.022+.91*pow(1.-sat(dot(-ray,normal)),5.);
  water=mix(water,mix(vec3(.79,.86,.89),vec3(.23,.48,.68),sat(refl.z)),fresnel);
  water+=vec3(1.,.94,.76)*pow(sat(dot(refl,normalize(vec3(.32,.85,.39)))),350.)*1.7;
  float foam=0.;
  if(place<.5){
    foam=(1.-smoothstep(.2,2.6,d))*(.48+.38*sin(phase)+g.x+f.x);
  }
  vec3 land=mix(sand*.68,sand,smoothstep(.05,.95,-d));
  float trees=smoothstep(.92,2.6,-d+1.9*n.z+f.x+g.x);
  land=mix(land,mix(vec3(.102,.183,.092),vec3(.41,.428,.228),sat(.38+n.w+f.y)),trees);
  if(place>.5 && place<3.5){
    float marsh=smoothstep(.04,.74,-d+.49*f.w+.53*n.z);
    vec3 reed=mix(vec3(.115,.21,.139),vec3(.39,.357,.236),sat(.29+1.25*n.x+.54*f.y));
    land=mix(vec3(.297,.267,.207),reed,marsh);
  }
  if(place>3.5){land=mix(vec3(.94,.94,.87),vec3(.63,.524,.387),smoothstep(.25,3.,-d));}
  land*=1.+.16*g.w+.21*f.x+.16*n.y;
  vec3 col=mix(land,mix(water,vec3(.98),sat(foam)),smoothstep(-.05,.05,d));
  return mix(col,sky,smoothstep(3500.,24000.,dist));
}
`
