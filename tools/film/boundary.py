"""Film-only continuation of the closed liquid into adjacent solids."""
import numpy as np


class Solid:
    def __init__(self, directory, meta):
        self.res = r = meta["mesh"]
        self.cell = 1/meta["res"]
        self.grid = np.fromfile(directory/"distance.f32","<f4").reshape(2*r+1,r+1,2*r+1)

    def distance(self,xyz):
        mesh_res,sdf = self.res,self.grid
        # XYZ in the solver is X, Z, -Y in Blender. Interpolate in batches.
        result = np.empty(len(xyz),np.float32)
        for start in range(0,len(xyz),65536):
            part = slice(start,start+65536)
            x,y,z = xyz[part,:3].T
            a = ((x+1)*mesh_res).clip(0,2*mesh_res-.001)
            b = ((z+.4)*mesh_res).clip(0,mesh_res-.001)
            c = ((.5-y)*mesh_res).clip(0,2*mesh_res-.001)
            i,j,k = a.astype(int),b.astype(int),c.astype(int)
            a,b,c = a-i,b-j,c-k
            result[part] = sum(sdf[k+w,j+v,i+u]*(a if u else 1-a)*(b if v else 1-b)*(c if w else 1-c)
                               for u in range(2) for v in range(2) for w in range(2))
        return result

    def embed(self, vertices):
        # The zero-density skin on the bottom and the wetted rock face
        # can sit outside the stone, forming a second dielectric interface.
        # Continue that skin through the collision boundary. The mapping
        # remains monotone along a planar distance gradient.
        gap = self.distance(vertices)
        ids = np.flatnonzero(gap < 3.1*self.cell)
        p = vertices[ids,:3]
        delta = np.eye(3,dtype=np.float32)*(.65/self.res)
        grad = np.stack([self.distance(p+d)-self.distance(p-d) for d in delta],1)
        grad /= np.maximum(1e-8,np.linalg.norm(grad,axis=1,keepdims=True))
        t = np.clip(1-gap[ids]/(3.1*self.cell),0,1)
        vertices[ids,:3] -= grad*(t*t*(3-2*t)*2.05*self.cell)[:,None]
