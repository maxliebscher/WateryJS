import { DataTexture, LinearMipmapLinearFilter, LinearFilter, RepeatWrapping } from 'three'
import { filled } from './early.js'
import { mineralPixels } from './grains.js'

export function tile(data, width, height = width) {
  const map = new DataTexture(data, width, height)
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.anisotropy = 4
  if (data) map.needsUpdate = true
  return map
}

/** Fine grain of stone, or of a gravel bed. */
export function mineral(gravel = false, neutral = false) {
  return filled('mineral', [gravel, neutral], mineralPixels, tile)
}
