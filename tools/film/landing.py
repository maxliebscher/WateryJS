"""Connected lip/trough contacts in tank space and time-coherent splash."""
import struct
import numpy as np


def smooth(x):
    t = np.clip(x,0,1)
    return t*t*(3-2*t)


def shot_weights(frame):
    # Keep the approved central range exactly neutral. These weights
    # blend shading only. Each emitter has its own measured start.
    return smooth((42-frame)/6),smooth((frame-69)/5)


def bridges(vertices, triangles, origin, lateral):
    # A descending tip can pass through the height band while separated
    # from the trough by air. Require an actual short path on the mesh
    # from descending water to the low, slow surface in the same lane.
    x,y,z = vertices[:,:3].T
    w = vertices[:,5]
    region = (x>2.05)&(x<4.8)&(z>1.92)&(z<2.91)&(y<0)&(y>-12)
    lane = np.floor((lateral-y)*4).astype(np.int32)
    edges = []
    for i in range(0,len(triangles),250000):
        tri = triangles[i:i+250000]
        tri = tri[region[tri].all(1)]
        a,b = tri.ravel(),tri[:,[1,2,0]].ravel()
        keep = lane[a]==lane[b]
        edges.append(np.stack((a[keep],b[keep])))
    if not edges:
        return {}
    ids,inv = np.unique(np.concatenate(edges,1),return_inverse=True)
    a,b = inv.reshape(2,-1)
    length = np.linalg.norm(vertices[ids[a],:3]-vertices[ids[b],:3],axis=1)
    dist = np.where((w[ids]>-.65)&(z[ids]<2.63),0.,np.inf)
    for _ in range(24):
        cost = np.minimum(dist[a]+length,.36)
        before = dist.copy()
        np.minimum.at(dist,b,cost)
        np.minimum.at(dist,a,np.minimum(before[b]+length,.36))
        if np.array_equal(before,dist):
            break
    hit = ids[(dist<.35)&(w[ids]<-1.65)]
    result = {}
    for k in np.unique(lane[hit]):
        group = hit[lane[hit]==k]
        j = group[x[group].argmax()]
        result[int(k)] = (x[j]+origin,z[j]-.10,np.clip(vertices[j,3],5,11))
    return result


def contacts(root, first, last):
    # Read a bounded history for independent single-frame invocations.
    events = {}
    for f in range(first,last+1):
        path = root/f'{f:05}.wwf'
        with path.open('rb') as stream:
            magic,num,n,m,_,r,ox,oy = struct.unpack('<4s7i',stream.read(32))
        if magic!=b'WWF1' or num!=f:
            raise ValueError(f'Invalid contact frame {path}')
        v = np.memmap(path,'<f4','r',64,(n,8))
        t = np.memmap(path,'<i4','r',64+32*n,(m,3))
        for lane,source in bridges(v,t,ox/r,oy/r).items():
            events.setdefault(lane,(f,*source))
    return events


def crown(events, frame, origin, lateral, seed, count=24000):
    """Fixed birth records per quarter metre, evaluated analytically."""
    batches = []
    labels = []
    for k,(contact,x,z,speed) in sorted(events.items()):
        age = frame-contact
        if age<=0 or age>=28:
            continue
        rng = np.random.default_rng([int(seed)&0xffffffff,k])
        # Bundles share a launch direction. Fine strands outrun the sheet.
        group = np.arange(count)//48
        u = rng.random((7,count))
        fan = rng.random((5,group[-1]+1))[:,group]
        birth = 9*(.88*fan[0]+.12*u[0])
        t = (age-birth)/24
        sheet = smooth(1-birth/4)
        speed_x = speed+1.4+sheet*2+2.6*fan[1]+.5*(u[1]-.5)
        speed_z = 1.15+3.1*fan[2]+.55*(u[2]-.5)-.55*sheet
        # The oblique jet runs towards the open shoulder (+Y).
        speed_y = 6.2+6*(fan[3]-.5)+.28*(u[3]-.5)
        p = np.empty((count,7),'f')
        p[:,0] = x-origin+speed*birth/24+speed_x*t+.04*(u[4]-.5)
        p[:,1] = lateral-(k+.84*fan[4]+.16*u[5])/4+speed_y*t
        p[:,2] = z+speed_z*t-4.905*t*t
        p[:,4],p[:,5],p[:,6] = speed_x,speed_y,speed_z-9.81*t
        # Power-law radii with a smooth optical onset and re-entry.
        radius = .00135/(1-.965*u[6])**.62
        p[:,3] = radius*smooth(t*24)*smooth((p[:,2]-2.08)*5)*smooth((.79-t)*7)
        keep = (t>0)&(p[:,3]>0)
        batches.append(p[keep])
        labels.append(k*count+np.flatnonzero(keep))
    if not batches:
        return np.empty((0,7),'f'),np.empty(0,int)
    return np.concatenate(batches),np.concatenate(labels)


def deposit(x,y,z,event,frame,origin):
    start,px,_,speed = event
    age = frame-start
    t = age/24
    dx = x+origin-px-speed*t
    spread = .23+2.7*t
    ripple = np.sin(17*y+3*np.sin(9*dx))+np.sin(29*dx+5*y)
    return smooth(age/8)*smooth((28-age)/10)*smooth((2.96-z)/.57)*np.exp(
        -((dx-.45*spread)/spread)**2)*(.72+.14*ripple)


def footprint(vertices,events,frame,origin,lateral,blend=True):
    x,y,z = vertices[:,:3].T
    lane = (lateral-y)*4
    front = np.zeros(len(x),'f')
    active = {k:e for k,e in events.items() if 0<frame-e[0]<28}
    for k,event in active.items():
        ids = np.flatnonzero((lane>=k)&(lane<k+1)&(z<2.96))
        front[ids] = deposit(x[ids],y[ids],z[ids],event,frame,origin)
    if not blend:
        return front

    # Disjoint seam bands. Blend only where both deposits have support.
    # Return excess to the same band, bounded by the two source values.
    for k,event in active.items():
        if k-1 not in active:
            continue
        ids = np.flatnonzero((abs(lane-k)<.35)&(front>0))
        if not len(ids):
            continue
        u = lane[ids]-k
        a,b = [deposit(x[ids],y[ids],z[ids],e,frame,origin)
               for e in (active[k-1],event)]
        src = front[ids].astype(float)
        target = a+(b-a)*smooth((u+.35)/.7)
        # Limit transfer into exponentially small tails.
        overlap = np.minimum(a,b)/np.maximum(np.maximum(a,b),1e-20)
        weight = smooth(overlap*6)*smooth((.35-abs(u))/.35)
        # Shift the common boundary value, preserving continuity even
        # when the two sides have different sampling densities.
        error = (target-src)*smooth(overlap*6)
        lo,hi = np.minimum(a,b)-src,np.minimum(np.maximum(a,b),src.max())-src
        lo = np.minimum(lo,0)
        hi = np.maximum(hi,0)
        delta = np.clip(error,lo,hi)
        for _ in range(12):
            excess = delta.sum()
            if abs(excess)<1e-8*src.sum():
                break
            free = weight*((delta>lo) if excess>0 else (delta<hi))
            if not free.sum():
                break
            delta = np.clip(delta-excess*free/free.sum(),lo,hi)
        if abs(delta.sum())<1e-6*src.sum():
            front[ids] = src+delta
    return front


def churn_mask(vertices,contact,sheet,air,front):
    # The spent side is a half-plane, not a source of bubbles. Require
    # actual entrainment and fade with distance from the local impact.
    x,y,z = vertices[:,:3].T
    distance = np.hypot((x-3.85)/1.65,(y+contact+.55)/2.35)
    strength = np.maximum(front,np.minimum(sheet,smooth(air/.62)))
    return strength*smooth((1-distance)/.64)*smooth((3.14-z)/.64)
