# Bay reflection review

Reuse the existing film export from round 12. If only the 96-frame bake exists, run the first command once.

```sh
node tools/foam/film/export.mjs out/c40 out/f40r12 0 95
blender -b --factory-startup --python tools/foam/film/render.py -- out/f40r12 bay 0 95 out/bay13 128
blender -b --factory-startup --python tools/foam/film/render.py -- out/f40r12 lee 0 95 out/lee13 128
```

The mesh scene uses one sky for all ray types. The old glossy-only sky boost caught large groups of similarly oriented facets together. Water now uses a single Cycles glass interface for reflection and transmission at IOR 1.333 (2.04% normal incidence), plus path-length absorption. Direct shadow rays still cross the surface transparently. Stone caustics are procedural. The rolled edge and runoff are shading relief. The runoff follows downhill mesh edges from the exported wet ledges and has no independent fluid state.

## Fixed crops

Local 20 cells/m bay, seed 6138, Blender 4.3.2 CPU, 12–20 samples without denoising. Each pass checked four 192 × 112 borders at native 1280 × 720. Top-left origins were (610,400) for bay 30, (44,117) for bay 22, (665,260) for bay 47 and (646,534) for lee 50. For turnaround the hero had two subdivision levels and distant off-crop foam was culled with a guard band. Full compositions were checked separately at 320 × 180 and 24 samples.

| Pass | Water below the rock | Wet face and left flank | Contact |
| --- | --- | --- | --- |
| 1 · 793528f | Dark bed shapes, distinct foam holes | Repeated bright shell tips | Heavy continuous line in the left pocket |
| 2 · 3e9c658 | Blue veil obscures depth | Broad blue reflection across the stone | Lee edge disappears |
| 3 · Absorption alone | Darker pool, residual sky wash | Blue coat still dominates | Bare toe |
| 4 · Shared directional sky | Dark water with brighter ripple streaks | Warm points return, shell rows stand out | Thin dark seam |
| 5 · Single glass boundary | Curved transmitted detail under the glints | Repeated highlights on left | Little separation at the toe |
| 6 · Clear coat | Green cast in shallow water | Large smooth warm highlights | Green lee pocket |
| 7 · Shell thinning and rotation | Bright flecks over a dark bed | Rows recede, broad highlights remain | Weak edge behind the lip |
| 8 · Capillary roll and retention | Open water unchanged | Smooth bright streaks on the face | Fine left rim, sparse lee edge |
| 9 · Grain under coat | Darker reflected stone | Glints break into smaller groups | Toe remains too bare |
| 10 · Displaced contact distances | Bed contrast retained | Bright groups along the fracture | Narrow white fragments reach the right toe |
| 11 · Sky openings and caustics | More variation on ripple backs | Warm highlights remain clustered | Small glints at left lip |
| 12 · Downhill routing | Dark pool, isolated bright streaks | Narrow changes in sheen below ledges | Runoff subtle in shadow |
| 13 · Cooler absorption and fine coat | Teal returns between dark patches | Tighter glints on wet grain | Short pale strip at lee |
| 14 · Moving retention | Same open-water colour as pass 13 | Left shell tips sparse, some intense glints | Interrupted edge, weakest in the shaded pocket |

## Bay 30 measurement

The three matched crops used 20 samples. RGB is the spatial mean of 8-bit sRGB channels. For local contrast, weight these channels by (0.2126, 0.7152, 0.0722), average within 8 × 8 blocks, then average the population standard deviations of four block means per non-overlapping 16 × 16 tile. This reduces the influence of sampling noise but cannot eliminate it. The crop includes a foam fragment. These are comparative preview values, not production GPU measurements.

| Pass | Mean RGB | Local contrast |
| --- | --- | ---: |
| 1 | 22.17, 48.93, 57.64 | 6.38 |
| 2 | 61.66, 103.67, 114.79 | 4.88 |
| 14 | 31.06, 54.56, 58.18 | 7.83 |
