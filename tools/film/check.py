"""Numerical checks for the film tools. Run with Python and NumPy."""
import math
import json
from pathlib import Path
import sys
import unittest
import numpy as np
from waves import spectrum
from drainage import Drainage
from splash import curtains, topology


class FilmTests(unittest.TestCase):
    def test_ledge_paths(self):
        points = np.array([[0,0,.2],[1,0,.18],[1,1,0]],np.float32)
        mesh = Drainage(points,np.array([[0,1,2],[0,2,1]]))
        parents = [(np.array([0,0,1]),np.array([1,2,2]))]
        dry = np.zeros(3,np.float32)
        self.assertFalse(mesh.tracks(dry,parents).any())
        wet = np.array([1,0,0],np.float32)
        height = mesh.tracks(wet,parents)
        self.assertGreater(height[4],0)
        self.assertEqual(height[3],0)
        self.assertEqual(height[5],0)
        self.assertTrue(np.all(points[mesh.src,2]>points[mesh.dst,2]))
        self.assertTrue(np.array_equal(height,mesh.tracks(wet,parents)))

    def test_slope(self):
        waves = list(spectrum(6138))
        self.assertEqual(waves,list(spectrum(6138)))
        xy = np.random.default_rng(42).uniform(-2,2,(4096,2))
        for frame in (0,22,25,30,47,50):
            gradient = np.zeros_like(xy)
            for x,y,omega,phase,amplitude in waves:
                k = math.hypot(x,y)
                self.assertTrue(.03999 <= math.tau/k <= .25001)
                angle = x*xy[:,0]+y*xy[:,1]+phase-omega*frame/24
                gradient += np.cos(angle[:,None])*np.array([x,y])*amplitude/k
            rms = np.sqrt(np.mean(np.sum(gradient**2,axis=1)))
            self.assertTrue(.12 <= rms <= .18,rms)

    def test_fans(self):
        fans = np.array([[0,0,0,.2,-.3,1,.02,.08,.2],[0,0,0,-.3,.4,.7,.01,.05,.1]])
        xyz,velocity = curtains(fans,2)
        self.assertEqual(xyz.shape,(416,3))
        self.assertEqual(xyz.shape,velocity.shape)
        self.assertTrue(np.isfinite(xyz).all())
        self.assertTrue(np.isfinite(velocity).all())
        self.assertLess(np.linalg.norm(xyz[:208]-xyz[208:],axis=1).max()*2,.001)
        self.assertEqual(len(np.unique(topology())),104)
        self.assertGreater(xyz[97,2],xyz[6,2])


def inspect(directory,frames):
    """Sample nominal wind gradients on exported open-water material charts."""
    meta = json.loads((directory/"scene.json").read_text())
    scale = meta.get("metresPerUnit",1)
    period = meta["chartFrames"]
    for index in frames:
        base = directory/f"{index:05}"
        with base.with_suffix(".wfp").open("rb") as stream:
            _,frame,n,t,count,*_ = map(int,np.fromfile(stream,"<u4",8))
            if frame!=index:
                raise ValueError("Unexpected frame")
            vertices = np.fromfile(stream,"<f4",6*n).reshape(n,6)
            stream.seek(12*t,1)
            points = np.fromfile(stream,"<f4",9*count).reshape(count,9)
        fields = np.fromfile(base.with_suffix(".wfs"),"<f4").reshape(n,9)
        select = (vertices[:,2]>-.13)&(vertices[:,1]<-.6)&(fields[:,0]<.05)
        if not select.any():
            raise ValueError("No open bay samples")
        w = math.sin(math.pi*(index%period)/period)**2
        gain = 1/math.sqrt(1-1.42*w*(1-w)) if index>=period/2 else 1
        slope = np.zeros((select.sum(),2))
        charts = fields[select,3:].reshape(-1,2,3)
        for x,y,omega,initial,peak in spectrum(meta["seed"]):
            angle = scale*(x*charts[:,:,0]+y*charts[:,:,1])+initial-omega*index/24
            a,b = np.cos(angle).T
            slope += (w*a+(1-w)*b)[:,None]*np.array([x,y])*peak*gain/math.hypot(x,y)
        rms = np.sqrt(np.mean(np.sum(slope**2,axis=1)))
        drops = points[points[:,8]==2,3]*scale*2000
        if not np.isfinite(rms) or not np.all((drops>0)&(drops<=12)):
            raise ValueError("Invalid slope or drop diameter")
        print(f"{index:05}  RMS {rms:.4f}  samples {len(slope)}  drops 2–12 mm {sum(drops>=2)}")


if __name__=="__main__":
    if len(sys.argv)>2:
        inspect(Path(sys.argv[1]),map(int,sys.argv[2:]))
    else:
        unittest.main()
