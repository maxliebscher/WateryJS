"""Render-time breakup of labelled foam and spray, in metres."""
import numpy as np
from apron import smooth

# The tank is 20 x 12 m. Pad the source by the backtrace distance.
SHAPE = (72,144,144)
STEP = .16


def parcels(drops,offset):
    for start in range(0,len(drops),131072):
        block = drops[start:start+131072]
        # Trace back to a common cross section of each rising fan.
        local = block[:,:3]-.057*block[:,4:7]+offset
        p = local/STEP+(72,128,5)
        use = (p>1).all(1)&(p<np.array(SHAPE[::-1])-2).all(1)&(block[:,3]>0)
        if not use.any():
            continue
        q = p[use]
        i = q.astype(np.int32)
        x,y,z = i.T
        cell = x+SHAPE[2]*(y+SHAPE[1]*z)
        yield start,block,use,local[use],cell,(q-i).T


def neighbours(cell,frac):
    a,b,c = frac
    for i in range(8):
        shift = (i&1)+SHAPE[2]*((i>>1&1)+SHAPE[1]*(i>>2))
        yield cell+shift,(a if i&1 else 1-a)*(b if i&2 else 1-b)*(c if i&4 else 1-c)


def diffuse(field):
    p = field.reshape(SHAPE)
    for axis in range(3):
        q = np.moveaxis(p,axis,0)
        q[1:-1] = .25*(q[:-2]+2*q[1:-1]+q[2:])
    return field


def uniform(keys):
    keys = keys.astype(np.uint32,copy=False)
    h = (keys^(keys>>16))*np.uint32(0x7feb352d)
    h = (h^(h>>15))*np.uint32(0x846ca68b)
    return ((h^(h>>16))>>8)/16777216


def cluster(groups,origin,lateral,frame,burst=0,contact=None):
    # Anchor interpolation to the moving crest, independent of tank jumps.
    offset = np.array([origin+3-.355*frame,-lateral,0],dtype='f')
    field = np.zeros(np.prod(SHAPE),dtype='f')
    for drops,_ in groups:
        for _,block,use,_,cell,frac in parcels(drops,offset):
            area = (block[use,3]/STEP)**2*np.pi
            for ids,w in neighbours(cell,frac):
                np.add.at(field,ids,area*w)
    diffuse(field)
    wide = diffuse(diffuse(field.copy()))
    for drops,keys in groups:
        for start,block,use,p,cell,frac in parcels(drops,offset):
            mass,mean = 0,0
            for ids,w in neighbours(cell,frac):
                mass += field[ids]*w
                mean += wide[ids]*w
            x,y,z = p.T
            u = uniform(keys[start:start+len(block)][use])
            # Concentrate around measured density peaks. Warp connected
            # ridges in the backtraced flow rather than extruding columns.
            fold = np.sin(6*x+4*y-4*z+np.sin(8*y+5*z))
            curl = np.cos(7*z+5*y+2*fold)+.52*np.sin(14*x-8*y+9*z)
            ridge = smooth((mass/(mean+.005)-.85+.36*fold+.32*curl)/.65)
            root = smooth((3.22-block[use,2])/1.04)
            # Fine aerosol through centimetre beads. Keep a few large
            # outliers near low-density edges; never grow a faded parcel.
            radius = .00008+.00992*u**4
            base = block[use,3]
            size = np.minimum(radius,base*1.35)
            gain = .045+1.38*ridge+.85*smooth((u-.965)/.035)
            # Open gaps between the low rising packets. Keep the dense
            # waterline and the lofted, sunlit drops intact.
            height = block[use,2]
            split = burst*smooth((height-2.27)/.43)*smooth((4.25-height)/.75)
            jet = smooth((curl+.84*fold+.32)/1.18)
            skirt = base*1.18*(1-split*(.97-.84*jet))
            packet = size*gain*(1-root)+skirt*root
            block[use,3] = packet*(1-split*(1-jet)*.97)
            if burst:
                # Fast beads have outrun the dense packet. Preserve
                # sparse highlights through gaps in its optical mask.
                fast = smooth((block[use,6]-1.8)/2.8)
                rim = split*fast*smooth((u-.92)/.08)
                block[use,3] = np.maximum(block[use,3],rim*np.minimum(.009,base*2))
            block[use,0] += split*.19*fold
            block[use,1] += split*.16*curl
            block[use,0] += .092*(1-root)*curl
            block[use,1] += .061*(1-root)*fold
            if contact is not None:
                # Sweep a fraction of the low runout into short jets.
                # Follow the same parcel throughout the short arc.
                across = block[use,1]+contact
                lip = smooth((2.3-abs(across))/.9)*smooth((1.85-abs(block[use,0]-3.82))/.68)
                lip *= smooth((height-2.01)/.13)*smooth((2.57+.62*burst-height)/.38)
                speed = (1.55+2.6*burst)*lip*smooth((fold+.54*curl+.16)/.99)
                # Stagger pulses by ID. Both displacement and its time
                # derivative go to zero at the end of each pulse.
                duration = .29+.13*burst
                phase = (frame/(24*duration)+uniform(keys[start:start+len(block)][use]+583))%1
                flight = speed*duration*np.sin(np.pi*phase)**2/np.pi
                kick = speed*np.sin(2*np.pi*phase)
                block[use,2] += flight
                block[use,6] += kick
                block[use,1] += flight*(.65+.35*curl)
                block[use,5] += kick*(.65+.35*curl)
                # Keep the trough covered by a thin, broken foam lace.
                block[use,3] *= 1-lip*(1-jet)*.74


def lip(vertices,lateral,frame,contact):
    """Estimate the front sheet chord in transverse height bins.

    Bin the two sides of the falling surface, rejecting the far wall of
    the cavity. Return thickness in metres and the detached bead cloud.
    """
    x,y,z = vertices[:,:3].T
    ids = np.flatnonzero((x>1.8)&(x<5.4)&(z>2.42)&(z<4.4)&
                         (y>-13)&(y<0)&(vertices[:,5]<-.15))
    depth = np.full(len(x),.38,'f')
    edge = np.zeros_like(depth)
    if not len(ids):
        return depth,edge,np.empty((0,8),'f')
    lane = np.floor((lateral-y[ids])*12).astype(int)
    lane -= lane.min()
    key = lane*64+np.floor((z[ids]-2)*16).astype(int)
    outer = np.full((lane.max()+1)*64,-np.inf,'f')
    np.maximum.at(outer,key,x[ids])
    distance = outer[key]-x[ids]
    chord = np.zeros_like(outer)
    np.maximum.at(chord,key,np.where(distance<.72,distance,0))
    # Normalised binomial interpolation across empty strips.
    mass = (chord>0).astype('f')
    for array in (mass,chord):
        for axis in (0,1):
            line = np.moveaxis(array.reshape(-1,64),axis,0)
            line[1:-1] = .25*(line[:-2]+2*line[1:-1]+line[2:])
    # Interpolate chord and support separately at cell centres.
    u = (lateral-y[ids])*12
    u = np.clip(u-np.floor(u.min())-.5,0,lane.max())
    v = (z[ids]-2)*16-.5
    i,j = u.astype(int),v.astype(int)
    depth_sum = np.zeros(len(ids))
    weight = np.zeros(len(ids))
    for k in (0,1):
        for h in (0,1):
            cell = 64*np.minimum(i+k,lane.max())+j+h
            w = (1-abs(u-i-k))*(1-abs(v-j-h))
            depth_sum += w*chord[cell]
            weight += w*mass[cell]
    # Unsupported samples are not infinitely thin windows. Blend
    # towards an optically thick chord where a second side is missing.
    support = smooth(weight/.32)
    depth[ids] = .38*(1-support)+support*depth_sum/np.maximum(.05,weight)
    active = smooth((-vertices[ids,5]-.24)/1.4)*smooth((.62-distance)/.25)
    active *= smooth((z[ids]-2.42)/.42)*smooth((4.4-z[ids])/.46)
    edge[ids] = active*smooth((y[ids]+contact+1.6)/1.15)
    # The lowest attached point, with staggered release times per lane.
    low = np.full(lane.max()+1,np.inf)
    np.minimum.at(low,lane,np.where(edge[ids]>.28,z[ids],np.inf))
    roots = ids[z[ids]==low[lane]]
    roots = np.repeat(roots,36)
    slots = np.arange(len(roots),dtype=np.uint32)%36
    strip = np.floor((lateral-y[roots])*12).astype(np.uint32)
    key = strip*np.uint32(2654435761)+slots
    phase = (frame/4+uniform(key))%1
    t = phase/6
    drops = np.zeros((len(roots),8),'f')
    drops[:,4:7] = vertices[roots,3:6]
    drops[:,5] += (uniform(key+175)-.5)*.8
    drops[:,:3] = vertices[roots,:3]+t[:,None]*drops[:,4:7]
    drops[:,2] -= 4.905*t*t
    drops[:,6] -= 9.81*t
    drops[:,3] = (.0002+.006*uniform(key+981)**3)*smooth((1-phase)*4)*edge[roots]
    return depth,edge,drops[drops[:,2]>2.12]


def runup(vertices,contact,sheet,air,front):
    """Foam on the impact ridge and decaying windrows in the trough."""
    x,y,z = vertices[:,:3].T
    across = y+contact
    lift = smooth((z-2.03)/.22)
    low = smooth((3.18-z)/.64)
    source = smooth((1.42-abs(x-3.63))/.8)*smooth((1.5-abs(across+.34))/.85)
    foam = np.maximum(sheet,np.maximum(air,front))
    # A quiet horizontal patch can be elevated by the swell alone.
    # Require turbulent motion or an active landing footprint.
    motion = smooth((abs(vertices[:,5])-.16)/1.2)
    activity = np.maximum(motion,front)
    core = source*low*lift*smooth(foam/.22)*activity
    # Raised fragments behind touchdown retain their entrained air
    # even near the turning point of a flight.
    spent = smooth((.48-across)/.84)*smooth((across+5)/1.4)
    spent *= smooth((1.46-abs(x-3.6))/.56)
    froth = spent*low*lift*smooth(foam/.13)
    core = np.maximum(core,froth*np.maximum(motion,smooth((abs(vertices[:,3])-.4)/1.4)))
    # Shear draws uneven tongues out of the landing line. Require
    # wash or an actual low, fast parcel beneath the landing sheet.
    downstream = x-3.73
    along = across-.26*downstream
    curl = np.sin(12*along+2*x+1.6*np.sin(4*along-3*x))
    wave = np.sin(21*along-2.7*x+1.9*curl)
    tongues = smooth((1.58+.29*curl+.15*wave-abs(along))/.84)
    length = smooth((1.95+.37*curl-downstream)/1.31)*smooth((downstream+.75)/.6)
    wet = smooth(np.maximum(foam*5,(vertices[:,3]-1.2)/2.8))
    return core,low*length*tongues*wet,low*length*tongues


def fans(parents,labels,capacity,contact,burst=0):
    """Sample short ballistic packets from ascending impact parcels."""
    x,y,z,r,_,_,w = parents[:,:7].T
    # Keep a fixed fraction per export for repeatable random access.
    eligible = (w>1)&(r>0)&(z>2.08)&(z<2.95)&(abs(x-3.42)<1.17)&(abs(y+contact+.35)<1.48)
    src = np.flatnonzero(eligible)
    src = src[uniform(labels[src]) < 250000/min(capacity,4000000)]
    src = np.repeat(src,32)
    p = parents[src]
    key = labels[src].astype(np.uint32)
    child = key^(np.arange(len(p),dtype=np.uint32)%32*np.uint32(2654435761))
    u = uniform(child+137)
    t = (.015+.245*u)*(.4+.6*uniform(key+789))
    # Nearby source strips share a transverse deflection. Follow each
    # parent's measured vertical speed and turn offshore as it rises.
    across = p[:,1]+contact
    fan = np.sin(9*across+2.6*p[:,0]+.7*np.sin(17*across))
    vel = p[:,4:7].copy()
    vel[:,0] += 2.8*fan+uniform(child+202)-.5
    vel[:,1] += 1.8*np.cos(5*across+fan)+uniform(child+304)-.5
    vel[:,2] *= .66+.31*uniform(key+411)
    # Separate spurs on the outside of each packet, with a shared
    # launch direction and a small dispersion within each flight.
    kick = burst*smooth((5-p[:,6])/2)*smooth((fan+.55)/1.25)
    vel[:,2] += kick*(2.6+1.6*uniform(child+419))
    vel[:,0] += kick*1.6
    out = np.empty((len(p),7),'f')
    out[:,:3] = p[:,:3]+t[:,None]*vel
    out[:,0] -= 2*t*t
    out[:,2] -= 4.905*t*t
    out[:,4:] = vel
    out[:,4] -= 4*t
    out[:,6] -= 9.81*t
    weight = smooth((p[:,6]-1)/2)*smooth((2.95-p[:,2])/.47)*smooth((p[:,2]-2.08)/.21)
    weight *= smooth((1.17-abs(p[:,0]-3.42))/.55)*smooth((1.48-abs(across+.35))/.66)
    out[:,3] = (.00009+.0098*uniform(child+499)**3)*weight*smooth(p[:,3]/.00052)
    # The opening crop catches only the edge of the source. Keep
    # beads on the leading spurs legible after optical thinning.
    spur = smooth((abs(fan)-.53)/.41)
    out[:,3] *= 1+burst*smooth((4.25-out[:,2])/.55)*(2.2*spur-.88)
    return out,child
