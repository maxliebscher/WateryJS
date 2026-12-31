// Work that needs only numbers can run in workers while the page builds its
// scene. Without `early()` the textures below are made in place, as in the
// tests and on WebGL 2.
const jobs = new Map(), open = new Set(), idle = [], queue = []
let workers = 0

/** Run a job of early-worker.js. Fails where there are no workers. */
export function elsewhere(kind, ...args) {
  if (!globalThis.Worker) return Promise.reject(Error('No workers here'))
  return new Promise((resolve, reject) => {
    queue.push({ kind, args, resolve, reject })
    next()
  })
}
function next() {
  if (!queue.length) return
  let worker = idle.pop()
  if (!worker) {
    if (workers >= Math.max(1, Math.min(10, (navigator.hardwareConcurrency || 4) - 2))) return
    workers++
    worker = new Worker(new URL('./early-worker.js', import.meta.url), { type: 'module' })
  }
  const { kind, args, resolve, reject } = queue.shift()
  worker.onmessage = ({ data }) => {
    if (data.error) reject(Error(data.error))
    else resolve(data.result)
    idle.push(worker)
    next()
    // Nothing comes after the start. Give the memory back.
    setTimeout(() => { if (!queue.length && idle.includes(worker)) { idle.splice(idle.indexOf(worker), 1); worker.terminate(); workers-- } }, 4000)
  }
  worker.onerror = event => {
    reject(Error('A worker failed: ' + event.message))
    worker.terminate()
    workers--
    next()
  }
  worker.postMessage({ kind, args })
}

/** Start textures ahead: a list of [kind, ...arguments], see grains.js. */
export function early(list) {
  for (const [kind, ...args] of list) {
    const job = elsewhere(kind, ...args)
    job.catch(() => {})
    jobs.set(kind + JSON.stringify(args), job)
  }
}
function track(job) {
  open.add(job)
  job.catch(() => {}).then(() => open.delete(job))
}
/** Resolves once all of it has arrived. Nothing may be drawn before that. */
export const settled = () => Promise.all(open)

/** Colour and normal map. An early one stays blank until its pixels are here. */
export function filled(kind, args, compute, wrap) {
  const key = kind + JSON.stringify(args), job = jobs.get(key)
  if (!job) {
    const { colour, normal, width, height } = compute(...args)
    return { map: wrap(colour, width, height), normalMap: wrap(normal, width, height) }
  }
  jobs.delete(key)
  const map = wrap(null, 1, 1), normalMap = wrap(null, 1, 1)
  const fill = ({ colour, normal, width, height }) => {
    map.image = { data: colour, width, height }
    normalMap.image = { data: normal, width, height }
    map.needsUpdate = normalMap.needsUpdate = true
  }
  track(job.catch(() => compute(...args)).then(fill))
  return { map, normalMap }
}
/** `use(compute(...args))`, later when workers have been started. */
export function aside(kind, args, compute, use) {
  if (!workers) return use(compute(...args))
  track(elsewhere(kind, ...args).catch(() => compute(...args)).then(use))
}
