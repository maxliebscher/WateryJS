"""Stratified secondary droplets from WWA4 parcels. Units are metres and seconds."""
import numpy as np


def radii(u):
    # Inverse CDF for number density proportional to radius^-3.
    return .004/np.sqrt(1-u*(1-(4/25)**2))


def populate(spray, local, camera, seed, count):
    if not 1 <= count <= 20000000:
        raise ValueError("WATERY_DROPS must be between 1 and 20000000")
    # Use the smoothed local entrainment and the transported scalar. Low
    # densities must lose particle count, not the radius of every drop.
    distance = np.linalg.norm(spray[:,:3]-np.asarray(camera,dtype='f'),axis=1)
    strength = np.clip((local-.06)/2,0,1)
    strength *= np.clip((distance-1.05)/1.15,0,1)**2
    strength *= np.clip((spray[:,2]-1.88)*3,0,1)
    strength *= np.clip(spray[:,3]*1900,0,1)
    strength *= np.clip(.74+spray[:,7]*1.6,.06,1)
    cdf = np.cumsum(strength,dtype=np.float64)
    if not len(cdf) or cdf[-1]<=0:
        return np.empty((0,7),dtype='f')
    # Preserve the onset of a breaker with only a few active parcels.
    count = min(count, max(1, int(160*cdf[-1])))
    out = np.empty((count,7),dtype=np.float32)
    for start in range(0,count,131072):
        block = out[start:start+131072]
        samples = (np.arange(start,start+len(block))+.5)*(cdf[-1]/count)
        parent = np.searchsorted(cdf,samples)
        p = spray[parent]
        first = np.ceil((cdf[parent]-strength[parent])*count/cdf[-1]-.5)
        rank = np.arange(start,start+len(block))-first
        # The carried scalar survives particle compaction. Each sibling
        # keeps its own quadrature offsets through the shutter.
        key = (np.rint((p[:,7]+1)*32767).astype('uint32') ^
               rank.astype('uint32')*np.uint32(2654435761) ^ np.uint32(seed))

        def unit(channel):
            h = key+np.uint32(channel*7919)
            h = (h^(h>>16))*np.uint32(0x7feb352d)
            h = (h^(h>>15))*np.uint32(0x846ca68b)
            return (h>>8).astype('f')*(1/16777216)

        # A dense packet follows the parcel. The dilute portion samples
        # longer arcs, with transverse spreading in the rising crown.
        tail = unit(1)**4
        t = ((unit(2)-.35)*(.011+.14*tail))[:,None]
        crown = np.clip((2.72-p[:,2])*2,0,1)*np.clip(p[:,6]-.5,0,1)
        fan = np.column_stack((unit(3),unit(4),unit(5)))-.5
        velocity = p[:,4:7]+fan*(.43+2*crown[:,None])
        block[:,:3] = p[:,:3]+velocity*t+fan*(.044+.12*tail[:,None])
        block[:,2] -= 4.905*t[:,0]**2
        block[:,3] = radii(unit(6))
        block[:,4:] = velocity
        block[:,6] -= 9.81*t[:,0]
    return out
