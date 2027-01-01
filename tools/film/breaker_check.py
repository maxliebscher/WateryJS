"""Small cache-independent checks for headland whitewater."""
import unittest
import numpy as np
from breaker import billows, exposed_faces, jets, rim, filaments, feather_edge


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

    def test_drifting_landing_keeps_the_rear_wall(self):
        self.p[:,0] += 1.32
        self.v[0,0] += 1.32
        self.v[2,0] = 2.45
        xyz,r,core,wash = billows(self.p,self.v,4,21.85,1,70)
        self.assertGreater(len(r),100)
        self.assertGreater(core[0],.1)
        self.assertEqual(core[2],0)
        self.assertGreater(xyz[:,0].mean(),4.4)

    def test_only_buried_triangles_are_removed(self):
        faces = np.array([[0,1,2],[1,2,3],[3,4,5]])
        depth = np.array([.6,.7,.5,.13,0,0])
        np.testing.assert_array_equal(exposed_faces(faces,depth),faces[1:])

    def test_jets_follow_contact_and_gravity(self):
        track = {'arrival':[None,34]}
        self.assertEqual(len(jets(track,34,0,0,1)),0)
        a,ids = jets(track,36,0,0,1,with_ids=True)
        self.assertGreater(len(a),1000)
        np.testing.assert_array_equal(a,jets(track,36,0,0,1))
        b,next_ids = jets(track,37,1,1,1,with_ids=True)
        self.assertEqual(len(ids),len(np.unique(ids)))
        _,i,j = np.intersect1d(ids,next_ids,return_indices=True)
        np.testing.assert_allclose(b[j,:2]+[1,-1],a[i,:2]+a[i,4:6]/24,atol=2e-6)
        self.assertGreater(len(i),1000)
        np.testing.assert_allclose(b[j,6],a[i,6]-9.81/24,atol=2e-6)
        np.testing.assert_allclose(b[j,2],a[i,2]+a[i,6]/24-4.905/576,atol=2e-6)

    def test_launch_fade_uses_tank_coordinates(self):
        track = {'arrival':[None]*24+[34]}
        a,ka = jets(track,36,0,0,1,with_ids=True)
        b,kb = jets(track,36,1,1,1,with_ids=True)
        self.assertGreater(len(a),1000)
        np.testing.assert_array_equal(ka,kb)
        np.testing.assert_array_equal(a[:,3:],b[:,3:])

    def test_wall_and_waterline_are_never_cut(self):
        wall = self.p.copy()
        wall[:,0] -= 1
        v = np.array([[2.4,-5,2.38],[3.4,-5,2.05]],'f')
        _,_,mask,carpet = billows(np.vstack((wall,self.p)),v,4,21.85,1,70)
        self.assertFalse(mask.any())
        self.assertLess(carpet.max(),.6)

    def test_filaments_follow_measured_velocity_and_ids(self):
        ids = np.arange(len(self.p),dtype='uint32')
        weight = np.ones(len(ids),'f')
        a,r = filaments(self.p,ids,weight,250000)
        moved = self.p.copy()
        moved[:,:3] += moved[:,4:7]/24
        b,q = filaments(moved[::-1],ids[::-1],weight,250000)
        self.assertGreater(len(a),1000)
        np.testing.assert_array_equal(q.reshape(-1,9)[::-1].ravel(),r)
        np.testing.assert_allclose(b.reshape(-1,9,3)[::-1].reshape(-1,3),
                                   a+self.p[0,4:7]/24,atol=1e-6)
        self.assertGreater(np.ptp(r),.03)
        self.assertTrue((np.diff(a[:,0].reshape(-1,9),axis=1)>0).all())

    def test_tank_edge_disperses_only_high_spent_spray(self):
        ids = np.arange(4,dtype='uint32')
        a = self.p[:4].copy()
        a[:,1] = [-12,-12,-8,-12]
        a[1:,2] = 4.5
        b = a[::-1].copy()
        b[:,1] += 1
        original = a.copy()
        feather_edge(a,ids,4,1)
        feather_edge(b,ids[::-1],5,1)
        b[:,1] -= 1
        np.testing.assert_allclose(a,b[::-1],atol=1e-6)
        np.testing.assert_array_equal(a[[0,2]],original[[0,2]])
        self.assertLess(a[1,3],original[1,3])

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
