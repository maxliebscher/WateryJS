"""Refine the cached watershed in metres, independent of camera and frame."""
import numpy as np


def interpolate(grid, old_x, old_y, x, y):
    rows = np.array([np.interp(x, old_x, row) for row in grid])
    return np.array([np.interp(y, old_y, col) for col in rows.T]).T


def smooth(a):
    p = np.pad(a,1,mode="edge")
    return .5*a+.125*(p[2:,1:-1]+p[:-2,1:-1]+p[1:-1,2:]+p[1:-1,:-2])


def refine(land, seed):
    rng = np.random.default_rng([seed & 0xffffffff,815])
    u,v = np.array(land["xs"]),-np.array(land["zs"])
    source = np.array(land["cm"]).reshape(len(v),len(u))*.01
    # Concentrate triangles on the shoreline and visible summit faces.
    x = np.r_[np.linspace(u[0],-120,64,endpoint=False),np.linspace(-120,120,1501),
              np.linspace(121,u[-1],64)]
    y = np.r_[np.linspace(12,48,221,endpoint=False),np.linspace(48,108,76,endpoint=False),
              np.linspace(108,186,391,endpoint=False),np.linspace(186,v[-1],40)]
    z = interpolate(source,u,v,x,y)
    X,Y = np.meshgrid(x,y)
    def noise(sx,sy):
        a,b = int(np.ptp(x)/sx)+2,int(np.ptp(y)/sy)+2
        return interpolate(rng.standard_normal((b,a)),np.linspace(x[0],x[-1],a),
                           np.linspace(y[0],y[-1],b),x,y)
    for _ in range(5):
        z = smooth(z)
    high = np.clip((Y-80)/32,0,1)
    # Inclined strata cross the fall line. Tributaries converge into
    # channels where successive rows drain toward the lake.
    warp = noise(6,9)
    strata = z+.29*X+.09*Y+.42*warp
    z += high*(.37*np.tanh(2.4*np.sin(strata*1.7))+.59*noise(1.7,4.2)
               +.34*noise(.62,1.37)+.14*noise(.29,.48))
    flow = np.ones_like(z)
    for j in range(len(y)-2,296,-1):
        next_row = z[j-1]
        costs = np.stack((np.roll(next_row,1)+.038,next_row,np.roll(next_row,-1)+.038))
        weight = np.exp((costs.min(axis=0)-costs)*9)
        split = weight/weight.sum(axis=0)*flow[j]*.96
        flow[j-1] += np.roll(split[0],-1)+split[1]+np.roll(split[2],1)
    ravine = smooth(smooth(np.log1p(flow)))
    z -= high*.71*ravine
    z = smooth(z)
    # On flatter outwash, fine scree collects below the steep rock.
    z += .032*noise(.75,1.45)+.012*noise(.18,.32)
    # Two short runs of paired wind-softened depressions near the snow line.
    for start in (-15, 5):
        for j in range(24):
            cx = start+j*.41
            cy = 39-17*np.exp(-((cx+19)**2)/105)-11*np.exp(-((cx-26)**2)/143)
            cy += 1.4*np.sin(cx*.48)+1.2+.22*np.sin(j*.52)+.1*(-1)**j
            i,k = np.searchsorted(x,cx),np.searchsorted(y,cy)
            patch = np.s_[k-3:k+4,i-3:i+4]
            d = ((X[patch]-cx)/.133)**2+((Y[patch]-cy)/.111)**2
            z[patch] -= .088*np.exp(-d)
    dy,dx = np.gradient(z,y,x)
    up = 1/np.sqrt(1+dx*dx+dy*dy)
    snow = up+.104*ravine+.0041*z+.061*noise(2.4,2.1)-.983
    snow = (1-high)*.42+high*snow
    z += high*.24*np.clip(snow*5,0,1)
    return X,Y,z,snow
