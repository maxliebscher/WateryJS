// Local east, north, up coordinates in metres. Positive depth is submerged.
export const scene = `
float sat(float v){return clamp(v,0.,1.);}
float line(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*sat(dot(p-a,d)/dot(d,d)));
}
// Smooth union of channel distances over a finite junction length.
float confluence(float a,float b,float span){
  float weight=sat(.5+.5*(b-a)/span);
  return mix(b,a,weight)-span*weight*(1.-weight);
}
float mole(vec2 p){
  return min(line(p,vec2(-636.,-338.),vec2(-418.,-186.)),
             line(p,vec2(-418.,-186.),vec2(-332.,-196.)));
}
// Tributaries taper from their junction and drain a strip on either side.
float drain(vec2 q,float reach,float curl){
  float along=q.x;
  float crossbank=q.y-24.*sin(.019*along+curl)-.31*along;
  float lateral=abs(crossbank);
  float limit=smoothstep(.57*reach,reach,along)+smoothstep(0.,36.,-along);
  float offshoot=abs(abs(crossbank+13.*sin(.036*along))-.61*(along-.26*reach));
  float vein=abs(offshoot-abs(23.*sin(.031*crossbank+.024*along)));
  return max(1.86-lateral*.062,max(1.11-offshoot*.105,.87-vein*.18))-1.91*limit;
}
// Deform the channel and all its deposits in one local coordinate system.
// The upper reach pinches in toward the neck while the downstream leg
// swings out into a broader pool.
vec2 bendFrame(vec2 q){
  float inner=exp(-abs(q.x+467.)*.0037);
  float shear=58.*sin(q.x*.0046+.55)+.055*q.x;
  float flare=1.08+.39*inner-.1*sin(q.x*.006);
  return vec2(q.x+.34*q.y-83.*sin(.006*q.y),q.y*flare+shear-71.);
}
vec2 saltPans(vec2 q,vec4 n){
  // Linked fault depressions and an interrupted ridge across the playa.
  vec2 fault=q+vec2(128.*n.y+36.*n.w,86.*n.z);
  float core=line(fault,vec2(-188.,-231.),vec2(24.,38.))-175.+88.*n.x;
  vec2 spur=fault+vec2(52.*sin(fault.y*.014)+119.*n.w,42.*n.x);
  float throat=line(spur,vec2(6.,0.),vec2(106.,286.))-33.-84.*n.y+26.*n.x;
  float northPan=length((fault-vec2(206.,313.))*vec2(.75,1.43))-99.-92.*n.z;
  float ravine=line(spur,vec2(152.,242.),vec2(43.,481.))-17.+61.*n.y;
  throat=min(throat,min(northPan,ravine));
  float lagoon=line(fault,vec2(-264.,-218.),vec2(-378.,-119.))-25.+47.*n.z;
  float ridge=line(fault,vec2(-97.,-32.),vec2(-96.,127.))-42.;
  float islet=line(fault,vec2(-199.,-156.),vec2(-141.,-37.))-16.-34.*n.w;
  float basin=max(min(core,min(throat,lagoon)),-min(ridge,islet));
  float pan=line(fault,vec2(439.,96.),vec2(561.,239.))-107.-83.*n.w;
  float rimBar=line(fault,vec2(389.,185.),vec2(472.,242.))-24.-23.*n.w;
  float tongue=line(fault,vec2(518.,154.),vec2(621.,-18.))-25.-31.*n.x;
  float panEdge=max(confluence(pan,tongue,72.),-rimBar);
  return vec2(basin,panEdge);
}
float bed(vec2 p,float place,vec4 n,vec4 f){
  vec4 region=noiseAt(p/12417.+vec2(.127*place,.367));
  float farField=smoothstep(530.,2650.,length(p));
  vec2 q=p+67.*n.xy+5.*f.xy+farField*region.xy*1240.;
  float x=q.x;
  float y=q.y;
  if(place<.5){
    float r=length((q-vec2(-190.,-550.))*vec2(.73,1.));
    float spit=abs(r-570.)-clamp(52.-.09*x,7.,122.)+max(0.,x-465.)*.75+max(0.,-y-290.)*.76;
    vec4 cape=noiseAt(p/8731.);
    float head=min(y+175.-.37*(x+540.),length(q+vec2(1760.,1450.))-1070.);
    head=max(head,x+528.-.22*(y+175.))+126.*n.z+37.*f.z;
    head+=smoothstep(740.,2250.,length(q))*(1150.*cape.w+730.*cape.x);
    float tongue=sin(.028*r+.008*x+2.6*n.y+.6*f.z);
    float bars=tongue*smoothstep(8.,94.,spit)*(.92+1.6*n.w);
    vec2 end=q-vec2(367.,-253.);
    float curl=length(end*vec2(.89,1.07));
    float arc=abs(curl-94.+22.*n.z)-17.+9.*f.y;
    float hook=arc+max(0.,-end.x-.32*end.y-25.);
    float ledge=line(q+vec2(0.,54.*sin(x*.012)),vec2(397.,-369.),vec2(120.,-539.));
    vec2 shelf=q+vec2(58.*n.z,79.*sin(x*.011+.65)+87.*n.x);
    float floodBar=line(shelf,vec2(513.,-223.),vec2(843.,-125.));
    float shoal=min(ledge*.034+.73,floodBar*.032+1.23)+2.4*n.w;
    float gut=abs(y+274.+.24*(x-265.)+48.*n.y);
    shoal+=2.6*exp(-gut*.024);
    float beach=min(confluence(spit*.036+bars*2.35,hook*.064,.74),shoal)+.72*f.y;
    float cut=abs(y+299.+.24*(x-265.)+48.*n.y);
    float scour=3.65*exp(-cut*.029)*smoothstep(68.,262.,x)*(1.-smoothstep(372.,465.,x));
    return min(min(beach+scour,head*.113),.52*(mole(p)-9.+3.*f.z));
  }
  if(place<1.5){
    float stem=x+92.*sin(.009*y)+93.*n.z+farField*448.*region.w;
    float creek=abs(stem);
    vec2 channels=q+vec2(128.*n.w,168.*n.y)+18.*f.xz;
    float west=drain(vec2(-channels.x+32.,channels.y+84.),856.,.7);
    float east=drain(vec2(channels.x+32.,channels.y+124.),745.,2.8);
    float high=drain(vec2(-channels.x-38.,channels.y-175.),620.,1.4);
    float side=drain(vec2(channels.x+102.,channels.y-248.),829.,-2.);
    float bank=max(max(east,west),max(high,side));
    float tidalEdge=y+168.+.14*x+236.*n.z+26.*f.y+52.*sin(x*.005);
    float inlet=abs(x-492.+.85*y+232.*n.y);
    float tidal=max(-.44,max(bank,max(3.1-creek*.071,1.94-inlet*.047)));
    float edge=tidal-.64+.54*n.w-.014*min(tidalEdge,0.);
    float bench=1.-smoothstep(.0,.48,abs(edge+.17));
    // Shallow salt pannes occupy the low parts of the interfluves.
    vec4 hollow=noiseAt((q+57.*n.zw+8.*f.xy)/vec2(389.,261.));
    float pond=smoothstep(.21,.46,hollow.x+.41*hollow.w+.62*n.z);
    float levee=exp(-abs(edge+.47)*6.)*.29;
    float interior=smoothstep(.38,.93,-edge);
    return edge+bench*(.19*f.w+.104*sin(edge*19.+n.y*6.))-levee+interior*(1.42*pond+.47*hollow.y);
  }
  if(place<2.5){
    // A widening gravel fan. Offset the individual threads independently
    // so they rejoin downstream, leaving tapered mid-channel islands.
    float fan=smoothstep(-520.,615.,-y);
    float axis=x+.35*y+106.*n.y+68.*sin(y*.006);
    float upstream=smoothstep(85.,475.,y);
    float width=118.+fan*512.+upstream*(216.+65.*n.w);
    float u=axis/width;
    float trunk=abs(axis-68.*sin(.012*y+2.*n.y));
    float a=abs(u+.59*sin(.008*y+3.*n.x)+.29*n.w);
    float b=abs(u-.73*sin(.005*y-1.6)+.41*n.z);
    float c=abs(u+.91*sin(.004*y+.26)+.33*n.x);
    float threads=max(2.6-a*12.,max(2.1-b*11.,1.43-c*9.));
    float bars=abs(sin(axis*.027+2.7*n.z+1.3*f.w+.003*y));
    float flood=1.48-abs(u)*1.6-1.63*bars;
    float shelf=-.012*min(y+288.+250.*n.z+36.*f.w,0.);
    // A former braid belt runs past the active fan. Its isolated pools
    // are deepest where a falling side thread crosses the old bed.
    float belt=abs(x+.67*y+288.+162.*n.y+57.*sin(.011*y+2.*n.x));
    float floodway=abs(x-.52*y-306.+251.*n.z+61.*sin(.008*y));
    float bypass=max(1.12-.046*belt+1.09*n.w,1.52-.031*floodway+1.4*n.y);
    float mainBed=max(max(2.56-.033*trunk,threads),flood);
    float depth=max(-1.1,max(mainBed,bypass))+shelf-.53+.78*n.w;
    // Unroof smaller parallel rills on the flanks of the braid bars.
    vec2 gravel=vec2(axis/(1.+fan),y);
    vec4 scar=noiseAt((gravel+8.*f.xz)/vec2(102.,537.));
    float chute=1.-smoothstep(.012,.097,abs(scar.x+.23*scar.z));
    float shoal=(1.-smoothstep(.31,1.52,abs(depth)))*smoothstep(32.,121.,floodway);
    return depth+shoal*(.48*chute-.84*scar.y);

  }
  if(place<3.5){
    q=bendFrame(q);
    x=q.x;
    y=q.y;
    float r=length(q*vec2(.76,1.));
    float elbow=abs(y)-365.-farField*235.*sin(x*.004+.6*n.x);
    float turn=smoothstep(-378.,-113.,x);
    float crossStream=mix(elbow,r-430.,turn);
    float river=abs(crossStream);
    river*=1.+.53*n.x+.095*f.z+.19*sin(.009*x+.004*y);
    // Successive inner banks migrate east and rotate as the neck closes.
    vec2 slip=q+vec2(247.+.23*y,28.-.13*x)+n.zy*55.;
    float ring=length(slip*vec2(.59,1.));
    float oldBend=length((slip+vec2(75.,-.24*x))*vec2(.51,1.19));
    float migration=mix(oldBend,ring,smoothstep(83.,412.,ring));
    float spacing=.083*migration+.000073*migration*migration+.008*y+.51*f.w+2.*n.w;
    spacing+=1.55*sin(.018*y+.006*x)+1.2*n.x;
    float scroll=sin(spacing)*smoothstep(68.,201.,ring)*(1.-smoothstep(323.,443.,r));
    float swale=sin(.53*spacing+2.7*n.w)*smoothstep(-425.,92.,x)*(1.-smoothstep(324.,411.,r));
    vec2 cut=q+vec2(96.*n.z,106.*n.y)+14.*f.xy;
    vec2 meander=cut+vec2(355.,17.)+vec2(37.*n.w,56.*n.z);
    float arc=length((meander+vec2(-.37*meander.y,0.))*vec2(.72,1.08));
    float gap=max(0.,cut.y-12.+.66*(cut.x+330.));
    float western=abs(arc-166.)+gap;
    float eastern=abs(length((cut+vec2(258.,-28.))*vec2(.89,1.1))-139.);
    float sill=max(0.,-cut.x-264.+55.*n.y);
    float lake=confluence(western+11.+45.*n.w,eastern+sill+9.+39.*n.x,32.);
    float pool=line(cut,vec2(-117.,-172.),vec2(53.,-155.));
    lake=confluence(lake,pool+14.+22.*n.z,18.);
    float inner=smoothstep(-225.,170.,x)*(1.-smoothstep(362.,405.,r));
    float bar=inner*(.55+1.6*n.y+.6*f.z+.69*sin(.038*r+.009*y));
    float shelf=smoothstep(5.,62.,-crossStream)*smoothstep(-.19,.25,n.z+.36*f.y+.09);
    // Shallow migrating ridges cut by deeper return channels. Keep
    // this relief inside the active bend, away from abandoned pools.
    float inside=smoothstep(8.,39.,-crossStream)*(1.-smoothstep(66.,115.,-crossStream));
    float dune=.257*crossStream+.056*x+.011*y+3.1*n.w+1.6*f.y;
    float scallop=smoothstep(-.11,.38,sin(.023*x+.017*y+4.*n.x)+.43*f.w);
    float relief=inside*(.42*sin(dune)*scallop-.81*(1.-scallop)+.36*f.z);
    float depth=(6.-.086*river+bar)*(1.-.78*shelf)-relief;
    return max(max(depth,1.68-lake*.073),-.92+.61*scroll+.33*swale+.96*n.z);
  }
  vec2 pans=saltPans(q,n);
  vec2 fault=q+vec2(128.*n.y+36.*n.w,86.*n.z);
  float pool=min(pans.x,pans.y);
  pool=min(pool,530.-farField*(1450.*region.z+420.*n.w+660.*region.x));
  float playa=-.035*pool+2.6*n.z+.42*f.z;
  vec4 runnel=noiseAt((fault+41.*n.xy+f.zw*5.)/vec2(93.,411.));
  float incision=1.-smoothstep(.0,.051,abs(runnel.y+.24*runnel.z));
  return playa+.39*incision*(1.-smoothstep(.1,2.1,abs(playa)));
}
// Approximate the boundary of each drying polygon by the distance gap
// between its nearest and second nearest nucleation sites.
float saltCracks(vec2 p,float width){
  vec2 cell=floor(p);
  vec2 local=fract(p);
  float nearD=8.;
  float nextD=8.;
  for(int j=-1;j<=1;j++){
    for(int i=-1;i<=1;i++){
      vec2 neighbour=vec2(float(i),float(j));
      vec2 seed=noiseAt((cell+neighbour)*.197).xy;
      vec2 v=neighbour+vec2(.5)+clamp(1.63*seed,vec2(-.45),vec2(.45))-local;
      float d=dot(v,v);
      nextD=min(nextD,max(d,nearD));
      nearD=min(nearD,d);
    }
  }
  return 1.-smoothstep(.0,width,sqrt(nextD)-sqrt(nearD));
}
// A translating planing hull, divergent wave trains and fading prop wash.
float wake(vec2 q,float detail){
  float age=max(0.,-q.x);
  float beam=abs(q.y);
  float train=abs(beam-.31*age+.016*age*detail);
  float span=1.+.027*age;
  float tail=(1.-smoothstep(4.,170.,age))*smoothstep(-2.,4.,-q.x);
  float bow=1.-smoothstep(.72,1.42,length(q*vec2(.31,1.)));
  float froth=exp(-beam/(1.+.035*age))*(.8+detail);
  float ribbon=exp(-train*1.65/span)*(.46+.22*cos(.54*age-2.7*beam+detail));
  float inner=exp(-abs(beam-.19*age)/span)*(.19+.13*detail);
  return bow+tail*(froth+ribbon+inner);
}
// Warp a periodic crown field with the same displacement on both passes.
vec4 stand(vec2 p,vec4 terrain){
  return crownAt((p+31.*terrain.zw)/192.);
}
float woodland(float site,float rise,vec4 n,vec4 shrub){
  float wooded=1.-smoothstep(3.,4.,site);
  float dry=smoothstep(.55,1.52,rise);
  float opening=smoothstep(-.21,.19,shrub.y+n.w+.32*n.z);
  return dry*opening*wooded*(1.-smoothstep(.0,.8,1.-abs(site-1.)));
}
// Tussocks break up the contact line at metre scale. The same patches
// affect the skyline, the rush canopy and the water in their lee.
float tussocks(vec2 p,vec4 f){
  vec4 tuft=crownAt((p+2.7*f.xy)/vec2(48.,71.));
  return smoothstep(.08,.72,tuft.x)*smoothstep(-.28,.25,f.z+.24*tuft.w);
}
// Angular height and radiance of one depth layer. Reuse its horizon
// below the waterline for the reflected ray.
vec4 skyline(vec2 origin,vec2 bearing,float reach,float place){
  vec2 shore=origin+bearing*reach;
  vec4 coarse=noiseAt(shore/2540.+noiseAt(shore/9256.).xy*.39);
  vec4 scrub=noiseAt(shore/174.);
  float ground=-bed(shore,place,coarse,scrub);
  float exposed=smoothstep(.02,.85,ground);
  float salt=smoothstep(3.,4.,place);
  float forest=smoothstep(.45,1.52,ground)*(1.-salt);
  vec4 top=noiseAt(shore/29.);
  float marsh=1.-smoothstep(.15,.83,abs(place-1.));
  vec4 tree=stand(shore,coarse);
  float grove=woodland(place,ground,coarse,scrub);
  float crowns=(1.-marsh)*grove*smoothstep(.7,1.82,ground)*(1.3+8.8*tree.x+1.6*top.w);
  float trees=forest*(.84+.7*top.y+crowns)*(1.-.56*marsh);
  float rushes=marsh*tussocks(shore,scrub);
  float bluff=min(ground*(1.-.43*salt),6.+coarse.y*6.)*(1.-.61*marsh);
  float height=exposed*(1.-.31*salt)*(max(0.,bluff)+trees+.46+.63*top.y+smoothstep(260.,661.,reach)*(5.+15.*coarse.w+7.*scrub.y));
  height+=rushes*.83*smoothstep(-.14,.11,ground);
  vec3 bank=mix(vec3(.382,.354,.268),vec3(.118,.204,.149),forest);
  bank=mix(bank,vec3(.73,.65,.53),salt);
  vec3 rush=mix(vec3(.156,.24,.122),vec3(.462,.408,.233),sat(.38+coarse.z+scrub.x+.32*top.w));
  bank=mix(bank,rush,forest*marsh);
  bank*=mix(1.,.6+.67*tree.w,grove);
  bank*=.94+.37*scrub.x+.37*top.w;
  if(place<.5){
    float wall=1.-smoothstep(7.,10.,mole(shore));
    height=mix(height,2.4+.68*top.w,wall);
    bank=mix(bank,vec3(.376,.355,.318)+.22*top.w,wall);
  }
  return vec4(mix(bank,vec3(.71,.79,.832),1.-exp(-reach*.00145)),height);
}
// Dense near the camera, with increasing sample spacing out to 1.2 km.
float bankRange(float row){
  return 5.+row*(.88+.0105*row*row);
}
vec4 bankSample(vec2 uv,vec2 origin,float place){
  float angle=(uv.x-.5)*3.14159265;
  vec4 bank=skyline(origin,vec2(sin(angle),cos(angle)),bankRange(uv.y*48.),place);
  return vec4(bank.xyz,sat(bank.w/36.));
}
// Wind carries a single cloud sheet. Project it along the viewing
// direction for the sky and along the solar direction for the penumbra.
float cloudCover(vec2 point,float seconds){
  vec2 parcel=point-vec2(4.7,1.8)*seconds;
  vec4 mass=noiseAt(parcel/10700.);
  vec4 billow=noiseAt((parcel+481.*mass.xy)/3220.);
  float moisture=mass.z+.67*billow.x+.18*billow.w;
  return smoothstep(.015,.315,moisture);
}
vec3 shade(vec2 uv,vec4 cam,vec4 env){
  float t=env.x;
  float place=env.y;
  float pitch=cam.w;
  vec3 ray=normalize(vec3(uv.x,cos(pitch)+uv.y*sin(pitch),-sin(pitch)+uv.y*cos(pitch)));
  vec3 sun=normalize(vec3(.58+.18*cos(place*2.1),.43*cos(place*2.8),.91));
  vec3 sky=mix(vec3(.82,.86,.86),vec3(.23,.48,.68),smoothstep(0.,.65,ray.z));

  float occlusionWeight=0.;
  vec3 bankColor=vec3(0.);
  vec2 groundHit=vec2(0.);
  // Intersect consecutive height samples, rather than drawing a series
  // of vertical curtains. Stop at the first positive-height crossing.
  if(ray.z>-.54 && ray.z<.39 && cam.z<80.){
    vec2 bearing=normalize(ray.xy);
    float angle=ray.z/length(ray.xy);
    float column=.5+asin(clamp(bearing.x,-1.,1.))/3.14159265;
    float before=cam.z;
    float last=0.;
    vec4 previous=vec4(0.);
    for(int j=0;j<48;j++){
      float row=float(j)+.5;
      float reach=bankRange(row);
      vec4 bank=readBank(vec2(column,row/48.));
      float relief=bank.w*36.;
      float elevation=cam.z+angle*reach;
      float clearance=elevation-relief;
      float pixelWidth=.025+reach*.67/env.w;
      if(clearance<=pixelWidth && relief>.025){
        float u=sat(before/max(.0001,before-clearance));
        float distanceHit=mix(last,reach,u);
        float height=mix(previous.w,bank.w,u)*36.;
        vec2 point=cam.xy+bearing*distanceHit;
        vec4 fleck=noiseAt((point+vec2(.17,1.)*height)/vec2(8.,14.));
        vec3 tone=mix(previous.xyz,bank.xyz,mix(1.,u,step(.01,last)));
        float light=smoothstep(.35,2.4,height+.52*fleck.y);
        float fade=1.-smoothstep(.11,.77,distanceHit/env.w);
        vec3 face=tone*(.77+.34*light+fade*(.32*fleck.w+.23*fleck.z));
        face=mix(face,vec3(.37,.308,.21)*(.91+fleck.x),1.-smoothstep(.14,.55,height+.31*fleck.z));
        float reliefLight=(previous.w-bank.w)*36./max(1.,reach-last);
        vec3 surfaceColor=mix(face,tone,smoothstep(80.,415.,distanceHit))*(1.+.21*clamp(reliefLight,-1.,1.));
        float visible=smoothstep(-.54,-.22,ray.z)*(1.-smoothstep(.24,.39,ray.z));
        float coverage=(1.-occlusionWeight)*(1.-smoothstep(-pixelWidth,pixelWidth,clearance))*smoothstep(.04,.38,height)*visible*(1.-smoothstep(42.,80.,cam.z));
        groundHit+=point*coverage;
        bankColor+=surfaceColor*coverage;
        occlusionWeight+=coverage;
        if(occlusionWeight>.998){break;}
      }
      if(elevation<=0.){break;}
      before=max(0.,clearance);
      previous=bank;
      last=reach;
    }
  }
  if(ray.z>0.){
    vec2 bearing=normalize(ray.xy);
    vec4 vapor=noiseAt(bearing*vec2(.51,.34)+vec2(.0003*t,ray.z*1.36));
    vec2 highPoint=cam.xy+ray.xy*max(.0,1080.-cam.z)/max(.06,ray.z);
    float cover=cloudCover(highPoint,t)*smoothstep(.0,.225,ray.z);
    sky=mix(sky,vec3(.899,.88,.824)+.12*vapor.z,.71*cover);
    sky+=vec3(.11,.095,.075)*smoothstep(.06,.32,vapor.y+.45*vapor.w)*smoothstep(.04,.21,ray.z);
  }
  if(ray.z>=0.){
    float facing=sat(dot(ray,sun));
    float transmission=1.-.78*cloudCover(cam.xy+sun.xy*max(.0,1080.-cam.z)/sun.z,t);
    float aureole=.135*pow(facing,26.)+.86*pow(facing,7600.);
    return mix(sky+vec3(1.,.844,.63)*aureole*transmission,bankColor,occlusionWeight);
  }
  float dist=cam.z/max(.0001,-ray.z);
  vec2 p=cam.xy+ray.xy*dist;
  // Reproject oblique land rays to the profile intersection. Evaluate
  // ground materials there, keeping vertical faces for silhouettes.
  float roof=smoothstep(.031,.28,-ray.z)*smoothstep(3.,21.,cam.z);
  vec2 shift=groundHit-p;
  float trust=1.-smoothstep(6.,21.,length(shift));
  p+=shift*roof*occlusionWeight*trust;
  // Each catchment has its own wind bearing and available fetch.
  float marine=1.-smoothstep(.0,1.,place);
  float fetch=mix(.22+.23*sin(2.4*place)*sin(2.4*place),1.,marine);
  float azimuth=place*1.72;
  vec2 axis=vec2(cos(azimuth),sin(azimuth));
  vec2 crosswind=vec2(-axis.y,axis.x);
  float close=1.-smoothstep(12.,148.,dist);
  if(close>0.){
    float lift=wave(vec2(dot(p,axis),dot(p,crosswind))/26.4,t/6.4,0.).z*.49*fetch;
    p+=ray.xy*close*lift/min(-.1,ray.z);
  }
  vec4 n=noiseAt(p/2540.+noiseAt(p/9256.).xy*.39);
  vec4 f=noiseAt(p/174.);
  vec4 g=noiseAt(vec2(.82*p.x+.57*p.y,.82*p.y-.57*p.x)/27.3);
  float d=bed(p,place,n,f)+.038*g.r;
  // Tilted strata break into ledges and isolated stacks at the waterline.
  float cliff=marine*(1.-smoothstep(-592.,-487.,p.x));
  vec2 strataUV=vec2(.81*p.x+.58*p.y,.81*p.y-.58*p.x);
  vec4 reef=crownAt((strataUV+8.*f.xy+1.6*g.xy)/vec2(264.,157.));
  float ledgeHeight=cliff*smoothstep(-.08,.22,f.z+.48*n.w)*smoothstep(.21,.82,reef.x);
  float ledge=ledgeHeight*(1.-smoothstep(2.1,5.9,d));
  d-=2.35*ledge;
  float wind=sat(.54+n.x+f.z*.4);
  vec2 windSpace=vec2(dot(p,axis),dot(p,crosswind));
  float shelter=mix(.36,1.,smoothstep(.06,2.1,d));
  vec4 swell=wave(windSpace/26.4,t/6.4,0.);
  vec4 w=fetch*swell+(.32+.33*fetch)*wave(windSpace/5.82,t/5.6,1.);
  vec2 chop=axis*w.x+crosswind*w.y;
  float footprint=dist*1.12/env.w;
  // Grazing pixels stretch along the line of sight. Remove unresolved
  // slope variance from the reflected ray and broaden the solar lobe.
  float span=footprint/max(.025,-ray.z);
  float glancing=1.-smoothstep(.08,1.61,span);
  float resolved=1.-smoothstep(.06,3.8,footprint);
  vec2 slope=chop*(.54+wind)*resolved*shelter;
  slope+=.034*(g.zw+f.xz)*wind;
  float exposed=smoothstep(-250.,-40.,p.y)+smoothstep(300.,620.,p.x);
  float shoal=1.-smoothstep(0.,8.,d);
  vec2 tip=p-vec2(-332.,-196.);
  float shadow=(1.-smoothstep(-52.,39.,tip.x))*smoothstep(0.,55.,tip.y)*(1.-smoothstep(0.,350.,-tip.x));
  float diffract=shadow*(1.-smoothstep(-70.,55.,tip.x))*(1.-smoothstep(102.,332.,length(tip)));
  float path=mix(tip.y+.12*tip.x,length(tip),diffract);
  float phase=.175*(path+14.*n.x+shoal*10.)-t*1.05;
  slope+=marine*.032*cos(phase)*mix(vec2(.12,1.),normalize(tip+vec2(.01)),diffract)*(1.-.7*shadow);
  float grass=smoothstep(.06,.32,n.z+.25*f.w+.18*g.x*(1.-smoothstep(.23,2.,footprint)))*smoothstep(1.,4.,d);
  vec3 sand=vec3(.87,.815,.69);
  vec3 bottom=mix(sand,vec3(.135,.23,.145),grass);
  float stone=(1.-smoothstep(2.,6.,d))*(1.-smoothstep(-540.,-465.,p.x))*smoothstep(-.13,.14,f.y+.47*g.z);
  stone=max(stone,ledge);
  bottom=mix(bottom,vec3(.132,.178,.14),stone);
  if(place<.5){
    if(d>0. && d<15.){
      // Trace a refracted ray to the local bed and read the spectral
      // focusing channel at the sunward entry point.
      vec3 bent=refract(ray,normalize(vec3(-slope,1.)),.75);
      vec2 floorPoint=p+bent.xy*d/max(.32,-bent.z);
      vec4 bedPatch=noiseAt(floorPoint/46.);
      vec4 detail=noiseAt(floorPoint/vec2(4.,12.))*(1.-smoothstep(.07,.82,footprint));
      float ripple=sin(floorPoint.y*14.+floorPoint.x*2.7+6.*detail.y+4.*bedPatch.z);
      float focus=0.;
      if(footprint<1.6){
        vec2 entry=floorPoint+sun.xy*d*.87;
        float gain=(346.*wave(entry/26.4,t/6.4,0.).w+128.)/52.;
        focus=(gain-1.)*.26*(1.-smoothstep(.06,.68,footprint));
      }
      float meadow=smoothstep(.04,.28,n.z+.36*bedPatch.w+.29*detail.y)*smoothstep(.88,3.8,d);
      float exposure=smoothstep(.0,.48,d)*(1.-smoothstep(8.,15.,d));
      bottom=mix(bottom,vec3(.112,.196,.137),.74*meadow*exposure);
      bottom*=1.+exposure*(.13*bedPatch.x+.18*detail.w+focus+.048*ripple*(1.-smoothstep(.06,.32,footprint)));
    }
    float rubble=1.-smoothstep(10.,21.,mole(p)+3.*g.z+2.*f.w);
    bottom=mix(bottom,vec3(.159,.216,.193)+.18*g.w,rubble);
  }
  vec3 deep=vec3(.012,.095,.15);
  vec3 absorb=vec3(.38,.16,.135);
  // Backtrace along a curving plume. Its cross section spreads as the
  // current slows, with separate sources for the two tidal outlets.
  float delta=smoothstep(1.,2.,place);
  vec2 drift=mix(vec2(-.49,-.29),vec2(.37,-.63),delta)*t;
  float run=max(0.,-p.y-mix(151.,270.,delta));
  float bend=mix(38.-run*.86,176.+run*.58,delta);
  float mouth=p.x-bend-68.*n.y-94.*sin(.006*run);
  float jet=mix(min(abs(mouth),abs(mouth-639.)),abs(mouth),delta);
  float halfWidth=mix(74.,246.,delta)+.49*run;
  float plume=exp(-jet/halfWidth)*(1.-smoothstep(740.,2050.,run));
  vec4 gyre=noiseAt((p-drift)/7417.+vec2(place*.256,.4));
  vec2 current=p+vec2(318.*place,0.)-drift+vec2(57.,22.)*n.xy+gyre.xy*312.;
  current+=vec2(p.y*(.11+.19*gyre.z),0.);
  current=mix(current,vec2(mouth/(1.+run*.002),p.y)-drift+gyre.yx*152.,.78*smoothstep(-112.,156.,run));
  vec4 eddy=noiseAt(current/vec2(382.,805.));
  vec4 flow=noiseAt((current+eddy.xy*44.)/vec2(720.,2150.));
  float silt=smoothstep(-.27,.34,flow.x+.35*flow.y+.19*eddy.z-.000085*p.y-.06+.48*gyre.y);
  if(place>.5 && place<3.5){
    float outflow=smoothstep(-40.,315.,-p.y);
    float splay=plume*(.72+.38*eddy.z+.53*flow.x);
    float suspended=mix(.13*silt,.08*silt+.87*splay,outflow);
    bottom=vec3(.42,.384,.29);
    deep=mix(vec3(.053,.151,.142),vec3(.52,.46,.32),suspended*(1.-smoothstep(2.1,2.9,place)));
    absorb=vec3(1.47,1.05,1.22);
  }
  if(place>.5 && place<2.5){
    vec4 algae=noiseAt((p-drift+gyre.xy*514.+144.*n.yx)/1643.);
    float front=smoothstep(-.012,.012,algae.z+.13*eddy.y+.14*n.z-.00013*p.x);
    float bloom=smoothstep(.03,.38,eddy.w*.25+algae.w)*front;
    deep=mix(deep,vec3(.315,.41,.162),bloom*.35*(1.-smoothstep(786.,2340.,run)));
    deep*=.89+.14*front;
    float seam=smoothstep(.35,.38,plume+.26*eddy.y+.14*flow.x);
    deep=mix(deep,vec3(.497,.49,.376),seam*.27*smoothstep(0.,176.,run));
  }
  if(place>.5 && place<1.5){
    // Ebb streaks follow the same meandering coordinate as the channel.
    vec2 throat=p+67.*n.xy+5.*f.xy;
    float offset=throat.x+92.*sin(.009*throat.y)+93.*n.z;
    float influence=(1.-smoothstep(42.,83.,abs(offset)))*smoothstep(-230.,-99.,p.y);
    float velocity=.16+.72*smoothstep(.22,2.4,d);
    vec2 ebb=vec2(offset,throat.y+t*velocity);
    vec4 curl=noiseAt(ebb/vec2(171.,462.));
    vec4 ribbons=noiseAt((ebb+curl.xy*9.)/vec2(27.,343.));
    float tidalLoad=smoothstep(-.24,.32,curl.x+.58*ribbons.y);
    vec3 channel=mix(vec3(.045,.126,.118),vec3(.317,.286,.179),.49*tidalLoad);
    deep=mix(deep,channel,influence);
    float deposition=smoothstep(-.34,.26,f.z+.53*g.y+.46*curl.w);
    bottom=mix(vec3(.214,.195,.133),vec3(.503,.442,.316),deposition);
    slope+=vec2(ribbons.x,.31*ribbons.w)*.031*influence*velocity;
  }
  if(place>1.5 && place<2.5){
    // Sand ribbons and gravel runs fan out with the distributaries.
    float station=p.y+48.*n.y;
    float spread=1.+1.72*smoothstep(-430.,380.,-station);
    float lateral=(p.x+.35*station+106.*n.y+68.*sin(.006*station))/spread;
    float floodway=p.x-.52*p.y-306.+251.*n.z+61.*sin(.008*p.y);
    float sideChannel=smoothstep(95.,238.,p.x)*(1.-smoothstep(50.,161.,abs(floodway)));
    vec2 stream=vec2(mix(lateral,floodway,sideChannel),station);
    vec4 strata=noiseAt(stream/vec2(149.,638.));
    vec4 runnels=noiseAt((stream+strata.xy*12.)/vec2(46.,290.));
    float bedload=smoothstep(-.18,.22,strata.y+.42*runnels.w);
    vec4 suspendedLoad=noiseAt((stream+vec2(6.*strata.x,1.12*t))/vec2(83.,880.));
    float milk=smoothstep(-.26,.26,suspendedLoad.y+.17*runnels.x);
    float river=1.-smoothstep(256.,611.,-p.y);
    bottom=mix(vec3(.228,.207,.178),vec3(.692,.597,.464),bedload);
    deep=mix(deep,vec3(.437,.512,.434),river*(.21+.53*milk));
    absorb=mix(absorb,vec3(.83,.64,.79),river);
  }
  if(place>2.5 && place<3.5){
    // Map the two reaches and the turning channel to a common moving strip.
    vec2 arc=bendFrame(p+67.*n.xy+5.*f.xy);
    float radial=length(arc*vec2(.76,1.));
    float bank=mix(abs(arc.y)-365.,radial-430.,smoothstep(-378.,-113.,arc.x));
    float distanceAlong=sign(arc.y)*(min(0.,arc.x)-430.*acos(clamp(arc.y*sign(arc.y)/max(.1,radial),0.,1.))+675.44);
    float speed=.38+.84*smoothstep(-54.,4.,bank);
    vec2 parcel=vec2(distanceAlong+t*speed,bank+12.*n.x);
    vec4 strand=noiseAt(parcel/vec2(1280.,107.));
    vec4 filament=noiseAt((parcel+strand.xy*6.)/vec2(354.,38.));
    float fleck=smoothstep(-.06,.31,strand.y+.36*filament.x);
    float shoaling=(1.-smoothstep(-57.,24.,bank))*smoothstep(-144.,-69.,bank)*smoothstep(-.26,.18,n.z+.18*f.y+.16);
    float suspension=(.08+.31*shoaling)*fleck;
    deep=mix(vec3(.066,.145,.122),vec3(.554,.467,.298),suspension);
    vec4 bedforms=noiseAt(vec2(distanceAlong,bank)/vec2(217.,31.));
    float gravel=smoothstep(-.25,.25,bedforms.x+.33*g.z);
    bottom=mix(vec3(.235,.228,.175),mix(vec3(.497,.433,.309),vec3(.818,.742,.574),gravel),shoaling);
    absorb=vec3(.94,.74,.83);
  }
  if(place>3.5){
    vec4 region=noiseAt(p/12417.+vec2(.127*place,.367));
    vec2 pans=saltPans(p+67.*n.xy+5.*f.xy+smoothstep(530.,2650.,length(p))*region.xy*1240.,n);
    float brine=smoothstep(-5.,5.,pans.x-pans.y);
    deep=mix(vec3(.021,.076,.048),vec3(.525,.235,.148),brine);
    bottom=mix(vec3(.48,.56,.248),vec3(.94,.73,.47),brine);
    absorb=vec3(1.45,.82,1.18);
    float edge=1.-smoothstep(.0,3.8,d);
    vec4 mat=noiseAt((p+f.yz*3.)/vec2(91.,126.));
    bottom=mix(bottom,vec3(.764,.745,.465),edge*smoothstep(-.13,.37,mat.w+n.x));
    vec2 saltFlow=p+61.*n.xy-vec2(.17,.04)*t;
    vec4 brackish=noiseAt(saltFlow/vec2(744.,452.));
    float dense=smoothstep(-.26,.24,brackish.w+.63*brackish.y);
    deep=mix(deep,mix(vec3(.348,.128,.097),vec3(.853,.457,.29),dense),.56*brine);
    deep+=vec3(.021,.071,.037)*smoothstep(.0,.32,flow.y+.38*mat.z)*edge;
  }
  vec3 water=mix(deep,bottom,exp(-absorb*max(d,0.)/max(.68,-ray.z)));
  vec4 gust=noiseAt((p-vec2(2.1,.71)*t)/426.);
  slope*=.91+.66*gust.x;
  vec4 ripples=noiseAt((windSpace-vec2(.34,.08)*t)/vec2(1.7,4.9));
  slope+=shelter*(1.-smoothstep(.01,.27,footprint))*(.026+.059*wind)*(ripples.x*axis+ripples.y*crosswind);
  float detailWeight=.16+.84*glancing;
  slope=mix(slope,slope*detailWeight,smoothstep(.0,.97,1.+ray.z));
  vec3 normal=normalize(vec3(-slope,1.));
  vec3 refl=reflect(ray,normal);
  float fresnel=.022+.91*pow(1.-sat(dot(-ray,normal)),5.);
  water+=vec3(.013,.022,.021)*(cos(phase)+.42*cos(phase*1.38+f.y+3.*n.x))*(1.-.6*shadow)*(1.-.84*resolved)*(.14+.72*shoal+.7*exp(-length(tip)*.006))*marine;
  if(place<.5){
    // Outgoing cylindrical wave from the end of the breakwater.
    float radius=length(tip);
    float around=.183*radius-t*1.05+1.23*n.w+.37*f.y;
    float envelope=exp(-radius*.009)*(1.-smoothstep(10.,86.,-tip.y));
    float incoming=cos(phase)*(1.-shadow);
    float scattered=cos(around)*(.38+.62*shadow);
    water+=vec3(.043,.061,.055)*envelope*(incoming+scattered);
  }
  vec3 radiance=mix(vec3(.79,.86,.89),vec3(.23,.48,.68),sat(refl.z));
  // Test the reflected ray against the same polar profile. At each
  // range account for its offset from the observer after the bounce.
  if(cam.z<80. && ray.z>-.35 && abs(refl.z)<.38){
    float along=length(ray.xy)*dist;
    vec2 side=vec2(ray.y,-ray.x)/length(ray.xy);
    float lateral=dot(refl.xy,side);
    float startAngle=asin(clamp(ray.x/length(ray.xy),-1.,1.));
    float fade=smoothstep(-.35,-.18,ray.z)*(1.-smoothstep(42.,80.,cam.z));
    vec3 clearSky=radiance;
    for(int k=47;k>=0;k-=2){
      float row=float(k)+.5;
      float radius=bankRange(row);
      float travel=radius-along;
      if(travel>0.){
        float offset=lateral*travel/radius;
        float u=.5+(startAngle+offset)/3.14159265;
        vec4 mirror=readBank(vec2(u,row/48.));
        float thickness=mirror.w*36.;
        float height=abs(refl.z)*travel;
        float blur=.21+travel*(.029+.052*(1.-glancing));
        float hit=smoothstep(.04,.66,thickness)*(1.-smoothstep(thickness-blur,thickness+blur,height));
        radiance=mix(radiance,mirror.xyz,hit*fade);
      }
    }
    radiance=mix(radiance,clearSky,.1+.36*(1.-glancing));
  }
  water=mix(water,radiance,fresnel);
  float cloud=cloudCover(p+sun.xy*1080./sun.z,t);
  float daylight=1.-.48*cloud;
  float shine=sat(dot(refl,sun));
  // Approximate the solar lobe by a Gaussian in angle. Add variance
  // from unresolved ripples and preserve its integral as it widens.
  float sharpness=1536.-890.*fetch;
  float lost=smoothstep(.018,.54,span);
  float variance=lost*(.002+.004*wind)*shelter+.007*(1.-glancing);
  float peak=1./(1.+sharpness*variance);
  float flash=pow(shine,sharpness*peak)*peak*resolved;
  water+=vec3(1.,.94,.76)*daylight*((1.48+1.35*lost)*flash+pow(shine,72.)*.1);
  float foam=0.;
  if(place<.5){
    float wash=1.-smoothstep(.1,2.25,d);
    float crest=smoothstep(.35,.91,sin(phase+f.x*1.8));
    float lace=noiseAt((p+vec2(-.37,.79)*t)/34.).w;
    foam=wash*(.19+.45*crest+lace*.54+f.y*.32)*(.35+.65*sat(exposed));
    float breaker=sin(phase+1.35*f.z+2.6*n.y+1.3*flow.x);
    float trail=exp(-max(0.,d)*.37)*(.48+lace+.27*sin(phase-1.6));
    float age=fract((-phase+f.y)*.159155);
    float residue=noiseAt((p-vec2(.31,1.22)*t+f.xy*4.)/53.).w;
    float pores=noiseAt((p-vec2(.55,.41)*t)/6.7).w;
    float curl=sin(phase+.83*f.w+1.48*ledge);
    float impact=smoothstep(.04,.94,curl);
    float froth=mix(.19,.92,impact)*smoothstep(-.37,.18,pores+.65*lace);
    foam+=stone*(wash*(.13+froth)+trail*.41);
    foam+=cliff*smoothstep(1.05,2.38,d)*(1.-smoothstep(2.38,4.,d))*froth;
    foam+=stone*smoothstep(0.,.11,age)*(1.-smoothstep(.76,1.,age))*exp(-age*3.1)*smoothstep(-.24,.15,residue)*(1.-smoothstep(1.,6.,d));
    foam+=(1.-.84*shadow)*smoothstep(.55,.93,breaker)*smoothstep(.7,1.5,d)*(1.-smoothstep(1.5,4.,d))*(.16+lace*.23)*smoothstep(-.19,.25,n.w+.64*f.z+.16);
    foam+=wake(p-vec2(mod(t*5.2+296.,2600.)-480.,-274.),g.w);
    foam+=wake(vec2(1.,-1.)*(vec2(690.-mod(t*4.1,2400.),525.)-p),g.w);
  }
  vec3 land=mix(sand*.68,sand,smoothstep(.05,.95,-d));
  land=mix(land,vec3(.285,.256,.214)+.22*g.y,stone*(1.-smoothstep(1.,4.,-d)));
  float trees=smoothstep(.92,2.6,-d+1.9*n.z+f.x+g.x);
  land=mix(land,mix(vec3(.102,.183,.092),vec3(.41,.428,.228),sat(.38+n.w+f.y)),trees);
  if(place>.5 && place<3.5){
    float marsh=smoothstep(.04,.74,-d+.49*f.w+.53*n.z);
    float mud=smoothstep(.15,.55,-d+.68*n.y+.37*f.y);
    vec3 reed=mix(vec3(.115,.21,.139),vec3(.39,.357,.236),sat(.29+1.25*n.x+.54*f.y));
    land=mix(vec3(.32,.288,.234),reed,marsh);
    land=mix(land,mix(vec3(.455,.432,.362),vec3(.195,.29,.198),mud),.43*(1.-smoothstep(2.,2.8,place)));
    land*=1.+.18*noiseAt(p/6.4).w*(1.-smoothstep(.4,3.,footprint));
  }
  if(place>.5 && place<1.5){
    vec4 tuft=noiseAt((p+f.xy*1.6)/vec2(12.,17.));
    tuft*=1.-smoothstep(.15,2.4,footprint);
    vec4 patchwork=noiseAt((p+113.*n.xy+13.*f.zw)/vec2(549.,383.));
    float lush=smoothstep(.12,1.12,-d+patchwork.z+.14*f.y);
    float dormant=smoothstep(-.17,.29,patchwork.x+.49*n.z+.17*g.z);
    vec3 canopyTone=mix(vec3(.148,.251,.139),vec3(.361,.352,.22),dormant);
    land=mix(land,canopyTone*(.92+.48*patchwork.w+.32*tuft.w),.63*lush);
    float resolvedTuft=1.-smoothstep(.17,1.8,footprint);
    float clump=tussocks(p,f)*resolvedTuft;
    float lee=tussocks(p+sun.xy*1.7,f)*resolvedTuft;
    float highWater=-d+.12*f.y+.09*tuft.w+.14*clump;
    float wrack=1.-smoothstep(.018,.056,abs(highWater-.13));
    float marshEdge=smoothstep(.04,.31,highWater);
    float reeds=smoothstep(-.19,.13,tuft.y+f.w+.67*n.x);
    vec3 stems=mix(vec3(.217,.25,.124),vec3(.398,.374,.219),reeds);
    stems*=.84+.71*tuft.w+.32*g.z;
    vec3 mud=mix(vec3(.202,.181,.144),vec3(.433,.397,.328),smoothstep(.0,.26,highWater));
    land=mix(mix(mud,stems,marshEdge),land,sat(smoothstep(.23,.89,highWater)+.44*smoothstep(.32,3.,footprint)));
    land*=1.-.25*wrack*(1.-smoothstep(.45,3.,footprint));
    water=mix(water,mud,.63*(1.-smoothstep(.04,.54,d)));
    float fringe=1.-smoothstep(.15,.83,abs(d));
    float shade=fringe*max(0.,lee-clump);
    land=mix(land,stems*(.79+.55*clump),fringe*clump)*(1.-.51*shade);
    water=mix(water,stems,clump*(1.-smoothstep(.0,.17,d)))*(1.-.46*shade);
  }
  if(place>1.5 && place<2.5){
    float oldBed=abs(p.x+.67*p.y+288.+162.*n.y+57.*sin(.011*p.y+2.*n.x));
    float gravel=1.-smoothstep(.15,1.32,-d+1.5*n.z+.37*f.w);
    gravel=max(gravel,.69*(1.-smoothstep(54.,141.,oldBed+62.*f.x)));
    vec2 wash=vec2(p.x+.34*p.y+108.*n.y+31.*n.x,p.y);
    vec4 driftLines=noiseAt((wash+6.*f.zw)/vec2(37.,312.));
    vec4 coarse=noiseAt((wash+4.5*g.xw)/vec2(11.,79.));
    float ridge=driftLines.z+.43*coarse.x*(1.-smoothstep(.4,2.,footprint));
    float litter=1.-smoothstep(.01,.069,abs(ridge-.12));
    vec3 dry=vec3(.726,.684,.579)*(1.+.47*ridge);
    vec3 pebbles=mix(vec3(.294,.284,.256),dry,smoothstep(.04,.64,-d+.34*ridge));
    pebbles*=1.-.26*litter*(1.-smoothstep(.15,.83,footprint));
    land=mix(land,pebbles,gravel);
  }
  if(place>2.5 && place<3.5){
    vec2 scrollPoint=bendFrame(p);
    float point=(1.-smoothstep(365.,435.,length(scrollPoint*vec2(.76,1.))))*smoothstep(165.,434.,scrollPoint.x)*smoothstep(.0,.4,n.x+.32*f.z+.18);
    float levee=smoothstep(-.05,.14,-d)*(1.-smoothstep(.25,1.02,-d));
    land=mix(land,vec3(.75,.672,.517),point*levee);
  }
  if(place>3.5){
    float rim=-d+.38*f.y+.14*g.z+1.45*n.w;
    float drainage=abs(n.y+.12*f.x+.025*g.w);
    float terrace=rim+6.*n.x+1.3*f.w+6.*n.z;
    float fan=smoothstep(.015,.115,drainage)*smoothstep(-52.,552.,-p.x+365.*n.w);
    float crust=smoothstep(.15,.43,rim)*(1.-smoothstep(2.,11.,terrace));
    float seam=abs(fract(.44*rim+.31*n.z)-.5);
    float apron=1.-smoothstep(5.,16.,terrace);
    land=mix(vec3(.396,.341,.235),vec3(.664,.565,.455),smoothstep(.4,2.,rim));
    land=mix(land,vec3(.924,.92,.865),crust*(.88+.12*sin(12.*rim)));
    land=mix(land,vec3(.39,.436,.447),apron*smoothstep(1.,6.,rim)*(.43+.56*n.z));
    vec4 minerals=noiseAt((p+27.*n.xy+f.zw*5.)/vec2(182.,351.));
    float salt=smoothstep(.5,4.,rim)*fan;
    land=mix(land,vec3(.76,.792,.784)+.12*minerals.w,salt);
    if(d<0. && footprint<3.){
      vec2 plate=p+79.*n.zw+8.1*f.zw+1.9*g.xy;
      float crack=saltCracks(plate/13.,.033+.045*footprint);
      float brackish=smoothstep(.12,1.,rim)*(1.-smoothstep(8.,17.,terrace));
      land*=1.-crack*.31*brackish*smoothstep(-.19,.25,minerals.x+f.z+.08)*(1.-smoothstep(.19,3.,footprint));
      land+=vec3(.09,.078,.061)*minerals.y*brackish;
    }
    land*=.98-.17*(1.-smoothstep(.01,.08,seam))*apron+.18*n.w;
  }
  if(place<.5){
    float wall=mole(p);
    vec2 joint=p-vec2(-418.,-186.);
    float station=dot(joint,normalize(vec2(86.,-10.)));
    float along=min(0.,dot(joint,normalize(vec2(218.,152.))))+max(0.,station);
    float gap=1.-smoothstep(.0,.032,abs(fract(along/8.5)-.5));
    float cobble=noiseAt(p/6.2).w;
    vec3 armor=vec3(.274,.268,.258)+.28*cobble;
    vec3 paving=vec3(.69,.66,.59)*(1.-.52*gap+.13*cobble);
    float coping=1.-smoothstep(.21,.57,abs(wall-3.4));
    paving+=vec3(.19)*coping;
    land=mix(land,mix(armor,paving,1.-smoothstep(3.6,4.1,wall)),1.-smoothstep(8.,11.,wall+2.7*cobble));
    float beacon=length(tip);
    float beaconShadow=line(tip,vec2(0.),-sun.xy*9.);
    land*=1.-.46*(1.-smoothstep(.7,1.8,beaconShadow));
    land=mix(land,vec3(.87,.86,.75),1.-smoothstep(1.65,2.25,beacon));
    land=mix(land,vec3(.71,.185,.092),1.-smoothstep(.62,1.32,beacon));
    trees*=smoothstep(9.,14.,wall);
  }
  float bare=cliff*smoothstep(.16,.53,ledgeHeight)*(1.-smoothstep(1.86,3.8,-d));
  float faceLight=sat(dot(reef.yz*2.-vec2(1.),vec2(.78,.62)));
  land=mix(land,vec3(.261,.249,.219)*(.57+.82*faceLight+.53*g.w),bare);
  trees*=1.-bare;
  vec4 climate=noiseAt(p/9820.+vec2(.132*place,.46));
  float climateWeight=smoothstep(530.,1750.,length(p));
  land*=1.+climateWeight*(.46*climate.y+.24*climate.z);
  vec4 leaf=noiseAt(p/vec2(23.,26.));
  vec4 sunward=noiseAt((p+vec2(.73,1.15))/vec2(23.,26.));
  float crown=smoothstep(-.19,.17,leaf.w+.32*g.y);
  float occlusion=smoothstep(-.13,.14,sunward.w+.32*g.y);
  float canopy=1.+(.39*crown-.44*occlusion+.22*leaf.z)*(1.-smoothstep(1.,8.,footprint));
  land*=1.+.15*g.w+.17*f.x+.16*n.y;
  if(place<.5){land*=mix(1.,canopy,max(trees,stone));}
  if(d<-.25 && place<3.5){
    vec4 tree=stand(p,n);
    float cover=woodland(place,-d,n,f)*(1.-bare);
    float visibleTree=1.-smoothstep(.41,2.4,footprint);
    float mask=cover*mix(.58,smoothstep(.06,.32,tree.x),visibleTree);
    vec3 crownNormal=normalize(vec3(2.*tree.yz-vec2(1.),.67));
    float diffuse=sat(dot(crownNormal,sun));
    vec3 foliage=mix(vec3(.065,.139,.085),vec3(.275,.366,.138),mix(.5,tree.w,visibleTree));
    float filtered=1.-smoothstep(.52,3.8,footprint);
    foliage*=mix(1.,.56+diffuse+.39*g.w,filtered);
    vec4 caster=stand(p+sun.xy*5.4,n);
    float shade=cover*visibleTree*smoothstep(.14,.41,caster.x-tree.x);
    land=mix(land,foliage,mask)* (1.-.41*shade);
  }
  // Compare occupied height with the sun ray at a footprint-sized step.
  // This includes bare banks, low reed beds and the tops of tree crowns.
  if(d<1.6){
    float strideM=clamp(footprint*2.,3.8,28.);
    vec2 lit=p+normalize(sun.xy)*strideM;
    vec4 litN=noiseAt(lit/2540.+noiseAt(lit/9256.).xy*.39);
    vec4 litF=noiseAt(lit/174.);
    float rise=-bed(lit,place,litN,litF);
    float wood=1.-smoothstep(3.,4.,place);
    float leafHeight=wood*mix(1.65,7.8,marine);
    float here=max(0.,-d)+leafHeight*smoothstep(.43,1.56,-d+.51*f.x)*(.83+f.w);
    float there=max(0.,rise)+leafHeight*smoothstep(.43,1.56,rise+.51*litF.x)*(.83+litF.w);
    float grade=(here-there)/strideM;
    float shadeAmount=smoothstep(.0,.54,-grade);
    land*=1.+.19*clamp(grade*2.,-.8,1.);
    land=mix(land,land*vec3(.54,.65,.76),shadeAmount);
    water*=1.-.31*shadeAmount*(1.-smoothstep(.0,1.6,d));
  }
  vec3 col=mix(land,mix(water,vec3(.98),sat(foam*.89)),smoothstep(-.05,.05,d));
  vec3 illumination=mix(vec3(1.05,1.021,.975),vec3(.743,.822,.922),cloud);
  col*=mix(illumination,vec3(1.),fresnel*smoothstep(.0,.35,d));
  // Lift midtones with a shoulder that retains bright surf and salt.
  float gain=mix(1.19,1.83,smoothstep(.0,1.,place)*(1.-smoothstep(3.,4.,place)));
  col=col*gain/(vec3(1.)+max(col,vec3(0.))*(gain-1.));
  float topView=roof*(1.-smoothstep(-.8,.14,d));
  occlusionWeight*=1.-topView;
  return mix(mix(col,sky,max(smoothstep(3500.,24000.,dist),1.-smoothstep(0.,.021,-ray.z))),bankColor,occlusionWeight);
}
`
