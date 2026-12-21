// Both beaches shade the same moving residue. The three lobes come
// from the already filtered material charts, in decreasing size order.
export const washLaceGLSL = /* glsl */`
float washLace(vec3 s,float stock,float fp){
  float trace=smoothstep(.009,.058,stock)*(1.-smoothstep(.19,.62,stock));
  float span=smoothstep(.48,.69,.57*s.x+.43*s.z+.26*stock);
  float thread=abs((s.y-.5)+.46*(s.z-.5)+.27*(s.x-.5));
  float width=.013+.048*span+.046*min(.52,stock);
  float aa=.025+min(.16,fp*3.1);
  float strand=1.-smoothstep(width-aa,width+aa,thread);
  return .88*trace*span*strand*(1.-smoothstep(.018,.062,fp));
}
`
