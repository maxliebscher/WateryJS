// Cap reconstructed specks below 4 mm. The independent impact model
// samples a separate size distribution for ejected water.
export function filmRadius(radius,metresPerUnit=1){
  return Math.min(radius,.00195/metresPerUnit)
}
