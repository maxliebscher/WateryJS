"""Run with blender -b --factory-startup --python-exit-code 1 -P tools/film/apron_check.py."""
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parent))
from apron import boundary, repair


def area(v,t):
    a,b,c = v[t,:3].transpose(1,0,2)
    return np.cross(b-a,c-a)[:,2]


# Subcell folds on two parallel grid crossings, plus a raised feature.
y,x = np.mgrid[:61,:101]
v = np.zeros((x.size,8),dtype='f')
v[:,0] = 6+x.ravel()/28
v[:,1] = y.ravel()/28
v[:,2] = 2+.016*np.sin(v[:,0]*3)
v[0,2] = 3.8
grid = np.arange(x.size).reshape(x.shape)
a = grid[:-1,:-1].ravel()
t = np.vstack((np.stack((a,a+1,a+102),1),np.stack((a,a+102,a+101),1)))
assert np.all(area(v,t)>0)
for row in (12,38):
    v[grid[row,8:-8:4],0] += .046
assert np.sum(area(v,t)<0)>40
fixed = repair(v,t)
assert np.all(area(v,fixed)>0)
assert set(map(tuple,boundary(t)))==set(map(tuple,boundary(fixed)))
assert np.array_equal(fixed[fixed.min(1)==0],t[t.min(1)==0])
edges = np.stack((fixed.ravel(),fixed[:,[1,2,0]].ravel()),1)
assert len(np.unique(edges,axis=0))==len(edges)
assert np.isclose(area(v,t).sum(),area(v,fixed).sum())
print("Apron orientation, coverage, boundary and manifold checks passed")
