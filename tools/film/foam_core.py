"""Reconstruct the opaque part of a breaking crest in local metres."""
import numpy as np


def surface(field, level):
    """One dual vertex per crossing cell, one quad per crossed edge."""
    inside = field > level
    # The caller supplies a zero halo. All four cells adjacent to each
    # crossing exist, including at the boundary of the active region.
    strides = (field.shape[1]*field.shape[2], field.shape[2], 1)
    values = field.ravel()
    active = np.zeros(field.size, dtype=bool)
    edges = []
    for axis in range(3):
        rows = np.moveaxis(inside, axis, 0)
        cuts = np.moveaxis(rows[1:] != rows[:-1], 0, axis)
        idx = np.ravel_multi_index(np.nonzero(cuts), field.shape).astype(np.int32)
        a,b = strides[(axis+1)%3], strides[(axis+2)%3]
        q = idx[:,None]-np.array([0,a,a+b,b], dtype=np.int32)
        reverse = values[idx] < level
        q[reverse] = q[reverse,::-1]
        active[q] = True
        edges.append((idx,q))
    ids = np.empty(field.size, dtype=np.int32)
    n = np.count_nonzero(active)
    ids[active] = np.arange(n, dtype=np.int32)
    del active, inside
    triangles = np.zeros((sum(len(e[0]) for e in edges)*2,3), dtype=np.int32)
    sums = np.zeros((n,4), dtype=np.float32)
    start = 0
    for axis,(idx,q) in enumerate(edges):
        corners = ids[q]
        xyz = np.column_stack(np.unravel_index(idx, field.shape)).astype(np.float32)
        xyz[:,axis] += (level-values[idx])/(values[idx+strides[axis]]-values[idx])
        # Each corner column is injective for a fixed direction, but
        # reversing the winding swaps columns, so accumulate explicitly.
        for j in range(3):
            sums[:,j] += np.bincount(corners.ravel(), xyz[:,j].repeat(4), minlength=n)
        sums[:,3] += np.bincount(corners.ravel(), minlength=n)
        stop = start+2*len(idx)
        triangles[start:stop:2] = corners[:,[0,1,2]]
        triangles[start+1:stop:2] = corners[:,[0,2,3]]
        start = stop
    return sums[:,:3]/np.maximum(sums[:,3:],1), triangles


def reconstruct(xyz, mass, spray, local, capacity, seed, origin=(0,0,0), spacing=.030, camera=None):
    # Rotate the sampling lattice independently of the transport grid.
    a,b = .373, -.213
    c,s,u,v = np.cos(a),np.sin(a),np.cos(b),np.sin(b)
    basis = np.array([[c,-s*u,s*v],[s,c*u,-c*v],[0,v,u]],dtype=np.float32)
    # Hash world cells rather than array offsets. Empty bins can appear
    # or disappear without changing neighbouring quadrature samples.
    def jitter(keys):
        h = keys.astype(np.uint32) ^ np.uint32(seed)
        h = (h ^ (h >> 16))*np.uint32(0x7feb352d)
        h = (h ^ (h >> 15))*np.uint32(0x846ca68b)
        return (h >> 8).astype(np.float32)/16777216-.5
    wet = (mass>.1)&(xyz[:,2]>1.65)
    anchors = xyz[wet]@basis
    if not len(anchors):
        return np.empty((0,3),'f'), np.empty((0,3),'i')
    # Anchor the rotated lattice to world space as the cache window moves.
    phase = (np.array(origin,dtype=np.float32)@basis/spacing)%1
    lo = np.floor(anchors.min(0)/spacing+phase)-phase-19
    shape = np.ceil(anchors.max(0)/spacing-lo).astype(int)+20
    field = np.zeros(tuple(shape), dtype=np.float32)

    def splat(pos, weight):
        # Linear fractional offsets followed by a separable cubic filter.
        p = pos/spacing-lo
        i = np.floor(p).astype(np.int32)
        frac = p-i
        flat = (i[:,0]*int(shape[1])+i[:,1])*int(shape[2])+i[:,2]
        for j in range(8):
            x,y,z = j&1,(j>>1)&1,j>>2
            factor = weight
            for axis,bit in enumerate((x,y,z)):
                f = frac[:,axis]
                factor = factor*(f if bit else 1-f)
            np.add.at(field.ravel(), flat+int((x*shape[1]+y)*shape[2]+z), factor)

    # Offset a symmetric pair within each transport cell, preserving its
    # centroid. This supports submerged foam without exposing bin faces.
    cell = np.floor((xyz[wet]+np.array(origin,dtype=np.float32))*20).astype(np.int32)
    key = cell@np.array([73856093,19349663,83492791],dtype=np.int32)
    offset = jitter(key[:,None]+np.arange(3,dtype=np.int32))*.042
    weight = np.minimum(mass[wet],32)*.5
    splat(anchors+offset,weight)
    splat(anchors-offset,weight)
    # Independent velocity-aligned splats, with one stratified sample per
    # interval. Integrate over 32 ms and preserve the parcel count.
    if local is not None:
        for start in range(0,len(spray),160000):
            p = spray[start:start+160000]
            d = local[start:start+len(p)]
            keep = (d>.04)&(d<3.6)&(p[:,3]>.00008)&(p[:,2]>1.72)
            p = p[keep]
            if camera is not None:
                near = np.linalg.norm(p[:,:3]-camera,axis=1)
                # Retain near-lens samples as individual drops only.
                p = p[near>1.28]
                attenuation = np.clip((near[near>1.28]-1.28)/1.12,0,1)
            else:
                attenuation = np.ones(len(p))
            # Extend the rising fringe along its ballistic arc. The
            # crown tapers out over the first 60 cm above the trough.
            crown = np.clip((2.72-p[:,2])*1.66,0,1)*np.clip(p[:,6]-.5,0,1)
            pos = p[:,:3]@basis
            vel = p[:,4:7]@basis
            reach = abs(vel)*(.016+.044*crown[:,None])/spacing
            valid = np.all((pos/spacing-lo>4+reach)&
                           (pos/spacing-lo<shape-5-reach),axis=1)
            pos,vel = pos[valid],vel[valid]
            w = (.075*8000000/capacity)*attenuation[valid]*np.clip(1+p[valid,7]*.45,.65,1.35)
            crest = crown[valid,None]
            identity = np.rint((p[valid,7]+1)*32767).astype(np.int32)
            for k in range(5):
                t = (k-2+jitter(identity[:,None]+k)).astype(np.float32)*.0064
                t += (t+.016)*1.375*crest
                splat(pos+vel*t-4.905*t*t*basis[2],w)

    # Cubic B-spline with support radius two samples. The
    # separable passes avoid allocating a dense particle-neighbour table.
    for axis in range(3):
        rows = np.moveaxis(field,axis,0)
        out = np.zeros_like(rows)
        for k,w in enumerate((1,4,1)):
            out[1:-1] += (w/6)*rows[k:len(rows)-2+k]
        rows[:] = out
        del out
    verts,faces = surface(field, 3.2*(spacing/.05)**3)
    return ((verts+lo)*spacing)@basis.T, faces
