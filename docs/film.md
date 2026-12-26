# Cycles film workflow

Use the repository checkout, Node 24 and a Blender 5.2 installation with
Cycles. The tools run separately from the browser and the npm package.
No assets or additional Python packages are needed. Paths below are
relative to the project root. Keep output under ignored test results.

```sh
node tools/foam/bake.mjs --res 40 --seed 6138 --frames 64 --out test-results/bakes/cove40
node tools/film/export.mjs test-results/bakes/cove40 test-results/film/cove40 0 63
blender -b --factory-startup --python tools/film/render.py -- test-results/film/cove40 rock 0 63 test-results/images/cove40 128
blender -b --factory-startup --python tools/film/render.py -- test-results/film/cove40 raft-close 8 10 test-results/images/close40 192
blender -b --factory-startup --python tools/film/render.py -- test-results/film/cove40 foam-only 32 35 test-results/images/foam40 64
```

See [bake sizes and WFC4](rendering.md#bake-locally) for 20, 40 and 80
cells/m, RAM and timing. Bake with a new directory when changing the
solver. Add `--resume` to an interrupted bake. Export and render ranges
are inclusive and zero-based. Both accept subranges for retries.
Re-export earlier WFC4 bakes to create the new .wfs files. For the new
forcing and emission, start with an empty bake directory. Use one
directory per bake and one image directory per view. Assemble five-digit
PNG files at 24 fps. Play the same bake on the dev server with
`/examples/foam.html?view=rock&cache=/test-results/bakes/cove40`.

Choose `rock`, `raft-close`, `clay` or `foam-only`. Diagnostic views
`eye` and `far` expose the edges of the tank. The script selects all
OptiX devices when available and otherwise uses CPU. It sets persistent
data, a centred 0.065-frame shutter, 1280 × 720 output and denoising with
albedo and normal. For quick CPU tests set `WATERY_WIDTH=192` and
`WATERY_DENOISE=0`. Use a low sample count for framing only.

Budget roughly 3–6 GiB per RTX 3080 for the 40–80 cells/m scenes and
8–16 GiB host RAM for rendering. Both devices need their own scene copy.
These estimates allow for the BVH, motion steps, mesh attributes and
denoising buffers. Subdivision targets about 1.2 mm at full resolution
and 1.85 mm below 720 pixels wide. The exact count depends on coverage.
Start with a single frame (e.g. 8 8). The earlier point renderer took
17 s on two RTX 3080s at 64 samples in Blender 5.2. The new film geometry
has only been exercised on CPU with Blender 4.3.2 at 480 × 270 without
OpenImageDenoise. Its GPU time and memory use have yet to be measured.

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
| Points | Nine float32 per point for XYZ, radius, velocity XYZ, age in seconds clamped to one and kind (0 air source, 2 drop) |
| Film | 20480 bytes of rock film as in WFC4 |

The closed mesh is reconstructed at twice the solver resolution.
Near-interface marker speeds are transferred to a grid and interpolated
to the surface. Two linear shape keys span two frame intervals around
the sample, so motion blur works across topology changes. Velocity is
constant within a shutter. Old caches lack some or all velocity channels.

## Material coordinates and meshing

Each .wfp file has a matching .wfs sidecar. The scene manifest identifies
this layout as WFS1. It is a headerless little-endian array with nine
float32 values per liquid vertex, in the same order as the mesh.

| Offset in floats | Meaning |
| --- | --- |
| 0 | Resolution-normalized air coverage before optical saturation |
| 1 | Weighted mean age in seconds clamped to one |
| 2 | Upward component of the surface normal |
| 3–5 | First backtraced material position in Blender coordinates |
| 6–8 | Second backtraced material position in Blender coordinates |

The exporter projects simulated air onto the water field. Compact kernels
stretch along the current with a tapered upstream tail. Air from multiple layers
adds to the column. Coverage grows during the first quarter second.
The exporter replays up to 23 earlier cache frames even for subranges.
Two overlapping 24-frame histories restart 12 frames apart. Each traces
surface points through trilinearly interpolated marker velocities on a
28 cells/m grid. The renderer blends cell distances with complementary
squared sine weights, so a chart resets at zero weight. Contact uses the
signed gap to the same triangulated boulder front used for rendering.

The renderer splits liquid triangles near air or stone, clips shared edges
to the film contour and raises domes over the retained area. The underside
sits 0.12 mm below the liquid, with side walls around the perimeter and
each aperture. Two scales of
jittered cells open holes as the foam drains. Thickness, opacity, subsurface
scattering and transmission distinguish fresh folds from aged film.
Only detached drops use sphere geometry. Surface velocities in m/s drive
both the water and film. The shutter is about 2.71 ms at 24 Hz.
The bed, rock fractures and blades are geometry. Glass with IOR 1.33
and volume absorption approximates water. Transparent shadow rays omit
focused caustics. Wind detail is procedural. The sculpted front has
additional relief beyond the collision surface.

## Numerical checks

For seed 6138 and 64 output frames after two forcing periods the maximum
marker heights were 0.295 m at 20 cells/m and 0.327 m at 30. A peak marker
can include spray. At 20 cells/m particle volume stayed within 0.000001 m³
of 1.114219 m³. Energy ranged from 2751 to 2976 J with active forcing.
Mean final-substep RMS divergence fell from 0.949 to 0.257 per second.
The first tracked peak in the output took 0.271 s to fall 0.1 m versus
0.145 s ballistic. It remained supported by water. The first 40 closed
meshes enclosed 1.206–1.215 m³. This positive reconstruction bias is
separate from particle conservation.

At frames 8, 20 and 32 the median speeds at vertices with coverage above
one were 0.180, 0.177 and 0.275 m/s. Median absolute vertical speeds were
0.116, 0.105 and 0.178 m/s. The two charts limit stretch but cannot lock
all openings to individual cells through a fold. Small holes can close and
reopen during chart blending. Browser playback uses an optical preview.
