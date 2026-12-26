// Air is a coverage sample only. The only isolated visible particles
// are clear water drops, strictly below 4 mm in diameter.
export function filmRadius(radius,metresPerUnit=1){
  return Math.min(radius,.00195/metresPerUnit)
}
