/**
 * Collect the pipelines of the next passes instead of building them one by
 * one. three's render() creates them synchronously, and a browser then works
 * through them in sequence before anything else on the queue. While held,
 * they are requested asynchronously, compile in parallel, and three skips an
 * object whose pipeline is still open. Draw the passes again after `finish()`.
 *
 * Only objects of `scene` and this library are held. A host pass that runs
 * once, such as an environment prefilter, still draws right away.
 * Returns null on other renderers: they compile on first use as before.
 */
export function holdPipelines(renderer, scene) {
  const { backend } = renderer
  if (!backend?.isWebGPUBackend || typeof backend.createRenderPipeline !== 'function') return null
  const own = Object.hasOwn(backend, 'createRenderPipeline') ? backend.createRenderPipeline : null
  const create = backend.createRenderPipeline, jobs = [], lights = []
  // A static shadow map is drawn once on request. Ask again afterwards.
  scene.traverse(o => { if (o.isLight && o.castShadow && o.shadow && (o.shadow.needsUpdate || o.shadow.autoUpdate)) lights.push(o.shadow) })
  let held = true
  backend.createRenderPipeline = function (object, promises) {
    const mine = object.scene === scene || object.material?.name?.startsWith('WateryJS')
    return create.call(this, object, promises ?? (mine ? jobs : null))
  }
  return {
    /** Draws compile on first use again. Call before the first wait. */
    release() {
      if (!held) return
      held = false
      if (own) backend.createRenderPipeline = own
      else delete backend.createRenderPipeline
    },
    /** Resolves to the number of collected pipelines once all are ready. */
    async finish() {
      this.release()
      await Promise.all(jobs)
      if (jobs.length) for (const shadow of lights) shadow.needsUpdate = true
      return jobs.length
    }
  }
}

/** `draw` once with every pipeline requested together. Resolves when a real draw can follow. */
export async function compileTogether(renderer, scene, draw) {
  const hold = holdPipelines(renderer, scene)
  if (!hold) return
  try { draw() } finally { hold.release() }
  await hold.finish()
}

/**
 * three builds the pipeline that fills the mip levels of a texture on the
 * first upload of a format, synchronously. That blocks the queue behind every
 * other shader in work. Ask for the usual formats early instead.
 */
export function mipmapsAhead(renderer, formats = ['rgba8unorm-srgb', 'rgba8unorm', 'rgba16float', 'rg8unorm']) {
  const { backend } = renderer, passes = backend?.isWebGPUBackend && backend.textureUtils?._getPassUtils?.()
  if (!passes?.transferPipelines || typeof passes.getTransferPipeline !== 'function') return
  const { device, transferPipelines } = passes, own = Object.hasOwn(device, 'createRenderPipeline')
  const before = device.createRenderPipeline
  for (const format of formats) {
    let key = null, job = null
    const known = new Set(Object.keys(transferPipelines))
    device.createRenderPipeline = descriptor => { job = device.createRenderPipelineAsync(descriptor); return null }
    try { passes.getTransferPipeline(format, '2d-array') } finally {
      if (own) device.createRenderPipeline = before
      else delete device.createRenderPipeline
    }
    for (const k of Object.keys(transferPipelines)) if (!known.has(k)) key = k
    if (!key) continue
    // An upload before this one is ready builds its own, as before.
    delete transferPipelines[key]
    job?.then(pipeline => { transferPipelines[key] ??= pipeline }, () => {})
  }
}
