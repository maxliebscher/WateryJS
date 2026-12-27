# Cycles film workflow

See [the mesh cove](cove.md) for arbitrary solids, the gap and lee cameras and the six-second bake.

Use the repository checkout, Node 24 and a Blender 5.2 installation with
Cycles. The tools run separately from the browser and the npm package.
No assets or additional Python packages are needed. Paths below are
relative to the project root. Keep output under ignored test results.
An existing v9 bake can be reused. Skip the first command in that case.
Export to a new directory so older sidecars cannot be read with a new manifest.

```sh
node tools/foam/bake.mjs --res 40 --seed 6138 --frames 64 --out test-results/cove-v9/r40
node tools/foam/film/export.mjs test-results/cove-v9/r40 test-results/cove-v9/sheets40 0 63
blender -b --factory-startup --python tools/foam/film/render.py -- test-results/cove-v9/sheets40 rock 0 63 test-results/cove-v9/rock7-40 128
blender -b --factory-startup --python tools/foam/film/render.py -- test-results/cove-v9/sheets40 raft-close 30 32 test-results/cove-v9/close7-40 192
blender -b --factory-startup --python tools/foam/film/render.py -- test-results/cove-v9/sheets40 foam-only 44 46 test-results/cove-v9/foam7-40 64
```

See [bake sizes and WFC4](rendering.md#bake-locally) for 20, 40 and 80
cells/m, RAM and timing. Add `--resume` to an interrupted bake. Export and render ranges
are inclusive and zero-based. Both accept subranges for retries.
Start in a new directory to include the revised emission and volume
constraint. Existing WFC4 files can be exported but lack the constraint
unless the index records particle volume. Use one directory per bake and one image directory per view. Assemble five-digit
PNG files at 24 fps. Play the same bake on the dev server with
`/examples/foam.html?view=rock&cache=/test-results/cove-v9/r40`.

Choose `rock`, `raft-close`, `clay` or `foam-only`. Diagnostic views
`eye` and `far` expose the edges of the tank. The script selects all
OptiX devices when available and otherwise uses CPU. It sets persistent
data, a centred 0.065-frame shutter, 1280 × 720 output and denoising with
albedo and normal. For quick CPU tests set `WATERY_WIDTH=192` and
`WATERY_DENOISE=0`. Use a low sample count for framing only.

Budget roughly 4–8 GiB per RTX 3080 for the 40–80 cells/m scenes and
8–16 GiB host RAM for rendering. Both devices need their own scene copy.
These estimates allow for the BVH, motion steps, mesh attributes and
denoising buffers. Subdivision targets about 1.2 mm at 720 pixels wide and above, 1.85 mm at 400–719 pixels and 2.5 mm for
smaller previews. The exact count depends on coverage.
Start with a single frame (e.g. 8 8). The previous mesh renderer took
65–72 s on two RTX 3080s at 128 samples in Blender 5.2. The new film geometry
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
| Points | Nine float32 per point for XYZ, radius, velocity XYZ, age in seconds (older files clamp to one) and kind (0 air source, 1 legacy cap ignored by Cycles, 2 drop) |
| Film | 20480 bytes of rock film as in WFC4 |

The closed mesh is reconstructed at twice the solver resolution.
Near-interface marker speeds are transferred to a grid and interpolated
to the surface. Two linear shape keys span two frame intervals around
the sample, so motion blur works across topology changes. Velocity is
constant within a shutter. Old caches lack some or all velocity channels.

## Material coordinates and meshing

Each .wfp file has a matching .wfs sidecar. The scene manifest identifies
this layout as WFS2. It is a headerless little-endian array with nine
float32 values per liquid vertex, in the same order as the mesh.

| Offset in floats | Meaning |
| --- | --- |
| 0 | Resolution-normalized air coverage before optical saturation |
| 1 | Weighted mean age in seconds (older files clamp to one) |
| 2 | Signed foam footprint after area limiting, positive inside |
| 3–5 | First backtraced material position in Blender coordinates |
| 6–8 | Second backtraced material position in Blender coordinates |

The exporter projects simulated air onto the water field. Compact kernels
stretch along the current and contract across it by reciprocal factors.
Air from multiple layers adds to the column. With `life: true` in
`scene.json`, each frame also requires a `.wfl` sidecar, one little-endian
float32 per liquid vertex. It stores a coverage envelope between zero
and one. Re-export existing caches to get the new history. Older exports
remain readable with an envelope of one. WFS1 stores normal Y at offset 2.

For each frame the exporter predicts the next positions of the current
samples using their 3D velocities. Nearest matches on the next mesh carry
mass, age and optical history. The initial frame inherits the pre-roll.
An unmatched old sample cannot restart a raft. Air younger than a second
can supply new coverage. The envelope rises by at most 1/24 per frame,
falls by at most 1/96 and the normalized drainage age increases by at most
1/144 on surviving samples. The WFC4 age channel saturates at 127/24 s.
Disappearance of the liquid surface, breaks at the rock and changes to
the triangulation can still cause faster changes to actual pixels.

Connected components of the positive field carry a surface area budget.
Nearest vertex matches distribute each previous budget across descendants.
Bisection reduces the footprint of a matched raft without fresh air until
its clipped triangle area fits the incoming budget. A merge can draw from
several parents. The limit precedes optical perforations and the contact
line. Pores can cross the rim of a film and leave open arcs.

Even subrange exports replay the bake from frame zero to recover area
history. Export the entire sequence once, then render subranges in parallel.
Two overlapping 24-frame inlet histories restart 12 frames apart. Mesh exports use 12 frames and restart six frames apart. Each traces
surface points through trilinearly interpolated marker velocities on a
28 cells per scene unit grid. The renderer blends cap and aperture fields with complementary
squared sine weights, so a chart resets at zero weight. Contact uses the
signed gap to the boulder front in its warped fault coordinates.

The renderer splits liquid triangles near air or stone, clips shared edges
to the film contour and raises domes over the retained area. The underside
sits 0.12 mm below the liquid, with side walls around the perimeter and
each aperture. A seeded population of 2–25 mm caps shares a finite
material chart. Larger domes form clusters. Drainage opens thin windows between caps even on small islands. Thickness, opacity, subsurface
scattering and transmission distinguish fresh folds from aged film.
Detached spray and pinned beads on the rock use sphere geometry. Surface velocities in m/s drive
both the water and film. The shutter is about 2.71 ms at 24 Hz.
The bed, rock fractures and blades are geometry. Glass with IOR 1.33
and volume absorption approximates water. Mesh scenes use a CPU projection of refracted
sunlight for bed illumination. This samples the current liquid triangles,
uses smooth vertex normals and deposits flux on a common receiver plane.
The plane approximates individual stone heights and excludes multiple
refractions. Shadow rays still pass through the water and intersect the
foam geometry. Two distorted gravity-capillary wave trains vary the
front-facing reflections. Fresnel mixes the rippled glossy path with a
refraction path using smooth mesh normals. Small wind slopes affect only
the reflection and its weight. The pinned beads are static. The sculpted front has
additional relief beyond the collision surface.

## Numerical checks

For seed 6138 and 64 output frames after two forcing periods the maximum
marker heights were 0.295 m at 20 cells/m and 0.327 m at 30. A peak marker
can include spray. At 20 cells/m particle volume stayed within 0.000001 m³
of 1.114219 m³. Energy ranged from 2751 to 2976 J with active forcing.
Mean final-substep RMS divergence fell from 0.949 to 0.257 per second.
The first tracked peak in the output took 0.271 s to fall 0.1 m versus
0.145 s ballistic. It remained supported by water. With volume fitting, all 64 exported meshes enclosed
1.114182–1.114310 m³ at 20 cells/m and 1.127818–1.127923 m³ at 30.
Maximum absolute volume errors were below 0.0082% and 0.0104% respectively.
All checked edges had two incident faces.

In the front of the tank at frames 8, 24 and 30, the median angle
between adjacent area-weighted normals dropped from 2.00° to 1.63°.
The 95th percentile dropped from 5.64° to 4.57°. The comparison uses
upward-facing samples with |X| below 0.7 m and solver Z from 0.44 to
1.22 m. It measures the geometry feeding refraction. Fine refraction
details also depend on shadows, denoising and the procedural bed.

The earlier inlet export at 20 cells/m averaged 0.982 m² of signed footprint area
before contact and perforation. The previous vertex threshold gave
1.212 m². The area test translates a synthetic island by 1 cm per frame
while varying density and mesh spacing for 48 frames. It checks geometric
area independently and allows growth when fresh air arrives.

The two charts limit stretch but cannot lock every aperture to individual
cells through a fold. Small holes can close and reopen during blending.
The browser uses an optical preview of the same air and liquid cache.
