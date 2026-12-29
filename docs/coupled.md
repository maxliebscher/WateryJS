# Coupled cascade study

Import `wateryjs/coupled` explicitly. The standard exports and the existing cascade are unchanged. The example is at `examples/coupled.html`. Use `?camera=lip`, `?camera=side` or `?camera=pool`.

```js
import {createSpillway} from 'wateryjs/plunge'
import {createCoupledCascade} from 'wateryjs/coupled'

const spill = createSpillway({width:4.2, centre:0, stage:3.25, start:0, lip:()=>0})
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

On WebGPU call `update` before each camera, using the same simulation time for all views of a frame. Keep the object at the identity transform. The host supplies all solids, lighting environment and cameras. For wetness and deposited light, use `fall.receiver(baseColorNode)` as the color node of a host rock material within the pool footprint. The study assumes a fixed sun direction proportional to (−1.32, .82, .59) and approximates sky reflections. Call `fall.dispose()` when finished.

On WebGL2 the factory returns the existing `createCascade({spill,bed})` sheet. Pass it as `sheet` to the usual water compositor and let that compositor update it. It uses analytic flow, flight, aeration and pool response. It ignores the compute-only inlet and river bed. The film tool requires the compute path.

## Coordinates and boundaries

Lengths are metres. Positive Z follows the river. Each column ends at `spill.lipZ(x)`. The upstream bed callback must include the same stones the host draws. The last row uses `spill.crest(x)`. Keep the lip nearly straight because transverse fluxes connect equal row numbers. The pool begins at `spill.start`. Choose a wide enough downstream extent for all impacts. Outlying deposits clamp to the nearest end. Specify total inflow in cubic metres per second as a pure function. It divides equally over initially wet inlet cells, up to 2 m²/s per wet metre. The outlet drains excess head above the fixed reference pool level. The initial river is primed at 1.2 m/s for positive inflow.

The grid uses 5–7.5 cm cells, up to 512 columns and 4–512 rows per reach. The demo has 56 columns, 40 upstream rows and 72 downstream rows. Initial depths are limited to 2 m, nominal fall to 3.5 m. Keep every wet release above pool level and within the 239-step flight window (about 4.35 m). The reference landing plane does not follow short pool waves. Avoid forcing that floods the lip beyond that range. The history is finite and an overlong trajectory can leave the ledger. The model omits lateral transfer between falling lanes. The optional `ledges` array accepts horizontal shelves with `left`, `right`, `top` and `front` in world metres. Specify one per lane. The last matching shelf wins. When a trajectory intersects a shelf it acquires a downstream impulse. Both the impact station and pool forcing use the deflected path. A subset of the dispersed samples runs over the shelf top and leaves its front in an arc. The shelf approximation retains the original bulk vertical flight time and omits pooling on the shelf.

## What moves

1. A hydrostatically reconstructed local Lax–Friedrichs flux advances depth, two discharges and air content. Solid lateral walls and the upstream pool wall resist outward normal motion. A pairwise flux relaxes basin slopes above 0.58 across the common sill. Each face removes at most a quarter of the donor depth. Subtracting the local hydrostatic pressure leaves a pressure difference proportional to the difference of squared reconstructed depths. Equal levels at rest give zero flux. Neighbouring water levels extend under the drawn stone contact. The two grids use the Swash fixed tick convention and alternate persistent state buffers.
2. Before any display filtering, each outgoing face writes discharge per metre, free elevation, air fraction and speed. A parcel carries q Δx Δt. Linear drag gives the displacement factor (1 − exp(−βt))/β. Longitudinal thickness is q/speed. A closure converts the ratio of launch depth to current thickness, vertical speed, lip air and capillary time √(ρr³/σ) to a scattering fraction. Only the coherent portion uses the existing water sheet grid. Clumps, streaks and edge spray use projected quads stretched along velocity. Three scales of release-time detail stay with each accelerating strand. The leading edge and the frayed tail use the same material label. Sample radii range from 0.14 mm to roughly 0.5 m for a mist puff. The smallest droplets contribute to unresolved extinction. Individual necks are unresolved.
3. At the first crossing of the reference plane, a linear landing stencil is convolved with a five-tap binomial filter along the current and a three-tap filter across it. Axial weights beyond the boundary fold onto the wall. The transverse gather has unit column sums at the banks. Vertical impulse creates a pressure gradient and drives a six-layer velocity and air field with 12.5 cm spacing. Upwind transport includes bubble slip and buoyancy. The surface receives gas and impact foam, advects it and thins it in diverging flow. Staggered pairs of material displacements carry fine detail in the river and pool. A four-second impact ring supplies crown arcs and drifting mist. The secondary particles fade over roughly 2–3 m. The same release labels modulate arrival impulse and a damped wave residual above the finite-volume solution. The residual is visual displacement and is excluded from the volume audit. Coverage and its first age moment travel together. Fresh foam has zero age and the ratio of moment to coverage governs erosion. Foam persists longer at the bank. The river and pool use quadratic B-splines with non-negative weights and analytic tangents, sampled at one third of the cell spacing in this scene. The last river row interpolates the original launch segments. The subsurface model relaxes toward the depth-averaged current and has no incompressible pressure projection. Spray and resolved bubbles sample the fields for display. Secondary spray does not remove a second volume from the ledger.
4. Refracted rays use the lagoon refractive index. Each pool column deposits one unit with four fixed-point bilinear weights on a horizontal receiver. The boundary clamps escaping energy. Eight projected extinction layers accumulate the optical depth of the sheet and its dispersed fraction plus the weighted cross sections of splash samples. The receiver combines light with recent impact wetness. This is a single-direction shadow approximation. It does not solve multiple scattering, arbitrary rock intersections or camera-ray volume transport.
5. The GPU builds 32 far-to-near depth bins, prefixes workgroup counts and scatters individual particles with stable local ranks. The three transparent grids still draw in object order. The spray fades near opaque depth and the displaced pool surface. Dense air and fine breakup use continuous fields. Particle selection is statistical and lacks a full camera-distance density transition.

## Timing, memory and checks

Use a simulation clock that excludes paused wall time. A repeated tick only republishes the camera-dependent display. An earlier time resets and replays from zero. The same pure inputs are required. The CPU keeps fixed typed arrays, offsets and command lists. Each submission still needs fresh WebGPU command and pass encoders and a finished command buffer. Zero total runtime allocations have not been established.

The example uses a 256-byte uniform stride. The host also uses a 64³ R8 noise texture (256 KiB) shared between the bed and rock. The table excludes geometry, renderer internals, the canvas, viewport depth copy and optional readback. The sample counts include inactive slots. All three tiers use the same hydraulic grid and optical model with opacity compensation.

| Tier | Samples | Compute buffers in bytes | RGBA16F atlas |
|---|---:|---:|---|
| High | 49,152 | 5,309,184 | 168 × 1342 |
| Medium | 32,768 | 4,489,984 | 168 × 1050 |
| Low | 18,432 | 3,773,184 | 168 × 794 |

Each 1/240 s tick dispatches reach, arrival, pool and bubbles. Each view adds six dispatches for photons, extinction, particles, publication, prefix and scatter. At eight steps per film frame this gives 38 dispatches for one view and 50 for all three. The previous hardware medians for the pool were 12.0, 8.4 and 6.5 ms. The revised 7, 5 and 3 ms budgets require a new hardware capture.

The film example renders opaque geometry and the hydraulic surfaces to a 1920 × 1080 RGBA16F target with depth. A separate RGBA16F spray target is 960 × 540 for High and Medium and 640 × 360 for Low. The four-tap composite compares linear depths before blending premultiplied samples. Nominal colour storage is 15.82 MiB plus 3.96 MiB (1.76 MiB for Low). The example also uses a 512² fracture tile and a static 512² bank shadow target with depth. An ordinary library draw keeps the inline full-resolution particle path. The reduced-resolution pass is wired in the example, which owns the scene and the output targets.

Run `node tools/coupled-film.mjs fall-frames` with dependencies and desktop Chrome installed. Set the CHROME environment variable to use another Chromium executable. After three seconds of simulated warmup the tool writes 300 PNGs per directory at 1920 × 1080 and 30 samples per second. It rejects a reported fallback adapter. Append `--medium` or `--low` to select the film quality. The optional `--software` flag writes one 864 × 486 frame per view, checks the ledger, holds time and replays. TIME sets its test instant in seconds (default 2.4).

### GPU measurements

The standard film command profiles all three tiers first and writes `gpu-times.json` in the output directory. Use `--timings-only` to skip PNG export. Timestamp queries require device support. Unsupported devices get an explicit unavailable result. The JSON contains samples in milliseconds with their camera and simulation time, plus per-tier summaries. Compare the pool median at `tiers.high.byCamera.batched.pool.sumMs.median` and the corresponding Medium and Low entries. Each camera contributes 20 samples per mode after warm-up. With `--software --timings-only` the smoke test uses one sample per view and mode at 320 × 180.

- **batched** measures the production compute batch and each render pass in submission order, including host geometry. A depth copy can restart a render pass. The reported sum excludes inter-pass gaps, copy commands outside passes, readback and PNG work. The sum only describes GPU pass costs.
- **diagnostic** uses alternate frames, splitting each dispatch into its own pass and summing repeated invocations of each kernel within one frame. It includes extra pass overhead. Browser timer quantization can produce zero for short passes. Use means across samples for those kernels.

The capture code scopes render timestamp instrumentation to the synchronous draw and restores it before readback. The interactive demo does not install it. Timing and PNG export allocate and synchronize outside the simulation loop.

`await fall.measure()` reads back cubic metres in the reach, pool, flight and cumulative outlet. Their sum should equal the initial water plus integrated supply. At tick 620 the final software pair measured a residual of −4.33 × 10⁻⁷ m³ on 20.68227 m³. The prior pause and replay check returned identical ledger values. Readback is asynchronous and allocates only on request. The independent CPU tests include a resting shelf and exposed boulder, Ritter's dry dam break, transport delay, volume, buoyant escape, foam transport, refraction energy and resume.

## Software review

The example uses a 3.25 m head, a 4.2 m wide crest and generated basalt. Only the example imports the rock generator. The following review used software WebGPU.

| Study | Finding and revision |
|---|---|
| Side 1 | Dense white mass with spikes below the waterline. Reduced quad footprint and faded it through the displaced surface. |
| Side 2 | Isolated beads and abrupt side contacts. Grouped velocities by release time and introduced projecting shelves. |
| Side 3 | Ledges split the jet, but the pool looked flat. Added current-following detail, rising gas relief and foam lace. |
| Side 4 | Uniform strands competed with specular highlights on the banks. Varied the streak profile and increased dry rock roughness. |
| Side 5 | Fine filaments caused aliasing. Filtered frequencies in screen space and extended wet trajectories at dry edges. |
| Side 6 | Inspected the revised silhouette in grey before rendering the first motion study. |
| Two-second studies | Compared eight samples including both endpoints. Spread partial particle groups across the entire flight and reduced moss saturation. |

To reproduce eight side frames use `node tools/coupled-film.mjs study --software --side --motion`. The output is a set of PNGs in chronological order. Omit `--motion` for a single side view. The coarse sampling shows changes in distribution and does not resolve every drop trajectory.

In the close views the falling surface originally showed through the upstream reach. The reach now writes depth, shares the measured launch elevation and samples the actual stone triangles. The mist and bubbles previously appeared over the surface as bright points. Their depth fades now account separately for the rocks and for local water height. The projected clumps still look soft at close range. The 7.5 cm crest geometry can show facets and the small-scale spray is statistical.

### Third review

These studies used the software adapter at 864 × 486 for stills and 512 × 288 for each frame of the motion sheet.

| View | Finding and revision |
|---|---|
| Grey side A | Rectangular parcel boundaries. Tapered the sides and frayed the tail inside the quad. |
| Grey side B | Mist bleached out the lower third. Reduced its extinction. |
| Grey side C | A quiet contact line remained. Added arrival-driven waves, spray and local uplift. |
| Grey side D | Regular rock bands distracted from the silhouette. Replaced the periodic material with world-space grain. |
| Grey side E | Uniform foam cells. Mixed cell walls with broken patches according to local foam content. |
| Grey side F | Reviewed the spread from the ledges and the light at the foot before checking motion. |
| Side G | Eight frames from 1.9 to 3.9 s showed moving gaps above persistent drifting mist. |
| Lip and pool H | The gravel repeated in a grid and single cells formed spikes. Used filtered volume noise and distributed the visible uplift across five samples. |
| All views I–J | Reduced glare from wet ledges, lowered the rock support below the bed and increased sky reflection on the river. |
| Side K | Eight Medium samples from 2.4 to 4.4 s showed a wider opening between ropes during the trough. A vertical streak persisted over the pool. |
| Pool L | Hiding the particles left the streak intact. Hiding the coherent sheet removed it. Faded the last triangles at the local pool surface. |

The upstream surface blends the visible bed with a sky approximation. It does not ray-trace bed refraction. Wake locations come from the static bed and their amplitudes depend on the current. The coarse mesh can still show corners around stones. At the foot the mist is a set of moving translucent samples. Against bright water, highlights can still merge.

### Fourth review

Each comparison used consecutive 30 Hz software frames at 640 × 360. The first pair was captured before changing the solver.

| Pair | Observation and action |
|---|---|
| Pool at 2.55 s | The boundary crest moved in discrete peaks. Distributed the landing impulse and reconstructed a smooth surface over the hydraulic grid. |
| Pool and lip at 3.25 s | The network disappeared, but the new foam merged into solid patches. Broke up older rafts and varied the rim coverage. |
| Side and pool at 2.55 s | The reduced spray pass softened the drops and left small gaps at silhouettes. Added a minimum spatial weight to the depth filter. |
| Lip and pool at 3.25 s | The support rocks showed through the bed. Lowered the back wall and increased shallow-water reflection. |
| Three views at 2.55 s | Angled light produced a bright horizontal transition. The old projection concentrated the upper fall in a corner of the extinction map. Projected along the dominant solar axis instead. |
| Medium at 2.4 s | Checked the transition from sunlight to bank shadow and the visibility of the shelf spray. |
| High at 2.55 s | Added short splash trajectories from the ledge and bubble rims at the pool surface. Checked the side and pool cameras again. Fine drops are soft at this preview resolution. |

## Technical references

These are references for the underlying methods. External article retrieval was blocked in the development environment. The empirical closures and tuning in this implementation are local approximations.

- Kopf, Cohen, Lischinski and Uyttendaele (2007), *Joint Bilateral Upsampling*. The example uses a compact depth-guided reconstruction.
- Mikkelsen (2010), *Bump Mapping Unparametrized Surfaces on the GPU*. Surface relief on the host rocks.
- Worley (1996), [A Cellular Texture Basis Function](https://doi.org/10.1145/237170.237267). Earlier cellular foam study, superseded in the fourth review.
- Audusse, Bouchut, Bristeau, Klein and Perthame (2004), [A Fast and Stable Well-Balanced Scheme with Hydrostatic Reconstruction for Shallow Water Flows](https://doi.org/10.1137/S1064827503431090). Wet and dry interfaces.
- LeVeque (2002), *Finite Volume Methods for Hyperbolic Problems*. Numerical fluxes and conservation. Ritter (1892), *Die Fortpflanzung der Wasserwellen*. Dry-bed dam break.
- Eggers (1997), [Nonlinear dynamics and breakup of free-surface flows](https://doi.org/10.1103/RevModPhys.69.865). Inertial capillary scaling.
- Chanson (1997), *Air Bubble Entrainment in Free-Surface Turbulent Shear Flows*. Plunging jets, air and bubble transport.
- Jensen (1996), *Global Illumination using Photon Maps*. Energy carried by photon samples.
- Lokovic and Veach (2000), [Deep Shadow Maps](https://doi.org/10.1145/344779.344958). Depth-dependent transmission.
