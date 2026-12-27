"""Small geometry and optical-depth regressions (NumPy or Blender)."""
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parent))
from apron import repair
from jet import depth, tear


def normals(v,t):
    a,b,c = v[t,:3].transpose(1,0,2)
    return np.cross(b-a,c-a)


# A row of sub-millimetre slivers, all oriented up. One raised splash
# and one fast parcel must not be pulled into the calm surface.
y,x = np.mgrid[:41,:51]
v = np.zeros((x.size,8),dtype='f')
v[:,0] = 6+x.ravel()/28
v[:,1] = y.ravel()/28
v[:,2] = 2+.01*v[:,1]
v[20::51,0] -= 1/28-.00024
v[20::51,2] -= .001
v[0,2] = 3.8
v[1,5] = 3
a = np.arange(x.size).reshape(x.shape)[:-1,:-1].ravel()
t = np.vstack((np.stack((a,a+1,a+52),1),np.stack((a,a+52,a+51),1)))
before = v.copy()
n = normals(v,t)
assert np.all(n[:,2]>0)
assert np.count_nonzero(n[:,2]<.5*np.linalg.norm(n,axis=1))>=80
repair(v,t)
m = normals(v,t)
assert np.count_nonzero(m[:,2]<.5*np.linalg.norm(m,axis=1))<=2
assert np.array_equal(v[:2],before[:2])
assert np.array_equal(v[:,3:],before[:,3:])
assert abs((n[:,2]*(v[t,2]-before[t,2]).sum(1)).sum()/6)<1e-7

# Reversed sub-mm edges may also need a horizontal correction. Keep
# unrelated triangles untouched and reject shifts that introduce folds.
flat = before.copy()
flat[:,2] = 2
flat[20::51,0] -= .0004
assert np.any(normals(flat,t)[:,2]<0)
repair(flat,t)
assert np.all(normals(flat,t)[:,2]>0)

# Superposed children and parents. Reordering must not change the
# strand pattern, and an isolated drop must survive unmodified.
cam = np.eye(4,dtype='f')
cam[2,3] = 15
rng = np.random.default_rng(42)
d = np.zeros((16001,7),dtype='f')
d[:,:2] = rng.uniform(-.16,.16,(len(d),2))
d[:,2:4] = [5,.005]
d[:,6] = 3
d[-1,0] = 2
ids = np.arange(len(d),dtype=np.uint32)
copy = d.copy()
groups = [(d[:8000],ids[:8000]),(d[8000:],ids[8000:])]
old = tear(groups,cam,1,1.4)
new = depth(groups,cam)
assert (old>3).sum()>100
assert new.max()<old.max()*.4
assert np.array_equal(d[-1],copy[-1])
tear([(copy[::-1],ids[::-1])],cam,1,1.4)
np.testing.assert_allclose(d,copy,atol=2e-6)
print("Calm surface and opening jet checks passed")
