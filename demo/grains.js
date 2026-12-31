import { noise, random, sat, smooth, turn } from './seed.js'
import { lattice as hash } from '../src/swash/beach.js'

// Pixels of the ground and stone textures. No imports but numbers, so that a
// worker can make them while the page builds its scene. See early.js.

// Value noise, 0–1, on a 32³ lattice that repeats. The skin reads it about
// seven million times at load, so it avoids hashes and allocations.
const lattice = Float32Array.from({ length: 32768 }, random(977))
export function value(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  let u = x - i, v = y - j, w = z - k
  u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w)
  const i0 = i & 31, i1 = (i + 1) & 31, j0 = (j & 31) << 5, j1 = ((j + 1) & 31) << 5, k0 = (k & 31) << 10, k1 = ((k + 1) & 31) << 10
  const a = lattice[i0 | j0 | k0], b = lattice[i0 | j1 | k0], c = lattice[i0 | j0 | k1], d = lattice[i0 | j1 | k1]
  const e = a + (lattice[i1 | j0 | k0] - a) * u, f = b + (lattice[i1 | j1 | k0] - b) * u
  const g = c + (lattice[i1 | j0 | k1] - c) * u, h = d + (lattice[i1 | j1 | k1] - d) * u
  const p = e + (f - e) * v
  return p + (g + (h - g) * v - p) * w
}
export const unit = (x, y, z) => { const l = 1 / Math.sqrt(x * x + y * y + z * z); return [x * l, y * l, z * l] }

// Equal-angle cube chart: the cells keep nearly the same size everywhere.
export function cubeChart(face, u, v) {
  const a = Math.tan((u - 0.5) * Math.PI / 2), b = Math.tan((v - 0.5) * Math.PI / 2), s = face & 1 ? -1 : 1
  return face < 2 ? unit(s, b, -s * a) : face < 4 ? unit(a, s, -s * b) : unit(s * a, b, s)
}

/** Colour and relief of worn stone by direction. Moss grows on +Y only. */
export function stonePixels({ moss = false, side = moss ? 400 : 320 } = {}) {
  // Moss needs the finer grid for its torn fringe. `side` is a multiple of 80.
  const gutter = side / 40, tileSize = side + 2 * gutter
  const width = 3 * tileSize, height = 2 * tileSize
  const colour = new Uint8Array(4 * width * height), normal = new Uint8Array(4 * width * height)
  const warm = moss ? 1.03 : 1.015, cool = moss ? 0.9 : 0.965
  const relief = new Float32Array(tileSize * tileSize)
  // The broad fields change slowly; every fourth texel is enough for them.
  const coarse = tileSize / 4 + 1, broad = new Float32Array(coarse * coarse * 5), row = new Float32Array(coarse * 5)
  const ramp = Float64Array.from({ length: tileSize }, (_, i) => Math.tan(((i + 0.5 - gutter) / side - 0.5) * Math.PI / 2))
  for (let face = 0; face < 6; face++) {
    for (let j = 0, o = 0; j < coarse; j++) for (let i = 0; i < coarse; i++, o += 5) {
      const [x, y, z] = cubeChart(face, (4 * i + 0.5 - gutter) / side, (4 * j + 0.5 - gutter) / side)
      const a = value(1.7 * x + 5, 1.7 * y, 1.7 * z), b = value(3.9 * x, 3.9 * y + 9, 3.9 * z), c = value(8.3 * x, 8.3 * y, 8.3 * z + 4)
      broad[o] = 0.5 * a + 0.32 * b + 0.18 * c
      // Two sets of beds dip through the block and fade in and out.
      broad[o + 1] = 2.1 * (0.86 * y + 0.34 * x - 0.38 * z) + 0.42 * a + 0.13 * b
      broad[o + 2] = value(2.6 * x - 7, 2.6 * y, 2.6 * z)
      broad[o + 3] = 0.62 * value(4.6 * x, 4.6 * y, 4.6 * z - 8) + 0.38 * c
      broad[o + 4] = y + 0.16 * x + 1.15 * (broad[o] - 0.5) + 0.5 * (broad[o + 2] - 0.5)
    }
    const s = face & 1 ? -1 : 1, px = (face % 3) * tileSize, py = (face / 3 | 0) * tileSize
    for (let j = 0, i1 = 0; j < tileSize; j++) {
      const line = 5 * coarse * (j >> 2), fv = (j & 3) / 4, q = ramp[j]
      for (let k = 0; k < row.length; k++) row[k] = broad[line + k] + (broad[line + k + row.length] - broad[line + k]) * fv
      for (let i = 0; i < tileSize; i++, i1++) {
        const o = 5 * (i >> 2), fu = (i & 3) / 4
        const body = row[o] + (row[o + 5] - row[o]) * fu, dip = row[o + 1] + (row[o + 6] - row[o + 1]) * fu
        const part = row[o + 2] + (row[o + 7] - row[o + 2]) * fu, spread = row[o + 3] + (row[o + 8] - row[o + 3]) * fu
        const crown = row[o + 4] + (row[o + 9] - row[o + 4]) * fu
        const p = ramp[i], w = 1 / Math.sqrt(1 + p * p + q * q)
        const x = w * (face < 2 ? s : face < 4 ? p : s * p), y = w * (face > 1 && face < 4 ? s : q), z = w * (face < 2 ? -s * p : face < 4 ? -s * q : s)
        const m = value(19 * x, 19 * y, 19 * z), f = value(47 * x, 47 * y, 47 * z)
        const torn = 0.56 * (m - 0.5) + 0.36 * (f - 0.5)
        const bed = dip + 0.03 * (m - 0.5), off = bed - Math.round(bed)
        // Broad tones first, then bands of unequal width along the bedding.
        const band = value(6.2 * bed, 3.5, 0.5) - 0.5
        let l = (0.3 + 0.34 * smooth(0.3, 0.7, body) + 0.24 * band * part + 0.12 * (part - 0.5)) * (0.91 + 0.11 * m + 0.07 * f)
        let h = 0.2 * body + 0.012 * band + 0.011 * m + 0.0032 * f
        // A parting is a worn lip: steep above, running out below.
        if (off > -0.03 && off < 0.2 && part > 0.5) {
          const open = smooth(0.5, 0.68, part), lip = smooth(-0.024, 0.004, off) * (1 - smooth(0.004, 0.2, off))
          l *= 1 - 0.36 * open * lip * lip
          h -= 0.017 * open * lip
        }
        const across = Math.abs(1.3 * x - 0.5 * y + 0.9 * z + 0.2 * body + 0.012 * m - 0.3)
        if (across < 0.022) l += 0.1 * (1 - smooth(0.005, 0.022, across)) * smooth(0.38, 0.56, spread)
        const crust = spread + 0.2 * torn
        let rust = 0
        if (crust > 0.57 && y > -0.35) {
          const lichen = smooth(0.57, 0.62, crust) * smooth(-0.35, 0.3, y)
          l += (0.6 - l) * 0.5 * lichen
          h += 0.002 * lichen
          rust = lichen * smooth(0.62, 0.7, crust)
        }
        // Iron warms some beds; the heart of an old lichen turns ochre.
        const iron = 0.1 * (part - 0.5) + 0.1 * band * part + 0.09 * rust
        let r = l * (warm + 0.06 * (spread - 0.5) + iron), gr = l * (1 + 0.15 * iron), b = l * (cool - 1.1 * iron)
        if (moss) {
          // Thick cushions on the crown, a torn fringe below them, and a thin
          // olive bloom that ties the fringe to the stone.
          // Its noise is turned against the chart axes and stays well above
          // the texel size: aligned to both, the fringe broke into squares.
          const a = 0.8 * x + 0.36 * y - 0.48 * z, c = 0.6 * z + 0.8 * y, e = 0.6 * x - 0.48 * y + 0.64 * z
          const lobe = value(15 * a, 15 * c, 15 * e) - 0.5, tuft = value(38 * a, 38 * c, 38 * e)
          const bloom = smooth(0.2, 0.72, crown + 0.12 * lobe), grow = crown + 0.5 * lobe + 0.24 * (tuft - 0.5)
          r *= 1 - 0.24 * bloom; gr *= 1 - 0.1 * bloom; b *= 1 - 0.36 * bloom
          if (grow > 0.57) {
            const cover = smooth(0.57, 0.69, grow), g = value(70 * a, 70 * c, 70 * e)
            const deep = 0.56 + 0.34 * tuft + 0.16 * (g - 0.5) + 0.5 * (body - 0.5)
            r += (0.2 * deep - r) * cover; gr += (0.3 * deep - gr) * cover; b += (0.085 * deep - b) * cover
            h += (0.006 + 0.006 * tuft + 0.001 * g) * cover + 0.006 * smooth(0.5, 0.9, grow)
          }
        }
        const k = 4 * ((py + j) * width + px + i)
        colour[k] = 255 * sat(r); colour[k + 1] = 255 * sat(gr); colour[k + 2] = 255 * sat(b); colour[k + 3] = 255
        relief[i1] = h
      }
    }
    const t = tileSize, scale = side / 3.2
    for (let j = 0; j < t; j++) {
      const up = j ? -t : 0, down = j < t - 1 ? t : 0
      for (let i = 0, o = j * t, k = 4 * ((py + j) * width + px); i < t; i++, o++, k += 4) {
        const dx = (relief[i ? o - 1 : o] - relief[i < t - 1 ? o + 1 : o]) * scale, dy = (relief[o + up] - relief[o + down]) * scale
        const n = 127 / Math.sqrt(dx * dx + dy * dy + 1)
        normal[k] = 128 + dx * n; normal[k + 1] = 128 + dy * n; normal[k + 2] = 128 + n; normal[k + 3] = 255
      }
    }
  }
  return { width, height, colour, normal }
}

// Build the fine grain once at startup. Tint is supplied by each stone,
// the normal field follows its flaky seams and the chips on the bed.
export function mineralPixels(gravel = false, neutral = false) {
  const n = 512, total = n * n, mask = n - 1
  const rand = random(gravel ? 1718 : 122)
  const colour = new Uint8ClampedArray(4 * total), height = new Float32Array(total)
  const normal = new Uint8ClampedArray(4 * total)
  for (let y = 0, i = 0; y < n; y++) {
    for (let x = 0; x < n; x++, i++) {
      const u = x / n, v = y / n, k = i * 4
      const a = noise(4 * u, 4 * v, 3)
      const b = noise(16 * u, 16 * v, 15)
      const c = noise(32 * (u + 0.04 * a), 32 * v, 31)
      const d = noise(64 * u, 64 * v, 63)
      const e = noise(128 * u, 128 * v, 127)
      const f = noise(256 * u, 256 * v, 255)
      const sand = rand() - 0.5
      const base = 0.29 * a + 0.21 * b + 0.19 * c + 0.13 * d + 0.1 * e + 0.08 * f
      const layers = 3 * v + 2 * u + 1.91 * a + 0.19 * c + 0.041 * e
      const streak = 1 - smooth(0.018, 0.16, Math.abs(Math.sin(turn * layers)))
      const fissure = 1 - smooth(0, 0.035, Math.abs(base - 0.425 + 0.019 * e))
      const lichen = smooth(0.49, 0.69, a * 0.43 + b * 0.27 + c * 0.19 + d * 0.17 + sand * 0.07)
      const quartz = (0.32 * streak * c + 0.28 * smooth(0.68, 0.86, 0.25 * e + 0.47 * f + 0.29 * d))
      const lum = 0.019 + 0.94 * base + 0.17 * sand + 0.24 * (d + f - 1) + quartz - 0.13 * fissure
      colour[k] = 255 * lum * (1.01 + 0.24 * (c - 0.5) - 0.13 * lichen)
      colour[k + 1] = 255 * lum * (1.02 - 0.17 * (b - 0.5) + 0.025 * lichen)
      colour[k + 2] = 255 * lum * (0.98 - 0.23 * (c - 0.5) - 0.42 * lichen)
      colour[k + 3] = 255
      height[i] = base * 2.2 + 0.19 * e + 0.16 * f + 0.081 * sand - 0.16 * fissure + 0.23 * quartz
    }
  }
  if (gravel) {
    // At this scale a rounded, partly buried chip only spans a few texels.
    // The coarser fractions above it have real occlusion and silhouettes.
    for (let stone = 0; stone < 14260; stone++) {
      const u = rand() * n, v = rand() * n
      const r = 1.12 + 6.2 * (rand() ** 4), w = r * (0.46 + 0.46 * rand())
      const angle = rand() * turn, co = Math.cos(angle), si = Math.sin(angle)
      const value = 0.094 + 0.73 * rand(), warmth = rand() - 0.5
      for (let y = Math.floor(v - r - 2); y < v + r + 2; y++) {
        for (let x = Math.floor(u - r - 2); x < u + r + 2; x++) {
          const i = (x & mask) + n * (y & mask)
          const dx = (co * (x - u) + si * (y - v)) / r, dy = (si * (x - u) - co * (y - v)) / w
          const d = dx * dx + dy * dy
          if (d >= 1.75) continue
          const z = Math.sqrt(sat(1 - d))
          const h = 0.92 + 0.29 * r * z + 0.068 * rand()
          const k = i * 4
          if (d > 1 || h < height[i]) {
            if (height[i] < 1.32) {
              const shadow = 0.71 + 0.29 * smooth(0.91, 1.75, d)
              colour[k] *= shadow; colour[k + 1] *= shadow; colour[k + 2] *= shadow
            }
            continue
          }
          height[i] = h
          const c = 255 * value * (0.42 + 0.49 * z + rand() * 0.19)
          colour[k] = c * (1.02 + warmth * 0.55)
          colour[k + 1] = c
          colour[k + 2] = c * (0.95 - warmth * 0.51)
        }
      }
    }
  }
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) {
    const dx = height[y * n + ((x - 1) & mask)] - height[y * n + ((x + 1) & mask)]
    const dy = height[((y - 1) & mask) * n + x] - height[((y + 1) & mask) * n + x]
    const z = gravel ? 0.77 : 0.45, inv = 127 / Math.sqrt(dx * dx + dy * dy + z * z)
    if (neutral || gravel) {
      // Retain mineral value and grain, keep the spectral cast in the water.
      const grey=.25*colour[k]+.62*colour[k+1]+.13*colour[k+2]
      const tint=!neutral?.6:gravel?.16:.09
      for(let c=k;c<k+3;c++)colour[c]=grey+(colour[c]-grey)*tint
    }
    normal[k] = 128 + dx * inv
    normal[k + 1] = 128 + dy * inv
    normal[k + 2] = 128 + z * inv
    normal[k + 3] = 255
  }
  return { width: n, height: n, colour: new Uint8Array(colour.buffer), normal: new Uint8Array(normal.buffer) }
}

// Fine sand grain: colour speckle and a matching normal map, 0.55 m tile.
export function sandPixels(seed, size = 512) {
  const height = new Float32Array(size * size), colour = new Uint8Array(size * size * 4), normal = new Uint8Array(size * size * 4)
  const wrap = v => (v + size) % size
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = y * size + x
    // Periodic value noise at a few scales.
    let hgt = 0
    for (const [f, a] of [[8, .45], [32, .3], [128, .25]]) {
      const fx = x * f / size, fy = y * f / size
      const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j
      const p = (a1, b1) => hash(seed + f, ((a1 % f) + f) % f, ((b1 % f) + f) % f)
      const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v)
      hgt += a * (p(i, j) * (1 - su) * (1 - sv) + p(i + 1, j) * su * (1 - sv) + p(i, j + 1) * (1 - su) * sv + p(i + 1, j + 1) * su * sv)
    }
    height[k] = hgt
  }
  // Sparse grains and shell bits, 1–3 px.
  const grains = Math.round(size * size * .06)
  for (let g = 0; g < grains; g++) {
    const cx = hash(seed ^ 0x51, g, 1) * size, cy = hash(seed ^ 0x51, g, 2) * size
    const r = .7 + 1.6 * hash(seed ^ 0x51, g, 3) ** 2, bump = .35 + .5 * hash(seed ^ 0x51, g, 4)
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const d = Math.hypot(dx + (cx % 1) - .5, dy + (cy % 1) - .5)
      if (d < r) height[wrap(Math.floor(cy) + dy) * size + wrap(Math.floor(cx) + dx)] += bump * Math.sqrt(1 - (d / r) ** 2) * .5
    }
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = y * size + x, q = 4 * k
    const n = hash(seed ^ 0x77, x, y)
    let tone = .86 + .22 * (height[k] - .5)
    if (n < .035) tone *= .45 + 6 * n
    else if (n > .975) tone *= 1.22
    const warm = hash(seed ^ 0x99, x >> 1, y >> 1)
    colour[q] = Math.min(255, 255 * tone * (1 + .04 * (warm - .5)))
    colour[q + 1] = Math.min(255, 255 * tone)
    colour[q + 2] = Math.min(255, 255 * tone * (1 - .05 * (warm - .5)))
    colour[q + 3] = 255
    const hx = height[y * size + wrap(x + 1)] - height[y * size + wrap(x - 1)]
    const hy = height[wrap(y + 1) * size + x] - height[wrap(y - 1) * size + x]
    const s = 2.2, len = Math.hypot(hx * s, hy * s, 1)
    normal[q] = 128 + 127 * (-hx * s / len)
    normal[q + 1] = 128 + 127 * (-hy * s / len)
    normal[q + 2] = 128 + 127 / len
    normal[q + 3] = 255
  }
  return { colour, normal, width: size, height: size }
}
