# Seasonal ice render log

Chromium software WebGL 2. Each pass records the view, three observations and the effect of the change.

1. Lake overhead, 448 px. Missing gas, absent clouds and uniform colour. First slab graph rendered only the base. Replaced unscoped TSL assignments with chained expressions for the next pass.
2. Lake, grazing and vessel, 448 px. Gas and cloud layers now visible. Oversized rings, milky depth and small scattered cloud knots prompted sparser vents, lower sky radiance and longer cloud wavelengths.
3. Lake, 576 px. Darker depth held, but no surface scores, no vertical fractures and flat illumination. Added curved blade paths, ray intersections with healed planes and a low solar reflection.
4. Overhead and eye level, 544 px. Sun readable. Ruler-straight veils, sparse land context and abrupt horizon. Varied fracture offsets and scatter, added seeded ground and cover fields. Horizon remains open.
5. Four views at 416 px. Vessel had a circular void, uniform row length and metallic cores. Offset the fan, broke up nucleation and shifted energy to transmission. First terrain fields confirmed the need for less regular shores.
6. Vessel, 608 px. Strong pinwheel focus, bright crowding near the source and little cross-grain growth. Moved the focus out of frame, thinned the needles and turned a lower growth sector.
7. Vessel 1280 × 720, enlarged centre. Large round lenses, heavy needles and smooth substrate stood out. Reduced radii and widths, developed finer sediment and plant debris for the puddle.
8. Puddle 576 px intact and stepped. Broad embossed bands, identical radial splits and a blurred central hole. Narrowed terrace highlights, varied angular spacing and sharpened the break. Added irregular shoreline displacement to both aerial beds.
9. Aerial, brash and broken puddle, 512 px light. Same basin shape, smoky edges and parallel brash waves. Split the terrain seeds, sharpened the shelf, tapered the lead and added shore fragments. The new puddle rim shows needle structure.
10. Both basins, 640 px. Diamond grid at the shore, constant-width wake and stiff symmetry. Replaced regularly spaced blocks with jittered Voronoi facets, offset the stream and split wisps off the main drift.
11. Aerial and brash 1280 × 720, enlarged floe crop. Facets now irregular. Weak salt fringe, uniform floe interiors and fine unbroken ribbons. Added rim scatter and grit breakup. Built low sun and distant ridge for eye-level review.
12. Two 3-frame lateral strips at 480 px. Layers tracked the translation, but the ridge repeated, glare was too smooth and snow too sparse. Used spectral relief at four scales, lowered the eye and increased surface slope and drift coverage.
13. Lake pair at 1280 × 720, enlarged gas crop. Less repetitive horizon and clearer highlight. Clouds evenly distributed, rims bright, puddle missing underside reflection. Added a correlated cloud envelope, reduced rim energy and sampled trapped air below the shelf.
14. Lake 576 and stepped puddle 1280 × 720. Overfull cloud cores, radial symmetry and instant failure. Narrowed the cloud envelope, staggered opening edges and drove damage with a cached load response and animation clock.
15. Light lake at both age endpoints, stepped light puddle. Readable age difference, but petal-shaped hole, flat water and expensive link updates during dragging. Intersected two convex openings, retained water grain and moved URL updates to change events.
16. Puddle, light vessel and lake at 640 px. Convex cut lacked loose pieces, light needles looked faint, lake gas used spare channels. Retained a shard in the opening, widened subpixel needles and packed two-channel gas textures. Moved substrate baking into the shared material.
17. Light lake, stepped puddle and vessel at 512 px. Needle contrast recovered, but the shard was hard to see, young terraces too blue and frost lacked fine pores. Shifted the loose plate, darkened young shelves and used grain porosity to break up hoar.
18. Six 1280 × 720 views, lateral lake strip and break crop. Gas displacement held up. Catchment still soft, brash too isolated, fragment lacked relative motion. Added lit scarps, a second stranded ice tongue and a displaced fragment with an opening boundary.

Pass 18 check at 768 px. Both shores have a darker relief edge and the retained shard reads separately in the enlarged break. The long green wake remains fine. WebGL 2 and software WebGPU exercise the same node material. Shore and broken-shelf relief are still planar approximations.

## Portfolio review

Fresh 416 px frames at the standard framing, low sight line and macro distance for lake, puddle, vessel and both basin states. Cut the puddle first. Its even moulded outline, machined grooves and flat soil fail together at the very scale that should establish how thin the shelf is.

Ranked problems across the set

1. Banks and shelves lose their silhouette at grazing incidence.
2. Smooth closed puddle rings give no sense of successive drainage.
3. The white rim has the same width everywhere and little contact with the mud.
4. Debris feels stamped on top and provides little scale.
5. The impact opens like a pair of cookie cutters.
6. Vessel ice extends to the horizon with no containing wall.
7. Needle rows form a single dotted starburst.
8. The green basin has featureless water and concentric streaks.
9. The lead has hard pixel stairs and the white sheet lacks pressure structure.
10. The close lake has equally lit rings and scratches with little directional scattering.
19. Low puddle and basin, enlarged puddle. Flat soil, absent banks and a stretched horizon prompted vertex displacement on a finite mesh. The first basin had vertical cliffs. Grading the shore into the catchment restored a sloped silhouette.
20. Puddle 512 px, overhead, low and close. Even bands, centred depression and missing substrate prompted a sloping drainage profile with discrete height steps. Mud shows through at the low end. The arcs are still too continuous.
21. Puddle at 640 px and light at 416. Sterile soil, uniform frost and unbroken highlights led to submerged leaves, irregular sediment intrusion and patchy lobes of frost. First leaves overwhelmed the surface. Thinned and varied them after the close crop.
22. Puddle impact at 0.53 and 1 second, then low. Fixed opening, flat centre and unrelated spokes gave way to a seeded hinge field shared by vertices and shading. Fragments now tip below adjacent ice, though still connected by the mesh.
23. Vessel at 512 px and low at 416. Unbounded film, absent shadow and no rim reflection prompted a raised lip with transmitted edge light. A rectangular grid scalloped the lip, so switched to a polar mesh. The silhouette is now continuous.
24. Vessel overhead and close at 640, light at 480. Pinwheel growth, dotted needles and empty gaps led to three fronts, asymmetric lens walls and interstitial round gas. The first long needles clipped to white. Shortening a subset restored separation.
25. Brash 512 px low, close and overhead, then 640 high. Parallel tracks, dead water and uniform packing prompted a fork around the headland, crosswind noise and Fresnel on water. Increased ice concentration after the dim first pass. The fork reads clearly but remains smooth.
26. Aerial 512 px and enlarged lead, then 416 px. Stepped margins, featureless white cover and lack of compression prompted footprint-aware shore coverage, a lifted seam and scoured crust. The first fork cut across the entire shelf. Tapered it into the ice.
27. Lake 640 px close and overhead, grazing 512, then another 512 close pair. Rotating highlights, constant blade pressure and equally bright deep gas led to sheet-space lighting, depth loss and scored edges. The initial paired strokes looked like rails. Narrower spacing and tighter turns read as skates.
28. All six framings at 1280 × 720, light puddle and basin at 512, then four software WebGPU low angles at 480. Flat terrace lighting, featureless steep banks and missing low-angle context prompted height-derived normals, directional grade lighting and shared sky views. Banks now occlude the sheet. Close foreground dirt still lacks detail.

29. Puddle low at 640 px and four cropped impact frames at 0.39, 0.46, 0.63 and 0.80 seconds. Blurry bank, dry contact and simultaneous crack opening led to millimetre grain, damp low soil and separate split and release clocks. Cracks now grow before the hinged fragments sink. The sectors still meet too neatly and the close foreground remains coarse.

### Timing check

Chromium software WebGL 2, lake overhead at 1280 × 720, small lateral camera steps. Each sample includes rendering and a synchronous one-pixel readback. Discarded the first sample. With the test suite also running, the median was 1,045.5 ms high and 1,167.5 ms light. After the suite finished the six high samples were 2106, 1864, 866, 1617, 1073 and 970 ms (median 1345). Light gave 703, 596, 564, 643, 603 and 1128 ms (median 623). These are noisy CPU timings. The 1440p hardware target remains unverified.

## Third review

Fresh low and enlarged views of all four fields including both basins, 400 px. Cut the green basin first. The central line resembles a cable, the surrounding water gives no scale, and the distant fringe has no weight.

1. Brash consists of two clean arcs with little variation in density or width.
2. Rafted fragments vanish at low angles and have no stacked edges.
3. The dark lead is a uniform incision through an almost featureless sheet.
4. The puddle bank looks bare and polygonal at eye height.
5. The shelf has smooth machined grooves instead of broken hollow edges.
6. All failure seams intersect at one mathematical point.
7. Needle fields end in a few abrupt straight boundaries.
8. The vessel rim lacks reflected depth and contact shadows.
9. Lake clouds have the same popcorn texture at each depth.
10. The reflected horizon is unrelated to the distant treeline.
30. Brash 512 px overhead and enlarged. The clean fork, thin windrow and uniform fringe led to two separate transverse flow coordinates with varying width. The main band widened, but the thin branch still needs individual fragments.
31. Green basin overhead and close, white basin low. Small ice had no volume, no dark faces and no overlap. Added indexed wedges sampling the displaced surface. The first scatter looked like white dots. Grouping and shading them by local density produced darker broken rafts.
32. White basin 640 px overhead and enlarged, 416 low. Uniform margins, flat crust and disconnected fork prompted a pressure lip, lee shadow and crossing wind streaks. The initial lip outlined the fork too strongly. Confined it to the main rupture and checked the light view.
33. Puddle overhead and low twice. Bare horizon, flat gravel and missing grass led to a second use for the relief mesh. The first blades sprawled across the frame. Shortened them and anchored each clump at its root. The low shoreline now has a broken silhouette.
34. High puddle 576 px overhead and enlarged. Uniform rim spacing, embossed arcs and continuous grey shelves led to dual lips around air pockets, higher frequency shore erosion and directional edge crystals. The white margin is more irregular and the bottom shows through the holes.
35. Puddle at 0.39, 0.55, 0.65 and 1 second. A radial star, identical hinges and no crushed centre prompted a cellular fracture field with supported outer plates. Seams now branch and the middle sinks first. The break still uses a connected grid.
36. Vessel overhead, enlarged and low. Abrupt growth boundaries, clipped rows and a flat white rim prompted short deflected bubbles at contact, a curved reflective lip and a wet contact line. Round gas now separates the three fronts. The rim still looks clean at eye level.
37. High lake 576 px top and close, light low at 480. Isolated round knots, even exposure and little layering led to a shared warped front with depth-specific striations and differential extinction. Dark windows now separate shallow wisps from deeper banks.
38. Grazing 640 px and enlarged lake 480. Plain reflection band, detached skyline and weak low sun prompted a single radiance function with a rougher reflected disc. Both sides of the horizon now show corresponding wooded shapes.
39. Puddle low at 512, intact and broken at 1280 × 720. Floating roots, an empty patch near the camera and foreground occlusion led to sampling the actual host triangle under every tuft and moving the low view over the shelf. Grass now tracks the slope without a camera exclusion zone. The nearest leaf is soft and the bank remains steep.

### Third review checks

All fields rendered again at 1280 × 720, with a three-frame grazing strip and a separate software WebGPU low-angle check of each preset. The green basin still has an overly regular arc. The hinged break uses a continuous displaced mesh.

Lake overhead in Chromium software WebGL 2 at 1280 × 720 after the full test process finished. A small lateral camera step, render and synchronous one-pixel readback per sample. Dropped the first frame of each run (3387 and 1812 ms). High took 1287, 1387, 1781, 1049, 1461 and 1361 ms, median 1374 ms. Light took 884, 563, 766, 1841, 1568 and 1051 ms, median 967.5 ms. Six samples show substantial variation. No hardware throughput estimate.

## Fourth review

Fresh 384 px low and enlarged views of every field, including both basins. Cut the green lake. The smooth central line, dark discs and featureless water make it hard to judge the size or motion of the ice.

1. The green lake still has two geometric arcs with no fine streamlines.
2. Rafts look like dark tokens against the brighter water.
3. The puddle opening is painted on a grid, with no free edges between pieces.
4. Submerged fragments lose their depth cues when the opening darkens.
5. The mud wall is an abrupt step with a stretched white vertical edge.
6. The white basin has a straight black incision without thin shelves along it.
7. Needle growth forms a set of hard isolated dashes.
8. The vessel wall is an unbroken grey ribbon at low angles.
9. Cloud banks give way to isolated white specks without a fine transitional layer.
10. The healed planes are broad grey stripes when enlarged.
### Render passes

40. Brash 512 px overhead and enlarged, then two 480 px checks. Replaced smooth arcs, uniform deposition and a rigid fork with current-driven particle trails. The first seven sources made parallel stripes. Grouped the sources and increased shear until the secondary train separated from the main drift.
41. Low and close brash at 512, overhead at 480. Flat black faces, identical silhouettes and no grazing reflection prompted triangulated caps, sunward edges and sky reflection. The visible faces now separate at low angles, although some remain grey.
42. Puddle at 0.44, 0.59 and 1 second. A dark painted opening, shared vertices and invisible edges led to clipping ten separate solids against the fracture sites. Outer pieces remain visible over the depressed water. Their tops still read too uniformly.
43. Puddle top, low and close at 0.62, 0.76 and 1 second. Flat faces, bright submerged edges and a high crown prompted facet-dependent reflection, depth extinction and a shorter pitch. The plates settle lower and the bottom refracts at independent angles.
44. Low and overhead puddle 512 px. Vertical white wall, dry soil and repeating crystal band led to grading the soil separately from coverage, darkening the saturated fringe and varying crystal scales. Low view now shows a sloping dark bank.
45. Basin top, macro and a new 1.65 m sight line over both lakes. The long incision, missing local waves and excessive vertical scale prompted a refrozen ledge and separate freeboard mapping. The first true eye view had metre-high spikes. Lowered the entire raft layer and added world-scale wavelets. Vertical faces still look metallic.
46. White lead at eye level twice and brash low. Metallic stripes, square keels and level caps prompted facet-specific scatter and tapered skirts. The edge no longer reflects the sun like water. Very near pieces still have polygonal outlines.
47. Vessel high top and enlarged, light low. Straight needles, empty tails and a plain wall led to curved cross sections, small trailing bubbles and a frosted wet line. The bright rows now break into separate lenses near the growth front.
48. Lake high at 576 px top and close, three low moving frames at 400. Isolated white specks, broad grey veils and constant crack exposure led to tenuous cloud margins and scattering along the actual ray intersection. The enlarged view shows fine branching texture and the layers move separately.
49. Six 720p views, stepped puddle and four WebGPU low angles. An empty draw warning, missing integration instructions and absent drift regression coverage prompted hiding the inactive plate mesh, documenting ownership and testing the particle paths. WebGPU rerender showed the broken shelf without an empty draw warning.
50. Light low at 0.75 seconds and enlarged at 1 second. Fine vertical teeth, a bright waterline and undersampled drops prompted filtered vertex displacement and immersion by world height. The background spikes receded. Coarse steps remain around the opening on light.
51. Impact macro at 0.62 and 1 second, low at 0.75. Adjacent plates merged visually, rims vanished and the sides overwhelmed the tops. Split each top around its seed and shaded a narrow crushed perimeter. Separate chips remain visible even as they overlap.

### Fourth review checks

The full run passed 448 tests. Seven focused tests passed again after the last plate edits. Chromium rendered all four fields in software WebGL 2 and software WebGPU. The final broken shelf was checked again in WebGPU.

Timed the overhead lake at 1280 × 720 with a small camera translation and a synchronous one-pixel readback per frame. A first light run overlapped WebGPU checks, so both modes were measured again after other work stopped. Discarded the first sample in each mode (6934 and 3804 ms). High took 1579, 1381, 1393, 1146, 1569 and 1491 ms, median 1442 ms. Light took 1440, 829, 969, 595, 646 and 736 ms, median 782.5 ms. Software results include synchronization and cannot validate the hardware budget.

## Fifth review

Fresh 400 px frames of all fields at low and enlarged angles, including the two 1.65 m basin cameras. Cut the basin study first. At water height the scene loses its sense of scale because hill reflections are missing, raft edges hover and the near water repeats.

1. The hills fail to interrupt reflected sky and sun.
2. Rafts lack waterline contact and have long straight edges.
3. Identical directional ripples extend across ice and open water.
4. Green water goes blank between the drift and the banks.
5. The white basin reads as an even frosted sheet up to the lead.
6. The puddle terraces still resemble grooves moulded into a single surface.
7. Leaves become blurry colour patches near the camera.
8. The vessel has the same distant landscape lighting as a lake, with no backlit surround.
9. Gas columns look like evenly spaced rings viewed from above.
10. Snow and hoar appear as isolated white knots without trailing grains.

### Render passes
52. Shore views of both basins at 480 px. Missing hill silhouettes, uninterrupted glare and hovering ice. Traced reflected rays against the terrain atlas. The hills now interrupt the glare, though light mode steps across their reflection and the floes still float high.
53. White basin at 1.65 m, 512 px. Floating keels, pale bases and square corners. Interpolated host triangle heights at raft centres, extended submerged sides and darkened the waterline. The nearest slab meets the water but still has angular corners.
54. Green shore 480 px and overhead 512 px. Parallel waves, rippled ice and flat open water. Crossed two wind directions with spatial gusts and damped the normal under accumulating ice. The near field varies laterally, but the centre from above remains empty.
55. Green basin overall and close at 512 px, then 480 px. Empty centre, single source and abrupt drift tails. Released a second family of parcels with distance decay. The first stream vanished on reduction. Stronger input now crosses the lake, though the streams still run quite parallel.
56. White basin 512 px and centre enlargement. Uniform pack, weak pressure lip and absent lee drifts. Coupled local scour and deposition to bed colour and relief. A fan of snow is visible beside the fork, though the lead retains a dark parallel halo.
57. Puddle 560 px before and after impact, 432 px grazing. Continuous dark grooves, even depth and flat air return. Bounded cavities by mud tongues with separate height, transmission and inner shadow. The shelf now swells and narrows, but the impact opening steps at this scale.
58. Puddle 576 px close and 480 px low and close. Blurred debris, absent midrib and sawtooth lobes. Added a curled analytic blade under the ice with a separate optical offset. Varied lobe spacing after the first render. The rib survives enlargement, but the leaf remains fairly flat.
59. Vessel 512 px overhead and enlarged, low at 480 and 432 px. Distant ridge, solar hotspot and disconnected rim lighting. Used a broad window and worktop return for background, metal and ice. Reduced exposure after the first low frame clipped. Rows now remain visible under the window.
60. Clear lake 512 px close and 432 px overall. Isolated rings, constant disc proportions and vertical stacks. Added shrinking bursts with slanted centres and smaller satellite discs. Clusters survive reduction, though the largest rims remain quite round.
61. Lake at the first skin and 85 percent, overall and enlarged to 480 px, plus three consecutive 320 px grazing frames. Isolated hoar, blunt snow boundaries and absent leeward grains. Sampled upwind snow supply and deposited narrow grain streaks. Old ice gains ragged tails, while young ice remains transparent. Some snow still clumps too evenly.
62. White shore 400 px and 1280 × 720 basin frames with enlarged brash. Potential edge height jumps, visible steps in reflected terrain and angular raft faces. Clamped host interpolation to the same edge texels as the GPU. A synthetic shore with opposite banks at different elevations failed before and passed after the change. Centre framing remains stable. Grazing reflection steps persist.

### Fifth review checks

Judged high WebGL 2 at 1280 × 720 for the lake, vessel, both basins and the puddle before and after the step. Inspected enlarged leaf, gas, needle and brash crops. Inspected all four light presets at low angles in software WebGPU. The basin remains the weakest at shore height. Reflected terrain has stepped contours, individual rafts are blocky and the green currents are too parallel. The puddle opening needs a finer boundary.

The full suite passed 448 tests. The final focused run passed eight including the new boundary regression. No hardware frame rate or production build was verified.

After the suite and WebGPU checks finished, timed Chromium SwiftShader WebGL 2 at 1280 × 720 with small lateral camera steps and a synchronous one-pixel readback. Values in milliseconds.

| View | Discarded first draw | Six subsequent draws | Median |
| --- | --- | --- | --- |
| Lake high | 6273 | 1964, 1195, 1897, 1525, 1461, 1087 | 1493 |
| Lake light | 3116 | 1007, 1222, 1421, 1410, 926, 938 | 1114.5 |
| White basin shore light | 2627 | 1414, 1501, 1521, 1685, 1450, 1948 | 1511 |

Both lake medians were slower than the previous run, particularly light. These short software samples include synchronization and are insufficient to attribute that difference to shader cost alone.

## Sixth review

Reviewed all six starting views including enlarged lake and vessel frames. Priorities are slab thickness, edge detail in the puddle and a legible vessel. Withdraw the two basin views from the example. Their indistinct banks, broad drift bands and inconsistent fragment scale undermine the other views. Keep the public basin API compatible.

### Render passes

63. Lake 424 and 480 px close, three 384 px orbit frames. Shallow perspective, thin crack traces and overlapping gas discs. Spread the gas planes through 95 percent of the thickness and solve for finite wall depth along each refracted ray. The first walls resembled tape. Interrupted the lower edges with variable healing depth. Their projected widths now change with view.
64. Lake 480 px overhead, enlarged, grazing and near surface. Flat snow, absent silhouettes and subpixel flicker. Built raised, ridged petals from the drift field and enabled multisampling on high. Their tips now break the reflection. The smallest ones remain bright specks at distance.
65. Lake overall and close 448 px, grazing 400 px. Missing shallow scores, featureless sky return and inaccessible motion parallax. Scored the top normal in wind coordinates, reflected broad cloud cover and exposed a drag gesture that resets on release. Long highlights now cross the deeper walls. Some foreground scores are too parallel.
66. Puddle 544 to 448 px, overhead and inner bank macro. Saturated cutout, absent side faces and weak contact shadows. Bounded the inverted narrow shelf ramp, combined overlapping cavities once, baked directional bevel light and seated a tilted chip with side faces on the grid. The lower edge now reveals thickness. Its contour is still angular.
67. Puddle 480 px overall and leaf macro, then 432 px. Occluded veins, snow over the blade and no clear ice boundary. Rejected gas and snow around the curled leaf and scattered light along the outer contour. The first halo was too dark. Restoring bed transmission revealed the terrace through it.
68. Puddle overview and bank macro 512 and 448 px. Foggy border, no directional crystals and a continuous white band. Oriented raised fans by the local wet contour gradient. The first rim was overgrown. Tied growth density to moisture and shortened the tips. Gaps now reveal the underlying mud.
69. Puddle 480 px bank and overview, 400 px low and stepped. Dry crumbs, abrupt ice to soil transition and bright needles on new ice. Deposited rime on grain peaks and gravel crests and linked needle light to age. Separate flecks now cross the mud. The low tier still aliases some narrow tips. Added a raised hoar geometry regression.
70. Vessel 512 px overall, close and tip detail, then 432 px. Uniform hairs, blunt ends and missing side arms. Varied shaft width along the growth front and forked longer needles into alternating, shortening arms. Kept the narrowest arms above a minimum footprint after enlargement showed broken lines. Some remain granular.
71. Vessel 464 px overview, close and enlarged tips. Unbroken bed shading, floating bright strokes and missing transmitted detail. Reconstructed inclusion slopes from neighbouring optical depths and displaced a brushed substrate with a depth dependent lever arm. Dark and bright sides now separate over the reflected window. The smallest branches still disappear at overview scale.
72. Vessel 512 px light and 560 px high with macro. Missing silhouette, cropped rim and no ground contact. Folded outer radial rings into a rolled rim, downward wall and support plane. Framed the pan at an oblique angle. It now reads as a vessel. The wood is too uniform and the foot is close to the lower frame.
73. Vessel high 576 px and light 416 px inspection view. Straight grain, cramped lower edge and hard to see branches. Bent the wood around a knot, broke up seams and lowered the aim. The whole pan now fits with a contact shadow. A dedicated inspection link restores the enlarged growth detail.
74. Both retired routes and vessel at 640 × 360. Indistinct banks, broad brash lanes and inconsistent floe scale. Removed the two basin cameras and navigation entries. Verified four visible links, fallback to Lake, drag and release, and the vessel inspection link. The basin module stays available to existing callers.
75. Lake 720p three frame orbit and grazing, 640 px recheck and both age endpoints at 416 px. Broad double bands, uniform scratches and interference with translucent walls. Modulated a finer groove field with the wider scour envelope. Surface lines narrowed and the walls remain legible through camera motion. Young puddle still shows a full size chip.
76. Puddle 416 px at first skin, mature lip and direct impact. Premature raised chip, full highlight on young ice and overlap with impact pieces. Distinguished the fixed anchor from free plates, submerged it at low age and dropped it with the fracture. The chip clears the opening on impact. The light opening still steps around its perimeter.

### Sixth review checks

Inspected the four retained views at 1280 × 720 in software WebGL 2, including three lake camera positions, a stepped puddle and the vessel detail. Rechecked the final four light presets on Chromium software WebGPU. The focused run passed nine tests. A full run overlapping software renders exceeded the unrelated beach warm start limit (12663 ms against 9000 ms). Reran the full suite in isolation with the original limit. All 450 tests passed.

Timed seven lake draws per tier in Chromium SwiftShader WebGL 2 at 1280 × 720, with lateral camera motion and synchronous single pixel readback. Excluded the first sample in each tier.

| Tier | First draw (ms) | Remaining draws (ms) | Median (ms) |
| --- | --- | --- | --- |
| High | 8845 | 3471, 2986, 2701, 2704, 3116, 2336 | 2845 |
| Light | 5326 | 1588, 1382, 1176, 1663, 1135, 1301 | 1341.5 |

Software costs rose in both tiers. High now includes multisampling as well as added geometry and shader work. These are synchronized draw times, excluding setup. The current hardware budget is unverified.

## Seventh review

Reviewed the four page views again at low angles and in close detail, including a stepped puddle and the vessel overview. Withhold Grazing from a portfolio selection first. The skyline flattens the distance and the reflected sky hides the depth cues that make the overhead view work.

1. The horizon forms a single jagged band with no gaps between trunks.
2. A blank sky and its broad reflection erase the middle distance.
3. Hoar petals appear detached from the surface at eye level.
4. Crack walls show through near bubbles and cloud fronts.
5. The impact opening has a stair step silhouette.
6. Broken plates share the same pale, clean edges around a dark centre.
7. Needle fans at the bank repeat the same comb shape.
8. The embedded leaf looks like a symmetrical cutout with a straight spine.
9. Needle branches break into dots in a vessel enlargement.
10. The vessel wall has a fixed highlight independent of the window.

### Render passes
77. Grazing and low puddle 384 to 480 px. Jagged silhouette, no depth separation and vertically stretched trunks below the horizon. Generated three cylindrical crown masks with separate haze levels and a shoreline. Branch gaps now survive in the reflection and the bank hides extended trunks.
78. Grazing 480 and 400 px, enlarged frost field and overhead lake. Empty sky, mirror washout and a vertical reflection seam. Projected cloud layers onto the sky dome, varied polish across the waterline and moved the angular wrap behind the camera. The open centre now retains depth and the seam cleared the fixed views.
79. Grazing and enlarged flowers 512 px. Detached tips, missing contact and flat snow lighting. Projected each blade along the low sun with a fading footprint linked to the colony growth threshold. Near crowns now have a visible base, though distant tips still sparkle.
80. High lake 400 px enlargement and three consecutive orbit positions. Uninterrupted walls, bleached gas cores and weak depth ordering. Reused the gas and cloud extinction of each layer in front of a wall intersection. Occlusion now follows the relative motion. Nearly parallel sight lines still thin the wall to a seam.
81. Light puddle 480 px overhead and enlarged after impact. Stepped perimeter, wide dark outline and visible grid facets. Separated the smoothed grid drop from the finer opening mask and resolved coverage across two mip levels. The outline follows the fracture instead of the host triangles. Small seams still show at plate tips.
82. Puddle 480 px during and after failure, then 448 px close. Empty water, uniform bright plate rims and no secondary fragments. Added persistent wedge geometry with deterministic drift and varied crushed edges. Reduced oversized chips after the first playback. The centre now has small floating fragments but their motion remains prescribed.
83. Puddle 448 px overview and enlarged bank. Seven identical arms, parallel tips and fixed growth heights. Changed the growth distribution and bifurcated some of the longer crystals. The bank now breaks into varied sprays with open spaces. Silhouettes remain fine enough to alias on light.
84. Embedded leaf 448 px macro and 400 px low. Straight stem, paired serrations and continuous veins. Curved the midrib, staggered the two leaf halves and darkened torn margins. The transmitted leaf has a distinct curve and broken outline. The surrounding halo still tapers sharply.
85. Vessel 480 px overview, enlargement and tip detail. Dotted arms, clipped bends and vanishing tips. Integrated the transverse section across texel footprints and widened the bounding box of curved needles. Fine arms connect to the shaft more reliably. Very small round bubbles remain pixelated under extreme magnification.
86. Vessel at 512 and 448 px from above and beside the rim. Locked highlight, flat side colour and exposed support edge. Reflected the viewing ray about the wall, extended the board and sampled the support grain at the ray intersection. The highlight travels with azimuth. Board seams still alias at the lowest angle.
87. Vessel 448 px from above and beside the rim. Dotted joints, flickering distant boards and doubled lines at seams. Filtered joint coverage with the unwrapped coordinate footprint. Distant seams fade smoothly. A sliver of the far edge can still show beyond the standard camera range. Added a skyline regression for seeded detail and open sky.
88. Reopened the 720p grazing crop after checking the other views. Even crown heights, equally dense silhouettes and identical trunk starts persisted. Added low rounded scrub in exposed stretches and varied trunk length and opacity. The 560 px recheck shows broken stands and intervening gaps. The distant layers still lack translational parallax.

### Seventh review checks

Inspected the four retained views at 1280 × 720 in Chromium software WebGL 2. Reviewed the cropped skyline again after the scrub pass, as well as an enlarged fracture opening, leaf and needle field. Rendered all four light views on software WebGPU. Ten focused tests and all 451 full suite tests passed.

Synchronized lake draws at 1280 × 720 on SwiftShader with lateral camera motion and a one pixel readback. Excluded the first sample in each series. Times in milliseconds exclude field generation.

| Revision | Tier | First | Six subsequent draws | Median |
| --- | --- | --- | --- | --- |
| Before scrub | High | 5403 | 2273, 2340, 2794, 2299, 3060, 3978 | 2567 |
| Before scrub | Light | 2862 | 1511, 2020, 1262, 1285, 1119, 2372 | 1398 |
| Final | High | 8783 | 2854, 2933, 3690, 4447, 3883, 2791 | 3311.5 |
| Final | Light | 2826 | 2028, 1454, 1749, 1651, 1256, 1539 | 1595 |

Both final medians were slower. The two runs differ substantially despite unchanged shader code between them. Hardware frame time remains unverified. Grazing has improved, but distant silhouettes still lack translation parallax. Impact fragments follow scripted motion and fine tips sparkle in light mode.

## Eighth review

Inspected all four fixed views from low angles and in detail at 368 to 400 px. Cut the puddle impact from a portfolio reel first. The intact terraces survive enlargement, but the dark opening and synchronised slabs make failure look staged.

1. Big plates rotate through a common centre instead of catching on outer support.
2. Broken pieces stop together and stay submerged even when unloaded.
3. Water inside the opening is a dark, featureless patch.
4. Terrace markings slide across moving shards.
5. The bank forms a straight wall behind the low puddle camera.
6. Tree bands stay locked together as the lake camera translates.
7. Lake discs have uniformly fuzzy, pale rims on enlargement.
8. The clear lake still has three continuous cuts crossing in a small area.
9. Vessel gas occupies too few texels, especially on light.
10. Vessel growth loses its direction change behind the broad rim glare.

### Render passes
89. Puddle 448 px enlarged and near water level. Centre pivots, hovering outer edges and identical inward motion. Located the furthest support of each clipped outer prism and rotated about that line. Perimeter contact improves while the core still disappears too abruptly.
90. Puddle 368 and 416 px, playback from 0.77 to 2 seconds. Instant stop, missing buoyancy and a sealed opening after recovery. Used damped heave with mass from thickness and support span. Separated the central pieces after the first playback. Plates settle at different rates with a visible gap. Contact remains approximate.
91. Low puddle 416 px at 0.74, 0.82 and 1.02 seconds. Black water, no moving reflection and unchanged bed. Two pressure pulses perturb the water normal and the transmitted mud sample. A short highlight now crosses the exposed water. Added a heave and reverse seek regression.
92. Puddle 416 px at 0.81, 1.02 and 2 seconds. Sliding terraces, regular bright outlines and drifting fracture grit. Stored original plane coordinates on rigid vertices and sampled the seam and terrace there during motion. The stripes remain on each plate through rebound. Surface micrograin still uses world coordinates.
93. Low puddle 480 px and 416 px bank and overview. Straight backdrop strip, sparse grass and abrupt scale change. Built bending ribbons on the displaced bank with independent seeded growth. The first low render still showed a gap. Extended soil shading under the crowns. The horizon now meets the grass but thin stems alias on light.
94. Three 448 px lateral grazing frames. Locked skyline layers, misplaced reflection paths and missing relative scale. Intersected the eye and reflected rays with stands at 32, 84 and 210 metres. Near crowns now slide faster than distant trees. Individual crowns are still silhouettes.
95. Lake 480 px overhead, enlarged and grazing. Uniform fuzzy edges, weak black centres and diffuse highlights. Scaled rim width by lens radius and concentrated the bright arc on the sunward edge. Large discs now have darker cores while small stacks remain visible. Distant rims still soften.
96. Lake 480 px overhead and enlarged, grazing 416 px. Three through cuts, crowded crossings and unbent younger cracks. Solved kinked planes at both ends of the ray and stopped the later fractures against the first. The main wall reads continuously with shorter joints. Some junctions soften under oblique projection.
97. Vessel 416 px light and tip macro, high close 480 px. Pixelated centres, jagged branches and wasted texture area outside the pan. Remapped gas generation and refraction gradients to the wetted interior with a small gutter. High retains finer branches at the same memory cost. Extreme light enlargements still resolve texels.
98. Vessel 512 px overall and enlarged, 400 px at film height. Circular glare, lost growth boundary and weak wall shadow. Projected the window onto the curved rim and focused the returning light on a shorter arc. The distant needle families separate more clearly. The bright near arc remains strong.
99. Compared 140 percent crops of the 720p impact at 0.81 and 1.25 seconds. Dark patches pierced both supported plates, obscured their terraces and appeared during rebound. Separated binary opening coverage from load weights before mip filtering. Both patches disappeared in the same frame. Added a coverage regression.

### Eighth review checks

Inspected all four views in software WebGL 2 at 1280 × 720, with additional crops of the lake, vessel and impact. Checked three lateral camera positions and multiple points through the break and recovery. The light views rendered on Chromium software WebGPU. The full suite passed 452 tests. The final focused run passed 11 tests.

Timed the overhead lake in Chromium SwiftShader WebGL 2 with lateral motion and a synchronous one pixel readback. Values in milliseconds exclude setup and the median omits the first draw.

| Tier | First | Six subsequent draws | Median |
| --- | --- | --- | --- |
| High | 8008 | 3806, 3429, 3927, 4322, 3562, 3597 | 3701.5 |
| Light | 5283 | 2233, 1590, 2099, 2017, 2367, 2002 | 2058 |

Both medians rose from the previous review. These software measurements cannot establish hardware cost. The opening still has polygonal sides, moving plates lack collision response, and close vessel shots on light still lose small branches.

## Ninth review

Fresh 368 to 400 px low views and enlargements of all four cameras, including the break at water level. Cut the puddle impact from the reel first. The terraces hold up intact. The exposed slabs look machined and the two inner pieces overlap adjacent plates during recovery.

1. Straight, square prism edges ignore the irregular fracture paths.
2. The core can rise through adjacent hinged pieces.
3. Thick white slab sides have no distinct wet and dry zones.
4. Spokes from the opening run at constant width without fine branching.
5. The buried leaf has an unbroken yellow spine and smooth brown tissue.
6. Hoar at grazing angles sparkles as isolated points.
7. Pale gas discs lose their dark cores against dense inclusions.
8. The lake cloud forms a broad diagonal stripe with little fine internal structure.
9. Vessel needle fronts merge into a uniform mat at the normal distance.
10. The vessel rim has a bright uninterrupted band at film height.

### Render passes
100. Puddle 448 px overhead and water level close. Straight polygon edges, square corners and mismatched crack outlines. Rebuilt caps and tapered walls from short segments following the displaced seam field. Bevel highlights now follow the broken edge. Core overlap is still visible.
101. Puddle 400 px at 0.81, 0.95 and 1.25 seconds and low angle. Overlapping cores, sideways escape and repeated contact poses. Projected clearance against adjacent plates when their heights overlap and reserved a central gap. The cores rebound nearer the centre. Added a seven time point regression. This is a lateral constraint, with no impulse transfer.
102. Low impact 448 px at two stages and 400 px enlargement. White sidewalls, dark submerged edges and no wet highlight. Shaded the facets by angle, depth and fluting with a narrow meniscus. Restored transmitted colour below water after the first look. Submerged corners remain fairly dark.
103. Puddle 512 px before and after rebound and enlarged. Constant width spokes, clean ends and no secondary cracks. Split the light scattering field along shorter oblique paths with diminishing width. Fine forks show through the terraces, although several disappear in the overview.
104. Puddle leaf macro 448 px and low 400 px. Continuous spine, flat tissue and uniform edge. Tapered the rib and opened decay pockets between secondary veins. Ice now transmits through holes in the blade. The light crop loses some fine fibres.
105. Three consecutive grazing frames plus flower detail at 400 px. Flickering points, hard shadow tips and excessive far contrast. Faded blade and shadow contributions back into the surface deposit using world and facet derivatives. Near petals survive while distant sparkle is reduced. Isolated tips still flicker on light.
106. High lake 480 px overall and enlarged. Pale cores, bright pore leakage and no disc shadows. Offset the gas coverage towards the incident light and attenuated nearby scattering on each plane. Dense gas now reads dark against the cloud. Shallower haze still partly masks deep columns.
107. Lake 480 px overview and close, grazing and three 400 px orbit frames. Diagonal haze, smooth density peaks and missing internal gaps. Carved channels along the folded gas fronts and accumulated pores along the borders. Broke up the first sharp edge. Relative motion now reveals gaps between layers. Light retains a stronger central streak.
108. Vessel overall and tip at 464 px, with a second seed sequence. Uniform fans, dense transitions and few clear spaces. Coupled lengths and gas supply across rows and tapered the growth near opposing fronts. The right fan separates clearly, though individual branches still look angular.
109. Vessel 448 and 464 px, overhead, oblique and film level. Uniform contact highlight, evenly bright wall and frost leaking outside in the first version. Pinned a broken wet line to the inner wall with angular deposits, varying stain height and reflected light. The exterior is clear again. A broad return remains on the film near the front.

### Ninth review checks

All four views rendered at 1280 × 720 on software WebGL 2 high and 480 × 270 on software WebGPU light. In the 720p crops the lake discs hold against the white fronts. The central pieces stay separated at 0.81 and 1.25 seconds. The radial breakup still reads too regularly for a portfolio shot. The vessel macro reveals strings of evenly spaced gas beads.

Synchronized 720p lake draws on SwiftShader with a small lateral camera step and one pixel readback, discarding the first of seven draws per profile. High took 2059, 2918, 2669, 3573, 4418 and 3503 ms (median 3210.5 ms). Light took 1624, 1980, 1940, 1941, 1891 and 1551 ms (median 1915.5 ms). The spread precludes a speedup claim. Hardware frame time remains unverified. All 453 tests passed.

## Tenth review

110. Puddle overview and close at 464 px. Broad bright tubes, thick black undercuts and a rounded basin lip. Reduced the height change on the upper skin, narrowed the sealing seam and sampled the air boundary at a shorter distance. The steps separate again. The innermost edge still looks smooth.
111. Lip macro before and after a load at 384 px. Floating polygon, disconnected underside and false stationary contact. Removed the isolated prism and its sink animation. Only the load now releases pieces along that shelf. The cleared area exposes a flat grey band.
112. Puddle 496 and 464 px, lip and leaf. Grey plate, regular cavity outline and missing contact islands. Coupled drainage to the silt field and broke the retreating boundary into sealed pockets. Reduced their contrast and stretched them along the bank after the first render. The pockets vary across the shelf, still soft under magnification.
113. Leaf and nearby seams, 448 px. Pointed halo, exposed stem and mechanical serrations. Joined the rounded tip distance to a narrow petiole channel and shaded its inner wall separately from the outer beads. Smoothed the first scalloped version. The ice now wraps the stem. The upper pocket is still wider than the lower one.
114. Puddle edge at 448 px light and 416 px high. Straight shafts, blunt splits and detached tips in profile. Added paired tapered branches with a separate random stream and interpolated their roots along the bent parent. High forms a feathered rim. Light loses thin arms at distance.
115. Grazing 624 px light and 576 px high plus enlarged orbit. Even spacing, identical spires and square plinths revealed between groves. Varied shelter, branch loss, crown tiers and lean. Rasterized a continuous bank independently from the trees. Open sky now cuts between grouped crowns without rectangular bases. Far layers still merge.
116. Grazing 560 px, motion and enlarged reflection. Hard treeline contact, smooth reflection and a streak on distant filtered facets. Placed a shallow mist band in world space and selected glitter with the solar half vector. Faded unresolved glints after the first look. The broad sun reflection now breaks into shorter highlights.
117. Lake and grazing 488–552 px on both tiers and lateral movement. Flat patches, invisible crests due to winding and long straight spikes in the first meshes. Reoriented the faces and split wind rows into tapered overlapping lobes with asymmetric cross sections and projected shadows. The snow interrupts the reflection and has a shaded side. Tiny lobes still merge into glints.
118. Lake flower macro at 512 px and overhead comparison. Small white spikes, identical blade profiles and bare edges. Grew folded arms at sixty degrees on the larger spines. Extended the geometry test to check roots and tips. Rosettes now separate in profile, but adjacent snow looks like jagged fins.
119. Overhead and near flower at 532 px light and 488 px high. Sawtooth edges, uniform faces and steep ridges. Replaced uncorrelated height jumps with two scales of curvature and separated granular reflectance from crystal shading. The folds now taper smoothly at the edges. Small crests still look sharp at light quality.
120. Lake light 480 px and three enlarged orbit frames. Drifting vents, unrelated disc orientations and sparse vertical columns. Added stationary gas vents with shared lens orientation and small changes in radius. Their projections now shear with the viewing ray. Three light layers make the spacing easier to see than desired.
121. Lake 480 px overhead, enlarged orbit and grazing 456 px. Painted white streak, equal apparent depth and missing self shade. Displaced the cloud intersections within each gas interval and sampled the sunward field for attenuation. Dark openings now show through the bulk in the orbit. Shaded snow faces look too dark against pale ice.
122. Grazing 488 px lateral pair and flower macro 456 px. Black lee edges, disappearing crests and clipped highlights. Separated packed snow coverage from thin blades, introduced sky fill and bounded cloud opacity. The leeward line stays bright against the grey ice. A few edges remain faceted in the macro.
123. Lake 488 px and enlarged opposing orbits. Constant seam brightness, weak tilt response and disconnected fibres. Evaluated the critical angle on tilted facets and weighted the return by direction and fibre density. The crossing brightens on one orbit and opens to dark water on the other. The brightest thin lips still alias.
124. High 720p lake and grazing, then overhead 600 px, flower macro and low 560 px. Long white strips, opaque edges and abrupt snow contacts. Weighted grain survival by wind scour and physical height above the ice. The skirts transmit the underlying ice while the crest survives. Some close folds still have angular ends.

### Tenth review checks

All four active views rendered at 1280 × 720 on software WebGL 2 high and 480 × 270 on software WebGPU light. Checked the lake and grazing again at 720p after the final snow adjustment. Crest edges blend into the ice, but some folds remain angular in close views. The intact puddle has thinner steps and no unsupported chip. The impact still forms a conspicuously regular ring and is the weakest shot. Vessel framing and ground are unchanged.

All 453 tests passed. Replaced the retired preset tests with coverage of persistent gas columns and crest shadow projection. The vent check samples a neighbourhood at 1024 px because a drifting disc can miss the nominal centre texel.

Final lake timing on SwiftShader WebGL 2 at 1280 × 720, with a small camera step and synchronous single pixel readback. Discarded the first draw in each sequence. High took 4045, 3263, 3892, 3824, 3575 and 4769 ms (median 3858 ms). Light took 1511, 1262, 1504, 1400, 1514 and 1653 ms (median 1507.5 ms). High includes multisampling. Hardware throughput and startup remain unverified.

## Finishing review

125. Puddle overview and bank macro 400 px. Unused module imports, needless contours over dry land and slow initial compilation. Loaded the seasonal entry directly and skipped dry shelf generation. The bank retains gravel and fern tips. The local harness drops from 42 to 17 requests for Lake, but cold software startup still exceeds six seconds.
126. Vessel light 512 px and close. Detached bundles, no rim roots and no clear interstices. Traced curved shafts from the meniscus with secondary and tertiary arms on the same gas plane. Clear gaps open between sectors. Short lens joins still interrupt the thinner shafts.
127. Vessel 512 px high with two macro distances and 448 px light. Gaps between sections, chopped tips and regular bead strings. Rasterized constant sections along a shaft and tapered the final lens. Shortened and staggered the beads. Main branches now read across the film. Light loses the weakest side arms.
128. Vessel 496 px default and oblique plus 432 px eye. Flat edge, missing underside and no bent reflection. Linked the lip height to thickness, sampled the refracted basal edge and reflected the room off the curved surface. A dark inner collar and fine glint separate at oblique angles. Light aliases the narrow bright arc.
129. Vessel 528 px high, oblique and 512 px light close. Flat grey exterior, diffuse window and noisy mullions. Reflected a divided source off the film and added diffuse ceramic under a clear coat. Reduced surface slope and broad floor caustic after inspection. Window bars now cross the clear film and the wood is unchanged.
130. Grazing 624 px and enlarged rotated horizon. Floating trunks, tall bare stems and no near ground. Extended the nearest elevation field under every grove and embedded trunks in the exact column beneath them. Shortened the exposed stem and broadened crowns. The groups connect to land, though the waterline still reads as a dark stripe.
131. Grazing and enlarged horizon at 624 px high and light. Uniform dark strip, missing stems and oversized snow hummocks on the first attempt. Rasterized tapering reed clumps and variable snow cover into the bank channel sampled by both rays. Lowered the shelf and attenuated its reflection. Ground breaks now survive the mist, though distant reeds merge.
132. Lake and grazing 512 px high with enlarged orbit and 488 px light. Flat pale mass, blurred ends and little internal shadow. Separated the lower return from the corrugated upper boundary and cut gaps through the thick fronts. The foreground now has dark pockets under the bright strands. Light shows a coarser edge.
133. Lake and grazing 536 px with crystal macro. Cut right edge, continuous white scrawl and little scale change. Reduced the right ridge footprint and grew a separate colony of smaller branched crystals at its tip. The edge breaks into individual rosettes at close range. Some tips merge on light.
134. Puddle 488 px and enlarged leaf. Cyan fringe, even contour width and sharp beads. Broadened the blend using cell damage and blade curl and retained the underlying bed hue. The melt edge now fades into the film. The upper halo is faint in light mode.
135. Puddle overview and bank macro 480 px. Uniform dry grade, no channel and homogeneous soil. Lowered a sinuous runoff path between clods and separated damp earth, clay and moss. The dry bank reads as distinct patches with the existing gravel and bank composition intact. The moss is prominent near the top edge.
136. All four cameras plus needle close at 1280 × 720, followed by light WebGPU at 480 × 270. Empty first paint, slow module startup and obsolete view queries. Added camera-specific opening frames rendered by the study, loaded modules concurrently with image decoding and normalized unknown view URLs. The opening frame is a temporary image and is removed when the scene renders. It does not accelerate shader compilation.

### Finishing checks

Measured locally in Chromium with WebGL 2 high at 1280 × 720. Element Timing reports the opening image paint. The last column includes a synchronized GPU readback after the page ready signal and a 175 ms observation interval. These are individual software runs with variable host contention, including overlapping browser work on the first two views.

| Camera | Opening image (ms) | Synchronized live check (ms) |
| --- | ---: | ---: |
| Lake | 3232 | 22200 |
| Grazing | 2260 | 17233 |
| Puddle | 1512 | 20727 |
| Vessel | 536 | 6991 |
| Needle detail | 752 | 7629 |

The opening images meet the six second target locally. Full software rendering does not. No hardware timing is inferred.
