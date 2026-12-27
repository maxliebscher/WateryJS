# Reef life

Run `npm run dev` and open [the reef study](../examples/reef-life.html).
The four buttons place the eye over the crown-of-thorns colony, the coral garden,
the prop roots and the seagrass bed. **Dive** follows one continuous out-and-back
path. It reaches the meadow in about 33 seconds.

For a repeatable frame use `/examples/reef-life.html?view=roots&time=1.5`.
The other view names are `thorns`, `garden`, `grass` and `dive`. Omit
`time` to animate. The default uses WebGL 2 through Three's WebGPURenderer.
Add `gpu=1` to let Three select WebGPU with its WebGL fallback.
Use `quality=light` for fewer subdivisions, plants and fish, no MSAA and
75% linear resolution. A seed is repeatable within a quality level.

Animated High starts with a coarse but live version of the same colonies.
A module worker builds the full terrain and transfers its typed buffers,
fish clearance profiles and a compact copy of the sun depth map. The swap can cause a visible change in detail
and a pause while uploading buffers. Light and fixed-time views build
their requested geometry directly.

## Use in a Three scene

```js
import {createReefLife} from 'wateryjs/reef-life'

const reef = createReefLife({seed: 423, light: false})
scene.add(reef.group)
camera.position.set(0, 1.05, 1.45)
camera.lookAt(0, .35, -.5)
renderer.setAnimationLoop(ms => {
  reef.update(ms * .001)
  renderer.render(scene, camera)
})

// When leaving the scene
function leave() {
  renderer.setAnimationLoop(null)
  scene.remove(reef.group)
  reef.dispose()
}
```

Use a perspective camera with a near plane around 0.025 and a far plane
of at least 60. The group includes the surrounding water and sky. Keep it
at the world origin. Y is up, the water level is 2.14 m and the path runs
along positive X from 0 to 15 m. Construction is synchronous and can take
several seconds. Build once during loading. The update takes absolute seconds,
writes a shared time uniform and updates existing instance matrices in six
schools, one passing banner fish and a group of juveniles. The juveniles
shelter behind table branches. Adults follow lanes with their own turn phase, tail beat and
radius. Each body rolls according to the angular speed of its heading.
The update reuses a single pose object and existing GPU buffers.

For progressive loading, pass `preview: true` to the first construction.
Build the full reef with the same seed and quality in a worker and send
its `detail()` payload to `refine(payload)` on the first instance. See
[the worker](../examples/reef-detail.js) for the transfer list. Transferring
the buffers detaches them from the worker mesh. Apply the result before
the next update. The original materials and school instances stay live.

## How it works

The generator stitches rings into folded plates, branching skeletons,
hollow chimneys and soft tissue. Plate margins carry pale ridges, calices
and patches of worn skeleton. The shared swell drives ribbons and fans.
A second current travels diagonally through the meadow. Short blades sprout in pairs
on the runners between mature shoots. Channels through the meadow expose
shell sand and gravel around the stars. Jointed green algae and branching
red algae grow along the edges. Paired marginal plates follow the sea star rays over the gravel.
Mangrove props share branching knees
and take separate paths down to the local bed. A coverage field around each
root leaves channels in its sponge crust. Daughter roots start along the
parent tangent. Raised vents follow the thicker sponge lobes, and crowded
coral colonies form nested upright scrolls on the slope. Barnacles grow from the local
wood and sponge surfaces. Clusters of ribbed oyster shells follow the props
down to the bed. Meadow star arms follow nearby gravel heights.

A height survey estimates
occlusion along eight directions. At construction, the triangles also cast
into a 2048 × 1280 sun-space depth map. Nine depth comparisons per vertex
bake cool shadows into the colours. Moving fish sample four depths per texel
from a 512 × 320 copy of that map. Red light attenuates faster than blue
with distance from the camera. Near the mangroves, a directional fill
approximates light entering sideways from the channel. This lighting stays fixed as blades sway.
A generated texture packs grain, coral calices, sponge pores and caustics.
High quality also derives local shading normals from the surface gradient.
Two displaced caustic patterns weaken with depth and incident angle.
Light shafts integrate over the submerged part of the view ray.

The two wave slopes fade as the pixel footprint grows. The reflection samples
a mip level based on how many screen pixels project into each surface pixel.
Water-to-air Fresnel reflectance reaches one at the critical angle.
Outside the window the surface reflects the opaque viewport. Offscreen directions
fade to water colour. Refracted rays sample a generated canopy on a plane
above the water. External objects are absent from this approximation.

At construction a 10 cm grid records the highest triangle in each cell,
allowing for plant sway. During setup each swimmer after the first chooses
among 32 combinations of phase, height and radius. The score uses the
distance to the closest existing swimmer at the narrow end of the circuit.
Schools shift sideways to avoid tall obstacles. Each adult samples the grid
at 128 points and starts climbing before it reaches cover. Climbs preserve
some height separation within the school, subject to surface clearance.
Adjacent turns between Thorns and Garden use separate depth ranges.
With the default seed the closest centre separation across the three
adjusted pairs was 0.49 m on High and 0.59 m on Light in a 60-second
sample at 30 Hz. Other seeds can shift lanes when avoiding obstacles.
There is no runtime collision solver.

Terrain sections share vertex attributes and have separate index buffers
and bounding spheres. Foreground sections span one metre and the distant
banks use two-metre sections. The canopy is culled separately. Approximate submitted
triangle counts below use a 16:9 frustum, the default seed and time 1.5 s.
They include water and count every visible instance once. Transparent
surfaces can require a second pass.

| View | High | Light |
| --- | ---: | ---: |
| Thorns | 2.78 M | 0.88 M |
| Garden | 4.51 M | 1.58 M |
| Roots | 5.25 M | 1.74 M |
| Grass | 2.55 M | 1.05 M |

### Software timing

Timing used revision `9db18ab`.
A cold navigation to animated Roots on High at 640 × 360 used local modules
and a synchronous one-pixel WebGL readback in headless Chromium on SwiftShader.
The earlier synchronous build at `84b106b` reached its first image at 19.75 s.
The progressive build reached its first animated image at 8.45 s, including
3.72 s constructing the coarse geometry. With rendering continuing during
construction, the first refined readback completed at 47.67 s. This saves
time to first interaction at the expense of additional work before full detail.
The single-run comparison includes shader compilation and software rendering.

In headless Chromium with ANGLE SwiftShader and a 640 × 360 viewport,
the Garden view took the following times in milliseconds per frame.
Each run used one warm-up frame at 1.5 s, then three frames spaced 1/60 s
apart in simulation time. Wall time includes camera and habitat updates,
rendering and a synchronous one-pixel WebGL readback. It excludes setup.

| Setting | Drawing buffer | Samples (ms) | Median (ms) |
| --- | --- | --- | ---: |
| High | 640 × 360 | 11232.0, 10412.9, 12478.5 | 11232.0 |
| Light | 480 × 270 | 1971.2, 2035.3, 1571.3 | 1971.2 |

The sample is small and specific to the software renderer. The target of 60 fps at 2560 × 1440 on an RTX 3080
still needs hardware timing. The software checks covered WebGL 2 and a WebGPU
offscreen render. Chromium lost the software device during WebGPU presentation.
Run `node --test test/reef-life.test.mjs` to check geometry, time reversal
and disposal. The transfer test also checks the upgraded fish poses against a direct build.
