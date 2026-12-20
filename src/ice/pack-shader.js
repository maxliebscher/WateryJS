// What pack ice adds to the open sea, in the dialect shared by both backends:
// waves die inside the ice, floes cut the surface, their blue feet and their
// mirror images show in the leads, and the water between them freezes over.
export const packSurfaceKeys=['packEdge','packState']
export const packShadeKeys=['packRect']

export const packSwell=`
fn packIn(p:vec2f,edge:vec4f)->f32{
  let s:f32=dot(p,vec2f(-edge.y,edge.x));
  return dot(p,edge.xy)-edge.z+edge.w*(.6*sin(s*.041+.7)+.3*sin(s*.097+2.1)+.14*sin(s*.23+4.));
}
// Long swell runs far into the ice, wind sea a few metres, ripples not at all.
fn packDamp(p:vec2f,edge:vec4f,state:vec4f)->vec3f{
  let inside:f32=packIn(p,edge);
  let d:f32=max(.0,inside);
  let solid:f32=smoothstep(.35,.95,state.x);
  let low:f32=state.w*(1.-.72*solid);
  let bond:f32=solid*smoothstep(-20.,.0,inside);
  let free:vec3f=vec3f(low+(1.-low)*exp(-d/(70.-32.*solid)),.02+.98*exp(-d/9.),.02+.98*exp(-d/4.));
  return free*(vec3f(1.)-vec3f(.79,.94,.98)*bond);
}`

export const packShade=`
fn packAt(p:vec2f,lod:f32,rect:vec4f,TEX(packMap))->vec4f{
  let a:vec4f=SAMPLE(packMap,(p-rect.xy)*rect.zw+vec2f(.5),lod);
  return vec4f(a.x*8.-5.,a.y*4.,a.z,a.w);
}
fn packHash(p:vec2f)->vec2f{
  let q:vec2f=vec2f(dot(p,vec2f(127.1,311.7)),dot(p,vec2f(269.5,183.3)));
  return fract(sin(q)*43758.5453);
}
// Distance to the nearest and to the second cell wall, and a cell number.
fn packCells(p:vec2f)->vec3f{
  let base:vec2f=floor(p);
  var near:f32=9.;
  var next:f32=9.;
  var id:f32=.0;
  for(var j:i32=-1;j<2;j=j+1){for(var i:i32=-1;i<2;i=i+1){
    let cell:vec2f=base+vec2f(f32(i),f32(j));
    let h:vec2f=packHash(cell);
    let d:f32=length(cell+.15+.7*h-p);
    if(d<near){next=near;near=d;id=h.x;}
    else if(d<next){next=d;}
  }}
  return vec3f(near,next-near,id);
}`

// Runs first in the pixel function. A pixel of water over a floe is either
// inside the solid, then it goes, or it is swash on a low rim, then it stays.
export const packCut=`
  let packUv:vec2f=abs((labelXZ-packRect.xy)*packRect.zw);
  let packFar:f32=step(.5,max(packUv.x,packUv.y));
  let damp:vec3f=packDamp(labelXZ,packEdge,packState);
  let packDeep:f32=packIn(labelXZ,packEdge);
  let packFoot:vec2f=fwidth(labelXZ);
  let packLod:f32=log2(max(1.,max(packFoot.x,packFoot.y)*abs(packRect.z)*2048.));
  let floe:vec4f=packAt(labelXZ,packLod,packRect,TEXARG(packMap));
  if(packFar<.5 && floe.x>1.9){discard;}`

// Seen from below, daylight falls through the leads and little through new ice.
export const packGlow=`
    let closed:f32=smoothstep(.78,1.,packState.x)*smoothstep(-12.,3.,packDeep);
    let skylight:vec3f=volume.rgb*vec3f(2.4,2.8,2.65)*(.75+.5*film.b)*(1.-.72*closed);
    // At depth the lead is brightest through open water, then cools as the
    // line of sight approaches a thick keel. Fine frazil diffuses daylight.
    let rimShade:f32=smoothstep(-1.5,.27,floe.x)*smoothstep(.2,1.2,floe.y);
    let scatter:f32=(.66+.48*film.b+.16*wisps.b)*(1.-.59*rimShade);
    inside=inside*(1.-.42*rimShade)+skylight*scatter*smoothstep(-30.,4.,packDeep);`
export const packTint=`
  var glaze:f32=.0;
  let plainSea:vec3f=foam;
  if(packDeep>-22.){
    let amb:vec3f=horizon.rgb*vec3f(.14,.34,.30)+zenith.rgb*vec3f(.8,.95,.95);
    let key:vec3f=light.rgb*sun.w;
    let sunUp:f32=max(.0,sun.y);
    let flatLight:vec3f=amb+key*(.35*sunUp+.65*sunUp*face);
    // Sides of the floes mirrored in the calm water.
    let toward:vec2f=mirror.xz;
    var image:f32=.0;
    var shade:f32=.0;
    var reach:f32=.28;
    for(var i:i32=0;i<5;i=i+1){
      let q:vec4f=packAt(labelXZ+toward*reach,packLod,packRect,TEXARG(packMap));
      image=max(image,smoothstep(-.15,.2,q.x)*(1.-smoothstep(.75,1.25,mirror.y*reach/max(.05,packState.z))));
      reach=reach*2.1;
    }
    // Low sun: the rim throws its shadow over the lead.
    let slant:vec2f=sun.xz/max(.17,sun.y)*packState.z;
    // Small pieces throw none worth the name.
    var away:f32=.3;
    for(var i:i32=0;i<3;i=i+1){
      let q:vec4f=packAt(labelXZ+slant*away,packLod,packRect,TEXARG(packMap));
      shade=max(shade,(1.1-.67*away)*smoothstep(-.4,.4,q.x)*smoothstep(.6,.9,q.y));
      away=away+.3;
    }
    // Trace in the floes' metre-scale rest chart, independent of screen
    // borders. The outer shoulder starts below a small wet undercut.
    let into:vec3f=refract(ray,normalize(mix(vec3f(.0,1.,.0),normal,.74)),.75);
    let lean:vec2f=into.xz/max(.41,-into.y);
    var seen:f32=.0;
    var meanDepth:f32=.0;
    var depth:f32=.075;
    for(var i:i32=0;i<8;i=i+1){
      let q:vec4f=packAt(labelXZ+lean*depth,packLod,packRect,TEXARG(packMap));
      let solid:f32=smoothstep(.55,.78,q.y);
      let ratio:f32=depth/max(.08,q.y);
      let ledge:f32=2.*q.z*smoothstep(.03,.34,ratio)*(1.-smoothstep(.51,.91,ratio));
      let blur:f32=.065+.40*pitch+.124*depth;
      // Small brash has no deep shoulder. Its contact ellipse only
      // supplies a short, faint submerged lip, never a second bright disc.
      let disk:f32=smoothstep(.35,.44,q.y)*(1.-smoothstep(.47,.55,q.y));
      let reach:f32=mix((.043+.52*disk)*(1.-smoothstep(.11,.23,depth)),1.-smoothstep(.55,1.,ratio),solid);
      let hit:f32=smoothstep(-blur,blur,q.x+ledge)*(1.-seen)*reach;
      meanDepth=meanDepth+hit*depth;
      seen=seen+hit;
      depth=depth*1.45+.075;
    }
    let h:f32=meanDepth/max(.0001,seen);
    let shelf:vec2f=labelXZ+lean*h;
    let ridge:vec4f=SAMPLE(grain,shelf*vec2f(.041,.062)+vec2f(.13,.21),max(.0,log2(max(.001,pitch*15.))));
    let cut:vec2f=shelf+vec2f(.18,-.34)*h+.17*(ridge.xy-vec2f(.5));
    let veins:vec4f=SAMPLE(grain,cut*vec2f(.21,.105),max(.0,log2(max(.001,pitch*48.))));
    let path:f32=h*(.83+sqrt(1.+dot(lean,lean)));
    let through:vec3f=exp(-vec3f(1.05,.37,.191)*path*volume.w);
    let deep:f32=smoothstep(.06,1.42,h+.42*(ridge.b-.5)+.19*(veins.b-.5));
    let core:vec3f=mix(vec3f(.145,.434,.636),vec3f(.012,.108,.26),deep);
    let rimLight:f32=.76+.65*(ridge.b-.5)+.53*(veins.b-.5)+.31*(film.b-.5);
    let notch:f32=smoothstep(-.44,.14,floe.x)*smoothstep(.56,.85,floe.y);
    let contact:f32=smoothstep(-.24,.0,floe.x)*(1.-smoothstep(.0,.13,floe.x))*(1.-smoothstep(.55,.76,floe.y));
    let foot:vec3f=core*rimLight*(1.-.49*notch)*(.21+dot(flatLight,vec3f(.35,.4,.25)));
    // Wavelets facing the light carry it into the water, the others stay dark.
    let chop:f32=clamp(.5+2.6*dot(normal.xz,sun.xz)+.9*(film.b-.5),.0,1.);
    let deepBlue:vec3f=volume.rgb*mix(vec3f(.24,.58,.96),vec3f(.62,1.35,1.75),chop)*(.55+.45*diffuse);
    let calmSea:f32=smoothstep(-8.,14.,packDeep);
    var body:vec3f=mix(underwater,deepBlue,calmSea);
    body=mix(body,foot,through*seen)*(1.-.45*shade*(1.-.5*seen))*(1.-.39*contact);
    let iceWall:vec3f=vec3f(.38,.57,.67)*(.08+dot(flatLight,vec3f(.35,.4,.25)));
    // Only the water towards the sun carries the warm sky, the rest its blue.
    let sunward:f32=smoothstep(.80,.995,dot(normalize(toward+vec2f(.00001,.0)),normalize(sun.xz+vec2f(.00001,.0))))*(1.-smoothstep(.16,.5,mirror.y));
    let cool:vec3f=dot(reflected,vec3f(.3,.45,.25))*vec3f(.47,.76,.96);
    let sheen:vec3f=mix(cool,reflected,sunward);
    var top:vec3f=sheen+light.rgb*(specular*visibility*direct*mix(.12,1.,sunward))*(1.-image)*(1.-shade);
    top=mix(top,iceWall,image*.92);
    foam=mix(mix(body,top,clamp(fresnel,.0,1.)),bubbles,air);

    // The surface freezes: first a dull skin of grease ice near the rims and in
    // narrow leads, then thin dark ice, then grey, at last snow.
    let blot:vec4f=SAMPLE(grain,labelXZ*.011+vec2f(.31,.17),max(.0,log2(pitch*2.8)));
    let fine:vec4f=SAMPLE(grain,labelXZ*vec2f(.21,.083),max(.0,log2(max(.001,pitch*54.))));
    let late:f32=.16+.34*smoothstep(.30,.70,blot.b)+.26*smoothstep(.3,4.6,-floe.x);
    var grown:f32=clamp((packState.x-late)/(1.-late),.0,1.)*smoothstep(-3.-9.*packState.x,3.,packDeep+6.*(blot.r-.5));
    // Thawing ice breaks into plates along new cracks that keep widening.
    let retreat:f32=packState.y*(1.-packState.x);
    if(retreat>.0){
      let cells:vec3f=packCells(labelXZ*.21+(fine.xy-vec2f(.5))*.16);
      let width:f32=retreat*(.34+.9*cells.z);
      let plates:f32=smoothstep(width,width+.03+.5*pitch,cells.y+.0001);
      grown=grown*mix(1.,plates,smoothstep(.0,.052,width));
    }
    // Grease ice damps the surface first. Young nilas still transmits
    // the keel and water below. Only a consolidated, frosted sheet hides it.
    glaze=smoothstep(.0,.18,grown);
    let finger:f32=smoothstep(.31,.67,blot.g+.24*(fine.r-.5));
    let cloud:f32=.62*blot.b+.27*fine.b+.11*finger;
    let edgeCold:f32=smoothstep(-.46,.09,floe.x)*smoothstep(.57,.87,floe.y);
    let solidIce:f32=smoothstep(.80,1.,grown+.13*(cloud-.5)-.067*edgeCold);
    let snowCover:f32=smoothstep(.91,1.05,grown+.21*(cloud-.5)-.089*edgeCold);
    let grease:f32=smoothstep(.0,.13,grown)*(1.-smoothstep(.16,.42,grown));
    let frostPath:f32=(grown*(.04+.19*cloud)+.10*grease+1.21*solidIce*solidIce)/max(.6,-into.y);
    let glass:vec3f=exp(-vec3f(1.46,1.03,.82)*frostPath);
    let scattered:vec3f=flatLight*mix(vec3f(.081,.16,.28),vec3f(.43,.58,.75),solidIce)*(.49+.94*cloud);
    let layer:vec3f=mix(scattered,body,glass);
    let reflectance:f32=clamp(fresnel*(1.-.44*solidIce-.22*grease),.0,1.);
    let skin:vec3f=mix(layer,top,reflectance);
    let snow:vec3f=flatLight*vec3f(.74,.82,.95)*(.69+.40*blot.b+.21*fine.b);
    let crust:vec3f=mix(skin,snow,snowCover)*(1.-shade*.33*solidIce);
    // Thin wet seams under the rubble stay darker than consolidated snow.
    let press:f32=smoothstep(-.16,.22,floe.x+.26*(fine.b-.5))*(1.-smoothstep(.21,.40,floe.y));
    foam=mix(foam,crust*(1.-press*.31*smoothstep(.22,.65,grown)),glaze);

    // White water where the swell laps at a rim or runs over it.
    let lap:f32=smoothstep(.19,.75,damp.x*.55+damp.y)*(1.-glaze);
    // What ran up the rim drains back in ragged patches.
    let strand:vec4f=SAMPLE(grain,labelXZ*.17+vec2f(.013,-.021)*time.x,max(.0,log2(max(.001,pitch*44.))));
    let run:f32=smoothstep(.42,.64,strand.b*.7+strand.a*.3);
    let torn:f32=smoothstep(.30,.78,film.b*.6+wisps.b*.6+.10*film.a);
    // Small pieces duck under instead: hardly any foam.
    let laceEdge:f32=smoothstep(-.39,.14,floe.x+.26*(strand.b-.5));
    let wash:f32=clamp(laceEdge*torn*(.18+.85*run)+smoothstep(.05,.46,floe.x)*(.12+.46*run)+.27*run*smoothstep(-.71,.0,floe.x),.0,1.)*lap*mix(.16,1.,smoothstep(.6,.9,floe.y));
    let milk:vec3f=dot(bubbles,vec3f(.3,.5,.2))*vec3f(.97,1.01,1.07);
    foam=mix(foam,milk,wash*(1.-packFar));
    // Beyond the modelled floes the map alone carries the pattern.
    let plain:vec3f=flatLight*vec3f(.80,.87,.94)*(.86+.18*blot.b+.10*floe.z);
    foam=mix(foam,plain,packFar*smoothstep(-.2,.2,floe.x)*smoothstep(-1.,3.,packDeep));
    // The map ends a little way out: hand over to the open sea before that.
    foam=mix(plainSea,foam,smoothstep(-22.,-13.,packDeep));
  }`
