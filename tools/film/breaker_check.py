"""Small cache-independent checks for headland whitewater."""
import unittest
import numpy as np
from breaker import billows, exposed_faces, rim


class Breaker(unittest.TestCase):
    def setUp(self):
        self.p = np.zeros((3000,8),'f')
        self.p[:,:3] = [3.4,-5,2.38]+np.random.default_rng(42).normal(size=(3000,3))*.11
        self.p[:,3:7] = [.001,5,0,3]
        self.v = np.array([[3.4,-5,2.38],[4.2,-5,2.1],[7,-5,2],[3.4,-5,4]],'f')

    def test_local_replacement_and_wash(self):
        xyz,r,core,wash = billows(self.p,self.v,4,21.85,1,70)
        self.assertGreater(len(r),100)
        self.assertGreater(core[0],.1)
        self.assertGreater(wash[1],0)
        self.assertFalse(core[2:].any() or wash[2:].any())
        self.assertTrue(np.all(xyz[:,2]<3.5))
        self.p[:,3] = 0
        xyz,r,core,wash = billows(self.p,self.v,4,21.85,1,70)
        self.assertFalse(len(r) or core.any() or wash.any())

    def test_export_sampling_and_window_reset(self):
        a = billows(self.p,self.v,4,21.85,1,70)
        shift = [-1,1,0,0,0,0,0,0]
        b = billows(np.repeat(self.p+shift,2,axis=0),self.v+shift[:3],3,22.85,2,70,500000)
        b[0][:] -= shift[:3]
        for left,right in zip(a,b):
            np.testing.assert_allclose(left,right,atol=2e-5)

    def test_only_buried_triangles_are_removed(self):
        faces = np.array([[0,1,2],[1,2,3],[3,4,5]])
        depth = np.array([.6,.7,.5,.13,0,0])
        np.testing.assert_array_equal(exposed_faces(faces,depth),faces[1:])

    def test_rim_follows_labels(self):
        ids = np.arange(len(self.p),dtype='uint32')
        a = rim(self.p,ids,4,250000)
        b = rim(self.p[::-1],ids[::-1],4,250000)
        self.assertGreater(len(a),10000)
        np.testing.assert_array_equal(a.reshape(-1,12,7),b.reshape(-1,12,7)[::-1])
        self.assertTrue((np.diff(a[:,6].reshape(-1,12),axis=1)<0).all())
        self.assertFalse(len(rim(self.p,ids,1,250000)))


if __name__ == '__main__':
    unittest.main()
