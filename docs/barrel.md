# Offline breaking wave

Run from the repository root with Node 24. The numerical worker uses CPU typed arrays and needs no GPU. Three.js renders the result with WebGPURenderer or its WebGL 2 fallback. Keep the output in the ignored .barrel-cache directory.

## Bake and resume

Choose one command. Arguments to bake are directory, cells per metre, integer seed and inclusive final frame. Arguments to pack are directory, output, first and last displayed frame. All times use 24 frames per second.

```sh
node tools/barrel/bake.mjs .barrel-cache/3 3 6138 80 && node tools/barrel/pack.mjs .barrel-cache/3 .barrel-cache/3.wbc 47 76
node tools/barrel/bake.mjs .barrel-cache/5 5 6138 80 && node tools/barrel/pack.mjs .barrel-cache/5 .barrel-cache/5.wbc 30 78
node tools/barrel/bake.mjs .barrel-cache/10 10 6138 80 && node tools/barrel/pack.mjs .barrel-cache/10 .barrel-cache/10.wbc 30 78
```

Repeat the command to resume. The worker atomically replaces state every eight frames and at the requested end. It stores frame, peak speed for the next CFL subdivision, interleaved FLIP particles and the warm pressure field. Keep the numbered raw frames from 24 onward. Packing always replays the secondary population from frame 24. Use a fresh directory after changing the solver. Avoid concurrent writers in a directory.

Estimated working budgets for one job on a Xeon Platinum 8573C cloud host with a four-core CPU quota. The simulation runs serially in one worker. Allow extra time for concurrent jobs and slower disks.

| Cells/m | Cell width | RAM budget | Scratch disk | Wall time |
| --- | --- | --- | --- | --- |
| 3 | 33 cm | 0.5 GiB | 0.6 GiB | 0.5–1 min |
| 5 | 20 cm | 1 GiB | 3 GiB | 4–8 min |
| 10 | 10 cm | 6 GiB | 22 GiB | 2–5 h |

The last row extrapolates grid and marker counts, CFL substeps and relaxation passes. At 10 cells/m the initialization and first step took 79.6 s combined and reached 1.50 GB RSS. No full run at that size has been verified. The browser also holds the compressed file and decoded frame buffers. A larger GPU helps playback. It does not accelerate baking.

## Inspect

Run `npm run dev` and open `/examples/barrel.html?view=tube&quality=film&cache=/.barrel-cache/5.wbc`. Omit cache for the small bundled run. Views outside, tube, collapse and sheet begin at simulation frames 47, 52, 60 and 68. Add `&frame=0.125` to hold three frames after the camera start. Click the canvas to replay after the last frame. Slow playback keeps all frames. Set `quality=realtime` for fewer integration samples and a smaller streak budget. Both modes use the same volume and time base.

`node tools/barrel/slice.mjs 6` writes diagnostic PGM slices every fourth frame to /tmp. `node tools/barrel/check.mjs .barrel-cache/5` follows a parcel selected at frame 47 until it reaches 0.5 m above still water and compares its travel time with gravity alone. The solver prints RMS face divergence before and after projection in inverse seconds, mean kinetic plus potential energy in J/kg, occupied-cell volume in cubic metres and peak speed in m/s. Occupied volume is resolution-sensitive. Each marker retains its original mass.

## Method and limits

Initial elevation uses a solitary sech-squared pulse and a depth-integrated travelling-wave velocity. Vertical velocity follows continuity. The amplitude is a steep extrapolation of the weakly nonlinear solution. The 42 × 12 × 16 m basin has a sloping reef of varying height. A staggered grid receives particle velocities, gravity acts on vertical faces, and successive over-relaxation solves pressure on wet cells. Air has zero gauge pressure. Wall flux is zero. End sponges dissipate outgoing energy. Particle velocities blend 97.5% FLIP and 2.5% PIC.

The full basin remains resident. A 20 × 8 × 12 m reconstruction window moves forward and along the crest. Density-weighted splats and directional filtering preserve sharp interfaces. The surface is the renderer’s density isosurface. Horizontal displacement since frame 24 carries procedural detail. The secondary model estimates falling sheets from liquid over air, curvature from the mass Laplacian and impacts from velocity differences. Density changes select spray, floating foam or buoyant bubbles. Air pressure is not coupled to the liquid. The approximation cannot resolve capillary breakup below the cell spacing. The sheet camera observes the emerging splash. A separate intact sheet is not guaranteed.

## WBC1

All integers are little-endian. The 16-byte header contains ASCII WBC1 followed by three uint32 values for cells per metre, first frame and count. Each record contains uint32 compressed byte length, int16 forward origin and int16 lateral origin in grid cells, then an independent gzip member. The vertical origin is 3 m. Each member starts with 20r × 8r × 12r RGBA8 voxels, X fastest, then Y up, then Z along the crest. Channels encode liquid density times 200, forward displacement in metres times 10 plus 24, whitewater extinction times 255 and vertical light transmission times 255. Values saturate to bytes. Remaining bytes are six-byte streaks with XYZ positions normalized to the window and XYZ velocity in m/s times 6 plus 128. No seed or simulation state is needed for playback.
