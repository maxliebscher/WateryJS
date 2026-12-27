import { bakeWaveAtlasCPU, waterBands } from '../spectrum.js'

// Four independent periodic relief fields. Bake the short octaves once so
// even the fine structure of a creek costs one filtered read per scale.
export function relief(seed = 7321, size = 512) {
  const values = new Float32Array(size * size * 4)
  const grid = new Float32Array(size * size)
  for (let channel = 0; channel < 4; channel++) {
    for (let n = 8; n <= size; n *= 2) {
      for (let i = 0; i < n*n; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        grid[i] = seed / 4294967296 - .5
      }
      const weight = 175 * (8/n)**(channel === 3 ? .61 : 1.15)
      for (let y = 0; y < size; y++) {
        const v = y*n/size, j = Math.floor(v), b = (v-j)**2*(3-2*(v-j))
        const row = j*n, next = ((j+1)%n)*n
        for (let x = 0; x < size; x++) {
          const u = x*n/size, i = Math.floor(u), a = (u-i)**2*(3-2*(u-i)), k = (i+1)%n
          values[(y*size+x)*4+channel] += weight * (
            (grid[row+i]*(1-a)+grid[row+k]*a)*(1-b) +
            (grid[next+i]*(1-a)+grid[next+k]*a)*b)
        }
      }
    }
  }
  return Uint8Array.from(new Uint8ClampedArray(values.map(x => x+128)))
}

export function seaAtlas(light) {
  const bands = waterBands.map(b => ({...b, n:light ? 64 : 128, frames:light ? 32 : 96}))
  return {size:bands[0].n, frames:bands[0].frames, data:bakeWaveAtlasCPU(undefined,0,bands)}
}
