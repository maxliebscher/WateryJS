"""Projected optical depth of the opening plume. Distances in metres."""
import numpy as np
from apron import smooth

WIDTH, HEIGHT = 640, 480


def blocks(groups, camera):
    # Fixed angular cells (~3 cm at 15 m), with a generous overscan.
    for drops,labels in groups:
        for i in range(0,len(drops),131072):
            d = drops[i:i+131072]
            q = (d[:,:3]-camera[:3,3]) @ camera[:3,:3]
            scale = 500/np.maximum(-q[:,2],.1)
            x = WIDTH/2+q[:,0]*scale
            y = HEIGHT/2+q[:,1]*scale
            ok = (q[:,2]<-.1)&(x>=1)&(x<WIDTH-2)&(y>=1)&(y<HEIGHT-2)&(d[:,2]>2.25)&(d[:,3]>0)
            if not ok.any():
                continue
            x,y = x[ok],y[ok]
            a,b = x.astype(int),y.astype(int)
            u,v = x-a,y-b
            cell = a+WIDTH*b
            taps = ((cell,(1-u)*(1-v)),(cell+1,u*(1-v)),
                    (cell+WIDTH,(1-u)*v),(cell+WIDTH+1,u*v))
            yield d,ok,labels[i:i+len(d)][ok],scale[ok],taps


def depth(groups, camera):
    tau = np.zeros(WIDTH*HEIGHT)
    for d,ok,_,scale,taps in blocks(groups,camera):
        area = np.pi*(d[ok,3]*scale)**2
        for cell,w in taps:
            tau += np.bincount(cell,w*area,minlength=len(tau))
    return tau


def tear(groups, camera, gain, time):
    tau = depth(groups,camera)
    for d,ok,ids,_,taps in blocks(groups,camera):
        density = sum(w*tau[cell] for cell,w in taps)
        p = d[ok]
        z = p[:,2]
        # Estimate flight time from height and current vertical speed
        # under gravity. No age channel is required in the cache.
        vz = p[:,6]
        age = (np.sqrt(vz*vz+19.62*(z-2.25))-vz)/9.81
        growth = smooth((z-2.25)/1.7)*(.68+.32*smooth(age/.36))
        # Two staggered inverse flow maps avoid stretching a single
        # field indefinitely. A map resets only at zero weight.
        field = 0
        for phase in (0,.5):
            t = (time/.48+phase)%1
            x,y,h = (p[:,:3]-(t-.5)*.48*p[:,4:7]).T
            lane = 11*x+9*y+1.4*np.sin(7*y-3*h)
            field += np.sin(np.pi*t)**2*(np.sin(lane)+.52*np.cos(23*y-4*h)+.29*np.sin(43*x+17*h))
        edge = field-.18*growth
        core = smooth((edge+.16)/.47)
        rim = smooth(1-abs(edge)/.22)
        key = ids.astype(np.uint32)*np.uint32(2654435761)
        key = (key^(key>>16))*np.uint32(2246822519)
        rand = (key>>8)/16777216
        coverage = gain*growth*smooth((density-.18)/.85)
        # Sparse large beads on the margins, translucent gaps elsewhere.
        budget = .012+2.2*core+rim*(.26+8.2*rand**12)
        ratio = np.sqrt(budget/np.maximum(density,.18))
        d[ok,3] *= 1+coverage*(np.minimum(ratio,1+.46*rim)-1)
        # Spread the edge along the flight direction, preserving IDs.
        drift = coverage*(rand-.5)*(.014+.036*rim)
        d[ok,:3] += drift[:,None]*p[:,4:7]
        # Coherent wind scallops along the free edge.
        d[ok,0] += .106*coverage*field
        d[ok,2] += .065*coverage*np.sin(3*field)
    return tau
