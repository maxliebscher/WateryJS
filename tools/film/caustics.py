"""Refract a parallel bundle through the animated liquid for bed irradiance."""
import numpy as np


class Caustics:
    def __init__(self, bpy, sun, size=384):
        self.size = size
        self.ray = -np.asarray(sun, dtype=np.float32)
        self.ray /= np.linalg.norm(self.ray)
        self.image = bpy.data.images.new("Focused sunlight", size, size, float_buffer=True)
        self.image.colorspace_settings.name = "Non-Color"

    def attach(self, material, bsdf, colour):
        nodes, link = material.node_tree.nodes, material.node_tree.links.new
        pos = nodes.new("ShaderNodeNewGeometry").outputs["Position"]
        uv = nodes.new("ShaderNodeVectorMath")
        uv.operation = "MULTIPLY_ADD"
        uv.inputs[1].default_value = (.5,.5,1)
        uv.inputs[2].default_value = (.5,.75,0)
        link(pos,uv.inputs[0])
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = self.image
        tex.extension = "EXTEND"
        link(uv.outputs[0],tex.inputs[0])
        tint = nodes.new("ShaderNodeVectorMath")
        tint.operation = "MULTIPLY"
        tint.inputs[1].default_value = colour
        link(tex.outputs[0],tint.inputs[0])
        link(tint.outputs[0],bsdf.inputs["Color" if bsdf.type=="BSDF_DIFFUSE" else "Base Color"])

    def update(self, xyz, triangles):
        # Area-weighted vertex normals suppress triangulation in the light
        # footprint. Average short paths over a receiver plane at sand depth.
        a,b,c = xyz[triangles.T]
        cross = np.cross(b-a,c-a)
        n = np.zeros_like(xyz)
        for corner in triangles.T:
            np.add.at(n,corner,cross)
        n /= np.maximum(1e-10,np.linalg.norm(n,axis=1,keepdims=True))
        flux = -np.sum(cross*self.ray,axis=1)*.5
        use = (flux>0)&(cross[:,2]>0)&(a[:,2]>-.19)
        tri = triangles[use]
        flux = flux[use]
        side = self.size
        energy = np.zeros(side*side)
        # Deterministic sub-triangle quadrature. More rays per large face
        # keep the sampling pattern below the pixel filter.
        steps = max(2,min(22,int(np.sqrt(12*side**2/max(1,len(tri))))))
        p,q,r = tri.T
        for j in range(steps):
            for i in range(steps):
                u = np.sqrt((i+.5)/steps)
                v = (j+.5)/steps
                a,b,c = 1-u,u*(1-v),u*v
                pos = a*xyz[p]+b*xyz[q]+c*xyz[r]
                axis = a*n[p]+b*n[q]+c*n[r]
                axis /= np.maximum(1.e-8,np.linalg.norm(axis,axis=1,keepdims=True))
                tangent = (self.ray-axis*np.sum(axis*self.ray,axis=1,keepdims=True))/1.333
                refracted = tangent-axis*np.sqrt(1-np.sum(tangent*tangent,axis=1,keepdims=True))
                distance = (pos[:,2]+.26)/np.maximum(.05,-refracted[:,2])
                xy = (pos[:,:2]+distance[:,None]*refracted[:,:2]+[1,1.5])*(side/2)
                x,y = np.floor(xy).astype(np.int32).T
                valid = (x>=0)&(x<side)&(y>=0)&(y<side)
                np.add.at(energy,(x+side*y)[valid],flux[valid])
        grid = energy.reshape(side,side)*(side/steps)**2/(-4*self.ray[2])
        for axis in (0,1)*3:
            lo,hi = np.roll(grid,1,axis),np.roll(grid,-1,axis)
            lo.swapaxes(axis,0)[0] = grid.swapaxes(axis,0)[0]
            hi.swapaxes(axis,0)[-1] = grid.swapaxes(axis,0)[-1]
            grid = (lo+2*grid+hi)*.25
        rgba = np.ones((side,side,4),np.float32)
        rgba[:,:,:3] = (.57+.43*grid.clip(0,4))[:,:,None]
        self.image.pixels.foreach_set(rgba.ravel())
        self.image.update()
