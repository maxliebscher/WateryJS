"""Render one inclusive WWF1 range with Blender Cycles."""
import json
import math
import os
from pathlib import Path
import struct
import sys

import bpy
import numpy as np
from mathutils import Vector

directory, view, first, last, output, samples = sys.argv[sys.argv.index("--") + 1:]
directory, output = Path(directory), Path(output)
layout = json.loads(Path(os.environ["WATERY_SCENE"]).read_text()) if os.getenv("WATERY_SCENE") else {}
meta = json.loads((directory / "scene.json").read_text())
if meta["format"] != "WWF1" or view not in ("outside", "tube", "collapse", "sheet", "headland"):
    raise ValueError("Expected WWF1 and a barrel camera")
output.mkdir(exist_ok=True, parents=True)

mode = os.getenv("WATERY_PASS", "film")
if mode not in ("clay", "coverage", "body", "film"):
    raise ValueError("Expected clay, coverage, body or film")
width = int(os.getenv("WATERY_WIDTH", "1280"))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.resolution_x = width
scene.render.resolution_y = round(width*9/16)
scene.render.resolution_percentage = 100
scene.render.fps = 24
scene.render.image_settings.file_format = "PNG"
scene.render.use_persistent_data = False
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = .105
bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
scene.cycles.samples = int(samples)
scene.cycles.seed = meta["seed"] & 0x7fffffff
scene.cycles.use_light_tree = False
scene.cycles.max_bounces = 9
scene.cycles.transparent_max_bounces = 32
scene.cycles.volume_step_rate = 2
scene.cycles.transmission_bounces = 7
scene.cycles.volume_bounces = 3
scene.cycles.sample_clamp_indirect = 3
scene.cycles.sample_clamp_direct = 4
scene.cycles.device = "CPU"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type == "OPTIX"
        if device.use:
            scene.cycles.device = "GPU"
            print("OptiX", device.name)
except (TypeError, RuntimeError):
    print("OptiX unavailable, using CPU")
scene.cycles.use_denoising = os.getenv("WATERY_DENOISE", "1") != "0"
scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
if scene.cycles.use_denoising:
    import _cycles
    if not getattr(_cycles, "with_openimagedenoise", True):
        if scene.cycles.device == "GPU":
            scene.cycles.denoiser = "OPTIX"
        else:
            scene.cycles.use_denoising = False
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = .72


def obj(name, data):
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    return ob


def aim(ob, at):
    ob.rotation_euler = (Vector(at)-ob.location).to_track_quat("-Z", "Y").to_euler()


def node(tree, kind, **settings):
    n = tree.nodes.new("ShaderNode"+kind)
    for k, v in settings.items():
        setattr(n, k, v)
    return n


def plug(tree, source, target):
    if isinstance(source, bpy.types.NodeSocket):
        tree.links.new(source, target)
    else:
        target.default_value = source


def calc(tree, op, a, b):
    n = node(tree, "Math", operation=op)
    plug(tree, a, n.inputs[0])
    plug(tree, b, n.inputs[1])
    return n.outputs[0]


def ramp(tree, source, a, b, low, high):
    # Blender clamps stop positions to [0,1]. Remap physical units first.
    if a < 0 or b > 1:
        source = calc(tree, "MULTIPLY", calc(tree, "SUBTRACT", source, a), 1/(b-a))
        a, b = 0, 1
    n = node(tree, "ValToRGB")
    plug(tree, source, n.inputs[0])
    for stop, pos, color in zip(n.color_ramp.elements, (a, b), (low, high)):
        stop.position = pos
        stop.color = (*color, 1)
    return n.outputs[0]


def noise(tree, coord, scale, stretch, detail=4):
    warp = node(tree, "VectorMath", operation="MULTIPLY")
    plug(tree, coord, warp.inputs[0])
    warp.inputs[1].default_value = stretch
    n = node(tree, "TexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    n.inputs["Roughness"].default_value = .59
    plug(tree, warp.outputs[0], n.inputs["Vector"])
    return n.outputs["Fac"]


def material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    return mat, tree, node(tree, "OutputMaterial")


def diffuse(tree, color):
    bsdf = node(tree, "BsdfDiffuse")
    plug(tree, color, bsdf.inputs["Color"])
    return bsdf.outputs[0]


def geometry(name, xyz, triangles, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(xyz))
    mesh.vertices.foreach_set("co", np.ascontiguousarray(xyz, dtype=np.float32).ravel())
    if triangles is not None:
        mesh.loops.add(3*len(triangles))
        mesh.loops.foreach_set("vertex_index", np.ascontiguousarray(triangles, dtype=np.int32).ravel())
        mesh.polygons.add(len(triangles))
        mesh.polygons.foreach_set("loop_start", np.arange(0, len(triangles)*3, 3, dtype=np.int32))
        mesh.polygons.foreach_set("use_smooth", np.ones(len(triangles), dtype=bool))
        mesh.update(calc_edges=True)
    mesh.materials.append(mat)
    return obj(name, mesh)


def attribute(mesh, name, data):
    attr = mesh.attributes.new(name, "FLOAT", "POINT")
    attr.data.foreach_set("value", np.ascontiguousarray(data, dtype=np.float32))


def blur(ob, xyz, velocity):
    ob.shape_key_add(name="Open")
    close = ob.shape_key_add(name="Close")
    close.data.foreach_set("co", np.ascontiguousarray(xyz+velocity/24, dtype=np.float32).ravel())
    for f, value in ((0, 0), (2, 1)):
        close.value = value
        close.keyframe_insert(data_path="value", frame=f)
    ob.data.shape_keys.key_blocks[0].data.foreach_set("co", np.ascontiguousarray(xyz-velocity/24, dtype=np.float32).ravel())


def lighting():
    scene.world = bpy.data.worlds.new("Trade winds")
    scene.world.use_nodes = True
    tree = scene.world.node_tree
    bg = tree.nodes.get("Background")
    direction = node(tree, "TexCoord").outputs["Generated"]
    vertical = node(tree, "SeparateXYZ")
    plug(tree, direction, vertical.inputs[0])
    sky = ramp(tree, vertical.outputs[2], 0, .38, (.66, .86, 1), (.025, .32, .88))
    cloud = noise(tree, direction, 4, (.85, 1.9, 10), 5)
    mix = node(tree, "MixRGB")
    plug(tree, ramp(tree, cloud, .54, .72, (0, 0, 0), (.72, .72, .72)), mix.inputs[0])
    plug(tree, sky, mix.inputs[1])
    mix.inputs[2].default_value = (1, .99, .98, 1)
    plug(tree, mix.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = .85
    sun = obj("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.location = (-10, 4.7, 4.25)
    aim(sun, (0, 0, 0))
    sun.data.energy = 4.45
    sun.data.angle = .078


def scenery():
    mat, tree, out = material("Slate and scrub")
    geo = node(tree, "NewGeometry")
    normal = node(tree, "SeparateXYZ")
    plug(tree, geo.outputs["Normal"], normal.inputs[0])
    grain = noise(tree, geo.outputs["Position"], .85, (1.7, 1.7, .54))
    slope = calc(tree, "ADD", normal.outputs[2], calc(tree, "MULTIPLY", grain, .45))
    cover = ramp(tree, slope, .7, 1.15, (.12,.101,.084), (.21,.39,.066))
    haze = node(tree, "MixRGB")
    plug(tree, ramp(tree, node(tree, "CameraData").outputs["View Distance"], 24, 152,
                    (.015,)*3, (.26,)*3), haze.inputs[0])
    strata = noise(tree, geo.outputs["Position"], .52, (1.3, .72, 7.3), 5)
    rock = node(tree, "MixRGB", blend_type="MULTIPLY")
    rock.inputs[0].default_value = .7
    plug(tree, cover, rock.inputs[1])
    plug(tree, ramp(tree, strata, .29, .72, (.31,.34,.33), (1.6,1.65,1.37)), rock.inputs[2])
    plug(tree, rock.outputs[0], haze.inputs[1])
    haze.inputs[2].default_value = (.31,.54,.73,1)
    air = node(tree, "Emission")
    air.inputs[0].default_value = (.16,.31,.43,1)
    plug(tree, ramp(tree, node(tree, "CameraData").outputs["View Distance"], 12, 144,
                    (.008,)*3, (.28,)*3), air.inputs["Strength"])
    distant = node(tree, "AddShader")
    plug(tree, diffuse(tree, haze.outputs[0]), distant.inputs[0])
    plug(tree, air.outputs[0], distant.inputs[1])
    plug(tree, distant.outputs[0], out.inputs["Surface"])
    if "coast" not in layout:
        # A steep seaward scarp, successive rock benches and a low cape.
        rows, cols = 96, 512
        v, u = np.mgrid[0:1:complex(rows), 0:1:complex(cols)]
        x = -106+u*132
        y = 55+v*27+6*np.sin(10*u)+2*np.sin(28*u)+.62*np.cos(86*u)
        # Intersecting headland facets and a gentler upper grass slope.
        ledge = np.minimum(1, v*10)
        shelf = .67*ledge+.33*np.minimum(1, v*3.2)
        facets = np.interp(u, np.linspace(0,1,38), np.random.default_rng(42).uniform(-2,2,38))
        y += facets*(1-v)+1.2*np.tanh(14*(v-.115))
        x += .63*facets*ledge
        ridge = (10+2.2*np.sin(19*u)+1.4*np.sin(53*u))*np.clip(5.3*(1-u), 0, 1)**.6
        rough = sum(.53**i*np.sin(x*.65*2**i+np.sin(y*.6))*np.cos(y*2**i) for i in range(5))
        z = -.48+shelf*(ridge*(1-.38*v)+.45*rough+facets+.5*np.tanh(3*np.sin(v*24)))
        grid = np.arange(rows*cols).reshape(rows, cols)[:-1, :-1].ravel()
        faces = np.concatenate((np.stack((grid, grid+1, grid+cols),1), np.stack((grid+1, grid+cols+1, grid+cols),1)))
        geometry("Western cape", np.stack((x,y,z),2).reshape(-1,3), faces, mat)
        geometry("Offshore cliffs", np.stack((-y-18, x+55, .68*z),2).reshape(-1,3), faces, mat)
    for key in ("coast", "background"):
        for mesh in layout.get(key, []):
            xyz = np.asarray(mesh["vertices"], dtype=np.float32)
            faces = np.asarray(mesh["triangles"])
            if (xyz.ndim != 2 or xyz.shape[1] != 3 or not np.isfinite(xyz).all() or
                    faces.ndim != 2 or faces.shape[1] != 3 or faces.dtype.kind not in "iu" or
                    faces.min() < 0 or faces.max() >= len(xyz)):
                raise ValueError("Invalid indexed scene mesh")
            geometry(mesh.get("name", key), xyz, faces, mat)


def ocean():
    mat, tree, out = material("Pelagic water")
    position = node(tree, "NewGeometry").outputs["Position"]
    drift = node(tree, "Attribute", attribute_name="drift").outputs["Fac"]
    chart = node(tree, "CombineXYZ")
    plug(tree, drift, chart.inputs[0])
    flow = node(tree, "VectorMath", operation="SUBTRACT")
    plug(tree, position, flow.inputs[0])
    plug(tree, chart.outputs[0], flow.inputs[1])
    # Crest coordinate stays transverse to the flow on the face and roof.
    # Warp by the advected parcel labels before narrowing the filaments.
    current = flow.outputs[0]
    bend = noise(tree, current, 1.8, (1.2, 1.6, .62), 3)
    offset = node(tree, "CombineXYZ")
    plug(tree, calc(tree, "MULTIPLY", bend, .18), offset.inputs[1])
    warp = node(tree, "VectorMath", operation="ADD")
    plug(tree, current, warp.inputs[0])
    plug(tree, offset.outputs[0], warp.inputs[1])
    stream = warp.outputs[0]
    ribs = noise(tree, stream, 8, (.085, 7.5, .048), 2)
    hair = noise(tree, stream, 14, (.04, 8.2, .032), 2)
    ribs = calc(tree, "ADD", ribs, calc(tree, "MULTIPLY", hair, .48))
    chop = noise(tree, current, 4, (3, .7, 1.2), 4)
    normal = node(tree, "SeparateXYZ")
    plug(tree, node(tree, "NewGeometry").outputs["Normal"], normal.inputs[0])
    height = node(tree, "SeparateXYZ")
    plug(tree, position, height.inputs[0])
    ceiling = ramp(tree, normal.outputs[2], -.74, .22, (1,)*3, (0,)*3)
    floor = ramp(tree, height.outputs[2], 2.26, 3.17, (1,)*3, (0,)*3)
    bump = node(tree, "Bump")
    bump.inputs["Strength"].default_value = .24
    bump.inputs["Distance"].default_value = .004
    swell = noise(tree, current, 1.65, (2.6, .84, .71), 3)
    capillary = noise(tree, current, 13, (2.7, 1.25, .6), 2)
    small = calc(tree, "ADD", chop, calc(tree, "MULTIPLY", capillary, .33))
    wind = calc(tree, "MULTIPLY", calc(tree, "ADD", small, swell), floor)
    plug(tree, calc(tree, "ADD", ribs, wind), bump.inputs["Height"])
    glass = node(tree, "BsdfGlass")
    glass.inputs["IOR"].default_value = 1.333
    # Broaden the specular lobe once individual ripples fall below a pixel.
    path = node(tree, "CameraData").outputs["View Distance"]
    base = .053 if view == "tube" else .078
    plug(tree, ramp(tree, path, 12, 72, (base,)*3, (.21,)*3), glass.inputs["Roughness"])
    plug(tree, bump.outputs[0], glass.inputs["Normal"])
    foam = node(tree, "Attribute", attribute_name="foam").outputs["Fac"]
    # A variable-width band around a warped scalar contour gives round
    # openings. Both the contour and the break-up move with parcel labels.
    lace = noise(tree, stream, 3.6, (.61, 4.3, .26), 3)
    fine = noise(tree, stream, 9, (1.2, 3.7, .85), 3)
    ridge = node(tree, "Math", operation="ABSOLUTE")
    plug(tree, calc(tree, "SUBTRACT", lace, .51), ridge.inputs[0])
    width = calc(tree, "MULTIPLY", fine, .071)
    edge = ramp(tree, calc(tree, "SUBTRACT", ridge.outputs[0], width), -.031, .002, (1,)*3, (0,)*3)
    tear = ramp(tree, bend, .36, .57, (0,)*3, (1,)*3)
    wake = ramp(tree, foam, .022, .22, (0,)*3, (1,)*3)
    streak = calc(tree, "MULTIPLY", edge, calc(tree, "MULTIPLY", floor, tear))
    patches = ramp(tree, bend, .60, .71, (0,)*3, (.19,)*3)
    streak = calc(tree, "MULTIPLY", streak, calc(tree, "MAXIMUM", patches, wake))
    # Stretch residual foam into filaments on the rising side of the
    # trough. Velocity selects the upwash, independent of the camera.
    lift = node(tree, "Attribute", attribute_name="lift").outputs["Fac"]
    drawn = ramp(tree, lift, .13, 1.15, (0,)*3, (.88,)*3)
    foot = ramp(tree, height.outputs[2], 2.45, 3.26, (1,)*3, (0,)*3)
    net = calc(tree, "MULTIPLY", edge, calc(tree, "MULTIPLY", drawn, foot))
    streak = calc(tree, "MAXIMUM", streak, calc(tree, "MULTIPLY", net, tear))
    froth = calc(tree, "MULTIPLY", foam, calc(tree, "ADD", .32, lace))
    core = ramp(tree, froth, .275, .71, (0,)*3, (1,)*3)
    film = node(tree, "Attribute", attribute_name="stretch").outputs["Fac"]
    strands = noise(tree, stream, 12, (.11, 3.9, .06), 3)
    fringe = calc(tree, "MULTIPLY", film, ramp(tree, strands, .42, .65, (0,)*3, (1,)*3))
    core = calc(tree, "MULTIPLY", core, calc(tree, "SUBTRACT", 1, film))
    core = calc(tree, "MAXIMUM", core, calc(tree, "MULTIPLY", fringe, .32))
    air = node(tree, "Attribute", attribute_name="air").outputs["Fac"]
    frothy = ramp(tree, air, .18, .98, (0,)*3, (1,)*3)
    white = calc(tree, "MAXIMUM", frothy, calc(tree, "MAXIMUM", core, streak))
    # Wide-angle return of backlight in the aerated overhang. Suppress
    # ballistic sky transmission along the inside of the falling lip.
    underside = calc(tree, "MAXIMUM", ceiling, ramp(tree, normal.outputs[0], -.83, -.18, (1,)*3, (0,)*3))
    roof = calc(tree, "MULTIPLY", underside, ramp(tree, height.outputs[2], 2.29, 3.18, (0,)*3, (1,)*3))
    roof = calc(tree, "MULTIPLY", roof, calc(tree, "SUBTRACT", 1, calc(tree, "MULTIPLY", film, .86)))
    # A single diffuse closure serves both the turbid roof and foam.
    # Combine the cutout and shadow paths before constructing the BSDF.
    pigment = node(tree, "MixRGB")
    plug(tree, white, pigment.inputs[0])
    plug(tree, ramp(tree, height.outputs[2], 2.45, 4.27,
                    (.002,.032,.043), (.025,.47,.41)), pigment.inputs[1])
    pigment.inputs[2].default_value = (.91,.95,.98,1)
    mix = node(tree, "MixShader")
    tint = calc(tree, "MULTIPLY", roof, .58)
    plug(tree, calc(tree, "MAXIMUM", white, tint), mix.inputs[0])
    plug(tree, glass.outputs[0], mix.inputs[1])
    plug(tree, diffuse(tree, pigment.outputs[0]), mix.inputs[2])
    fade = node(tree, "MixShader")
    holes = ramp(tree, fringe, .83, .985, (0,)*3, (1,)*3)
    dissolved = ramp(tree, air, .58, 1.45, (0,)*3, (1,)*3)
    transparent = calc(tree, "MAXIMUM", holes, dissolved)
    shadow = node(tree, "LightPath").outputs["Is Shadow Ray"]
    plug(tree, calc(tree, "MAXIMUM", shadow, transparent), fade.inputs[0])
    # Approximate single-scattered skylight without sampling another
    # volume closure along every refracted path. Keep the pocket dark.
    glow = node(tree, "Emission")
    return_color = node(tree, "MixRGB")
    # Reflected sky between trough ripples, excluded from the steep wall.
    upward = ramp(tree, normal.outputs[2], .67, .99, (0,)*3, (1,)*3)
    plug(tree, calc(tree, "MULTIPLY", upward, floor), return_color.inputs[0])
    plug(tree, ramp(tree, height.outputs[2], 2.85, 4.12,
                    (.0003,.0015,.003), (.004,.14,.132)), return_color.inputs[1])
    plug(tree, ramp(tree, small, .28, .74, (.009,.035,.057), (.041,.135,.158)), return_color.inputs[2])
    plug(tree, return_color.outputs[0], glow.inputs[0])
    grain = calc(tree, "ADD", .79, calc(tree, "MULTIPLY", ribs, .3))
    plug(tree, calc(tree, "MULTIPLY", grain, calc(tree, "SUBTRACT", 1, white)), glow.inputs["Strength"])
    lit = node(tree, "AddShader")
    plug(tree, mix.outputs[0], lit.inputs[0])
    plug(tree, glow.outputs[0], lit.inputs[1])
    plug(tree, lit.outputs[0], fade.inputs[1])
    plug(tree, node(tree, "BsdfTransparent").outputs[0], fade.inputs[2])
    plug(tree, fade.outputs[0], out.inputs["Surface"])
    absorption = node(tree, "VolumeAbsorption")
    absorption.inputs["Color"].default_value = (.022,.81,.82,1)
    absorption.inputs["Density"].default_value = .74
    plug(tree, absorption.outputs[0], out.inputs["Volume"])
    return mat


def droplets(dense=False, only_points=False, fine=False):
    mat, tree, out = material("Aerated drops")
    droplet = node(tree, "BsdfPrincipled")
    droplet.inputs["Base Color"].default_value = (.86,.95,1,1)
    droplet.inputs["IOR"].default_value = 1.333
    droplet.inputs["Roughness"].default_value = .15
    # Bright refracted sky at normal incidence, cooler reflective rim.
    fresnel = node(tree, "Fresnel")
    fresnel.inputs["IOR"].default_value = 1.333
    plug(tree, ramp(tree, fresnel.outputs[0], .04, .58, (1,.99,.96), (.11,.23,.29)),
         droplet.inputs["Emission Color"])
    droplet.inputs["Emission Strength"].default_value = 1.1
    plug(tree, droplet.outputs[0], out.inputs["Surface"])
    group = bpy.data.node_groups.new("Suspension", "GeometryNodeTree")
    for slot in ("INPUT", "OUTPUT"):
        group.interface.new_socket(name="Geometry", in_out=slot, socket_type="NodeSocketGeometry")
    source = group.nodes.new("NodeGroupInput")
    target = group.nodes.new("NodeGroupOutput")
    points = group.nodes.new("GeometryNodeMeshToPoints")
    size = group.nodes.new("GeometryNodeInputNamedAttribute")
    size.data_type = "FLOAT"
    size.inputs["Name"].default_value = "radius_m"
    assign = group.nodes.new("GeometryNodeSetMaterial")
    assign.inputs["Material"].default_value = mat
    group.links.new(source.outputs[0], points.inputs["Mesh"])
    group.links.new(size.outputs["Attribute"], points.inputs["Radius"])
    group.links.new(points.outputs[0], assign.inputs[0])
    if only_points:
        group.links.new(assign.outputs[0], target.inputs[0])
        return mat, group
    # Scatter a second, wider population through a sparse density grid.
    # Limit optical depth per particle so the fringe remains transparent.
    haze, nodes, output_node = material("Airborne mist")
    volume = node(nodes, "VolumeScatter")
    density = node(nodes, "Attribute", attribute_name="density").outputs["Fac"]
    pos = node(nodes, "NewGeometry").outputs["Position"]
    billow = noise(nodes, pos, 2.8, (1, 1, .84), 6)
    breakup = ramp(nodes, billow, .375, .625, (.035,)*3, (1.68,)*3)
    if dense:
        # Modulate the plume on a second scale in moving-window space.
        eddies = noise(nodes, pos, 1.15, (1.1, 1.5, .82), 4)
        islands = ramp(nodes, eddies, .41, .61, (.012,)*3, (1.86,)*3)
        breakup = calc(nodes, "MULTIPLY", breakup, islands)
    extinction = calc(nodes, "MULTIPLY", density, breakup)
    plug(nodes, extinction, volume.inputs["Density"])
    volume.inputs["Anisotropy"].default_value = .24
    volume.inputs["Color"].default_value = (.86,.95,1,1)
    if dense:
        volume.inputs["Color"].default_value = (.978,.991,1,1)
        volume.inputs["Anisotropy"].default_value = .22
        absorption = node(nodes, "VolumeAbsorption")
        absorption.inputs["Color"].default_value = (0,0,0,1)
        plug(nodes, calc(nodes, "MULTIPLY", extinction, .0526), absorption.inputs["Density"])
        medium = node(nodes, "AddShader")
        plug(nodes, absorption.outputs[0], medium.inputs[0])
        plug(nodes, volume.outputs[0], medium.inputs[1])
        # Approximate the diffuse return lost beyond the scatter depth.
        # Integrate only within the dense phase so gaps remain clear.
        returned = node(nodes, "Emission")
        returned.inputs[0].default_value = (.68,.85,1,1)
        backlight = ramp(nodes, eddies, .38, .64, (.018,)*3, (.134,)*3)
        plug(nodes, calc(nodes, "MULTIPLY", extinction, backlight), returned.inputs["Strength"])
        total = node(nodes, "AddShader")
        plug(nodes, medium.outputs[0], total.inputs[0])
        plug(nodes, returned.outputs[0], total.inputs[1])
        plug(nodes, total.outputs[0], output_node.inputs["Volume"])
    else:
        plug(nodes, volume.outputs[0], output_node.inputs["Volume"])
    raster = group.nodes.new("GeometryNodePointsToVolume")
    if hasattr(raster, "resolution_mode"):
        raster.resolution_mode = "VOXEL_SIZE"
    else:
        raster.inputs["Resolution Mode"].default_value = "Size"
    raster.inputs["Voxel Size"].default_value = .042
    extent = group.nodes.new("GeometryNodeInputNamedAttribute")
    extent.data_type = "FLOAT"
    extent.inputs["Name"].default_value = "mist_radius"
    group.links.new(extent.outputs["Attribute"], raster.inputs["Radius"])
    raster.inputs["Density"].default_value = .044 if view == "tube" else .135
    coat = group.nodes.new("GeometryNodeSetMaterial")
    coat.inputs["Material"].default_value = haze
    join = group.nodes.new("GeometryNodeJoinGeometry")
    group.links.new(points.outputs[0], raster.inputs["Points"])
    group.links.new(raster.outputs[0], coat.inputs[0])
    group.links.new(coat.outputs[0], join.inputs[0])
    if fine:
        raster.inputs["Voxel Size"].default_value = .055
        raster.inputs["Density"].default_value = .0575
    elif dense:
        raster.inputs["Voxel Size"].default_value = .038
        raster.inputs["Density"].default_value = 2.45
    else:
        group.links.new(assign.outputs[0], join.inputs[0])
    group.links.new(join.outputs[0], target.inputs[0])
    return mat, group


def curtain(vertices):
    # Estimate front sheet depth from the two leading crossings in each
    # transverse strip. Ignore the distant wall of the hollow.
    result = np.zeros(len(vertices), dtype=np.float32)
    selected = (vertices[:,0]>1)&(vertices[:,2]>2.1)&(vertices[:,5]<-.2)
    x,z,y,_,_,vy = vertices[selected,:6].T
    if not len(x):
        return result
    key = np.floor((z-z.min())*12).astype(np.int32)*256 + np.floor(y*12).astype(np.int32)
    front = np.full(key.max()+1, -np.inf, dtype=np.float32)
    np.maximum.at(front, key, x)
    depth = front[key]-x
    back = np.zeros_like(front)
    np.maximum.at(back, key, np.where(depth<.75, depth, 0))
    result[selected] = (np.clip((.65-back[key])*2,0,1)*np.clip((-vy-.2)/2,0,1)
                        *np.clip((.7-depth)*4,0,1))
    return result


def broken(x, y, z, contact):
    # The moving line of contact separates the spent end from the pocket.
    # Broaden the footprint near impact, taper the airborne fringe above it.
    offset = .28*np.sin(4.2*z+1.6*x)+.13*np.sin(8.7*x-6.1*z)
    spent = np.clip((-y-contact+offset+.35)/1.26, 0, 1)
    landing = np.clip(1-np.abs(x-3.85)/1.7, 0, 1)*np.clip((3.13-z)/.72, 0, 1)
    return np.maximum(spent, landing*np.clip(-y-contact+1.25, 0, 1))


def foam_skin(xyz, mass, clearance):
    # Gather dense parcels into moving 40 cm neighbourhoods. The centre
    # follows the mass rather than the voxel centre. Nest progressively
    # smaller lobes around each core, leaving the fringe to the volume.
    good = (mass>1)&(xyz[:,2]>2.0)&(clearance>.75)
    p = xyz[good]
    weights = mass[good]
    if not len(p):
        return p, weights
    a,b,c = np.floor(p*2.5).astype(np.int32).T
    keys, group = np.unique(a+128*(b+64*c), return_inverse=True)
    total = np.bincount(group, weights)
    centers = np.stack([np.bincount(group, weights*q)/total for q in p.T], axis=1)
    sizes = .45*np.clip((total-58)/1670, 0, 1)**.42
    active = sizes>.045
    centers, sizes, keys = centers[active], sizes[active], keys[active]
    points, radii = [centers], [sizes]
    for i in range(36):
        axis = np.sin(keys[:,None]*[13.43, 21.27, 8.19]+i*np.array([1.71, 3.64, 5.41]))
        axis /= np.maximum(.01, np.linalg.norm(axis,axis=1))[:,None]
        # Break up the silhouette with a finer population following the
        # same local envelope. Avoid uniformly sized bead boundaries.
        scale = .84 if i<6 else 1.09 if i<19 else 1.28
        radius = .55 if i<6 else .29 if i<19 else .128
        variation = np.sin(keys*4.83+i*5.31)
        points.append(centers + axis*(sizes*(scale+.115*variation))[:,None])
        radii.append(sizes*radius*(1-.23*variation))
    return np.concatenate(points), np.concatenate(radii)


def whitewater(index, vertices, origin, lateral, stretch, contact):
    path = Path(os.getenv("WATERY_IMPACT", directory))/f"{index:05}.wwa"
    if not path.exists():
        if "WATERY_IMPACT" in os.environ:
            raise FileNotFoundError(path)
        return None
    with path.open("rb") as stream:
        magic, number, bins, drops, ns, nf, nb, r, limit, seed, ox, oz = struct.unpack("<4s9I2i", stream.read(48))
        if (magic not in (b"WWA1", b"WWA2") or number != index or r != meta["r"] or seed != meta["seed"] & 0xffffffff
                or ox != round(origin*r) or oz != round(lateral*r)):
            raise ValueError("Whitewater and liquid frames differ")
        stream.seek(64)
        stride = 3 if magic == b"WWA2" else 2
        packed = np.fromfile(stream, "<f4", stride*bins).reshape(bins, stride)
        spray = np.fromfile(stream, "<f4", 8*drops).reshape(drops, 8)
    print("Spray, foam, bubbles", ns, nf, nb)
    cells = packed[:,0].astype(np.int32)
    mass = packed[:,2] if stride == 3 else np.maximum(0, packed[:,1]-12)*.28
    airborne = packed[:,1] - mass if stride == 2 else packed[:,1]
    # Convert the sparse optical mass to a continuous air mask at the
    # actual liquid vertices. Smooth locally without smearing across voids.
    field = np.zeros(192*160*320, dtype=np.float32)
    # Falling, stretched sheets are weak emitters until they strike the
    # trough. Reduce suspension and surface whitening together, keeping
    # compact impact knots intact. Reuse the mask scratch grid.
    film = vertices[(stretch>.15)&(vertices[:,2]>2.75)]
    if len(film):
        x = np.floor((film[:,0]+10)*16).astype(np.int32)
        y = np.floor(film[:,2]*16).astype(np.int32)
        z = np.floor(-film[:,1]*16).astype(np.int32)
        valid = (x>0)&(x<319)&(y>0)&(y<159)&(z>0)&(z<191)
        idx = x[valid]+320*(y[valid]+160*z[valid])
        field[idx] = 1
        for axis in range(3):
            rows = np.moveaxis(field.reshape(192,160,320), axis, 0)
            rows[1:-1] = np.maximum(rows[1:-1], .75*np.maximum(rows[:-2], rows[2:]))
        thin = field[cells]*np.clip(1-mass/30, 0, 1)
        mass *= 1-.95*thin
        airborne *= 1-.88*thin
        field.fill(0)
    x = (cells%320+.5)/16-10
    y = -(cells//51200+.5)/16
    z = (cells//320%160+.5)/16
    source = broken(x, y, z, contact)
    mass *= source*np.clip((5.65-z)/1.7, 0, 1)
    airborne *= source*np.clip((6.2-z)/2, 0, 1)
    spray[:,3] *= broken(*spray[:,:3].T, contact)
    field[cells] = np.log1p(mass)
    for axis in range(3):
        rows = np.moveaxis(field.reshape(192,160,320), axis, 0)
        rows[1:-1] = .25*(rows[:-2]+2*rows[1:-1]+rows[2:])
    mask = np.zeros(len(vertices), dtype=np.float32)
    for start in range(0,len(vertices),200000):
        pos = vertices[start:start+200000]
        x = (pos[:,0]+10)*16-.5
        y = pos[:,2]*16-.5
        z = -pos[:,1]*16-.5
        valid = (x>=0)&(x<319)&(y>=0)&(y<159)&(z>=0)&(z<191)
        x,y,z = x[valid],y[valid],z[valid]
        base = x.astype(np.int32)+320*(y.astype(np.int32)+160*z.astype(np.int32))
        u,v,w = x%1,y%1,z%1
        value = np.zeros(len(base), dtype=np.float32)
        for q in range(8):
            idx = base+(q&1)+320*((q>>1)&1)+51200*(q>>2)
            value += field[idx]*(u if q&1 else 1-u)*(v if q&2 else 1-v)*(w if q&4 else 1-w)
        mask[start:start+len(pos)][valid] = value
    xyz = np.empty((bins,3), dtype=np.float32)
    xyz[:,0] = (cells%320+.5)/16-10
    xyz[:,1] = -(cells//51200+.5)/16
    xyz[:,2] = (cells//320%160+.5)/16
    # Roll neighbouring parcels together in the impact frame at three
    # scales. Displacements are coherent across voxel boundaries.
    for scale, amplitude in ((3.3,.19), (7.5,.075), (19,.026)):
        phase = xyz*scale
        xyz += amplitude*np.sin(phase[:,[1,2,0]] + np.cos(phase[:,[2,0,1]]))
    # One overlapping kernel per occupied voxel. Radius encodes optical
    # mass by volume. Sub-cell offsets break up the outer isosurface.
    # Anchor jitter to world cells even when neighboring bins appear.
    coord = xyz.copy()
    coord[:,0] += origin
    coord[:,1] -= lateral
    xyz += np.sin(coord[:,[1,2,0]]*35 + coord*17)*.016
    distance = np.linalg.norm(xyz-np.asarray(camera.location), axis=1)
    clearance = np.clip((distance-.42)/.88, 0, 1)
    if view == "tube":
        clearance *= .48+.52*np.clip((distance-1.6)/2.8, 0, 1)
    layers = []
    for amount, scale, cap, group in ((mass, .031, .105, density_nodes),
                                       (airborne, .033, .115, vapor_nodes)):
        size = np.minimum(cap, scale*np.cbrt(amount))*clearance
        if group == vapor_nodes:
            size *= np.clip(.25+amount*.09, .25, 1)
        keep = (size>.024)&(xyz[:,2]>1.87)
        layers.append((xyz[keep], size[keep], group))
    return mask, layers, spray, foam_skin(xyz, mass, clearance)


def spray_families(samples):
    # Reconstruct a short string of drops from each sampled ballistic
    # trajectory. Use the immutable radius to keep the breakup coherent.
    p = samples[samples[:,3]>0]
    distance = np.hypot(p[:,0]-3.72, p[:,2]-2.65)
    spread = np.exp(-.69*distance)
    radius = np.minimum(.025, .005+1.6*p[:,3])*spread
    seeds = p[:,3]*19373
    families = []
    for i in range(5):
        q = p.copy()
        dt = (.0035*i)*(1+.3*np.sin(seeds))
        q[:,:3] -= p[:,4:7]*dt[:,None]
        q[:,2] -= 4.905*dt*dt
        q[:,5] += 9.81*dt
        q[:,1] += .005*i*np.sin(seeds*2+i)
        q[:,3] = radius*(1-.15*i)
        families.append(q[q[:,3]>.0008])
    return np.concatenate(families)


def read_frame(index):
    with (directory/f"{index:05}.wwf").open("rb") as stream:
        magic, number, nv, nt, npnt, res, origin, lateral = struct.unpack("<4s7i", stream.read(32))
        eye = struct.unpack("<4f", stream.read(16))
        stream.seek(64)
        if magic != b"WWF1" or number != index or res != meta["r"]:
            raise ValueError("Incompatible wave frame")
        vertices = np.fromfile(stream, "<f4", 8*nv).reshape(nv,8)
        triangles = np.fromfile(stream, "<i4", 3*nt).reshape(nt,3)
        spray = np.fromfile(stream, "<f4", 8*npnt).reshape(npnt,8)
    return vertices, triangles, spray, eye, origin/res, lateral/res


def sheet_target(vertices, shift, side):
    # Find the windward, falling layer. Prefer exposed, low-foam
    # triangles near the top of the bore. Use a weighted centroid
    # to avoid cutting between individual fragments as they detach.
    v = vertices[::7]
    band = v[(v[:, 2] > 2.85) & (v[:, 2] < 4.32) & (v[:, 0] > 2.25+shift)
             & (v[:, 0] < 4.1+shift) & (v[:, 5] < -.25)]
    anchor = np.array((3.1+shift, -4.45-side, 3.59))
    if not len(band):
        return anchor
    distance = (band[:, :3]-anchor) / (.63, 1.24, .5)
    weights = np.exp(-np.sum(distance**2, axis=1)) * (1-band[:, 6])**3
    return anchor + np.sum((band[:, :3]-anchor)*weights[:, None], axis=0)/(12+weights.sum())


def landing(vertices):
    # Detect contact from the lower envelope of the falling front in
    # quarter-metre crest strips. Reject isolated falling fragments.
    x, z, y, _, _, vy = vertices[:,:6].T
    falling = (vy < -1.65)&(y>2.2)&(x>2.9)&(x<5.3)&(z<0)&(z>-12)
    low = np.full(48, 4.5)
    np.minimum.at(low, (-4*z[falling]).astype(int), y[falling])
    contact = np.clip((3.08-low)/.45, 0, 1)
    # Integrate from the spent end so a single crossing cannot move
    # the whole front by several metres.
    occupied = np.convolve(np.pad(contact, 2, mode="edge"), [.12,.2,.36,.2,.12], mode="valid")
    return 12-.25*float(np.clip((occupied-.13)/.72, 0, 1).sum())


def place(index, eye, origin, lateral, vertices):
    shift = .355*index-3-origin
    side = 0 if lateral < 0 else min(4,max(0,2+(52-index)*.12))-lateral
    if view == "headland":
        t = min(1, max(0, (index-47)/29))
        arc = t*t*(3-2*t)
        camera.location = (6.49+shift-.94*arc, -8.68-side+4.35*arc, 2.67-.32*arc)
        aim(camera, (2.54+shift, -5.39-side+2.6*arc, 3.39+.12*math.sin(math.pi*t)))
    elif view == "tube":
        camera.location = eye[:3]
        closing = min(1, max(0, (index-58)/10))
        aim(camera, (3.68+shift-.9*closing,-1-side,3.22-.42*closing))
    elif view == "sheet":
        target = sheet_target(vertices, shift, side)
        camera.location = target + (1.81, -1.6, -.68)
        aim(camera, target + (0, 0, .14))
    elif view == "collapse":
        camera.location = (6.05+shift,-5.27-side,2.61)
        aim(camera, (2.9+shift,-6.35-side,3.41))
    else:
        camera.location = (6.18+shift,-5.68-side,2.55)
        aim(camera, (2.65+shift,-7.06-side,3.38))


camera = obj("Rider", bpy.data.cameras.new("Rider"))
scene.camera = camera
camera.data.sensor_fit = "VERTICAL"
camera.data.angle = math.radians(48)
camera.data.clip_start = .025
camera.data.clip_end = 2000
if mode in ("clay", "coverage"):
    scene.world = bpy.data.worlds.new("Profile background")
    scene.world.color = (.18,.34,.49)
    scene.cycles.max_bounces = 0
    scene.render.use_motion_blur = False
    water, tree, out = material("Profile")
    normal = node(tree, "NewGeometry").outputs["Normal"]
    dot = node(tree, "VectorMath", operation="DOT_PRODUCT")
    plug(tree, normal, dot.inputs[0])
    dot.inputs[1].default_value = (.31, -.38, .86)
    shade = node(tree, "Emission")
    plug(tree, ramp(tree, dot.outputs["Value"], -.45, 1, (.018,)*3, (.54,)*3), shade.inputs[0])
    if mode == "coverage":
        scene.world.color = (0,0,0)
        plug(tree, node(tree, "Attribute", attribute_name="wall").outputs["Fac"], shade.inputs[0])
    plug(tree, shade.outputs[0], out.inputs["Surface"])
else:
    lighting()
    scenery()
    water = ocean()
    mist, points = droplets()
    cloud_mat, density_nodes = droplets(dense=True)
    _, vapor_nodes = droplets(fine=True)
    drop_mat, drop_nodes = droplets(only_points=True)
    skin_mat, skin_nodes = droplets(only_points=True)
    tree = skin_mat.node_tree
    tree.nodes.clear()
    surface = node(tree, "OutputMaterial")
    # Deeply shaded undersides lose most of the sky hemisphere. Give
    # upward-facing foam a warm rim from light scattered through the cap.
    skyward = node(tree, "SeparateXYZ")
    plug(tree, node(tree, "NewGeometry").outputs["Normal"], skyward.inputs[0])
    bubbles = noise(tree, node(tree, "NewGeometry").outputs["Position"], 16, (1,1,1), 3)
    relief = calc(tree, "MULTIPLY", calc(tree, "SUBTRACT", bubbles, .5), 1.65)
    lit_side = calc(tree, "ADD", skyward.outputs[2], relief)
    albedo = ramp(tree, lit_side, -.65, .42, (.16,.23,.34), (.94,.96,.98))
    rim = node(tree, "Emission")
    rim.inputs[0].default_value = (1,.99,.96,1)
    plug(tree, ramp(tree, lit_side, .45, .96, (0,)*3, (5.6,)*3), rim.inputs["Strength"])
    skin = node(tree, "AddShader")
    plug(tree, diffuse(tree, albedo), skin.inputs[0])
    plug(tree, rim.outputs[0], skin.inputs[1])
    plug(tree, skin.outputs[0], surface.inputs["Surface"])

for index in range(int(first), int(last)+1):
    vertices, triangles, spray, eye, origin, lateral = read_frame(index)
    place(index, eye, origin, lateral, vertices)
    liquid = geometry("Wave", vertices[:,:3], triangles, water)
    objects = [liquid]
    contact = landing(vertices)
    print("Landing", contact)
    if mode == "body":
        camera.location = (6.14, -contact+1.8, 3.05)
        aim(camera, (3.63, -contact-1, 3.21))
        liquid.hide_render = True
    if mode == "coverage":
        # Conservative projected wall proxy, before spray occlusion.
        attribute(liquid.data, "wall", ((vertices[:,2]>2.36)&(vertices[:,1]>-contact+.45)
                                        &(vertices[:,0]<4.9)).astype(np.float32))
    if mode in ("clay", "coverage"):
        impact = None
        spray = spray[:0]
    else:
        stretch = curtain(vertices)
        attribute(liquid.data, "stretch", stretch)
        attribute(liquid.data, "foam", vertices[:,6])
        attribute(liquid.data, "lift", vertices[:,5])
        attribute(liquid.data, "drift", vertices[:,7]-origin)
        blur(liquid, vertices[:,:3], vertices[:,3:6])
        impact = whitewater(index, vertices, origin, lateral, stretch, contact)
    if mode == "body" and impact is None:
        raise ValueError("Body preview needs impact data")
    if impact is not None:
        air, layers, spray, (skin, sizes) = impact
        print("Foam lobes", len(skin))
        if len(skin):
            lumps = geometry("Entrained foam", skin, None, skin_mat)
            attribute(lumps.data, "radius_m", sizes)
            lumps.modifiers.new("Billows", "NODES").node_group = skin_nodes
            objects.append(lumps)
        attribute(liquid.data, "air", air)
        if mode == "body":
            spray = spray[:0]
            layers = layers[:1]
        for xyz, radius, group in layers:
            if not len(xyz):
                continue
            fog = geometry("Impact", xyz, None, cloud_mat)
            attribute(fog.data, "mist_radius", radius)
            fog.modifiers.new("Optical mass", "NODES").node_group = group
            objects.append(fog)
    if len(spray):
        spray = spray[np.isfinite(spray).all(axis=1) & (spray[:,3] > 0)]
        if impact is not None:
            spray = spray_families(spray)
        np.clip(spray[:,3], 0, .025, out=spray[:,3])
        distance = np.linalg.norm(spray[:,:3]-np.array(camera.location), axis=1)
        near = 1.05 if view == "tube" else .42
        # Limit the solid angle of drops grazing the lens.
        spray[:,3] = np.minimum(spray[:,3]*.87, distance*.0024)
        spray[:,3] *= np.clip((distance-near)*.92, 0, 1)
        spray = spray[distance > near]
    if len(spray):
        print("Visible drops", len(spray))
        cloud = geometry("Spray", spray[:,:3], None, drop_mat if impact is not None else mist)
        attribute(cloud.data, "radius_m", spray[:,3])
        # Kernel volume scales with projected drop area. Large surface
        # foam particles contribute less airborne mist than ejecta.
        radius = np.minimum(.112, .091*(spray[:,3]/.0016)**(2/3))
        attribute(cloud.data, "mist_radius", radius*np.where(spray[:,7] == 1, .41, 1))
        blur(cloud, spray[:,:3], spray[:,4:7])
        cloud.modifiers.new("Suspension", "NODES").node_group = drop_nodes if impact is not None else points
        objects.append(cloud)
    scene.frame_set(1)
    scene.render.filepath = str((output/f"{index:05}.png").resolve())
    bpy.ops.render.render(write_still=True)
    if mode == "coverage":
        mask = bpy.data.images.load(scene.render.filepath, check_existing=False)
        pixels = np.empty(len(mask.pixels), dtype=np.float32)
        mask.pixels.foreach_get(pixels)
        print(f"Projected wall {index}: {np.mean(pixels[::4] > .5):.1%}")
        bpy.data.images.remove(mask)
    for ob in objects:
        mesh = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.meshes.remove(mesh)
    for action in list(bpy.data.actions):
        if not action.users:
            bpy.data.actions.remove(action)
    print("Rendered", index, flush=True)
