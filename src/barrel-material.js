import {BackSide,MeshBasicNodeMaterial} from 'three/webgpu'
import {Fn,If,Loop,Break,float,vec3,texture3D,mix,cameraPosition,positionWorld,
  reflect,refract,mx_noise_float as noise} from 'three/tsl'

// World axes are propagation, elevation above the cache floor, and crest.
export function waterMaterial(map,film,r,clock,lateral){
  const mat=new MeshBasicNodeMaterial({side:BackSide})
  const step=(film?.24:.42)/r
  const size=vec3(20,8,12)
  const sample=p=>texture3D(map,p.add(vec3(10,0,0)).div(size).clamp(1.6/(8*r),1-1.6/(8*r))).level(0)
  const sky=dir=>{
    const tint=mix(vec3(.79,.9,1),vec3(.065,.31,.64),dir.y.smoothstep(0,.52))
    const cirrus=noise(dir.mul(vec3(3,29,6))).smoothstep(.15,.64)
    return mix(tint,vec3(.93,.98,1),cirrus.mul(.46))
  }
  mat.colorNode=Fn(()=>{
    const ray=positionWorld.sub(cameraPosition).normalize().toVar()
    const p=cameraPosition.toVar()
    const alpha=float(0).toVar(),scatter=vec3(0).toVar()
    const found=float(0).toVar(),prev=float(0).toVar()
    const distance=positionWorld.sub(cameraPosition).length().toVar()
    Loop(Math.ceil(25/step),({i})=>{
      If(float(i).mul(step).greaterThan(distance),()=>{Break()})
      const s=sample(p).toVar()
      const a=s.b.mul(step*2.35).min(.95).mul(alpha.oneMinus()).toVar()
      If(s.b.greaterThan(.025),()=>{
        const detail=p.x.mul(41).add(p.z.mul(33)).add(s.g.mul(8)).add(p.y.mul(6).sin()).sin().mul(p.y.mul(51).add(s.g).sin())
        a.mulAssign(detail.mul(.67).add(.9).clamp(.24,1.35))
      })
      const sun=ray.dot(vec3(-.6,.65,.46)).max(0).pow(6)
      const lit=mix(vec3(.37,.6,.81),vec3(1,.99,.96),s.a).add(sun.mul(.42))
      scatter.addAssign(lit.mul(a))
      alpha.addAssign(a)
      If(s.r.greaterThan(.193),()=>{
        p.subAssign(ray.mul(s.r.sub(.193).div(s.r.sub(prev).max(.001)).clamp().mul(step)))
        found.assign(1)
        Break()
      })
      prev.assign(s.r)
      p.addAssign(ray.mul(step))
    })
    const color=mix(vec3(.025,.25,.32),sky(ray),ray.y.smoothstep(-.06,.01)).toVar()
    If(found.greaterThan(0),()=>{
      const h=.55/r
      const diff=d=>sample(p.sub(d)).r.sub(sample(p.add(d)).r)
      const normal=vec3(diff(vec3(h,0,0)),diff(vec3(0,h,0)),diff(vec3(0,0,h))).normalize().toVar()
      const field=sample(p).toVar()
      const drift=field.g.mul(25.5).sub(2.4)
      const q=p.add(vec3(clock.sub(drift),0,lateral)).toVar()
      const ripple=noise(q.mul(vec3(11,5,4))).mul(.085).add(noise(q.mul(vec3(35,21,14))).mul(.035))
      normal.assign(normal.add(vec3(ripple,0,ripple.mul(-.69))).normalize())
      const path=refract(ray,normal,1/1.333).toVar()
      const thickness=float(0).toVar()
      const probe=p.toVar()
      Loop(film?40:18,()=>{
        probe.addAssign(path.mul(film?.11:.23))
        const s=sample(probe).toVar()
        If(s.r.lessThan(.175),()=>{
          thickness.addAssign(s.r.div(.175).mul(film?.11:.23))
          Break()
        })
        thickness.addAssign(film?.11:.23)
      })
      const trans=vec3(-2.2,-.8,-.91).mul(thickness).exp()
      const exit=sky(path).mul(vec3(.13,.96,.68))
      const sunDepth=float(0).toVar()
      const lightProbe=p.sub(normal.mul(.09)).toVar()
      Loop(film?22:11,()=>{
        lightProbe.addAssign(vec3(-.57,.79,.22).mul(film?.135:.27))
        If(sample(lightProbe).r.lessThan(.19),()=>{Break()})
        sunDepth.addAssign(film?.135:.27)
      })
      const glow=sunDepth.mul(-1.35).exp().mul(normal.y.oneMinus().clamp()).mul(p.y.smoothstep(2,3.9))
      const face=mix(vec3(.001,.044,.061),exit,trans).add(vec3(.032,.35,.235).mul(glow))
      const fresnel=normal.dot(ray.negate()).clamp().oneMinus().pow(5).mul(.98).add(.02)
      const reflected=reflect(ray,normal)
      const reflectedLight=sky(reflected).toVar()
      If(normal.y.greaterThan(.55),()=>{
        const trace=p.toVar()
        Loop(12,()=>{
          trace.addAssign(reflected.mul(.45))
          const mist=sample(trace).b
          reflectedLight.assign(mix(reflectedLight,vec3(.82,.93,1),mist.mul(.48)))
        })
      })
      const water=mix(face,reflectedLight,fresnel.mul(.73))
      const cells=noise(q.mul(vec3(6,10,7))).add(noise(q.mul(24)).mul(.39))
      const foam=field.b.mul(1.25).add(cells.mul(.22).mul(field.b.smoothstep(.01,.25))).smoothstep(.19,.89)
      color.assign(mix(water,vec3(.88,.97,1).mul(field.a.mul(.42).add(.58)),foam))
    })
    return color.mul(alpha.oneMinus()).add(scatter)
  })()
  return mat
}
