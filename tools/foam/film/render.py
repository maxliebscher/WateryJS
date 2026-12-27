"""Render WFP1 from Blender's command line. Mesh coordinates use the scene scale."""
from functools import lru_cache
import json
import math
import os
from pathlib import Path
import struct
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Vector

directory, view, first, last, output, samples = sys.argv[sys.argv.index("--") + 1:]
directory, output = Path(directory), Path(output)
meta = json.loads((directory / "scene.json").read_text())
art = meta.get("art")
def blender_xyz(position):
    x,y,z = position
    return (x,-z,y)

mesh_res = meta.get("mesh")
scale = meta.get("metresPerUnit",1)
bay = scale==2
period = meta.get("chartFrames",24)
output.mkdir(exist_ok=True, parents=True)
rng = np.random.default_rng(meta["seed"] & 0xffffffff)
preview = int(os.getenv("WATERY_WIDTH", "1280"))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.scale_length = scale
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
if mesh_res:
    scene.cycles.volume_bounces = 2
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
scene.view_settings.exposure = 1.12 if mesh_res else .55
scene.world = bpy.data.worlds.new("Sky")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get("Background")
background.inputs[0].default_value = (.24, .425, .68, 1)
background.inputs[1].default_value = .95 if mesh_res else .64

def obj(name, data):
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    return ob

def aim(ob, at):
    ob.rotation_euler = (Vector(at) - ob.location).to_track_quat("-Z", "Y").to_euler()

camera = obj("Camera", bpy.data.cameras.new("Camera"))
scene.camera = camera
camera.data.lens = 39
camera.data.clip_start = .008
camera.location = (-.168, -1.33, .408)
aim(camera, (-.279, -.265, .082))
shot = None
if art:
    cameras = art["cameras"]
    shot = cameras["channel" if view in ("clay","foam-only") else view]
bay_pass = bay and view in ("clay","foam-only")
if shot or bay_pass or view in ("gap","lee","cove","bay"):
    if not mesh_res:
        raise ValueError("These cameras need a mesh bake")
    camera.data.lens = 50 if bay else 35 if view!="lee" else 40
    camera.data.dof.use_dof = True
    camera.data.dof.aperture_fstop = 18 if bay else 9
elif view == "raft-close":
    camera.location = (-.495, -.785, .41)
    aim(camera, (-.50, -.217, .075))
elif view in ("eye", "far"):
    camera.location = (.4, -3 if view == "eye" else -5.7, 1.7)
    aim(camera, (0, -.5, 0))
elif view not in ("rock", "clay", "foam-only"):
    raise ValueError("Unknown view " + view)
if view in ("rock","raft-close"):
    camera.data.dof.use_dof = True
    camera.data.dof.focus_distance = 1.07 if view=="rock" else .62
    camera.data.dof.aperture_fstop = 6.3 if view=="rock" else 11
sun = obj("Low sun", bpy.data.lights.new("Low sun", "SUN"))
sun.location = (-3.7,-2.4,2.1) if bay else (-4, -1.32, 1.82) if mesh_res else (-3.5, -1.6, 1.65)
if art:
    sun.location = blender_xyz(art["sun"])
aim(sun, (0, 0, 0))
sun.data.energy = 3.6
sun.data.color = (1,.74,.47) if mesh_res else (1, .84, .66)
sun.data.angle = .055
if art:
    sun.data.energy = art["energy"]
    sun.data.color = art["sunColor"]
    scene.view_settings.exposure = .56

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

water, interface, surface = shader("Sea water", "Glass" if mesh_res else "Refraction", (1, 1, 1), .019)
interface.inputs["IOR"].default_value = 1.333
absorb = water.node_tree.nodes.new("ShaderNodeVolumeAbsorption")
absorb.inputs["Color"].default_value = (.08,.74,.815,1) if mesh_res else (.07, .72, .73, 1)
absorb.inputs["Density"].default_value = 2.45*scale if mesh_res else 3.65
water.node_tree.links.new(absorb.outputs[0], surface.inputs["Volume"])
# Let direct lighting traverse the dielectric boundary on shadow rays.
# Absorption still applies throughout the path inside the liquid.
nodes = water.node_tree.nodes
link = water.node_tree.links.new
mix = nodes.new("ShaderNodeMixShader")
link(nodes.new("ShaderNodeLightPath").outputs["Is Shadow Ray"], mix.inputs[0])
link(nodes.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[2])
link(mix.outputs[0], surface.inputs[0])
trains = []
if mesh_res:
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from waves import sea,sky
    if art:
        tree = scene.world.node_tree
        split = tree.nodes.new("ShaderNodeSeparateXYZ")
        tree.links.new(tree.nodes.new("ShaderNodeTexCoord").outputs["Normal"],split.inputs[0])
        horizon = tree.nodes.new("ShaderNodeMixRGB")
        horizon.inputs[1].default_value = (*art["horizon"],1)
        horizon.inputs[2].default_value = (*art["sky"],1)
        gradient = tree.nodes.new("ShaderNodeMath")
        gradient.operation = "MULTIPLY"
        gradient.use_clamp = True
        gradient.inputs[1].default_value = -2.6
        tree.links.new(split.outputs["Z"],gradient.inputs[0])
        tree.links.new(gradient.outputs[0],horizon.inputs[0])
        tree.links.new(horizon.outputs[0],background.inputs[0])
        background.inputs[1].default_value = .64
    else:
        sky(scene.world,background)
    wind = sea(water,scale,interface,meta["seed"])
    link(interface.outputs[0],mix.inputs[1])
else:
    # Separate the micro-slope of the reflecting surface from the much
    # smoother transmitted path through the resolved liquid mesh.
    glint = nodes.new("ShaderNodeBsdfAnisotropic")
    glint.inputs["Roughness"].default_value = .024
    glint.inputs["Color"].default_value = (1,1,1,1)
    fresnel = nodes.new("ShaderNodeFresnel")
    fresnel.inputs["IOR"].default_value = 1.333
    boundary_mix = nodes.new("ShaderNodeMixShader")
    link(fresnel.outputs[0], boundary_mix.inputs[0])
    link(interface.outputs[0], boundary_mix.inputs[1])
    link(glint.outputs[0], boundary_mix.inputs[2])
    link(boundary_mix.outputs[0], mix.inputs[1])
    grain(water, glint, 10*scale, .00112/scale, (.28, 4.1, 1))
    grain(water, glint, 33*scale, .00037/scale, (.38, 3.55, 1))
    grain(water, glint, 102, .000053)
    # Two wind trains, each warped by broadband noise. Phase speed follows
    # gravity-capillary dispersion. Evaluate the slope in physical coordinates.
    for length, slope, amplitude in ((.041,.13,.00048),(.016,-.19,.00014)):
        coord = nodes.new("ShaderNodeTexCoord")
        axis = nodes.new("ShaderNodeVectorMath")
        axis.operation = "DOT_PRODUCT"
        axis.inputs[1].default_value = (slope,1,.08)
        link(coord.outputs["Object"],axis.inputs[0])
        band = nodes.new("ShaderNodeTexWave")
        band.wave_type = "BANDS"
        band.bands_direction = "X"
        band.inputs["Scale"].default_value = 2*math.pi*scale/(20*length)
        band.inputs["Distortion"].default_value = 7
        band.inputs["Detail Scale"].default_value = .095
        direction = nodes.new("ShaderNodeCombineXYZ")
        link(axis.outputs["Value"],direction.inputs[0])
        across = nodes.new("ShaderNodeSeparateXYZ")
        link(coord.outputs["Object"],across.inputs[0])
        link(across.outputs["X"],direction.inputs[1])
        link(direction.outputs[0],band.inputs[0])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Distance"].default_value = amplitude
        link(band.outputs["Fac"],bump.inputs["Height"])
        link(glint.inputs["Normal"].links[0].from_socket,bump.inputs["Normal"])
        link(bump.outputs["Normal"],glint.inputs["Normal"])
        k = 2*math.pi/length
        trains.append((band.inputs["Phase Offset"],math.sqrt(9.81*k+.000073*k**3)))
    link(glint.inputs["Normal"].links[0].from_socket,fresnel.inputs["Normal"])
clay = shader("Clay", "Principled", (.49, .49, .49), .46)[0]
black = shader("Isolation", "Diffuse", (0, 0, 0), 1)[0]
stone, rock_bsdf, _ = shader("Granite", "Principled", (.32, .29, .26), .76)
matrix = grain(stone, rock_bsdf, 68, .006)
pits = grain(stone, rock_bsdf, 232, .0019)
crystal = stone.node_tree.nodes.new("ShaderNodeValToRGB")
crystal.color_ramp.elements[0].position = .58
crystal.color_ramp.elements[1].position = .68
stone.node_tree.links.new(pits.outputs["Fac"],crystal.inputs[0])
stone.node_tree.links.new(crystal.outputs[0],rock_bsdf.inputs["Coat Weight"])
rock_bsdf.inputs["Coat Roughness"].default_value = .065
tree = stone.node_tree
wet = tree.nodes.new("ShaderNodeAttribute")
wet.attribute_name = "film"
def ramp(attr, low, high, socket):
    node = tree.nodes.new("ShaderNodeValToRGB")
    node.color_ramp.elements[0].color = (*low, 1)
    node.color_ramp.elements[1].color = (*high, 1)
    tree.links.new(attr.outputs["Fac"], node.inputs[0])
    tree.links.new(node.outputs[0], rock_bsdf.inputs[socket])
ramp(wet, art["stone"] if art else (.38,.343,.285) if bay else (.122,.122,.129) if mesh_res else (.315, .248, .187), tuple(.16*v for v in art["stone"]) if art else (.026,.023,.021) if mesh_res else (.018, .021, .025), "Base Color")
# Coarse mineral flecks vary diffuse reflectance even on dry faces.
mineral = tree.nodes.new("ShaderNodeValToRGB")
mineral.color_ramp.elements[0].position = .396
mineral.color_ramp.elements[0].color = (.19,.21,.23,1)
mineral.color_ramp.elements[1].position = .565
tree.links.new(matrix.outputs["Fac"],mineral.inputs[0])
tint = tree.nodes.new("ShaderNodeMixRGB")
tint.blend_type = "MULTIPLY"
tint.inputs[0].default_value = .58
tree.links.new(rock_bsdf.inputs["Base Color"].links[0].from_socket,tint.inputs[1])
tree.links.new(mineral.outputs[0],tint.inputs[2])
tree.links.new(tint.outputs[0],rock_bsdf.inputs["Base Color"])
if not mesh_res:
    ramp(wet, (.47,)*3, (.073,)*3, "Roughness")
foam, milky, _ = shader("Fine air", "Principled", (.61, .75, .82), .31)
milky.inputs["Subsurface Weight"].default_value = .08 if mesh_res else .34
milky.inputs["Subsurface Scale"].default_value = .0006
milky.inputs["Transmission Weight"].default_value = .12
milky.inputs["IOR"].default_value = 1.333
milky.inputs["Roughness"].default_value = .069
opacity = foam.node_tree.nodes.new("ShaderNodeAttribute")
opacity.attribute_name = "opacity"
if mesh_res:
    # Under a fold only the scattering cloud should be visible. Exclude
    # the surface lens from rays already transmitted through the liquid.
    rays = foam.node_tree.nodes.new("ShaderNodeLightPath")
    visible = foam.node_tree.nodes.new("ShaderNodeMath")
    visible.operation = "LESS_THAN"
    visible.inputs[1].default_value = .5
    foam.node_tree.links.new(rays.outputs["Transmission Depth"],visible.inputs[0])
    alpha = foam.node_tree.nodes.new("ShaderNodeMath")
    alpha.operation = "MULTIPLY"
    foam.node_tree.links.new(visible.outputs[0],alpha.inputs[0])
    foam.node_tree.links.new(opacity.outputs["Fac"],alpha.inputs[1])
    foam.node_tree.links.new(alpha.outputs[0],milky.inputs["Alpha"])
else:
    foam.node_tree.links.new(opacity.outputs["Fac"],milky.inputs["Alpha"])
milk = foam.node_tree.nodes.new("ShaderNodeValToRGB")
milk.color_ramp.elements[0].color = (.19,.34,.44,1)
milk.color_ramp.elements[1].position = .77
milk.color_ramp.elements[1].color = (.91,.967,1,1)
if mesh_res:
    milk.color_ramp.elements.new(.47).color = (.42,.615,.59,1)
foam.node_tree.links.new(opacity.outputs["Fac"],milk.inputs[0])
foam.node_tree.links.new(milk.outputs[0],milky.inputs["Base Color"])
milky.inputs["Coat Weight"].default_value = .33
milky.inputs["Coat Roughness"].default_value = .047
# Millimetre menisci below the geometric tessellation limit. Evaluate
# each material chart separately so chart resets never sweep through UVs.
def microfilm():
    nodes,link = foam.node_tree.nodes,foam.node_tree.links.new
    mix = nodes.new("ShaderNodeMixRGB")
    for slot,name in ((2,"current"),(1,"alternate")):
        attr = nodes.new("ShaderNodeAttribute")
        attr.attribute_name = name
        cells = nodes.new("ShaderNodeTexVoronoi")
        cells.inputs["Scale"].default_value = 415*scale
        link(attr.outputs["Vector"],cells.inputs["Vector"])
        link(cells.outputs["Distance"],mix.inputs[slot])
    bump = nodes.new("ShaderNodeBump")
    bump.invert = True
    bump.inputs["Strength"].default_value = .52
    bump.inputs["Distance"].default_value = .00043/scale
    link(mix.outputs[0],bump.inputs["Height"])
    link(bump.outputs["Normal"],milky.inputs["Normal"])
    link(bump.outputs["Normal"],milky.inputs["Coat Normal"])
    return mix.inputs[0]


chart_weight = microfilm()
drop = shader("Spray", "Glass", (1, 1, 1), .028)
drop[1].inputs["IOR"].default_value = 1.333
if art:
    # Thin, unresolved clusters scatter sky light into the camera.
    # Preserve the clear glass material on individual larger drops.
    mist, scatter, _ = shader("Spindrift", "Principled", (.63,.78,.82), .24)
    scatter.inputs["Transmission Weight"].default_value = .38
    scatter.inputs["IOR"].default_value = 1.333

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

def blur(ob, xyz, speed):
    # Rebuild each time sample on a common topology inside this shutter.
    ob.shape_key_add(name="Open")
    key = ob.shape_key_add(name="Close")
    key.data.foreach_set("co", np.ascontiguousarray(xyz + speed/24, dtype=np.float32).ravel())
    for frame, value in ((0, 0), (2, 1)):
        key.value = value
        key.keyframe_insert(data_path="value", frame=frame)
    ob.data.shape_keys.key_blocks[0].data.foreach_set("co", np.ascontiguousarray(xyz - speed/24, dtype=np.float32).ravel())

def ico(level):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=level, radius=1)
    bm.verts.index_update()
    xyz = np.array([v.co[:] for v in bm.verts], np.float32)
    tris = np.array([[v.index for v in face.verts] for face in bm.faces], np.int32)
    bm.free()
    return xyz, tris

templates = [None, ico(1), ico(2), ico(3)]
def copies(tris, stride, count):
    offsets = np.arange(count, dtype=np.int32)[:, None, None] * stride
    return (tris[None] + offsets).reshape(-1, 3)

def spheres(name, points, material, level):
    base, tris = templates[level]
    positions = (points[:, None, :3] + base[None]*points[:, None, 3:4]).reshape(-1, 3)
    ob = geometry(name, positions, copies(tris, len(base), len(points)), material)
    blur(ob, positions, np.repeat(points[:, 4:7], len(base), axis=0))
    return ob

def bed(x, y):
    # Cover the voxelised bottom boundary from inside the water.
    return -.316 + .019*np.sin(11*x-y)*np.cos(14*y) + .045*np.exp(-8*(y+.1)**2)


def stones(name, count, scale, color):
    base, tris = templates[3 if scale > .03 else 2]
    center = rng.uniform((-1.4, -1.6, -.36), (1.4, .55, -.34), (count, 1, 3))
    center[:,:,2] = bed(center[:,:,0], center[:,:,1])
    radius = scale*rng.uniform(.28, 1, (count, 1, 1))**1.5
    xyz = center + (base[None]*radius*rng.uniform(.955, 1.045, (count,len(base),1)))*[1,.76,.62]
    mat, s, _ = shader(name, "Principled", color, .67)
    grain(mat, s, 144, .0014)
    geometry(name, xyz.reshape(-1,3), copies(tris, len(base), count), mat, True)

if not mesh_res and view not in ("foam-only", "clay"):
    stones("Gravel", 5200, .027, (.18,.16,.13))
    stones("Cobble", 740, .083, (.14,.136,.112))
    y, x = np.mgrid[-1.6:.6:111j, -1.3:1.3:131j]
    sand = np.stack((x,y,bed(x,y)),axis=-1).reshape(-1,3)
    a = np.arange(len(sand)).reshape(x.shape)[:-1,:-1].ravel()
    faces = np.concatenate((np.stack((a,a+1,a+131),1),np.stack((a+1,a+132,a+131),1)))
    geometry("Floor", sand, faces, shader("Sand", "Diffuse", (.12,.11,.08), .7)[0])
    blades, faces = [], []
    for _ in range(50):
        x,y = rng.uniform([-1,-1.3],[1,.35])
        for _ in range(15):
            height, heading = rng.uniform(.04,.18), rng.uniform(0,6.28)
            for k in range(6):
                a = len(blades)
                t = k/5
                for side in (-1,1):
                    blades.append((x+.05*math.cos(heading)*t-.046*t*t+side*.004*(1-.94*t),
                                   y+.065*math.sin(heading)*t,bed(x,y)+height*t))
                if k:
                    faces.extend([(a-2,a-1,a),(a,a-1,a+1)])
    geometry("Wrack", blades, faces, shader("Kelp", "Principled", (.045,.086,.016),.4)[0])

rng = np.random.default_rng((meta["seed"] ^ 0x71B9) & 0xffffffff)
profile = None if mesh_res else np.fromfile(directory/"profile.f32", "<f4").reshape(161,421)
dark, basalt, _ = shader("Shadow stone", "Principled", (.022,.025,.031), .48)
grain(dark,basalt,68,.004)
grain(dark,basalt,345,.0006)
def split(z):
    return .058*np.sin(8*z-.2)+.016*np.sin(29*z+1)+.007*np.sin(49*z-.5)


def fault(u):
    return .156*u+.012*np.sin(16*u)+.003*np.sin(37*u)


def chipped(name, center, scale, material, level=5):
    # Intersect radial samples with a hull of fracture planes. Small
    # secondary cuts break the long edges and a grain layer pits the faces.
    d, faces = ico(level)
    distance = np.full(len(d),1.25)
    for count,low,high in ((14,.61,.86),(37,.78,1.08)):
        for normal in rng.normal(size=(count,3)):
            plane = normal/np.linalg.norm(normal)
            distance = np.minimum(distance,rng.uniform(low,high)/np.maximum(.01,d@plane))
    xyz = d*distance[:,None]
    # Localized impact pits and worn, chipped rims on each exposed plane.
    for direction in rng.normal(size=(38,3)):
        centre = direction/np.linalg.norm(direction)
        radius = rng.uniform(.04,.22)
        pit = np.maximum(0,1-np.sum((d-centre)**2,axis=1)/radius**2)
        xyz *= 1-rng.uniform(.012,.065)*pit[:,None]
    xyz *= rng.normal(1,.012,(len(d),1))
    geometry(name,xyz*scale+center,faces,material)


# The irregular gap and the main fault are coordinate lines of the mesh.
# Shear Z then X, inverting both shears when sampling the water contact.
sx,sz = 280,200
wall_grid = np.full((321,841),1.6,np.float32)
rock_objects = []
for left, right in () if mesh_res else ((0,294),(303,672),(680,840)):
    v,u = np.mgrid[0:321,left:right+1]
    u = u/sx-1.5
    v = v/sz-.6
    z = v+fault(u)
    x = u+split(z)
    width = x.shape[1]
    iu,iv = np.clip((x+1.5)*140,0,419.99),np.clip((z+.6)*100,0,159.99)
    a,b = iu.astype(int),iv.astype(int)
    fu,fv = iu-a,iv-b
    y = -((1-fv)*(profile[b,a]*(1-fu)+profile[b,a+1]*fu)+
          fv*(profile[b+1,a]*(1-fu)+profile[b+1,a+1]*fu))
    # A broad tilted face, two shoulders and smaller angular spalls.
    exposed = np.clip((z-.045)*6,0,1)
    y -= .037
    y += exposed*np.maximum.reduce((.38*x-.145,-.31*x-.035,.72*z-.29-.28*x))
    y -= exposed*.18*np.maximum(0,.35-abs(x+.08+.37*z))
    y += .018*np.exp(-abs(v-.215)*146)*np.clip(.85+.6*np.sin(x*6),.2,1)
    y += .012*np.exp(-abs(v-.225)*230)
    y += .013*np.exp(-abs(v-.32)*180)*np.clip(1-abs(x-.24)*5,0,1)
    for length,count in ((.108,30),(.037,100),(.014,170)):
        for _ in range(count):
            col,row = rng.integers([0,105],[width,230])
            r = int(length*sx)
            sl = np.s_[row-r:row+r,max(0,col-r):col+r]
            dx,dz = x[sl]-x[row,col],z[sl]-z[row,col]
            tilt = rng.uniform(-1,1)
            chip = np.maximum(abs(dx+tilt*dz),abs(1.63*dz-tilt*dx))
            y[sl] += rng.uniform(-.26,.48)*np.maximum(0,length*.75-chip)
    if left==303:
        # Project intersecting fracture planes onto the contact grid.
        # Keep each cut local to preserve the larger collision profile.
        cuts = np.random.default_rng(meta["seed"] ^ 0x4abc)
        for radius,count in ((.22,17),(.093,62),(.032,240)):
            for _ in range(count):
                col,row = cuts.integers([0,105],[width,230])
                r = int(radius*sx)
                sl = np.s_[row-r:row+r,max(0,col-r):col+r]
                dx,dz = x[sl]-x[row,col],z[sl]-z[row,col]
                hull = np.full_like(dx,radius)
                for angle in np.arange(6)*math.pi/3+cuts.uniform(0,math.pi):
                    plane = math.sin(angle)*dx+math.cos(angle)*dz
                    hull = np.minimum(hull,cuts.uniform(.37,.84)*radius-plane)
                hull = np.minimum(hull,radius*.32+.14*dx-.09*dz)
                y[sl] += cuts.uniform(-.72,.88)*np.maximum(0,hull)*np.clip((z[sl]-.04)*9,0,1)
    y += rng.normal(0,.0013,x.shape)
    edge = np.abs(np.linspace(-1,1,width))[None,:]
    y += .07*edge**15+.64*np.maximum(0,(z-.46)/.6)**3
    wall_grid[:,left:right+1] = y
    front = np.stack((x,y,z),axis=-1).reshape(-1,3)
    rear = front.copy()
    rear[:,1] = 1.6
    rear[:,0] = rear[:,0]*.91+front[:,0].mean()*.09
    idx = np.arange(len(front)).reshape(x.shape)
    a = idx[:-1,:-1].ravel()
    f = np.concatenate((np.stack((a,a+1,a+width),1),np.stack((a+1,a+width+1,a+width),1)))
    ring = np.concatenate((idx[0,:-1],idx[:-1,-1],idx[-1,:0:-1],idx[:0:-1,0]))
    b = np.roll(ring,-1)
    n = len(front)
    faces = np.concatenate((f, f[:,::-1]+n,np.stack((ring,ring+n,b),1),np.stack((b,ring+n,b+n),1)))
    ob = geometry("Boulder",np.concatenate((front,rear)),faces,black if view=="foam-only" else clay if view=="clay" else stone if left==303 else dark)
    attr = ob.data.attributes.new("film","FLOAT","POINT")
    uv = np.clip(((front[:,0]+1)*128).astype(int),0,255)+256*np.clip(((.6-front[:,2])/.0075).astype(int),0,79)
    rock_objects.append((ob,uv,front[:,2]))
    if left==303 and view in ("rock","raft-close"):
        # Pinned drops on the splash band. Embed the back of each drop
        # in its sampled face so it remains attached on tilted planes.
        rand = np.random.default_rng(meta["seed"] ^ 0x317)
        sites = np.flatnonzero((front[:,2]>.065)&(front[:,2]<.215))
        pins = front[rand.choice(sites,680,replace=False)]
        beads = rand.uniform(.0006,.0029,(len(pins),1,1))
        base,tris = templates[2]
        xyz = pins[:,None,:]+base[None]*beads*[1,.82,1.34]
        geometry("Pinned drops",xyz.reshape(-1,3),copies(tris,len(base),len(pins)),drop[0])
if not mesh_res and view!="foam-only":
    for x,y,z,radius in ((-.386,.184,.128,.097),(-.397,.182,.264,.082),(-.459,.172,.39,.115)):
        chipped("Wedge",(x,y,z),(radius,radius*1.35,radius*1.12),clay if view=="clay" else dark)
if not mesh_res and view=="rock":
    chipped("Near rock",(-.515,-.76,-.028),(.224,.155,.171),dark,6)


def refine(data, faces, parents=None):
    # Unique shared midpoints preserve the topology through folds.
    edges = np.stack((faces, np.roll(faces, -1, axis=1)), axis=2)
    a, b = edges.min(axis=2), edges.max(axis=2)
    size = len(data)
    keys, ids = np.unique(a.astype(np.int64)*size+b, return_inverse=True)
    if parents is not None:
        parents.append(((keys//size).astype(np.int32),(keys%size).astype(np.int32)))
    mid = (data[keys//size]+data[keys%size])*.5
    i,j,k = faces.T
    u,v,w = (ids.reshape(-1,3)+size).astype(np.int32).T
    return np.concatenate((data,mid)), np.concatenate([
        np.stack(t,1) for t in ((i,u,w),(u,j,v),(w,v,k),(u,v,w))])


def mineral_noise(points, frequency):
    # Independent random corner values, sampled in object space. No
    # periodic wrapping or preferred bands along the fracture planes.
    grid = np.random.default_rng((meta["seed"]+frequency)&0xffffffff).uniform(-1,1,1<<19).astype(np.float32)
    result = np.empty(len(points),np.float32)
    for start in range(0,len(points),65536):
        part = slice(start,start+65536)
        p = points[part,:3]*frequency
        cell = np.floor(p).astype(np.int32)
        t = p-cell
        x,y,z = (t*t*(3-2*t)).T
        a,b,c = cell.T
        out = np.zeros(len(x),np.float32)
        for i in range(8):
            idx = ((a+(i&1))*73856093)^((b+((i>>1)&1))*19349663)^((c+(i>>2))*83492791)
            out += grid[idx&(len(grid)-1)]*(x if i&1 else 1-x)*(y if i&2 else 1-y)*(z if i&4 else 1-z)
        result[part] = out
    return result


def fracture_detail(xyz,faces,hero):
    # Reuse the same welded midpoint hierarchy for wetness every frame.
    level = ((3 if art else 4) if hero else 2) if preview>=720 else (2 if hero else 1)
    parents = []
    # Relax isolated saw teeth on the collision cage before subdivision.
    # Limit the shift so the waterline still tracks the same rock.
    ends = faces.ravel()
    other = np.roll(faces,1,axis=1).ravel()
    degree = np.maximum(1,np.bincount(ends,minlength=len(xyz)))
    mean = np.stack([np.bincount(ends,x[other],minlength=len(xyz))/degree for x in xyz.T],1)
    xyz = xyz+np.clip(.47*(mean-xyz),-.004,.004).astype(np.float32)
    normals = np.zeros_like(xyz)
    a,b,c = xyz[faces.T]
    for corner in faces.T:
        np.add.at(normals,corner,np.cross(b-a,c-a))
    normals /= np.maximum(1e-8,np.linalg.norm(normals,axis=1,keepdims=True))
    data = np.column_stack((xyz,normals))
    for _ in range(level):
        data,faces = refine(data,faces,parents)
    # Dipping fractures split into short secondary cuts. Reduce relief at
    # the waterline to keep the visual boundary near the collision cage.
    x,y,z = data[:,:3].T
    warp = .006*mineral_noise(data,19)+.002*mineral_noise(data,67)
    bed = z-.32*x+.19*y+warp
    joint = x+.41*z-.16*y+warp
    cut = np.exp(-abs(bed-.081)*140)+np.exp(-abs(joint-.56)*105)
    cut += .54*np.exp(-abs(bed+.35*joint-.317)*230)*np.clip(2-6*abs(x-.37),0,1)
    grit = .00135*mineral_noise(data,92)+.00054*mineral_noise(data,247)
    relief = (grit-.012*cut)*np.clip((z+.035)*5,.18,1)
    if art:
        layer = z-.057*x+.013*np.sin(-6*y+2*x)+warp
        relief = grit-.006*np.exp(-7*abs(np.sin(39*layer)))-.004*cut
    elif hero:
        # A detached flake and its dipping seam break up the broad face.
        # Keep the undercut above the tide and fade it at both ends.
        seam = bed-.17+.16*np.maximum(0,.29-joint)+.5*warp
        span = np.clip(2.4-6.5*abs(joint-.38),0,1)*np.clip(8*(z-.19),0,1)
        flake = np.clip(.55+93*seam,0,1)*np.maximum(0,.031-.24*abs(seam))
        relief += span*(flake-.012*np.exp(-135*abs(seam+.009)))
    data[:,:3] += data[:,3:]*relief[:,None]
    if hero:
        print("Hero triangles",len(faces))
    return data[:,:3],faces,parents


def tide_clusters(xyz,normals):
    # Mussels root at a few patches of splash-zone rock. Irregular
    # ellipsoids share a long axis along each local drainage channel.
    band = xyz[:,2]-.083-.023*np.sin(18*xyz[:,0]+9*xyz[:,1])
    ids = np.flatnonzero((abs(band)<.037)&(abs(normals[:,2])<.84))
    if not len(ids):
        return
    anchors = rng.choice(ids,min(9,len(ids)),replace=False)
    base,tris = templates[2]
    colonies = []
    # Keep shell variation independent of the scene generator sequence.
    scatter = np.random.default_rng(meta["seed"]+len(xyz))
    for anchor in anchors:
        near = ids[np.linalg.norm(xyz[ids]-xyz[anchor],axis=1)<.05]
        for site in near:
            nrm = normals[site]
            side = np.cross(nrm,[0,0,1])
            side /= max(.001,np.linalg.norm(side))
            fall = np.cross(nrm,side)
            for _ in range(5):
                radius = rng.uniform(.0028,.0068)
                root = xyz[site]+side*rng.normal(0,.006)+fall*rng.normal(0,.006)
                if bay and root[0]<-.05:
                    # Small, sparse clusters on the exposed flank. Avoid
                    # rows of parallel, equally protruding shell tips.
                    if scatter.random()<.54:
                        continue
                    angle = scatter.uniform(-1.25,1.25)
                    u,v = math.cos(angle),math.sin(angle)
                    axis = np.stack((side*u+fall*v,fall*u-side*v,nrm))
                    radius *= scatter.uniform(.38,.84)
                else:
                    axis = np.stack((side,fall,nrm))
                colonies.append(root+((base*[.61,1.31,.49])*radius)@axis)
    if colonies:
        geometry("Mussels",np.concatenate(colonies),copies(tris,len(base),len(colonies)),mussel)


def shingle(xyz, faces):
    # Scatter roots over true upward-facing bed area. A mixture of
    # asymmetric blocks and gravel packs against the buried shoulders.
    a,b,c = xyz[faces.T]
    weights = np.maximum(0,np.cross(b-a,c-a)[:,2])
    if not weights.sum():
        return
    weights /= weights.sum()
    def roots(count):
        ids = rng.choice(len(a),count,p=weights)
        u,v = rng.random((2,count,1))
        return a[ids]*(1-np.sqrt(u))+np.sqrt(u)*(b[ids]*(1-v)+c[ids]*v)
    colours = [(.15,.128,.097),(.072,.081,.087),(.245,.224,.19)]
    for colour in colours:
        mat,shader_node,_ = shader("Shingle","Principled",colour,.62)
        grain(mat,shader_node,124,.002)
        caustics.attach(mat,shader_node,colour)
        for count,lo,hi,level in ((245,.037,.113,3),(1950,.009,.041,2),(5100,.002,.013,1)):
            base,tris = templates[level]
            p = roots(count)
            radius = rng.uniform(lo,hi,(count,1,1))
            shape = rng.uniform(2.5,5,(count,1,1))
            unit = base[None]/(np.abs(base[None])**shape).sum(axis=2,keepdims=True)**(1/shape)
            unit *= rng.uniform(.87,1.08,(count,len(base),1))
            unit *= radius*rng.uniform((.8,.51,.3),(1.2,.9,.72),(count,1,3))
            unit[:,:,2] -= .16*unit[:,:,0]+.13*unit[:,:,1]
            angle = rng.uniform(0,6.283,(count,1))
            x,y = unit[:,:,0].copy(),unit[:,:,1].copy()
            unit[:,:,0] = x*np.cos(angle)-y*np.sin(angle)
            unit[:,:,1] = x*np.sin(angle)+y*np.cos(angle)
            geometry("Shingle", (p[:,None]+unit).reshape(-1,3),copies(tris,len(base),count),mat)

    blades, strips = [], []
    for root in roots(145):
        for _ in range(14):
            angle,height = rng.uniform(0,6.283),rng.uniform(.043,.16)
            dx,dy = math.cos(angle),math.sin(angle)
            for i in range(7):
                t = i/6
                j = len(blades)
                for side in (-1,1):
                    width = side*.004*(1-.94*t)
                    blades.append(root+[.052*dx*t-.063*t*t+dy*width,.053*dy*t-dx*width,height*t-.003])
                if i:
                    strips.extend([(j-2,j-1,j),(j,j-1,j+1)])
    geometry("Wrack",blades,strips,shader("Olive kelp","Principled",(.056,.097,.022),.42)[0])


def weathering(points):
    x,y,z = points.T
    slow = mineral_noise(points,7)
    flecks = mineral_noise(points,49)+.39*mineral_noise(points,153)
    level = z+.045*slow+.01*flecks
    algae = np.clip((.118-level)*11+.22*flecks,0,1)
    salt = np.clip(1-33*abs(level-.178),0,1)*np.clip(.62+flecks,0,1)
    colony = np.clip(1-7*abs(level-.306),0,1)*np.clip(3*slow+flecks-.48,0,1)
    seam = z-.32*x+.19*y+.006*mineral_noise(points,19)
    split = np.exp(-155*abs(seam-.081))+.52*np.exp(-194*abs(seam+.35*(x+.41*z-.16*y)-.317))
    tint = np.ones_like(points,dtype=np.float32)
    for amount,colour in ((algae,(.26,.54,.32)),(salt,(1.48,1.43,1.37)),(colony,(.48,.57,.23))):
        tint *= 1+amount[:,None]*(np.array(colour,np.float32)-1)
    if art:
        layer = z-.057*x+.013*np.sin(-6*y+2*x)+.005*slow
        seam = np.exp(-6*abs(np.sin(39*layer)))
        ratio = np.array(art["seam"])/np.array(art["stone"])
        tint = (1+.12*flecks+.16*np.sin(87*layer))[:,None]*(1+seam[:,None]*(ratio-1))
        tint *= 1-algae[:,None]*np.array([.56,.31,.36])
    return tint.astype(np.float32)*(1-.64*split[:,None])


mesh_objects = []
if mesh_res:
    import gzip
    with gzip.open(directory/"scene.wgm") as source:
        bodies = json.load(source)["bodies"]
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from boundary import Solid,Shore
    from drainage import Drainage
    solid = Solid(directory,meta)
    shore = Shore(solid)
    # Add a second grain scale to catch the grazing side light.
    grain(stone,rock_bsdf,19,.009)
    if art:
        grain(stone,rock_bsdf,72,.0016,(.65,.78,3.8))
        grain(stone,rock_bsdf,410,.00043)
    # Mineral and organic bands share the same strata as the relief.
    staining = tree.nodes.new("ShaderNodeAttribute")
    staining.attribute_name = "staining"
    algae = tree.nodes.new("ShaderNodeMixRGB")
    algae.blend_type = "MULTIPLY"
    algae.inputs[0].default_value = 1
    tree.links.new(tint.outputs[0],algae.inputs[1])
    tree.links.new(staining.outputs["Color"],algae.inputs[2])
    tree.links.new(algae.outputs[0],rock_bsdf.inputs["Base Color"])
    drain = tree.nodes.new("ShaderNodeAttribute")
    drain.attribute_name = "runoff"
    # The wetted grains are a rough dielectric under a single clear
    # water film. Suppress the second specular lobe under the coat.
    rock_bsdf.inputs["Coat IOR"].default_value = 1.333
    ramp(wet,(.5,)*3,(.07,)*3,"Specular IOR Level")
    ramp(wet,(.47,)*3,(.36,)*3,"Roughness")
    sheen = tree.nodes.new("ShaderNodeMath")
    sheen.operation = "MAXIMUM"
    tree.links.new(crystal.outputs[0],sheen.inputs[0])
    tree.links.new(wet.outputs["Fac"],sheen.inputs[1])
    tree.links.new(sheen.outputs[0],rock_bsdf.inputs["Coat Weight"])
    skin = tree.nodes.new("ShaderNodeBump")
    skin.inputs["Distance"].default_value = .0014/scale
    tree.links.new(drain.outputs["Fac"],skin.inputs["Height"])
    coat_grain = tree.nodes.new("ShaderNodeBump")
    coat_grain.inputs["Distance"].default_value = .00245
    tree.links.new(matrix.outputs["Fac"],coat_grain.inputs["Height"])
    tree.links.new(skin.outputs["Normal"],coat_grain.inputs["Normal"])
    tree.links.new(coat_grain.outputs["Normal"],rock_bsdf.inputs["Coat Normal"])
    ramp(drain,((.078 if art else .105),)*3,(.036,)*3,"Coat Roughness")
    shadow = stone.copy()
    shadow.name = "Basalt"
    shadow.node_tree.nodes[mineral.name].color_ramp.elements[1].color = (.13,.16,.2,1)
    shadow.node_tree.nodes[tint.name].inputs[0].default_value = .95
    from caustics import Caustics
    caustics = Caustics(bpy,sun.location,384 if preview>=720 else 160)
    sand_colour = art["sand"] if art else (.21,.173,.125)
    if art:
        # Resolve the incoming packet at the mouth, then widen rings
        # towards the horizon. Distances are in the same units as WFP1.
        distance = np.r_[np.linspace(1.39,5,160),np.geomspace(5.04,160,100)]
        along,depth = np.meshgrid(np.linspace(-1,1,193),distance)
        reach = along*(1.12+.92*(depth-1.39))
        ocean_xy = np.column_stack((reach.ravel(),-depth.ravel()))
        corner = np.arange(depth.size).reshape(depth.shape)[:-1,:-1].ravel()
        ocean_faces = np.vstack((np.stack((corner,corner+193,corner+1),1),
                                 np.stack((corner+1,corner+193,corner+194),1)))
        distant, sea_node, _ = shader("Open sea","Principled",art["sea"],.11)
        sea_node.inputs["IOR"].default_value = 1.333
        grain(distant,sea_node,13,.006,(.73,2,1))
        grain(distant,sea_node,38,.0017,(1,1.8,1))
        water_clay = shader("Water clay","Diffuse",(.21,.245,.255),.52)[0]
    sand_mat,sand_node,_ = shader("Sand","Diffuse",sand_colour,.7)
    grain(sand_mat,sand_node,325,.001)
    caustics.attach(sand_mat,sand_node,sand_colour)
    mussel = shader("Shell", "Principled", (.009,.017,.024), .15)[0]
    offset = 0
    for body in bodies:
        xyz = np.asarray(body["positions"],np.float32).reshape(-1,3)[:,[0,2,1]]
        xyz[:,1] *= -1
        faces = np.asarray(body["indices"],np.int32).reshape(-1,3)
        bed_body = body["kind"]=="bed"
        hero = not mesh_objects
        material = sand_mat if bed_body else shadow if bay and not hero and not art else stone
        points,indices,parents = xyz,faces,[]
        if bay and not bed_body and view!="foam-only":
            points,indices,parents = fracture_detail(xyz,faces,hero)
        if not bed_body:
            # The first subdivision already resolves ledges. Its vertices
            # retain the final displacement at every higher level.
            if parents:
                _,cage = refine(xyz,faces)
                shore.add(points[:len(xyz)+len(parents[0][0])],cage)
            else:
                shore.add(points,faces)
        ob = geometry(body["kind"],points,indices,black if view=="foam-only" else clay if view=="clay" else material)
        ob.data.attributes.new("film","FLOAT","POINT")
        ob.data.attributes.new("runoff","FLOAT","POINT")
        mesh_objects.append((ob,offset,len(xyz),parents,None if bed_body else Drainage(xyz,faces)))
        offset += len(xyz)
        if view in ("foam-only","clay"):
            continue
        if bed_body:
            shingle(xyz,faces)
            continue
        colour = weathering(points)
        ob.data.attributes.new("staining","FLOAT_VECTOR","POINT").data.foreach_set("vector",colour.ravel())
        normals = np.zeros_like(xyz)
        a,b,c = xyz[faces.T]
        for corner in faces.T:
            np.add.at(normals,corner,np.cross(b-a,c-a))
        normals /= np.maximum(1e-8,np.linalg.norm(normals,axis=1,keepdims=True))
        if not art:
            tide_clusters(xyz,normals)
        ids = np.flatnonzero((xyz[:,2]>.065)&(xyz[:,2]<.19)&(rng.random(len(xyz))<.27))
        if len(ids):
            base,tris = templates[2]
            pins = xyz[ids,None,:]+base[None]*rng.uniform(.0005,.00145,(len(ids),1,1))*[1,1,1.25]/scale
            geometry("Dew",pins.reshape(-1,3),copies(tris,len(base),len(ids)),drop[0])


def wall_gap(xyz):
    if mesh_res:
        return shore.distance(xyz)
    x = xyz[:,0]-split(xyz[:,2])
    u = np.clip((x+1.5)*sx,0,839.99)
    v = np.clip((xyz[:,2]-fault(x)+.6)*sz,0,319.99)
    i,j = u.astype(int),v.astype(int)
    a,b = u-i,v-j
    edge = wall_grid[j,i]*(1-a-b)+wall_grid[j,i+1]*a+wall_grid[j+1,i]*b
    edge += np.maximum(0,a+b-1)*(wall_grid[j,i]+wall_grid[j+1,i+1]-wall_grid[j,i+1]-wall_grid[j+1,i])
    return edge-xyz[:,1]

def read_frame(index):
    with open(directory/f"{index:05}.wfp","rb") as fp:
        magic, number, nv, nt, npnt, fps, res, seed = struct.unpack("<4s7I",fp.read(32))
        if magic != b"WFP1" or number != index or fps != 24:
            raise ValueError("Unexpected frame header")
        vertices = np.fromfile(fp,"<f4",nv*6).reshape(nv,6)
        triangles = np.fromfile(fp,"<i4",nt*3).reshape(nt,3)
        points = np.fromfile(fp,"<f4",npnt*9).reshape(npnt,9)
        film = np.fromfile(fp,np.uint8,20480)
        if len(film)!=20480 or fp.read(1):
            raise ValueError("Invalid frame length")
    return vertices, triangles, points, film

def population():
    # Finite material chart, sampled in metres without wrapping. Independent
    # small centres and groups of larger caps share a sphere envelope.
    rand = np.random.default_rng((meta["seed"] ^ 0x7331) & 0xffffffff)
    size = chart_size
    height = np.zeros(size*size,np.float32)
    pores = np.zeros_like(height)
    for count,low,high in ((286000,1.,3.7),(54000,3.,7.),(11200,6.,12.5)):
        if low>=6:
            clusters = rand.uniform(85,size-85,(count//8,2))
            centers = clusters.repeat(8,axis=0)+rand.normal(0,22,(count,2))
        else:
            centers = rand.uniform(16,size-16,(count,2))
        # Work in short batches to bound temporary distance arrays.
        radius = rand.uniform(low,high,count)*(chart_size/3000)
        span = math.ceil(high*chart_size/3000)
        dy,dx = np.mgrid[-span:span+1,-span:span+1].reshape(2,-1)
        for start in range(0,count,1024):
            part = slice(start,start+1024)
            x,y = centers[part].clip(16,size-17).T
            ix,iy = x.astype(int),y.astype(int)
            q = ((dx-(x-ix)[:,None])**2+(dy-(y-iy)[:,None])**2)/radius[part,None]**2
            at = (iy*size+ix)[:,None]+dx+size*dy
            cap = np.sqrt(np.maximum(0,1-q))
            np.maximum.at(height,at,cap*radius[part,None]*(3000/size)*rand.uniform(.19,.49,(len(x),1)))
            np.maximum.at(pores,at,cap*rand.uniform(.2,1.3,(len(x),1)))
    return height,pores


if view!="clay":
    chart_size = 1536 if preview<400 else 3072
    caps,voids = population()


def cells(x,y):
    u,v = ((x+1.5)*(chart_size/3)).clip(0,chart_size-2),((y+2)*(chart_size/3)).clip(0,chart_size-2)
    i,j = u.astype(np.int32),v.astype(np.int32)
    base = i+j*chart_size
    a,b = u-i.astype(np.float32),v-j.astype(np.float32)
    def sample(field):
        return ((1-a)*field[base]+a*field[base+1])*(1-b)+(
            (1-a)*field[base+chart_size]+a*field[base+chart_size+1])*b
    return sample(caps),sample(voids)


def contour(data, faces, signed):
    # March triangles on the liquid itself. Split each crossing edge once
    # so both incident faces share an identical moving boundary vertex.
    inside = signed>0
    count = inside[faces].sum(axis=1)
    whole = faces[count==3]
    parts = faces[(count==1)|(count==2)]
    if not len(parts):
        return data,whole
    one = inside[parts].sum(axis=1)==1
    pivot = np.argmax(inside[parts]==one[:,None],axis=1)
    a,b,c = np.take_along_axis(parts,(pivot[:,None]+np.arange(3))%3,axis=1).T
    p,q = np.concatenate((a,a)),np.concatenate((b,c))
    keys,ids = np.unique(np.minimum(p,q).astype(np.int64)*len(data)+np.maximum(p,q),return_inverse=True)
    lo,hi = keys//len(data),keys%len(data)
    t = signed[lo]/(signed[lo]-signed[hi])
    edge = data[lo]+t[:,None]*(data[hi]-data[lo])
    edge[:,-2:] = [.00002,0]
    u,v = (ids.reshape(2,-1)+len(data)).astype(np.int32)
    result = np.concatenate((whole,np.stack((a,u,v),1)[one],
                             np.stack((u,b,c),1)[~one],np.stack((u,c,v),1)[~one]))
    return np.concatenate((data,edge)),result


def seal(inverse,n):
    top = inverse.reshape(-1,3).astype(np.int32)
    a,b = top.ravel(),np.roll(top,-1,axis=1).ravel()
    key = np.minimum(a,b).astype(np.int64)*n+np.maximum(a,b)
    _,first_edge,uses = np.unique(key,return_index=True,return_counts=True)
    boundary = first_edge[uses==1]
    a,b = a[boundary],b[boundary]
    side = np.concatenate((np.stack((a,a+n,b),1),np.stack((b,a+n,b+n),1)))
    shell = np.concatenate((top,top[:,::-1]+n,side))
    return shell


def sheet(index, vertices, triangles):
    field_file = directory/f"{index:05}.wfs"
    if not field_file.exists():
        raise ValueError("Missing surface fields. Run tools/foam/film/export.mjs again.")
    fields = np.fromfile(field_file,"<f4").reshape(len(vertices),9)
    coverage = np.fromfile(directory/f"{index:05}.wfl","<f4") if meta.get("life") else np.ones(len(vertices),np.float32)
    if mesh_res:
        fields[:,3:6] += extension
        fields[:,6:9] += extension
        wind(liquid,index,period,fields,coverage,wall_gap(vertices))
    # Store mass-weighted age for interpolation across the perimeter.
    fields[:,1] *= fields[:,0]
    normals = np.zeros_like(vertices[:,:3])
    a,b,c = vertices[triangles.T,:3]
    cross = np.cross(b-a,c-a)
    for corner in triangles.T:
        np.add.at(normals,corner,cross)
    normals /= np.maximum(1e-10,np.linalg.norm(normals,axis=1,keepdims=True))
    haze = np.zeros(len(vertices),np.float32)
    if meta.get("impact"):
        haze = np.fromfile(directory/f"{index:05}.wfa","<f4")
    near = (abs(solid.distance(vertices) if mesh_res else wall_gap(vertices))<.048)&(vertices[:,2]>-.08)&(normals[:,2]>.18)
    if meta.get("fields")!="WFS2":
        fields[:,2] = np.where(fields[:,2]>-.32,fields[:,0]-.47-
                               1.06*fields[:,1]/np.maximum(.001,fields[:,0]),-1)
    data = np.column_stack((vertices,fields,normals,coverage,haze))
    mask = (fields[:,2]>0) | near
    active = triangles[mask[triangles].any(axis=1)]
    if not len(active):
        return None
    ids, inverse = np.unique(active,return_inverse=True)
    data, faces = data[ids],inverse.reshape(-1,3).astype(np.int32)
    spacing = .0045 if preview<240 else .0025 if preview<400 else .00185 if preview<720 else .0012
    levels = max(0,round(math.log2(1/(2*meta["res"]*spacing))))
    for _ in range(levels):
        data,faces = refine(data,faces)
    rho = data[:,6]
    age = data[:,7]/np.maximum(.001,rho)
    body = np.clip((rho-.6)/7,0,1)
    # Accumulated air governs the fold. A one-frame vertical velocity
    # spike must not turn a previously transparent raft solid.
    fold = np.clip((rho-2)/11,0,1)*np.clip(1.02-1.6*age,0,1)
    if mesh_res:
        # Keep a deeper scattering column on the compressed, air-rich
        # side of a fold while the thin perimeter drains independently.
        fold = np.maximum(fold,np.clip((rho-1.6)/5,0,1)*np.clip(1.16-1.42*age,0,1))
        lift = np.clip(data[:,5]*scale,0,1)
        fold = np.maximum(fold,.36*data[:,19]*lift)
    blend = math.sin(math.pi*(index%period)/period)**2
    aperture = dome = 0
    for start, weight in ((9,blend),(12,1-blend)):
        if weight<1e-6:
            continue
        x,y,z = data[:,start:start+3].T
        u,v = x+.31*z,y-.52*z
        if mesh_res:
            # Project advected material positions across three charts so
            # vertical faces retain cell widths as crests tip forward.
            cap = np.zeros_like(x)
            hole = np.zeros_like(x)
            axes = data[:,15:18]**6
            axes /= np.maximum(1e-8,axes.sum(axis=1,keepdims=True))
            for axis,a,b in ((0,y+.5,z),(1,x,z),(2,x,y)):
                select = axes[:,axis]>.001
                weight_axis = axes[select,axis]
                h,pore = cells(a[select],b[select])
                # Mix scales within each material chart. Keep small
                # perforations open at seams between projections.
                magnification = .56 if art else .97
                _,large = cells(magnification*a[select]+.27,magnification*b[select]-.31)
                cap[select] += h*weight_axis
                hole[select] = np.maximum(hole[select],np.maximum(pore,.86*large)*weight_axis**.22)
        else:
            cap,hole = cells(u,v)
        dome += weight*cap
        if mesh_res:
            aperture = np.maximum(aperture,weight**.24*hole)
        else:
            aperture += weight*hole
    # The menisci and their pores cross the contour. Drainage first
    # separates exposed rims into arcs and leaves short bridges where
    # adjoining caps meet. Never reserve a closed band around a raft.
    edge = data[:,8]
    if meta.get("life"):
        edge = edge-(.45+.53*age)*(1-fold)
    if art:
        # Erode thin bridges along the transported material coordinates.
        wear = blend*mineral_noise(data[:,9:12],int(8*scale))
        wear += (1-blend)*mineral_noise(data[:,12:15],int(8*scale))
        edge -= (.22+.8*age+.64*wear)*(1-fold)
    relief = dome/(.65+dome)
    exposed = np.clip(1-.24*edge,0,1)
    erosion = (.056+.36*exposed+.21*age)*(1-.8*fold)
    holes = .97-.36*age+.31*fold-aperture-.14*exposed
    bridges = relief+.22+.38*body+.48*fold-erosion
    signed = np.minimum(edge+.93*(relief-.62),np.minimum(4*holes,2*bridges))
    gap = wall_gap(data)
    contact = np.minimum((.0055-gap)*190,np.minimum(data[:,17]-.055,data[:,2]+.08)*4)
    if mesh_res:
        # Receding bare water loses the meniscus first. Use material
        # coordinates so surviving filaments move with the wash.
        retention = np.clip(.21+.53*relief+.42*body+.48*data[:,19]+
                            .28*np.clip(data[:,5]*scale,-1,1)-.37*aperture,0,1)
        # Break the rim at the scale of the moving clusters as well as
        # at individual holes. Avoid a continuous bright stripe at rest.
        fringe = abs(gap)*scale<.014
        patches = blend*mineral_noise(data[fringe,9:12],int(18*scale))
        patches += (1-blend)*mineral_noise(data[fringe,12:15],int(18*scale))
        retention[fringe] = np.clip(retention[fringe]+.19+.45*patches,0,1)
        width = (.002+.009*retention)/scale
        contact = np.minimum((width-gap)*250*scale,np.minimum(data[:,17]-.06,data[:,2]+.11)*8)
        contact = np.minimum(contact,4*(retention-.33))
        # Drain the receding wash through connected pores. Rapidly rising
        # dense fronts keep their opaque column until the lift subsides.
        retreat = np.clip(-data[:,5]*scale*1.6,0,1)*np.clip(1-gap*scale/.26,0,1)
        tears = .99-.23*retreat+.21*fold-aperture-.15*(1-relief)
        signed = np.minimum(signed,np.minimum(gap*180,5*tears))
        steep = np.clip(1-data[:,17],0,1)
        signed = np.minimum(signed,5*(.92-.31*age+.13*fold-.16*steep-aperture-.12*exposed))
        # On a draining wall, open cross-cuts through adjacent streaks.
        # Sample in 3D so even edge-on projections retain cellular detail.
        strain = np.maximum(retreat,steep)*np.clip(1-gap*scale/.34,0,1)
        at = (strain>.1)&(signed>0)
        if at.any():
            pores = blend*mineral_noise(data[at,9:12],int(56*scale))
            pores += (1-blend)*mineral_noise(data[at,12:15],int(56*scale))
            signed[at] = np.minimum(signed[at],6*(.96-.68*strain[at]-pores))
    signed = np.maximum(signed, np.minimum(contact,(gap+.002)*200))
    fold = np.maximum(fold,np.clip(contact*2,0,1))
    ramp = np.clip(signed*1.65,0,1)
    coverage = np.maximum(data[:,18],np.clip(contact*2,0,1))
    thickness = (.000025+ramp*(.00019+.00031*body+.0009*fold+.00165*relief))*coverage/scale
    opacity = ramp**.48*coverage*np.clip(.39+.24*body+.26*fold+.22*relief,0,1)
    if mesh_res:
        # A shallow lens casts a narrow shadow. Keep its silhouette
        # independent of subsurface haze and leave real gaps at the rim.
        thickness *= .46
        opacity = np.clip(5*signed,0,1)**.42*coverage*np.clip(.61+.23*body+.15*fold+.16*relief,0,1)
    if art:
        # Lift the closed lens in dense patches. Both faces cast shadows.
        grain_field = blend*mineral_noise(data[:,9:12],int(47*scale))
        grain_field += (1-blend)*mineral_noise(data[:,12:15],int(47*scale))
        thickness *= np.clip(1.35+1.6*body+.48*grain_field,1,3.8)
        opacity *= np.clip(.89+.23*grain_field+.07*relief,.58,1)
    data = data[:,:18]
    data,faces = contour(np.column_stack((data,thickness,opacity)),faces,signed)
    if not len(faces):
        return None
    ids,inverse = np.unique(faces,return_inverse=True)
    # Seal the thin lens against the liquid. Boundary edges include both
    # the outer perimeter and the rims of the apertures inside it.
    shell = seal(inverse,len(ids))
    floor = data[ids,:3] - .00012*data[ids,15:18]
    xyz = np.concatenate((data[ids,:3]+data[ids,15:18]*data[ids,18:19],floor))
    ob = geometry("Rafts",xyz,shell,foam)
    chart_weight.default_value = blend
    for start,name in ((9,"current"),(12,"alternate")):
        axis = ob.data.attributes.new(name,"FLOAT_VECTOR","POINT")
        axis.data.foreach_set("vector",np.tile(data[ids,start:start+3].astype(np.float32).ravel(),2))
    attr = ob.data.attributes.new("opacity","FLOAT","POINT")
    # Two crossings give the integrated opacity of the column.
    alpha = 1-np.sqrt(1-data[ids,19])
    attr.data.foreach_set("value",np.tile(alpha.astype(np.float32),2))
    blur(ob,xyz,np.tile(data[ids,3:6],(2,1)))
    print("Raft triangles",len(shell))
    return ob

@lru_cache(maxsize=7)
def contact_height(frame):
    # Highest vertex in each ~5 cm column. Read positions only, even
    # when rendering a single frame from the middle of a sequence.
    with open(directory/f"{frame:05}.wfp","rb") as fp:
        n = struct.unpack("<4s7I",fp.read(32))[2]
        x,y,z = np.fromfile(fp,"<f4",6*n).reshape(n,6)[:,:3].T
    i = np.rint((x+1)*40).astype(int).clip(0,80)
    j = np.rint((.5-y)*40).astype(int).clip(0,80)
    top = np.full((81,81),-.4)
    np.maximum.at(top,(j,i),z)
    return top


def ledge_fans(frame):
    # Catch advancing sheets between rock vertices. Sparse or newly
    # visible columns cannot supply a reliable contact speed.
    batches = [np.empty((0,9))]
    for key in range(max(meta["first"]+1,frame-5),frame+1):
        prev,now = contact_height(key-1),contact_height(key)
        rise = (now-prev)*24*scale
        # Exclude the offshore blending zone beyond the arch.
        j,i = np.where(((rise>.48)&(prev>-.15)&(now>-.06))[:65])
        pos = np.column_stack((i/40-1,.5-j/40,now[j,i]))
        gap = solid.distance(pos)
        select = (gap>-.006)&(gap<.052)
        if not select.any():
            continue
        rng = np.random.default_rng(meta["seed"]+key)
        ids = rng.permutation(np.flatnonzero(select))[:48]
        pos = pos[ids]
        d = np.eye(3)[:2]*.019
        normal = np.stack([solid.distance(pos+h)-solid.distance(pos-h) for h in d],1)
        normal /= np.maximum(.009,np.linalg.norm(normal,axis=1,keepdims=True))
        lift = (.98+.49*rise[j[ids],i[ids]].clip(0,2)+rng.random(len(ids))*.46)/scale
        vel = normal*lift[:,None]*.39
        batches.append(np.column_stack((pos,vel,lift,(.014+.022*rng.random(len(ids)))/scale,
                                        np.full(len(ids),(frame-key+.5)/24),rng.random(len(ids))*6.28)))
    return np.vstack(batches)


def offshore(xy, index):
    x,d = xy[:,0],-xy[:,1]
    phase = 2*math.pi*index/96
    return (.064*np.sin(3.7*d-.92*x+phase+.72)+.019*np.sin(7.1*d+2.7*x+2*phase)
            +.007*np.sin(13*d-5.3*x+3*phase)
            +.003*np.sin(21*d+13*x+5*phase)+.002*np.sin(33*d-12*x+6*phase))*np.clip((12-d)/7,0,1)

for index in range(int(first),int(last)+1):
    vertices, triangles, points, film = read_frame(index)
    if mesh_res:
        # Extend chart positions with the contact skin. Otherwise a single
        # undistorted texel can be pulled across the entire buried wedge.
        original = vertices[:,:3].copy()
        solid.embed(vertices)
        if art:
            # Relax the last 1.1 metres into the same wave train.
            # Keep the cap below the overlap and carry both foam charts.
            mouth = vertices[:,1]<-.87
            v = vertices[mouth]
            t = np.clip((-v[:,1]-.87)/.55,0,1)
            w = t*t*(3-2*t)
            crest = offshore(v,index)
            # Keep a positive vertical Jacobian even on the end wall.
            # The film mesh is closed here, including its submerged side.
            cell = np.rint((v[:,:2]+[1.2,1.7])*meta["res"]).astype(np.int32)
            _,column = np.unique(cell,axis=0,return_inverse=True)
            column = column.ravel()
            upper = np.full(column.max()+1,-1.)
            np.maximum.at(upper,column,v[:,2])
            taper = np.clip((-v[:,1]-1.39)*16,0,1)
            v[:,2] += w*(crest-.82*v[:,2]-.18*upper[column]-.016*taper)
            v[:,3:] *= 1-w[:,None]
            vertices[mouth] = v
        extension = vertices[:,:3]-original
        if view not in ("clay","foam-only"):
            caustics.update(vertices[:,:3],triangles)
        wet = np.fromfile(directory/f"{index:05}.wet",np.uint8).astype(np.float32)/255
        if len(wet)!=offset:
            raise ValueError("Wrong mesh wetness size")
        runoff = np.fromfile(directory/f"{index:05}.wfr","<f4") if meta.get("impact") else np.zeros_like(wet)
        for rock,start,length,parents,drainage in mesh_objects:
            rivulets = runoff[start:start+length]
            tracks = drainage.tracks(rivulets,parents) if drainage else 0
            moisture = wet[start:start+length]
            if parents:
                # Diffuse on the welded cage before sharpening the tide
                # boundary. Isolated dry vertices otherwise print diamonds.
                a,b = parents[0]
                ends = np.concatenate((a,b))
                neighbours = np.concatenate((b,a))
                degree = np.maximum(1,np.bincount(ends,minlength=length))
                for _ in range(3):
                    mean = np.bincount(ends,moisture[neighbours],minlength=length)/degree
                    moisture = (.34*moisture+.66*mean).astype(np.float32)
            for a,b in parents:
                moisture = np.concatenate((moisture,.5*(moisture[a]+moisture[b])))
                rivulets = np.concatenate((rivulets,.5*(rivulets[a]+rivulets[b])))
            rivulets = np.clip((rivulets-.18)*2.1,0,1)
            moisture = np.maximum(np.clip((moisture-.34)*4.5,0,1),rivulets)
            if art:
                moisture = np.maximum(moisture,tracks)
                rivulets = np.maximum(rivulets,tracks)
            rivulets = np.maximum(rivulets*.26,tracks)
            rock.data.attributes["runoff"].data.foreach_set("value",rivulets)
            rock.data.attributes["film"].data.foreach_set("value",moisture)
            rock.data.update()
        if shot or bay_pass or view in ("cove","gap","lee","bay"):
            push = min(1,index/143)
            if shot:
                camera.data.lens = shot["lens"]
                camera.location = blender_xyz(shot["eye"])
                target = blender_xyz(shot["at"])
            elif bay and view!="lee":
                camera.location = (-.43,-1.79+.14*push,1.5)
                target = (.038,-.385,.14)
            elif bay:
                camera.location = (-.49,-.91+.07*push,.54)
                target = (-.052,-.425,.061)
            elif view=="lee":
                camera.location = (-.073,-.33+.072*push,.345)
                target = (.21,-.117,.102)
            else:
                camera.location = (-.052,-1.39+.13*push,.395)
                target = (.043,-.42,.155)
            aim(camera,target)
            camera.data.dof.focus_distance = (Vector(target)-camera.location).length
    for phase,omega in trains:
        phase.default_value = omega*index/24
    # Feather moisture across neighbouring texels before it reaches
    # the triangular faces. Preserve narrow vertical paths down the wall.
    moisture = film.reshape(80,256).astype(np.float32)
    for axis in (0,0,1):
        left,right = np.roll(moisture,1,axis),np.roll(moisture,-1,axis)
        if axis==0:
            left[0],right[-1] = moisture[0],moisture[-1]
        else:
            left[:,0],right[:,-1] = moisture[:,0],moisture[:,-1]
        moisture = (left+right+2*moisture)*.25
    for rock,uv,z in rock_objects:
        wetness = np.maximum(np.clip((.219-z)*8.4,0,1),
                             np.where(z>.6,0,1-np.exp(-moisture.ravel()[uv]/13)))
        rock.data.attributes["film"].data.foreach_set("value",np.tile(wetness.astype(np.float32),2))
        rock.data.update()
    liquid = geometry("Liquid",vertices[:,:3],triangles,black if view=="foam-only" else (water_clay if art else clay) if view=="clay" else water)
    blur(liquid,vertices[:,:3],vertices[:,3:])
    objects = [liquid]
    if art:
        xyz = np.column_stack((ocean_xy,offshore(ocean_xy,index)))
        objects.append(geometry("Horizon",xyz,ocean_faces,water_clay if view=="clay" else black if view=="foam-only" else distant))
    if view != "clay":
        rafts = sheet(index,vertices,triangles)
        if rafts:
            objects.append(rafts)
        # Legacy kind 1 points are already represented in the sheet.
        spray = points[points[:,8]==2]
        if meta.get("fans") and view!="foam-only":
            from splash import curtains,topology
            fans = np.fromfile(directory/f"{index:05}.wfj","<f4").reshape(-1,9)
            if art:
                fans = np.vstack((fans,ledge_fans(index)))
                fans[:,6] *= 1.34
                if len(fans):
                    # Fine spindrift separates on either side of each fan.
                    plume = np.repeat(fans,9,axis=0)
                    azimuth = plume[:,8]+np.arange(len(plume))%9*17.53
                    age = plume[:,7]
                    v = plume[:,3:6].copy()
                    v[:,0] += .22*np.sin(azimuth)
                    v[:,1] += .21*np.cos(azimuth*2.)
                    v[:,2] *= 1.08+.31*np.sin(azimuth*3.)
                    dust = np.zeros_like(plume)
                    dust[:,:3] = plume[:,:3]+v*age[:,None]
                    dust[:,2] -= 4.905*age**2/scale
                    dust[:,3] = (.0014+.00082*np.cos(5*azimuth))/scale
                    dust[:,4:7] = v
                    dust[:,6] -= 9.81*age/scale
                    dust = dust[dust[:,6]>-plume[:,5]]
                    if len(dust):
                        objects.append(spheres("Spindrift",dust,mist,1))
            fans = fans[fans[:,7]<np.minimum(.112,.85*fans[:,5]*scale/9.81)]
            if len(fans):
                xyz,speed = curtains(fans,scale)
                shell = seal(copies(topology(),104,len(fans)),len(xyz)//2)
                splash = geometry("Impact sheets",xyz,shell,drop[0])
                blur(splash,xyz,speed)
                objects.append(splash)
        spray[:,3] = np.minimum(spray[:,3],(.006 if meta.get("fans") else .00195)/scale)
        if len(spray) and view!="foam-only":
            objects.append(spheres("Spray",spray,drop[0],2))
    scene.frame_set(1)
    assert abs(liquid.data.shape_keys.key_blocks[1].value - .5) < .0001
    scene.render.filepath = str((output/f"{index:05}.png").resolve())
    bpy.ops.render.render(write_still=True)
    for ob in objects:
        mesh = ob.data
        bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.meshes.remove(mesh)
    for action in list(bpy.data.actions):
        if not action.users:
            bpy.data.actions.remove(action)
    print("Rendered", index, flush=True)
