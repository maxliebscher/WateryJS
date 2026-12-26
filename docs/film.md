# Cycles film workflow

Use the repository checkout, Node 24 and a Blender 5.2 installation with
Cycles. The tools run separately from the browser and the npm package.
No assets or additional Python packages are needed. Paths below are
relative to the project root. Keep output under ignored test results.

```sh
node tools/foam/bake.mjs --res 40 --seed 6138 --frames 64 --out test-results/bakes/medium
node tools/film/export.mjs test-results/bakes/medium test-results/film/medium 0 63
blender -b --factory-startup --python tools/film/render.py -- test-results/film/medium rock 0 63 test-results/images/medium 128
```

See [bake sizes and WFC4](rendering.md#bake-locally) for 20, 40 and 80
cells/m, RAM and timing. Bake with a new directory when changing the
solver. Add `--resume` to an interrupted bake. Export and render ranges
are inclusive and zero-based. Both accept subranges for retries. Use one
directory per bake and one image directory per view. Assemble five-digit
PNG files at 24 fps. Play the same bake on the dev server with
`/examples/foam.html?view=rock&cache=/test-results/bakes/medium`.

Choose `rock`, `raft-close`, `clay` or `foam-only`. Diagnostic views
`eye` and `far` expose the edges of the tank. The script selects all
OptiX devices when available and otherwise uses CPU. It sets persistent
data, a centred 0.38-frame shutter, 1280 × 720 output and denoising with
albedo and normal. For quick CPU tests set `WATERY_WIDTH=192` and
`WATERY_DENOISE=0`. Use a low sample count for framing only.

Budget roughly 3–6 GiB per RTX 3080 for the 40–80 cells/m scenes and
8–16 GiB host RAM for rendering. Both devices need their own scene copy.
These are planning estimates. A 30 cells/m test produced around 81k
water triangles, 83k air points and 89 drops in frame zero. The exporter
caps packed air at 140k points. Each shell adds 160 triangles, each fine
cell or drop adds 20. Check a single frame on the target GPUs before a
long render. No OptiX timing or three-minute upper bound has been measured.
Small CPU ranges were exercised in Blender 4.3.2 without OpenImageDenoise.
Blender 5.2 compatibility still needs verification.

## Interchange

The exporter uses a little-endian host. `scene.json` extends the bake
index with first, last and format. `profile.f32` stores the collision
front in solver Z as 161 rows of 421 float32 values sampled at
X = i/140 − 1.5 and Y = j/100 − 0.6. For geometry and velocities the
exporter maps solver (x,y,z) to Blender (x,−z,y). Units are metres and
seconds. Each `00000.wfp` style file has the following consecutive fields.

| Field | Little-endian layout |
| --- | --- |
| Header | ASCII WFP1 then seven uint32 values for frame, vertex count, triangle count, point count, fps, cells/m and seed modulo 2³² |
| Vertices | Six float32 per vertex for XYZ and velocity XYZ |
| Triangles | Three zero-based uint32 vertex indices per face |
| Points | Nine float32 per point for XYZ, radius, velocity XYZ, normalized lifetime fraction and kind (0 hollow air, 1 fine scatterer, 2 drop) |
| Film | 20480 bytes of rock film as in WFC4 |

The closed mesh is reconstructed at twice the solver resolution.
Near-interface marker speeds are transferred to a grid and interpolated
to the surface. Two linear shape keys span two frame intervals around
the sample, so motion blur works across topology changes. Velocity is
constant within a shutter. Old caches lack some or all velocity channels.

The exporter projects air onto the liquid field and fills gaps with
seeded candidates around younger cells. A spatial hash rejects overlaps.
Packing is recomputed per frame, so interstitial cells can flicker.
Large cells have two dielectric interfaces with an exaggerated wall
thickness for ray precision. Fine cells approximate multiple scattering
with subsurface shading. The bed, rock fractures and blades are geometry.
The water uses volume absorption and a glass interface with IOR 1.33.
Transparent shadow rays approximate direct transmission. This omits
focused refractive caustics. The shading ripples are procedural.
The rendered rock has extra relief beyond the collision profile.

## Numerical checks

With seed 6138 and 64 output frames after two forcing periods, peak
marker elevations were 0.285 m at 20 cells/m and 0.349 m at 30.
At 20 cells/m the particle volume stayed within 0.000001 m³ of
1.114219 m³. Energy ranged from 2777 to 3081 J with active forcing.
Mean final-substep RMS divergence fell from 0.988 to 0.270 per second
across pressure projection. The tracked crest marker took 0.188 s to
fall 0.1 m versus 0.130 s in free fall. It remains coupled to the flow.
At 30 cells/m, the first twelve exported meshes enclosed 1.206–1.209 m³
against 1.128 m³ of particle volume. The positive reconstruction bias
is separate from particle conservation. A peak marker may be spray.
