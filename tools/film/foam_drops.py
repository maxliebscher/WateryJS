"""Stratified secondary droplets from WWA4 parcels. Units are metres and seconds."""
import numpy as np


def radii(u):
    # Inverse CDF for number density proportional to radius^-3.
    return .0025/np.sqrt(1-u*(1-(2.5/15)**2))


def populate(spray, local, camera, seed, count, ids=None, offset=(0,0,0)):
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
    # Backtrace a short distance to keep the folds aligned with the flow.
    # Oblique bands at metre scales concentrate the carried mass in sheets.
    x,y,z = (spray[:,:3]-.065*spray[:,4:7]).T
    x += offset[0]
    y += offset[1]
    roll = np.sin(3.4*x+1.6*y-2.7*z+spray[:,7])
    folds = np.cos(2.8*z-2.1*y+1.4*roll)+.64*np.sin(4.2*x+3*y+roll)
    strength *= .025+.975*np.clip(.52+.92*folds,0,1)**2
    cdf = np.cumsum(strength,dtype=np.float64)
    if not len(cdf) or cdf[-1]<=0:
        return np.empty((0,7),dtype='f')
    # Preserve the onset of a breaker with only a few active parcels.
    count = min(count, max(1, int(360*cdf[-1])))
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
        label = ids[parent] if ids is not None else np.rint((p[:,7]+1)*32767).astype('uint32')
        key = (label ^
               rank.astype('uint32')*np.uint32(2654435761) ^ np.uint32(seed))

        def unit(channel):
            h = key+np.uint32(channel*7919)
            h = (h^(h>>16))*np.uint32(0x7feb352d)
            h = (h^(h>>15))*np.uint32(0x846ca68b)
            return (h>>8).astype('f')*(1/16777216)

        # A dense packet follows the parcel. The dilute portion samples
        # longer arcs, with transverse spreading in the rising crown.
        tail = unit(1)**4
        t = ((unit(2)-.35)*(.009+.075*tail))[:,None]
        crown = np.clip((2.72-p[:,2])*2,0,1)*np.clip(p[:,6]-.5,0,1)
        fan = np.column_stack((unit(3),unit(4),unit(5)))-.5
        # Turn rising spray over the spent wave, leaving descending
        # curtains on their measured trajectory. Keep the cross-flow thin.
        velocity = p[:,4:7].copy()
        rising = np.clip(velocity[:,2]*.5,0,1)
        velocity[:,0] += rising*roll[parent]*.85+crown*(1.4+fan[:,0])
        velocity[:,1] += fan[:,1]*(.3+2.6*crown)
        velocity[:,2] += crown*(1+fan[:,2]*1.8)
        block[:,:3] = p[:,:3]+velocity*t+fan*(.044+.12*tail[:,None])
        block[:,2] -= 4.905*t[:,0]**2
        # Limit the solid angle after advection, including parcels
        # approaching the lens during the exposure.
        near = np.linalg.norm(block[:,:3]-np.asarray(camera,dtype='f'),axis=1)
        radius = radii(unit(6))*(1-.46*tail)
        block[:,3] = np.minimum(radius,near*.0019)
        block[:,4:] = velocity
        block[:,6] -= 9.81*t[:,0]
    return out


def track_pose(track, frame, origin, lateral):
    # Fit in tank coordinates before subtracting the moving grid origin.
    line = (frame-track["intercept"])/track["slope"]
    x = .355*frame-3-origin
    along = np.clip(line,2,15)-lateral
    t = np.clip((frame-32)/47,0,1)
    eye = (7.85+x+1.6*t, -along+.6, 2.67+.23*t)
    target = (2.7+x, -along+2.55, 3.35)
    return eye, target, line-lateral
