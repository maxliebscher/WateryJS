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
