"""Small regressions for the two shot boundaries and the interior view."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import numpy as np
from transport import opening, touchdown, material, jets


class Transport(unittest.TestCase):
    def test_guard_cell(self):
        v = np.zeros((4,8),'f')
        v[:,:3] = [[2,-11,3],[2,-11.1,3],[2,-11.1,3.1],[2,-11,3.1]]
        v[0,6] = 1
        faces = np.array([[0,1,2],[0,2,3]])
        for frame in (40,35):
            mesh = v.copy()
            stretch = v[:,6].copy()
            opening(mesh,faces,frame,stretch)
            if frame==40:
                np.testing.assert_array_equal(mesh,v)
            else:
                self.assertLess(np.ptp(mesh[:,6]),.1)
                self.assertLess(np.ptp(stretch),.1)

    def test_landing_follows_falling_front(self):
        v = np.zeros((80,8),'f')
        v[:,0],v[:,1],v[:,2],v[:,5] = 2.8,-3,2.4,-3
        front,p = touchdown(v,3,77,6138)
        self.assertGreater(front.mean(),.7)
        self.assertGreater(len(p),500)
        self.assertTrue(np.all(p[:,4]>0))
        self.assertGreater(p[:,6].max(),2)
        self.assertLess(p[:,6].min(),0)
        self.assertEqual(len(touchdown(v,3,71,6138)[1]),0)
        v[:,5] = 1
        self.assertEqual(len(touchdown(v,3,77,6138)[1]),0)

    def test_label_follows_translation_across_window(self):
        meta = dict(r=3,seed=5,version=2,peel=1)
        with TemporaryDirectory() as name:
            root = Path(name)
            (root/'config.json').write_text(json.dumps(meta))
            p = np.array([[12,6,8]],'f')
            def chart(frame,delta,o,l):
                xyz = p+np.array(delta,'f')
                np.column_stack((xyz*3,np.zeros_like(p))).tofile(root/f'{frame}.raw')
                local = (xyz-[o+10,3,l])[:,[0,2,1]]*[1,-1,1]
                return material(local,root,frame,meta,o,l)
            a = chart(50,[0,0,0],0,0)
            b = chart(51,[.3,.14,.08],.333,.333)
            np.testing.assert_allclose(a,b,atol=1e-5)

    def test_rim_breakup(self):
        v = np.zeros((96,8),'f')
        v[:,2] = 4
        ids = np.arange(len(v))
        def emit(order):
            return jets(v,order,ids,np.ones(len(v)),6138,48)
        p = emit(ids)
        np.testing.assert_array_equal(p,emit(ids))
        self.assertGreater(np.std(np.diff(p[:32,2])),.02)
        self.assertGreater(np.percentile(p[:,3],95),8*np.median(p[:,3]))
        self.assertTrue(np.all(p[:,6]<0))


if __name__=='__main__':
    unittest.main()
