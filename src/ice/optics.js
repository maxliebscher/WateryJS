import {DoubleSide,ShaderMaterial} from 'three'
import {shaderPair} from '../offshore/dialect.js'

// The same displaced level clips the wet edge, lifts the water mesh and
// supplies the long-wave normal. Each impact emits a finite packet whose
// envelope travels at group speed. Phase travels faster through it.
const waves = `
fn icePacket(delta:vec2f,age:f32,k:f32,size:f32)->vec3f{
  if(age<=.0||age>3.){return vec3f(.0);}
  let r:f32=sqrt(dot(delta,delta)+.000096);
  let speed:f32=sqrt(9.81/k);
  let offset:f32=r-.022-.5*speed*age;
  let width:f32=.031+.036*age;
  let q:f32=offset/width;
  let phase:f32=k*(r-speed*age);
  let amp:f32=size*exp(-q*q-2.8*r-.55*age)*smoothstep(.0,.11,age)*(1.-smoothstep(2.,3.,age));
  let h:f32=amp*sin(phase);
  let slope:f32=amp*k*cos(phase)-h*(2.8+2.*q/width);
  return vec3f(h,delta*(slope/r));
}
fn iceLead(q:vec2f,clock:vec4f,strike:vec4f)->vec3f{
  let d:vec2f=q-strike.zw;
  let swell:f32=dot(q,vec2f(8.7,18.3))-clock.x*1.29;
  let chop:f32=dot(q,vec2f(-22.7,9.1))-clock.x*1.87;
  let zone:f32=1.-smoothstep(.48,1.33,length(d));
  let a:vec3f=.00058*vec3f(sin(swell),vec2f(8.7,18.3)*cos(swell));
  let b:vec3f=.00029*vec3f(sin(chop),vec2f(-22.7,9.1)*cos(chop));
  var impact:vec3f=vec3f(.0);
  if(zone>.0 && clock.z>.0 && (clock.z<3.15 || (clock.w>.0 && clock.w<3.))){
    // The displaced volume raises a short collar at the opening. The crest
    // travels out from the toe as the load settles, followed by a trough.
    let age:f32=clock.z;
    let axis:vec2f=vec2f(.79,1.08);
    let cell:vec2f=(d+vec2f(.024,.002))*axis;
    let reach:f32=sqrt(dot(cell,cell)+.000025);
    let skew:vec2f=cell*vec2f(76.,98.)+vec2f(1.7,-.9)*age;
    let r:f32=reach+.005*sin(skew.x)*sin(skew.y);
    let grad:vec2f=cell/reach+vec2f(.38*cos(skew.x)*sin(skew.y),.49*sin(skew.x)*cos(skew.y));
    let width:f32=.012+.021*age;
    let s:f32=(r-.029-.113*age)/width;
    let drive:f32=.0085*smoothstep(.018,.19,age)*(1.-smoothstep(.24,.69,age));
    let wash:f32=drive*exp(-s*s);
    let hollow:f32=.42*drive*exp(-.82*(s+1.54)*(s+1.54));
    let slope:f32=(1.64*(s+1.54)*hollow-2.*s*wash)/width;
    // Two sides of the sinking chip douse the edge at different times.
    // A smaller pulse follows where the tip catches the next shard.
    impact=vec3f(wash-hollow,axis*grad*slope)+
      icePacket(d+vec2f(.019,.032),age,58.,.0044)+
      icePacket(d+vec2f(.004,-.037),age-.074,68.,.0039)+
      icePacket(d-vec2f(.039,-.019),age-.17,94.,.0028)+
      icePacket(d+vec2f(.048,.019),clock.w,73.,.0042);
  }
  return vec3f(zone*(a.x+b.x+impact.x),a.yz+b.yz+impact.yz*zone);
}`
const lead = shaderPair(`
fn leadVertex(p:vec3f,clock:vec4f,strike:vec4f,style:vec4f)->vec3f{
  let h:f32=iceLead(p.xz,clock,strike).x*step(.0,style.w);
  return vec3f(p.x,p.y+h,p.z);
}`,waves)
const common = waves + `\n
fn iceSky(dir:vec3f,rough:f32)->vec3f{
  let d:vec3f=normalize(dir);
  let region:f32=dot(d,normalize(vec3f(.47,.42,-.8)));
  let cloud:f32=pow(max(0.,region),25.);
  let light:f32=pow(max(0.,region),185.-rough*130.);
  let horizon:f32=pow(1.-clamp(d.y,0.,1.),4.);
  let path:f32=pow(max(0.,dot(d,normalize(vec3f(-.025,.84,-.51)))),29.);
  let dark:f32=pow(max(0.,dot(d,normalize(vec3f(.155,.75,-.634)))),64.);
  return vec3f(.16,.27,.39)+vec3f(.18,.26,.34)*path-vec3f(.14,.225,.33)*dark+vec3f(.76,.9,1.08)*cloud+vec3f(9.3,8.35,7.86)*light*(1.-.78*rough)+vec3f(.33,.51,.73)*horizon;
}
fn shoeOcclusion(p:vec3f,foot:vec4f,dir:vec3f)->vec2f{
  let xz:vec2f=p.xz-foot.xy;
  let gap:f32=max(0.,foot.z-p.y+xz.x*foot.w);
  let away:vec2f=xz-vec2f(clamp(xz.x,-.094,.09),0.);
  let ao:f32=1.-smoothstep(.028,.113+gap,length(away*vec2f(1.,1.16)));
  let probe:vec2f=xz+dir.xz*max(.016,(gap+.037)/max(dir.y,.13));
  let reflection:f32=1.-smoothstep(.04,.087,length(probe-vec2f(clamp(probe.x,-.104,.094),.0)));
  return vec2f(ao*exp(-20.*gap),reflection);
}
`
const frozen = shaderPair(`
fn iceFacet(p:vec3f,n:vec3f,rest:vec4f,eye:vec3f,clock:vec4f,foot:vec4f,style:vec4f,strike:vec4f,TEX(grain),TEX(fault),TEX(air),TEX(cuts))->vec4f{
  let v:vec3f=normalize(eye-p);
  let seasonal:f32=1.-step(.0,style.w);
  let q:vec2f=rest.xy*mix(1.,.208,seasonal);
  let puddle:f32=seasonal*clamp(length(n)-1.,0.,1.);
  let blue:f32=style.y;
  let under:f32=1.-step(0.,eye.y);
  let m:f32=clamp(log2(max(.35,length(eye-p)*style.z*mix(1.,.208,seasonal))),0.,6.);
  let flake:vec4f=SAMPLE(grain,q*1.78,m*.61);
  let ridges:vec4f=SAMPLE(grain,q*6.37,m+.24);
  let fine:vec4f=SAMPLE(grain,q*17.84,m+1.6);
  let low:vec4f=SAMPLE(grain,q*.53+vec2f(.138,.75),0.);
  let granular:vec4f=SAMPLE(air,q*1.72,m+.05);
  let snowMask:f32=.32*flake.b+.31*low.b+.13*ridges.b+.055*fine.b+.055*(granular.a-.5)+.185*SAMPLE(grain,q*3.48+vec2f(.5),.12).b;
  let cover:f32=mix(1.,clamp(-rest.w,0.,1.),seasonal);
  let wet:f32=puddle*smoothstep(.22,.62,low.b*.7+.3*flake.b);
  let snow:f32=smoothstep(.625,.708,snowMask+.067*clamp(-q.x*2.,0.,1.)+.049*(granular.a-.5))*(1.-blue)*cover;
  let powder:f32=smoothstep(.564,.701,snowMask+.02*granular.a)*(.22+.78*ridges.b)*(1.-blue)*cover;
  let uv:vec2f=q+vec2f(.59,.46);
  let inside:f32=1.-smoothstep(.47,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  let stress:vec4f=SAMPLE(cuts,uv,m)*inside*(1.-seasonal);
  let dist:f32=length((q-strike.xy)*vec2f(.81,1.17));
  let advance:f32=smoothstep(-.012,.025,clock.y-dist*.78-stress.a*.28);
  let chip:f32=stress.b+advance*stress.g*(.03+.29*ridges.b);
  var slope:vec2f=(flake.xy-vec2f(.5))*.062+(ridges.xy-vec2f(.5))*.047+(fine.xy-vec2f(.5))*.031;
  slope=slope*(1.-.72*blue)+chip*(fine.xy-vec2f(.5))*.65;
  let norm:vec3f=normalize(n+vec3f(slope.x,0.,slope.y)*(1.-wet*.94));
  let r:vec3f=reflect(-v,norm);
  let occ:vec2f=shoeOcclusion(p,foot,r);
  let visible:f32=clamp(abs(dot(v,norm)),0.,1.);
  let fres:f32=.019+.981*pow(1.-visible,5.);
  let ray:vec3f=refract(-v,norm,.761);
  let thickness:f32=mix(style.x,max(.002,.106*rest.z),seasonal)*(1.+3.45*blue)*(.89+.27*low.b);
  let travel:vec2f=ray.xz/max(.39,abs(ray.y))*thickness;
  let rim:f32=smoothstep(.4,.8,rest.w);
  let sideSlope:f32=max(.01,abs(dot(n,v)));
  var filmHeight:f32=p.y;
  if(seasonal<.5&&blue<.5){filmHeight=filmHeight-iceLead(p.xz,clock,strike).x;}
  let wetEdge:f32=1.-smoothstep(-.0015,.0011,filmHeight);
  if(rim>.5){
    // Sample along the fractured wall and down through the ice. A top
    // projection alone extrudes one vertical streak per texel.
    let seam:vec2f=vec2f(dot(q,vec2f(.83,.57)),rest.z*.0067+dot(q,vec2f(-.23,.26)));
    let striations:vec4f=SAMPLE(grain,seam*12.7,m+.46);
    let vein:f32=SAMPLE(air,seam*4.18,m+.25).r;
    let rimLight:f32=smoothstep(.64,.99,abs(rest.z)+.37*(striations.b-.5));
    let fresh:f32=step(1.5,rest.w)*advance;
    let splinter:f32=smoothstep(.51,.76,striations.b*.58+ridges.b*.27+fine.a*.15);
    let frost:f32=.04+.37*pow(striations.b,2.)+.11*ridges.b+.23*vein+.35*splinter*fresh;
    let scatter:f32=(1.-sideSlope)*.16+.056+frost*(.22+1.55*rimLight);
    let shine:f32=(.024+.33*fres)*(.22+.89*striations.a);
    let crystal:vec3f=vec3f(.37,.60,.83)*scatter+iceSky(r,.23)*shine+
      vec3f(.56,.74,.85)*fresh*splinter*(.24+.66*rimLight);
    let line:f32=exp(-1160.*abs(filmHeight))*(.21+.46*striations.r);
    return vec4f((crystal*(1.-.51*wetEdge)+line*vec3f(.32,.44,.55))*(1.-.71*occ.x),1.);
  }
  let wobble:vec2f=.0025*(ridges.xy-vec2f(.5))+.003*(flake.rg-vec2f(.5));
  let lensA:vec4f=SAMPLE(air,(q+.18*travel)*1.72,m+.04);
  let lensB:vec4f=SAMPLE(air,(q+.63*travel)*1.32+vec2f(.42,.17),m+.17);
  let lensC:vec4f=SAMPLE(air,(q+.89*travel)*.95+vec2f(.28,.64),m+.32);
  let trapped:vec2f=lensA.rg+.64*lensB.rg+.43*lensC.rg;
  let irregular:vec2f=.0057*(low.xy-vec2f(.5))+.009*(flake.rg-vec2f(.5))+.004*(ridges.rg-vec2f(.5));
  let nearFault:vec2f=iceCut(q+wobble*.46+blue*irregular+(.00045+.001*blue)*(fine.rg-vec2f(.5)),travel,mix(vec2f(.16,.031),vec2f(.55,.43),blue),.48,mix(1.16,.55,blue),m,TEXARG(fault));
  let farFault:vec2f=iceCut(q+wobble*.53,travel,vec2f(.35,.91),.31,.91,m,TEXARG(fault));
  let haze:f32=clamp(.46*low.b+.30*flake.b+.155*ridges.b+.14*fine.b+.091*(granular.a-.5),0.,1.);
  let cloud:f32=mix(.137+.51*pow(haze,2.4),.123+.16*pow(haze,2.4),blue);
  let bottom:vec4f=SAMPLE(grain,(q+travel+ray.xz*.61)*.79,m);
  let scatter:vec3f=mix(vec3f(.037,.058,.081),vec3f(.015,.028,.064),blue);
  let milky:vec3f=mix(vec3f(.132,.169,.212),vec3f(.045,.074,.129),blue);
  let bed:vec3f=vec3f(.105,.092,.063)*(.24+.76*bottom.b)*smoothstep(.34,.85,low.b);
  var col:vec3f=scatter*(.25+.75*low.b)+cloud*milky+bed*(1.-.76*blue);
  let clouds:f32=smoothstep(.26,.64,low.b*.46+flake.b*.48+ridges.b*.06);
  // A thin polished lip, with light diffusing farther down the fracture.
  // Large patches of clear ice separate the broken, air-rich pockets.
  let split:f32=(nearFault.x+farFault.x*.50)*(.13+.87*clouds)*(.13+.69*blue+.24*seasonal);
  let lightLeak:f32=(nearFault.y+.41*farFault.y)*(.24+.76*clouds);
  let breath:f32=smoothstep(.35,.68,.34*flake.b+.44*ridges.b+.22*fine.b);
  col=col+vec3f(.46,.69,1.)*split*(.42+.82*breath)
    +vec3f(.37,.63,1.)*(.018+.12*blue+.064*seasonal)*lightLeak*(.51+.82*ridges.b);
  let scuff:f32=granular.b*(.107-.051*blue)*(.26+.97*clouds);
  let dustAir:f32=smoothstep(.83,1.,granular.a)*(.33+.67*breath)*(.011+.035*blue);
  // A buried fissure has a cool shadow on its far side.
  if(blue>.0){
    let behind:vec4f=SAMPLE(fault,(q+travel*.51)*.55+vec2f(.55,.43),max(.0,m-.8));
    let shade:f32=blue*(1.-smoothstep(.07,.26,behind.r))*behind.a*(1.-breath);
    col=col*(1.-.52*shade);
  }
  col=col*(1.-(.25-.18*blue)*trapped.y)+vec3f(.59,.79,1.)*(trapped.x*(.40-.32*blue)+scuff+dustAir);
  let gloss:vec3f=iceSky(r,.16+powder*.7);
  let shine:f32=(.45+.8*ridges.r)*(1.-.87*occ.y)*(1.-.63*blue);
  col=mix(col,gloss*shine,clamp(fres+.016*(.55+fine.b),0.,.99));
  let dust:vec3f=vec3f(.63,.78,1.05)*(.61+fine.r*.47+granular.a*.35);
  col=mix(col,dust,clamp(.37*powder+snow,0.,1.));
  // The loaded lip reflects before the fracture opens. The mesh itself
  // reveals the dark liquid as the broken sheet separates.
  let crush:f32=advance*stress.r;
  col=mix(col,vec3f(.01,.031,.053),crush*(.49+.38*ridges.b));
  col=col+vec3f(.4,.69,.97)*advance*stress.g*(.07+.28*breath*breath);
  col=col+vec3f(.75,.87,1.)*chip*(.23+granular.a*1.07);
  col=col*(1.-.77*occ.x)*(1.-.18*occ.y);
  if(seasonal>.5) {
    // Drift accumulates in the lee of exposed ice. Grade the drifting
    // powder in the same frame as the ice and stop it at the thaw front.
    let wind:vec2f=vec2f(q.x+.34*q.y,q.y-.34*q.x)+.046*(low.rg-vec2f(.5));
    let sastrugi:vec4f=SAMPLE(grain,wind*vec2f(1.48,5.5),m+.39);
    let grit:vec4f=SAMPLE(grain,wind*vec2f(22.,31.),m+1.05);
    let drift:f32=clamp(cover*.51+.28*(ridges.b-.5)+.63*(low.b-.5)+.14*(fine.b-.5)+.48*(sastrugi.b-.5)+.13*(grit.b-.5),0.,1.);
    let frost:f32=smoothstep(.01,.65,rest.z);
    let coat:f32=smoothstep(.13,.74,drift)*smoothstep(.0,.27,cover);
    let textureLight:f32=clamp(.82+.53*(sastrugi.y-.5)+.34*(grit.r-.5)+.15*(granular.a-.5),.36,1.31);
    let seam:f32=(1.-smoothstep(.012,.19,rest.z))*smoothstep(.0,.035,rest.z);
    col=mix(col*vec3f(.51,.68,.88),vec3f(.008,.028,.052),powder*.45)*(.79+.39*frost)+vec3f(.013,.029,.039)*frost;
    col=mix(col,dust*textureLight,coat);
    col=mix(col,gloss*(.105+fres),wet*.88);
    col=mix(vec3f(.022,.048,.069),col,smoothstep(.0,.051,rest.z));
    let bones:f32=1.-smoothstep(.055,.175,abs(rest.z-.113-.09*(sastrugi.b-.5)));
    col=col+vec3f(.49,.74,.91)*seam*(.03+.31*breath+.23*trapped.x+.28*bones*grit.y);
    col=col+vec3f(.4,.61,.8)*split*(1.-coat)*(.17+.84*breath);
  }
  if(seasonal<.5&&under<.5){
    let stain:f32=1.-smoothstep(-.001,.0024,filmHeight);
    let contact:f32=exp(-820.*abs(filmHeight))*smoothstep(.01,.12,clock.z);
    col=mix(col,col*vec3f(.46,.59,.63)+.079*iceSky(r,.03),stain);
    col=col+vec3f(.13,.21,.23)*contact*(.28+fine.y);
  }
  if(under>.5) {
    col=col*vec3f(.58,.8,.93)+vec3f(.13,.25,.3)*(1.-powder)*(1.-.82*occ.x);
  }
  return vec4f(max(col,vec3f(.0)),1.);
}`,common+`
fn iceCut(q:vec2f,ray:vec2f,offset:vec2f,depth:f32,zoom:f32,lod:f32,TEX(field))->vec2f{
  var glow:vec2f=vec2f(.0);
  let lengthUV:f32=length(ray)*depth*zoom;
  let lod0:f32=clamp(lod-1.6,.0,2.);
  for(var i:i32=0;i<5;i=i+1){
    let h:f32=f32(i)*.23;
    let plane:vec4f=SAMPLE(field,(q+ray*(depth*h))*zoom+offset,lod0);
    let g:vec2f=plane.gb*2.-vec2f(1.);
    let width:f32=.00051+.00062*plane.a+lengthUV*(.018+.099*h);
    let sdf:f32=plane.r*plane.r*.043;
    let projection:f32=abs(dot(ray*zoom*depth,g));
    let core:f32=1.-smoothstep(.0,width+(.185+.10*h)*projection,sdf);
    let halo:f32=exp(-sdf/(.005+.35*projection));
    let sun:f32=abs(dot(g,vec2f(.53,.85)));
    let lip:f32=1.-smoothstep(.0001,.0011+.00065*lod,sdf);
    let bright:f32=exp(-h*3.42)*(.68*core+.61*lip)*(.34+.66*sun);
    glow=glow+vec2f(bright,halo*(1.-.74*h)*.34)*plane.a*plane.a;
  }
  return glow;
}`)

const liquid = shaderPair(`
fn iceWater(p:vec3f,eye:vec3f,clock:vec4f,foot:vec4f,style:vec4f,strike:vec4f,TEX(grain))->vec4f{
  let t:f32=clock.x;
  let v:vec3f=normalize(eye-p);
  let q:vec2f=p.xz*mix(.79,1.,step(.0,style.w));
  let a:vec2f=SAMPLE(grain,q*vec2f(.43,.88)+vec2f(.012,.009)*t,.65).rg-vec2f(.5);
  let b:vec2f=SAMPLE(grain,q*vec2f(.91,2.14)+vec2f(-.014,.016)*t,1.1).rg-vec2f(.5);
  let c:vec2f=SAMPLE(grain,q*vec2f(2.5,4.35)-vec2f(.016,.043)*t,1.84).rg-vec2f(.5);
  let d:vec2f=q-strike.zw;
  let radius:f32=max(.0001,length(d));
  let field:vec3f=iceLead(q,clock,strike);
  let ripples:f32=smoothstep(.028,.22,radius);
  let wind:vec2f=vec2f(dot(q,vec2f(.62,.44)),dot(q,vec2f(-.44,.62)));
  let cap:vec2f=SAMPLE(grain,wind*vec2f(1.7,5.4)+vec2f(.058,-.126)*t,1.15).rg-vec2f(.5);
  let grainSlope:vec2f=(a*.19+b*.106+c*.072+cap*.069)*(.33+.67*ripples);
  let churn:f32=smoothstep(.04,.27,clock.z)*(1.-smoothstep(.42,1.27,clock.z))*(1.-smoothstep(.054,.145,radius));
  let slope:vec2f=grainSlope+churn*(.089*c+.14*cap)-field.yz;
  let wake:f32=abs(field.x)*19.+max(.0,dot(field.yz,d)/radius);
  let norm:vec3f=normalize(vec3f(slope.x,1.,slope.y));
  let r:vec3f=reflect(-v,norm);
  let occ:vec2f=shoeOcclusion(p,foot,r);
  let fres:f32=.021+.979*pow(1.-clamp(abs(dot(v,norm)),0.,1.),5.);
  let base:vec3f=vec3f(.009,.025,.043)*(.78+.36*a.y);
  let sky:vec3f=iceSky(r,.07)*(1.-.92*occ.y);
  let lip:vec2f=q-foot.xy-vec2f(clamp(q.x-foot.x,-.093,.092),0.);
  let gap:f32=length(lip)-.057;
  let wet:f32=smoothstep(-.004,.012,p.y-foot.z-(q.x-foot.x)*foot.w);
  let waterline:f32=exp(-122.*abs(gap+.002*cap.x))*wet;
  let lace:vec4f=SAMPLE(grain,q*vec2f(13.,18.)-d*min(.81,max(.0,clock.z))*4.+.075*b,1.45);
  let beads:f32=smoothstep(.54,.78,lace.b*.86+lace.a*.14)*smoothstep(.33,.63,.5+cap.y);
  let air:f32=churn*beads*clamp(.08+65.*abs(field.x)+.62*waterline,.0,.78);
  let opacity:f32=clamp(.68+.28*smoothstep(.01,.19,radius)+.26*air,.0,.98);
  let scatter:vec3f=base+sky*(.024+fres)+vec3f(.14,.17,.19)*(max(.0,wake)*.72+waterline*.66)*(1.-.54*occ.y)
    +vec3f(.46,.65,.79)*(air+.31*waterline*(.22+lace.r));
  if(eye.y<0.) {
    let opening:f32=smoothstep(.58,.76,-dot(v,norm));
    let skylight:vec3f=vec3f(.46,.67,.87)*(1.-.75*occ.x)*(1.-.45*air);
    return vec4f(mix(vec3f(.011,.047,.068),skylight,opening)+air*vec3f(.26,.39,.45),.96);
  }
  return vec4f(scatter*(1.-.55*occ.x),opacity);
}`,common)

export async function makeIceMaterials(gpu,u) {
  const materials={}
  const tsl=gpu?await import('three/tsl'):null
  const Node=gpu?(await import('three/webgpu')).NodeMaterial:null
  for(const [name,shader] of Object.entries({frozen,liquid})){
    const ice=name==='frozen'
    const uniforms=['eye','clock','foot','style','strike'], maps=ice?['grain','fault','air','cuts']:['grain']
    let material
    if(gpu){
      const {attribute,varying,positionGeometry,uniform,texture,sampler,wgslFn}=tsl
      material=new Node()
      if(!ice)material.positionNode=wgslFn(lead.wgsl)(positionGeometry,uniform(u.clock.value),uniform(u.strike.value),uniform(u.style.value))
      const args=[varying(ice?positionGeometry:material.positionNode)]
      if(ice)args.push(varying(attribute('normal','vec3')),varying(attribute('iceRest','vec4')))
      for(const key of uniforms)args.push(uniform(u[key].value))
      for(const key of maps){const tex=texture(u[key].value);args.push(tex,sampler(tex))}
      material.fragmentNode=wgslFn(shader.wgsl)(...args)
      material.fog=false
      material.lights=false
    } else {
      const both='varying vec3 iceWorld;'+(ice?'varying vec4 rest; varying vec3 iceNormal;':'')
      material=new ShaderMaterial({
        uniforms:u,
        vertexShader:both+(ice?'attribute vec4 iceRest;':'uniform vec4 clock,strike,style;\n'+lead.glsl)+'void main(){'+
          (ice?'iceWorld=position;rest=iceRest;iceNormal=normal;':'iceWorld=leadVertex(position,clock,strike,style);')+
          'gl_Position=projectionMatrix*modelViewMatrix*vec4(iceWorld,1.);}',
        fragmentShader:both+'uniform vec3 eye;uniform vec4 clock,foot,style,strike;uniform sampler2D '+maps.join(',')+';\n'+shader.glsl+
          '\nvoid main(){gl_FragColor='+(ice?'iceFacet(iceWorld,iceNormal,rest,':'iceWater(iceWorld,')+
          [...uniforms,...maps].join(',')+');\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
      })
    }
    material.name='Lake ice · '+name
    material.side=DoubleSide
    if(!ice){material.transparent=true;material.depthWrite=false;material.forceSinglePass=true}
    materials[name]=material
  }
  return materials
}
