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
schools. Each fish follows a lane with its own turn phase, tail beat and
radius. Its body rolls into turns according to the angular speed of its heading.
The update reuses a single pose object and existing GPU buffers.

## How it works

The generator stitches rings into folded plates, branching skeletons,
hollow chimneys and soft tissue. The same swell phase drives ribbons and
fans with different flexibility along each stem. Short blades sprout in pairs
on the runners between mature shoots. Mangrove props share branching knees
and take separate paths down to the local bed. A height survey estimates
occlusion along eight directions. At construction, the triangles also cast
into a 2048 × 1280 sun-space depth map. Nine depth comparisons per vertex
bake cool shadows into the colours. Near the mangroves, a directional fill
approximates light entering sideways from the channel. This lighting stays fixed as blades sway.
A generated texture packs grain, coral calices, sponge pores and caustics.
High quality also derives local shading normals from the surface gradient.
The water shader integrates moving light bands along each visible ray.

The surface reflects the opaque viewport near the eye. Offscreen directions
fade to water colour. Refracted rays sample a generated canopy on a plane
above the water. External objects are absent from this approximation.

At construction a 10 cm grid records the highest triangle in each cell,
allowing for plant sway. Each school can shift sideways to avoid tall
obstacles. Each fish samples the grid at 128 points around its circuit and
starts climbing before it reaches cover. The surface limits how high it can
swim. Tight passages can still cause clipping and fish do not avoid one another.

Terrain sections share vertex attributes and have separate index buffers
and bounding spheres. Foreground sections span one metre and the distant
banks use two-metre sections. The canopy is culled separately. Approximate submitted
triangle counts below use a 16:9 frustum, the default seed and time 1.5 s.
They include water and count every visible instance once. Transparent
surfaces can require a second pass.

| View | High | Light |
| --- | ---: | ---: |
| Thorns | 1.80 M | 0.57 M |
| Garden | 3.16 M | 1.06 M |
| Roots | 3.64 M | 1.27 M |
| Grass | 1.90 M | 0.74 M |

### Software timing

In headless Chromium with ANGLE SwiftShader and a 640 × 360 viewport,
the Garden view took the following times in milliseconds per frame.
Each run used one warm-up frame at 1.5 s, then three frames spaced 1/60 s
apart in simulation time. Wall time includes camera and habitat updates,
rendering and a synchronous one-pixel WebGL readback. It excludes setup.

| Setting | Drawing buffer | Samples (ms) | Median (ms) |
| --- | --- | --- | ---: |
| High | 640 × 360 | 6660.6, 6702.3, 6590.8 | 6660.6 |
| Light | 480 × 270 | 1111.2, 969.7, 942.7 | 969.7 |

The sample is small and specific to the software renderer. The target of 60 fps at 2560 × 1440 on an RTX 3080
still needs hardware timing. The software checks covered WebGL 2 and a WebGPU
offscreen render. Chromium lost the software device during WebGPU presentation.
Run `node --test test/reef-life.test.mjs` to check geometry, time reversal
and disposal.
