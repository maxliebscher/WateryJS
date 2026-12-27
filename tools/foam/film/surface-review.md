# Surface and impact checks

The mesh exporter adds a WFJ file for each frame when scene.json has
`fans: true`. Each record contains nine little-endian float32 values in
Blender axes. The values are launch position XYZ, velocity XYZ, half-width,
age in seconds and phase in radians. Lengths use scene units and velocities
use scene units per second. An empty file means no active fans. WFP kind 2
still carries clear drops. Only the secondary impact model can exceed
3.9 mm diameter, up to 12 mm. Fan roots use near-wall velocities and the
free surface density test. Flight, breakup and the channel coat approximate
secondary motion without coupling back into the liquid.

Use a separate output directory when changing exporter revisions.
Existing cache frames from 793528f can be read directly. For a 96-frame run:

```sh
node tools/foam/film/export.mjs out/c40 out/f40r12 0 95
blender -b --factory-startup --python tools/foam/film/render.py -- out/f40r12 bay 0 95 out/bay12 128
blender -b --factory-startup --python tools/foam/film/render.py -- out/f40r12 lee 0 95 out/lee12 128
node --test tools/foam/film/film.test.mjs
python tools/foam/film/check.py
python tools/foam/film/check.py out/f40r12 20 21 22 23 24 25 26 30 45 50
```

The Python checks need NumPy. On the local 53-frame bay export at 20 cells/m,
seed 6138, the ten frames above gave RMS slopes of 0.1308–0.1502 before
shore damping and projection onto the local tangent plane. This measures
the two-chart wind contribution, excluding the underlying swell. Frame 22
contained 1,529 clear drops of 2–12 mm across the domain, including 292
at least 4 mm across. Counts include occluded and off-camera particles.

## Crop log

Consecutive 24 fps pairs, 192 × 112 pixel borders at 1280 × 720, top-left
pixel coordinates. Blender 4.3.2 CPU, 12–32 samples, no denoising. After
the initial full-scene check the crop harness reduced rock subdivision and
culled distant raft triangles with a guard band. This limits conclusions
about reflected detail and fine drainage. Water-only checks hid surface
foam. The three observations in each row are in descending visual priority.

| Pass | View, frames, origin | First | Second | Third |
| --- | --- | --- | --- | --- |
| 1 | Bay 30–31 (255,491), prior material | Low contrast on open water | Soft isolated fleck | Diffuse upper edge |
| 2 | Bay 30–31 (980,264), prior material | Dark empty middle | Soft corner patch | Little variation in sky reflection |
| 3 | Lee 50–51 (370,460), prior material | Soft lower-left pad | Pale haze to right | Dim background |
| 4 | Bay 22–23 (515,280), thin lens | Crest still soft | Exposed dark notch at left | Little spray over rock |
| 5 | Bay 30–31 (255,491), wind only | Sky brightens entire crop | Blue cast dominates | Flecks lost in sampling noise |
| 6 | Bay 22–23 (760,492), wind only | Too much cyan | Dark troughs shallow | Few distinct bright ridges |
| 7 | Bay 22–23 (510,285), initial fans | Tall glass spikes | Wide tips hide rock | Crowded splash base |
| 8 | Bay 30–31 (980,264), reflection gate | Open holes return | Torn diagonal fringe | Large quiet pool on left |
| 9 | Bay 30–31 (255,491), water only | Moving diagonal reflection | Bright upper left | Smallest ripples noisy |
| 10 | Bay 25–26 (687,246), impact | Pale fold partly merged with stone | Short glint cluster | Porous trailing edge |
| 11 | Bay 22–23 (760,492), water only | Dark troughs separate | Cross-wind variation | Lower contrast on right |
| 12 | Bay 30–31 (113,532), outer raft | Open diagonal holes | Sky competes with small cells | Lower half mostly clear |
| 13 | Bay 47–48 (922,340), backwash | Parallel channels remain | Thin tips close together | Dark wet overhang |
| 14 | Bay 22–23 (510,285), shortened fans | Rock readable through burst | Smaller rim glints | Lower front still soft |
| 15 | Bay 30–31 (1075,168), shoulder | Larger holes in fold | Broken thin edge | Dense middle still pale |
| 16 | Lee 50–51 (370,460), reduced haze | Dark gaps in lower-left lens | No broad grey fringe | Small glints on right |
| 17 | Lee 45–46 (557,108), wet rock | Broad blue sheen | Strong isolated glints | Channels hard to distinguish |
| 18 | Bay 47–48 (922,340), 3D cross-cuts | Larger breaks in wash | Some long fingers remain | Finer top fringe |
| 19 | Bay 22–23 (510,285), drainage restored | Smaller sheets stay near crest | Dark opening returns between impacts | Isolated glints hard to resolve |
| 20 | Lee 45–46 (557,108), extra channel mask | Broad sheen persists | Little change in glints | No clear gain in channel visibility, reverted |

Rivulets still read mainly as changing gloss. Some of the steep wash
remains elongated. The crop checks do not establish full-frame OptiX
cost or temporal continuity over all 96 frames.
