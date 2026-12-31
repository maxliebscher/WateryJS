// The surface shader holds every kind of water. Compilers inline all of it
// and take seconds. Drop the branches that the current frame cannot enter:
// their uniform conditions are false, so the picture is the same.
const not = (name, zero = true) => [name, '>', zero ? '(?:\\.0|0\\.0?)' : '0?\\.5', false]
const features = {
  diagnostics: { on: u => u.waOptions.value.y !== 0 || u.waInspect.value.w > 0, cut: [not('waInspect.w'),
    ['(?:waMode|mode)', '==', '[1-9]\\d*\\.0?', false], ['waMode', '>', '17\\.5', false], ['mode', '==', '(?:\\.0|0\\.0?)', true]] },
  port: { on: u => u.waPort.value.x > 0, cut: [not('waPort.x')] },
  sheet: { on: u => u.waMedium.value.w > .5, cut: [not('waMedium.w', false), ['waMedium.w', '>', '1\\.5', false], not('masked', false)] },
  // Chart 2 is the overturning breaker, chart 1 the falling nappe.
  roll: { on: u => u.waMedium.value.w > .5 && u.waChart.value.x > 1.5 && u.waChart.value.x < 2.5,
    cut: [not('curl', false), ['curl', '<', '0?\\.5', true], not('folded', false), ['folded', '<', '0?\\.5', true]] },
  fall: { on: u => u.waMedium.value.w > .5 && u.waChart.value.x > .5 && u.waChart.value.x < 1.5,
    cut: [not('falling'), ['falling', '>', '0?\\.001', false], not('chute'), ['chute', '<', '0?\\.001', true]] },
  plume: { on: u => u.waPlume.value.w > .001, cut: [['waPlume.w', '>', '0?\\.001', false]] },
  mist: { on: u => u.waMistBox.value.w > .001, cut: [['waMistBox.w', '>', '0?\\.001', false]] },
  ponds: { on: u => u.waShoreState.value.x > .5, cut: [not('waShoreState.x', false)] },
  reservoirs: { on: u => u.waReservoirDepth.value.x > 0, cut: [not('waReservoirDepth.x')] },
  shades: { on: u => u.waOccU0.value.w > .5, cut: [not('waOccU0.w', false)] },
  rims: { on: u => u.waTransit?.value.w > .5, cut: [not('waTransit.w', false)] },
  silt: { on: u => u.waOptions.value.w > 0, cut: [not('waOptions.w')] },
  hulls: { on: u => u.waTouch.value.x > .5, cut: [not('waTouch.x', false)] }
}
export const surfaceFeatures = Object.keys(features)
// `expected` names what the settings can switch on later, such as spray.
export const activeFeatures = (u, expected = []) => surfaceFeatures.filter(k => features[k].on(u) || expected.includes(k))

// Comparisons of settings that hold still while a scene runs. Camera, clock
// and events are not among them. Most of the shader sits behind one of these,
// and a compiler that knows the answers needs less than half the time.
const settled = new RegExp('\\b(wa(?:' + ['BankBounds\\.z','Chart\\.[xzw]','Drift\\.[xzw]','Dynamics\\.x','Fetch\\.[zw]','Filter\\.w',
  'Medium\\.w','OccU0\\.w','Opt\\.[xzw]','Options\\.[xzw]','Pool\\.z','Port\\.[xyzw]','ReservoirDepth\\.x','Rest\\.x','ShoreState\\.x',
  'Sky\\.w','Tiles\\.z','Transit\\.[zw]','Volume\\.[xzw]','WashBox\\.z'].join('|') + ')) (<=?|>=?) (-?(?:\\d+\\.?\\d*|\\.\\d+))(?![\\w.])', 'g')
/** Every such comparison in the generated WGSL, once. */
export const surfaceTests = source => [...new Map(Array.from(source.matchAll(settled), ([text, at, op, value]) => {
  const [name, axis] = at.split('.')
  return [text, { text, name, axis: 'xyzw'.indexOf(axis), op, value: Number(value) }]
})).values()]
/** One character per comparison, 1 for true. */
export function surfaceState(tests, u) {
  let state = ''
  for (const { name, axis, op, value } of tests) {
    const now = u[name].value.getComponent(axis)
    state += Number(op === '>' ? now > value : op === '<' ? now < value : op === '<=' ? now <= value : now >= value)
  }
  return state
}
/** Write the answers of `surfaceState` into the source. */
export function settleSurface(source, tests, state) {
  const answers = new Map(tests.map(({ text }, i) => [text, state[i] === '1' ? 'true' : 'false']))
  return source.replace(settled, text => answers.get(text) ?? text)
}

/**
 * Specialise GLSL or generated WGSL. `medium` false keeps the view from the
 * air, true the one from the water, null both. `off` lists absent features.
 */
export function surfaceVariant(source, medium = null, off = []) {
  let s = source
  const swap = (pattern, text) => {
    const next = s.replace(pattern, text)
    if (next === s) throw new Error('Surface shader has no ' + pattern)
    s = next
  }
  if (medium !== null) {
    swap(/\bwet\s*<\s*-\s*7\.0?/, medium ? 'wet<=.5' : 'wet>.5')
    swap(/(\bside\b[^=;]*=\s*)wet\b/, '$1' + (medium ? '1.' : '0.'))
  }
  for (const key of off) for (const [name, op, value, result] of features[key].cut)
    swap(new RegExp('\\b' + name.replace('.', '\\.') + '\\s*' + op + '\\s*' + value + '(?![\\d.])', 'g'), String(result))
  return s
}
