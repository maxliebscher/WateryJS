import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three'
import {createPackIce} from '../src/ice/pack.js'
import {createPackField,packHeave} from '../src/ice/pack-field.js'
import {floeTop,partition} from '../src/ice/floes.js'
import {createOceanSpectrum,createOceanProbes} from '../src/offshore/index.js'
import {seaShaders} from '../src/offshore/swell-shader.js'

const renderer={autoClear:true,shadowMap:{autoUpdate:true},target:null,draws:0,
  getRenderTarget(){return this.target},setRenderTarget(t){this.target=t},render(){this.draws++}}
const sea=(level=0)=>({pack:createPackField(level),probes:createOceanProbes(createOceanSpectrum({n:32,seed:9}))})
const make=options=>createPackIce({renderer,sea:sea(),material:new MeshBasicMaterial(),extent:[90,80],size:9,seed:41,...options})
const matrices=pack=>pack.object.children.flatMap(m=>m.instanceMatrix?[...m.instanceMatrix.array.slice(0,16*m.count)]:[...m._matricesTexture.image.data])

test('cells leave no gap and their seams agree',()=>{
  const plan=partition({seed:3,width:90,depth:80,x:0,z:0,size:9,edge:{x:0,y:-1,z:-1e6,w:0},concentration:1})
  const cover=plan.floes.reduce((a,f)=>a+f.cell,0)/7200
  assert.ok(cover>.985&&cover<1.0001,String(cover))
  const sizes=plan.floes.map(f=>f.area).sort((a,b)=>b-a)
  assert.ok(sizes[0]>12*sizes[sizes.length-1])
})
test('the tidal rim stays joined and the keel stays below it through the thaw',async()=>{
  const pack=await make({edge:false})
  try{
    for(const f of pack.floes){
      const m=f.segments,wall=(f.reach.length+f.rings-1)*m+1
      for(const {position:p} of f.states){
        for(let i=0;i<m;i++){
          // Each edge emits both of its endpoints, seven heights apiece.
          const at=3*(wall+14*i)
          assert.deepEqual(p.subarray(at,at+3),p.subarray(3*i,3*i+3))
          for(let k=1;k<7;k++){
            const y=at+3*k+1
            assert.ok(p[y]<p[y-3])
          }
        }
      }
    }
  }finally{pack.dispose()}
})
test('the optical map follows the local submerged shoulder through melt and rewind',async()=>{
  let map
  const pack=await make({edge:false,renderer:{...renderer,render(scene){
    map=scene.getObjectByName('Floe map').geometry.attributes
  }}})
  try{
    for(const melt of [0,.5,1,0]){
      pack.update(12,{freeze:.9,melt})
      let first=0
      for(const f of pack.floes){
        const wall=1+(f.reach.length+f.rings-1)*f.segments
        for(let i=0;i<f.segments;i+=5){
          const rim=first+3*i+1,at=3*(wall+14*i)
          let radius=0,draft=0,shelf=0
          for(const [k,{position:p}] of f.states.entries()){
            const weight=k?melt:1-melt
            const r=n=>Math.hypot(p[at+3*n],p[at+3*n+2])
            radius+=weight*r(0)
            draft+=weight*Math.min(4,-p[at+19])
            shelf+=weight*Math.min(2,Math.max(0,Math.max(r(4),r(5))-r(0)))
          }
          assert.ok(Math.abs(Math.hypot(map.position.getX(rim),map.position.getZ(rim))-radius)<1e-5)
          assert.ok(Math.abs(4*map.color.getY(rim)-draft)<1e-5)
          assert.ok(Math.abs(2*map.color.getZ(rim)-shelf)<1e-5)
        }
        first+=3*f.segments+1
      }
    }
  }finally{pack.dispose()}
})
test('a contact on the receding rim follows the triangle until it passes the probe',()=>{
  const top=(r,h)=>({position:[r,h,0, 0,0,r, -r,0,0, 0,0,-r, 0,0,0]})
  const f={segments:4,rings:1,reach:[1],states:[top(2,.6),top(1,.3)]},end={}
  const hit=floeTop(f,.8,.4,.5,end)
  assert.ok(Math.abs(hit-.24)<1e-6)
  assert.ok(Math.abs(end.x-8/15)<1e-6&&Math.abs(end.z-4/15)<1e-6&&Math.abs(end.y-.16)<1e-6)
  assert.equal(floeTop(f,.8,.4,1),null)
  assert.ok(Math.abs(floeTop(f,end.x,end.z,1)-end.y)<1e-6)
})
test('new pressure ridges sit in the lead or touch their supporting floe',async()=>{
  const pack=await make({edge:false}),m=new Matrix4(),p=new Vector3(),q={}
  const ridges=pack.object.children.filter(o=>o.name==='Pressure ridges')
  const old=new Set()
  try{
    pack.update(21.5,{freeze:0})
    for(const o of ridges)for(let i=0;i<o.count;i++)old.add(o.geometry.attributes.iceVariant.getX(i))
    pack.update(21.5,{freeze:1})
    let tested=0
    for(const o of ridges)for(let i=0;i<o.count;i++){
      const {position,iceVariant}=o.geometry.attributes
      if(old.has(iceVariant.getX(i)))continue
      o.getMatrixAt(i,m)
      let gap=Infinity
      for(let j=0;j<position.count&&gap>0;j++){
        p.fromBufferAttribute(position,j).applyMatrix4(m)
        gap=Math.min(gap,p.y-pack.query(p.x,p.z,21.5,q).top)
      }
      assert.ok(gap<=.002,'unsupported by '+gap+' m')
      tested++
    }
    assert.ok(tested>0)
  }finally{pack.dispose()}
})
test('a jump to t gives the picture of a run to t, in both directions',async()=>{
  const a=await make(),b=await make()
  for(let i=0;i<=20;i++)a.update(i*.5,{freeze:i/20,melt:0})
  for(let i=20;i>=8;i--)a.update(10+i*.1,{freeze:i/20,melt:1-i/20})
  b.update(10.8,{freeze:.4,melt:.6})
  a.update(10.8,{freeze:.4,melt:.6})
  assert.deepEqual(matrices(a),matrices(b))
  const draws=renderer.draws
  assert.equal(a.update(10.8,{freeze:.4,melt:.6}),false)
  assert.equal(renderer.draws,draws)
  assert.equal(renderer.target,null)
  a.dispose();a.dispose();b.dispose()
  assert.throws(()=>a.update(1))
})
test('floes never run into each other',async()=>{
  const pack=await make({edge:false})
  for(const t of [0,17,63,240]){
    pack.update(t,{freeze:0,melt:0})
    let covered=0,n=0
    for(let x=-40;x<40;x+=2.3)for(let z=-35;z<35;z+=2.3){n++;covered+=pack.query(x,z).covered}
    assert.ok(covered/n>.6&&covered/n<.95,String(covered/n))
    const p=new Vector3(),q=new Vector3(),m=pack.object.children.at(-1),M=m.matrixWorld.clone()
    // Rim points of one floe are outside of all others.
    let hits=0,rims=0
    pack.floes.forEach((f,i)=>{
      m.getMatrixAt(i,M)
      for(let k=0;k<f.segments;k+=3){
        p.fromArray(f.states[0].position,3*k).applyMatrix4(M)
        q.set(0,p.y,0).applyMatrix4(M)
        const o=pack.query(p.x,p.z);rims++
        if(o.covered&&o.floe!==i&&o.floe>=0)hits++
      }
    })
    assert.ok(hits/rims<.01,hits+' of '+rims)
  }
  pack.dispose()
})
test('queries meet the drawn solid and keep the picture',async()=>{
  const pack=await make({edge:false}),ray=new Raycaster()
  pack.update(4,{freeze:.2,melt:0});pack.object.updateMatrixWorld(true)
  const plates=pack.object.children.at(-1);let n=0
  for(let x=-30;x<30;x+=7.1)for(let z=-25;z<25;z+=6.3){
    const o=pack.query(x,z)
    if(!o.covered)continue
    ray.set(new Vector3(x,9,z),new Vector3(0,-1,0))
    const hit=ray.intersectObject(plates)[0]
    assert.ok(hit&&Math.abs(hit.point.y-o.top)<.09,x+','+z+' '+hit?.point.y+' '+o.top)
    assert.ok(o.bottom<o.top-.5&&o.ny>.5);n++
  }
  assert.ok(n>20)
  const before=matrices(pack),here=pack.heightAt(3,3,4)
  pack.heightAt(3,3,11)
  assert.equal(pack.time,4);assert.equal(pack.heightAt(3,3),here)
  assert.deepEqual(matrices(pack),before)
  pack.dispose()
})
test('swell dies inside the ice and sooner in a closed sheet',()=>{
  const e={x:0,y:-1,z:0,w:0},loose={x:0,w:.36},solid={x:1,w:.36}
  assert.equal(packHeave(0,5,e,loose),1)
  assert.equal(packHeave(0,21,e,solid),1)
  assert.ok(packHeave(0,0,e,solid)<packHeave(0,7,e,solid))
  assert.ok(packHeave(0,-20,e,loose)>packHeave(0,-80,e,loose))
  assert.ok(packHeave(0,-200,e,solid)<.12)
})
test('frost limits and bad input',async()=>{
  const pack=await make()
  for(const freeze of [0,1])for(const melt of [0,1]){
    pack.update(2,{freeze,melt})
    assert.ok(matrices(pack).every(Number.isFinite))
  }
  assert.throws(()=>pack.update(NaN));assert.throws(()=>pack.update(1,{freeze:1.1}));assert.throws(()=>pack.update(1,{melt:-1}))
  assert.throws(()=>pack.query(NaN,0))
  pack.dispose()
  await assert.rejects(make({concentration:0}),RangeError)
  await assert.rejects(make({extent:[5,5]}),RangeError)
  await assert.rejects(createPackIce({renderer,sea:{}}),TypeError)
})
test('a sea without ice keeps its shader free of it',()=>{
  const plain=seaShaders()
  for(const k of ['vertex','line','shade'])assert.ok(!/pack/i.test(plain[k].wgsl+plain[k].glsl))
  assert.match(seaShaders(false,true).shade.glsl,/packMap/)
})
test('a new lens redraws a paused sheet',async()=>{
  const pack=await make(),camera=new PerspectiveCamera(20,1,.1,500)
  camera.position.set(0,3,30);camera.updateMatrixWorld()
  const drawn=()=>pack.object.children.reduce((n,m)=>n+(m.isInstancedMesh?m.count:0),0)
  pack.update(2,{freeze:.3,melt:0,camera})
  const narrow=drawn()
  assert.equal(pack.update(2,{freeze:.3,melt:0,camera}),false)
  camera.fov=70;camera.aspect=2;camera.updateProjectionMatrix()
  assert.equal(pack.update(2,{freeze:.3,melt:0,camera}),true)
  assert.ok(drawn()>narrow*1.5,drawn()+' '+narrow)
  pack.dispose()
})
test('culling moves pack pieces between draw slots without changing their ice pattern',async()=>{
  const pack=await make(),camera=new PerspectiveCamera(38,1.4,.1,500)
  camera.position.set(0,3,28)
  const snapshot=yaw=>{
    camera.rotation.y=yaw;camera.updateMatrixWorld()
    pack.update(12,{freeze:.56,melt:0,camera})
    const pieces=new Map()
    for(const mesh of pack.object.children)if(mesh.isInstancedMesh){
      const variant=mesh.geometry.getAttribute('iceVariant')
      assert.ok(variant.isInstancedBufferAttribute)
      const matrix=mesh.instanceMatrix.array
      for(let i=0;i<mesh.count;i++){
        const key=mesh.id+':'+matrix.subarray(16*i+12,16*i+15).join(',')
        pieces.set(key,{slot:i,variant:variant.getX(i)})
      }
    }
    return pieces
  }
  try{
    const initial=snapshot(0),later=snapshot(.38)
    let moved=0
    for(const [key,piece] of initial){
      const next=later.get(key)
      if(!next)continue
      if(next.slot!==piece.slot)moved++
      assert.ok(piece.variant>0)
      assert.equal(next.variant,piece.variant)
    }
    assert.ok(moved>0)
    assert.deepEqual(snapshot(0),initial)
  }finally{pack.dispose()}
})
test('loose ice forms closed pieces with consistent winding and thin rafted sheets',async()=>{
  const pack=await make()
  try{
    const pieces=pack.object.children.filter(o=>o.isInstancedMesh)
    assert.equal(new Set(pieces.map(o=>o.name)).size,4)
    for(const {geometry:g,name} of pieces){
      g.computeBoundingBox()
      const {x,y,z}=g.boundingBox.getSize(new Vector3())
      if(name==='Upturned slabs'||name==='Pancake ice')assert.ok(y<.18*Math.max(x,z))
      const p=g.attributes.position.array,index=g.index?.array??Array.from({length:p.length/3},(_,i)=>i),edges=new Map()
      const point=i=>p.subarray(3*i,3*i+3).join(',')
      for(let i=0;i<index.length;i+=3)for(let k=0;k<3;k++){
        const a=point(index[i+k]),b=point(index[i+(k+1)%3])
        assert.notEqual(a,b)
        const edge=a<b?a+'|'+b:b+'|'+a
        edges.set(edge,(edges.get(edge)??0)+(a<b?1:-1))
      }
      assert.ok([...edges.values()].every(sum=>sum===0))
    }
  }finally{pack.dispose()}
})
test('a refused call claims neither material nor sea',async()=>{
  for(const bad of [{swell:{period:NaN,heading:[0,-1]}},{swell:{period:8,heading:[0,0]}},{swell:{period:8}},{edge:{heading:[0,-1],offset:1e5,waviness:0}}]){
    const water=sea(),before=water.pack.uniforms.packEdge.clone(),material=new MeshBasicMaterial()
    await assert.rejects(make({sea:water,material,...bad}),RangeError)
    assert.ok(water.pack.uniforms.packEdge.equals(before))
    assert.equal(material.userData.keep,undefined)
  }
})
test('cracks fit: both sides share one line and some plates stay whole',()=>{
  const {floes,pairs}=partition({seed:5,width:200,depth:180,x:0,z:0,size:15,edge:{x:0,y:-1,z:-1e6,w:0},concentration:.82})
  assert.ok(pairs.length>floes.length)
  for(const p of pairs){
    const side=i=>floes[i].x*p.nx+floes[i].z*p.nz-(p.p[0]*p.nx+p.p[1]*p.nz)
    assert.ok(side(p.a)<0&&side(p.b)>0&&p.gap>0&&p.length>0)
  }
  const gaps=pairs.map(p=>p.gap).sort((a,b)=>a-b)
  assert.ok(gaps.at(-1)>8*gaps[gaps.length>>2])
})
test('pack ice disposes its own material and never a lent one',async()=>{
  const first=await make({material:undefined}),lent=first.material
  let gone=0
  lent.addEventListener('dispose',()=>gone++)
  const second=await make({material:lent})
  second.dispose();assert.equal(gone,0)
  first.dispose();assert.equal(gone,1)
})
