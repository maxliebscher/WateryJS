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
Each page is visited twice in one fresh browser profile, cold and then warm. `--cold` skips the second visit.
The driver may keep a cache of its own. `--build=<dir>` only writes the instrumented bundle and `--dist=<dir>` measures
one, so that a second machine needs no checkout of the baseline. Close other programs that use the GPU.
Our test machine sometimes adds false stalls of about 500 ms, in headless Chrome almost always and in a window now and then.
Judge gaps with `--headed`, and measure a light page such as `swell` in the same run. If it stalls too, discard the gaps. Repeat both orders with the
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
- `gaps` lists every interval above 34 ms between canvas submissions (`submit`) or animation callbacks (`raf`) after the first
  picture, `worstGap` the longest between submissions. `worstGap` includes the interval that contains the first picture, `gaps` does not. `tasks` holds the long tasks of the page.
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

## How the pages start

- **Surface before scene.** `compileSurfaceAhead()` requests the large water shader, and the light and interface passes its settings
  call for, before the landscape is built. The guess must match the real settings. A wrong one costs a spare shader, not a picture:
  check that one `WateryJS surface` starts before the first picture.
- **Settled settings.** Comparisons with settings that hold still are written into the opening shader as `true` or `false`
  (`settleSurface()`). The compiler drops what cannot run. A variant that follows every setting compiles after the first picture,
  one at a time, and replaces it without a visible change. `readyEstimate` waits for it.
- **Requests together.** `holdPipelines()` collects the pipelines of one unseen draw and requests them asynchronously.
  `mipmapsAhead()` does the same for the mipmap pipelines, which three.js would build synchronously behind the others.
- **Workers.** The pages make textures, ice volumes, the glacier wall and the current maps in workers (`demo/early.js`).
  Without workers the same functions run in place.
- **One readback.** With 256 frames the inland atlas takes 128 dispatches. Without progress or abort callbacks it is read back in
  one piece. A caller that asks for progress or cancellation keeps the eight-frame steps.

The comparison tool first checks grouped WebGPU readbacks against the single-pack path, including a partial final batch. It then fixes the seed, clock and viewport. It reads the final linear RGBA8 target
for each version, rejects blank results and compares RGB numerically. It samples a small set of
views with the CPU atlas to isolate the node changes. The accepted maximum is one RGB code and the mean absolute difference must stay below 0.01 codes. It does not cover every setting or camera transition.

## Measured starts

RTX 3080 laptop (Windows, Chrome in a window, 1920 × 1080), one job at a time, cold / warm. First picture and ready in seconds,
the longest interval after the first picture in milliseconds. One run per cell. `261a222` is the state before this work.

| Page | first, before | ready, before | gap, before (cold) | first | ready | gap |
| --- | --- | --- | --- | --- | --- | --- |
| creek | 7.7 / 7.2 | 13.3 / 12.5 | 139 | 2.4 / 2.0 | 4.7 / 4.1 | <34 / <34 |
| rapids | 7.9 / 7.0 | 13.0 / 11.5 | - | 2.8 / 2.2 | 4.9 / 4.2 | <34 / <34 |
| falls | 7.9 / 7.0 | 13.4 / 11.7 | - | 2.5 / 2.2 | 5.0 / 4.6 | <34 / <34 |
| lake | 7.6 / 7.7 | 13.1 / 12.6 | - | 2.3 / 1.7 | 4.5 / 3.8 | 40 / <34 |
| rain | 6.2 / 5.4 | 11.3 / 10.8 | - | 1.6 / 1.5 | 3.5 / 3.1 | <34 / <34 |
| shore | 6.4 / 5.7 | 11.4 / 11.1 | 157 | 2.1 / 2.2 | 5.5 / 5.2 | 45 / <34 |
| snell | 9.7 / 9.3 | 14.5 / 14.4 | - | 2.8 / 2.3 | 5.2 / 4.5 | <34 / <34 |
| ride | 6.1 / 5.5 | 11.3 / 10.2 | - | 2.1 / 2.0 | 4.8 / 4.5 | 39 / <34 |
| frost | 8.6 / 7.9 | 14.0 / 13.5 | - | 2.3 / 2.0 | 5.2 / 4.8 | <34 / <34 |
| connected | 5.5 / 5.5 | 10.9 / 10.9 | - | 3.0 / 2.4 | 5.3 / 4.6 | <34 / <34 |
| mangrove | 7.0 / 6.5 | 12.1 / 11.5 | 164 | 2.7 / 2.4 | 4.9 / 4.5 | 62 / 56 |
| glacier | 7.6 / 6.0 | 10.7 / 9.5 | 441 | 3.9 / 3.4 | 6.0 / 5.4 | 48 / 49 |
| pack | 4.8 / 4.1 | 4.8 / 4.1 | - | 3.2 / 2.9 | 3.2 / 2.9 | <34 / <34 |
| swash | 4.1 / 3.2 | 4.1 / 3.2 | - | 2.4 / 2.0 | 2.4 / 2.0 | 36 / <34 |
| lagoon | 2.9 / 1.6 | 2.9 / 1.6 | - | 2.0 / 1.9 | 2.0 / 1.9 | <34 / <34 |
| swell | 1.5 / 0.6 | 1.5 / 0.6 | - | 1.4 / 1.2 | 1.4 / 1.2 | <34 / <34 |
| offshore | 2.8 / 3.1 | 2.8 / 3.1 | - | 1.6 / 1.7 | 1.6 / 1.7 | <34 / <34 |
| skiff | 3.0 / 2.7 | 3.0 / 2.7 | - | 1.5 / 1.6 | 1.5 / 1.6 | <34 / <34 |
| freeze | 2.6 / 1.7 | 2.6 / 1.7 | - | 1.2 / 0.9 | 1.2 / 0.9 | <34 / <34 |
| icicles | 3.4 / 2.9 | 3.4 / 2.9 | - | 1.9 / 1.4 | 1.9 / 1.4 | <34 / <34 |
| reef-life | 2.5 / 2.1 | 2.5 / 2.1 | - | 2.0 / 0.8 | 2.0 / 0.8 | <34 / 38 |
| living | 1.2 / 0.7 | 3.4 / 2.8 | 859 | 0.9 / 0.6 | 3.8 / 3.2 | 117 / 108 |
| above | 3.9 / 3.8 | 3.9 / 3.8 | - | 2.3 / 2.1 | 2.3 / 2.1 | <34 / <34 |
| ice | 2.7 / 3.3 | 2.7 / 3.3 | - | 1.4 / 1.2 | 1.9 / 1.7 | 42 / <34 |
| ice-studies | 1.0 / 0.9 | 1.0 / 0.9 | - | 1.1 / 0.9 | 1.1 / 0.9 | <34 / <34 |

- In later runs of the same day the machine added a stall of about 510 ms to nearly every page of both versions, `swell` included.
  Those gaps are left out, hence the dashes. The first pictures and ready times of the earlier version come from these runs.
  In the same state the current version needed 3.2 s (creek), 1.9 s (falls) and 4.0 s (glacier) for a cold first picture.
- Repeated cold runs of the current version spread: rapids 2.8 to 3.8 s, pack 2.9 to 3.5 s, connected 2.4 to 3.1 s, glacier 3.4 to 4.0 s.
- Above the budgets: glacier and pack (first picture), mangrove (one interval of 55 to 62 ms directly after the first picture)
  and living, which shows a still preview while it builds the pond in steps of up to 130 ms.
- Not measured yet: laptops with integrated graphics.
