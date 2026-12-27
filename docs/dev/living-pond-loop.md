# Living pond iterations

1. Pond and eye. Black void, uniform dark coverage, regular winding gap. Built paired and triple blades on a deformable surface. The silhouettes read at grazing angles but the surroundings are missing.
2. Pond. Square banks, little reflected contrast, soft fronds. Cached blade clusters, interrupted the trail and added a canopy reflection. Better variation, visible boundary remains.
3. Pond and eye. Oversized fern fans, empty foreground, ruler-straight shore. Added a layered pinnate bank and input picking. The skyline fills but lacks small-scale debris.
4. High pond. Floating blades, clipped tips, hard contact shadows. Curled triangulated leaves added with midribs. Tip coordinates overshoot by float precision and produce invalid bounds.
5. Film. Equally weighted contours, no rafts, narrow tonal range. Transported a folded pigment field through two eddies. Lines survive interpolation but dominate the image.
6. Pollen. Isolated bubbles, exposed corners, coarse grain. Reduced contour amplitude and batched reflective bubbles. Rims are visible, but most bubbles sit outside the camera.
7. Film and pollen. Matching patterns across views, elliptical orbit, few tiny flecks. Compressed raft distribution and varied grain. Clusters now reach the frame, palettes need independent seeds.
8. Rock and salt. Black corners, flat brown ground, salt blankets entire wash. Added height-driven four-way drainage and drying. Hollows persist but deposition is too broad.
9. Salt and rock. Diffuse deposit, absent spray, little wet sheen. Weighted residue by peak depth and corrected framing. Narrow pale seams now trace hollows.
10. Salt. Low spray density, muted colour, uniform grain size. Added clustered mineral flecks in several sizes and pre-drained the wet view. Deposits concentrate in streaks, fine drops still vanish at distance.
11. Deep and spring. Blown cores, featureless shafts, brown gas bubbles. Added submerged lamps, depth fog, mineral basin and moving particles. View reads, depth separation is weak.
12. Deep and spring. Dark silhouettes, axial symmetry, regular crust. Split gas palette, fitted fins and collars and reduced halo opacity. Better lamp detail but uniform illumination.
13. Deep and spring. Regular fixture grid, shallow-looking mist, blurred mineral texture. Moved off axis, lit from below and enlarged the irregular basin. Depth reads better, the spring remains stylized.
14. Pond and eye after touch. Bare stems, bright mirrored blobs, even shoreline. Added moss, stems and wave-driven mirror distortion. Touch is visible but contrast against water is low.
15. Four-frame motion crops of pond, film, rock and spring plus 720p pond. Faint ripple under cover, exposed side cuts, rigid stems. Darkened reflections and shortened stems. The opening now reads clearly, propagation is subtle.
16. Eye, pond wave strip and enlarged film and rock details. Blobby canopy, overlapping rims, foamy rock fills frame. Added side banks, dents and flank shading. The bank joins better, the wave is still muted at low resolution.
17. Rock, pollen and eye. Elliptical island, soft offshore glints, bright canopy gaps. Added overhanging folded leaves, sea and earlier merges. Eye has foreground depth and fewer rims intersect, but the coastline needs erosion.
18. Rock reframe and software WebGPU renderer checks of pond, film and rock. Geometric rim, isolated offshore flecks, water too still. Eroded the ledge, increased spray detail and reset the wash periodically. The rock now extends out of frame, offshore water still looks static.
19. WebGPU rock and four consecutive shoreline crops. Hard waterline, static offshore pattern, bright spray islands. Added crossing swell and chop to the offshore mesh and perturbed refraction coordinates. The shoreline now moves against the ledge. Backend reported webgpu under SwiftShader. Hardware timing and visual parity remain open.

## Portfolio review

Fresh wide, 13 degree detail and grazing renders of all eight views. Cut the spring first. At grazing incidence the basin is a single printed plane and the gas slides across it. The deep pool also fails the close camera.

1. The spring has no cavity, crust relief or submerged floor.
2. Spring gas slides horizontally and particles ignore the mineral boundary.
3. The blue pool has no walls or mechanical support. Its lamps float in a grid.
4. Hard cyan lamp wedges and identical black shafts defeat the depth cue.
5. The rock has a rectangular footprint and the sea ends against black.
6. Foam looks like white paint on hills. Holes have noisy soft borders.
7. Salt reads as grey terrain with square confetti instead of branching deposits.
8. Both films are broad contour maps without fine folded strands or a vessel.
9. Bubbles flatten at grazing angles, have identical windows and form an orbital ring.
10. The pond has a flat fern curtain and soft undifferentiated foreground blades.
20. Spring wide, detail and eye. Missing cavity, flat water and blank horizon. Displaced an eroded shelf above a submerged floor and separated the milk layer. The rim occludes the water now, but steep slopes stretch and the centre is empty.
21. Spring wide, detail and eye. Horizontal gas drift, sparse fines, pale front lip. Seeded submerged plumes against the floor, lifted bubbles to the free surface and steepened the light gradient. Gas reads best at eye level, wide bubbles are still faint.
22. Deep overhead, close and horizontal. Unsupported lamps, identical poles, empty periphery. Added a vessel, concentric rails, cross members and bundled risers. The assembly now has scale, though the light leaks through the base and hard spokes dominate.
23. Deep, detail and eye. Sharp spokes, empty column, flat blue light. Distributed additive scatter up the column, moved the source above the floor and instanced static solids. Light now fades with height, with excessive bloom at grazing incidence.
24. Rock wide, detail and eye. Rectangular outline, black horizon, smooth hills. Warped a faulted shelf and extended the moving sea. Silhouette and depth hold at grazing angle. Offshore bands look too regular.
25. Rock and salt, wide, eye and close. Painted foam, uniform white fill and clean offshore contours. Lifted foam toward hydraulic head, cut cellular openings with persistent walls and broke up offshore crests. Pooled sheets now bridge low spots. Salt still resembles the wet rock.
26. Salt wide, magnified and grazing. Square drops, steep ridges, weak mineral edge. Replaced slab relief with shallow oxidized metal and branched grains along a warped deposition front. Rust and spray separate at distance. Individual crystal branches still repeat.
27. Film and pollen wide, detail and grazing. Unbounded square, thick contours, no reflected room. Folded the seed field with shears and built a lathed vessel. Rim provides scale. Dense areas lost too much fine line work and rafts still follow an ellipse.
28. Pollen and film wide, detail and low. Squashed bubbles, elliptical path and coarse colour blocks. Built batched cap rings with varied reflection orientation, moved rafts to the vessel radius and restored stretched filaments. Domes read in profile but small bubbles bunch against the lip.
29. Eye and pond wide and close. Flat curtain, uniform carpet, rigid stalks. Added a batched bank of arching 3D rosettes with folded leaflets and varied canopy illumination. Parallax is clearer but sunny tips clip and the foreground remains soft.
30. Eye at 1280 × 720, enlarged and grazing. Soft carpet, clipped rosettes, flat backdrop. Added raised individual fronds tied to both triangles of each deforming cell and reduced tip exposure. Foreground blades resolve, distant canopy is still graphic.
31. Eye, salt and film at 720p, including detail and grazing views. Rounded canopy dots, hard overhead blades, scalloped bubble bases. Added frosted panes, dew and gradients on overhanging leaves. Background now recedes, cap tessellation is still apparent at low angles.
32. Film wide, close and grazing at 1280 × 720. Scalloped cap edges, disappearing area during merges, repeated highlights. Increased angular resolution and applied all collisions before emitting vertices. Rim scallops are smaller, grazing reflections still look uniform.

## Timing after pass 32

Chromium WebGL 2 with SwiftShader, median wall time over ten frames after four warmups, including update, draw and synchronous one-pixel readback. A centre touch was sent before timing. The 512 × 288 low runs took 273.9 ms for pond, 58.8 ms for film, 211.8 ms for rock, 283.3 ms for spring and 202.0 ms for deep. Film at 1280 × 720 high took 651.8 ms. These are software costs with synchronization overhead. No hardware extrapolation.

Portfolio decision remains open. The mineral wall stretches near steep edges, the canopy reflection is baked, and the chamber bloom still uses layered sprites. No further studies added.
33. Spring and deep in WebGPU and WebGL 2 plus wide, close and eye views. Missing gas, absent fines and inconsistent particle scale on WebGPU. Replaced point primitives with instanced camera-facing quads with explicit UVs. Plumes and drifting fines render on both backends without missing-attribute warnings. The spring and deep timings above predate this change.

Repeating the same 512 × 288 low benchmark after pass 33 gave 588.2 ms for spring and 278.6 ms for deep. Explicit quads restored visible particles at a significant software cost. The full suite passed 445/445 without concurrent renders. An earlier run during rendering exceeded the existing swash warm-start limit (9498 ms against 9000 ms). No thresholds changed.

## Third portfolio review

Rendered the eight 416 × 234 views again with a 13° lens and a low camera. Cut the spring first. The same white outline runs around an otherwise grey bowl and the bank stretches vertically at eye level. The rock and pond also fail close inspection.

1. The spring has a single cliff instead of overlapping shelves and broken mineral lips.
2. The spring has an even turquoise fill and four visibly regular bubble emitters.
3. Blue illumination shines through the machinery, losing directional shadows.
4. The pond reflects a blurred flat pattern unrelated to the bank.
5. The pond needs dark open water, patchier canopy shadow and finer leaf contact.
6. Rock reads as a small isolated cutout under flat lighting.
7. White sheets stay solid across depressions and the entire rock floods in one frame.
8. The cold film looks like warm pollen in a second identical pot.
9. Bubble centres orbit without following the film, with too few raft interiors.
10. Salt crystals repeat as little forks with low coverage and weak directional spray.

34. Spring wide, detail and low. Uniform band, stretched cliff, absent strata. Built contour-aligned deposits at several water levels. Relief breaks the outline, but discs project too far from steep faces.
35. Spring at three angles. Protruding discs, constant opacity, parallel gas trails. Buried deposits and tilted them with slope, integrated extinction over water depth and spread plumes as they rise. Gas separates from the rim. Steep facets still show detached specks.
36. Spring, macro and eye. Floating grains, grey discs, oversampled fines on low. Sampled barycentric positions and normals from the rendered triangles and reduced low detail geometry and particles. Deposits follow the ledge. Low quality still shows faceted edges.
37. Deep, close and horizontal. Camera-facing haze, no slot shadows, washed-out columns. Replaced sprite stacks with depth-tested coaxial scattering shells attenuated above the slots. Rails occlude light, but looking along the axis exposes a dim centre and shell bands.
38. Deep and both inspection lenses. Axial dimming, cylinder seams, lost core brightness. Replaced radial shells with equal path samples across the same slotted volume and cached the fixed camera orientation. Cores are distinct overhead, with some saturation between nearby lamps.
39. Pond and eye at three focal setups. Flat pasted reflection, no plant alignment, weak ripple cues. Captured the reflected bank through the library mirror and projected it with two-axis wave distortion. Near-bank gaps now reflect stems but the foreground still reads black.
40. Pond, eye and close. Narrow gaps, even illumination and blank reflection near the lens. Exposed coverage and sunlight callbacks and cut a warped channel with a torn foreground. Shade now crosses the wake. Reflection in the broadest gap remains too dark.
41. Pond with cover hidden, then full and enlarged. Reflected rays clear the bank, leaving black water, bright gaps are absent and wet leaves have plain margins. Put a trellis and leaf clusters above the pool, shifted the tear and varied veins and edges. Glass and leaves now cross the same tear.
42. Rock, close and grazing. Small silhouette, unlit ridges and smooth stone. Added directional horizon occlusion on the displaced grid, granular albedo and a lower camera. Ridges separate from crevices. Foam still paints the vertical faces.
43. Rock wide, low and close. White cliff faces, simultaneous flooding, thick beds. Added a travelling crest, tested row bounds and projected foam retention onto upward slopes. Vertical faces darken and the sheet breaks into separated tongues. The leading edge is still straight.
44. Cold and warm film at three angles. Same vessel and scale, broad colour blocks, no exposed cold water. Removed the cold vessel and folded a nested strand field into variable opacity. Cold bands now cross dark pools but look smooth in macro.
45. Free film and pollen, wide, eye and macro. Independent orbit, few central caps and clean bands. Transported centres through the inverse of the pigment backtrace, varied interior spawning and disrupted narrow strands. The new round-trip test covers overlap. Rim bubbles still cluster sparsely.
46. Salt in plan, detail and eye. Identical forks, sparse grain and no wind direction. Replaced recursive marks with tilted beads, broken evaporation rims and short runs following oblique spray bands. The blue deposit separates from oxidized metal. Large grains are still soft in close focus.
47. Spring at 1280 × 720, low and magnified. Pebble-like banks, detached highlights, narrow air columns. Reduced grain diameter, retained smooth normals and joined the deposits with an irregular mineral band along the waterline. The dark near bank and pale crust separate; low-angle streaks remain.
48. Deep 720p and low-angle detail, plus four-frame WebGPU strips of pond, film, rock, spring and deep. Visible issues remain saturated light overlap, faint motion under foam and dark foreground reflections. Shared the lamp geometry across all wells and excluded zero-density cells. The wide 720p WebGL frame matches the previous frame exactly (RMSE 0).

## Verification after pass 48

All eight studies rendered in WebGL 2 at 1280 × 720 with the main, magnified and grazing cameras. SwiftShader reported WebGPU for the pond, spring, deep chamber, rock and film. Rechecked spring and deep after the last geometry changes. The full suite passed 447/447.

WebGL 2 software timing used the same 512 × 288 low settings, centre touch, four warmup frames and ten synchronized samples as pass 32. Median milliseconds including update, draw and one-pixel readback were 273.9 pond, 274.6 eye, 63.3 film, 60.5 pollen, 265.8 rock, 138.0 salt, 277.8 deep and 379.3 spring. Timing ran separately from the tests. The RTX 3080 target remains unverified.

Hold the spring and rock out of the portfolio. The spring has a more credible crust but still shows streaking on steep walls. The rock has a simple wash front and insufficient breakup in deep puddles. Lamp cores still saturate from low angles. Further studies deferred.

## Fourth portfolio review

Re-rendered all eight views at 400 × 225, with a second 13° lens and a grazing camera. Cut rock first. Its full silhouette floats above a patterned sea, and the large white patches look stationary at water level. Hold spring and eye as well.

1. The rock has no convincing water contact or reflected sky. The entire perimeter is visible.
2. The crest crosses each row on cue regardless of obstacles or channels.
3. Foam in deep hollows never splits as the wash ages. Water and surviving bubbles need distinct states.
4. The spring cliff has stretched vertical streaks and a regular top edge.
5. The spring surface has no moving reflection over the plumes.
6. In the eye view a straight ceiling cuts the frame. The canopy and its mirror look like a flat lid.
7. Narrow leaves hover above the carpet at their curled ends and repeat a single lance shape.
8. The deep view loses hardware detail to overlapping blue light and bright uniform lamp discs.
9. Pollen bubbles are isolated caps with identical hard windows. The free slick ends at an empty horizon.
10. Salt spray reads as pale flat rings at grazing angles. A raised drying front is missing.
49. Rock wide, macro and eye. Floating perimeter, tiled sea and no contact. Tightened the framing, concentrated mesh samples near shore and shaded moving slopes with a depth-driven breaking edge. Contact reads better. Bright wave trains are too regular.
50. Rock, close and eye. Straight flooding, disconnected basins filling, repeated sea glints. Solved first arrival from the seaward edge with depth-dependent travel times and perturbed offshore phase. Closed depressions stay dry until overtopped. Pooled foam is still solid.
51. Rock in three lenses. Opaque hollows, no differential aging, uniform margins. Transported air with each neighbour flux and collapsed it independently of evaporation. Fresh pools are white, outer edges thin, and tests confirm air loss in retained water.
52. Spring at three angles plus rock at 0, 3.5 and 8.3 seconds. Vertical streaks, regular skyline and uniform grey rim. Rebuilt the basin as concentric contours with height-based mineral coordinates, correcting the initial winding. The skyline breaks up and strata follow the ledges. Radial stretch remains under deep water. Foam now opens across the rock as it drains.
53. Spring wide, detail and eye. Static surface, exposed radial lines and missing reflected sky. Added moving slope highlights, view-dependent Fresnel weighting, a vent ripple and stronger deep attenuation. The surface now breaks across the plumes. Some stretched ridges remain.
54. Eye, close and grazing. Straight roof cutoff, empty suspended stems and mirror grid. Hung folded blades from curved petioles below the glazing. Both direct and mirrored views now show layered leaves, though the bright clusters compete with the water.
55. Pond, eye and macro. Floating tips, duplicate lance profiles and offset black shadows. Built three tapers with asymmetric curl, local wet highlights, dents and height-dependent shadows in two shared meshes. The blades sit closer to the surface. Bright fallen leaves remain conspicuous.
56. Deep above, close and horizontal. Clipped lamp overlap, flat discs and parallel silhouettes. Integrated opacity by exponential transmittance, varied emission across diffuser slots and added curved return pipes. Grazing hardware stays readable. Pipe shadows still look hard.
57. Film and pollen at three angles. Sparse isolated caps, hard duplicate windows, empty film horizon. Clustered nucleation along the meniscus and mapped sixteen curved reflections across the caps. Groups read better but overlap and the square film boundary persist.
58. Free film and pollen, wide, eye and detail. Empty horizon, straight slick boundary, solid black holes. Continued shallow reflected water under the film, feathered its margin and set a reed bed beyond it. Low views now have a shoreline. Distant stems remain simplified.
59. Salt wide, detail and low. Flat drying fronts, soft ring detail and no side lighting. Instanced oriented salt plates in groups along the final wet contour and froze the fully dry display. Grain relief appears at grazing angles but remains subtle at distance.
60. Spring at 720p, low and magnified. New height coordinates folded across small ridges, converged at the centre and overemphasised each terrace. Baked grain and seams from world coordinates into a monotone atlas and blended the bottom into silt. Central spokes clear and horizontal lines recede. The right bank is still angular.
61. WebGPU eye and pond with the carpet hidden, target inspected alone, then both restored. Dark reflection, inverted projected V and wrong wave offset. Matched the native target origin and initialized camera coordinates before the first capture. Both backends now reflect foliage through the same tear. Also verified spring and inspected consecutive frames for six views.
62. Salt low, wide, eye and close. Crowded plates, excessive small triangles and soft distant grains. Reduced the low budget to 2400 plates, used pairs and enlarged the surviving grains. Relief remains visible at grazing angles. The dry crust loses fine spikes at distance.

## Verification after pass 62

All eight views rendered in WebGL 2 at 1280 × 720, with a 13° lens and grazing camera as well as the fixed study camera. Checked all eight through the WebGPU backend and reviewed enlarged four-frame strips for pond, film, pollen, spring, deep and rock. The full suite passed 449/449.

Chromium SwiftShader WebGL 2 at 512 × 288 low, four warmup frames and ten timed frames with synchronous pixel readback. Median milliseconds were 301.7 pond, 305.0 eye, 223.0 rock, 432.8 spring, 281.8 deep, 191.4 salt, 74.2 film and 63.8 pollen. Repeated the first three benchmark cases (spring, rock and salt) alone after concurrent GPU checks and the low salt change. No RTX throughput claim.

Keep rock and spring out of the portfolio. Close foam still shows polygonal cell walls and the spring has angular banks. The new canopy can obscure too much glass from the high camera. Further studies deferred.

## Portfolio review after pass 62

Fresh 1280 × 720 WebGL 2 renders of all eight views at the fixed camera, 13° detail and grazing angles. Cut the spring first because its shore reads as loose beads on a jagged mound. Hold the rock for its synthetic foam.

1. Polygonal foam walls form a rigid mesh in close views.
2. Foam sheets lack intermediate scales between pores and large openings.
3. The spring bank stretches into angular peaks.
4. Loose spherical grains obscure the mineral lip.
5. The spring plumes look like identical white rings with no depth loss.
6. Hanging leaves close off the centre of the glazing.
7. Flat gold litter ignores shade on the carpet.
8. The deep pool hardware goes black against uniformly bright slots.
9. The slick has smooth empty lanes and both films have thick luminous bubble bases.
10. Dry salt looks like scattered discs with little connection to the last wet edge.

63. Rock wide, close and eye. Straight walls, even pore sizes, continuous white blanket. Capped each pore with its own radius and limited contact at the bisector. Rounded groups emerge. They are still too large and separate.
64. Rock wide, eye and detail. Oversize pores, isolated windows, broad white fill. Increased pore frequency, warped their boundaries and removed shared walls in thin patches. Low shows torn edges but loses much of the internal detail.
65. Spring low, wide, eye and detail. Angular skyline, radial channels, featureless rim. Shifted erosion into world space and concentrated relief near the waterline. The outline softens but dark isolated grains remain.
66. Spring high from three angles. Loose beads, teal undersides, disconnected crust. Flattened grains still looked pasted on, so replaced the instanced solids with height-dependent terraces and mineral grain. The bank joins continuously, with residual streaks at steep folds.
67. Spring wide, detail and eye. Identical rings, uniform scale, overpowering outlines. Varied each parcel size with depth and shifted the highlight toward the upper arc. Deep particles recede and the rising plume is less uniform. The largest caps still show circles.
68. Pond and eye in three lenses. Overhanging curtain, hidden glass, dense reflection. Lifted and shortened blades in a central opening. More glazing and ferns are visible, with the brightest litter now drawing attention.
69. Pond wide, grazing and enlarged. Gold blades in shade, bright tips, detached highlights. Shared the carpet irradiance function with blade vertices and wet edges. Litter recedes in shadow, with some bright tips still visible.
70. Deep, detail and eye. Dark risers, equal radial slots, weak pipe separation. Added an upward grazing light from the far bank and modulated sector emission per diffuser. Pipe edges separate, though the regular array still dominates.
71. Film and pollen wide, detail and eye. Empty lanes, oversized domes, solid luminous skirts. Folded fine wisps into the transported pigment and narrowed the cap highlight above a darker contact line. The bright skirts recede, though small bubbles now lose contrast.
72. Salt wide, detail and low angle. Uniform discs, weak crust, unconnected grains. Reduced spray radius and deposited broken double rims near the last wet level. The wide view shows crust and open oxide, but the enlarged base still looks blurry.
73. Salt at 1280 × 720, wide, detail and eye. Soft substrate, oversized beads, muddy transition to individual plates. Doubled the dry high atlas dimensions and scaled up the sample count while shrinking droplets. The crust resolves into grains. High incurs additional startup work and texture memory.

## Verification after pass 73

Reviewed all eight views in WebGPU low with four consecutive centre crops at 50 ms intervals. Pond opens locally, both pigments move, and the salt surface stays fixed. The short strip barely shows deep motion. WebGL 2 checks used 1280 × 720 for the initial review, 416–640 px working widths and a final 1280 × 720 salt check. Keep the spring and rock out of the portfolio. Close terrace streaks and a soft foam edge still show through. No additional study this round.

Chromium SwiftShader WebGL 2 low at 512 × 288, after the other workloads stopped. Four warmup frames, then median of ten with synchronous pixel readback, in milliseconds. Rock 212.2, spring 209.0, deep 294.9, pond 300.1, eye 295.6, film 82.3, pollen 66.3, salt 184.2. These exclude startup and do not verify hardware throughput.

The first suite run alongside rendering exceeded the swash warm-start threshold (10 s against 9 s). Repeated npm test alone without changing the threshold. All 449 tests passed.

## Startup and shore review

74. Pond at 1280 × 720, high. Blank startup, delayed carpet upload, missing banks in the first quick build. Direct pixel stamping did not improve full startup and was discarded. Presented the actual ferns, canopy, litter and a coarse carpet first. Replayed dents on the detailed layer. Navigation to first synchronous WebGL 2 pixel readback on SwiftShader dropped from 20.31 s to 5.49 s including ferns. The coarse carpet lacks the live reflection until detail arrives.
75. Rock wide, close and eye. Floating outline, soft steps and heavy mesh updates. Extended a dipping bedding plane into the foreground and cut two joint families. Matched the runoff grid to the shore at 192 high and 112 low, and reduced the sea grid. The shore connects to land, but the joint spacing looks like paving.
76. Rock wide, eye and macro. Regular paving, vacant seams, dark smeared risers. Offset joints per fault block and interrupted them by local erosion. Removed baked height differences across faults and grew ribbed shells in colonies. Paving is gone, but some shells intersect steep faces poorly.
77. Rock and sea wide, grazing and cropped. Blurred white spots, offshore foam sources, no decay. Replaced highlight-driven white patches with contact injection, bilinear backtracking and gas decay on the wave grid. The new skin exposes blue through its pores. Little air is present on the first frame.
78. Rock at three angles. Dry-looking channels, weak initial breaker, grid-aligned streaks. Primed the contact field and traced ribbons on the displaced wet sheet. Switched from axial to eight-way descent after checking the first crop. Rills now break up as the sheet retreats. Some short runs remain angular.
79. Spring wide, low and close. Woolly radial stretch, square milk patches and invisible shelves. Rebuilt terrain in Cartesian space with offset submerged ledges, mineral staining, microbial bands and channel-dependent transmission. Sand gives way to turquoise and blue, but the outer left boundary and faint bubbles remain.
80. Spring wide, detail and eye. Missing steam, diffuse vent clouds, exposed outer corner. Extended the bank, confined rising gas to four vents and added wind-driven condensate veils. The chains read through the water and haze. The plume silhouettes remain soft.
81. Salt wide, grazing and close. Unstructured dots, flat wet edge and grey centres. Replaced the spray bake with a shared polygonal brine and crust height field. Raised divides and dried pockets appear clearly. High contrast, a black horizon at grazing angles and missing hopper faces remain.
82. Salt high and low in three lenses. Missing hopper wells, hard horizon, saturated basins. Built oriented recessed square steps and lit their individual faces. Reduced the scale and buried their bases after inspecting close views. Small wells disappear on low, large ones remain readable.
83. Pond first paint, two 1280 × 720 top crops. Flat upper leaves, uniform margins, absent dew. Curled the margins, drew lateral vein pairs, computed wax highlights and attached instanced droplets to blade vertices. Strengthened vein contrast after the first crop. First pixel readback was 5.06 s with a mottled backdrop. Droplets are small at this distance.
84. Pond wide, macro and grazing, enlarged lower tear. Empty open water, absent surface contacts, then a black stripe in the first reflection. Added three six-legged striders with sculling strokes and small menisci. Positioned all instances before mirror capture. The stripe cleared on rerender. Insects remain subtle at the lower edge.
85. Rock eye, centre detail and wide. Floating shells across fault discontinuities, gaps at the breaker and rapid loss of small bubbles. Interpolated both actual terrain triangles and preserved thin air farther offshore. The contact line now persists, with angular fragments on steep waves. Added a triangular contact regression test.

## Verification after pass 85

At 1280 × 720 high in Chromium WebGL 2 on SwiftShader, the original pond took 20.31 s from navigation to synchronous first pixel readback. The final unpaused page reported the canopy at 4.70 s and full detail at 18.72 s with a nonzero centre pixel at each stage. The first stage is visible while the main thread builds the detailed layer. Touch is available at the second stage.

Isolated high quality CPU updates in Chromium at a 16.67 ms simulation step, median of 80 after 20 warmups, excluding renderer work. Compared with ff3caff on this machine, rock fell from 25.9 to 9.5 ms and spring from 9.4 to 5.8 ms. These measurements sample ordinary updates, excluding the periodic crest restart. A separate 720p high SwiftShader run with synchronous readback during review gave medians of 2952 ms rock, 1886 ms spring and 1218 ms salt. The rock run overlapped a pond render and preceded the final contact fix. No RTX frame rate verified.

Checked all four views through WebGPU low with four consecutive frames at 50 ms intervals. The carpet opens, vent chains rise, and drying salt stays fixed. The low breaker has angular fragments and the smallest hopper wells lose contrast. The full suite passed 450/450.

## Portfolio review after pass 85

Fresh WebGL 2 high renders at 480 × 270 for all eight cameras, with 13° detail and a grazing inspection lens. Cut rock first. Close inspection breaks the illusion of a connected draining surface. Salt also fails at grazing angles.

1. Broken straight highlights hang above cracks in the rock.
2. Foam mutes the stone with a continuous grey veil and clings to steep faces.
3. Isolated identical barnacle rings lack clustered growth and contact shadows.
4. The wave contact edge tears into angular solid white strips.
5. The salt basins read as coloured stone with no free liquid surface.
6. Bright hopper squares appear detached from the crust and ridges have little shadow.
7. Spring vents rise in ruler-straight lines without surface rings at gas release.
8. The pond has a thin upright fern curtain and the eye view shows large bare gaps underneath.
9. Pollen leaves its centre empty and the cold film has the same brown bubble domes.
10. The deep pool has nine duplicate columns with oversized blank dark silhouettes.

86. Rock wide, eye and detail. Rigid turns, floating ends, persistent white segments. Tapered spline runs along downhill paths, anchored both edges on the actual hydraulic triangles and faded glints with depth. Lines no longer bridge the central hollow, although some highlights are hair thin.
87. Rock wide, eye and detail. Grey cliff film, lifted froth, featureless wet areas. Cached local slope support and a narrow skylight lobe, then separated the exposed wet fraction from the air fraction. Steep fissures darken and the central basin opens. The shell rings now stand out too strongly.
88. Rock wide, close and grazing. Uniform apertures, bright detached bases, even scatter. Grouped younger shells more tightly around tall adults, shaded a broader basal skirt and bent the throat off axis. Colonies now have a silhouette in the deep seams, with some overlapping tips.
89. Rock at 720p, waterline crop, 13° lens and grazing. Solid leading edges, little internal separation, abrupt terminus. Added folded bands with thin membranes, varied the backtrace and allowed more transverse shear. Blue lanes are visible through each strand. The tightest bends still show the wave grid.
90. Salt wide, detail and eye. Painted centres, no waterline, identical wet and dry response. Lowered the bed by pocket depth and added a rippling surface with angle-dependent sky reflection. The grazing view separates the water clearly but exposes sharp wall facets.
91. Salt wide, detail and eye. Needle walls, detached hopper bases, shadowless liquid. Eased the submerged toes, traced short light rays over adjacent ridges and seated crystals only on supported ledges. Shallower walls now shadow the pools. The foreground still has a few sharp facets.
92. Spring three angles at startup and after 2.4 s. Straight gas chains, central perpetual wave, no release response. Curved the plume trajectories and replaced the fixed ring with a damped wave grid driven by surface crossings. Vent wakes now overlap. The disturbances are faint through the steam. Added fixed-step and damping checks.
93. Eye, pond and grazing. Thin bank, visible stem gaps, bare reflected edge. Built an undercut moss profile with fine upright shoots. Broke the first continuous ridge into patches and pushed it behind the fern tips. Gaps now have depth, with sharp crests on low.
94. Film and pollen at three angles. Vacant central folds, identical cap heights and indoor window glints on open water. Seeded narrow interior strings in material coordinates. Lowered tarn caps and replaced warm windows with broken sky arcs. The two environments read separately. Some cap groups merge very early.
95. Deep wide, low and close. Nine duplicate towers, blocked diffusers, hanging pipe ends. Shortened three bundles, capped them with bolted flanges and joined the returns and bypass leads. Rerouted exposed ends after inspecting the first view. More light reaches the near row, but the central tower still blocks one diffuser.
96. Rock 720p, macro, eye and WebGPU low. The expanded shore cost too much CPU time, repeated wave phases and recalculated powers per vertex. Cached the spatial sine and cosine terms, used the angle addition identities and squared the glint falloff. The largest channel change in the fixed 720p image was one 8-bit step. Tight turns remain angular.

## Verification after pass 96

Fresh WebGL 2 high detail and grazing inspections, four successive WebGPU low crops for each of the eight views and a separate final WebGPU rock check. The carpet opens, the two films flow and the brine reflection moves slightly. The small spring waves and individual hopper wells are hard to see on low. Hold rock and salt for another review before adding a study.

On Chromium SwiftShader at 1280 × 720 high the pond returned a nonzero centre pixel after 4.01 s for the canopy and 17.81 s for full interaction. The suite passed 451/451.

High preset CPU layer updates only, 16.67 ms step, 20 warmups and 80 measurements. Rock initially measured 13.5 ms median. Isolated instrumented runs of pass 95 and 96 gave medians of 9.8 and 6.0 ms respectively, with the tide portion dropping from 7.1 to 3.0 ms. The longest final update was 21.8 ms. This excludes rendering and periodic surge restarts. Other medians were 3.0 ms salt, 4.8 spring, 5.0 film and 4.1 pollen. Deep was below timer resolution at the median.

Low preset WebGL 2 SwiftShader at 512 × 288, median over ten frames after four warmups with pixel readback. Final rock 238.5 ms, spring 207.9 ms and salt 170.3 ms. No hardware frame rate verified.

## Portfolio review after pass 96

Re-rendered all eight views in WebGL 2 high at 416 × 234 from the fixed camera, at a grazing angle and with a 13° lens. Cut rock first because the close bed still looks soft beneath the drainage. The salt pan and the tarn at eye level also need work.

1. The rock has coarse relief under grain that blurs into soft patches in close-up.
2. The short sea waves and their foam show sharp triangular turns where they meet the shelf.
3. Salt ridges fold into spikes around narrow brine pockets.
4. The shallow brine reflects the sky straight through its raised walls.
5. The spring has a continuous orange stripe and a soft uniformly mottled bank.
6. Reeds stand in a straight line above the cold slick with a dark empty horizon.
7. The warm film has no reflected room on the liquid between the caps.
8. The near column in the blue chamber fills the centre of the detail view.
9. Fallen blades in the pond have pale repeating creases and no decay at the edges.
10. The glasshouse wall looks flat behind evenly distributed ferns.
97. Rock wide, eye and close. Grain without relief, rounded seams, soft colour. Subdivided the stone over the hydraulic triangles, driving relief and grazing shadows from a common erosion field. Continuous grooves resembled timber, so interrupted them along weaker deposits. The new cuts read in the macro, but shallow wet faces are still soft.
98. Rock wide, eye and close plus a 720p shore crop. Angular contact bends, wasted offshore samples and a uniform advection scale. Redistributed wave vertices around the surf and backtracked air using the local spacing. The near curve resolves into finer filaments. Distant crests still stretch at grazing angles.
99. Salt wide, close and eye. Needle peaks, jagged troughs and disconnected crust edges. Reconstructed outlying heights from adjacent ridge samples before computing shading and crystal anchors. The low view has continuous divides. Small ledges still reflect too much sky.
100. Salt wide, detail and eye. Sky showing at the foot of the wall, highlights under overhangs, weak angle response. Traced the outgoing view over the bed and cached which rays reach the sky. Distant lips are darker at grazing angles. The difference is subtle overhead.
101. Spring wide, detail and eye. Continuous orange stripe, soft skyline and regular mineral shelves. Carved drainage fans across the lip and tied rust and microbial growth to those cuts. The mineral band now breaks at channels. The steepest gullies show vertical streaks.
102. Film wide, macro and eye. Straight bank, cutout reeds and black sky. Replaced the single sheet with curved tufts at staggered depths, broken reflected bases and a misty ridge behind. The skyline separates, though fine tips shimmer on low.
103. Pollen wide, close and eye. Blank slick between bubbles, missing room and static highlights. Projected six skylight panes using the reflected view perturbed by two capillary waves. The light bends across the upper left and clears the close and grazing views.
104. Chamber wide, close and eye. Blocked detail, overlapping pipes and hidden light. Tried opening each well alone. Lowered both service caps and routed twin feeds around the opening. The rear diffuser now shows between the risers, though the front coupling is still heavy at eye level.
105. Pond wide, eye and macro. Regular folds, pristine outlines and uniform ochre. Followed decay through tissue, edges and shadow triangles, varying the vein intervals. Visible gaps and darkened margins now carry across folds. Long blades still sit quite straight.
106. Glasshouse wide, eye and detail. Flat wall, evenly spaced fronds and weak reflected structure. Instanced the rails and braces behind the planted bank and varied rosette height with depth. Uprights now cross the reflected canopy and frame distinct gaps. Thin fronds still alias.

### Checks after pass 106

All eight low views selected WebGPU on SwiftShader at 320 × 180. Inspected enlarged centres of four frames 50 ms apart after a touch. The pond opens and the film bands continue moving. The rock remains the cut. The wet face still blurs under the foam, and fern tips break into pixels. Hold new studies.

WebGL 2 on Chromium SwiftShader, local server. A single high 1280 × 720 pond navigation with centre pixel readback gave a first canopy at 4.92 s and ready at 22.32 s. The preview meets eight seconds. Interaction misses it.

High layer update only, median of 80 after 20 warmups at 320 × 180 in ms, excluding reflection callbacks and draws. Rock 5.7, salt 2.3, spring 5.0, film 4.8, pollen 4.8, chamber 0.1. Low 512 × 288 full frame including synchronized readback, median of ten after four warmups in ms. Rock 353.7, spring 264.8, salt 149.5. These software measurements cannot establish the laptop GPU frame rate.

Shader check and 451 tests passed in isolation.

### Review after pass 106

Fresh WebGL 2 high renders at 416 × 234 of all eight views, including grazing cameras and 13° details. Cut the shore first. Its fracture network disappears under fuzzy foam and its offshore water looks stretched. Ranked defects follow.

1. Rock blocks merge into a rounded, uniform bed.
2. Froth dissolves into grey airbrush strokes along the rock.
3. Distant sea texture stretches into vertical bars.
4. Salt has a regular cell size across the entire frame.
5. The crust reads as icing with isolated small cubes.
6. Spring walls have vertical streaks above a level mineral line.
7. Warm bubbles sit alone and hardly show the room.
8. The cold slick has a straight reed horizon and no convincing reflection.
9. Blue risers read as black silhouettes at eye level.
10. The fallen leaves look like rigid straight spears.

107. Shore wide, detail and eye. Rounded blocks, shallow faults and muddy edges. Shared fault coordinates between runoff geometry and shading, shifted block levels and exposed fresh flake edges over dark joint interiors. Individual slabs separate now but their wet edges are still diffuse.
108. Shore wide, detail and eye twice. Soft contours, grey transition and sealed foam. Mapped interpolated air coverage to wet film and foam reflectance separately from pore opacity. The first cutoff showed triangles. Broadening the ramp and opening pores helps, though a few straight edges survive.
109. Shore eye, wide and detail. Clamped horizon stripes, sharp swell folds and blurred outer ripples. Folded the fine texture offshore and filtered short components by local sample spacing. The stripes are gone. The nearest cliff still shows a texture stretch.
110. Salt wide, detail and eye. Equal cell spans, regular junctions and uniform brine area. Compressed the two basin axes independently before constructing shared divides. Broad pools now run into crowded oblique channels, though crust still swamps some junctions.
111. Salt wide, eye and macro. Isolated crystals, uniform size and soft divides. Grew decreasing daughter steps along each parent axis and rejected occupied anchors. Clusters now catch light at grazing angles. Wide junctions still look powdery.
112. Spring wide, detail and eye twice. Stretched faces, single lip and abrupt rust wall. Split the upper bank into staggered shelves and sampled growth bands by elevation. Fixed a dark first render by writing occlusion into red. Cross seams now break up the wall, with some streaks in steep channels.
113. Pollen wide, eye, detail and 720p rim crop. Sparse groups, small reflections and a merged cap crossing metal. Seeded satellite rafts, widened reflected panes and constrained grown caps by radius against the meniscus. Rechecked the right lip. The largest cap stays inside, though satellite groups merge quickly.
114. Film eye, wide and macro. Level skyline, compressed reed bases and weak reflections. Brought projecting banks forward, varied growth by clump and stretched rippled reflections toward the foreground. The gap between reed beds opens up, but reflected tips remain faint.
115. Chamber wide, detail and eye twice. Black pipes, flat collars and missing edge light. Turned split flanges and added a short-range well light. Closed the service caps after the first detail showed open centres. Steel separates at grazing angles, with a bright highlight on the front lip.
116. Pond and eye wide, detail and grazing. Straight silhouettes, constant fold and centred shadow. Bent the spine around a damaged hinge and rotated both sides with the tangent. The depression now follows the curved blade and the raised margin shifts sides. Some folds remain too even.
117. Shore 720p wide, eye and close plus matched low WebGL 2 and WebGPU frames. Straight edges, ghost shells and missing WebGPU foam. Varied collapse by substrate, increased opacity and put the mask in all RGB channels after comparing both renderers. Rechecked four WebGPU frames at 50 ms intervals. Foam is present on both. Some angular lobes remain. Keep the shore out of the portfolio and hold additional studies.

### Measurements after the shore review

Chromium SwiftShader on localhost. One high 1280 × 720 pond navigation with synchronized pixel readback gave 4.08 s for the preview and 17.40 s until ready. WebGL 2 low 512 × 288 full frame with readback, four warmups and ten measured frames. Median spring 181.6 ms and salt 120.0 ms. Rock 303.8 ms before the additional pass, 393.6 ms with anisotropic filtering on the new lookup and 303.5 ms after removing that extra filtering, before duplicating the mask channels. No hardware frame rate inferred. All eight views selected software WebGPU at 320 × 180. Inspected four consecutive frames per view after a touch.

### Four-view finish

118. Shore, 448 px high quality fixed, grazing and 16 degree contact detail. Painted streaks, flat contact and missing return wave. Replaced the dominant colour texture with shoaling swell and slope lighting. Broke up the first regular highlights with crossed capillaries. Moving highlights separate now but the wave still enters inland hollows.
119. Shore fixed, eye and breaking edge twice. Inland clipping, low foam birth and thin runoff. Stopped the sea at the first exposed ledge, fed rising contact into washAt, widened rills and darkened damp stone. Rechecked a rising crest after the first receding phase. Foam now follows the edge but some filaments stretch.
120. Shore wide, low and contact. Stretched top grain, crushed crevices and absent side strata. Crossed the plan projection with a height-based grain and slope compensation. Detail now continues down dark faces. Small steep corners remain soft.
121. Shore fixed, low and contact. Scattered rings, empty fissures and identical shells. Located protected troughs by cross slopes and populated them with overlapping tapered valves. Pale barnacles now share the joints with dark mussels. Some beds still have a strong blue sheen.
122. Spring wide, detail and eye. Puffy bank, woven seams and smooth dry ground. Stepped local deposit heights and cut intersecting fractures across the chalk. Shelf silhouettes are clear. A few fissures run too far up the bank.
123. Spring wide, detail and eye. Long cracks, muddy growth and constant terrace height. Interrupted joints with intact bridges, varied step amplitude and graded yellow, amber and iron-brown deposits by height along drainage fans. Warm bands separate clearly, though the right lip remains bright.
124. Salt overhead, close and low. Noisy floors, weak depth and abrupt rim. Carved stepped hollows from the shared divide distance, reduced submerged grain and attenuated pigment through the water column. Deeper pools now have a clear shallow fringe but still need reflected light.
125. Salt overhead, detail and eye twice. Dull water, view-independent cloud colour and repeated stripes in the first slope pass. Projected a sky deck through the reflected ray, retained lip occlusion and dephased crossing ripples. The water reads separately from the bed. The central glint remains prominent.
126. Salt wide, detail and eye twice. Sparse rims, isolated cubes and aligned crystal chains. Seeded growth on the meniscus and along the local tangent. Scattered daughter sizes and bearings after the first regular chains. Square steps show in the close view and recede at distance.
127. Pond fixed, eye and bank close. Pale pinnae, bright moss and even backlight. Converted HSL in display space, lit fronds by canopy gaps and facing and shaded moss tips from their bases. Dark green understory separates now. Some shafts are almost lime at full intensity.
128. Pond fixed, eye, 16 degree opening and touch strip. Blunt fringe, joined blades and empty margins. Broke up the tear at two scales and scattered independent pear-shaped daughter pairs near live coverage. They now overlap the reflection. The touch still stretches the inner edge.
129. Touch detail at 0.05, 0.35 and 0.65 s. Static outer leaves, high vertical bounce and wrapped mirror derivatives. Damped vertical displacement, coupled radial compression to the travelling packet and stopped slopes crossing grid boundaries. Leaves bunch beyond the opening, with brief stretching near its centre.
130. Pond fixed, eye and opening. Insects lost in reflection, no wake and invisible backs. Added dorsal glints and paired ripples left at stroke reversals. The rowers show clearly in the detail view. They are still small at the full composition.
131. Shore contact at 0.05, 0.35 and 0.65 s. Checked spill outside the grid, repeated lower crests and corner addressing. Moved point injection onto the testable runoff state and rejected invalid levels. The strip shows the crest retreat and foam stretch. Rills remain hard to see on steep drops.
132. Shore 22 degree motion strip and detail. Rills vanished on slopes, specular threads were thin and buried shells cost geometry. Propagated upstream wetness along each downhill ribbon with decay, increased the wetted width and removed submerged shell bases. Small wet threads persist across the joints but can be lost against bright foam.

### Four-view verification

Re-rendered rock, spring, salt and pond in WebGL 2 high at 1280 × 720 with fixed, detail and grazing lenses. Checked all four with WebGPU high at 320 × 180 including four consecutive 50 ms steps. Repeated the WebGPU shore after the last ribbon simplification and shell changes. Fine insect wakes read best in detail. A few foam boundaries still show corners and bright patches can hide the rills.

Chromium SwiftShader on localhost. A single high 720p pond navigation with centre readback showed a preview at 4.28 s and became interactive at 18.98 s. Low WebGL 2 at 512 × 288 with readback, four warmup frames and ten samples, median ms per frame. Shore 577.2 before the last pass and 452.4 after, spring 238.5, salt 177.2 and pond 445.2. The pond run may overlap a separate local navigation. These software measurements do not establish device throughput.

Shader check and 452 tests passed in isolation, including the new point wash boundary test.

### Shore acceptance review

133. Shore 1, overhead, breaking edge and grazing. Solid paint, sharp borders and uniformly filled cells. Rebuilt the mask around individual bubble rims, connected walls and ruptured patches. Gaps reveal stone, although the lace still sits flat.
134. Shore 2, same three lenses. Flat rim, missing contact shadow and constant height. Varied lift with retained gas and projected a soft shadow from the displaced sheet. The lower edge darkens, though shallow layers still look thin.
135. Shore 3, wide, eye and breaker. Dry contact, flat lighting and narrow drainage. Masked specular response by local slope and wet height, deepened the dark band and widened downhill ribbons. The front is darker, but highlights are still intermittent.
136. Shore 4, three lenses. Parallel stripes, grey folds and expensive wave grid. Reused the swash wave train at coarse intervals with oblique short waves. Swell no longer fills the frame with parallel bands. Steps remain in the foam.
137. Shore 5, eye, wide and crest. Opaque sea, black submerged bed and missing depth transition. Rendered the actual bed through depth-dependent transmission and blocked it under glints. Grain shows below the shelf, though the breaker still obscures it.
138. Shore 6, high detail, eye and wide. Stair steps across offshore foam, overlong streaks and directional smearing. Initialized air independently of negative terrain, varied the birth rate with slope and refined the moving mask. Steps disappear. The rock lace still looks like netting.
139. Shore 7, wide, eye and breaker. Dry air at contact, no impulse response and fixed run-up. Fed the strongest upward contact into the existing ballistic spray pool and scaled point washes by rise speed. Droplets remain intermittent and subtle in the wide shot.
140. Shore 8, 1280 × 720 wide, eye and breaker detail. Regular cell nets, closed sheets and high geometry cost. Varied wall rupture by local grain, narrowed the bubbles and reduced bed and shell counts. The wide image still has smeared water and detached-looking ribbons. Cut the view. Hardware throughput remains unverified.
141. Removed the failed shore route, its example-only meshes, simulation imports and link. Kept the reusable foam and triangle sampler with their tests. The remaining studies no longer load the shore dependencies.
142. Salt fixed, macro and grazing. Square outlines, floating crystals and cottony crust. Removed isolated meshes and shaded grain planes in a finer deposit atlas. Reduced the initial excessive contrast. The brine outline remains clear and the stray frames are gone.
143. Spring wide, detail and low. Uniform plates, steep walls and abrupt pigment cutoff. Crossed the ledges with eroded channels and extended deposition up the wet banks. Colour follows the cuts but the first channels look radial.
144. Spring fixed, eye and close. Radial notches, dry gullies and flat steam. Interrupted channels by local drainage, shaded a thin wet film along the lower terraces and tilted the rising veils. The colour breaks around intact shelves. Glints are subtle overhead.
145. Pond fixed, opening and low. Floating crossbar, duplicate highlight and letter-like contact glyphs. Thickened posts and cross rails and removed both sets of insect rings. Rechecked after removing a stale instance update. Only the insects themselves remain.
146. Pond start, fixed, close and eye. Delayed input, a discarded preview mesh and a heavy first canopy. Retained the real motion grid through progressive atlas batches and deferred the bank. First trial with plants showed touch at 9.77 s. A fresh SwiftShader run at 1280 × 720 reached the interactive surface at 2.53 s, showed the centred touch at 3.52 s by pixel readback and completed detail at 19.56 s. The preview is intentionally sparse.
147. Integration check. Grouped the public exports, added subpath declarations and linked the seven remaining cameras. Tested both imports from an offline package archive using local Three.js. Confirmed no example or link references the removed route.

### Merge checks

Integrated main at 3a72ae5 and preserved both study entry points in the build configuration. The shader check and all 466 tests passed after integration. The retained pond, spring and salt views rendered on SwiftShader with WebGL 2 high at 1280 × 720 and WebGPU high at 320 × 180. No device performance claim. The shore missed visual acceptance after eight passes and is no longer an example.

The local environment lacked Vite and a TypeScript compiler. Verified configuration syntax, all eight HTML input paths, declaration syntax and the packed module exports with the available Three.js installation. Production bundling and compiler type checking remain unverified.
