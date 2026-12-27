# Amber Narrows

A swell enters through a sandstone arch and breaks on staggered shelves.
The Channel camera faces the sea. Steps faces the wash on the lower shelf.
Both [WebGL](foam-web.md) and [Cycles](foam-film.md) use the camera poses,
sky, low side light, sea and mineral palette from `public/channel.json`.
The mesh embeds that lighting and camera snapshot for offline rendering.
Regenerate the mesh after editing the scene, before baking.

## Four seconds at 24 fps

Run with Node 24, no packages required. After interruption, repeat the first command
with `--resume` appended if `checkpoint.bin` exists. Each directory belongs to a single scene and resolution.

```sh
node tools/foam/bake.mjs --mesh public/channel.wgm --res 40 --seed 6138 --frames 96 --out test-results/channel40
node tools/foam/film/export.mjs test-results/channel40 test-results/channel-film40 0 95
node tools/foam/web.mjs test-results/channel-film40 test-results/channel40.wfw
blender -b --factory-startup --python-exit-code 1 --python tools/foam/film/render.py -- test-results/channel-film40 channel 0 95 test-results/channel-images 128
```

For the second camera replace `channel` with `steps` and choose a separate
output folder. The browser blends across the cut. The offline frames
contain the simulated motion without that transition.

On a shared CPU, 192 warm-up and 96 output frames took 239 seconds at
12 cells/m. One 40 cells/m solver frame took 103 seconds, giving roughly
8 hours for 288 such frames. Allow 8–12 hours including changes in load
and checkpointing, excluding export and rendering. This is an estimate.

## Rebuild the solids (development only)

```sh
git clone https://github.com/maxliebscher/GeoloJS.git ../GeoloJS
git -C ../GeoloJS checkout 3ceb658a958eac903859b1f579dba0100ad35134
node tools/foam/channel.mjs ../GeoloJS
```

The generator uses the GeoloJS sandstone sea arch and individual blocks.
The optional `swell` object controls the incoming wave packet and impact
response. The `art` object travels with the mesh into the film export.

## WGM version 1

Pass any WGM file with `--mesh`. It is a gzip stream of UTF-8 JSON.
The root contains integer `version` 1 and a nonempty `bodies` array.
Each body contains a `kind` of `rock`, `ledge` or `bed`, a flat numeric
`positions` array of XYZ triples and an `indices` array of zero-based
triangle triples local to that body. Use consistently outward-facing
triangles, one closed solid per body. Solids may intersect. Close an open
terrain below the tank and include its sides. A minimal tetrahedron is

```json
{"version":1,"bodies":[{"kind":"rock",
"positions":[0,0,0, 0.3,0,0, 0,0.3,0, 0,0,0.3],
"indices":[0,2,1, 0,1,3, 0,3,2, 1,2,3]}]}
```

Use scene units (two metres here, set by metresPerUnit) with Y up, still water at Y = 0. The domain is
X in [−1, 1], Y in [−0.4, 0.6], Z in [−0.5, 1.5]. Waves enter from
positive Z. Keep gaps and thin ledges at least three solver cells across.
Samples are taken along each coordinate axis. Nonzero winding intervals
are unioned per ray before taking a majority vote across axes. This
tolerates a local missing facet when two projections still agree.
Large openings, reversed patches and subcell features can misclassify
cells. Eight upwind sweeps propagate approximate Euclidean distance
from union boundaries. Negative distances are solid. Trilinear samples
and gradients control nonpenetration, tangent slip and entrainment.

The version 10 index adds `mesh`, the distance grid resolution in cells per scene unit
(maximum of 48 and the solver resolution). The cache stores the input
verbatim as `scene.wgm`. The [WFC4](rendering.md#bake-locally) core stays
unchanged. Its legacy wall channels are unused. Each frame has a matching
`00000.wet` file with one unsigned byte per vertex in body order. Zero is
dry and 255 is saturated. Liquid occupancy wets neighbouring vertices.
Water drains along descending triangle edges and evaporates. Coarse
meshes need subdivision for a narrow wet band. Film export copies those
files and writes `distance.f32` in little-endian scene units with X fastest,
then Y and Z, dimensions (2r+1, r+1, 2r+1), starting at the domain minimum.
This replaces the planar profile for mesh scenes. The [WFP1](foam-film.md)
coordinates map (x,y,z) to (x,−z,y). Contact uses the same signed grid.
The renderer ignores legacy kind 1 caps. It renders only clear kind 2 spray as separate particles.
