import type {Group} from 'three'

export interface BarrelOptions {
  seed?: number
  quality?: 'realtime' | 'film'
}

export interface Barrel {
  readonly group: Group
  update(seconds: number): void
  dispose(): void
}

export function createBarrel(options?: BarrelOptions): Barrel
