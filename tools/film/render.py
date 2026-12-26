"""Render WIC2 from Blender's command line. All distances are metres."""
import json
import math
import os
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector

directory, view, first, last, output, samples = sys.argv[sys.argv.index("--") + 1:]
directory, output = Path(directory), Path(output)
meta = json.loads((directory / "scene.json").read_text())
if meta["format"] != "WIC2" or not 0 <= int(first) <= int(last) < len(meta["views"][view]):
    raise ValueError("Invalid cache or frame range")
output.mkdir(exist_ok=True, parents=True)
rng = np.random.default_rng(meta["seed"] & 0xffffffff)
preview = int(os.getenv("WATERY_WIDTH", "1280"))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.resolution_x = preview
scene.render.resolution_y = round(preview * 9 / 16)
scene.render.resolution_percentage = 100
scene.render.fps = 24
bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
scene.render.use_persistent_data = True
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = .065
scene.render.image_settings.file_format = "PNG"
scene.cycles.samples = int(samples)
scene.cycles.seed = meta["seed"] & 0x7fffffff
scene.cycles.use_animated_seed = False
scene.cycles.max_bounces = 10
scene.cycles.transmission_bounces = 8
scene.cycles.transparent_max_bounces = 12
scene.cycles.sample_clamp_indirect = 5
scene.cycles.use_denoising = os.getenv("WATERY_DENOISE", "1") != "0"
scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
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
# Some Linux builds return a blank render and retain the error in
# persistent data if the requested denoiser was compiled out.
if scene.cycles.use_denoising:
    import _cycles
    if not getattr(_cycles, "with_openimagedenoise", True):
        if scene.cycles.device == "GPU":
            scene.cycles.denoiser = "OPTIX"
        else:
            print("OpenImageDenoise unavailable, rendering without denoising")
            scene.cycles.use_denoising = False
scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = .56
scene.world = bpy.data.worlds.new("Sky")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get("Background")
background.inputs[0].default_value = (.032, .24, .62, 1)
background.inputs[1].default_value = .85

def obj(name, data):
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    return ob

def aim(ob, at):
    ob.rotation_euler = (Vector(at) - ob.location).to_track_quat("-Z", "Y").to_euler()

camera = obj("Camera", bpy.data.cameras.new("Camera"))
scene.camera = camera
camera.data.lens = 21
camera.data.clip_start = .008
sun = obj("Low sun", bpy.data.lights.new("Low sun", "SUN"))
sun.location = (-3.5, -1.6, 1.65)
aim(sun, (0, 0, 0))
sun.data.energy = 7
sun.data.color = (1, .84, .66)
sun.data.angle = .055

def shader(name, kind, color, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    out = tree.nodes.new("ShaderNodeOutputMaterial")
    bsdf = tree.nodes.new("ShaderNodeBsdf" + kind)
    bsdf.inputs["Base Color" if kind == "Principled" else "Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    tree.links.new(bsdf.outputs[0], out.inputs[0])
    return mat, bsdf, out

def grain(material, bsdf, scale, depth, stretch=(1, 1, 1)):
    tree = material.node_tree
    nodes, link = tree.nodes, tree.links.new
    coord = nodes.new("ShaderNodeTexCoord")
    mul = nodes.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = stretch
    link(coord.outputs["Object"], mul.inputs[0])
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 4
    link(mul.outputs[0], noise.inputs[0])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = depth
    link(noise.outputs["Fac"], bump.inputs["Height"])
    if bsdf.inputs["Normal"].is_linked:
        link(bsdf.inputs["Normal"].links[0].from_socket, bump.inputs["Normal"])
    link(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return noise
def geometry(name, xyz, triangles, material, smooth=True):
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(xyz))
    mesh.vertices.foreach_set("co", np.ascontiguousarray(xyz, dtype=np.float32).ravel())
    mesh.loops.add(3 * len(triangles))
    mesh.loops.foreach_set("vertex_index", np.ascontiguousarray(triangles, dtype=np.int32).ravel())
    mesh.polygons.add(len(triangles))
    mesh.polygons.foreach_set("loop_start", np.arange(0, len(triangles)*3, 3, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.full(len(triangles), smooth, dtype=bool))
    mesh.update(calc_edges=True)
    mesh.materials.append(material)
    return obj(name, mesh)


for i, (x, y, z, yaw, pitch) in enumerate(meta["views"][view]):
    camera.location = (x, -z, y)
    camera.rotation_euler = (math.pi/2 + pitch, 0, -yaw)
    for prop in ("location", "rotation_euler"):
        camera.keyframe_insert(data_path=prop, frame=i)


def box(name, at, size, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    ob.data.materials.append(material)
    return ob

def node(mat, kind):
    return mat.node_tree.nodes.new("ShaderNode" + kind)

def connect(mat, source, target):
    mat.node_tree.links.new(source, target)

def veil(mat, out, surface, opacity):
    mix = node(mat, "MixShader")
    connect(mat, node(mat, "BsdfTransparent").outputs[0], mix.inputs[1])
    connect(mat, surface.outputs[0], mix.inputs[2])
    if isinstance(opacity, float):
        mix.inputs[0].default_value = opacity
    else:
        connect(mat, opacity, mix.inputs[0])
    connect(mat, mix.outputs[0], out.inputs[0])

h = meta["marks"]["thickness"]
ice, glass, out = shader("Black ice", "Glass", (1, 1, 1), .004)
glass.inputs["IOR"].default_value = 1.31
grain(ice, glass, .68, .00048)
# The lower boundary is ice to water, not ice to air. On exit Cycles
# inverts this ratio. Keep refraction out of direct-light visibility.
base, lower, _ = shader("Submerged face", "Glass", (1, 1, 1), .17)
lower.inputs["IOR"].default_value = 1.31/1.333
slab = box("Sheet", (0, 0, -h/2), (180, 180, h), ice)
slab.data.materials.append(base)
for poly in slab.data.polygons:
    if poly.normal.z < 0:
        poly.material_index = 1
slab.visible_shadow = False

mist = bpy.data.materials.new("Water")
mist.use_nodes = True
tree = mist.node_tree
tree.nodes.clear()
out = node(mist, "OutputMaterial")
add = node(mist, "AddShader")
absorb = node(mist, "VolumeAbsorption")
absorb.inputs["Color"].default_value = (*[1-c for c in meta["loss"]], 1)
absorb.inputs["Density"].default_value = .88
scatter = node(mist, "VolumeScatter")
scatter.inputs["Color"].default_value = (.24, .97, .92, 1)
# Large suspended silt banks vary slowly along the light path.
def field(mat, position, scale, detail=2):
    noise = node(mat, "TexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = detail
    connect(mat, position, noise.inputs["Vector"])
    return noise.outputs["Fac"]

def remap(mat, source, start, end, low, high):
    m = node(mat, "MapRange")
    for i, value in enumerate((start, end, low, high), 1):
        m.inputs[i].default_value = value
    connect(mat, source, m.inputs[0])
    return m.outputs[0]

point = node(mist, "NewGeometry").outputs["Position"]
stretch = node(mist, "VectorMath")
stretch.operation = "MULTIPLY"
stretch.inputs[1].default_value = (1, 1, .19)
connect(mist, point, stretch.inputs[0])
bank = field(mist, stretch.outputs[0], .38)
density = remap(mist, bank, .31, .68, .022, .135)
connect(mist, density, scatter.inputs["Density"])
scatter.inputs["Anisotropy"].default_value = .82
for i, part in enumerate((absorb, scatter)):
    connect(mist, part.outputs[0], add.inputs[i])
glow = node(mist, "Emission")
glow.inputs[0].default_value = (.0006, .024, .031, 1)
connect(mist, remap(mist, bank, .31, .68, .28, 1.43), glow.inputs["Strength"])
sum_shader = node(mist, "AddShader")
connect(mist, add.outputs[0], sum_shader.inputs[0])
connect(mist, glow.outputs[0], sum_shader.inputs[1])
connect(mist, sum_shader.outputs[0], out.inputs["Volume"])
box("Lake", (0, 0, -9-h), (178, 178, 18), mist)
scene.cycles.volume_bounces = 2
scene.cycles.volume_step_rate = 1.5
scene.cycles.volume_max_steps = 96

wood, bark, _ = shader("Silt", "Principled", (.49, .57, .15), .92)
# Use metre coordinates so stretched instances do not stretch the coat.
surface_point = node(wood, "NewGeometry").outputs["Position"]
patch = field(wood, surface_point, 3.8, 3)
fibre = field(wood, surface_point, 108, 2)
fuzz = node(wood, "Bump")
fuzz.inputs["Distance"].default_value = .002
connect(wood, fibre, fuzz.inputs["Height"])
connect(wood, fuzz.outputs[0], bark.inputs["Normal"])
bark.inputs["Sheen Weight"].default_value = .085
dye = node(wood, "ValToRGB")
dye.color_ramp.elements[0].position = .36
dye.color_ramp.elements[0].color = (.058, .12, .028, 1)
dye.color_ramp.elements[1].position = .72
dye.color_ramp.elements[1].color = (.91, .79, .138, 1)
connect(wood, patch, dye.inputs[0])
n = meta["n"]
light = np.fromfile(directory/"light.bin", dtype=np.uint8).reshape(3, n, n)
image = bpy.data.images.new("Flux", n, n, float_buffer=True)
image.colorspace_settings.name = "Non-Color"
pixels = np.ones((n, n, 4), dtype=np.float32)
pixels[:, :, :3] = (light.transpose(1, 2, 0)/72)**2
image.pixels.foreach_set(pixels.ravel())
uv = node(wood, "VectorMath")
uv.operation = "MULTIPLY"
uv.inputs[1].default_value = (.125, -.125, 1)
connect(wood, node(wood, "NewGeometry").outputs["Position"], uv.inputs[0])
tex = node(wood, "TexImage")
tex.image = image
connect(wood, uv.outputs[0], tex.inputs[0])
channels = node(wood, "SeparateXYZ")
connect(wood, tex.outputs[0], channels.inputs[0])
def blend(a, b, weight, method="MIX"):
    m = node(wood, "MixRGB")
    m.blend_type = method
    if isinstance(weight, float):
        m.inputs[0].default_value = weight
    else:
        connect(wood, weight, m.inputs[0])
    connect(wood, a, m.inputs[1])
    connect(wood, b, m.inputs[2])
    return m.outputs[0]

pos = node(wood, "SeparateXYZ")
connect(wood, uv.outputs[0], pos.inputs[0])
flux = channels.outputs[0]
for k, (near, far) in enumerate(((1, 3), (3, 7))):
    f = node(wood, "MapRange")
    f.inputs[1].default_value = -near
    f.inputs[2].default_value = -far
    connect(wood, pos.outputs[2], f.inputs[0])
    flux = blend(flux, channels.outputs[k+1], f.outputs[0])
tint = blend(dye.outputs[0], flux, .55, "MULTIPLY")
connect(wood, tint, bark.inputs[0])
connect(wood, tint, bark.inputs["Emission Color"])
bark.inputs["Emission Strength"].default_value = .25

def rod(name, rows, sides, material, taper=.68):
    rows = np.array(rows)
    p, q = rows[:, :3], rows[:, 3:6]
    axis = q-p
    right = np.cross(axis, [1, .34, .22])
    up = np.cross(axis, right)
    angles = np.arange(sides)*2*math.pi/sides
    ring = sum((v/np.linalg.norm(v, axis=1)[:, None])[:, None, :]*a[None, :, None]
               for v, a in ((right, np.cos(angles)), (up, np.sin(angles))))
    ring *= rows[:, None, 6:7]
    xyz = np.concatenate((p[:, None]+ring, q[:, None]+taper*ring), axis=1)
    a = np.arange(len(p))[:, None]*2*sides+np.arange(sides)
    b = a+1-(a%sides == sides-1)*sides
    faces = np.stack((a, b, a+sides, b, b+sides, a+sides), axis=2)
    return geometry(name, xyz.reshape(-1, 3), faces.reshape(-1, 3), material)

def bottom(x, y):
    return -10.3 + .94*np.sin(.39*x+.08*y) + .57*np.cos(.27*y-.4*x) + .13*np.sin(x*2+y)

sand, mud, _ = shader("Lake sediment", "Principled", (.085, .116, .056), .94)
grain(sand, mud, 5, .024)
bed_rng = np.random.default_rng(meta["seed"] & 0xffffffff)
bx, by = np.meshgrid(np.linspace(-40, 40, 401), np.linspace(-40, 40, 401))
bz = bottom(bx, by) + bed_rng.normal(0, .018, bx.shape)
idx = np.arange(bx.size).reshape(bx.shape)[:-1, :-1].ravel()
triangles = np.stack((idx, idx+1, idx+401, idx+401, idx+1, idx+402), axis=1)
geometry("Bed", np.stack((bx, by, bz), axis=2).reshape(-1, 3), triangles.reshape(-1, 3), sand)
debris = []
for x, y, a, length in bed_rng.uniform((-16,-10,0,.08), (16,26,6.28,1.3), (4300,4)):
    u, v = x + length*math.cos(a), y + length*math.sin(a)
    debris.append((x,y,bottom(x,y),u,v,bottom(u,v)+.028,bed_rng.uniform(.008,.04)))
rod("Driftwood", debris, 4, sand)

def world(p):
    return Vector((p[0], -p[2], p[1]))

# Share rough, tapered boles with thousands of individual algal tufts.
def snag(kind):
    verts, faces = [], []
    m, count = 32, 192
    # Interpolate radial swells across adjacent rings and the angular seam.
    knots = rng.normal(0, .13, (54, 13))
    knots[:, -1] = knots[:, 0]
    broken = kind%3 == 2
    for j in range(count):
        t = j/(count-1)
        for k in range(m):
            a = (k+rng.uniform(-.27,.27))*math.tau/m
            u, v = k*12/m, t*52
            col, row = int(u), int(v)
            f, g = u-col, v-row
            lo, hi = knots[row:row+2, col:col+2] @ (1-f, f)
            radius = (1-(.36 if broken else .82)*t)*(1+lo*(1-g)+hi*g+rng.normal(0,.019))
            radius *= 1+.43*math.exp(-t*48)
            bend = math.sin(math.pi*t)
            x = radius*math.cos(a)+bend*.42*math.cos(kind)
            y = radius*math.sin(a)+bend*.56*math.sin(kind)
            # Fractured ends recede into the stem, including at the ice.
            cutback = (.044 if broken else .005)*rng.random()**3*max(0, 1-18*(1-t))
            jitter = rng.uniform(-.0014, .0014) if 0 < j < count-1 else 0
            verts.append((x, y, t + jitter - cutback))
            if j:
                i = j*m+k
                b = j*m+(k+1)%m
                faces.extend(((i-m, b-m, i), (b-m, b, i)))
    for k in range(1, m-1):
        a = (count-1)*m
        faces.extend(((0, k+1, k), (a, a+k, a+k+1)))
    # Low, rounded cushions following the bark, separated by bare patches.
    for index in rng.integers(0, m*(count-1), 2000):
        x, y, z = verts[index]
        angle = math.tau*(index%m)/m
        if math.sin(42*z+kind)+math.cos(3*angle-16*z) < .24:
            continue
        radius = rng.uniform(.033,.13)*(1-.66*z)
        start = len(verts)
        for level, scale in ((-.23, 1), (.48, .73), (.78, .27)):
            for k in range(6):
                a = math.tau*k/6
                tangent = math.cos(a)*scale
                verts.append((x+radius*(level*math.cos(angle)-tangent*math.sin(angle)),
                              y+radius*(level*math.sin(angle)+tangent*math.cos(angle)),
                              z+radius*scale*.024*math.sin(a)))
        for k in range(6):
            i, j = start+k, start+(k+1)%6
            faces.extend(((i,j,j+6),(i,j+6,i+6),(i+6,j+6,j+12),(i+6,j+12,i+12)))
        for k in range(1,5):
            faces.append((start+12,start+12+k,start+13+k))
    return geometry("Snag", verts, faces, wood)

variants = [snag(k) for k in range(9)]
twigs = []
fibres = []
detail = np.random.default_rng(meta["seed"] & 0xffffffff)
def branch(origin, direction, radius, length, curl, fork=False):
    a = origin
    for j in range(6):
        direction = (direction + curl*.24).normalized()
        b = a + direction*length/6
        if b.z > -h-.05:
            break
        twigs.append((*a, *b, radius))
        if fork and j in (2,4):
            branch(b, (direction+Vector(detail.normal(0,.54,3))).normalized(),
                   radius*.49, length*.4, -curl)
        a = b
        radius *= .71

for i, row in enumerate(meta["wood"]):
    a, b, r = world(row), world(row[3:]), row[-1]
    if r < .028:
        twigs.append((*a, *b, r))
        continue
    ob = obj("Bole", variants[(i//9)%len(variants)].data)
    ob.location = a
    ob.rotation_euler = (b-a).to_track_quat("Z", "Y").to_euler()
    ob.scale = (r, r, (b-a).length)
    if min(abs(a.x),abs(b.x)) > 11 or min(a.y,b.y) > 22:
        continue
    axis = b-a
    rotation = ob.rotation_euler.to_matrix()
    if i%7 == 0:
        # A packed fan at the base, thinning to individual root tips.
        for j in range(22):
            angle = j*2.4
            lateral = rotation @ Vector((math.cos(angle), math.sin(angle), -.35))
            branch(a, lateral, r*.39, detail.uniform(2,7)*r, -axis.normalized(), j%4==0)
    if i%5 == 0 or i < 65:
        for j in range(18):
            angle = j*2.4
            lateral = rotation @ Vector((math.cos(angle), math.sin(angle), .3))
            branch(a+axis*detail.uniform(.28,.99), lateral, r*.083,
                   detail.uniform(.12,1.08), Vector(detail.normal(0,.65,3)), True)
    if max(a.z,b.z) > -3.2:
        for k in detail.integers(0, 192*32, 90):
            start = ob.data.vertices[k].co
            p = a + rotation @ Vector((start.x*r,start.y*r,start.z*axis.length))
            length = detail.uniform(.012,.115)
            for j in range(4):
                q = p+Vector((.004*math.sin(j+k), .003, -length*.25))
                fibres.append((*p,*q,.0016*(1-j*.21)))
                p = q
for v in variants:
    bpy.data.objects.remove(v, do_unlink=True)
rod("Roots", twigs, 5, wood)
if fibres:
    rod("Filaments", fibres, 3, wood)

white, white_bs, _ = shader("Rime", "Principled", (.96, .99, 1), .31)
white_bs.inputs["Emission Color"].default_value = (.61, .8, 1, 1)
spark = node(white, "Attribute")
spark.attribute_name = "glint"
connect(white, spark.outputs["Fac"], white_bs.inputs["Emission Strength"])
bubble, air, out = shader("Air", "Glass", (1, 1, 1), .04)
air.inputs["IOR"].default_value = 1/1.31
for mat, data in ((white, [(x, .00015, z, r, r*.52) for x,z,r in meta["marks"]["chips"]]),
                  (bubble, meta["marks"]["air"])):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2 if mat == bubble else 1)
    source = bpy.context.object
    xyz = np.array([v.co[:] for v in source.data.vertices])
    faces = np.array([f.vertices[:] for f in source.data.polygons])
    bpy.data.objects.remove(source, do_unlink=True)
    cloud = np.array(data)
    points = xyz[None]*cloud[:, None, [3,3,4]]+cloud[:, None, [0,2,1]]*[1,-1,1]
    ids = faces[None]+np.arange(len(data))[:, None, None]*len(xyz)
    ob = geometry(mat.name, points.reshape(-1, 3), ids.reshape(-1, 3), mat)
    ob.visible_shadow = False
    if mat == white:
        highlights = ob.data.attributes.new("glint", "FLOAT", "POINT")
        emission = np.empty((len(data), len(xyz)), dtype=np.float32)

cut, bs, out = shader("Score", "Principled", (.92, 1, 1), .26)
veil(cut, out, bs, .29)
rod("Scratches", [(x,-z,.0002,u,-v,.0002,.00052) for x,z,u,v in meta["marks"]["cuts"]], 3, cut, 1)
fault, bs, out = shader("Cleavage", "Principled", (.72, .94, 1), .11)
back = node(fault, "NewGeometry").outputs["Backfacing"]
weight = node(fault, "MapRange")
weight.inputs[3].default_value = .012
weight.inputs[4].default_value = .21
connect(fault, back, weight.inputs[0])
veil(fault, out, bs, weight.outputs[0])
verts, faces = [], []
for x,z,u,v in meta["marks"]["faults"]:
    i = len(verts)
    verts.extend(((x,-z,-.001),(u,-v,-.001),(x,-z,.001-h),(u,-v,.001-h)))
    faces.extend(((i,i+1,i+2),(i+1,i+3,i+2)))
geometry("Faults", verts, faces, fault, False).visible_shadow = False

# Wind-packed apron, rising inland. Keep tree bases inside the snow.
xs, ys = np.meshgrid(np.linspace(-90, 90, 721), np.linspace(-1, 1, 90))
edge = 29 + 1.15*np.sin(xs*.19) + .36*np.sin(xs*.77)
shore = edge + np.where(ys < 0, ys*1.1, ys*32)
relief = (.24 + .13*np.sin(xs*.48+ys*9) + .08*np.cos(xs*2.7+ys*21)
          + .04*rng.normal(size=xs.shape))
height = relief + np.minimum(ys, 0)*.59 + np.maximum(ys, 0)*3.1
grid = np.arange(xs.size).reshape(xs.shape)[:-1, :-1].ravel()
w = xs.shape[1]
tri = np.stack((grid, grid+1, grid+w, grid+w, grid+1, grid+w+1), axis=1)
snow, _, _ = shader("Snow", "Principled", (.93, .97, 1), .88)
geometry("Snow", np.stack((xs, shore, height), axis=2).reshape(-1,3), tri.reshape(-1,3), snow)
fir, _, _ = shader("Needles", "Principled", (.089, .081, .025), .94)
for group in range(8):
    rows = [(0,0,0,0,0,1,.009)]
    for j in range(340):
        a = j*2.4
        z = rng.uniform(.11, .99)
        r = rng.uniform(.045,.127)*(1-z)**.63
        x,y = math.cos(a)*r, math.sin(a)*r
        rows.append((0,0,z,x,y,z-r*.38,.009))
        for t in (.42,.65,.82,1):
            rows.append((x*t,y*t,z-r*t*.38,x*t+rng.normal()*.009,y*t+rng.normal()*.009,z-r*t*.38-.035,.007))
    source = rod("Fir", rows, 4, fir, .13)
    for x,y,z,height in meta["trees"][group::8]:
        ob = obj("Pine", source.data)
        ob.location = (x,-z,max(0, (-z-32)*.093)-.44)
        ob.scale = (height,)*3
        ob.rotation_euler.z = x
    bpy.data.objects.remove(source, do_unlink=True)

def complete_png(path):
    # Reject interrupted outputs from earlier runs before skipping a frame.
    if not path.is_file() or path.stat().st_size < 20:
        return False
    with path.open("rb") as stream:
        if stream.read(8) != b"\x89PNG\r\n\x1a\n":
            return False
        stream.seek(-12, 2)
        return stream.read() == bytes.fromhex("0000000049454e44ae426082")


for index in range(int(first), int(last)+1):
    path = output.resolve()/f"{index:05}.png"
    if os.getenv("WATERY_RESUME") == "1" and complete_png(path):
        continue
    emission.fill(2.4)
    hits = meta["sparkles"][view][index]
    for chip, intensity in zip(hits[::2], hits[1::2]):
        emission[chip] += intensity*.42
    highlights.data.foreach_set("value", emission.ravel())
    scene.frame_set(index)
    pending = path.with_suffix(".part.png")
    scene.render.filepath = str(pending)
    result = bpy.ops.render.render(write_still=True)
    if "FINISHED" not in result or not complete_png(pending):
        raise RuntimeError(f"Incomplete frame {index}")
    pending.replace(path)
