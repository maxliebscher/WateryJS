# Measuring a cold start

Run from the checkout with Node 24, Chromium and the pinned dependencies.
Keep commit `261a222` available locally for the comparison.

```sh
npm ci
npx playwright install chromium
node tools/start-profile.mjs --headed --baseline > before.jsonl
node tools/start-profile.mjs --headed > after.jsonl
node tools/start-compare.mjs
```

Pass page keys to limit the run, for example `node tools/start-profile.mjs --headed creek lagoon ice-studies`.
Set `CHROMIUM` to an executable path to use a local browser. Use `--software` for a small SwiftShader smoke test.
The profiler builds a temporary instrumented production bundle. The baseline uses the same instrumentation
and replaces the changed runtime modules with their original sources in memory.
Each navigation starts a new browser profile. Driver caches may persist. Repeat both orders with the
same power settings, quality, foreground window and driver. Check the adapter, errors and backend
on every row. The default viewport is 1920 × 1080 at DPR 1.

## Reading the JSON lines

All start times are milliseconds from navigation. Timings of overlapping jobs cannot be added to wall time.

- `graphs` records Three NodeBuilder builds, their material names, shader IDs and elapsed time excluding explicit yields.
  `graphMs` sums that work. `repeatBuilds` counts recurring sets of generated sources, including necessary builds with different geometry layouts.
  JavaScript scene construction before NodeBuilder runs is outside this timer.
- `shaders` records each createShaderModule call, UTF-8 bytes and a page-local source ID. Identical sources have identical IDs.
  The duration covers the call itself. Drivers can defer compilation.
- `pipelines` includes synchronous and asynchronous creation. Each stage references a shader array index and entry point.
  Async durations end at settlement. `beforeFirst` counts pipeline calls before the first canvas submission.
  `dispatches` references compute pipeline indices before that submission. `readbacks` includes the queue wait for each mapped buffer.
- `firstSubmit` is the first submission after acquiring the attached canvas texture. `firstGPU` is the first queue completion notice.
  `firstFrame` is the next animation callback after completion, a conservative estimate of visibility.
  On WebGL 2 the proxy is the next callback after drawing to the default framebuffer.
  `worstGap` measures intervals between canvas submissions, including stalls after the first submit.
  Static pages with one draw have no interval. Browser APIs here cannot time physical scanout.
- `readyEstimate` is the latest of firstFrame, observed pipeline completions and explicit ready marks.
  Check `pending`, `failure`, `errors`, and page-specific loading UI. Deferred uploads and unmarked detail work
  can outlast this estimate. The observation window extends eight seconds past firstFrame on hardware.
  Verify the 3000 ms, 6000 ms and 50 ms budgets against a browser performance recording.

## Opening work by page

| Keys | Main graphics work |
| --- | --- |
| creek, rapids, falls, rain, lake, snell, shore, ride, frost | Terrain survey and optional six-face probe, shadows, wave atlas, opaque colour and depth, selected surface. Optional dynamics, wake, foam, light, sheet, crossing and splash passes depend on the scene. Frost adds ice after opening. |
| connected, mangrove | Inland atlas and survey with local weather. Connected uses a sheet and multiple reservoirs. Mangrove adds mirror, light and foam. |
| lagoon | Two FFT grids with rows, columns and slopes each. Photon receivers, ground and composite. Foliage depends on the view. |
| swash | Momentum, flux limit, continuity, evolution and packing on the GPU solver, then terrain, water and optional splash. |
| swell, offshore, glacier, pack | Spectral transforms and mip filtering on the GPU path. Sea and sky plus the selected hull, spray, ice and land geometry. |
| skiff | Wake texture, displaced water, terrain, craft, mirror and spray. |
| freeze, icicles | Frozen and liquid lead or solid ice materials, scenery, lighting and shadows. |
| ice, ice-studies, reef-life | Clear ice, seasonal ice or reef node materials. Reef detail can arrive after opening. |
| living, above | Living layers or the native bank survey and landscape pipelines. |
| lab, courses, still, barrel | Legacy WebGLRenderer controls. No WebGPU render pipeline counts expected. |

The inland atlas uses four compute pipelines (east, north, focusRays, finish) per eight-frame batch.
With 256 frames that is 128 dispatches. A borrowed device without progress or abort callbacks
can copy four batches into a 2 MiB staging buffer before mapping. This lowers 32 waits to 8.
A caller requesting progress or cancellation keeps the original eight-frame boundaries.

The comparison tool first checks grouped WebGPU readbacks against the single-pack path, including a partial final batch. It then fixes the seed, clock and viewport. It reads the final linear RGBA8 target
for each version, rejects blank results and compares RGB numerically. It samples a small set of
views with the CPU atlas to isolate the node changes. The accepted maximum is one RGB code and the mean absolute difference must stay below 0.01 codes. It does not cover every setting or camera transition.
