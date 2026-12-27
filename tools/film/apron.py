"""Re-triangulate folded calm-water patches in the horizontal plane."""
import numpy as np


def boundary(faces):
    edges = np.stack((faces.ravel(),faces[:,[1,2,0]].ravel()),1)
    _,first,count = np.unique(np.sort(edges,axis=1),axis=0,return_index=True,return_counts=True)
    return edges[first[count==1]]


def repair(vertices, triangles):
    from mathutils.geometry import delaunay_2d_cdt
    # Never flatten the undercut face, the tank bottom or the horizon cap.
    x,y,z = vertices[:,:3].T
    calm = ((x>5)|(x<-6)|(y>3)|(y<-17))&(abs(x)<36)&(abs(y)<36)&(z>1.76)&(z<2.32)
    region = np.flatnonzero(calm[triangles].all(1))
    faces = triangles[region]
    a,b,c = vertices[faces,:3].transpose(1,0,2)
    normals = np.cross(b-a,c-a)
    folded = normals[:,2]<=.73*np.linalg.norm(normals,axis=1)
    if not folded.any():
        return triangles
    mask = np.zeros(len(vertices),bool)
    # Grow past the folds until the boundary itself has a simple projection.
    for step in range(10):
        mask[faces[folded]] = True
        folded = mask[faces].any(1)
        if step < 2:
            continue
        rim = boundary(faces[folded])
        if not len(rim):
            continue
        ids,inv = np.unique(rim,return_inverse=True)
        xy = vertices[ids,:2]
        _,_,patch,original,_,_ = delaunay_2d_cdt(xy.tolist(),inv.reshape(-1,2).tolist(),[],1,1e-10)
        if not patch or any(len(row)!=1 for row in original):
            continue
        fill = ids[np.asarray(original).ravel()[np.asarray(patch)]]
        # CDT includes enclosed islands. Walk only the left sides of the
        # oriented cut edges, stopping at every original boundary.
        walls = set(map(tuple,rim.tolist()))
        adjacent = {}
        for a,b,c in fill.tolist():
            adjacent[a,b] = c
            adjacent[b,c] = a
            adjacent[c,a] = b
        todo = list(walls)
        selected = {}
        while todo:
            a,b = todo.pop()
            c = adjacent.get((a,b))
            if c is None:
                break
            key = min((a,b,c),(b,c,a),(c,a,b))
            if key in selected:
                continue
            selected[key] = (a,b,c)
            for u,w in ((b,c),(c,a)):
                if (u,w) not in walls:
                    todo.append((w,u))
        if not selected:
            continue
        fill = np.asarray(list(selected.values()),dtype=triangles.dtype)
        if set(map(tuple,boundary(fill).tolist())) != walls:
            continue
        keep = np.ones(len(triangles),bool)
        keep[region[folded]] = False
        return np.concatenate((triangles[keep],fill))
    print("No simple apron boundary, keeping original faces")
    return triangles
