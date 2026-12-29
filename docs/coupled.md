# Coupled cascade study

Import `wateryjs/coupled` explicitly. The standard exports and the existing cascade are unchanged. The example is at `examples/coupled.html`. Use `?camera=lip`, `?camera=side` or `?camera=pool`.

```js
import {createSpillway} from 'wateryjs/plunge'
import {createCoupledCascade} from 'wateryjs/coupled'

const spill = createSpillway({width:4.2, centre:0, stage:1.55, start:0, lip:()=>0})
const fall = await createCoupledCascade({
  renderer, spill, bed:()=>-.7, riverBed:(x,z)=>spill.crest(x),
  inflow:t=>.84+.37*Math.sin(t*2.7), quality:'high'
})
if (fall.object) {
  scene.add(fall.object)
  fall.update(simulationSeconds, camera)
  renderer.render(scene, camera)
}
```

On WebGPU call `update` before each camera, using the same simulation time for all views of a frame. Keep the object at the identity transform. The host supplies all solids, lighting environment and cameras. For wetness and deposited light, use `fall.receiver(baseColorNode)` as the color node of a host rock material within the pool footprint. The study assumes a fixed sun direction proportional to (−.48, 1, −.28) and approximates sky reflections. Call `fall.dispose()` when finished.

On WebGL2 the factory returns the existing `createCascade({spill,bed})` sheet. Pass it as `sheet` to the usual water compositor and let that compositor update it. It uses analytic flow, flight, aeration and pool response. It ignores the compute-only inlet and river bed. The film tool requires the compute path.

## Coordinates and boundaries

Lengths are metres. Positive Z follows the river. Each column ends at `spill.lipZ(x)`. The upstream bed callback must include the same stones the host draws. The last row uses `spill.crest(x)`. Keep the lip nearly straight because transverse fluxes connect equal row numbers. The pool begins at `spill.start`. Choose a wide enough downstream extent for all impacts. Outlying deposits clamp to the nearest end. Specify total inflow in cubic metres per second as a pure function. It divides equally over initially wet inlet cells, up to 2 m²/s per wet metre. The outlet drains excess head above the fixed reference pool level. The initial river is primed at 1.2 m/s for positive inflow.

The grid uses 5–7.5 cm cells, up to 512 columns and 4–512 rows per reach. The demo has 56 columns, 40 upstream rows and 72 downstream rows. Initial depths are limited to 2 m, nominal fall to 3.5 m. Keep every wet release above pool level and within the 239-step flight window (about 4.35 m). The reference landing plane does not follow short pool waves. Avoid forcing that floods the lip beyond that range. The history is finite and an overlong trajectory can leave the ledger. The model omits lateral transfer between falling lanes.

## What moves

1. A hydrostatically reconstructed local Lax–Friedrichs flux advances depth, two discharges and air content. Each face removes at most a quarter of the donor depth. Subtracting the local hydrostatic pressure leaves a pressure difference proportional to the difference of squared reconstructed depths. Equal levels at rest give zero flux. Neighbouring water levels extend under the drawn stone contact. The two grids use the Swash fixed tick convention and alternate persistent state buffers.
2. Before any display filtering, each outgoing face writes discharge per metre, free elevation, air fraction and speed. A parcel carries q Δx Δt. Linear drag gives the displacement factor (1 − exp(−βt))/β. Longitudinal thickness is q/speed. A capillary time proportional to √(ρr³/σ) controls contraction and conversion to drop samples. This is a breakup closure. Individual necks are unresolved. Surface geometry uses the existing water sheet grid.
3. At the first crossing of the reference plane, the full packet splits across two pool rows. Vertical impulse creates a pressure gradient and drives a six-layer velocity and air field with 12.5 cm spacing. Upwind transport includes bubble slip and buoyancy. The surface receives gas and impact foam, advects it and thins it in diverging flow. The subsurface model relaxes toward the depth-averaged current and has no incompressible pressure projection. Spray and resolved bubbles sample the fields for display. Secondary spray does not remove a second volume from the ledger.
4. Refracted rays use the lagoon refractive index. Each pool column deposits one unit with four fixed-point bilinear weights on a horizontal receiver. The boundary clamps escaping energy. Eight projected extinction layers accumulate sheet and dispersed water plus the projected cross sections of secondary spray. The receiver combines light with recent impact wetness. This is a single-direction shadow approximation. It does not solve multiple scattering, arbitrary rock intersections or camera-ray volume transport.
5. The GPU builds 32 far-to-near depth bins, prefixes workgroup counts and scatters individual particles with stable local ranks. The three transparent grids still draw in object order. Dense air and fine breakup use continuous fields. Particle selection is statistical and lacks a full camera-distance density transition.

## Timing, memory and checks

Use a simulation clock that excludes paused wall time. A repeated tick only republishes the camera-dependent display. An earlier time resets and replays from zero. The same pure inputs are required. The CPU keeps fixed typed arrays, offsets and command lists. Each submission still needs fresh WebGPU command and pass encoders and a finished command buffer. Zero total runtime allocations have not been established.

At high quality the demo uses 1,950,464 bytes of explicit compute buffers with a 256-byte uniform stride and one 112 × 426 RGBA16F atlas (381,696 bytes). This excludes geometry, renderer internals, the canvas, MSAA and optional diagnostic readback. Medium uses 2,048 instead of 4,096 particle samples and a 112 × 389 atlas, with area compensation. It keeps all hydraulic and optical grid resolutions. Individual specks can change.

Each 1/240 s tick dispatches reach, arrival, pool and bubbles. Each view adds six dispatches for photons, extinction, particles, publication, prefix and scatter. At eight steps per film frame this gives 38 dispatches for one view and 50 for all three. No hardware timings are available. The 5 ms target is unverified.

Run `node tools/coupled-film.mjs fall-frames` with dependencies and desktop Chrome installed. Set the CHROME environment variable to use another Chromium executable. After three seconds of simulated warmup the tool writes 300 PNGs per directory at 1920 × 1080 and 30 samples per second. It rejects a reported fallback adapter. The optional `--software` flag writes one 768 × 432 frame per view, checks the ledger, holds time and replays. TIME sets its test instant in seconds.

`await fall.measure()` reads back cubic metres in the reach, pool, flight and cumulative outlet. Their sum should equal the initial water plus integrated supply. At 720 software ticks the measured residual was −3.97 × 10⁻⁷ m³ on 20.40463 m³. At tick 3,112 (the last capture instant) it was +1.61 × 10⁻⁶ m³ on 28.86759 m³. Both instants produced identical ledger values after a pause and a replay from zero. Readback is asynchronous and allocates only on request. The independent CPU tests include a resting shelf and exposed boulder, Ritter's dry dam break, transport delay, volume, buoyant escape, foam transport, refraction energy and resume.

## Software review

All three views were inspected at their native software output size each round.

| Round | Five visible problems | Changes |
|---|---|---|
| 1 | Striped floor, repeated banks, horizontal saw teeth, oversized points, sparse impact | Continuous ledge, varied rocks, interpolation in release time, smaller drops, splash trajectories |
| 2 | Faceted highlights, daylight behind crest, smooth pool, narrow foam, evenly scattered splash | Centred normals, ledge backing, foam relief, lateral spread, impact history |
| 3 | Long glints, blocky brightness, straight backing edge, exposed basin end, uniform thin strips | Perturbed normals, bounded light response, shaped crest, rounded bank, ligament contraction |

A later three-second check showed excess foam. Shorter foam life, reduced escape gain and broken coverage helped. The main visible limitations remain broad ribbons, repetitive fine texture, occasional gaps near the lip and limited interaction between transparent layers.

## Technical references

These are references for the underlying methods. External article retrieval was blocked in the development environment. The empirical closures and tuning in this implementation are local approximations.

- Audusse, Bouchut, Bristeau, Klein and Perthame (2004), [A Fast and Stable Well-Balanced Scheme with Hydrostatic Reconstruction for Shallow Water Flows](https://doi.org/10.1137/S1064827503431090). Wet and dry interfaces.
- LeVeque (2002), *Finite Volume Methods for Hyperbolic Problems*. Numerical fluxes and conservation. Ritter (1892), *Die Fortpflanzung der Wasserwellen*. Dry-bed dam break.
- Eggers (1997), [Nonlinear dynamics and breakup of free-surface flows](https://doi.org/10.1103/RevModPhys.69.865). Inertial capillary scaling.
- Chanson (1997), *Air Bubble Entrainment in Free-Surface Turbulent Shear Flows*. Plunging jets, air and bubble transport.
- Jensen (1996), *Global Illumination using Photon Maps*. Energy carried by photon samples.
- Lokovic and Veach (2000), [Deep Shadow Maps](https://doi.org/10.1145/344779.344958). Depth-dependent transmission.
