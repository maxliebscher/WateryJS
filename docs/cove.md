# Mesh cove

For the four-metre bay and its high camera, see [Bay](bay.md).

The cove is a two-metre wave tank with a constriction between basalt blocks,
a scoured bed and a sheltered return pool. Six boulders and a stratified
ledge sit over a closed sand bed. The `gap` camera looks through the throat
with a 35 mm lens. The 40 mm `lee` camera moves diagonally towards the wet
rock. The camera positions advance 13 and 7.2 cm respectively in six seconds.
In Cycles `cove` is an alias for `gap`.

## Run the scene

Use Node 24 and Blender 5.2 from the project root. The committed mesh is
ready to bake. No generator checkout is required to run it.

```sh
node tools/foam/bake.mjs --mesh public/cove.wgm --res 40 --seed 6138 --frames 144 --out test-results/cove/r40
node tools/foam/film/export.mjs test-results/cove/r40 test-results/cove/export40 0 143
blender -b --factory-startup --python tools/foam/film/render.py -- test-results/cove/export40 gap 0 143 test-results/cove/gap40 128
blender -b --factory-startup --python tools/foam/film/render.py -- test-results/cove/export40 lee 0 143 test-results/cove/lee40 128
```

Assemble each sequence of five-digit PNGs at 24 fps. For a first check,
replace `0 143` on the **render** lines with `24 25` for the crest and
`44 45` for the return. The exporter replays area history from zero.
Use a fresh output directory for a different scene. To continue a bake
repeat the same bake command with `--resume`. It checks the mesh bytes,
version, seed and resolution against the saved state. Do not mix sidecars.

Run `npm run dev` and open `/examples/cove.html?view=gap` or
`/examples/cove.html?view=lee` on the Vite server after baking. The page
defaults to `/test-results/cove/r40`. Without that cache the interactive
page labels and plays the bundled inlet instead. An explicit cache path
or a fixed frame requires the requested data. Override with
`&cache=/test-results/cove/r16`. Add `&gl` for WebGL 2 or `&frame=24` to
hold a frame. The browser uses the same markers, liquid surface, air and
per-vertex wetness with approximate optics. The detailed bed scattering,
mussel colonies, individual menisci and depth of field are film features.
The older [inlet commands](foam-film.md) still work without `--mesh`.

## Sizing

```sh
node tools/foam/bake.mjs --mesh public/cove.wgm --res 16 --seed 6138 --frames 144 --out test-results/cove/r16
node tools/foam/bake.mjs --mesh public/cove.wgm --res 80 --seed 6138 --frames 144 --out test-results/cove/r80
```

Each includes 128 warm-up steps at the output frame rate, followed by
144 stored frames. Planning estimates for this geometry and one worker
include the extra grid and the three winding scans. Solver work scales
roughly with cell count times substeps times pressure iterations.
Machine load, geometry and the number of active cells matter.

| Cells/m | Bake RAM allowance | Bake wall time | Export RAM allowance | Export wall time |
| --- | ---: | ---: | ---: | ---: |
| 16 | 256 MiB | 55 s measured | 512 MiB | 1–3 min |
| 40 | 640 MiB | 35–80 min | 1 GiB | 5–20 min |
| 80 | 2 GiB | 10–22 h | 3 GiB | 30–120 min |

The coarse bake on Linux AMD EPYC 9V74, Node 24.22.3, reached about
121 MiB sampled RSS. The larger sizes and export times are estimates.
For a 40 cells/m Cycles render at 1280 × 720, reserve 12–20 GiB host RAM
and approximately 5–9 GiB on **each** RTX 3080. Allow 1–3 min per image
on the pair, or 2.4–7.2 hours per camera. These are estimates based on
earlier scenes, not a measured upper bound. Both devices hold a copy of
the BVH. Check the first crest frame for memory before a long run.
CPU checks used Blender 4.3.2 at reduced resolution without denoising.

## Generate a different level of detail

The optional development tool consumes the public GeoloJS checkout directly.
It uses its seeded piece generator, then shapes tide wear, cuts and bedding
and builds a closed sand volume. The runtime has no generator dependency.
The default 24-segment output has 52,064 triangles and occupies 411,794
bytes. The 48-segment variant has 197,216 triangles. Regenerate the bake
whenever the geometry changes.

```sh
git clone https://github.com/maxliebscher/GeoloJS.git ../GeoloJS
git -C ../GeoloJS checkout 7585ddca35af72a12f05eb236d3ed7c9f71afccf
mkdir -p test-results/cove
node tools/foam/cove.mjs ../GeoloJS test-results/cove/fine.wgm 48
node tools/foam/cove.mjs ../GeoloJS test-results/cove/compact.wgm 24
```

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

Use metres with Y up, still water at Y = 0. The domain is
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

## Checks and boundaries

At 16 cells/m with seed 6138 the 144 measured particle volumes stayed
within 0.000001 m³ of 0.632965 m³. Maximum absolute reconstructed volume
error was 0.01491%. Energy ranged from 1819 to 1954 J under forcing.
Mean final-substep RMS divergence fell from 0.937 to 0.168 per second.
A supported peak took 0.438 s to descend 10 cm against 0.143 s for a
ballistic particle. Mean longitudinal surface velocity near the throat
(|X| < 0.093 m, |Z − 0.45| < 0.048 m, Y > −0.11 m) varied from −0.56
to +0.71 m/s. This measurement is a velocity, not a discharge.

`node --test test/foam-mesh.test.mjs` checks analytic distances,
a missing facet, overlapping interiors, independent wetness, marker
conservation and transport through the gap. The scene is a finite tank.
Diagnostic `eye` and `far` views expose its edges. The film uses static
pinned drops and shells. The mesh cameras are composed for the supplied
geometry. Other layouts may need their own camera poses.
