"""Concentrate a baked coating into downhill tracks on the render mesh."""
import numpy as np


class Drainage:
    def __init__(self,xyz,faces):
        # Choose the steepest descender, including across ledge lips.
        a,b = faces.ravel(),np.roll(faces,1,axis=1).ravel()
        delta = xyz[a]-xyz[b]
        slope = delta[:,2]/np.maximum(1e-8,np.linalg.norm(delta,axis=1))
        steep = np.zeros(len(xyz),np.float32)
        np.maximum.at(steep,a,slope)
        route = (slope==steep[a])&(slope>0)
        down = np.full(len(xyz),-1,np.int32)
        down[a[route]] = b[route]
        self.src, = np.where(down>=0)
        self.dst = down[self.src]
        self.feed = np.clip((.85-steep)*2,0,1)

    def tracks(self,water,parents):
        # Accumulate water arriving from upstream ledges.
        # A finite downhill reach permits random access to individual frames.
        src,dst = self.src,self.dst
        feed = water*self.feed
        flux = feed
        for _ in range(9):
            flux = feed+.83*np.bincount(dst,flux[src],minlength=len(water))
        height = np.zeros(len(water),np.float32)
        strength = (flux[src]*np.minimum(1,water[src]*5)).clip(0,1)
        np.maximum.at(height,dst,strength)
        height[src] = np.maximum(height[src],strength)
        for level,(a,b) in enumerate(parents):
            if level==0:
                # Carry only actual downhill edges through the first split.
                n = len(water)
                keys = np.minimum(src,dst)*n+np.maximum(src,dst)
                middle = np.zeros(len(a),np.float32)
                middle[np.searchsorted(a.astype(np.int64)*n+b,keys)] = strength
            else:
                middle = .5*(height[a]+height[b])
            height = np.concatenate((height,middle))
        return height**3
