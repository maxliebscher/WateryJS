import * as T from 'three'

// Short sculling strokes between pauses in the tear. Two opposing long
// legs row while the rear pair trails and the short front pair probes.
export function striders(scene){
  const count=3, material=new T.MeshBasicMaterial({color:0x201c0f})
  const body=new T.InstancedMesh(new T.SphereGeometry(1,10,7),material,count*3)
  const legs=new T.InstancedMesh(new T.CylinderGeometry(.00049,.00083,1,5),material,count*12)
  const marks=new T.InstancedMesh(new T.RingGeometry(.58,1,12),
    new T.MeshBasicMaterial({color:0xe8f7c9,side:T.DoubleSide,transparent:true,opacity:.46,depthWrite:false}),count*6)
  body.frustumCulled=legs.frustumCulled=marks.frustumCulled=false
  marks.renderOrder=4
  scene.add(body,legs,marks)
  const t=new T.Object3D(), up=new T.Vector3(0,1,0), dir=new T.Vector3()
  let time=0
  function bone(i,x,y,z,u,v,w){
    dir.set(u-x,v-y,w-z)
    t.position.set((x+u)/2,(y+v)/2,(z+w)/2)
    t.scale.set(1,dir.length(),1)
    t.quaternion.setFromUnitVectors(up,dir.normalize())
    t.updateMatrix()
    legs.setMatrixAt(i,t.matrix)
  }
  return dt=>{
    time+=dt
    for(let i=0;i<count;i++){
      const phase=time*(1.12+.27*i)+i*4.3
      const stroke=Math.tanh(5*Math.sin(phase))
      const x=-.66+.16*i+.038*Math.cos(phase*.47), z=1.09+.12*(i%2)+.052*stroke
      for(let j=0;j<3;j++){
        t.position.set(x,.004,z+(j-1)*.008)
        t.rotation.set(0,0,0)
        t.scale.set(.0029,.0026,j===2?.009:.004)
        t.updateMatrix()
        body.setMatrixAt(i*3+j,t.matrix)
      }
      for(let j=0;j<6;j++){
        const pair=j>>1, sign=j%2?1:-1, id=6*i+j
        const reach=sign*(pair===0?.013:pair===1?.043:.028)
        const end=z+(pair===0?-.021:pair===1?.018*stroke:.042)
        const knee=x+reach*.41, joint=z+(pair-1)*.012
        bone(2*id,x,.004,z+(pair-1)*.006,knee,.011,joint)
        bone(2*id+1,knee,.011,joint,x+reach,-.016,end)
        t.position.set(x+reach,-.016,end)
        t.rotation.set(-Math.PI/2,0,0)
        t.scale.set(.003,.005,1)
        t.updateMatrix()
        marks.setMatrixAt(id,t.matrix)
      }
    }
    body.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=marks.instanceMatrix.needsUpdate=true
  }
}
