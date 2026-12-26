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
