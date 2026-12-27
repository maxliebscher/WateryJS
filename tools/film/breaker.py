"""Transient headland whitewater field. All distances in metres."""
import numpy as np
from apron import smooth

STEP = .09
SIZE = (60, 88, 26)


def stencil(q):
    i = np.floor(q).astype(np.int32)
    frac = q-i
    valid = (i >= 0).all(1) & (i < np.array(SIZE)-1).all(1)
    x,y,z = i[valid].T
    a,b,c = frac[valid].T
    for j in range(8):
        index = ((x+(j&1))*SIZE[1]+y+((j>>1)&1))*SIZE[2]+z+(j>>2)
        yield valid,index,(a if j&1 else 1-a)*(b if j&2 else 1-b)*(c if j&4 else 1-c)


def drift(drops,contact,offset,capacity):
    """Residual cross-shore drift of the low impact relative to the tracking rig."""
    x,y,z,r = drops[:,:4].T
    band = (z>2.07)&(z<3.12)&(abs(y+contact+.95)<2.5)&(abs(x+offset-4)<2.4)&(r>0)
    x,y,z,r = drops[band,:4].T
    # Taper the sample window and bias sparse or empty fans toward
    # the nominal contact. Scale the prior with the export quota.
    w = smooth((3.12-z)/.5)*smooth((z-2.07)/.24)*smooth((2.5-abs(y+contact+.95))/.9)
    w *= smooth((2.4-abs(x+offset-4))/.64)*smooth(r/.0007)
    return float(np.clip(np.dot(x+offset-3.46,w)/(w.sum()+min(capacity,4000000)/2500),-.38,1.52))


def filaments(parcels, labels, weight, capacity):
    """Trace tapered strings in metres along measured WWA trajectories.

    A fixed label owns the length, taper and thickness even when the
    moving window compacts or reorders the export.
    """
    from plume import uniform

    key = labels.astype(np.uint32,copy=False)
    use = (weight>0)&(uniform(key+413)<min(1,76000/min(capacity,4000000)))
    key = key[use]
    p = parcels[use]
    u = np.linspace(-1,1,9,dtype='f')
    t = (.004+.017*uniform(key+53)[:,None])*u
    xyz = p[:,None,:3]+t[:,:,None]*p[:,None,4:7]
    xyz[:,:,2] -= 4.905*t*t
    width = (.014+.043*uniform(key+83)**3)*np.sqrt(weight[use])
    radius = width[:,None]*(1-.52*u*u)
    return xyz.reshape(-1,3).astype('f'),radius.ravel().astype('f')


def billows(drops, vertices, contact, origin, lateral, frame, capacity=250000, *, dx=None, labels=None):
    """Splat the ascending parcels and their short forward wash.

    Keep the lattice fixed across moving tank resets. Evaluate detail
    in the translating breaker frame, backtraced along local currents.
    """
    shift = np.array([origin-.355*frame,-lateral,0])
    lower = np.floor(np.array([-1.75,-contact-lateral-5.8,1.7])/STEP)*STEP-shift
    offset = shift[0]+3
    if dx is None:
        dx = drift(drops,contact,offset,capacity)
    offset -= dx
    field = np.zeros(np.prod(SIZE),'f')
    current = np.zeros((3,len(field)),dtype=field.dtype)
    x,y,z,r = drops[:,:4].T
    ids = np.flatnonzero((r>0)&(z<3.52)&(z>1.91)&(x+offset>1.7)&(x+offset<5.7)&
                         (y+contact<1.6)&(y+contact>-5.35))
    strands = []
    for block in range(0,len(ids),131072):
        d = drops[ids[block:block+131072]]
        x,y,z,r = d[:,:4].T
        w = smooth((3.18-z)/.82)*smooth((5.27-abs(y+contact))/1.18)
        w *= smooth((1.38-y-contact)/1.1)*smooth((1.98-abs(x+offset-3.68))/.84)
        w *= np.minimum(1,(r/.001)**2)
        if labels is not None:
            from plume import uniform
            keys = labels[ids[block:block+len(d)]]
            strands.append(filaments(d,keys,w,capacity))
            # Carry high-density knots with a fixed subset of parcels.
            # E[u**9] = .1, so mean deposited mass is unchanged.
            w *= .46+5.4*uniform(keys+682)**9
        for t in (0,.055,.11,.165):
            p = d[:,:3]+t*d[:,4:7]
            p[:,2] = np.maximum(2.04,z-(z-2.04)*t*5)
            for valid,index,k in stencil((p-lower)/STEP):
                weight = k*w[valid]*(1-4*t)
                np.add.at(field,index,weight)
                for axis in range(3):
                    np.add.at(current[axis],index,weight*d[valid,4+axis])
    # WWA4 retains at most four million explicit parcels. Their
    # individual radii include lifetime fade but not sampling weight.
    sampling = 250000/min(capacity,4000000)
    field *= sampling
    current *= sampling
    grid = np.vstack((field,current)).reshape((4,*SIZE))
    for _ in range(3):
        for axis in range(3):
            a = np.moveaxis(grid,axis+1,0)
            a[1:-1] = .25*(a[:-2]+2*a[1:-1]+a[2:])
    # Saturate optically dense cores without scaling their extent with
    # the number of secondary render drops.
    field = grid[0].ravel()
    ids = np.flatnonzero(field>.002)
    xyz = lower+STEP*np.column_stack(np.unravel_index(ids,SIZE))
    x,y,z = (xyz+shift).T
    velocity = grid[1:].reshape(3,-1)[:,ids].T/field[ids,None]
    x = x-.056*(velocity[:,0]-8.52)-.4*(z-2)
    y = y-.62*frame/24
    curl = np.sin(7*x+4*y+5*z)+.58*np.cos(13*y-11*z+4*x)
    detail = np.sin(10*z-5*y+2*curl)+.5*np.sin(21*x+16*y+curl)+.25*np.cos(43*z+25*y)
    density = smooth(np.log1p(field[ids]*7.5)/3.3)
    density *= np.clip(.67+.47*detail+.32*curl,.08,1)
    density *= smooth((xyz[:,2]-1.91)/.18)
    density *= smooth((4.72+.35*curl+.16*detail-xyz[:,0]-offset)/.68)
    density *= smooth((3.18+.15*curl+.1*detail-xyz[:,2])/.55)
    # Thin the upper fringe into lobes; retain a continuous base.
    density *= smooth((2.96+.26*curl+.21*detail-xyz[:,2])/.42)
    # Never punch out the receiving sea surface.
    # Intersect entrainment with actual puff coverage: cutting a face
    # above the density surface opens a refracted path to the sky.
    envelope = smooth(field.reshape(SIZE)/.25)
    for _ in range(3):
        for axis in range(3):
            a = np.moveaxis(envelope,axis,0)
            a[1:-1] = np.maximum(a[1:-1],.86*np.maximum(a[:-2],a[2:]))
    field.fill(0)
    field[ids] = density
    cover = field.reshape(SIZE).copy()
    for axis in range(3):
        a = np.moveaxis(cover,axis,0)
        a[1:-1] = np.maximum(a[1:-1],.86*np.maximum(a[:-2],a[2:]))
    envelope *= smooth((cover-.22)/.4)*smooth((field.reshape(SIZE)-.08)/.19)
    mask = np.zeros(len(vertices),'f')
    x,y,z = vertices[:,:3].T
    near = np.flatnonzero((x+offset>1.3)&(x+offset<6.45)&(z>2)&(z<3.82)&(abs(y+contact)<5.7))
    lift = smooth((z[near]-2.23)/.19)*smooth((3.22-z[near])/.33)
    # Leave the continuous rear wall behind the moving impact intact.
    lift *= smooth((x[near]+offset-2.67)/.47)*smooth((x[near]+offset+dx-2.8)/.45)
    lift *= smooth((4.58-x[near]-offset)/.49)
    for valid,index,k in stencil((vertices[near,:3]-lower)/STEP):
        mask[near[valid]] += envelope.ravel()[index]*lift[valid]*k
    # Deposit foam downstream of the actual footprint. Use time
    # since the peel passed each lane and stop at dry water.
    carpet = np.zeros_like(mask)
    shore = near[z[near]<2.31]
    age = np.maximum(0,-(y[shore]+contact)/7)
    # The low fan leaves a thinning film. Transport the footprint
    # backwards from the receiver along its local surface current.
    travel = np.minimum(.66,age)
    reach = .76+2.45*travel
    cross = .26*reach
    if vertices.shape[1]>=6:
        cross += np.clip(vertices[shore,4],-2,2)*travel*.33
    footprint = field.reshape(SIZE).max(axis=2)
    for step in (.08,.26,.45,.64,.82,1):
        q = (vertices[shore,:3]-lower)/STEP
        q[:,0] -= reach*step/STEP
        q[:,1] -= cross*step/STEP
        q[:,2] = 1
        for valid,index,k in stencil(q):
            carpet[shore[valid]] += k*footprint.ravel()[index//SIZE[2]]*(1-.78*step)
    carpet[shore] *= smooth((2.31-z[shore])/.21)*np.exp(-1.6*age)
    # Compress the diffuse halo to a narrow iso-band. The displaced
    # foam particles supply the edge below the grid scale.
    density = smooth((density-.09)/.47)
    keep = density>.012
    centres = xyz[keep].astype('f')
    # Overlapping tapered splats trace the smoothed local velocity.
    # Limit vertical stretch at the sea surface to avoid a sinking skirt.
    sweep = np.clip(.009*velocity[keep],-.09,.09)
    sweep[:,2] *= .55
    width = (.072+.014*np.tanh(detail[keep]))*np.cbrt(density[keep])
    centres = np.concatenate((centres-sweep,centres,centres+sweep))
    radius = np.concatenate((.77*width,width,.61*width)).astype('f')
    if strands:
        centres = np.concatenate([centres]+[p for p,r in strands])
        radius = np.concatenate([radius]+[r for p,r in strands])
    return centres,radius,mask,.56*smooth(carpet)


def rim(drops, labels, contact, capacity, offset=0, *, dx=None):
    """Bundles of fine beads anchored to labelled parcels on the low fan."""
    from plume import uniform

    x,y,z,r = drops[:,:4].T
    offset -= drift(drops,contact,offset,capacity) if dx is None else dx
    active = (r>0)&(z>2.04)&(z<2.98)&(abs(x+offset-3.54)<1.53)&(abs(y+contact+.85)<2.21)
    ids = np.flatnonzero(active)
    ids = ids[uniform(labels[ids]+733)<min(1,270000/min(capacity,4000000))]
    parent = drops[ids]
    strength = smooth((parent[:,2]-2.04)/.21)*smooth((2.98-parent[:,2])/.47)
    strength *= smooth((1.53-abs(parent[:,0]+offset-3.54))/.44)
    strength *= smooth((2.21-abs(parent[:,1]+contact+.85))/.57)
    strength *= smooth(parent[:,3]/.00052)
    # A common speed vector stretches each parcel into a broken filament.
    # No per-frame random numbers or velocity-independent shutter trails.
    key = labels[ids].astype(np.uint32)
    velocity = parent[:,4:7].copy()
    velocity[:,0] *= .46
    velocity[:,1] += 3*uniform(key+33)-.6
    velocity[:,2] = .42*abs(velocity[:,2])+2.2*uniform(key+89)
    slot = np.arange(12,dtype=np.uint32)
    bead = key[:,None]^(slot*2654435761)
    t = (.032+.069*uniform(key+11)[:,None])*(slot+uniform(bead+7))/12
    cloud = np.empty((len(ids),12,7),'f')
    cloud[:,:,:3] = parent[:,None,:3]+velocity[:,None,:]*t[:,:,None]
    cloud[:,:,2] -= 4.905*t*t
    cloud[:,:,4:] = velocity[:,None,:]
    cloud[:,:,6] -= 9.81*t
    cloud[:,:,3] = strength[:,None]*(.00038+.0062*uniform(bead+183)**2)
    return cloud.reshape(-1,7)


def exposed_faces(triangles, immersion):
    """Cull buried glass. Leave the transition ring for per-ray fingers."""
    buried = immersion > .32
    a,b,c = triangles.T
    return triangles[~(buried[a]&buried[b]&buried[c])]


def jets(track, frame, origin, lateral, seed, *, with_ids=False):
    """Fixed launch records per half metre of measured contact."""
    batches, labels = [], []
    for lane, hit in enumerate(track.get('arrival', ())):
        if hit is None or not 0 < frame-hit < 18:
            continue
        rng = np.random.default_rng([seed & 0xffffffff, lane, 32])
        # Bundles share a source and direction. Only shutter motion
        # stretches individual particles.
        n = 18432
        a,b,c,d,e = rng.random((5,n//384)).repeat(384,axis=1)
        u,v,w,s,r = rng.random((5,n))
        # Short, dense packets alternate with longer, sparse filaments.
        birth = 6.5*a**2+(.38+1.5*e)*u
        t = (frame-hit-birth)/24
        vx = 8.52+2.8+6.6*b+.63*(s-.5)
        vy = 7*c-1.1+.86*(v-.5)
        vz = 2.4+5.4*d**3+1.12*(w-.5)
        p = np.empty((n,7),'f')
        p[:,0] = .355*(hit+birth)-3-origin+3.54+.15*(b-.5)+vx*t
        p[:,1] = lateral-(lane+e)/2+.05*(v-.5)+vy*t
        p[:,2] = 2.24+vz*t-4.905*t*t
        p[:,4],p[:,5],p[:,6] = vx,vy,vz-9.81*t
        p[:,3] = (.00048+.011*r**3)*(.48+.84*d)*smooth(t*36)*smooth((.39-t)/.18)
        p[:,3] *= smooth((3.93-p[:,2])/.55)*smooth((16+p[:,1]-lateral)/.35)
        live = p[:,3]>0
        batches.append(p[live])
        if with_ids:
            labels.append(lane*n+np.flatnonzero(live))
    particles = np.concatenate(batches) if batches else np.empty((0,7),'f')
    if with_ids:
        return particles, np.concatenate(labels) if labels else np.empty(0,np.int64)
    return particles


def feather_edge(drops, labels, lateral, gain):
    """Disperse the high spray at the spent end of the 16 m tank."""
    from plume import uniform

    if not gain:
        return
    for start in range(0,len(drops),131072):
        block = drops[start:start+131072]
        key = labels[start:start+len(block)]
        y = block[:,1]-lateral
        edge = gain*smooth((-y-15.06)/.86)*smooth((block[:,2]-3.46)/.86)
        # Individual excursions soften the clipped side of the plume.
        spread = uniform(key+6703)-.5
        block[:,1] += .74*edge*spread
        block[:,3] *= 1-edge*(.22+.39*uniform(key+4523))
