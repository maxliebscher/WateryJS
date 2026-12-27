"""Inspect bay refraction with Blender's CPU triangle BVH, without shading."""
import gzip
import json
from pathlib import Path
import sys

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def tree(vertices, triangles):
    return BVHTree.FromPolygons(vertices.tolist(), triangles.tolist(), all_triangles=True)


def solids(folder):
    with gzip.open(folder / "scene.wgm") as source:
        bodies = json.load(source)["bodies"]
    points, faces = [], []
    offset = 0
    for body in bodies:
        p = np.array(body["positions"]).reshape(-1, 3)[:, [0, 2, 1]]
        p[:, 1] *= -1
        points.append(p)
        faces.append(np.array(body["indices"]).reshape(-1, 3) + offset)
        offset += len(p)
    return tree(np.concatenate(points), np.concatenate(faces))


def probe(folder, solid, frame, output, view):
    with (folder / f"{frame:05}.wfp").open("rb") as fp:
        n, t = np.fromfile(fp, "<u4", 8)[2:4]
        points = np.fromfile(fp, "<f4", 6*n).reshape(-1, 6)[:, :3]
        faces = np.fromfile(fp, "<i4", 3*t).reshape(-1, 3)
    if boundary:
        boundary.embed(points)
    liquid = tree(points, faces)
    push = frame/143
    origin, target = ((-.43, -1.79+.14*push, 1.5), (.038, -.385, .14))
    if view == "lee":
        origin, target = ((-.49, -.91+.07*push, .54), (-.052, -.425, .061))
    origin = Vector(origin)
    rotation = (Vector(target)-origin).to_track_quat("-Z", "Y")
    w, h = 320, 180
    normal = np.zeros((h, w, 3), np.uint8)
    depth = np.zeros_like(normal)
    exits = total = 0
    for j in range(h):
        for i in range(w):
            ray = rotation @ Vector(((i+.5-w/2)*.72/w, (h/2-j-.5)*.72/w, -1)).normalized()
            point, axis, _, distance = liquid.ray_cast(origin, ray)
            if point is None or solid.ray_cast(origin, ray, distance)[0] is not None:
                continue
            total += 1
            normal[j, i] = 127.5*(1+np.asarray(axis))
            tangent = (ray-ray.dot(axis)*axis)/1.33
            through = tangent-axis*(1-tangent.length_squared)**.5
            start = point+.00002*through
            wall = solid.ray_cast(start, through)[3]
            air = liquid.ray_cast(start, through)[3]
            if air is not None and (wall is None or air < wall):
                exits += 1
                depth[j, i] = (255, min(255, int(air*510)), 0)
            elif wall is not None:
                depth[j, i] = min(255, int(wall*510))
    print(frame, exits, "liquid exits before solid out of", total)
    for name, pixels in (("normal", normal), ("depth", depth)):
        (output / f"{view}-{name}-{frame:05}.ppm").write_bytes(
            f"P6\n{w} {h}\n255\n".encode()+pixels.tobytes())


directory, view, first, last, destination = sys.argv[sys.argv.index("--")+1:]
folder = Path(directory)
output = Path(destination)
output.mkdir(exist_ok=True, parents=True)
solid = solids(folder)
sys.path.insert(0,str(Path(__file__).resolve().parent))
from boundary import Solid
import os
boundary = None if os.getenv("WATERY_RAW") else Solid(folder,json.loads((folder/"scene.json").read_text()))
for index in range(int(first), int(last)+1):
    probe(folder, solid, index, output, view)
