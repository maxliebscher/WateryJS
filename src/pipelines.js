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
