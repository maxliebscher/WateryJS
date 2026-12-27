# Rendering a breaking wave in Cycles

Run from the repository root with Node 24 and Blender. The target is Blender 5.2 with an OptiX device. The CPU smoke tests used Blender 4.3.2. Check the console for the OptiX device name. If no OptiX device is available the script uses CPU Cycles. All five views share an export. Re-export from raw data to update the crest continuation, aeration and tube track. Older WWF1 files remain readable but retain their original mesh, particles and eye position. Blender 5 uses the Resolution Mode menu on Points to Volume. Blender 4 uses the node property. All paths below are local and disposable except the original solver checkpoints.

## Stable spray on an existing phased track

Reuse peel15 and film15. Only the impact export needs to run again for the new fade and persistent selection. Use a fresh directory because the checkpoint manifest changed. Render from the repository root.

```sh
node tools/film/impact.mjs .barrel-cache/peel15 .barrel-cache/impact16-stable 32 79 8000000
export WATERY_IMPACT=.barrel-cache/impact16-stable
export WATERY_DROPS=8000000 WATERY_SHUTTER=0.1
blender -b --factory-startup --python-exit-code 1 --python tools/film/wave.py -- .barrel-cache/film15 headland 32 79 .barrel-cache/png16/headland 96
```

Pass 6 keeps the WWA4 binary layout, with ID32 at byte 48 and AGE1 at byte 52. The birth frame is the integer quotient of the label and the population cap. A smoothstep gates optical weight over four frames at birth, the last sixth of a second and the continuous window margin. A fixed hash threshold selects explicit parents over the whole run. Children use the parent label and sibling rank. A fixed ratio to the configured parent capacity sets the sibling count, with deterministic fractional rounding per label. WATERY_DROPS is a nominal budget. The visible count varies and an unchanged parent keeps its sample offsets through compaction. When a parent submerges it stops emitting visible spray. Old unlabelled exports do not provide identity guarantees.

To measure flicker, render the same consecutive crop with WATERY_RENDER_SEED=135 and 271 in separate folders. This changes only the Cycles path sampling seed. Convert each crop to an 8-bit binary grayscale PGM with the same numbered filename in each folder, for example with `convert 00052.png -strip -depth 8 -colorspace Gray 00052.pgm`. Run `python3 tools/film/flicker.py first-folder second-folder`. Use matching sample counts and disable denoising with WATERY_DENOISE=0. The checker estimates symmetric motion from adjacent frames alone by matching 32 px tiles over ±16 px in 4 px steps. It subtracts the average of the aligned neighbours from the centre frame in 8 px blocks. The cross moment of two independent residuals estimates signal variance, while the half variance of their difference estimates noise. Occlusion, guide errors and non-linear motion can still contribute.

## Two-second headland track

Use a complete 16 m v2 solve (24.raw through 80.raw). Keep the original raw data and use new directories for each derived cache. The GPU command below is only for a missing solve. It resumes the same configuration.

```sh
node tools/barrel/gpu.mjs .barrel-cache/g14 14 6138 80 16
```

For an existing solve start here. Do not mix the original and phased exports.

```sh
node tools/film/peel.mjs .barrel-cache/g14 .barrel-cache/peel15
node tools/film/contact.mjs .barrel-cache/g14 .barrel-cache/peel15
node tools/film/wave-export.mjs .barrel-cache/peel15 .barrel-cache/film15 32 79
node tools/film/impact.mjs .barrel-cache/peel15 .barrel-cache/impact15 32 79 8000000
export WATERY_IMPACT=.barrel-cache/impact15
python3 tools/film/track_check.py .barrel-cache/film15 "$WATERY_IMPACT" 32 79
blender -b --factory-startup --python-exit-code 1 --python tools/film/wave.py -- .barrel-cache/film15 headland 32 79 .barrel-cache/png15/headland 96
```

The phase export reuses material order and fixed transverse labels from frame 24. A delay of 2.12 frames per metre changes the progression of contact while the source clock runs at unit speed away from the cache ends. Cubic Hermite interpolation uses bracketing velocities. A translating frame compensates for forward propagation, and the velocity includes its derivative. Soft limits compress time near frames 24 and 80. This is a cinematic reconstruction. It does not solve pressure again or enforce the original bed after the shift. Do not resume a solver from these frames. The exporter atomically replaces each frame and skips complete files on restart.

Contact is a proxy for touchdown. Measure the first two consecutive frames with downward speed above 1.65 m/s in the leading band 2.2–2.78 m above the local height datum. Fit frame against distance along the tank in half-metre bins, omitting 1.5 m at each wall and missing arrivals. Speed is minus 24 divided by the fitted slope. Inspect the reported arrivals for gaps. The fitted track drives the headland camera and the spent-water gate, avoiding a backwards jump when the first impact stops falling. The fitted speed is an average. The track checker reports the nearest stored spray parent to the lens before rendering, median disappearance fraction and velocity prediction residual. Departures include re-entry, expiry and export thinning.

Phased impact exports append a uint32 birth label for each stored spray parent after the WWA4 records, flagged by ID32 at byte 48. Pass 5 and 6 checkpoints append the live uint32 labels in compaction order. Label and sibling rank seed the render samples. Births, expiry and changes of phase can still change coverage.

At 14 cells/m allow about 52 GB for the original solve and another 52 GB for the phased frames. Allow about 22 GB for 48 WWF1 frames (estimate), up to 20 GB for labelled sidecars and checkpoints, plus images and scratch space. Budget 100 GB free in addition to the existing solve. Run exports sequentially. The track checker needs Python with NumPy.

## Reusing an existing impact pass

For WWF1 and matching WWA4 files, skip both exporters. Keep `wave.py` and `foam_drops.py` together. The sphere population is built in memory at render time. No additional cache files are required.

```sh
export WATERY_IMPACT=.barrel-cache/impact14-v4
blender -b --factory-startup --python-exit-code 1 --python tools/film/wave.py -- .barrel-cache/film14 outside 49 50 .barrel-cache/r13/outside 96
```

Outside the tube the whitewater body consists of Cycles sphere points without a mesh skin. WWA4 provides parent positions, velocities, local optical mass and transported erosion. The renderer resamples those parcels into short ballistic fans, weighting the selection by entrainment. The extra samples are visual subdivisions of simulated parcels. Backtraced metre-scale bands vary parcel sampling density. Rising parcels turn over and spread at the foot while descending spray retains its cached velocity before gravity. Sphere radii follow a truncated inverse-cube law with an optical size multiplier and a 15 mm radius cap before thinning the fringe and limiting angular size near the camera. Diffuse and translucent scattering provide the body lighting with a small cyan fill. The headland view adds a falling fringe sampled from the extrapolated shoulder. The remaining mist uses unit scatter colour, cubic interpolation and five volume bounces.

`WATERY_DROPS` controls the body budget separately from the simulator cap and fine spray. It defaults to 8000000 and supports up to 20000000. The sibling ratio is fixed for labelled runs. Lower it for CPU previews, which will look thinner. Exterior views use linear velocity keys and a shutter of 0.1 frame (1/240 second at 24 fps). Set `WATERY_SHUTTER` to a fraction greater than zero and at most one to override it. The liquid retains a short effective exposure. The tube retains its original shutter and volumetric treatment with subcell offsets on the descending side.

### Foam diagnostics

Run `python3 tools/film/foam_check.py` with NumPy to test repeatability, radii, velocity stretch, contrast and spectral detection. For an 8-bit PGM crop it reports the luma histogram in ten equal bins and RMS deviation from a local box mean at 2, 8, 32 and 128 pixels, in percent of full scale. Use identical crop positions, resolutions, sample counts and denoising options for comparisons. With ImageMagick available for conversion, run

```sh
convert .barrel-cache/crop14/00049.png -strip -depth 8 -colorspace Gray /tmp/foam.pgm
python3 tools/film/foam_check.py /tmp/foam.pgm
```

Append one or more periods in pixels to check for grid artifacts. The check windows the crop, suppresses the radial power falloff and flags directional peaks at least 32 times the local median power. It requires four cycles in the shorter side. Depth variation changes the projected period. A silhouette crossing the crop can also produce a directional peak, so inspect the image along with the score.

## Existing runs

Use the directories containing config.json and the original numbered raw files in place of g14 and g16. No solve or WBC conversion is needed. The exporter reads version 2 frames from 24 through the inclusive end to reproduce the history of foam, displacement and entrained air. Do not mix seeds or change the configuration. The 14 cells/m run has a 16 m crest, the 16 cells/m run a 6 m crest.

```sh
node tools/film/wave-export.mjs .barrel-cache/g14 .barrel-cache/film14 47 76
node tools/film/wave-export.mjs .barrel-cache/g16 .barrel-cache/film16 47 76
```

## Peel and impact previews

Reuse WWF1 and the original liquid solve. Build WWA4 below only if missing. Use frame numbers from the original 24 fps cache. The open section shrinks as the sheet lands. Start early to see the pocket, then follow the impact. Later frames show the spent bore.

```sh
export WATERY_IMPACT=.barrel-cache/impact14-v4
WATERY_PASS=clay WATERY_WIDTH=384 blender -b --factory-startup --python-exit-code 1 --python tools/film/wave.py -- .barrel-cache/film14 outside 47 55 .barrel-cache/profiles 1
WATERY_PASS=coverage WATERY_WIDTH=384 blender -b --factory-startup --python-exit-code 1 --python tools/film/wave.py -- .barrel-cache/film14 outside 47 55 .barrel-cache/masks 1
WATERY_PASS=body WATERY_WIDTH=384 blender -b --factory-startup --python-exit-code 1 --python tools/film/wave.py -- .barrel-cache/film14 collapse 51 51 .barrel-cache/billows 32
unset WATERY_IMPACT
```

Set `WATERY_CROP=x,y,width,height` in pixels from the top left to inspect a region without changing the lens or pixel scale. A crop overrides the default left third in body mode. For example, after exporting the impact pass, run

```sh
WATERY_CROP=145,146,180,120 WATERY_WIDTH=1280 WATERY_IMPACT=.barrel-cache/impact14-v4 blender -b --factory-startup --python-exit-code 1 --python tools/film/wave.py -- .barrel-cache/film14 outside 49 49 .barrel-cache/crop14 96
```

Clay shades geometric normals without spray. Coverage prints the fraction of visible surface above 2.36 m in local height and at least 45 cm ahead of the detected landing line, excluding the far field beyond X = 4.9 m. It measures projected area before spray, including some sloping water at the foot. The body pass isolates the particle-derived foam and dense medium in the left third of the selected camera. The default film pass uses the selected view and includes the water, coast, foam, mist and drops.

The renderer estimates contact from downward-moving lip vertices in 25 cm crest strips. A smooth gate around this line restricts particles to the broken end and the low landing strip. The broken region transitions to dense foam. A projected near-surface mass field drives spreading wash. These are render details, with no change to the water solve. The water material combines surface foam and roof tint in one diffuse closure and approximates in-water scatter with a height-dependent return.

## Two-phase impact replay

Keep the existing liquid exports and run this pass once per raw directory. Use a fresh impact directory for WWA4 to preserve older checkpoints. No primary simulation changes are required. Run the exporter above first if there are no WWF1 frames. Keep frames 24 through the last requested frame available.

```sh
node tools/film/impact.mjs .barrel-cache/g14 .barrel-cache/impact14-v4 47 76 8000000
node tools/film/impact.mjs .barrel-cache/g16 .barrel-cache/impact16-v4 47 76 8000000
export WATERY_IMPACT=.barrel-cache/impact14-v4
for shot in outside:49 outside:50 headland:49 headland:52 collapse:51 tube:55; do
  view=${shot%:*}
  frame=${shot#*:}
  blender -b --factory-startup --python-exit-code 1 --python tools/film/wave.py -- .barrel-cache/film14 "$view" "$frame" "$frame" ".barrel-cache/png14/$view" 96 || exit 1
done
unset WATERY_IMPACT
```

Repeat the same command after interruption. The pass replaces impact.state atomically every eight frames and at the end. Use a separate export directory for a different configuration, raw history or particle limit. Set WATERY_IMPACT to the matching directory for each render. A missing sidecar there is an error. When unset, Blender searches alongside WWF1 and falls back to the older spray path. WWA1 files can only approximate the phase split by mass. Do not mix sidecar coverage within a shot.

The final number limits live particles to at most 20 million. Births depend on local energy, compression of air pockets, curvature and falling velocity. The pass integrates drag, gravity and phase changes at 24 Hz. It uses one-way coupling. The plume does not exert pressure on the primary mesh. Spray radii follow a truncated inverse-square distribution from 0.3 to 15 mm. The export includes all in-window particles in its mass field and stores up to four million airborne parents individually. The air mask estimates optical coverage, not a measured gas fraction. Sheet openings are shader transparency based on falling speed, estimated front depth and advected noise. They do not change mesh topology.

Particles deposit mass along a 1/48 second segment of their trajectory. Three noise bands (40, 12 and 4 cm) sampled at birth travel with the particles and erode the fringe. In the tube, Cycles rasterizes the dense and airborne populations separately. The dense grid uses 2.5 cm voxels with additional particle samples in the shell. Its ramp reaches 51 per metre (about 0.6% unscattered transmission through 10 cm), with scatter colour 0.99, anisotropy 0.18 and ten volume bounces. Mist raster density is 0.03833. WWA3 files still render, but lack per-drop erosion. Older checkpoints cannot resume the new pass. Rerun the impact pass in a fresh directory to resolve the shell.

### Extra files and cost

- impact.json identifies the input configuration and population cap. WWS2 stores frame, random state and count as little-endian uint32 after the magic, then two float32 pocket histories and eleven float32 values per particle including a carried erosion value.
- Each five-digit WWA4 sidecar begins with a 64-byte little-endian header. After the magic come nine uint32 values for frame, occupied bins, explicit drops, spray, foam, bubbles, cells/m, cap and seed, then two signed int32 window offsets in cells. Each occupied bin stores a uint32 linear index followed by three float32 values for airborne mass, dense mass and dense mass weighted mean noise. Dimensions are 400 × 200 × 240 in solver order with X fastest, at 20 bins/m. Each drop has eight uint16 fields. Decode XYZ in metres by dividing by 3000 and subtracting 10 from X. Radius is in micrometres. Subtract 32768 from each velocity component and divide by 512 for m/s. Divide the last word by 32767 and subtract one for the carried erosion sample. Cycles uses sphere points with nominal diameters of 3–15 mm, limited to a smaller angular size near the camera.
- A 5 cells/m pass through 55 on a Xeon Platinum 8573C with a four-core quota and competing jobs took 51 seconds, peaked at 664 MiB RSS and wrote 477 MiB of sidecars for 48–55. Allow 352 MB per full checkpoint and room for atomic replacement. For 30 frames the format bounds sidecars plus two checkpoints at 11.84 GB with eight million slots, excluding raw data, WWF1 and PNGs.
- Planning estimates for the extra CPU pass only, running one job at a time with eight million slots and local SSD storage. Reserve 2 GB and 1–3 minutes at 5 cells/m, 6 GB and 4–15 minutes at 14 cells/m over 16 m, or 6 GB and 4–15 minutes at 16 cells/m over 6 m. Only the initial raw frame was timed at the two higher resolutions. Full OptiX memory and render times need measurement on the destination machine.

## Preview frames

For a first check on the 14 cells/m run, use these single frames after export.

```sh
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 tube 55 55 .barrel-cache/png14/tube 96
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 outside 52 52 .barrel-cache/png14/outside 96
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 collapse 64 64 .barrel-cache/png14/collapse 96
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 sheet 70 70 .barrel-cache/png14/sheet 96
```

Each command below writes five-digit PNG files at 1280 × 720. Play at 24 fps. Use separate output folders because the cameras share frame numbers.

```sh
for r in 14 16; do
  blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film$r outside 47 62 .barrel-cache/png$r/outside 96
  blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film$r tube 52 71 .barrel-cache/png$r/tube 96
  blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film$r collapse 60 76 .barrel-cache/png$r/collapse 96
  blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film$r sheet 68 76 .barrel-cache/png$r/sheet 96
done
```

Set WATERY_WIDTH to change resolution. Set WATERY_DENOISE=0 to inspect unfiltered samples. For batch jobs add --python-exit-code 1 before --python. Resume by setting first to the first missing frame. Each export frame is renamed after close. Exporting a range replays the earlier particle history and replaces frames in the requested range. Rendering can seek directly. Keep each export folder dedicated to a single bake.

## Headland and input geometry

The headland camera follows an arc from the shoulder towards the opening under a low backlight. The outside, tube, collapse and sheet views remain available. No new solve is required to change the coast, background or camera. Re-export once for the new surface and foam.

```sh
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 headland 47 76 .barrel-cache/png14/headland 96
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film16 headland 47 76 .barrel-cache/png16/headland 96
```

For a smaller test from scratch use a separate directory.

```sh
node tools/barrel/bake.mjs .barrel-cache/c5 5 6138 76
node tools/film/wave-export.mjs .barrel-cache/c5 .barrel-cache/film5 47 76
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film5 headland 47 76 .barrel-cache/png5/headland 96
```

WATERY_SCENE optionally points to a JSON file. Omit coast for the procedural cliffs and low scrub, or pass an empty array for open water. Each mesh contains metre coordinates in the local WWF1 frame and zero-based, consistently wound triangles. The meshes share the slope and haze material. They are scenery only. XYZ denotes propagation, negative crest and up. Still water is at Z = 2. Example scene.json input (store separately from the export manifest) follows.

```json
{
  "bed": [[1,1,2.1,3.8,4.2],[1,1,2.7,3.9,4.3]],
  "coast": [{"vertices":[[-28,44,0],[12,44,0],[4,45,7],[-13,46,9]],"triangles":[[0,1,2],[0,2,3]]}],
  "background": [{"vertices":[[9,63,0],[27,64,0],[21,64,6]],"triangles":[[0,1,2]]}]
}
```

The optional bed is solver input only. Its uniformly spaced rows span the crest and its columns span the 42 m tank from offshore to inshore. One row gives a constant cross-section along the crest. Heights are metres above the solver floor (still water at 5 m), between 0.5 and 4.9. Both solvers bilinearly sample this rectangular array at cell centres and round to cell heights. Changing it changes the trajectory and requires a **new directory and solve**. The first command below alone replaces scenery on an existing export. The remaining commands bake a different bed.

```sh
WATERY_SCENE=site.json blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 headland 52 55 .barrel-cache/site-preview 96
WATERY_SCENE=site.json node tools/barrel/gpu.mjs .barrel-cache/site14 14 6138 80 16
node tools/film/wave-export.mjs .barrel-cache/site14 .barrel-cache/site-film 47 76
WATERY_SCENE=site.json blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/site-film headland 47 76 .barrel-cache/site-output 96
```

## Surface diagnostics

The film path filters pilot and particle density together above four cells/m. At coarser sizes the filter would over-broaden the trough. Six area-weighted normal fairing steps reduce small facets on both axes with a smaller step around opposing normals. A semi-Lagrangian field follows low-wall foam through moving grid windows and receives entrainment, compression and upwelling. A short pressure impulse lets impact ejecta leave the contact cell before re-entry drag. The shader deforms foam contours by particle displacement. The roof uses volume scattering with an approximate diffuse backlight return.

```sh
node tools/film/spectrum.mjs .barrel-cache/film14/00055.wwf .barrel-cache/film16/00055.wwf
```

Each row reports region, direction, number of continuous scans and three squared Fourier amplitudes for the unit facet normals at one, two and three cycles per solver cell. The probes sample at 12 times the cell frequency, windowed with a Hann taper. Use the same frame and resolution for comparisons. The wall scan can lose coverage as the tube closes. Check the count before interpreting power. These are geometry measurements, independent of lighting and shading.

## Capacity

Decimal GB. Raw disk counts frames 24–80 only. Allow extra for earlier checkpoints. The export disk budget covers 30 frames including allowance for splash complexity. Reserve another 1 GB for PNGs. Memory budgets are estimates for running each stage separately. Export time includes history replay. Cycles time is an unverified planning range for one laptop RTX 3080 at 96 samples. Time one representative impact frame before queuing the sequence.

| Cells/m × crest | Raw GB | Extra export GB | Host GB export / Blender | VRAM GB | CPU export | OptiX per PNG |
| --- | ---: | ---: | --- | ---: | --- | --- |
| 5 × 16 m | 2.32 | 2.5 | 2 / 5 | 4 | 2–6 min | 15–90 s |
| 14 × 16 m | 51.91 | 13 | 6 / 14 | 12 | 15–45 min | 65–180 s |
| 16 × 6 m | 28.59 | 15 | 6 / 14 | 14 | 16–50 min | 70–180 s |

On a Xeon Platinum 8573C with four CPU cores available, single-frame export stress tests used the actual full initial particle distributions in the frame-24 input slot. These exercise file I/O and memory sizing only. The 14 run read 910,629,696 bytes, peaked at 1.11 GB RSS and produced 7,399,236 triangles in 56 s. The 16 run read 501,433,536 bytes, peaked at 1.40 GB and produced 9,087,472 triangles in 48 s. Concurrent CPU work affected both timings. History adds up to 17 pilot grids and point sets, about 650 MB at 16 cells/m. At 5 cells/m the CPU bake at frame 52 produced 1,628,452 triangles and 159,598 points. The previous 16 cells/m exporter took about eight minutes for 30 frames and the previous renderer took 41–57 s per frame on a laptop RTX 3080. The ranges above allow for more triangles, mirrored spray and finer mist. Neither the updated peak memory during impact nor the three-minute target has been verified on that hardware.

## Crest and spray

The outer cross sections reflect into the interior of the simulated region. Over 2.35 m they transition from the fine surface to trilinear pilot samples at fractional delays of up to 16 frames. A slower phase change on the breaking side keeps the impact pile beside the falling lip. The open side merges into swell earlier. Matching delays, mirrored velocity and area weights extend the spray. The exported continuation is a visual extrapolation. It does not increase the simulated crest length or carry pressure back into the domain.

The film exporter tests for liquid on both sides before emitting compression spray. Wind and collision sources have different lifetimes. Foam coverage uses entrained density plus broken cell edges in low water. Cycles uses a sparse scattering grid with smaller mist kernels for surface foam. The sheet camera follows a weighted band of descending vertices. In fully broken water it can find only fragments.

## Browser packing

The browser still reads WBC1. Independent workers reconstruct and gzip frames while the main thread advances the ordered particle history. Reduce WATERY_WORKERS if RAM or disk bandwidth is constrained. The preview switch remains available for small checks.

```sh
WATERY_WORKERS=3 node tools/barrel/pack.mjs .barrel-cache/g14 .barrel-cache/g14.wbc 47 76
WATERY_WORKERS=3 node tools/barrel/pack.mjs .barrel-cache/g16 .barrel-cache/g16.wbc 47 76
```

## WWF1

The exporter streams 196,608 records at a time twice per output frame. Only one scalar rest label per marker persists alongside the fields and secondary state. A doubled anisotropic density grid supplies a consistent tetrahedral surface. A second derivative test narrows the kernel at opposing interfaces. Stretched boundary cells carry the shoulders into procedural swell, then close below the sea. The continuation is an approximation outside the simulated crest. Small detached components with spans below two cells become point samples. Missing subgrid filaments cannot be recovered.

scene.json carries the source configuration, fps and range. Each five-digit .wwf file is little endian with a 64-byte header. Bytes 0–3 are WWF1. Seven signed 32-bit integers follow in order for frame, vertex count, triangle count, point count, solver resolution, longitudinal origin and lateral origin in solver cells. At byte 32 four floats store tube eye XYZ and estimated clearance in metres. The final 16 bytes are reserved.

- Vertices store eight float32 values for XYZ in metres, XYZ velocity in metres per second, foam and longitudinal displacement. Coordinates are propagation, negative crest and up.
- Each triangle stores three zero-based uint32 indices with outward winding.
- Points store eight float32 values for XYZ, radius, XYZ velocity and category (0 spray or detached drop, 1 foam).

Centered shape keys use the local velocity. The impact mass bins feed a sparse mist grid. The material combines refraction, volume absorption and an approximate ambient return. The main limitations are coarse spray sampling, noisy indirect paths, possible camera corrections near closure and the extrapolated shoulders. The renderer does not solve coupled air dynamics.
