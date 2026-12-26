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
meta = json.loads((directory / "scene.json").read_text())
if meta["format"] != "WWF1" or view not in ("outside", "tube", "collapse", "sheet"):
    raise ValueError("Expected WWF1 and a barrel camera")
output.mkdir(exist_ok=True, parents=True)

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
scene.render.motion_blur_shutter = .032
bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
scene.cycles.samples = int(samples)
scene.cycles.seed = meta["seed"] & 0x7fffffff
scene.cycles.max_bounces = 10
scene.cycles.transmission_bounces = 8
scene.cycles.volume_bounces = 2
scene.cycles.sample_clamp_indirect = 4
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
scene.view_settings.exposure = .6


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
    sun.location = (-8, 4, 8)
    aim(sun, (0, 0, 0))
    sun.data.energy = 3.2
    sun.data.angle = .035


def island():
    mat, tree, out = material("Basalt and canopy")
    normal = node(tree, "SeparateXYZ")
    plug(tree, node(tree, "NewGeometry").outputs["Normal"], normal.inputs[0])
    grain = noise(tree, node(tree, "NewGeometry").outputs["Position"], .68, (2, 2, .65))
    slope = calc(tree, "ADD", normal.outputs[2], calc(tree, "MULTIPLY", grain, .42))
    color = ramp(tree, slope, .48, .99, (.023, .043, .055), (.12, .26, .06))
    plug(tree, diffuse(tree, color), out.inputs["Surface"])
    rows, cols = 90, 280
    v, u = np.mgrid[-1:1:complex(rows), -1:1:complex(cols)]
    x = 7+u*23
    y = 64+v*12+np.sin(13*u)
    ridge = (10+2*np.sin(9*u)+1.4*np.sin(26*u)+.62*np.cos(53*u))*np.maximum(0, 1-u*u)
    rough = sum(.25**(.5*i)*np.sin(x*2**i+np.sin(y*.6))*np.cos(y*2**i) for i in range(5))
    z = 1+ridge*(1-abs(v)**.74)+rough
    grid = np.arange(rows*cols).reshape(rows, cols)[:-1, :-1].ravel()
    faces = np.concatenate((np.stack((grid, grid+1, grid+cols),1), np.stack((grid+1, grid+cols+1, grid+cols),1)))
    geometry("Windward ridges", np.stack((x,y,z),2).reshape(-1,3), faces, mat)
    geometry("Headland", np.stack((-y-14, x-55, 1+z*.74),2).reshape(-1,3), faces, mat)


def ocean():
    mat, tree, out = material("Pelagic water")
    position = node(tree, "NewGeometry").outputs["Position"]
    drift = node(tree, "Attribute", attribute_name="drift").outputs["Fac"]
    chart = node(tree, "CombineXYZ")
    plug(tree, drift, chart.inputs[0])
    flow = node(tree, "VectorMath", operation="SUBTRACT")
    plug(tree, position, flow.inputs[0])
    plug(tree, chart.outputs[0], flow.inputs[1])
    ribs = noise(tree, flow.outputs[0], 9, (.51, 5.3, .31), 3)
    chop = noise(tree, position, 4, (3, .7, 1.2), 5)
    bump = node(tree, "Bump")
    bump.inputs["Strength"].default_value = .23
    bump.inputs["Distance"].default_value = .007
    plug(tree, calc(tree, "ADD", ribs, calc(tree, "MULTIPLY", chop, .48)), bump.inputs["Height"])
    glass = node(tree, "BsdfGlass")
    glass.inputs["IOR"].default_value = 1.333
    glass.inputs["Roughness"].default_value = .035
    plug(tree, bump.outputs[0], glass.inputs["Normal"])
    foam = node(tree, "Attribute", attribute_name="foam").outputs["Fac"]
    lace = noise(tree, flow.outputs[0], 5.2, (1.3, 3.9, .61))
    height = node(tree, "SeparateXYZ")
    plug(tree, position, height.inputs[0])
    # Thin cell walls stretch along particle labels in the trough.
    warp = node(tree, "VectorMath", operation="MULTIPLY")
    plug(tree, flow.outputs[0], warp.inputs[0])
    warp.inputs[1].default_value = (1.45, 5.8, 2.8)
    net = node(tree, "TexVoronoi", feature="DISTANCE_TO_EDGE")
    plug(tree, warp.outputs[0], net.inputs["Vector"])
    net.inputs["Scale"].default_value = 1.8
    edge = ramp(tree, net.outputs["Distance"], .008, .053, (1,1,1), (0,0,0))
    tear = ramp(tree, lace, .41, .61, (0,0,0), (1,1,1))
    low = ramp(tree, height.outputs[2], 2.22, 3.13, (1,1,1), (0,0,0))
    wake = ramp(tree, foam, .005, .136, (.055,)*3, (1,)*3)
    streak = calc(tree, "MULTIPLY", edge, calc(tree, "MULTIPLY", low, tear))
    streak = calc(tree, "MULTIPLY", streak, wake)
    froth = calc(tree, "MULTIPLY", foam, calc(tree, "ADD", .28, lace))
    core = ramp(tree, froth, .21, .63, (0,0,0), (1,1,1))
    mix = node(tree, "MixShader")
    plug(tree, calc(tree, "MAXIMUM", core, streak), mix.inputs[0])
    # Approximate unresolved in-scattering with a broad return from
    # the interface. Keep the transmitted component path-length dependent.
    body = node(tree, "MixShader")
    body.inputs[0].default_value = .08
    plug(tree, glass.outputs[0], body.inputs[1])
    plug(tree, diffuse(tree, (.006,.36,.38,1)), body.inputs[2])
    # Ambient return from unresolved scattering increases toward
    # the aerated crest.
    tone = ramp(tree, height.outputs[2], 2.45, 4.52, (.001,.043,.063), (.01,.275,.245))
    ambient = node(tree, "Emission")
    normal = node(tree, "SeparateXYZ")
    plug(tree, node(tree, "NewGeometry").outputs["Normal"], normal.inputs[0])
    facing = ramp(tree, normal.outputs[2], -.42, .16, (1,)*3, (.31,)*3)
    brightness = calc(tree, "MAXIMUM", facing, ramp(tree, height.outputs[2], 3.65, 4.55, (.28,)*3, (1,)*3))
    plug(tree, brightness, ambient.inputs["Strength"])
    plug(tree, tone, ambient.inputs[0])
    fill = node(tree, "AddShader")
    plug(tree, body.outputs[0], fill.inputs[0])
    plug(tree, ambient.outputs[0], fill.inputs[1])
    plug(tree, fill.outputs[0], mix.inputs[1])
    plug(tree, diffuse(tree, (.89,.96,1,1)), mix.inputs[2])
    shadow = node(tree, "MixShader")
    plug(tree, node(tree, "LightPath").outputs["Is Shadow Ray"], shadow.inputs[0])
    plug(tree, mix.outputs[0], shadow.inputs[1])
    plug(tree, node(tree, "BsdfTransparent").outputs[0], shadow.inputs[2])
    plug(tree, shadow.outputs[0], out.inputs["Surface"])
    absorption = node(tree, "VolumeAbsorption")
    absorption.inputs["Color"].default_value = (.04,.83,.80,1)
    absorption.inputs["Density"].default_value = .74
    plug(tree, absorption.outputs[0], out.inputs["Volume"])
    return mat


def droplets():
    mat, tree, out = material("Aerated drops")
    plug(tree, diffuse(tree, (.89,.96,1,1)), out.inputs["Surface"])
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
    # Scatter a second, wider population through a sparse density grid.
    # Limit optical depth per particle so the fringe remains transparent.
    haze, nodes, output_node = material("Airborne mist")
    volume = node(nodes, "VolumeScatter")
    density = node(nodes, "Attribute", attribute_name="density").outputs["Fac"]
    pos = node(nodes, "NewGeometry").outputs["Position"]
    billow = noise(nodes, pos, 2.8, (1, 1, .84), 6)
    breakup = ramp(nodes, billow, .375, .625, (.035,)*3, (1.68,)*3)
    plug(nodes, calc(nodes, "MULTIPLY", density, breakup), volume.inputs["Density"])
    volume.inputs["Anisotropy"].default_value = .24
    volume.inputs["Color"].default_value = (.86,.95,1,1)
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
    group.links.new(assign.outputs[0], join.inputs[0])
    group.links.new(join.outputs[0], target.inputs[0])
    return mat, group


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


def place(index, eye, origin, lateral, vertices):
    shift = .355*index-3-origin
    side = 0 if lateral < 0 else min(4,max(0,2+(52-index)*.12))-lateral
    if view == "tube":
        camera.location = eye[:3]
        closing = min(1, max(0, (index-58)/10))
        aim(camera, (3.68+shift-.9*closing,-1-side,3.22-.42*closing))
    elif view == "sheet":
        target = sheet_target(vertices, shift, side)
        camera.location = target + (1.81, -1.6, -.68)
        aim(camera, target + (0, 0, .14))
    elif view == "collapse":
        camera.location = (8.35+shift,-5.7-side,2.85)
        aim(camera, (2.9+shift,-7.5-side,3.35))
    else:
        camera.location = (10.05+shift,-4.6-side,2.49)
        aim(camera, (2.65+shift,-7.45-side,3.28))


camera = obj("Rider", bpy.data.cameras.new("Rider"))
scene.camera = camera
camera.data.sensor_fit = "VERTICAL"
camera.data.angle = math.radians(48)
camera.data.clip_start = .025
camera.data.clip_end = 2000
lighting()
island()
water = ocean()
mist, points = droplets()
for index in range(int(first), int(last)+1):
    vertices, triangles, spray, eye, origin, lateral = read_frame(index)
    place(index, eye, origin, lateral, vertices)
    liquid = geometry("Wave", vertices[:,:3], triangles, water)
    attribute(liquid.data, "foam", vertices[:,6])
    attribute(liquid.data, "drift", vertices[:,7]-origin)
    blur(liquid, vertices[:,:3], vertices[:,3:6])
    objects = [liquid]
    if len(spray):
        spray = spray[np.isfinite(spray).all(axis=1) & (spray[:,3] > 0)]
        np.clip(spray[:,3], 0, .008, out=spray[:,3])
        distance = np.linalg.norm(spray[:,:3]-np.array(camera.location), axis=1)
        near = 1.05 if view == "tube" else .42
        spray[:,3] *= np.clip((distance-near)*.65, 0, .68)
        spray = spray[distance > near]
    if len(spray):
        cloud = geometry("Spray", spray[:,:3], None, mist)
        attribute(cloud.data, "radius_m", spray[:,3])
        # Kernel volume scales with projected drop area. Large surface
        # foam particles contribute less airborne mist than ejecta.
        radius = np.minimum(.112, .091*(spray[:,3]/.0016)**(2/3))
        attribute(cloud.data, "mist_radius", radius*np.where(spray[:,7] == 1, .41, 1))
        blur(cloud, spray[:,:3], spray[:,4:7])
        cloud.modifiers.new("Suspension", "NODES").node_group = points
        objects.append(cloud)
    scene.frame_set(1)
    scene.render.filepath = str((output/f"{index:05}.png").resolve())
    bpy.ops.render.render(write_still=True)
    for ob in objects:
        mesh = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.meshes.remove(mesh)
    for action in list(bpy.data.actions):
        if not action.users:
            bpy.data.actions.remove(action)
    print("Rendered", index, flush=True)
