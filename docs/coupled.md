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

On WebGL2, including a WebGPU renderer using the WebGL backend, the factory returns the existing `createCascade({spill,bed})` sheet. Pass it as `sheet` to the usual water compositor and let that compositor update it. It uses analytic flow, flight, aeration and pool response. It ignores the compute-only inlet and river bed. The film tool requires the compute path.

## Coordinates and boundaries

Lengths are metres. Positive Z follows the river. Each column ends at `spill.lipZ(x)`. The upstream bed callback must include the same stones the host draws. The last row uses `spill.crest(x)`. Keep the lip nearly straight because transverse fluxes connect equal row numbers. The pool begins at `spill.start`. Choose a wide enough downstream extent for all impacts. Outlying deposits clamp to the nearest end. Specify total inflow in cubic metres per second as a pure function. It divides equally over initially wet inlet cells, up to 2 m²/s per wet metre. The outlet drains excess head above the fixed reference pool level. The initial river is primed at 1.2 m/s for positive inflow.

An optional entry in `ledges` describes the horizontal interval `[left,right]`, the first contact elevation `top`, the downstream coordinate `front`, and an optional wall sampler `profile(x,y)` returning Z. Supply a finite `rim` elevation above pool level for each contiguous sampled strip that shares drainage. Omit it to keep a lane independent. The demo derives these values by raycasting the same triangles that it draws. The rock dependency is confined to the example.

In the example, the same incision function sets the setback and elevation of the worn lip, the end of the river grid and the visible rock edge. Only thin launches near the bank lose outward momentum to adhesion. The measured discharge is unchanged. For vertical arrival speed v, the axial impact weights are [s, 2+2s, 12−6s, 2+2s, s] / 16 with s a smooth step from 1 to 8 m/s. They sum to one throughout the transition. The transverse stencil is unchanged.

At setup, adjacent strips drain to local lows separated by at least 24 cm, with divides at the intervening ridges. Flat shelves have no preferred outlet. The first two pool rows store the drainage map and inverse ranges in unused terrain components. A launch passing within one cell of the front retains its own column. At landing the workgroup checks all possible source lanes for each flagged age, so simultaneous arrivals at one notch each contribute once. The path uses the original free-fall clock. Lateral gathering and surface adhesion approximate the film on a shelf without a separate shallow-water solve there.

The grid uses 5–7.5 cm cells, up to 512 columns and 4–512 rows per reach. The demo has 56 columns, 40 upstream rows and 72 downstream rows. Initial depths are limited to 2 m, nominal fall to 3.5 m. Keep every wet release above pool level and within the 239-step flight window (about 4.35 m). The reference landing plane does not follow short pool waves. Avoid forcing that floods the lip beyond that range. The history is finite and an overlong trajectory can leave the ledger. The model omits lateral transfer between falling lanes. The optional `ledges` array accepts horizontal shelves with `left`, `right`, `top` and `front` in world metres. Specify one per lane. The last matching shelf wins. The host may supply an optional `profile(x,y)` on a shelf. It returns the Z of the forward rock face in metres, sampled once at grid intervals from the shelf down. The film example probes its existing geometry. The running maximum bridges recesses. Releases run over the top, track the face and peel off into branches. The sheet, extinction and pool deposition share this centreline. The original free-drop distance parametrises the detour so that the landing tick stays exact. This kinematic approximation omits ponding and a separate residence time on rock.

## What moves

1. A hydrostatically reconstructed local Lax–Friedrichs flux advances depth, two discharges and air content. Solid lateral walls and the upstream pool wall resist outward normal motion. A pairwise flux relaxes basin slopes above 0.58 across the common sill. Each face removes at most a quarter of the donor depth. Subtracting the local hydrostatic pressure leaves a pressure difference proportional to the difference of squared reconstructed depths. Equal levels at rest give zero flux. Neighbouring water levels extend under the drawn stone contact. The two grids use the Swash fixed tick convention and alternate persistent state buffers.
2. Before any display filtering, each outgoing face writes discharge per metre, free elevation, air fraction and speed. A parcel carries q Δx Δt. Linear drag gives the displacement factor (1 − exp(−βt))/β. Longitudinal thickness is q/speed. A closure converts the ratio of launch depth to current thickness, vertical speed, lip air and capillary time √(ρr³/σ) to a scattering fraction. The material grid continues down to the local pool surface. For a release interval Δt, vertical separation grows approximately as |vᵧ| Δt. Neighbouring launch points share a lateral excursion, with finer scales of thickness and torn coverage evaluated in the same coordinates. The optical model approximates extinction as exponential in thickness with separate liquid and aeration terms. Holes change visual coverage only. Velocity-aligned quads represent shed drops, splash, bubbles and mist. Drop radii start at 0.17 mm on the curtain. Mist puffs reach roughly half a metre. The smallest droplets contribute to unresolved extinction. Individual necks are unresolved.
3. At the first crossing of the reference plane, a linear landing stencil is convolved with a five-tap filter along the current that widens with impact speed and a three-tap filter across it. Axial weights beyond the boundary fold onto the wall. The transverse gather has unit column sums at the banks. Vertical impulse creates a pressure gradient and drives a six-layer velocity and air field with 12.5 cm spacing. Upwind transport includes bubble slip and buoyancy. The surface receives gas and impact foam, advects it and thins it in diverging flow. Staggered pairs of material displacements carry fine detail in the river and pool. A four-second impact ring supplies crown arcs and drifting mist. The secondary particles fade over roughly 2–3 m. The same release labels modulate arrival impulse and a damped wave residual above the finite-volume solution. The residual is visual displacement and is excluded from the volume audit. Coverage and its first age moment travel together. Fresh foam has zero age and the ratio of moment to coverage governs erosion. Foam persists longer at the bank. The river and pool use quadratic B-splines with non-negative weights and analytic tangents, sampled at one third of the cell spacing in this scene. The last river row interpolates the original launch segments. The subsurface model relaxes toward the depth-averaged current and has no incompressible pressure projection. Spray and resolved bubbles sample the fields for display. Secondary spray does not remove a second volume from the ledger.
4. Refracted rays use the lagoon refractive index. Each pool column deposits one unit with four fixed-point bilinear weights on a horizontal receiver. The boundary clamps escaping energy. Eight projected extinction layers accumulate the optical depth of the sheet and its dispersed fraction plus the weighted cross sections of splash samples. The receiver combines light with recent impact wetness. This is a single-direction shadow approximation. It does not solve multiple scattering, arbitrary rock intersections or camera-ray volume transport.
5. The GPU builds 32 far-to-near depth bins, prefixes workgroup counts and scatters individual particles with stable local ranks. The three transparent grids still draw in object order. The spray fades near opaque depth and the displaced pool surface. Dense air and fine breakup use continuous fields. Particle selection is statistical and lacks a full camera-distance density transition.

## Timing, memory and checks

Use a simulation clock that excludes paused wall time. A repeated tick only republishes the camera-dependent display. An earlier time resets and replays from zero. The same pure inputs are required. The CPU keeps fixed typed arrays, offsets and command lists. Each submission still needs fresh WebGPU command and pass encoders and a finished command buffer. Zero total runtime allocations have not been established.

The example uses a 256-byte uniform stride. The host also uses a 64³ R8 noise texture (256 KiB) shared between the bed and rock. The table excludes geometry, renderer internals, the canvas, viewport depth copy and optional readback. The sample counts include inactive slots. All three tiers use the same hydraulic grid and optical model with opacity compensation.

| Tier | Samples | Compute buffers in bytes | RGBA16F atlas |
|---|---:|---:|---|
| High | 24,576 | 4,080,512 | 168 × 903 |
| Medium | 16,384 | 3,670,912 | 168 × 757 |
| Low | 9,216 | 3,312,512 | 168 × 629 |

Each 1/240 s tick uses two dispatches. Supply updates the reach and tests all possible arrivals in parallel across each lane. The river writes the age-zero slot. The landing groups only read ages 1–239. Eight 32-bit masks record crossings and a single writer visits the set bits in increasing age order. The second dispatch advances the pool and bubbles from the same old state into separate ranges. The diagnostic mode preserves the four individual kernels for comparison.

Each view needs six further dispatches. At eight steps per film frame that gives 22 dispatches for one view and 34 for all three at the same instant, down from 38 and 50. The supplied 1080p High measurements for 9b0a645 were 2.34 ms side, 1.55 ms lip and 2.73 ms pool with 0.13 ms for the complete production compute pass. The 3.5 ms figure belongs to the earlier 38-dispatch implementation. The pass boundary includes all eight ticks in both versions. Dispatch count alone is a poor predictor of GPU time. Previously a single group scanned all bins, with each lane serially reading and then exchanging up to 768 counters. The current prefix uses a group per bin with up to three counters per lane, and ranks use bit counts. Arrival work was also redistributed and cumulative extinction is cached. Attributing the ratio to individual changes would require controlled measurements on the same adapter. The new film passes need fresh hardware measurements.

The film example renders the canyon and reach at 1920 × 1080, then the connected curtain and sorted spray at 1920 × 1080 for High, 960 × 540 for Medium and 640 × 360 for Low. Thin strands read a displaced scene sample. Thick parcels attenuate light with their optical depth. The last hydraulic pass resolves the basin at full size. It projects reflection rays to the bank or curtain and samples both earlier targets. Offscreen rays fall back to sky colour. The bed uses a distorted scene sample with coloured attenuation. These are screen-space approximations and can miss occluded objects. The final composite filters reduced-resolution spray with four depth-weighted taps and reads High directly. Nominal RGBA16F colour storage for the three targets is 47.46, 35.60 or 33.40 MiB respectively, excluding depth. The example also uses a 512² fracture tile and a static 512² bank shadow target with depth. An ordinary library draw keeps the inline full-resolution particle path.

Run `node tools/coupled-film.mjs fall-frames` with dependencies and desktop Chrome installed. Set the CHROME environment variable to use another Chromium executable. After three seconds of simulated warmup the tool writes 300 PNGs per directory at 1920 × 1080 and 30 samples per second. It rejects a reported fallback adapter. Append `--medium` or `--low` to select the film quality. The optional `--software` flag writes one 864 × 486 frame per view, checks the ledger, holds time and replays. TIME sets its test instant in seconds (default 2.4).

### GPU measurements

The standard film command profiles all three tiers first and writes `gpu-times.json` in the output directory. Use `--timings-only` to skip PNG export. Timestamp queries require device support. Unsupported devices get an explicit unavailable result. The production pass keys are `compute`, `canyonAndReach`, `curtainAndSpray`, `basinSurface` and `composite`. Restarted render intervals accumulate under their stage. Hardware capture prints each median in ms. Use `sumMs` for the overall median since the separate medians need not add up. The JSON contains samples in milliseconds with their camera and simulation time, plus per-tier summaries. Compare the pool median at `tiers.high.byCamera.batched.pool.sumMs.median` and the corresponding Medium and Low entries. Each camera contributes 20 samples per mode after warm-up. With `--software --timings-only` the smoke test uses one sample per view and mode at 320 × 180.

During profiling each frame records `coverage` with start and end ticks, actual compute pass count, dispatch count and per-pipeline counts. The capture fails on an unstamped compute pass, an unexpected pipeline sequence or a missing tick. `computeSpanMs` runs from the first compute timestamp to the last and includes gaps between diagnostic passes. It equals the single production compute interval in batched mode. Uniform uploads and the energy buffer clear precede this interval.

- **batched** measures the production compute batch and each render pass in submission order, including host geometry. A depth copy can restart a render pass. The reported sum excludes inter-pass gaps, copy commands outside passes, readback and PNG work. The sum only describes GPU pass costs.
- **diagnostic** uses alternate frames, splitting each dispatch into its own pass and summing repeated invocations of each kernel within one frame. It includes extra pass overhead. Browser timer quantization can produce zero for short passes. Use means across samples for those kernels.

### Where the compute time goes

Compare `tiers.high.compute.productionMs.median` and `tiers.low.compute.productionMs.median` with the compute budgets. The four entries in `compute.diagnosticPercent` divide the measured mean diagnostic compute time as follows.

| JSON field | Work per frame at 30 Hz |
|---|---|
| launch | Eight river steps and eight sets of flight-window tests. Each lane needs four rounds of 64 parallel tests. |
| basin | Eight surface and foam steps over 4,032 cells and eight gas updates across 24,192 voxels. |
| lightAndSurface | Refracted packet deposition, shadow weights and publication of the river, pool and falling grid. |
| sprayAndOrdering | Particle generation, depth-bin scans, light accumulation and ordered atlas writes. Counts scale from 24,576 to 9,216. |

Low retains the same hydraulic and bubble grids. Its largest reduction is in the last group. A parallel scan in each of 32 bins replaces the serial workgroup-count walk. Two 32-bit masks per bin give each sample its stable local rank. Alongside the scan, one invocation per light column accumulates eight optical weights in place. Every subsequent surface or particle sample reads one transmittance value. This reuses the extinction storage and costs 128 additional bytes for bin totals. Diagnostic shares include extra dispatch and timestamp costs. Use the production batch for acceptance.

The capture code scopes render timestamp instrumentation to the synchronous draw and restores it before readback. The interactive demo does not install it. Timing and PNG export allocate and synchronize outside the simulation loop.

`await fall.measure()` reads back cubic metres in the reach, pool, flight and cumulative outlet. Their sum should equal the initial water plus integrated supply. At tick 620 the High software pair measured a residual of −4.33 × 10⁻⁷ m³ on 20.68227 m³. The Low capture at tick 612 measured −4.33 × 10⁻⁷ m³ on 20.64690 m³ and returned identical values after pausing and replaying. Readback is asynchronous and allocates only on request. The independent CPU tests include a resting shelf and exposed boulder, Ritter's dry dam break, transport delay, volume, buoyant escape, foam transport, refraction energy and resume.

## Software review

The example uses a 3.25 m head, a 4.2 m wide crest and generated basalt and granite. Only the example imports the rock generator. The following review used software WebGPU.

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

### Fifth review

Consecutive software frames at 704 × 396 were compared at 30 Hz. At the lip, proximity to the stone bed, velocity and the height difference ahead control bow crests and breaking patches. Dry cells under the rocks extend material displacement as well as elevation. The last two river rows only inspect bed heights in their own lane. This removed a spurious white line across the crest. The upper reach and the end of the sill are screened by rock.

At the pool, a sample of the strike history drives radial crests with trailing depressions. These are display displacements. The foam age and coverage still come from the transport pass. The crown splats use a 1/60 s shutter interval, a narrow highlight with exposure along the trajectory. The foam detail and disturbed mist edge are statistical. The bank includes detached blocks with matching fracture faces. The first inserts obscured a shelf in the side view and were moved back. The Low check exposed a vertical stripe on the upstream boulder. The receiver now fades the pool's projected energy at the basin limits and above the pool. At reduced resolution individual droplets can still merge into the spray.

## Close camera review

The comparison uses High at 1920 × 1080 and 3 s for all three views on a software adapter. Local frames stay outside the package.

| Pass | Observation and change |
| --- | --- |
| Baseline and 1 | At pool height the old half-size layer blurred the strands and left bright rings. Restored native High sample density, split the parcel into threads and gaps, and replaced circular drop rims with exposure highlights. The lip kept its flat orange background. |
| 2 | Removing the spray revealed an open slot below the right shelf. A backing block closed the rectangular window at about (1550, 420). The basin reflected the fall, but its reflection was grainy. The pool charts now reset every 120 ticks with a 60-tick offset. The upstream period remains 336 ticks. |
| 3 | Filtered the reflected spray over five samples. The side view showed oversized moss and the lip view showed evenly spaced bedding. The paired bank faces and moving fern groups stayed attached. |
| 4 | Thinned the moss, broke the continuous seams and added wavelength-dependent scattering beneath the cloud bank. Broadened the support of the rising rings so a disturbance fades before leaving its group of columns. |

The foam field supplies coverage and age. The smaller holes come from warped noise on the two advected charts. The optical detail does not track individual bursting bubbles. The primary bow uses the angle between the eye direction from the mist and the sun, with the red edge near 42 degrees. Its intensity follows the light and mist opacity.

## Native detail comparison

The pixel footprint suppresses fibres too small to resolve. All tiers use the original release labels, depth bins and sheet gaps. The film pass samples the opaque scene once per visible curtain fragment for refraction.

The shelf and impact use the same release-time clump weights. The fast boil follows recent impulse. Foam persists in a separate advected field after the displacement dissipates. The short-wave equation has a restoring term for uniform displacement. This prevents a persistent height offset even when the spatial Laplacian vanishes. The surface receives part of the horizontal impulse, with full forcing in the submerged plume. The head-dependent outlet remains capped at a quarter of its cell volume per tick. The river uses the curl of a baked separation field to move fine tracers around exposed stones without changing the finite-volume flux.

The usual capture command also writes `near/0000.png` and matching sheets at frames 60, 120, 180, 240 and 299. Each shows side and pool crops at one source pixel per output pixel. Append `--compare=previous-directory` to prepend the corresponding pair from an earlier capture of matching resolution. Keep input and output directories separate. `near/comparison.json` reports crop coordinates, the fraction above 220, mean absolute horizontal neighbour contrast and, with a reference, mean absolute paired difference. These use encoded (R + 2G + B)/4 on a 0–255 scale. They quantify image changes. Photographic quality still requires visual inspection. Crops are taken after encoding, outside the timer. `tiers.high.belowTarget` checks all three full-frame batched medians against 3 ms, or is null without hardware timestamps. Software inspection can use `--software --native` at 1920 × 1080.

### Round seven checks

Compared the 3 s side and pool views against the previous capture at 1920 × 1080. The first pass isolated the projected layer. The second showed that the integrated wave residual could hold a long-lived offset and the ideal shelf missed parts of the host face. The third used sampled profiles and exposed steps in the wet band. The fourth interpolated the contact height, reduced the projected mist area and compared native crops. A final native detail check at the right shelf confirmed that remembering upstream aeration removed a spurious triangle as a strand slowed down.

The software ledger at tick 720 reported a residual of −2.12 × 10⁻⁷ m³ on 21.17092 m³. Pause and rewind matched. Mist keeps half as many long-lived samples with twice their optical weight. Its quads omit the low-density periphery. Dispatch counts and buffer sizes are unchanged. The high-tier time target still needs a hardware capture.

## Technical references

These are references for the underlying methods. External article retrieval was blocked in the development environment. The empirical closures and tuning in this implementation are local approximations.

- Blelloch (1990), *Prefix Sums and Their Applications*. Parallel scan and stable offset construction.
- Kopf, Cohen, Lischinski and Uyttendaele (2007), *Joint Bilateral Upsampling*. The example uses a compact depth-guided reconstruction.
- Mikkelsen (2010), *Bump Mapping Unparametrized Surfaces on the GPU*. Surface relief on the host rocks.
- Worley (1996), [A Cellular Texture Basis Function](https://doi.org/10.1145/237170.237267). Earlier cellular foam study, superseded in the fourth review.
- Audusse, Bouchut, Bristeau, Klein and Perthame (2004), [A Fast and Stable Well-Balanced Scheme with Hydrostatic Reconstruction for Shallow Water Flows](https://doi.org/10.1137/S1064827503431090). Wet and dry interfaces.
- LeVeque (2002), *Finite Volume Methods for Hyperbolic Problems*. Numerical fluxes and conservation. Ritter (1892), *Die Fortpflanzung der Wasserwellen*. Dry-bed dam break.
- Eggers (1997), [Nonlinear dynamics and breakup of free-surface flows](https://doi.org/10.1103/RevModPhys.69.865). Inertial capillary scaling.
- Chanson (1997), *Air Bubble Entrainment in Free-Surface Turbulent Shear Flows*. Plunging jets, air and bubble transport.
- Jensen (1996), *Global Illumination using Photon Maps*. Energy carried by photon samples.
- Lokovic and Veach (2000), [Deep Shadow Maps](https://doi.org/10.1145/344779.344958). Depth-dependent transmission.

### Continuous curtain and contact study

A release point is labelled by its transverse coordinate and release tick. Drag and gravity move the grid. A fixed interval of release times occupies more metres as the water accelerates. Low frequencies steer neighbouring fibres together. A local deficit in the coarse bundle allows a tear, while finer variation changes transmission and scattering. These are optical closures on a depth-averaged flow. Individual ligaments and subsurface light paths are unresolved. Only the torn margins shed projected drops. The contact model still uses sampled host profiles. In the pool, the negative gradient of recent upwelling adds a radial component to foam transport. The fresh boil shortens the advected texture displacement, with smaller, changing cavities superimposed on older rafts. The separate water ledger is unchanged.

Each software study used twelve consecutive 30 Hz frames at the pixel scale of a 1920 × 1080 camera. A subfrustum limits raster work, so screen-space samples near a crop boundary can differ from a full-frame capture.

| Camera and native crop origin | Observation and change |
| --- | --- |
| Pool (830, 245) | Broad, smooth lanes showed too little axial change. Added finer release-time variation. |
| Pool (710, 520) | Long parallel bands dominated the boil. Increased differential motion between fibres and varied the scale of cavities. |
| Side (1120, 340) | Sunlit bundles clipped near the fern. Rolled off peak radiance while keeping colour ratios. |
| Lip (650, 765) | A fixed edge under moving water survived the albedo blend. Matched buried normals and roughness to the gravel. |
| Side (1120, 340) | Repeated the third study at 2.4 s. The fraction of encoded greys at or above 252 fell from 7.61% to about 0.006% across all twelve frames. Some thick water still looks milky. |
| Lip (750, 790) | The line persisted. Camera rays at y = 910 went from a boulder at 3.223 m to gravel at 3.007 m in eight pixels. Flared the submerged foot before sampling the solver terrain. |
| Lip (760, 790) | The lower edge blends into the bed. A thin line remains higher up at grazing angles. The residual at tick 664 was −1.44 × 10⁻⁷ m³ on 20.73706 m³. |

The old 2.98 ms aggregate cannot establish any individual camera budget. Halving the ordered sample count removes 1,228,800 bytes of High buffers and 439 atlas rows. The continuous surface replaces overlapping clump quads and their individual refracted background reads. Fewer mist quads carry proportionally more optical weight. The hydraulic step and film resolutions are unchanged.

For timestamp plumbing only, one software High sample per camera at 320 × 180 during development gave these milliseconds. Concurrent software rendering, a different resolution and subsequent shading edits make these unsuitable for GPU budgeting. Use the full-size hardware command above for acceptance.

| Camera | Compute | Canyon and reach | Curtain and spray | Basin | Composite |
| --- | ---: | ---: | ---: | ---: | ---: |
| Side | 770.54 | 3642.69 | 878.29 | 275.17 | 27.77 |
| Lip | 606.86 | 3427.47 | 1530.94 | 378.50 | 23.40 |
| Pool | 1930.84 | 4960.51 | 1833.79 | 366.48 | 49.12 |

### Secondary spill and basin study

The example probes each launch strip against the two existing shelf meshes before creating the simulation. The high point sets the contact elevation and the forward intersection sets the nose. A Newton correction improves contact timing under drag. A bounded portion of incoming head lifts a cushion upstream of the edge. Its height and slope return to zero at the nose. The rounded exit starts with the same horizontal velocity as the run. Grazing lanes blend continuously into free flight. This is a geometric closure on the original parcel path. It adds neither a separate water supply nor stored volume. Shelf spray reuses edge samples.

The release time and lane coordinate continue through the bend. The ratio of world and material derivatives gives the local span at constant release time. Wide strips thin optically. The short secondary descent resolves finer necks using the same launch coordinates with a pixel footprint cutoff. The mouth of the main reach tapers whitecap coverage over the last few cells. Its transported tracers also drive the finer foam near stones.

Two overlapping generations of rings sample the four-second impact history. Each crest moves at 1.31 m/s and decays with distance and time. The added displacement belongs to the displayed surface only. Clear basin fragments skip all foam and cavity synthesis. The reflection uses two taps instead of five. The inner value-noise loop now evaluates the four corners together. At High the reflection reads bilinearly filtered samples. The original film dimensions, draw stages, dispatch schedule, particle counts and atlas dimensions remain in use.

Wet faces under the shelves share the baked sun-depth map with the curtain. The example applies the receiver after lighting so it attenuates specular reflections too. Four lower transmittance layers occupy previously unused RGBA channels at columns 2X through 3X−1 in the first P rows, disjoint from the curtain and charts. Their influence fades below the upper reach. Depth sampling and transverse resolution limit the accuracy of this approximation.

The 1080p High medians supplied for 003ab26 were 2.78 ms side, 1.99 ms lip and 3.33 ms pool. They are the baseline. Use the per-camera batched medians and `belowTarget` from a new hardware capture to check the revised cost. Software motion studies use twelve consecutive frames from 2.4 s at 30 Hz, with native-scale subfrusta for the right spill. These subfrusta can miss refracted samples beyond the crop.

The first pool sequence still showed a continuous white apron. Two subsequent sets covered side, lip, pool and a native detail crop, revealing over-stretched strips and an exposed shelf corner. Four more native sequences isolated shelf lighting and fine breakup. In the fixed 100 × 100 patch starting at (1392, 247), the twelve frames contained 571 bright amber samples with only the baked shadow, 248 with water attenuation and finer strands, then zero after broadening the reflected sun on steep draining facets. The diagnostic counts encoded 8-bit pixels satisfying R > 120, R − B > 36 and R > G > B. It describes only that patch. Some short spill threads still run parallel and the film boundary can appear straight at grazing angles. The final crop sequence had a water residual of −2.53 × 10⁻⁷ m³ at tick 664.
