const kinds = {
  mineral: async (...a) => (await import('./grains.js')).mineralPixels(...a),
  stone: async (...a) => (await import('./grains.js')).stonePixels(...a),
  sand: async (...a) => (await import('./grains.js')).sandPixels(...a),
  unfold: async (...a) => (await import('./unfold.js')).unfold(...a),
  volume: async seed => (await import('../src/ice/solid.js')).makeIceVolume(seed),
  relief: async (...a) => (await import('../src/ice/relief.js')).makeRelief(...a),
  wall: async options => (await import('../src/ice/wall.js')).wallParts(options),
  mangrove: async seed => (await import('./mangrove/waters.js')).waters(seed),
  land: async (measure, options) => {
    const [{ createFront }, { landData }] = await Promise.all([import('../src/ice/front.js'), import('./glacier/heights.js')])
    return landData(createFront(measure), options)
  }
}
function buffers(value, found = new Set()) {
  if (ArrayBuffer.isView(value)) found.add(value.buffer)
  else if (value && typeof value === 'object') for (const v of Object.values(value)) buffers(v, found)
  return found
}
onmessage = async ({ data: { kind, args } }) => {
  try {
    const result = await kinds[kind](...args)
    postMessage({ result }, [...buffers(result)])
  } catch (error) { postMessage({ error: String(error?.message || error) }) }
}
