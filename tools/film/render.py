"""Render WFP1 from Blender's command line. All distances are metres."""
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
scene.view_settings.exposure = .35
scene.world = bpy.data.worlds.new("Sky")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get("Background")
background.inputs[0].default_value = (.32, .54, .82, 1)
background.inputs[1].default_value = .64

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
camera.location = (-.23, -1.46, .52)
aim(camera, (-.22, -.26, .068))
if view == "raft-close":
    camera.location = (.18, -.86, .32)
    aim(camera, (.19, -.28, .09))
elif view in ("eye", "far"):
    camera.location = (.4, -3 if view == "eye" else -5.7, 1.7)
    aim(camera, (0, -.5, 0))
elif view not in ("rock", "clay", "foam-only"):
    raise ValueError("Unknown view " + view)
sun = obj("Low sun", bpy.data.lights.new("Low sun", "SUN"))
sun.location = (-3, -2.2, 1.8)
aim(sun, (0, 0, 0))
sun.data.energy = 3.6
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

water, interface, surface = shader("Sea water", "Glass", (1, 1, 1), .019)
interface.inputs["IOR"].default_value = 1.33
absorb = water.node_tree.nodes.new("ShaderNodeVolumeAbsorption")
absorb.inputs["Color"].default_value = (.055, .71, .66, 1)
absorb.inputs["Density"].default_value = 3.2
water.node_tree.links.new(absorb.outputs[0], surface.inputs["Volume"])
# Let direct lighting traverse the dielectric boundary on shadow rays.
# Absorption still applies throughout the path inside the liquid.
nodes = water.node_tree.nodes
link = water.node_tree.links.new
mix = nodes.new("ShaderNodeMixShader")
link(nodes.new("ShaderNodeLightPath").outputs["Is Shadow Ray"], mix.inputs[0])
link(interface.outputs[0], mix.inputs[1])
link(nodes.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[2])
link(mix.outputs[0], surface.inputs[0])
grain(water, interface, 13, .00078, (.51, 2.4, 1))
grain(water, interface, 32, .00027, (.86, 1.65, 1))
grain(water, interface, 102, .000053)
clay = shader("Clay", "Principled", (.49, .49, .49), .46)[0]
black = shader("Isolation", "Diffuse", (0, 0, 0), 1)[0]
stone, rock_bsdf, _ = shader("Granite", "Principled", (.32, .29, .26), .76)
grain(stone, rock_bsdf, 94, .003)
grain(stone, rock_bsdf, 420, .00048)
tree = stone.node_tree
wet = tree.nodes.new("ShaderNodeAttribute")
wet.attribute_name = "film"
def ramp(attr, low, high, socket):
    node = tree.nodes.new("ShaderNodeValToRGB")
    node.color_ramp.elements[0].color = (*low, 1)
    node.color_ramp.elements[1].color = (*high, 1)
    tree.links.new(attr.outputs["Fac"], node.inputs[0])
    tree.links.new(node.outputs[0], rock_bsdf.inputs[socket])
ramp(wet, (.35, .313, .28), (.025, .026, .028), "Base Color")
ramp(wet, (.74,)*3, (.095,)*3, "Roughness")
foam, milky, _ = shader("Fine air", "Principled", (.92, .95, .96), .31)
milky.inputs["Subsurface Weight"].default_value = .21
milky.inputs["Subsurface Scale"].default_value = .0006
milky.inputs["Transmission Weight"].default_value = .12
milky.inputs["IOR"].default_value = 1.33
milky.inputs["Roughness"].default_value = .19
opacity = foam.node_tree.nodes.new("ShaderNodeAttribute")
opacity.attribute_name = "opacity"
foam.node_tree.links.new(opacity.outputs["Fac"],milky.inputs["Alpha"])
drop = shader("Spray", "Glass", (1, 1, 1), .028)
drop[1].inputs["IOR"].default_value = 1.33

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
    return -.337 + .019*np.sin(11*x-y)*np.cos(14*y) + .045*np.exp(-8*(y+.1)**2)


def stones(name, count, scale, color):
    base, tris = templates[2 if scale > .03 else 1]
    center = rng.uniform((-1.4, -1.6, -.36), (1.4, .55, -.34), (count, 1, 3))
    center[:,:,2] = bed(center[:,:,0], center[:,:,1])
    radius = scale*rng.uniform(.28, 1, (count, 1, 1))**1.5
    xyz = center + (base[None]*radius*rng.uniform(.81, 1.19, (count,len(base),1)))*[1,.76,.62]
    mat, s, _ = shader(name, "Principled", color, .67)
    grain(mat, s, 144, .0014)
    geometry(name, xyz.reshape(-1,3), copies(tris, len(base), count), mat, False)

if view not in ("foam-only", "clay"):
    stones("Gravel", 8000, .027, (.18,.16,.13))
    stones("Cobble", 740, .083, (.095,.091,.083))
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
profile = np.fromfile(directory/"profile.f32", "<f4").reshape(161,421)
rock_objects = []
for left, right in ((0,148),(151,336),(340,420)):
    # Form the front around the collision profile. Fold the perimeter back
    # to meet the rear surface of each separate block.
    z,x = np.mgrid[0:161, left:right+1]
    x = x/140-1.5
    z = z/100-.6
    width = x.shape[1]
    y = -profile[:,left:right+1].astype(float)
    notch = abs(z-.43*x+.043+.018*np.sin(17*x))
    y += .032*np.exp(-notch*122)
    # Fracture planes from the two closest mineral blocks. Recess
    # their seams and break the top shoulder at a different angle per rock.
    first_d = np.full_like(x, 100.)
    second_d = first_d.copy()
    for _ in range(20):
        u, v = rng.uniform([x.min(), -.4], [x.max(), .95])
        dist = ((x-u)+.56*(z-v))**2 + (1.25*(z-v)+.013*np.sin(23*x+13*z))**2
        second_d = np.minimum(second_d, np.maximum(first_d, dist))
        first_d = np.minimum(first_d, dist)
    seam = np.sqrt(second_d) - np.sqrt(first_d)
    y += .035*np.exp(-seam*116) - .19*np.minimum(.27, seam)
    y += np.maximum(0, z-.29+.38*(x-x.mean()))*.52
    y += np.maximum(0, z-.52-.57*(x-x.mean()))*.36
    y += rng.normal(0,.0019,x.shape)
    edge = np.abs(np.linspace(-1,1,width))[None,:]
    y += .16*edge**10 + .5*np.maximum(0,(z-.36)/.64)**3
    x += rng.normal(0,.001,x.shape)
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
    ob = geometry("Boulder",np.concatenate((front,rear)),faces,black if view=="foam-only" else clay if view=="clay" else stone)
    attr = ob.data.attributes.new("film","FLOAT","POINT")
    uv = np.clip(((front[:,0]+1)*128).astype(int),0,255)+256*np.clip(((.6-front[:,2])/.0075).astype(int),0,79)
    rock_objects.append((ob,uv,front[:,2]))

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

def refine(data, faces):
    # Unique shared midpoints preserve the topology through folds.
    edges = np.stack((faces, np.roll(faces, -1, axis=1)), axis=2)
    a, b = edges.min(axis=2), edges.max(axis=2)
    size = len(data)
    keys, ids = np.unique(a.astype(np.int64)*size+b, return_inverse=True)
    mid = (data[keys//size]+data[keys%size])*.5
    i,j,k = faces.T
    u,v,w = (ids.reshape(-1,3)+size).astype(np.int32).T
    return np.concatenate((data,mid)), np.concatenate([
        np.stack(t,1) for t in ((i,u,w),(u,j,v),(w,v,k),(u,v,w))])


def cells(x,y,scale,seed):
    # Jittered cell centres, each with a distinct aperture and dome.
    x,y = x*scale,y*scale
    ix,iy = np.floor(x).astype(np.int32),np.floor(y).astype(np.int32)
    d = np.full_like(x, 4)
    aperture = np.full_like(x, 4)
    for i in range(-1,2):
        for j in range(-1,2):
            h = (ix+i)*73856093 ^ (iy+j)*19349663 ^ seed
            h = (h ^ (h>>13))*1274126177
            h ^= h>>16
            dx = x-ix-i-.15-(h&255)*.00274
            dy = y-iy-j-.15-((h>>8)&255)*.00274
            distance = (dx*dx+dy*dy).astype(np.float32)
            d = np.minimum(d,distance)
            aperture = np.minimum(aperture, distance/(.18+.82*((h>>16)&255)/255))
    return np.sqrt(d), np.sqrt(aperture)


def sheet(index, vertices, triangles):
    fields = np.fromfile(directory/f"{index:05}.wfs","<f4").reshape(len(vertices),9)
    # Store mass-weighted age for interpolation across the perimeter.
    fields[:,1] *= fields[:,0]
    normals = np.zeros_like(vertices[:,:3])
    a,b,c = vertices[triangles.T,:3]
    cross = np.cross(b-a,c-a)
    for corner in triangles.T:
        np.add.at(normals,corner,cross)
    normals /= np.maximum(1e-10,np.linalg.norm(normals,axis=1,keepdims=True))
    data = np.column_stack((vertices,fields,normals))
    mask = (fields[:,0]>.45) & (fields[:,2]>-.32)
    active = triangles[mask[triangles].any(axis=1)]
    if not len(active):
        return None
    ids, inverse = np.unique(active,return_inverse=True)
    data, faces = data[ids],inverse.reshape(-1,3).astype(np.int32)
    levels = max(0,round(math.log2(1/(2*meta["res"]*.00145))))
    for _ in range(levels):
        data,faces = refine(data,faces)
    rho = data[:,6]
    age = data[:,7]/np.maximum(.001,rho)
    body = np.clip((rho-.6)/7,0,1)
    fold = np.clip((1-age)*1.5,0,1)*np.clip(rho/4,0,1)
    blend = math.sin(math.pi*(index%24)/24)**2
    fine = large = dome = 0
    for start, weight in ((9,blend),(12,1-blend)):
        if weight<1e-6:
            continue
        x,y,z = data[:,start:start+3].T
        u,v = x+.31*z,y-.52*z
        d,hole = cells(u,v,137,meta["seed"]&0x7fffffff)
        _,big = cells(u,v,44,(meta["seed"]^527)&0x7fffffff)
        dome += weight*np.sqrt(np.maximum(0,1-(d/.46)**2))
        fine += weight*hole
        large += weight*big
    # Erode the thinnest films first. Thick young folds retain their skin.
    edge = rho-(.72+1.55*age)+.27*(dome-.5)
    holes = np.minimum(fine-.34*age,large-.46*age*body)
    signed = np.minimum(np.minimum(edge, 5*(holes+fold)),data[:,8]+.32)
    # Move the first exterior ring onto the zero contour.
    keep = signed>0
    faces = faces[keep[faces].any(axis=1)]
    if not len(faces):
        return None
    outer,inner = faces.ravel(),np.roll(faces,-1,axis=1).ravel()
    take = ~keep[outer] & keep[inner]
    a,b = outer[take],inner[take]
    t = (-signed[a]/(signed[b]-signed[a]))[:,None]
    data[a] += t*(data[b]-data[a])
    ids,inverse = np.unique(faces,return_inverse=True)
    ramp = np.sqrt(np.clip(signed*5,0,1))
    thickness = .00016+ramp*(.00045+.0012*body+.0025*fold+.0011*dome)
    xyz = data[ids,:3]+data[ids,15:18]*thickness[ids,None]
    ob = geometry("Rafts",xyz,inverse.reshape(-1,3),foam)
    attr = ob.data.attributes.new("opacity","FLOAT","POINT")
    opacity = (.18+ramp*(.35+.24*body+.36*fold+.11*dome)).clip(0,1)
    attr.data.foreach_set("value",opacity[ids].astype(np.float32))
    blur(ob,xyz,data[ids,3:6])
    print("Raft triangles",len(faces))
    return ob

for index in range(int(first),int(last)+1):
    vertices, triangles, points, film = read_frame(index)
    for rock,uv,z in rock_objects:
        wetness = np.where(z<=0,1,np.where(z>.6,0,np.minimum(1,film[uv]/42)))
        rock.data.attributes["film"].data.foreach_set("value",np.tile(wetness.astype(np.float32),2))
        rock.data.update()
    liquid = geometry("Liquid",vertices[:,:3],triangles,black if view=="foam-only" else clay if view=="clay" else water)
    blur(liquid,vertices[:,:3],vertices[:,3:])
    objects = [liquid]
    if view != "clay":
        rafts = sheet(index,vertices,triangles)
        if rafts:
            objects.append(rafts)
        spray = points[points[:,8]==2]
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
