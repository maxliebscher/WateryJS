// Polar strip in front of the camera. Each row samples a different range.
// The profile is time independent and can be reused while the eye is fixed.
export function bankProfile(light){
  const width=light?768:1536, height=48
  let east,north,site
  function dirty(place,x,y,altitude){
    if(altitude>=80 || (place===site && east===x && north===y))return false
    site=place
    east=x
    north=y
    return true
  }
  return {width,height,dirty}
}
