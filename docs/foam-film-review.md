# Film checks at the inlet and open bay

The changes are in the exporter and the offline renderer. Existing bakes
work. Export again before comparing motion. Blender reads the new coverage
sidecar only when the scene index declares it. Keep different generations
of exports in separate directories.

## Reproduce

Use the [bay workflow](bay.md) with `r=20`. For a short run that reaches
both review cameras, use these commands.

```sh
node tools/foam/bake.mjs --mesh public/bay.wgm --res 20 --seed 6138 --frames 53 --out test-results/bay/r20
node tools/foam/film/export.mjs test-results/bay/r20 test-results/bay/f20 0 52
blender -b --factory-startup --python tools/foam/film/render.py -- test-results/bay/f20 bay 30 31 test-results/bay/bay20 128
blender -b --factory-startup --python tools/foam/film/render.py -- test-results/bay/f20 lee 50 51 test-results/bay/lee20 128
```

Append `--resume` to the same bake command to continue from its last
checkpoint. For the inlet use the [film commands](foam-film.md) with the
original cache. The numerical inlet comparison used 64 frames at 20 cells/m.

## Optical diagnostics

```sh
WATERY_RAW=1 blender -b --factory-startup --python tools/foam/film/probe.py -- test-results/bay/f20 bay 30 31 test-results/bay/raw
blender -b --factory-startup --python tools/foam/film/probe.py -- test-results/bay/f20 bay 30 31 test-results/bay/closed
```

Change `bay 30 31` to `lee 50 51` for the close view. The probe traces
one centre ray per pixel at 320 × 180, without lighting or foam. The
normal pass encodes the geometric XYZ normal as RGB. In the depth pass
black denotes a miss or occluder. Grey measures the distance to the first
solid after refraction, with white at one metre. Red to yellow marks a ray
exiting the water before reaching a solid. This includes real folds and
lateral boundaries. The test uses collision triangles and excludes
decorative bed gravel, algae and fine displacement.

The closed surface reconstructed from smoothed occupancy often stopped
short of the collision cage. A second refraction at the dry seam produced
bright slivers even though the upward normals were continuous. The
renderer continues the submerged skin into the solid along the signed
distance gradient. Only vertices within 2.1 solver cells are affected.
Measure volume on the WFP mesh before this optical overlap. A zero exit
count is neither expected nor required.

## Inlet motion

Compared the same 64-frame 20 cells/m inlet cache with its earlier export.
For samples above −10 cm with solver Z above 10 cm, predict the next
position from velocity and match within 35 mm. Measure absolute changes
in the film opacity formula at vertices, with fixed representative relief
0.45, ignoring contact and cell clipping. Exclude pairs with zero opacity
at both ends. The 95th percentile decreased from 0.375 to 0.182, and the
fraction of increases larger than 0.5 fell from 0.50% to 0.05%. Mean
estimated opacity over the region increased from 0.110 to 0.140. These
are field estimates. They do not measure display luminance or guarantee
that individual holes survive a change of chart.

## Paired visual review

Blender 4.3.2 CPU, 24 fps. Each row covers consecutive frames. The first
bay comparisons use the existing 12 cells/m proxy. All inlet checks use
20 cells/m. The crops are from 480-pixel-wide renders at 22 samples.
Low-sample noise limits inspection of isolated highlights.

| Check | First observation | Second | Third |
| --- | --- | --- | --- |
| Inlet 24–25 before | Thin line at toe | Bright small island | Little breakup inside that island |
| Close 30–31 before | White foreground lobe | Smoother edges than crest | Open channel in middle |
| Raw bay 30–31 | Widespread exits below water | Smooth upper normals | Steep turn at right |
| Raw lee 50–51 | Early exits surround foot | Narrow bottom visible | Faceted steep flank |
| First overlap bay 30–31 | Exits down to 4.8% at 30 | Grey bed continuous | Bright residual seam near toe |
| First overlap lee 50–51 | Exits down to 5.6% at 50 | Better diagonal depth gradient | Thin red strip persists |
| Wider overlap bay 30–31 | Exits down to 1.8% at 30 | Few early exits at centre | Some remain at the sides |
| Wider overlap lee 50–51 | Exits down to 2.9% at 50 | Depth follows rock | More residual exits at 51 |
| Optical correction bay 30–31 | Broad water visible over shelf | Less luminous toe | Bed too uniform |
| First envelope inlet 24–25 | Crest too dark | Foreground recedes | White margin survives |
| First envelope close 30–31 | Perimeter breaks up | Middle still open | Shadow detail weak |
| Restored opacity inlet 24–25 | Crest visible again | Cooler returning islands | More water at right |
| Restored opacity close 30–31 | Stronger lobe | Pores now cross outline | Central neck too thick |
| Moving film bay 30–31 | Wash holds at left | Dense islands at right | Small bright line remains |
| Refracted bed bay 30–31 | More varied green | Darker shelf | Granular bottom still hard to resolve |
| Refracted bed lee 50–51 | Wet toe visible | Broken light at left | Some very dark submerged rock |
| Mineral relief bay 30–31 | No parallel bands apparent at preview scale | Olive mottling visible | Upper face still pale |
| Inlet crop before 24–25 | Smooth oval at left | Long pale strip above | Sparse right edge |
| Inlet crop first revision 24–25 | More broken strip | Fewer detached pads | Filled bridge on right |
| Close crop before 30–31 | Lower mass nearly solid | Broad dark opening | Upper patch stretches |
| Close crop first revision 30–31 | Pores in lower mass | Upper patch too full | Water gap narrows |
| Close crop thinner 30–31 | Open central gap | Mixed apertures | Dense patches remain |
| Inlet crop thinner 24–25 | Small pad largely gone | Broad crest still present | Some faint returns lost |
| Bay seek 10–11 at 20 cells/m | Broken side patch | Toe stays dark | Pale upper face mottled |
| Raw bay 30–31 at 20 | Early exits across almost entire floor | Smooth main swell | Sharp change near flank |
| Embedded bay 30–31 at 20 | Visible grey depth gradient | Orange pocket below toe | Broad normals unchanged |
| Raw lee 50–51 at 20 | Thin orange band at foot | Yellow region dominates left | Turning normals at right |
| Embedded lee 50–51 at 20 | Much less secondary refraction | Steep narrow return at left | Dark pocket at toe |
| Previous bay 30–31 at 20 | Bright blue boundary | Oval satellite pads | Uniform green gaps on floor |
| Revised bay 30–31 at 20 | Blue boundary recedes | More open middle | Weak crest wash |
| Previous lee 50–51 at 20 | Sharp cyan rim | Solid white lower pad | Bright strip under edge |
| Revised lee 50–51 at 20 | Submerged face continuous | Smaller torn lower island | Dark foreground |
| Lower bay crop 30–31 | Ragged left tail | Small mixed openings | Faint isolated speck |
| Lower lee crop 50–51 | Perforated white centre | Strand extends downward | Dense shoulder still soft |
| Stronger fold bay 30–31 | Fuller crest | Satellite outlines still broken | Thickest parts too bright |
| Stronger fold lee 50–51 | Broader lower patch | Contact clearer | Upper patch fills in |
| Final bay 30–31 | Bright connected toe | Clear dark areas between islands | Some pale specks remain |
| Final lee 50–51 | Perforated lower patch | Wet face continues into water | Return still dark |

## Bay measurements at 20 cells/m

The 180-frame pre-roll and 53 output frames took 2,068 s on the shared
EPYC 9V74 CPU host, with 158 MiB peak sampled worker RSS. The same CPU
also ran review renders and tests during part of this interval. Exporting
frames 10–11 separately produced byte-identical WFP, WFS, WFL and wet
files. The bed probe reads the same unmodified WFP frames in both modes.

| Camera and frame | Liquid exits before solid, raw | After overlap |
| --- | --- | --- |
| Bay 30 | 37,973 / 40,289 | 2,127 / 40,578 |
| Bay 31 | 38,287 / 40,741 | 2,162 / 41,045 |
| Lee 50 | 26,021 / 27,049 | 580 / 28,769 |
| Lee 51 | 25,066 / 27,060 | 570 / 28,736 |

Maximum absolute reconstructed volume error was 0.0115% across the 53
frames, before optical overlap. Mean final-substep divergence RMS fell
from 0.899 to 0.287 per second. Forced energy ranged from 38.0 to 45.5 kJ.
At frame 50 the last completed 20 cm fall took 0.214 s against 0.205 s
ballistic. Local lift in the [bay gauge](bay.md) was 0.566 m.

Remaining limits include thin secondary exits under ledges, dark returns,
changes in perforation during chart blending and a receiver plane that
only approximates stone heights. Check the existing 20 cells/m export
on OptiX before a denser bake. Increasing solver resolution alone cannot
validate these optical effects or the final render budget.
