import { Mesh, PlaneGeometry } from 'three'
import { activeFeatures, surfaceFeatures } from './surface-variant.js'

// The first frame gets a shader with only the features it needs. WebGL
// also prepares both full variants. WebGPU only warms a crossing partner.
export function createSurfaceSet({ renderer, screen, camera, uniforms, expected, material }) {
  const geometry = new PlaneGeometry(2, 2), all = []
  let shown = [], started = false, disposed = false
  function add(medium, off) {
    const mesh = new Mesh(geometry, material(medium, off))
    mesh.frustumCulled = mesh.visible = false
    if (mesh.material.userData.sync) mesh.onBeforeRender = mesh.material.userData.sync
    screen.add(mesh)
    const v = { mesh, medium, off, ready: false, job: null }
    all.push(v)
    return v
  }
  function pick(medium) {
    const need = activeFeatures(uniforms, expected())
    const fits = all.filter(v => v.medium === medium && !v.off.some(k => need.includes(k)))
    // A finished shader beats a blocking one. The smallest fit is cheapest.
    fits.sort((a, b) => b.off.length - a.off.length)
    return fits.find(v => v.ready) ?? (renderer.isWebGPURenderer ? fits[0] : fits.find(v => v.off.length > 1)) ??
      add(medium, surfaceFeatures.filter(k => !need.includes(k)))
  }
  function compile(v) {
    if (v.ready) return null
    return v.job ??= (async () => {
      const { mesh } = v, visible = mesh.visible
      mesh.visible = true
      mesh.onBeforeRender()
      let job
      try { job = renderer.isWebGPURenderer ? renderer.compileAsync(mesh, camera, screen) : renderer.compile(mesh, camera, screen) }
      finally { mesh.visible = visible }
      if (renderer.isWebGPURenderer) await job
      else for (;;) {
        // Own poll: compileAsync() throws from a timer after a disposal.
        const program = !disposed && renderer.properties.get(mesh.material).currentProgram
        if (!program || program.isReady()) break
        await new Promise(next => setTimeout(next, 20))
      }
      if (disposed) mesh.material.dispose()
      v.ready = true
    })()
  }
  return {
    select(dry, wet) {
      for (const v of shown) v.mesh.visible = false
      shown = [dry && pick(false), wet && pick(true)].filter(Boolean)
      for (const v of shown) v.mesh.visible = true
    },
    prepare: () => Promise.all(shown.map(compile)),
    /** Call after a frame was drawn with the selection. */
    drawn() {
      for (const v of shown) v.ready = true
      // A WebGPU pipeline is specific to its target. Avoid starting two
      // full variants on the presentation queue after the first submit.
      // For a crossing, warm just the other side with the same features.
      if (renderer.isWebGPURenderer) {
        if (shown.length === 1 && !shown[0].paired && !shown[0].off.includes('port')) {
          shown[0].paired = true
          compile(pick(!shown[0].medium))?.catch(() => {})
        }
        return
      }
      if (started) return
      started = true
      // Diagnostics are for development and compile on demand.
      for (const medium of [false, true]) compile(add(medium, ['diagnostics']))?.catch(() => {})
    },
    get stats() { return { variants: all.length, complete: all.filter(v => v.off.length < 2 && v.ready).length, lean: shown.some(v => v.off.length > 1),
      shown: shown.map(v => (v.medium ? 'wet: ' : 'dry: ') + surfaceFeatures.filter(k => !v.off.includes(k)).join(' ')) } },
    dispose() {
      disposed = true
      for (const v of all) { v.mesh.removeFromParent(); if (!v.job || v.ready) v.mesh.material.dispose() }
      geometry.dispose()
    }
  }
}
