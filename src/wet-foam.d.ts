export interface FoamPoint { x:number; z:number }
export interface FoamFlow {
  u:number; v:number; air:number; distance:number; nx:number; nz:number
}
export interface WetFoamOptions {
  sample(x:number,z:number,time:number,out:FoamFlow):void
  source(parameter:number,time:number,out:FoamPoint):void
  seed?:number
  maxAirFraction?:number
  capacity?:number
  quality?:'film'|'realtime'
  stiffness?:number
  viscosity?:number
  cohesion?:number
  drag?:number
}
export interface WetFoam {
  advance(seconds:number):void
  readonly count:number
  readonly linkCount:number
  links:Int32Array
  x:Float32Array
  z:Float32Array
  u:Float32Array
  v:Float32Array
  age:Float32Array
  life:Float32Array
  radius:Float32Array
  key:Float32Array
}
export function createWetFoam(options:WetFoamOptions):WetFoam
