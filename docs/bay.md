# Open bay

See [optical diagnostics and motion checks](foam-film-review.md) for the latest film revision.

Use Node 24 and Blender 5.2. The bay has a four-metre span, a tilted basalt
outcrop, a submerged shelf and a sloping sand bed. The 50 mm camera starts
three metres above still water and advances 28 cm over six seconds.
The near view is called `lee`. Both cameras use the same export.

## Production

Run the following from the checkout for 40 cells/m. Set `r=60` instead for
60 cells/m. Each command includes both endpoints. For a short lighting test
change the render range to `60 61`. Assemble PNGs at 24 fps.

```sh
r=40
node tools/foam/bake.mjs --mesh public/bay.wgm --res "$r" --seed 6138 --frames 144 --out "test-results/bay/r$r"
node tools/foam/film/export.mjs "test-results/bay/r$r" "test-results/bay/f$r" 0 143
blender -b --factory-startup --python tools/foam/film/render.py -- "test-results/bay/f$r" bay 0 143 "test-results/bay/bay$r" 128
blender -b --factory-startup --python tools/foam/film/render.py -- "test-results/bay/f$r" lee 0 143 "test-results/bay/lee$r" 128
```

Append `--resume` to the same bake command after interruption. Checkpoints
include warm-up, liquid and air state and the wet film. Keep the same code,
mesh and seed. The exporter can restart at any frame and replays earlier
area history. With Vite running, open
`/examples/cove.html?view=bay&cache=/test-results/bay/r40` or change
`view=bay` to `view=lee`. Add `&gl` for WebGL 2. The browser uses the
collision cage and approximate optics. The detailed rock and air films
are offline features.

## Resources

Planning ranges for one 16-thread machine with 64 GiB RAM. One Node worker
advances the simulation sequentially. Extra cores do not divide the cost
of dependent time steps. Budget separate scratch space for the cache,
export and images. Measure several warm-up intervals on the destination
machine before scheduling a full run.

| Cells/m | Bake including 180 warm-up frames | Bake RAM allowance | Export estimate | Export RAM allowance |
| --- | --- | --- | --- | --- |
| 12 | 378 s measured | 135 MiB peak sampled RSS | 63 s between first and last file | 1 GiB |
| 40 | 8–16 h | 2 GiB | 15–60 min | 4 GiB |
| 60 | 65–110 h | 5 GiB | 1–4 h | 8 GiB |

Only the 12 cells/m sequence ran end to end through export. The larger
estimates extrapolate three loaded CPU substeps at each size on an EPYC
9V74 cloud host with four CPU cores available. The first steps at 40 cells/m
took 6–8 s each with 3.26 million liquid markers, the 60 cells/m steps
37–43 s with 11.04 million. There are 5,184 and 7,776 steps respectively.
Startup, air packing and CPU contention make these estimates uncertain.
Allow 16–32 GiB host RAM for Cycles and provisionally 6–10 GiB per GPU.
OptiX duplicates the scene across GPUs. Neither GPU memory nor the
180 s/frame target on RTX 3080 has been verified. At that ceiling a single
144-frame camera takes 7 h 12 min.

## Scale and surfaces

The optional WGM key `metresPerUnit` defaults to 1. This mesh uses 2.
The CLI accepts physical cells/m, up to 64 at this scale. Stored resolution,
distance, position, radius and velocity use scene units. Multiply distances
and velocities by two and volumes by eight for SI values. Time is in seconds.
The solver uses 4.905 scene units per second squared. See [mesh format](cove.md).
For optional regeneration use the pinned development checkout described there.

```sh
node tools/foam/cove.mjs ../GeoloJS public/bay.wgm 24 bay
```

The first body receives four welded subdivisions at production width,
giving 3,145,728 triangles. The full solid cage after film refinement has
3,823,040 triangles including the bed. The collision field follows the
coarse triangles. Fine fractures, mussels and attached dew are visual
detail. Displacement tapers near still water to limit contact mismatch.
Droplets are clear and smaller than 4 mm across. All air feeds the sheet.
Two staggered material charts reset at zero weight every 12 frames.
Normal-weighted projections keep steep faces from collapsing into lines.
Chart blending can still change individual cells during strong shear.

## Numerical check

At 12 cells/m, seed 6138, over all 144 output frames, particle volume was
6.18424 m³ and maximum absolute error of the closed exported surface was
0.128%. Mean final-substep RMS divergence fell from 0.769 to 0.261 per
second. Forced kinetic plus potential energy ranged from 37.1 to 44.5 kJ.
The tracked peak fell 20 cm in 0.233 s against 0.208 s ballistic with its
recorded initial velocity. The 95th percentile of surface height varied
by 0.541 m in the window |X| < 0.186 m, |Z − 0.9| < 0.096 m, Y > −0.22 m.
This is a local lift measurement at coarse resolution.

## Visual checks

Short paired CPU renders at 24 fps with 4–18 samples, no denoising,
208–320 pixels wide. These are review observations in order of importance
within each pass. The first pairs use the same saved inlet export and
the final inlet check compares decoded pixels. Two preview subdivision
levels on the main rock were followed by full rock subdivision at the same image size.

| Pass and frames | First observation | Second | Third |
| --- | --- | --- | --- |
| Inlet baseline 24–25 | High left crest | Tight pale island at right | Fine specks ahead of foam |
| Earlier inlet shader 24–25 | Same crest silhouette | Warmer film | Fuller island interiors |
| Inlet without cap spheres 24–25 | No broad loss of sheet | Still cool at rim | Small foreground pores remain |
| Channel lee 60–61 | Rocks obstruct water | Weak wash in shade | Sparse pin glints replace white beads |
| First bay 0–1, 8–9 | Bright slab fills right half | Little room below crest | Pale rear blocks compete |
| Shared bed without modifier 0–1 | Bed change subtle through water | Glints remain noisy | Bright slab still dominates |
| Wider bay with midpoint detail 0–1, 8–9 | More room ahead of outcrop | Clear diagonal wet toe | Flat dry face |
| Wash 24–25, 40–41 | Joined band at 24 | Exposed dark toe at 40 | Residual islands separated by green water |
| First bay lee 60–61 | Diamond pattern in wetness | Rock crowds camera | Little open foam |
| Darker backdrop and shorter glints 60–61 | Main stone reads separately | Broken reflection below it | Bright isolated points still noisy |
| Return 110–111 | Long white margin | Large gap in middle water | Pale foreground tongues |
| Filtered wetness and wider lee 60–61 | More water visible | Diamond pattern less evident in this framing | Submerged shelf still dark |
| First isolation 24–25 | Wrong angle | Sky leaks at left | Satellites hard to judge |
| Restored inlet 24–25 | Crest matches | Rim matches | Foreground matches, zero differing pixels on both frames |
| Matched isolation 24–25 | No exposed sky | Joined line at toe | Large islands remain relatively solid |
| Bay 24–25 at 320 pixels | Broad wash wraps the base | White patches separate over the shelf | Dry face lacks relief |
| Full stone subdivision 24–25 | Regular ridges on dry face | Deeper split on right | Foam coverage unchanged |
| Dipping flake 24–25 | Seam casts a shadow across the face | Lip fades near the toe | Periodic grain still evident |
| Warped grain 24–25 | Fewer regular ridges | Split still legible | Smaller islands still look dense |

The 144 coarse exports contained 1,445,644 air samples, zero isolated caps
and 29,865 clear spray samples. Maximum point diameter was 3.9 mm.
Two independent continuations of the last checkpoint produced identical
water and wetness files at frame 144.
