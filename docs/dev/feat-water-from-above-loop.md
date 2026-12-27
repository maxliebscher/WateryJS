# Above · rendering log

Local SwiftShader, fixed seconds unless specified. Each pass lists views, three visible issues, adjustment and outcome.

1. All surveys and surface, 384 wide. Pale wetlands, torn banks, abrupt horizon. Coupled depth to terrain and spectral normals. Continuous shore visible, inland palette still wrong.
2. Marsh, delta, bend at 352. Sand everywhere, disconnected main stem, harsh grain. Added reed and mud palette, reduced coordinate warp and grain. Channels read through darker ground but water looks blotchy.
3. Same surveys at 448. Hard sediment patches, wide muddy beds, ragged riverbanks. Stretched advection along flow, softened density, reduced fine height. Main channel clearer, outflows too similar.
4. Same at 432. Fragmented delta, flat floodplain, identical plumes. Smoothed relief, added tributaries and offset currents. More coherent forks but rings too concentric.
5. Same at 480. Target-shaped scrolls, clipped creeks, sparse distributaries. Offset and gated ridges, nested creek distances, increased braid frequency. Better oxbow, missing tidal edge at sides.
6. Marsh, bend, spit and salt at 480. Straight tributaries, repeated grain, silt through oxbow. Rotated details, warped creeks, restricted sediment. Flats return, but beds too similar on coast and salt.
7. Spit and salt surveys, low coast at 528. Dark flecks in salt, even sand bands, no mineral rim. Added separate brines, crust and asymmetrical submerged tongues. Stronger colour separation, regular halos.
8. Spit survey, low, eye and salt at 480. Excess white surf, hard horizon, mineral rings across desert. Localised breaking and crust, turned phases around mole and added haze. Improved shore, low glitter still broad.
9. Flight start and midpoint plus inland eye views at 320. Flat near waves, hard sparkle, static wind. Added height parallax, two highlight widths and drifting gusts. Surface moves, two endpoints over land and rectangular cape exposed.
10. Flight start, spit and marsh/bend low and eye at 384. Square cape, closed spit, dry endpoints. Warped cape and opened arc, retargeted descent. Bend reaches water, marsh grazes bank.
11. Mole detail 0, .2, .4 s and marsh eye at 480. Empty bay, vague structure, shore endpoint. Added translating wake trains, wall cap and marsh offset. Water under camera, wall stranded on beach.
12. Detail 0 and 1 s, survey 10 s at 640. Stranded mole, reflection-like direction, weak swell. Moved tip offshore, reversed wave propagation, modulated light. Moving wake clears tip but offshore striping.
13. Shore 0, .1, .2 s and detail at 480. Deep stripes, uniform foam, flat inland water. Limited contrast, advected foam residue and added bloom fronts. Detail clearer, shore crop mostly land.
14. Shore 0, .2, .4 s and survey at 480. Fuzzy canopy, too little rock, clipped white. Retargeted crop, added crown shading and widened shelf. Surf legible, discontinuity at foam reset.
15. Survey 1280 × 720, WebGPU survey 256 × 144. Sharp reset line, strong lee foam, overextended shadow. Eased the periodic envelope at both ends and narrowed the shadow. No reset cut, parallel crests persist. Verified WebGPU colour readback with SwiftShader Vulkan.
16. Five flight starts and eye endpoints, 320. Regular shore bands, flat sky, repeating plumes. Broke crest coherence with local refraction, eased pitch and reduced the far foam mask. Surf quieter, large-scale repeats exposed.
17. Inland surveys and starts, 320. Ruler-straight marsh, repeating outflow, parallel river legs. Warped regional coordinates and broadened advection. Better outer banks, salt plain empty and eyes still lack silhouettes.
18. All eye views and salt start, 368. Blank horizon, empty crust plain, uniform light. Sampled bank heights at grazing angles, added distant pools and high vapour. Banks visible, bend endpoint now grazes shore.
19. Ten 1280 × 720 frames including all surveys, bend and spit eye, harbour, shore and flight midpoint. Enlarged rock crop 1.8×. Bend bank in foreground, disappearing horizon vapour, clipped foam. Moved bend target and kept vapour through pitch change. Camera clears the bank, confirmed on WebGPU.
20. Inland surveys, rock shore and bend eye at 416. Angular river joins, featureless white foam, thin tidal branches. Blended the river distance, added foam pores and subdivided tributaries. Smoother river, still missing inner-bank sand.
21. Bend survey and detail, eye strip at 7 s and the next three 60 Hz samples at 384. Flat scrolls, monochrome banks, faint treeline. Added asymmetric point deposits, reduced distant grain and lifted the canopy. Sand traces the bend, glitter moves between frames.
22. Mole detail, 1280 × 720 crop strip from 12 seconds at 60 Hz. Pale halo, canopy on concrete, almost invisible wave turning. Changed to a submerged rubble apron, kept vegetation off the cap and added outgoing cylindrical interference. WebGL at 640 and WebGPU at 512, 12 and 13 seconds, show curved bands around a darker base. The cap still has a regular outline.

## Portfolio review

Fresh 1280 × 720 survey, detail and eye renders for every place, plus enlarged detail crops. Cut Salt first. Two cutout ovals and an empty centre fail both composition and scale. The eye shot could be the ocean. Hold the other four for revision.

Ranked defects

1. Salt has no connected basins, eroded divide or readable terrace system.
2. Delta branches run alongside one another, with few bars splitting the trunk.
3. Marsh tributaries echo the parent and the shore is nearly straight.
4. Bend resembles nested lettering rather than successive abandoned banks.
5. The spit has one smooth arc without a strong return hook or tidal throat.
6. One flat silhouette stands in for depth along all inland horizons.
7. Ocean swell and identical specular paths reach every enclosed water.
8. Vegetation and mineral shores lack directional relief and cast shade.
9. Vertical sediment streaks ignore the direction of discharge.
10. The mole has a perfectly smooth cap and the wake reads as dotted lines.

23. Salt survey, detail and eye at 448, follow-up at 384. Oval pools, empty close view and uniform halos. Joined fault depressions, exposed a ridge and islet, offset the detail view and layered terraces. Narrow passages now read at both scales. The throat still ends abruptly.
24. Delta survey and detail plus eye at 416, survey at 384. Parallel paths, uninterrupted centre and serrated coast. Cut independent channels into a widening fan and limited outer bed elevation. Tapered islands separate joining flows, though small gravel streaks remain.
25. Marsh survey and detail at 448. Parallel banks, straight shoreline and a lone outlet. Built tapering branches with secondary drains and a sloping flood line. Two outlets now cross a broad tidal apron. Sediment streaks still cut across the outlets.
26. Bend survey, detail and eye at 480. Concentric scrolls, symmetric cutoff, sand beyond the outer bank. Sheared successive ridges, split relict channels and confined deposits to the inside. The cutoff tapers and the outer halos have gone. The main turn is still broad.
27. Spit survey and flight at 39, 45 and 46 seconds at 384–480. Blunt tip, empty inlet and descent missing the feature. Added a recurved sand hook, two submerged tongues and a scoured inlet. The flight now sweeps over the hook before reaching open water. The outer shelf remains too straight.
28. Eye views of all sites at 320, marsh, delta and salt at 416. Single dark cutout, absent bank reflections, identical shore colour. Projected two bed samples by angle, added aerial extinction and filtered reflected silhouettes. Channels open toward a softer second shore. Fixed sampling distances remain an approximation.
29. Five eye shots at 320 and a second pass over marsh, bend and salt. Shared swell, oversized glints and a missing light source. Rotated wave coordinates and slopes together, reduced inland fetch, added shallow shelter, capillary detail and matched sky and glitter directions. Inland water is quieter and the highlights narrower.
30. Spit, rocky shore, marsh and salt at 384. Flat crowns, unshaded shallows and weak relief. Tested ground and canopy height one projected step toward the sun. Bank edges now have directional contrast. This local test cannot cast long shadows.
31. Delta and marsh at 1050 m and 5 km, 416 and 352 wide. Repeated streaks, no discharge origin and algae stretched with silt. Curved the flow coordinates downstream of each mouth, spread the jet and separated bloom transport. The plumes follow opposing currents, though source locations are authored.
32. Harbour at 576 wide at 0 and 5 seconds, plus WebGPU checks at 320 across all five sites. Blank concrete cap, no height cue and dotted wake arms. Added coping, expansion joints and a beacon with a cast shadow. Widened the outer wave ribbons and introduced an inner train. The wake reads continuously. The structure still lacks vertical faces.

Software timing after pass 32. Chromium SwiftShader WebGL 2, high, 640 × 360. Median of six draws after two warm-ups per view, advancing by 1/60 s, including a synchronous one-pixel readback. Spit survey 373.4 ms, marsh eye 312.0 ms, delta survey 302.9 ms, bend survey 184.1 ms, salt survey 225.2 ms. These are CPU renderer timings with synchronization overhead. No hardware throughput estimate.

Portfolio decision after review: keep the five-place scope. The narrow brine neck still looks constructed and grazing views lack continuous terrain occlusion.

## Second portfolio review

Rendered all five eye and detail views at 18 seconds and all surveys at zero, 1280 × 720, with 1.5× crops from detail. Cut the bend. Its enlarged water is blank across the frame and the view from the river loses the shape of the banks. The salt neck still needs work.

Ranked defects

1. Two fixed shells leave a flat skyline and miss intervening land.
2. Distant banks look like solid walls with no waterline or crown layers.
3. Reflections do not follow the shape or distance of the actual bank.
4. The bend has no visible current, shoal or suspended load.
5. The oxbow and scrolls still share a recognisable centre.
6. Salt looks like a flask with a round puncture and uniform crust.
7. Marsh edges lack reed fringes and receding water marks.
8. The delta bed is a uniform dark fill between pale bars.
9. Coastal shallow water lacks refracted bottom structure and light.
10. The five flight paths lose lateral motion during the last approach.

33. Inland eyes at 384, bend and salt WebGPU at 320. Two flat shells, missed headlands and no intervening cover. Sampled 48 nonlinear ranges by bearing and cached the strip until the camera moves. Near banks obscure distant ones. The closest canopy now looks like a wall.
34. Marsh, delta and bend eye views at 480, follow-up at 352. Continuous treetop wall, green mud line and vertical smearing. Split reed and tree heights, shaded exposed toes and anchored the face texture to world coordinates. The marsh reads low and opens up. Vertical reflection streaks persist.
35. Delta at 10 and 10.05 s, bend and marsh at 416. Vertical mirror streaks, no bounce offset and flicker in the distance. Traced reflected bearings beyond the surface hit and filtered their coverage by footprint. Broken reflections move with the ripples. Some distant sparkle remains.
36. Bend survey, detail and eye at 416, then paired views at 384. Blank centre, constant cross section and a bright halo around still water. Added channel-relative advection, a slower shelf and a deep outer thread. Restricted sand by cross-stream distance after inspection. Streaks follow the turn without outlining the oxbow.
37. Bend survey and descent at 39 seconds, 480 and 416. Shared ridge centres, a perfect crescent and no backwater pools. Interpolated between two earlier bends and cut partially filled channels with local sills. The old course is interrupted and asymmetric. One join is still angular.
38. Salt survey, detail and eye at 416. Bottle neck, drilled islet and uniform crust halo. Cut a third basin and branching inlet, lengthened the exposed ridge and let runoff incise a westward salt sheet. Widened the mineral texture after the first pass showed vertical noise. The secondary red basin remains simple.
39. Marsh survey, detail and shore at 448 and 416. Soft featureless edges, missing tide marks and no reed zone. Modelled a bench at former high water with wrack, mud and clumped stems. Filtered the high-frequency mask after yellow speckles appeared in survey. Small creeks remain readable.
40. Delta survey, detail and eye plus marsh survey at 416. Dark distributaries, no bed separation and offshore bands bleeding into tidal flats. Added fan-relative gravel runs and travelling silt filaments, and isolated marine swell. Light and dark threads cross the delta, the tidal outflow is free of parallel waves.
41. Spit survey, mole, hook at 39 seconds and 50 m view at 416–480. Blank sand, unbent bottom texture and coarse glints. Traced a refracted local bed point and sampled spectral focusing along the incoming sun ray. Filtered fine ripples and grass by footprint. The shelf has optical depth but still shows distant mottling.
42. Five approaches at 65 and 80 seconds at 272, follow-ups at 384, including WebGPU marsh at 65 and 65.05 and bend at 65. Lost lateral movement, profile row stripes and an abrupt bank transition. Eased the horizontal offsets independently per location and reduced the angular extent of projected relief when looking down. The marsh is continuous and all routes settle at their original eye pose.

Chromium SwiftShader WebGL 2 high after pass 42. Median of six draws following two warm-ups, one-pixel synchronous readback per draw, clock steps of 1/60 s. At 640 × 360 the spit survey took 134.3 ms, marsh eye 230.6 ms, delta survey 169.4 ms, bend survey 157.4 ms and salt survey 167.6 ms. At 1280 × 720 with the moving camera rebuilding the strip from second 65, marsh took 1944.0 ms and bend 2006.9 ms. These are software timings, not a hardware benchmark.

Keep the five locations in review. The bend now has a visible current but the backwater junction remains angular. Steeper approaches still expose planar ground, particularly across the bend. The profile samples terrain and cannot resolve individual trees or a vertical cliff.

## Third portfolio review

New 1280 × 720 renders for every site. Eye and detail at 33 s, survey at 0 s, flight at 62 s. Inspected full-size waterlines and 1.5× crops. Cut the marsh first. The survey reads as a green board and the enlarged creek is a soft gradient. On approach the river and tidal plain have almost no relief.

Ranked defects

1. Banks lose all vertical depth as the flight pitches down.
2. Marsh vegetation is a uniform carpet between pale creek outlines.
3. Mud and water form a blurred tube with no tidal current.
4. The bend still has a hard elbow on the cutoff and evenly spaced ridges.
5. The delta has blurred featureless gravel islands.
6. Brine and mineral crust have no fine-scale fracture structure.
7. The spit has a pointed synthetic corner and an isolated straight offshore bar.
8. The same even overhead illumination removes depth from large land masses.
9. Broken horizon reflections alias at eye level and highlights flatten into white noise.
10. The coastal flight finishes facing empty sea, losing the connection to land.

43. Approaches to all four inland sites at 62 s plus three eye views at 368 and 416. Flattened banks, discrete rows and grain. Intersected the viewing ray with consecutive profile segments and filtered surface texture by projected distance. Shorelines now rise above the water during approach. The salt bank is too steep.
44. Marsh survey, detail, eye and approach at 416–448. Uniform mats, flat interiors and heavy trees. Raised levees beside the channels, cut shallow pannes and separated higher rushes from the low margin. Broadened the vegetation patches after the first survey was too speckled. The creek water still reads smooth.
45. Marsh detail at 0 and 10 seconds, shore and approach at 448. Blank water, uniform mud and no difference in flow across the creek. Varying ebb speed with depth carries fine ribbons down the trunk while exposed substrate varies independently. The centre now carries visible load. Tributaries still have simpler transport.
46. Bend survey at 496 and 480, flight at 39 seconds. Sharp junction, centred cutoff and constant ridge pitch. Replaced the joined line segments with sheared channel arcs and blended the sills. Increased the spacing variation as the bend migrated. The backwater follows a continuous curve, though the enclosing turn remains regular.
47. Delta survey, detail, shore and flight at 62 seconds at 416. Blurred islands, no drainage across bars and uniform gravel. Incised rills near water level and placed drying ridges and finer strand lines along the flow. Mid-channel islands now break into smaller gravel patches. The outer edges are noisy at survey scale.
48. Salt survey, detail, eye and approach at 448–480. Blank crust, smooth brine and high walls. Added irregular drying polygons, shallow mineral patches and flatter basin banks. Reduced fracture scale and buried portions under deposits after the first network looked stamped. The neck now has visible local structure.
49. Spit survey and 39 s flight at 480. Sharp tip, isolated straight shoal and no back-channel. Joined a warped arc to the beach and deflected the shoals around a tidal gut. The hook now curls into the bay. Viewed straight down the arc still looks regular.
50. All surveys and marsh and salt eye views at 352. Flat overhead light, blank sky and excessive solar glare. Traced a drifting cloud sheet along solar and view directions and attenuated the disc. Sun and shade now extend across shorelines. Cloud height and wind are fixed.
51. All eye views at 416, marsh 1280 × 720 strip at 33 s and the next two 60 Hz samples, marsh and delta at 480. Pinpoint noise, broad white bands and jagged silhouettes. Estimated along-ray footprints and broadened unresolved glints. A first coverage test left white seams, so accumulated partial coverage front to back. Shoreline reflections now resolve with less flicker.
52. Coast from 39 to 80 s, low and eye, 352–416, WebGPU at 384. Empty final horizon, wake across the eye pose and vegetation growing over the mole. Compared three inner endpoints, lowered the wall profile to bare rock and moved the finish shoreward of the boat track. The beach stays in view and the hook clears the frame edge at 39 seconds.

High WebGL 2 on Chromium SwiftShader. Median of six synchronized draws following two warm-ups per view, at 1/60 s simulation steps with one pixel read back. Fixed views at 640 × 360 measured 333.9 ms for the spit survey, 643.1 ms for the marsh eye, 365.4 ms for delta, 359.7 ms for bend and 377.4 ms for salt surveys. At 1280 × 720, moving from second 65 with profile updates took 1776.6 ms for marsh and 1514.4 ms for bend. Fixed views were slower than in pass 42 and moving ones faster. Software timing varies between runs and does not establish a hardware frame budget.

Hold the five sites. Enlarged wetland edges still lack individual vegetation and the far canopy looks too continuous. The bank strip has finite resolution and steep views still flatten the terrain. No portfolio sign-off yet.

## Fourth portfolio review

New 1280 × 720 renders for every location. Eye, survey and close views at 12 seconds and flight at 57 seconds, with 1.5× crops. Cut the bend. Its silhouette still resembles a diagram, a dark strip occupies the enlarged channel and the bank rises as a wall on approach.

Ranked defects

1. Bend geometry has two parallel legs and a nearly circular apex.
2. Oblique banks show stretched vertical colour and little top relief.
3. Distant crowns fuse into a hedge and close woodland lacks individual forms.
4. Rocky shore reads as diffuse mottling under a sheet of white.
5. The red salt pan is uniformly filled and the wet rim has no drainage.
6. Delta headwaters converge to a thin stem surrounded by empty floodplain.
7. Marsh channels have homogeneous reed banks and weak contact shadows.
8. The bend lacks the broken submerged lip of an eroding point bar.
9. Fixed inland framing spends most of its area on featureless water.
10. Glare swamps the sloping coastal shelf during the descent.

53. Bend survey, detail, eye and flight at 57 s, 384–416. Parallel legs, circular turn and symmetric scrolls. A shared deformation now pinches the neck and swings out the lower reach. Pulled back the outer bank after the first pass clipped the survey. The camera remains in the channel.
54. All approaches at 57 or 62 seconds plus bend eye, 352. Stretched wall colour, missing surface texture and tall vegetation at water level. Projected the visible hit back into world coordinates for oblique material sampling and kept the distant silhouette. Bars and mud extend across sloped banks. Some thin dark fringes remain.
55. Coastal shore and eye, bend and delta approaches, bend survey and delta eye at 416. Continuous hedge, flat aerial canopy and no crown shadow. Baked a periodic upper surface of overlapping ellipsoids with normals and tint. The two projections now share canopy height and openings, with legible crowns along the rocks. Dense distant groups still merge.
56. Rocky shore at 0, 2 and 4 seconds plus coastal survey at 416–480. Blurred rock, constant white sheet and no exposed stacks. Raised isolated ledges through the bed and varied crest impact with their shape. Broadened the first narrow ridges and excluded canopy on bare faces. Rocks remain visible through the wash.
57. Salt survey, detail, eye and approach at 416. Uniform red, oval boundary and dry unbroken rim. Added a peninsula, southern outlet, fine runoff and moving concentration variations. The first pass leaked colour into a neighbouring basin, so both optics and bed now use the same pan distances. The divide stays dry and the northern pool remains green.
58. Delta survey, approach at 57 s, detail and flight at 29 s at 416. Pinched headwaters, blank plain and coarse canopy noise. Widened the upstream belt, fed a lateral branch and filtered crowns at distance. Redirected sediment along the new branch after transverse striping appeared. The fan now spans more of the survey.
59. Marsh detail, shore, eye and flight at 63 seconds, 416. Uniform edge, detached stems and missing shadow. Fed the same clump mask to the bank profile and shallow margin with a sunward offset for contact shade. Individual reed patches now interrupt the shore. Their projection stretches near grazing incidence.
60. Bend survey, detail, shore and flight at 57 seconds, 448. Smooth lip, abrupt sand boundary and uniform substrate. Carved shallower ridges and return channels inside the active bend with bank-relative gravel. The shelf now breaks into shoals. The shore camera still centres deep water.
61. Five shore frames and bend detail at 368. Empty water, cropped inner bar and missing mineral divide. Centred close views separately from the eye positions and moved the bend detail upstream. All five now show a wet edge with distinct terrain on both sides of the frame.
62. Coastal approach at 57 s and two following 60 Hz frames, 50 m, eye and bend approach at 384–416. Clipped hot spots, hard transitions and loss of shelf colour. Convolved the narrow lobe with estimated wind and footprint variance, scaling down the peak as it spreads. The sun path remains bright at eye height and the shoals show through in flight. Checked all five places on software WebGPU at 320 × 180.

SwiftShader WebGL 2 high, median of six timed draws per view after two warm-ups, one pixel synchronous readback, advancing time at 60 Hz. At 640 × 360 the spit survey took 644 ms, tidal eye 731 ms, delta survey 408 ms, bend survey 617 ms and salt survey 322 ms. At 1280 × 720 from second 65 with profile updates the tidal flight took 1581 ms and bend 1174 ms. Hardware performance remains unknown.

The bend stays off the portfolio shortlist. The bank detail improves the close view but the far floodplain and merged tree silhouettes still lack convincing scale.

## Catchment and coastal revision

63. Four surveys at 8 s, 400 × 225. Compressed marsh values, lost bend banks and absent solar path. Shifted the sun sideways into the aerial reflection cone, broadened glints and added a bounded exposure curve. Banks separate from the water but the flat plain and pale delta seams are clearer too. Baseline 5/50/95 luminance percentiles in place order were 21/44/182, 39/60/82, 45/63/128 and 34/57/77.
64. Tidal survey, detail, eye and shore at 576 with enlarged fork. Missing tributaries, constant width and disconnected hollows. Added a priority flood, three discharge erosion cycles and a shared packed bed for both passes. Tributaries now join deep trunks. The old eye position lands in reeds, some minor forks are parallel and the shoreline is too straight.
65. Tidal survey, shore, eye, approach and enlarged tributaries at 512. Flat tidal limit, obstructed eye and indistinct elevations. Shifted the approach into the incised channel, warped the inundation boundary and divided wet mud, pioneer grass and mature reed by elevation. Reduced yellow after inspection. Open water returns at eye level. Some fine channels still alias.
66. Delta survey, detail, eye, shore and enlarged fan at 512. Torn banks, arbitrary crossings and unbroken pale gravel. Routed seven cycles of sheet flow with lateral gradient, inertia and differential erosion. Broadened the source and kept deposited gravel near active rows. Fine splits and rejoining threads now form bars but some run in parallel and the eye is on a bar.
67. Delta survey, detail, eye, approach and enlarged mouth at 576. Thin channels, pale borders and a disconnected grey plume. Integrated discharge across rows, reduced dry gravel and sampled submerged paths with an expanding advected footprint. Cut the shelf around the fan. Eye is in water, turquoise channels and suspended ochre now join at the mouths. The far east arm remains narrow.
68. Bend survey, shore, eye, detail and enlarged accretion front at 512–576. Uniform turn, detached decorative loops and a constant pale lip. Replaced the radial bed with nineteen sweeps of moving spline stations, retaining deposit age and height. Extended the outlet after spotting its end in frame. Scroll marks now follow migration. Earlier channels still fill too completely.
69. Bend survey, eye, approach, shore and magnified oxbow at 576. Filled loops, unbroken sand and misplaced deep water. Preserved flooded portions of the first course across a jump, encoded signed offsets in the active belt and varied the inner shoal. Two pools survive behind the scrolls and the deeper thread hugs the outside. The outer floodplain still needs more relief.
70. Spit, mole, enlarged headland and rocky shore at 8 and 9 s, 512–576. Straight dashes, comb artefacts and static patches. Replaced planar crests with curved packets and a drifting, decaying aeration field. Removed a compressed phase transition on the east shoal after inspection. Lines follow the point and shed foam, though distant wave bands still show.
71. Spit and enlarged forest at 640, all surveys and mole detail at 1280 × 720, t=8. Blocky meadows, flat trees and distant comb. Rotated and displaced grass coordinates, filtered offshore phase and sampled two sunward canopy heights. Excluded the mole after finding a tree on its head. Forest and meadow margins separate at survey scale. Luminance 5/50/95 for the first four surveys is 27/55/198, 64/95/145, 67/101/162 and 68/89/122. Tidal runnels still have brittle edges.
72. Tidal survey, detail, eye, magnified forks and both river flights at 5 km, 512–576. A closed outlet, sparkling narrow banks and abrupt limits to the catchment. Extended ebb cross sections, widened the smallest incisions and filtered distant relief. Warped the wider valley. The three spill trees each reach Strahler order five after pruning at 50 cells. Fine banks remain noisy far away. Checked all sites on software WebGPU and repeated the two changed sites after correcting WGSL translation of vector updates and wrapping.

## Portfolio review after the catchment bake

Fresh 640 × 360 surveys, shore and eye at 11 seconds, plus 180% centre crops. Cut the bend from the portfolio selection. Its abandoned course and regular nested crescents read as a diagram even at thumbnail size. Ranked issues across the set follow.

1. The bend has a uniform outer turn and nested intact scrolls.
2. Shallow bend deposits step across the water and lack a continuous current.
3. Delta threads travel in parallel for too long and leave empty interfluves.
4. Delta sediment falls in vertical streaks along the full coast.
5. Bright tidal pinholes survive between heavily outlined creeks.
6. The salt divide is smooth mud with little crust relief at the contact line.
7. Sheltered water has almost identical soft foreground ripples at all sites.
8. The eye views share a low, indistinct horizon with little bank texture.
9. Offshore foam starts in sync along long sections of crest.
10. Boat tracks are stronger than the vessels producing them.
73. Bend survey, detail, eye and flight at 59 s, 480. Circular turn, parallel straight reaches and evenly spaced scrolls. Shifted the downstream apex and varied the migration pulses and deposition along each station. The reaches diverge and older scrolls break into separate remnants. A pronounced shoulder remains in the upper reach.
74. Bend shore and survey, flights at 59 and 64 s, 480. Stair steps in the submerged bar, transverse flow and active sediment inside abandoned pools. Filtered offsets independently of depth and wrapped the flow coordinate around the turn. Old pools are darker, the bar retains its edge and the close current is smoother.
75. Delta survey, shore, eye and flight at 65 s, plus bend shore at 432–480. Parallel threads, wide empty divides and little lateral exchange. Varied spreading by flood stage and steered momentum with lateral relief. Relocated the approach when a bar emerged at the old eye. More crossovers and dry islands survive. Also used a single argument for the bend angle so the shared shader translates to WGSL.
76. Delta survey and flight at 32 s, 448. Vertical streaks, offshore silt without an outlet and little lateral spreading. Backtraced the fan to a common mouth station with increasing westward entrainment. Plumes now curve away from the headlands and leave clear water between mouths. There is still a narrow bright shelf.
77. Marsh survey, detail, shore and flight at 6 s, 400–448. Sparkling contours, hard trough sides and noisy distant grass. Extended a low bench beside incisions and integrated the mud transition across each pixel. After the first check added mean canopy coverage for unresolved tidal land. The high flight is quieter and preserves major creeks, with residual noise at the mouth.
78. Salt survey, shore, detail, eye and flight at 57 s, 384–400. Smooth mud, uninterrupted terraces and little exposed salt at the divide. Modulated the elevation shelves with runoff. The edge gains small incisions but a material edit missed its target and the brown seam remains.
79. Salt shore, detail and survey, 384–432. Flat seam, missing crystals and abrupt wet boundary. Added granular deposition across the waterline and softened the first overly speckled result. Mineral shelves now extend into shallow water without hiding the dark pool.
80. Eye views of all five sites at 384, including a delta time pair. Soft reflections, indistinct current and uniform ripples. Rejected two analytic trains after seeing a grid. Rotated a second sample of the short spectrum into a drifting current frame and filtered it in grazing pixels. Glints are broken and inland water has finer structure.
81. All eyes and bend flight at 65 s, 384. Repeated horizon, flat silhouettes and heavy haze. Brought crown normals and sunward shade into the radial profile, added a low distant terrace and reduced extinction. Bend foliage now separates from distant banks. The flat marsh is still sparse and steep slopes stretch.
82. Coastal survey and three rocky shore frames from 11 s at 30 Hz, 384. Synchronized impact, equal crest intensity and foam coordinates stretching with elapsed time. Advected an irregular offshore packet, modulated breaking depth and limited radial foam travel to each wave lifetime. White lines now peel at different points with spray behind them.
83. Spit survey and mole detail at 544 plus software WebGPU checks at all sites. Wakes without clear hulls, bright bow dots and missing shadows. Added tapered hulls, cabins, shade and bow spray in vessel coordinates. Hulls are distinct at the mole. They remain planar in low views. Corrected a numeric literal after WebGPU compilation exposed an invalid generated exponent.

Final high SwiftShader WebGL 2 timing, median of six synchronized draws per case after two warm-ups, one pixel readback, 60 Hz simulation steps. At 640 × 360 the spit survey, tidal eye, delta survey, bend survey and salt survey took 660, 1011, 891, 867 and 865 ms. Moving tidal and bend approaches at 65 s and 1280 × 720 took 2480 and 3362 ms including profile updates. These software times are slower than the previous measurements. Hardware throughput remains unverified. The bend still misses the portfolio threshold.

## Review of channel structure and low approaches

All five surveys, eyes and details rendered again at 576 × 324, second 16, with 180% crops. Cut the bend from the portfolio. It still looks like an isolated diagram when the viewer can see both the uniform crescent fan and the empty surrounding plain.

1. The old course is a short crescent and the active channel turns in a square shoulder.
2. The outer floodplain lacks old drainage and inundation patterns.
3. Scroll ridges change abruptly at the active channel and carry uniform grass.
4. Delta bars align as ribbons with almost no transverse cuts.
5. The tidal shelf has two detached plumes for three flowing outlets.
6. Small tidal creeks sparkle and repeat across the inland edge.
7. Eye views have very little foreground scale beyond waves.
8. The salt divide is chalky with little separation between evaporation levels.
9. The mole ends in a flat deck without visible wave runup.
10. The rocky shore foam obscures relief and has a hard white core.
84. Bend survey, eye, shore, detail and flights at 39 and 55 s, 400–448. Angular shoulder, isolated pool and clipped cutoff ends. Repositioned migration stations, lengthened the avulsion interval and tapered the first sediment plug. A broader pool and paired old arms survive. The main turn is smoother but one end remains abrupt.
85. Bend survey and wider flight at 25 s, 384–448. Blank floodplain, no secondary drainage and no intermediate wet elevations. Routed rainfall to active course cells and carved only outside the migration record. The first result had oversized angular branches. Capped incision, displaced the low ground and faded the map boundary. Smaller swales now break up the outer banks.
86. Bend survey, eye, shore and detail at 480. Uniform grass, dry hollows and weak canopy separation. Retained water in intermediate-age depressions and grew clustered stands on drained ridges in both terrain and profile. Groves follow the inner bank. The repeated sweep is still legible from high altitude.
87. Delta survey, detail, eye and flight at 55 s, 384. Long islands, parallel outlets and few short connections. Added a high-stage pass that samples the pre-flood depths and cuts low banks between deep threads. Small crossings appear in the upstream braid belt. Wider bars still separate the main flow.
88. Tidal survey and flights at 25 and 29 s, 384–432. Two fixed plumes, clear water at a major outlet and misaligned tidal ribbons. Shared the warped drainage coordinates with the ebb field and sampled the outlet cross section through a widening kernel. All three now discharge. The wider flight still shows repetition and a sharp shelf.
89. Marsh flights at 6 and 23 s, survey and eye at 400. Even spacing in the distance, bright pinholes and an abrupt inland boundary. Changed catchment spacing with regional elevation and filtered the canopy by inundation depth. The extreme flight is quieter. The overall drainage pattern is still similar across distant basins.
90. All eye views, approaches at 69 and 71 s, 352. Tiny bank silhouettes, empty foreground and similar shore distances. Moved endpoints into the coastal shelf, tidal fork, delta mixing zone, bend outer bank and northern brine margin. Kept the inland detail views independent. Trunks of channels remain visible and the bend now shows a shaded shore.
91. Salt survey, shore, detail and two approaches, 384–400. Chalky apron, equidistant contour stripes and weak runoff. Replaced repeated contours with two former shore levels and patches of retained fines. Reduced dark lines after the first view read as outlines. Deposits now fade out across the runoff paths.
92. Mole detail at 16, 17, 19 and 20 s, 352–480. Static armour, little wave return and flat coping. Coupled wet stone and runup to incident and reflected phase with a sheltered side and a short cap shadow. The wet strip moves and the foam thins away from the head.
93. Three consecutive rocky shore frames from 16 s at 30 Hz and spit survey at 384, plus five software WebGPU views. Stacked foam clipped to white, covered rocks and drained uniformly. Composited overlapping foam by coverage and reduced retention behind ledges. Rock faces remain visible under passing wash.

Final high SwiftShader WebGL 2 medians from six synchronous draws after two warm-ups, one pixel readback, 60 Hz simulation steps. At 640 × 360 the spit survey, tidal eye, delta survey, bend survey and salt survey took 576, 406, 489, 582 and 618 ms. At 1280 × 720 from second 65 with bank updates, tidal and bend flights took 3330 and 2429 ms. These measurements vary between sessions and do not establish hardware performance. The bend remains short of portfolio quality, particularly its cutoff geometry and scroll spacing.

## Review of water depth, deposition and scale

Fresh eye, survey and shore frames for all sites at 640 × 360, 7 s, plus 180% crops. Cut the bend from the portfolio. The abandoned course ends like a cropped channel, and the repeated narrow scrolls dominate the central island. Priorities in order of visual impact follow.

1. Flat ends on the old bed expose the boundaries of the migration bake.
2. Successive flood deposits form tightly nested parallel marks.
3. Delta discharge looks like stripes painted across land and water.
4. Delta foreground loses its structure in a uniform milky sheet.
5. The tidal shelf has three similarly sized, equally directed fans.
6. Wetland edges break up at the transition to distant grass.
7. Eye-level tree reflections disintegrate into hard rectangular flecks.
8. The salt pool has a smooth dark centre with little evidence of depth.
9. Coastal breakers leave an abrupt boundary between green water and whitewater.
10. The coastal forest silhouette has rounded clumps but few gaps close to the ground.
94. Bend survey and enlarged inner loop at second 39, 448. Clipped pool, narrow silt plugs and inconsistent bank width. Read the previous flood surface from a fixed scratch map so overlapping segments cannot repeatedly apply deposition. Blended the old core into a wider bench. The southern pool closes at a shallower angle and the north arm extends farther inland.
95. Bend survey, shore, eye and flight at 39 s, 384–432. Even ridge spacing, parallel crescents and hard boundaries between deposits. Replaced the periodic ridge height with deposits sized by the displacement normal to each reach. Feathered the new bank into the previous flood surface. Swales now break into pools and grassy ridges of different widths. The close margin still has a thin visible seam.
96. Delta survey, shore, eye and flight at 55 s, 384–416. Parallel tint bands, clean joins between sources and weak gravel variation. Routed fines with each branch of the simulated discharge and packed concentration, lateral velocity, discharge and capacity difference for both backends. Reduced carrying capacity after the first result obscured turquoise runs. The channels now have distinct sediment loads.
97. Delta eye pair, shore and flight at 71 s, 352–384. Uniform foreground, stationary fines and blank reflected sky. Drove short backtraces and wave roughness from the baked velocity and discharge, projected sky clouds into the reflection and shifted the endpoint to the mixing region. The low flight shows clear lanes through the silt. Some foreground patches are still soft.
98. Tidal survey and wider flight at 25 s, 384. Equal jet widths, matching directions and speckled dilution fronts. Backtraced through a changing shelf current and evaluated a continuous spreading kernel at each outlet after sparse taps left gaps. The three plumes now fan out at distinct rates and a visible mixing front crosses the east jet.
99. Tidal eye, survey and flights at 6 and 24 s, 352–384. Noisy fine creeks, mismatched shadows and broken edges on distant silt. Filtered four neighbouring heights in the drainage map after a single coordinate warp, clamped to meadow height and applied the same filter to casts. Reduced high-frequency displacement at altitude. Main channels stay open but the far foreshore still shows grain.
100. Eye views of both rivers, coast and marsh plus a three-frame bend strip at 30 Hz, 352–416. Hard reflection fragments, weak near-bank colour and noisy grazing rays. Integrated bank reflections using the wind-aligned long wave and retained short waves for specular highlights. The silhouette stays together at the bank and breaks into ripples nearer the eye.
101. Salt eye, survey, detail and flight at 55 s, 400. Smooth central pool, abrupt green halo and little suspended material in deep water. Modelled a tilted transition in brine density with moving suspended patches at its boundary. Two distinct deep bowls now read inside the green lake. The smaller red pan remains more uniform.
102. Rocky shore at 7 s and two following frames at 30 Hz, plus spit survey at 384. Hard whitewater edge, popping texture reset and sudden changes in ledge coverage. Drove the wash with continuous oscillation and added submerged bubble scatter below foam. Turquoise aeration now persists between the moving crests.
103. Coast and bend eyes, coastal approach and shore at 400, plus all sites on software WebGPU. Solid hedge, uniformly lit lower foliage and limited crown variation. Masked crown height by occupancy and shaded the lower bank by trunk and gap coverage. The tree line has more breaks, but the low view still lacks full volumetric vegetation.

High WebGL 2 on SwiftShader, medians of six timed synchronous draws per view after two warm-ups. One pixel readback, 60 Hz simulation steps. The 640 × 360 spit survey, tidal eye, delta survey, bend survey and salt survey took 506, 886, 502, 430 and 404 ms. At 1280 × 720, moving tidal and bend approaches from second 65 took 2510 and 2453 ms including profile updates. No hardware throughput estimate. The bend remains the first cut, especially the hard breaks in the old course and sparse distant plain.

## Review of flight composition and scale

Fresh eye and survey renders at 23 s, low approaches at 56 s, 576 × 324 plus 180% centre crops. Cut the bend. Its eye view faces a wall of trees, the approach frames empty water and the former channels meet in a conspicuous pinch. Ranked findings follow.

1. North-only views conceal the reach ahead and flatten the five silhouettes.
2. The camera crosses the approach sideways without following the channel.
3. Two abandoned arms form a nearly pinched triangle in the bend.
4. Delta braid bars follow the same narrow direction even in the outer fan.
5. The floodplain beyond the delta reads as a blank green sheet.
6. Bright salt rims have little relief in the low approach.
7. Tidal banks stretch into broad smooth patches close to the camera.
8. The same sky pattern follows every eye view.
9. Coastal troughs have little visible bottom relief close to the surface.
10. Distance haze washes the shallow wetland horizon into the sky.
104. All eyes and bend flight at 56 s, 384. Repeated north-facing skyline, blocked downstream view and empty approach. Added optional clockwise heading to both backends and rotated the cached bank profile with it. Tested profile invalidation and continuous rotation. The bend now opens downriver with a lit inner bar, although the turn starts early.
105. All approaches at 55–60 s and bend at 44, 68 and 80 s, 352. Sideways crossing, early rotation and lost shore target. Introduced a temporary turn and pivoted the camera around its projected aim point. The bend crosses the old channel before looking downstream, and the coast tracks the beach. The delta still has a broad pale foreground.
106. Bend survey and flights at 37 and 39 s, 448–480. Pinched triangle, clipped old pools and uniform depth. Changed the initial course while preserving the live station positions and varied the depth of the cutoff at its neck. Two offset reaches and an isolated crescent now survive. Some sharp depositional ends remain.
107. Delta survey, detail, eye and flight at 39 s, 400. Parallel outlets, thin shelf tongues and inconsistent sediment direction. Added a wider lower-fan mapping shared by bed, bar material, discharge and outlet transport. Eastern branches now peel away toward a separate mouth. The flanks remain too uniform.
108. Delta survey, eye and flights at 29 and 56 s, 416. Empty outer valley, sharp transition to grass and no evidence of flow before the present course. Sampled displaced old flow belts with partial infill and varied vegetation by residual moisture. Former banks now extend beyond the active channels. Some echoes of the current fan remain.
109. Salt flight at 55 and 66 s, eye and marsh approach at 56 s, 384. Flat rims, dark fringes and displaced partial hits. Removed the second application of coverage to colour and position, then refined exposed salt intersections above the water plane. The mineral divide now rises above the near basin and partial banks have clearer edges.
110. Tidal eye, shore and flight at 56, 64 and 68 s, 384. Stretched tussocks, flat coverage and abrupt contact with water. Sampled projected stems at two heights and filtered by oblique footprint. Reduced the general terrain displacement for the shorter reed layer. Better bank overlap, though grazing grass still stretches.
111. Five eyes and tidal flight at 65 s, 352. Identical cloud structures, grey cloud edges and faint wetland silhouette. Moved sky, shadow and reflection samples into a common per-basin weather field with sunward shading and drier air over salt. Reduced marsh extinction. The distant islands read against the sky and cloud patterns differ by site.
112. Spit eye at 23 s and two following frames at 30 Hz, low approach at 63 s and software WebGPU views across all sites. Pale troughs, flat sand and little refracted relief. Re-evaluated bed depth along the transmitted ray and used the corrected distance for absorption and dune detail. The foreground shows submerged texture moving beneath the glints.

High WebGL 2 on SwiftShader, medians of six synchronous draws after two warm-ups, one pixel readback and 60 Hz simulation steps. At 640 × 360 the spit survey, tidal eye, delta survey, bend survey and salt survey took 650, 701, 601, 497 and 637 ms. Moving tidal and bend approaches at 1280 × 720 from second 65 took 3160 and 4040 ms including profile updates. Both moving cases were slower than the previous run. Hardware throughput remains unknown. The bend has a stronger flight but its aerial cutoff and sparse outer plain still fall short.
113. Bend survey and enlarged upper reach at 8 s. Parallel paint strokes, black pools and identical shallow streaks dominated. Replaced signed-offset sampling with two overlapping parcel traces and separated pond colour. Water reads continuously across the reach, with an overly bright shallow rim.
114. Enlarged cutoff and 160 m bar. Blunt ends, bright gravel around old pools and featureless shorelines. Deposited two plugs along the abandoned path, varied the bed and introduced fine pond sediment. The cutoff now closes independently of the river but olive water blends too closely with pasture.
115. Apex crop and bar at 160 m. Narrow inner ledge, equally pale outer bank and camouflaged oxbow. Varied accretion by station, steepened the cut face, coloured depositional swales and deepened pond green. Bank asymmetry and cutoff read well, scrolls run too continuously.
116. Bar detail at 160 m and whole bend. Long parallel swales, empty beaches and continuous dark cut line. Broke up exposure with local drainage, varied swale phase and placed shadowed forked logs. Driftwood resolves on the right strand, though two pieces align closely.
117. Bend survey, enlarged outer bank and eye. Uniform density, dim crown relief and empty floodplain. Shared a warped clearing field between bank profiles and ground, added cool crown backs and understory shade. Stand silhouettes read clearly, small survey pixels still sparkle with foliage detail.
118. Marsh survey, enlarged headwaters and central fork. Similar branch width, blunt heads and uniform benches. Accumulated path length with discharge and Strahler order, varied section and depth with maturity, tested downstream length. Trunks dominate now but too many fine dry outlines remain.
119. Marsh survey, mouth enlargement, detail and eye. Pale tracing, dense dry forks and a sheer transition to open sea. Restricted exposed mud to low coastal ground, pruned incipient rills and raised shelves beside each outlet. Dark tapered branches separate from broad wet mud, the right outlet remains busy.
120. Delta survey, braid detail crop and eye. Dark brown ring, abrupt bottom switch and exaggerated bank shadows. Shared wet aggregate across the depth boundary and faded steep-face shading on wet flats. Pale gravel blends into the shallows, some distant threads still alias.
121. Spit survey and enlarged outbound vessel. Ruler edges, empty wake centre and constant bow foam. Evaluated both stationary branches at each boat speed with wavelength filtering, signed light and decaying prop wash. Curved trains resolve beside the mole, the slower boat loses detail at small sizes.
122. Survey crop and rock shelf at 8, 8.35 and 8.7 s. Equal rows, continuous white edges and diffuse backwash. Interfered the incident phase with crossing groups and advected anisotropic residual foam. Short lips collapse independently on the same ledges, some spray is very bright.
123. Drift at 1280 × 720, seconds 8, 8 + 1/60 and 8 + 2/60, enlarged shore and bend strips. Fast survey departure, stationary highlights and noisy canopy backs. Added a 100 s figure eight, moving fine cloud layer, wind-driven glints and distance filtering. Identical repeat frames on both sites. Mean absolute RGB steps were 0.69 and 0.52 bytes. Four bend pixels jumped by more than 40 levels and returned within five, versus zero on the spit. Software WebGPU rendered all five places.
124. Bend Drift, repeated 1280 × 720 triplet and enlarged cutoff, then software WebGPU. False scrolls on former banks, isolated brightness jumps and sharp wet boundaries. Filtered within a single migration epoch, suppressed scrolls across discontinuities and widened the waterline by pixel footprint. The same three-frame check found zero isolated jumps and a 0.51 byte mean change. Seeking back reproduced the first frame exactly. This short sample cannot rule out shimmer elsewhere.

All 450 tests passed with rendering stopped. A concurrent run had exceeded the unrelated beach warm-start budget. High SwiftShader WebGL 2 Drift at 640 × 360 took 592 ms on the spit and 583 ms at the bend, median of six synchronous draws after two warm-ups with one pixel readback. Hardware throughput remains unverified. Small upstream branches remain grid limited, some scrolls still run long and boats remain planar.

## Review of basin structure and shoreline scale

Fresh surveys, two-metre views and enlarged crops of all five sites at 9 s. Cut the salt lakes first. The uniform halo and isolated coloured pools suggest spots of pigment rather than a landscape shaped by repeated drying.

1. Salt basins lack fault-aligned peninsulas and outliers.
2. Salt shores have an even chalk halo with little exposed relief.
3. Brine colour follows the perimeter too faithfully.
4. Eye views lack depth behind the first shoreline, especially at the playa.
5. The migrating bend preserves too few distinct dry ridges.
6. Small marsh tributaries merge into a continuous dim field.
7. Tidal sediment leaves three similar jets.
8. The delta eye has no foreground bank for scale.
9. Spit trees form pointed lumps against the sky.
10. Bright salt and foam speckles compete with larger forms.
125. Salt survey, southwest enlargement and divide. Round pools, empty western flats and uninterrupted brine. Added resistant cross-faults, a flooded inlet and satellite pan. A forked margin and a narrow island now break up the lower lake. Bright rims remain noisy.
126. Salt survey, enlarged basin and 160 m sill. Even chalk halo, ground without steps and sparkling crystal noise. Cut runoff through two uneven cap layers and filtered gypsum by footprint. The dark lower bench is legible under the crust and older plates persist at the sill.
127. Salt survey, enlarged core and sill detail. Depth rings, saturated shallows and a still throat. Advected pigment along a widening surface layer and let it obscure the denser lower water. The tongue now crosses isobaths and frames a darker pocket, though the distant tail is soft.
128. Salt, delta, spit and marsh eyes with enlarged playa horizon. Empty skyline, no depth separation and identical terrain height. Added world-space silhouettes at three ranges with parallax and atmospheric falloff. The salt divide is backed by dusty ridges, the delta foreground still lacks scale.
129. Bend survey, enlarged outer scrolls and inner reach. Low relief, grassy uniformity and isolated fragments of old water. Raised the migration deposits and retained a trough behind each, separated drying sedge from flooded swales and thinned low woodland. Several generations are legible, with a few overly smooth arcs.
130. Marsh survey, headwater enlargement and fork. Indistinct rills, homogeneous uplands and identical silt across the estuary. Increased inland absorption, separated organic bottoms and zoned wet meadow by inundation. Headwaters now read across the marsh, some hairline branches are still intermittent.
131. Tidal survey, enlarged outflow and shore detail. Three matching sediment streaks, rigid plume width and little flank mixing. Sampled paired upstream depths to bias direction and spreading and added entrainment. The central jet fans out and the narrow east jet retains its bright core. Central load is heavy.
132. Delta eye and enlargement, braid detail and second 71. Empty approach, missing foreground scale and no emergent gravel. Added a blunt depositional head with a tapered submerged tail shared by profile and water. The approach now passes the shoal, exposing severe stair steps at grazing angles.
133. Enlarged delta eye, approach and spit eye. Stair steps, a wooded gravel bar and abrupt shoal bounds. Companded bank height before storage, decoded both ray paths, faded the shoal bounds and separated low aggregate from trees. The island reads as gravel. Horizontal strips remain at the tip.
134. Enlarged gravel nose and 71 s flyover. Banding, dark vegetation shading on low gravel and projection stretch. Tightened the first-hit opacity ramp and used the intersected material earlier in the approach. Horizontal steps receded, long wash marks remain at oblique angles.
135. Spit eyes at 9 and 9.033 s with skyline enlargement and rocky shore. Pointed crowns, missing tree shoulders and distant foam speckle. Projected neighbouring canopy heights onto each bearing and filtered drainage with distance. Crowns are rounder and breakers retain the rock pattern. Some trees still group into mounds.

Final WebGL 2 frames at 1280 × 720 covered salt, bend and tidal surveys plus delta and spit eyes. Software WebGPU rendered the same five views at 320 × 180. All 450 tests passed. High SwiftShader WebGL 2 at 640 × 360, median of six synchronous draws after two warm-ups with a one-pixel readback at 60 Hz simulation steps, measured 445 ms for the spit survey, 665 ms for the marsh eye, 1289 ms for the delta survey, 1462 ms for the bend survey and 1007 ms for the salt survey. The latter three were slower than earlier fixed-view measurements. No hardware timing. The low gravel tip remains too smooth, distant ridges lack a matching reflection and the brightest salt still loses detail.

## Review of grazing views and bank materials

Fresh surveys and enlarged two-metre horizons for all five places at 14 s. Cut the delta eye first. A smooth brown causeway dominates the otherwise open channel and loses the detail visible on the aerial bars.

1. The delta shoal has a straight axis and flat top.
2. Exposed gravel lacks individual clasts, shade and wet sorting.
3. Water runs past both sides of the shoal with no visible separation.
4. Far ridges are missing from reflections.
5. The same thin cloud streaks fill every eye view.
6. Both arms of the old bend terminate in smooth arcs.
7. Narrow point bars disappear under woodland.
8. The central tidal jet is too opaque and bulbous.
9. Bright playa edges lose structure.
10. The wake fades into a single line at reduced resolution.

136. Delta eye enlargement and detail. Rigid plan, plateau top and continuous toe. Curved the deposit, cut a diagonal chute and varied crest height by station. Water now separates the toe from the bar head, but both surfaces still look smooth.
137. Delta eye with enlarged toe and 71 s flyover. Smooth material, missing contact shadows and uniform wet colour. Added channel-oriented clasts with lit faces, wet sorting and filtered shadow coverage. Texture survives projection but the flyover reveals rows of stones.
138. Enlarged flyover and delta eye. Clasts in rows, unchanged roughness across the bar and no mixing in the lee. Warped and staggered clast runs, varied stone cover and transported fines along two converging shear layers. Rows recede, the lee is clearest from the approach.
139. Salt eye, enlarged horizon and second 79. Empty far reflection, abrupt sky strip and mismatched relief. Shared the three terrain ranges with the reflected ray, subtracting distance to the bounce and broadening coverage. Muted ochre now falls below the distant divide, with low contrast in haze.
140. Spit, marsh, bend and salt eyes with enlarged cloud base. Identical wisps, flat highlights and separate sky reflection. Combined three cloud heights along both paths and varied cover over the dry basin. Stronger undersides separate from upper light. A little foreshortening remains near the horizon.
141. Bend survey, enlarged cutoff and shore. Rounded plug ends, trees on recent deposits and mismatched canopy rules. Added shallow peat infill and shared flood age and root establishment between profile and ground passes. Arms taper behind isolated pools. A sharp line of trees survives at the back of the inner bar.
142. Marsh survey, enlarged outflow and central fork. Opaque plume centre, round end and smooth lee. Diluted suspended load with spread and cut a cross-current filament into the flank. The middle outflow curls and separates. Also varied the woodland colonisation front by grove.
143. Spit and salt surveys, enlarged boat, mole and mineral shelf. A disappearing wedge, thin prop wash and clipped salt highlights. Integrated unresolved wave coverage and wash width, compressed bright mineral faces together. The slower boat keeps a faint fan and bright crust retains colour.

All 450 tests passed. WebGL 2 at 1280 × 720 covered spit, marsh and bend surveys plus delta and salt eyes. Three delta eye frames at 60 Hz simulation steps from 14 s showed stable gravel in the cropped strip. Some individual stones still look stretched. Software WebGPU rendered all five places at 320 × 180. High SwiftShader WebGL 2 medians of six synchronous draws after two warm-ups at 640 × 360 with one pixel readback were 906 ms for the spit survey, 1167 ms for the tidal eye, 1296 ms for the delta survey, 1409 ms for the bend survey and 1263 ms for the salt survey. Spit and tidal times rose substantially from the previous run. Hardware timing remains unknown.

## Review of waterline composition

Fresh surveys, eyes and enlarged crops at 21 s for every place. The bend eye would be cut. From midstream the distinctive outer bank and migrating forest collapse to a thin stripe. Local overhead frames at 160 m revealed better lines along the existing shores.

1. The bend eye misses the eroding bank.
2. Tree canopies merge into banks with no bank face or exposed roots.
3. The marsh eye misses the branching creek junction.
4. Rushes appear as solid masses without stems or shaded water.
5. The salt eye barely shows the wet crust.
6. Salt shore profiles use generic earth at the waterline.
7. Gravel clasts elongate in grazing views.
8. The harbour mole disappears behind the eye camera.
9. The low mole has no readable cap or light against the water.
10. The five descents converge to similar horizon heights.

144. Bend eye and enlarged left bank, flight at 77 and 88 s. Distant shoreline, no foreground and a flat river corridor. Moved the final anchor upstream along the outside bank and turned down the reach. The sweep of the channel reads earlier but treetops stretch into slopes.
145. Bend eye and approach with bank crop. Sloping canopy colour, no visible wet toe and indistinct root layer. Sampled layered silt, wet toe and root fissures by intersection height and shoreline station. Vegetation separates from earth. Some roots shear diagonally on the steepest face.
146. Marsh eye, enlarged fork and flight at 73 and 87 s. Flat distant line, hidden channel junction and no parallax. Brought the eye west and turned toward the tributary mouth. An island now divides both branches on approach. Near reeds resemble blunt blocks.
147. Tidal eye, enlarged island and two approach heights. Boxy clumps, opaque tips and brown faces. Varied skyline height, darkened basal leaves and filtered gaps by stem height and projected size. Clumps separate at the junction, some stretch persists over the closest ledge.
148. Salt eye enlargement and seconds 74 and 87. Featureless deep green foreground, hidden crust and identical horizon placement. Steered along the west terrace and varied final pitch by shoreline type. Submerged fractures are visible, with an overly straight dark streak and terraced blocks at the wet edge.
149. Salt eye crop and approach at 79 s. Earth-coloured shore, stair-stepped slabs and long submerged stripe. Used terrace height for near profiles, shaded gypsum above the wet seam and interrupted shallow drainage by local runoff. The pale cap now reaches the water with a dark toe. Fine slab edges still soften.
150. Delta eye enlargement and 71 s flyover. Elongated stones, harsh specular dots and varying apparent scale. Estimated the pixel span from ray and bank slopes and integrated clasts along its long axis. Individual highlights soften without losing the close deposit. Distant stones merge into tone.
151. Spit eye and enlarged pier end, flight at 65 and 77 s. Hidden mole, no landmark for swell and remote trees only. Shifted the final approach offshore and turned north toward the existing harbour. The mole frames the left side with diffracted swell in front. It lacks a recognisable cap and beacon.
152. Harbour eye crop, flight at 69 and 77 s. Unmarked wall, missing cap and missing vertical landmark. Raised the central deck above armoured slopes and intersected the narrow shaft independently of the radial samples. The marker is readable, but has little surface detail and no reflected colour.
153. Eye enlargement at 21 and 21.05 s and flight at 74 s. Unbroken paint, blank lens and absent reflection. Shared cap, weathering and lamp shading between both rays and tested the beacon framing through turnaround. A broken red return follows the swell. The shaft remains an analytical approximation.

Verification after 153. All 451 tests passed. Compared all five eyes at 1280 × 720 in software WebGL 2 and 320 × 180 in software WebGPU. Three enlarged harbour crops at 60 Hz simulation steps from second 21 showed a stable shaft and moving reflected fragments. High SwiftShader WebGL 2 at 640 × 360 took 2402, 1336, 2258, 1361 and 1806 ms in place order, medians of six synchronous eye draws after two warm-ups with one pixel readback. This is a fixed-eye measurement with cached bank profiles. The previous mixed survey and eye run is not directly comparable. Hardware throughput remains unknown. Some projected vegetation stretches at grazing angles and distant mineral relief softens.
