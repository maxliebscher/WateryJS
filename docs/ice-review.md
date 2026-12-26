# Cycles review log

Small Blender 5.2 CPU renders using the 512² bake, seed 6138 and fixed
camera tracks. Each row lists the three most visible issues at that step.
The last column describes the decision for the next comparison.

| Pass | Shot | First issue | Second issue | Third issue | Decision |
|---|---|---|---|---|---|
| 1 | down | Flat blue gaps | Deep stems have crisp edges | Near wood reads as stripes | Replace constant fill with suspended silt and forward scattering |
| 2 | down | Pale lower left | No floor in the gaps | Deep poles still sharp | Reduce fill, introduce the bed and soften transmission |
| 3 | down | Empty lower centre | Unrelated stem directions | Large jumps between depth levels | Keep the darker bed, group logs in six layers |
| 4 | down | Excess green | Blunt ends | Straight, uniform silhouettes | Rebalance extinction and vary cross sections and taper |
| 5 | trunks | Washed-out coat | Smooth outline | Too few side shoots | Add rounded moss cushions, threads and curling forked crowns |
| 6 | trunks | Dotted circles | Even groove width | No braking debris | Break the cuts by pressure, model directional slivers and piles |
| 7 | trunks | Opaque grey ribbons | Same brightness across fracture | Missing facet reflection | Replace diffuse panels with patchy, angle-dependent air interfaces |
| 8 | trunks | Weak glints | Mildly flat bark shadows | Even lighting on nearby stems | Keep the broken air seams and test a smaller sun and focused light |
| 9 | shore | Uniform brown treeline | Bare snow edge | Weak breakup in the mirror | Add slender and dead trees, shingle, rushes and slight surface relief |
| 10 | down | Deep wood still distinct | Repeated light yellow on distant stems | Long white cuts at the edges | Keep the tighter sun, shift distant wood toward cyan and interrupt weak scores |
| 11 | shore | Gaps behind narrow crowns | Some similar heights | Bright foreground stump | Compare a second row and retain the broken snow apron |
| 12 | down | Deep trunks too legible | Thin cuts lack glints | Weak distinction between adjacent layers | Keep the cooler tint, test softer transmission and glints |
| 13 | shore | Little change in the canopy gaps | Stump catches the eye | Fine scratches fade in the distance | Remove the extra rear row, keep the color variation |
| 14 | trunks | Brightest cuts still continuous | Faint fine coat | Occluded root junctions | Compare transmission in down and keep the new light breakup |
| 15 | down | Isolated bright rim on a broken end | Pale green near bole | Subtle shafts | Keep the tint and test light sampling cost before increasing samples |
| 16 | trunks | Bright chip clusters | Uniformly soft darkest wood | Limited highlights on algae | Keep the lighter sampling configuration, visually unchanged at this scale |
| 17 | trunks | Root junction outside frame | Fine strands nearly disappear | Abrupt large-to-small stem transition | Inspect the root end separately using the same downward pitch |
| 18 | root detail | Bare hub | Thin roots radiate from a point | Abrupt taper at the base | Compare the silt plate at identical pose |
| 19 | root detail | Plate is pale | Outer roots remain thin | Small fibres lost to denoising | Keep the filled junction and check surface texture at delivery resolution |

Both root detail frames used X −2, Y 1.7, Z −1.45 and the down lens,
yaw and pitch. The plate joins the roots into a visible mass. At the
normal trunks camera it was outside the frame. The 2048² cache was also
checked across glide frames 94–96 at 24 fps. Small previews cannot certify
the final resolution, GPU runtime or peak VRAM.

## Third pass

Blender 5.2 CPU at fixed poses and 512² light resolution. The root
detail uses the translated down camera described above. Observations
are from small denoised previews. No scene images are stored here.

| Pass | Shot | First issue | Second issue | Third issue | Decision |
|---|---|---|---|---|---|
| 1 | down | Gaps too uniformly lit | Thin white marks | Even upper logs | Reduce scatter and the source term in the upper water |
| 2 | trunks | Wax-like surface | Bright chips in a dotted row | Low contrast on the lit side | Test projected caustic folds |
| 3 | trunks | Large repetitive folds | Smooth patches | Sparse fine texture | Shrink and warp the cores, expose bark |
| 4 | trunks | Faint filaments | Little ochre in shade | Roots outside frame | Keep the mottling, inspect the base separately |
| 5 | root detail | Even radial spokes | Too many thin tips | Almost round plate | Split the plate into fewer thick tapering axes |
| 6 | root detail | Pale exposed base | Fine forks lost | Thin crossing score | Keep asymmetry, increase size contrast in scores |
| 7 | down | Wedge shapes read as teeth | Empty area between turns | Gas difficult to see | Break up the raised lip and add hairlines |
| 8 | down | Transparent edges too faint | Specks disappear | Weak braking piles | Keep the recessed bevel, test brighter rims |
| 9 | down | Stacks still faint | Isolated large chips | Uniform fracture seams | Add interrupted white rims, finite facets and spray fans |
| 10 | down | Uniform bright cut on right | Clumps merge at a crossing | Isolated long twig | Check the cut from closer range |
| 11 | trunks | Bubble group masks the bole | White wedge teeth | Unbroken bright lip | Move the stack, cap the largest pieces and scatter smaller fragments |
| 12 | trunks | A second gas stack still covers the trunk | Braking debris merges | Fine scratches fade | Shift the remaining large group outside this sight line |
| 13 | shore | Alternating tree colours | Paper boughs | No hill | Try clustered olive shoots and fewer dead stems |
| 14 | trunks | Pale coat | Left gouge too continuous | Fine dust missing | Keep the unobstructed view and add local fine debris |
| 15 | shore | Rear gaps | No visible hillside depth | Flat skyline | Keep finer shoots and add two receding rows on a ridge |
| 16 | shore | Grey sky | Right bank washed out | Flat distant silhouettes | Reject dense air and lower the ridge |
| 17 | shore | Sky still muted | Even foreground glints | Weak reflected gold | Thin the air again and test a bluer sky |
| 18 | down | Long bright strokes | Small discs look grey | Fine debris disappears in dark gaps | Keep the denser dust and check at larger scale |
| 19 | shore | Repeated crown shapes | Flat snow strip | Thin foreground reflection | Keep the bluer sky and lighter air, no sharp arc seen |
| 20 | trunks | Some smooth patches | Chips merge at the braking point | Branch tips disappear behind the cut | Keep the multi-scale cuts, check fine nap at full resolution |

Glide 69–71 at 24 fps with the 2048² cache showed continuous relative
motion of the gas, cut and stems. The short check cannot establish
shimmer over the entire shot.

The clay and refracted depth passes at shore 0 showed no matching edge
in the bed or bank. Disabling the medium gave the sharp, unattenuated
wood but did not reproduce the exact arc on CPU. The old 178 m volume
was narrower than the 180 m slab and its top coincided with the lower
dielectric face. The central rays are well inside the old footprint.
A missed volume crossing after ray offset is the leading hypothesis.
The revised bounds and event separation need an OptiX repeat.

At 288 × 162 and eight samples the CPU shore check took 4.57 s with
water and 2.22 s without. One volume bounce still took 4.14 s. In a
separate warm 320 × 180 comparison at 24 samples, bounded marching took
4.96 s versus 7.79 s with null scattering. Both retained two volume
bounces. No obvious loss appeared at this scale. This comparison
isolates the integrator before the final foliage changes and cannot
predict the full-resolution GPU time.
