"""Area-weighted relaxation of the exposed sea, in metres (Z up)."""
import numpy as np


def smooth(x):
    t = np.clip(x, 0, 1)
    return t*t*(3-2*t)


def relax_pairs(vertices, triangles, pairs, signed):
    """Untangle sub-mm reversed edges only in otherwise level one-rings."""
    ids = np.unique(np.concatenate(pairs))
    marked = np.zeros(len(vertices),bool)
    marked[ids] = True
    ring = triangles[marked[triangles].any(1)]
    points = vertices[ring,:3]
    eligible = (np.ptp(points[:,:,2],axis=1)<.01)
    marked[ring[~eligible]] = False
    ids = ids[marked[ids]]
    if not len(ids):
        return
    row,col = np.nonzero(marked[ring])
    index = np.searchsorted(ids,ring[row,col])
    delta = points[row,:,:2].mean(1)-points[row,col,:2]
    shift = np.zeros((len(ids),2))
    np.add.at(shift,index,delta)
    shift *= .04/np.bincount(index)[:,None]
    shift *= np.minimum(1,.0008/np.maximum(np.linalg.norm(shift,axis=1),1e-9))[:,None]
    # Reject locally if a neighbour would turn over.
    def projected(p):
        a,b,c = p.transpose(1,0,2)
        return np.cross(b-a,c-a)[:,2]
    old = projected(points)
    original = vertices[ids,:2].copy()
    vertices[ids,:2] += shift
    # Each rejection restores at least one endpoint permanently.
    while True:
        current = projected(vertices[ring,:3])
        bad = (current<=0)&(current<old)
        if not bad.any():
            np.add.at(signed,ring.ravel(),np.repeat(current-old,3))
            return
        reject = np.unique(index[bad[row]])
        vertices[ids[reject],:2] = original[reject]


def repair(vertices, triangles, contact=None, gain=1.):
    x,y,z = vertices[:,:3].T
    if contact is None:
        # Stay outside the travelling break. Fade before the tank skirt.
        margin = np.maximum.reduce((x-4.6,-6-x,y-3,-17-y))
        gate = smooth(margin/.45)*smooth((.28-abs(z-2))/.15)
        gate *= smooth(35-np.maximum(abs(x),abs(y)))
        if vertices.shape[1]>=6:
            gate *= smooth((1.5-abs(vertices[:,5]))/1.1)
    else:
        # A separate, anisotropic filter for the low receiving surface.
        # Avoid mixing the falling sheet into the trough below it.
        gate = gain*smooth((1.55-abs(x-4.25))/.55)*smooth((2.65-abs(y+contact))/.85)
        gate *= smooth((2.54-z)/.20)*smooth((z-1.94)/.12)
    ids = np.flatnonzero(gate)
    if not len(ids):
        return
    # Signed tributary area is the exact volume derivative, including
    # triangles crossing the transition. Unsigned area detects vertical
    # sheets without rejecting individual almost vertical slivers.
    signed = np.zeros(len(z))
    area = np.zeros_like(signed)
    pairs = []
    for start in range(0,len(triangles),524288):
        t = triangles[start:start+524288]
        t = t[(gate[t]>0).any(1)]
        if not len(t):
            continue
        a,b,c = vertices[t,:3].transpose(1,0,2)
        n = np.cross(b-a,c-a)
        flipped = t[n[:,2]<0]
        if contact is None and len(flipped):
            flipped = flipped[(gate[flipped]>.999).all(1)]
            for j in range(3):
                edge = flipped[:,[j,(j+1)%3]]
                short = np.linalg.norm(vertices[edge[:,0],:3]-vertices[edge[:,1],:3],axis=1)<.001
                if short.any():
                    pairs.append(edge[short])
        for dest,w in ((signed,n[:,2]),(area,np.linalg.norm(n,axis=1))):
            dest += np.bincount(t.ravel(),np.repeat(w,3),minlength=len(z))

    if pairs:
        relax_pairs(vertices, triangles, pairs, signed)

    # Scatter and gather continuously on a fixed world grid. Binomial
    # kernel sigma is 5 cm on the apron, 4 x 17.7 cm at contact.
    scale = 20 if contact is None else (25,8)
    u,v = (vertices[ids,:2].astype(float)*scale).T
    i,j = np.floor(u).astype(int),np.floor(v).astype(int)
    u -= i
    v -= j
    i -= i.min()
    j -= j.min()
    width = i.max()+2
    shape = (j.max()+2,width)
    base = j*width+i
    taps = [(base,(1-u)*(1-v)),(base+1,u*(1-v)),
            (base+width,(1-u)*v),(base+width+1,u*v)]

    def average(values):
        bins = np.zeros(shape)
        for cell,w in taps:
            bins.flat[:] += np.bincount(cell,w*values,minlength=bins.size)
        for axis in ((0,1) if contact is None else (0,0,1)):
            p = np.moveaxis(bins,axis,0)
            q = np.pad(p,((2,2),(0,0)))
            p[:] = (q[:-4]+4*q[1:-3]+6*q[2:-2]+4*q[3:-1]+q[4:])/16
        return sum(w*bins.ravel()[cell] for cell,w in taps)

    if contact is not None:
        # Ignore disconnected inclined facets when gathering heights.
        gate[ids] *= smooth((signed[ids]/np.maximum(area[ids],1e-16)-.92)/.065)
        area[ids] *= gate[ids]
    mass = area[ids]
    projected = signed[ids]
    total = np.maximum(average(mass),1e-16)
    weight = gate[ids]
    if contact is None:
        weight = weight*smooth((average(projected)/total-.94)/.045)
    else:
        weight *= smooth(total/.004)
    weight *= projected>0
    volume = weight*projected
    if volume.sum()>0:
        # Iterate locally to remove the narrow residual left by the
        # feathered gain without pulling the steep wall into the filter.
        for _ in range(1 if contact is None else 3):
            dz = average(mass*(z[ids]-2))/total-(z[ids]-2)
            z[ids] += weight*(dz-(volume*dz).sum()/volume.sum())
