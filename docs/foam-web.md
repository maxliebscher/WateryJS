# Amber Narrows in WebGL

Run `npm run dev` and open [Cove](../examples/cove.html). Drag to orbit,
scroll to zoom and use Channel or Steps to change the view. Pause, scrub or
select quarter speed. Lite caps the render size at 960 × 640, drops MSAA
and omits the finest noise octave. Playback needs WebGL 2 and gzip
DecompressionStream.

## Pack a film export

With Node 24, from the checkout, pass the directory containing the film
export and the destination file. The packer needs no installed packages.

```sh
node tools/foam/web.mjs test-results/channel-film40 test-results/channel40.wfw
npm run dev
```

Open `/examples/cove.html?view=channel&cache=/test-results/channel40.wfw`.
Append `&quality=lite` or `&frame=47` for a fixed, zero-based capture
relative to the start of the export. Serve the file as binary data.
The gzip stream is part of the format, so do not mark it as HTTP gzip
content encoding.

Use a 24 fps WFP1/WFS2 mesh export of 1–96 frames with a bed, scene.json,
scene.wgm and the wfp, wfs, wfa, wfl, wfj, wet and wfr files for each key.
For longer shots, export a subrange to a new directory. The water input
uses 32-bit indices. Only the static rock cage has a 65,535 vertex limit.
Both packed and decoded files must be below 12,000,000 bytes. Oversize
inputs fail before replacing the output.

To reproduce the bundled 96-frame sample at 12 cells/m run

```sh
node tools/foam/bake.mjs --mesh public/channel.wgm --res 12 --seed 6138 --frames 96 --out test-results/coarse
node tools/foam/film/export.mjs test-results/coarse test-results/f12 0 95
node tools/foam/web.mjs test-results/f12 public/cove.wfw
node --test test/foam-web.test.mjs
```

## WFW1

Little-endian. The 32-byte header holds the four magic bytes and seven
uint32 values for lattice width, key count, rock vertex and index counts,
metres per unit, chart period and first source frame. Rock records have
three signed 16-bit coordinates in 1/16384 units, three normal bytes and
one occlusion byte. Unsigned 16-bit triangle indices follow, then a
384 × 384 RGB bed atlas with depth, relief lighting and mineral variation.

Each key has 89 × 89 water records, four bits of wetness per rock vertex
(padded to whole bytes) and 256 spray slots. Each water record contains
16-bit elevation, two normal bytes, first exit depth, contact, coverage,
aeration and two pairs of signed flow offsets biased by 128. Spray stores
three 16-bit coordinates, vertical speed and weight. See
[the decoder](../examples/foam-web.js) for scaling.

The rock pass supplies colour and depth to the water shader. The depth
difference controls the meniscus and the shallow transition over the rock.
The player estimates contact speed from consecutive elevations. It uses
six keys of rising contacts to launch instanced fans along the local
contact gradient. The falling plumes leave a damp trace for up to 15
keys. Both effects replay on seeks from existing records. Runoff uses
the combined wetness field and local retreat speed. The cache stores no
separate runoff velocity. The shader estimates bed normals from the
height atlas and attenuates transmitted light under dense foam.

The browser starts after five complete keys or the entire clip if shorter.
It retains the stream for seeks and interpolates in reusable buffers.
The last key blends into the first over eight extra ticks. This is a
visual transition between potentially different water states. A constant
15,488 triangles represent the highest simulated surface. An additional
9,856 triangles continue the mouth into a moving ocean. The surfaces
share a row and blend over 2.02 metres. Overhangs affect thickness
but cannot show a separate lower pool through a fold. The bed and distant
reflections are shader approximations. Use [Cycles](foam-film.md) for
full geometry and ray tracing.
