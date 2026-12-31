import { BufferAttribute, BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { filled } from './early.js'
import { cubeChart as chart, stonePixels, unit, value } from './grains.js'
import { piece } from './land/piece.js'
import { random, sat, smooth, turn } from './seed.js'

// Water-worn stones. The fractured block of land/piece.js keeps its place and
// its outline; here it is tumbled: a spherical radius field takes the corners
// off, then a few large planes and one soft ledge give it a readable form.
// The skin is a direction field baked once on a cube atlas. All forms share
// it, so it costs one texture pair, never stretches and has no seams.

// Every skin keeps a gutter of 1/40 of a side, so one set of UVs fits all sizes.
const edge = 1 / 42
const atlasUV = (face, u, v) => [(face % 3 + edge + u * (1 - 2 * edge)) / 3, ((face / 3 | 0) + edge + v * (1 - 2 * edge)) / 2]

function texture(data, width, height) {
  const map = new DataTexture(data, width, height)
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.anisotropy = 4
  if (data) map.needsUpdate = true
  return map
}

/** Colour and relief of worn stone by direction. Moss grows on +Y only. */
export function stoneSkin(options = {}) {
  return filled('stone', [options], stonePixels, texture)
}

const grids = new Map()
// Six n × n charts over welded corners. `vertex` maps a chart point to its
// welded direction, so normals and sections see one closed surface.
export function grid(n) {
  if (grids.has(n)) return grids.get(n)
  const ids = new Map(), dirs = [], vertex = [], uv = [], indices = [], welded = []
  for (let face = 0; face < 6; face++) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const d = chart(face, i / n, j / n), key = d.map(v => Math.round(v * 1e5)).join()
    if (!ids.has(key)) ids.set(key, dirs.push(d) - 1)
    const k = vertex.push(ids.get(key)) - 1
    uv.push(...atlasUV(face, i / n, j / n))
    if (!i || !j) continue
    const a = k - n - 2, b = k - n - 1, c = k, e = k - 1
    // The short way round the corners of a chart keeps the triangles even.
    const t = (i * 2 > n) === (j * 2 > n) ? [a, b, e, b, c, e] : [a, b, c, a, c, e]
    indices.push(...t)
    welded.push(...t.map(v => vertex[v]))
  }
  const g = { dirs, vertex, uv, indices, welded }
  grids.set(n, g)
  return g
}

function reach(p, f, d) {
  // Distance to the fractured hull along d from the centre of the block.
  for (let t = 0; t < f.length; t += 3) {
    const a = 3 * f[t], b = 3 * f[t + 1], c = 3 * f[t + 2]
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2]
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
    const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx
    const det = ux * px + uy * py + uz * pz
    if (Math.abs(det) < 1e-12) continue
    const u = -(p[a] * px + p[a + 1] * py + p[a + 2] * pz) / det
    if (u < -1e-6 || u > 1.000001) continue
    const qx = -p[a + 1] * uz + p[a + 2] * uy, qy = -p[a + 2] * ux + p[a] * uz, qz = -p[a] * uy + p[a + 1] * ux
    const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det
    if (v < -1e-6 || u + v > 1.000001) continue
    const l = (vx * qx + vy * qy + vz * qz) / det
    if (l > 0) return l
  }
  return 0.4
}

const half = [0.5, 0.3, 0.4]
const coarseGrid = 8

/**
 * One tumbled form. `form(n)` returns a mesh with n cells per cube edge; every
 * n samples the same surface. `section` is the n = 8 mesh for the water.
 * `broken` cuts the planes and the ledge deeper, for a block that has split
 * and not yet rolled far.
 */
export function boulder({ index = 0, worn = 1, mossy = 0, broken = 0, ...spec }) {
  const { positions, indices } = piece(spec), rand = random(7919 * index + 211)
  // Ratio of the block to its ellipsoid, blurred until no facet is left.
  const g = grid(12), raw = g.dirs.map(d => {
    const e = 1 / Math.hypot(d[0] / half[0], d[1] / half[1], d[2] / half[2])
    return reach(positions, indices, d) / e
  })
  const links = g.dirs.map(() => new Set())
  for (let t = 0; t < g.welded.length; t += 3) for (let k = 0; k < 3; k++) {
    links[g.welded[t + k]].add(g.welded[t + (k + 1) % 3])
    links[g.welded[t + (k + 1) % 3]].add(g.welded[t + k])
  }
  let ratio = raw
  for (let pass = 0; pass < 9; pass++) ratio = ratio.map((r, i) => { let s = 0; for (const j of links[i]) s += ratio[j]; return 0.4 * r + 0.6 * s / links[i].size })
  const field = d => {
    // Bilinear lookup on the cube chart the direction falls into.
    const a = d.map(Math.abs), axis = a[0] >= a[1] && a[0] >= a[2] ? 0 : a[1] >= a[2] ? 1 : 2
    const s = d[axis] < 0 ? -1 : 1, face = 2 * axis + (s < 0 ? 1 : 0), m = a[axis]
    const p = axis === 0 ? -s * d[2] / m : axis === 1 ? d[0] / m : s * d[0] / m
    const q = axis === 1 ? -s * d[2] / m : d[1] / m
    const u = 12 * sat(Math.atan(p) * 2 / Math.PI + 0.5), v = 12 * sat(Math.atan(q) * 2 / Math.PI + 0.5)
    const i = Math.min(11, Math.floor(u)), j = Math.min(11, Math.floor(v)), x = u - i, y = v - j
    const k = face * 169 + j * 13 + i, at = k => ratio[g.vertex[k]]
    return (at(k) * (1 - x) + at(k + 1) * x) * (1 - y) + (at(k + 13) * (1 - x) + at(k + 14) * x) * y
  }
  // Worn planes: one slants across the crown, the others flatten the flanks.
  const planes = []
  for (let k = 0, a = rand() * turn; k < 5; k++, a += turn * (0.2 + 0.12 * rand()))
    planes.push([...unit(Math.cos(a), k ? 0.1 + 0.6 * rand() : 1.1 + 0.6 * rand(), Math.sin(a)), (k ? 0.79 : 0.78) + 0.1 * rand() - 0.15 * broken * (k < 2)])
  const tilt = rand() * turn, dip = 0.16 + 0.2 * rand(), level = 0.28 + 0.24 * rand(), facing = rand() * turn
  const shift = 40 * rand()
  const shape = d => {
    const e = 1 / Math.hypot(d[0] / half[0], d[1] / half[1], d[2] / half[2])
    let r = field(d) * (1 + worn * (0.15 * (value(1.6 * d[0] + shift, 1.6 * d[1], 1.6 * d[2]) - 0.5) + 0.05 * (value(4.2 * d[0], 4.2 * d[1] + shift, 4.2 * d[2]) - 0.5)))
    const q = [d[0] * e / half[0], d[1] * e / half[1], d[2] * e / half[2]]
    for (const [x, y, z, o] of planes) {
      const s = r * (x * q[0] + y * q[1] + z * q[2]), soft = 0.055
      // Smooth minimum against the plane; the edge stays rounded.
      const over = s - o
      if (over > -soft) r -= worn * (over > soft ? over : (over + soft) ** 2 / (4 * soft)) * 0.9 * r / Math.max(s, 0.2)
    }
    // A bed has broken back on one flank and left a worn step.
    const bed = r * (q[1] + dip * (Math.cos(tilt) * q[0] + Math.sin(tilt) * q[2])) + 0.07 * (value(3 * d[0], 3 * d[1], 3 * d[2] + shift) - 0.5)
    const flank = smooth(0.05, 0.6, Math.cos(facing) * q[0] + Math.sin(facing) * q[2])
    const step = smooth(level - 0.04, level + 0.05, bed) * flank
    r *= 1 - worn * (0.055 + 0.06 * broken) * step
    return { radius: r * e, step }
  }
  // Tumbling wears stone away; give the waterline its former girth back.
  // The water was tuned to the area these blocks cut out of it.
  let before = 0, after = 0
  const slice = (cast, a) => {
    let r = 0.35
    for (let k = 0; k < 3; k++) { const l = Math.hypot(r, 0.13); r *= cast([r * Math.cos(a) / l, 0.13 / l, r * Math.sin(a) / l]) / l }
    return r * r
  }
  for (let k = 0; k < 32; k++) {
    before += slice(d => reach(positions, indices, d), k * turn / 32)
    after += slice(d => shape(d).radius, k * turn / 32)
  }
  const girth = Math.sqrt(before / after)
  // The atlas turns with the form. Moss sits at its +Y pole: `mossy` 1 puts it
  // on the crown, 0 hides it underneath, between them it creeps down one flank.
  const lean = (1 - mossy) * Math.PI, yaw = rand() * turn, [cy, sy, cl, sl] = [Math.cos(yaw), Math.sin(yaw), Math.cos(lean), Math.sin(lean)]
  const turned = ([x, y, z]) => { const Y = y * cl - z * sl, Z = y * sl + z * cl; return [x * cy + Z * sy, Y, Z * cy - x * sy] }
  function form(n) {
    const g = grid(n), count = g.dirs.length, p = new Float32Array(3 * count), shade = new Float32Array(count), normal = new Float32Array(3 * count)
    g.dirs.forEach((dir, i) => {
      const d = turned(dir), s = shape(d), r = s.radius * girth
      for (let k = 0; k < 3; k++) p[3 * i + k] = d[k] * r
      // Open sky above, the neighbours and the bed below. The foot of the step
      // keeps a little shade.
      shade[i] = (0.5 + 0.5 * smooth(-0.2, 0.12, p[3 * i + 1])) * (0.9 + 0.1 * smooth(0, 0.3, p[3 * i + 1])) * (1 - 0.24 * s.step * (1 - s.step))
    })
    for (let t = 0; t < g.welded.length; t += 3) {
      const a = 3 * g.welded[t], b = 3 * g.welded[t + 1], c = 3 * g.welded[t + 2]
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      for (const k of [a, b, c]) { normal[k] += nx; normal[k + 1] += ny; normal[k + 2] += nz }
    }
    for (let i = 0; i < normal.length; i += 3) { const l = 1 / Math.hypot(normal[i], normal[i + 1], normal[i + 2]); normal[i] *= l; normal[i + 1] *= l; normal[i + 2] *= l }
    // Hemisphere light has no shadow: an overhang would glow without this.
    for (let i = 0; i < count; i++) shade[i] *= 0.14 + 0.86 * smooth(-0.8, 0.02, normal[3 * i + 1])
    return { positions: p, indices: g.welded, normal, shade, grid: g }
  }
  return { section: form(coarseGrid), geometry(n, floor = -1) {
    const { positions: p, normal, shade, grid: g } = form(n), out = new BufferGeometry()
    const spread = (data, size) => { const a = new Float32Array(size * g.vertex.length); g.vertex.forEach((v, i) => { for (let k = 0; k < size; k++) a[size * i + k] = data[size * v + k] }); return a }
    const tint = new Float32Array(3 * g.vertex.length)
    g.vertex.forEach((v, i) => tint.fill(shade[v], 3 * i, 3 * i + 3))
    out.setAttribute('position', new Float32BufferAttribute(spread(p, 3), 3))
    out.setAttribute('normal', new Float32BufferAttribute(spread(normal, 3), 3))
    out.setAttribute('color', new Float32BufferAttribute(tint, 3))
    out.setAttribute('uv', new Float32BufferAttribute(g.uv, 2))
    // What lies below `floor` is buried and needs no triangles.
    const hidden = t => [0, 1, 2].every(k => p[3 * g.welded[t + k] + 1] < floor)
    out.setIndex(g.indices.filter((_, i) => !hidden(i - i % 3)))
    return out
  } }
}

/**
 * The same waterline with as few corners as 4 mm allow. The flow and shore
 * bakes measure every cell against every edge of it.
 */
export function plainContour(section, tolerance = 0.004) {
  if (!section?.contours) return section
  const contours = section.contours.map(ring => {
    const keep = new Set([0, ring.length >> 1])
    const split = (a, b) => {
      const p = ring[a], q = ring[b % ring.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1
      let far = tolerance, at = -1
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs((ring[i][0] - p[0]) * dy - (ring[i][1] - p[1]) * dx) / l
        if (d > far) { far = d; at = i }
      }
      if (at < 0) return
      keep.add(at); split(a, at); split(at, b)
    }
    split(0, ring.length >> 1); split(ring.length >> 1, ring.length)
    return ring.filter((_, i) => keep.has(i))
  })
  return { ...section, contours }
}

/**
 * One geometry from many placed stones. Each entry of `piles` is
 * { geometry, matrices, colours } with 16 and 3 numbers per stone. An
 * instanced mesh per form gets shaders of its own for every pass, because
 * three writes the number of instances into the source.
 */
export function heap(piles) {
  let vertices = 0, corners = 0
  for (const { geometry: g, colours } of piles) {
    vertices += g.attributes.position.count * colours.length / 3
    corners += g.index.count * colours.length / 3
  }
  const position = new Float32Array(3 * vertices), normal = new Float32Array(3 * vertices), color = new Float32Array(3 * vertices)
  const uv = new Float32Array(2 * vertices), index = new Uint32Array(corners)
  let v = 0, c = 0
  for (const { geometry: g, matrices: m, colours } of piles) {
    const { position: { array: p, count }, normal: { array: n }, color: { array: tint } } = g.attributes, corner = g.index.array
    for (let s = 0, o = 0; s < colours.length; s += 3, o += 16) {
      const a = m[o], b = m[o + 1], d = m[o + 2], e = m[o + 4], f = m[o + 5], h = m[o + 6], i = m[o + 8], j = m[o + 9], k = m[o + 10]
      // Columns are orthogonal: the inverse transpose divides by their squared lengths.
      const u = 1 / (a * a + b * b + d * d), w = 1 / (e * e + f * f + h * h), q = 1 / (i * i + j * j + k * k)
      for (let t = 0; t < corner.length; t++) index[c++] = v + corner[t]
      uv.set(g.attributes.uv.array, 2 * v)
      for (let t = 0, l = 3 * v; t < 3 * count; t += 3, l += 3) {
        const x = p[t], y = p[t + 1], z = p[t + 2], nx = n[t] * u, ny = n[t + 1] * w, nz = n[t + 2] * q
        position[l] = a * x + e * y + i * z + m[o + 12]
        position[l + 1] = b * x + f * y + j * z + m[o + 13]
        position[l + 2] = d * x + h * y + k * z + m[o + 14]
        const X = a * nx + e * ny + i * nz, Y = b * nx + f * ny + j * nz, Z = d * nx + h * ny + k * nz, r = 1 / Math.sqrt(X * X + Y * Y + Z * Z)
        normal[l] = X * r; normal[l + 1] = Y * r; normal[l + 2] = Z * r
        color[l] = tint[t] * colours[s]; color[l + 1] = tint[t + 1] * colours[s + 1]; color[l + 2] = tint[t + 2] * colours[s + 2]
      }
      v += count
    }
  }
  const out = new BufferGeometry()
  out.setAttribute('position', new BufferAttribute(position, 3))
  out.setAttribute('normal', new BufferAttribute(normal, 3))
  out.setAttribute('color', new BufferAttribute(color, 3))
  out.setAttribute('uv', new BufferAttribute(uv, 2))
  out.setIndex(new BufferAttribute(index, 1))
  return out
}
