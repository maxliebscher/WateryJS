"""Small regressions for the Cycles headland spray and falling sheet."""
import unittest
import numpy as np
from plume import cluster, fans, lip, runup


class Plume(unittest.TestCase):
    def test_packets_need_a_rising_source_and_keep_ids(self):
        p = np.zeros((96,8),'f')
        p[:,:4] = [3.3,-4.2,2.4,.001]
        ids = np.arange(len(p),dtype=np.uint32)
        self.assertEqual(len(fans(p,ids,250000,4)[0]),0)
        p[:,6] = 8
        a,ka = fans(p,ids,250000,4)
        b,kb = fans(p[::-1],ids[::-1],250000,4)
        self.assertGreater(a[:,3].max()/a[:,3].min(),100)
        self.assertGreater(np.ptp(a[:,5]),.6)
        np.testing.assert_array_equal(a[np.argsort(ka)],b[np.argsort(kb)])
        self.assertTrue(np.all(a[:,2]>2.4))
        self.assertTrue(np.all(a[:,6]<8))
        self.assertEqual(len(fans(p,ids,250000,9)[0]),0)

    def test_opening_keeps_beads_on_fast_spurs(self):
        p = np.zeros((1024,7),'f')
        p[:,:4] = [3.4,-5.1,3.2,.004]
        p[:,6] = 5
        p[512:,3] = 0
        ids = np.arange(len(p),dtype=np.uint32)
        cluster([(p,ids)],10,1,36,1,5)
        self.assertTrue(np.all(p[512:,3]==0))
        self.assertGreater(np.sum(p[:,3]>.007),4)

    def test_density_clumps_and_window_translation(self):
        rng = np.random.default_rng(59)
        d = np.zeros((6000,7),'f')
        d[:,:3] = [3.3,-4.2,4.4]+rng.normal(size=(len(d),3))*.22
        d[:,3] = .003
        d[:,6] = 4
        ids = np.arange(len(d),dtype=np.uint32)
        shifted = d.copy()
        shifted[:,:2] += [-1,1]
        cluster([(d,ids)],10,1,36)
        cluster([(shifted,ids)],11,2,36)
        shifted[:,:2] -= [-1,1]
        np.testing.assert_allclose(d,shifted,atol=2e-5)
        self.assertGreater(d[:,3].max(),.004)
        self.assertGreater(np.mean(d[:,3]<.0001),.2)
        np.testing.assert_array_equal(d[:,6],4)

    def test_missing_back_face_does_not_transmit_full_sun(self):
        v = np.zeros((1,8),'f')
        v[0,:3] = [3.8,-4,3.2]
        v[0,5] = -3
        d,edge,_ = lip(v,0,70,4)
        self.assertGreater(edge[0],.9)
        self.assertLess(np.exp(-12*d[0]),.02)

    def test_opening_splits_low_fans_only(self):
        p = np.zeros((800,7),'f')
        p[:,:4] = [3.5,-4.1,2.7,.003]
        p[:,1] += np.linspace(-1,1,len(p))
        p[400:,2] = 4.65
        q = p.copy()
        ids = np.arange(len(p),dtype=np.uint32)
        cluster([(p,ids)],10,1,36)
        cluster([(q,ids)],10,1,36,1)
        np.testing.assert_array_equal(p[400:],q[400:])
        self.assertGreater(np.ptp(p[:400,0]-q[:400,0]),.15)
        self.assertLess(np.sum(q[:400,3]**2),.8*np.sum(p[:400,3]**2))

    def test_runout_lifts_only_local_water_and_closes_smoothly(self):
        p = np.zeros((512,7),'f')
        p[:,:4] = [3.8,-4,2.18,.002]
        p[:,1] += np.linspace(-1,1,len(p))
        p[256:,0] = 7
        ids = np.arange(len(p),dtype=np.uint32)

        def sample(t):
            q = p.copy()
            cluster([(q,ids)],.355*t-3,0,t,contact=4)
            return q

        q = sample(70)
        np.testing.assert_array_equal(q[256:,2],p[256:,2])
        self.assertGreater(q[:,2].max(),2.26)
        np.testing.assert_allclose(q,sample(70+.29*24),atol=2e-5)
        velocity = (sample(70+.01)[:,2]-sample(70-.01)[:,2])*1200
        np.testing.assert_allclose(velocity,q[:,6],atol=.001)

    def test_spent_foam_retains_horizontal_motion_at_apex(self):
        v = np.zeros((3,8),'f')
        v[:,:3] = [3.6,-6.5,2.45]
        v[:,3] = 2
        v[1,2] = 2
        v[2,1] = -2
        core,_,_ = runup(v,4,0,.7,0)
        np.testing.assert_allclose(core,[1,0,0])

    def test_sheet_chord_ignores_distant_wall(self):
        v = np.zeros((3,8),'f')
        v[:,:3] = [[3.9,-4,3.2],[3.72,-4,3.2],[2,-4,3.2]]
        v[:,5] = -3
        d,edge,drops = lip(v,0,70,4)
        self.assertAlmostEqual(d[0],.18,places=5)
        self.assertEqual(edge[2],0)
        self.assertTrue(len(drops)>0)
        self.assertTrue(np.all(drops[:,6]<-3))
        v[:,5] = 2
        self.assertFalse(lip(v,0,70,4)[1].any())

    def test_no_aeration_on_calm_swell_or_dry_tank(self):
        v = np.zeros((32,8),'f')
        v[:,:3] = [3.7,-4.3,2.43]
        self.assertFalse(runup(v,4,1,1,0)[0].any())
        v[:,5] = 3
        self.assertFalse(runup(v,4,0,0,0)[0].any())
        self.assertTrue(np.all(runup(v,4,1,1,0)[0]>.95))
        v[:,0] = 7
        self.assertFalse(np.any(runup(v,4,1,1,0)))


if __name__ == '__main__':
    unittest.main()
