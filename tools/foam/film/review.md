# Bay film checks

For the current spray sizes, WFJ format and commands see the
[surface review](surface-review.md). The following results predate WFJ.

Use a complete 96-frame mesh cache from 793528f. These commands read the
cache and write separate film and image directories. Frame numbers are
inclusive. No simulation or mesh regeneration is needed.

```sh
node tools/foam/film/export.mjs out/c40 out/f40 0 95
blender -b --factory-startup --python tools/foam/film/render.py -- out/f40 bay 0 95 out/bay40 128
blender -b --factory-startup --python tools/foam/film/render.py -- out/f40 lee 0 95 out/lee40 128
```

For a quick check, render 23–26 and 45–51 first. Run the separate film
tests with `node --test tools/foam/film/film.test.mjs`. For mesh exports with
`impact: true`, each frame adds two little-endian float32 arrays in [0,1].
WFA has one entrained-air value per WFP liquid vertex. WFR has one draining
film value per original WGM vertex in body order. Secondary drops use
existing WFP kind 2, velocity in Blender axes in scene units per second,
age in seconds and diameter below 4 mm. Rendering older exports skips
the extra volumes and runoff. To resume, rerun the exporter starting at
the first missing frame. It replays the preceding history without writing
those frames. Use one exporter revision throughout a sequence.

## Paired inspections

Local 20 cells/m bay, seed 6138, 24 fps. Each row lists the three most
noticeable observations in order. Pairs use consecutive frames. Depth and
normal passes use 320×180 camera rays. Colour checks use small Cycles CPU
previews without denoising. Noise limits judgments of fine spray and grain.

| Pass | Frames and change | First | Second | Third |
| --- | --- | --- | --- | --- |
| 1 | 0–1 initial ray probe | Early exits below right shoulder | Red notch under toe | Smooth grey floor away from shore |
| 2 | 5–6 initial probe | Narrow amber seam on right | Exposed foreground bed | Dark upper-left recess |
| 3 | 35–36 initial probe | Broad orange right patch | Steep lower normals | Left toe turns sharply |
| 4 | 20–21 and 25–26 initial colour | Hard turquoise foreground | Thin impact front | Isolated glints dominate contact |
| 5 | 45–46 and 50–51 initial colour | Stretched right fringe | Thin bright border | Pale spotted upper face |
| 6 | 0–1 deeper solid overlap | Right fringe shrinks | Small toe exit remains | Foreground slopes stay broad |
| 7 | 5–6 deeper overlap | Large central exit gone | Small amber patch on right | Left slot still steep |
| 8 | 35–36 deeper overlap | Fewer exits at toe | Orange behind left stone | Right seam reduced to tips |
| 9 | 20–21 and 25–26 shorter charts | Thin crest remains | Bed still strong on left | Small floating fragments survive |
| 10 | 45–46 and 50–51 strain relaxation | Less combing right | Line still continuous | Water still smooth between islands |
| 11 | 0–1 wind and scattering | Bed too dark | Right foam still distinct | Circular green marks on dry rock |
| 12 | 35–36 same treatment | Bright continuous contact | Toe almost black | Left wash separated into patches |
| 13 | 20–21 entrained layer | Narrow pale edge at impact | Open water too dark | Fine droplets unresolved |
| 14 | 45–46 variable contact | Shorter bright line | Narrow channels between foam | Strong specular flecks on wet stone |
| 15 | 25–26 lee | Foreground wash bright | Middle water loses bed | Small isolated caps persist |
| 16 | 0–1 lighter volume and height bands | Turquoise returns on left | Olive follows joint | Dark toe retains sharp glints |
| 17 | 35–36 revised wet band | Less wire at the toe | Wet edge reads sharply | Bright specks compete with the wash |
| 18 | 45–46 and 50–51 foam isolation | Vertical clumps on right | Distinct outer islands | Fine line nearly gone |
| 19 | 45–46 right crop at 480 width | Long pale fingers under rock | Pores sparse inside fingers | Gaps hold their shape |
| 20 | 25–26 same crop | Little bed contrast | Small fragment drifts to edge | Broken band above fragment |
| 21 | 23–26 reflected slope difference across chart reset | Directional crests in open water | Reduced slope in raft centres | Finer bands at stone |
| 22 | 45–46 lee after chart weight correction | Strong wet glints | Turquoise in left pocket | Bottom rim of wash still soft |
| 23 | 45–46 right crop after extending both charts with the skin | More open pores below lip | One long central finger remains | Outer islands little changed |
| 24 | 45–46 and 50–51 final isolation | More gaps in draining front | Broad bands still aligned with flow | Small fragments remain separate |

At frames 0, 5 and 35 the number of refracted rays leaving water before
hitting a solid fell from 2300, 1685 and 2340 to 778, 366 and 465. The
liquid had no open edges in the seven inspected meshes (0, 5, 20, 25,
35, 45, 50). This identifies a secondary interface near the collision
skin as a contributor. The probe includes legitimate exits from folds
and uses the collision cage, so it cannot certify that all highlights
are clean. For the same diagnostic run:

```sh
blender -b --factory-startup --python tools/foam/film/probe.py -- out/f40 bay 35 36 out/rays
```

Measured on positive foam edges right of x=0.1 before contact extension,
the 99th percentile chart length ratio dropped from 5.42 to 2.19 at 45
(first chart), and from 4.75 to 2.15 at 50 (second chart). The relaxation
is iterative, so the local target is not a hard bound. Drop diameters
peaked at 3.9 mm over 53 frames. Files from a separate 20–21 export
matched the same frames in the continuous run byte for byte.

The draining film follows cage edges and modifies the coat normal and
gloss. It has no detached sheet geometry. The air volume is a short-lived
surface layer. The higher resolution run, OptiX memory and full-size
render time remain unmeasured.
