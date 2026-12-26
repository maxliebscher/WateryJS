# Rendering a breaking wave in Cycles

Run from the repository root with Node 24 and Blender. The target is Blender 5.2 with an OptiX device. The CPU smoke tests used Blender 4.3.2. Check the console for the OptiX device name. If no OptiX device is available the script uses CPU Cycles. The four views share an export. Re-export from raw data to update the crest continuation, aeration and tube track. Older WWF1 files remain readable but retain their original mesh, particles and eye position. Blender 5 uses the Resolution Mode menu on Points to Volume. Blender 4 uses the node property. All paths below are local and disposable except the original solver checkpoints.

## Existing runs

Use the directories containing config.json and the original numbered raw files in place of g14 and g16. No solve or WBC conversion is needed. The exporter reads version 2 frames from 24 through the inclusive end to reproduce the history of foam, displacement and entrained air. Do not mix seeds or change the configuration. The 14 cells/m run has a 16 m crest, the 16 cells/m run a 6 m crest.

```sh
node tools/film/wave-export.mjs .barrel-cache/g14 .barrel-cache/film14 47 76
node tools/film/wave-export.mjs .barrel-cache/g16 .barrel-cache/film16 47 76
```

For a first check on the 14 cells/m run, use these single frames after export.

```sh
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 tube 55 55 .barrel-cache/png14/tube 96
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 outside 52 52 .barrel-cache/png14/outside 96
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 collapse 64 64 .barrel-cache/png14/collapse 96
blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film14 sheet 70 70 .barrel-cache/png14/sheet 96
```

Each command below writes five-digit PNG files at 1280 × 720. Play at 24 fps. Use separate output folders because the cameras share frame numbers.

```sh
for r in 14 16; do
  blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film$r outside 47 62 .barrel-cache/png$r/outside 96
  blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film$r tube 52 71 .barrel-cache/png$r/tube 96
  blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film$r collapse 60 76 .barrel-cache/png$r/collapse 96
  blender -b --factory-startup --python tools/film/wave.py -- .barrel-cache/film$r sheet 68 76 .barrel-cache/png$r/sheet 96
done
```

Set WATERY_WIDTH to change resolution. Set WATERY_DENOISE=0 to inspect unfiltered samples. For batch jobs add --python-exit-code 1 before --python. Resume by setting first to the first missing frame. Each export frame is renamed after close. Exporting a range replays the earlier particle history and replaces frames in the requested range. Rendering can seek directly. Keep each export folder dedicated to a single bake.

## Capacity

Decimal GB. Raw disk counts frames 24–80 only. Allow extra for earlier checkpoints. The export disk budget covers 30 frames including allowance for splash complexity. Reserve another 1 GB for PNGs. Memory budgets are estimates for running each stage separately. Export time includes history replay. Cycles time is an unverified planning range for one laptop RTX 3080 at 96 samples. Time one representative impact frame before queuing the sequence.

| Cells/m × crest | Raw GB | Extra export GB | Host GB export / Blender | VRAM GB | CPU export | OptiX per PNG |
| --- | ---: | ---: | --- | ---: | --- | --- |
| 5 × 16 m | 2.32 | 2.5 | 2 / 5 | 4 | 1–4 min | 10–70 s |
| 14 × 16 m | 51.91 | 13 | 6 / 14 | 12 | 10–30 min | 55–170 s |
| 16 × 6 m | 28.59 | 15 | 6 / 14 | 14 | 10–35 min | 60–180 s |

On a Xeon Platinum 8573C with four CPU cores available, single-frame export stress tests used the actual full initial particle distributions in the frame-24 input slot. These exercise file I/O and memory sizing only. The 14 run read 910,629,696 bytes, peaked at 1.04 GB RSS and produced 7,340,364 triangles in 24 s. The 16 run read 501,433,536 bytes, peaked at 1.24 GB and produced 9,048,092 triangles in 47 s. Concurrent CPU work affected both timings. Blender 4.3.2 CPU rendered the updated 14 cells/m initial mesh at 96 × 54 and two samples with sampled peak process RSS of 7.46 GB. History adds up to 17 pilot grids and point sets, about 650 MB at 16 cells/m. At 5 cells/m the CPU bake at frame 52 produced 1,633,996 triangles and 75,946 points. The previous 16 cells/m exporter took about eight minutes for 30 frames and the previous renderer took 41–57 s per frame on a laptop RTX 3080. The ranges above allow for more triangles, mirrored spray and finer mist. Neither the updated peak memory during impact nor the three-minute target has been verified on that hardware.

## Crest and spray

The outer cross sections reflect into the interior of the simulated region. Over 2.35 m they transition from the fine surface to trilinear pilot samples at fractional delays of up to 16 frames. A slower phase change on the breaking side keeps the impact pile beside the falling lip. The open side merges into swell earlier. Matching delays, mirrored velocity and area weights extend the spray. The exported continuation is a visual extrapolation. It does not increase the simulated crest length or carry pressure back into the domain.

The film exporter tests for liquid on both sides before emitting compression spray. Wind and collision sources have different lifetimes. Foam coverage uses entrained density plus broken cell edges in low water. Cycles uses a sparse scattering grid with smaller mist kernels for surface foam. The sheet camera follows a weighted band of descending vertices. In fully broken water it can find only fragments.

## Browser packing

The browser still reads WBC1. Independent workers reconstruct and gzip frames while the main thread advances the ordered particle history. Reduce WATERY_WORKERS if RAM or disk bandwidth is constrained. The preview switch remains available for small checks.

```sh
WATERY_WORKERS=3 node tools/barrel/pack.mjs .barrel-cache/g14 .barrel-cache/g14.wbc 47 76
WATERY_WORKERS=3 node tools/barrel/pack.mjs .barrel-cache/g16 .barrel-cache/g16.wbc 47 76
```

## WWF1

The exporter streams 196,608 records at a time twice per output frame. Only one scalar rest label per marker persists alongside the fields and secondary state. A doubled anisotropic density grid supplies a consistent tetrahedral surface. A second derivative test narrows the kernel at opposing interfaces. Stretched boundary cells carry the shoulders into procedural swell, then close below the sea. The continuation is an approximation outside the simulated crest. Small detached components with spans below two cells become point samples. Missing subgrid filaments cannot be recovered.

scene.json carries the source configuration, fps and range. Each five-digit .wwf file is little endian with a 64-byte header. Bytes 0–3 are WWF1. Seven signed 32-bit integers follow in order for frame, vertex count, triangle count, point count, solver resolution, longitudinal origin and lateral origin in solver cells. At byte 32 four floats store tube eye XYZ and estimated clearance in metres. The final 16 bytes are reserved.

- Vertices store eight float32 values for XYZ in metres, XYZ velocity in metres per second, foam and longitudinal displacement. Coordinates are propagation, negative crest and up.
- Each triangle stores three zero-based uint32 indices with outward winding.
- Points store eight float32 values for XYZ, radius, XYZ velocity and category (0 spray or detached drop, 1 foam).

Centered shape keys use the local velocity over a short shutter. The same points feed a sparse mist grid. The material combines refraction, volume absorption and an approximate ambient return. The main limitations are coarse spray sampling, noisy indirect paths, possible camera corrections near closure and the extrapolated shoulders. The renderer does not solve coupled air dynamics.
