import { InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three'

// WebGPU point primitives cannot sample a sprite using gl_PointCoord.
// A shared quad gives both renderers explicit UVs and the same world size.
export function suspension(scene, camera, positions, map, size, opacity) {
  const mesh = new InstancedMesh(
    new PlaneGeometry(size, size),
    new MeshBasicMaterial({ map, opacity, transparent: true, depthWrite: false }),
    positions.count
  )
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  scene.add(mesh)
  const matrix = new Matrix4()
  return () => {
    matrix.makeRotationFromQuaternion(camera.quaternion)
    for (let i = 0; i < positions.count; i++) {
      matrix.setPosition(positions.getX(i), positions.getY(i), positions.getZ(i))
      mesh.setMatrixAt(i, matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
