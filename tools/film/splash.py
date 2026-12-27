"""Small liquid fans launched from the moving contact patch."""
import numpy as np


def curtains(fans,scale):
    # The leading edge follows a ballistic arc. The trailing edge releases
    # after 41 ms. Faster central columns taper towards a ragged crown.
    u,v = np.meshgrid(np.linspace(-1,1,13),np.linspace(0,1,8))
    u,v = u.ravel()[None,:],v.ravel()[None,:]
    x,y,z,dx,dy,dz,width,age,phase = fans.T[:,:,None]
    speed = np.maximum(1e-5,np.hypot(dx,dy))
    tx,ty = dy/speed,-dx/speed
    # Break the film before the ballistic apex. The detached drops
    # continue independently after the neck retracts.
    duration = np.minimum(.112,.85*dz*scale/9.81)
    t = np.minimum(age,duration)-(1-v)*np.minimum(.041,np.minimum(age,duration))
    spread = width*(.74-.33*v)*np.clip((duration-age)*24,0,1)
    lift = dz*(.72-.28*u*u+.13*np.sin(9*u+phase)+.09*np.sin(17*u-phase))
    side = spread*u
    gravity = 9.81/scale
    xyz = np.stack((x+dx*t+tx*side,y+dy*t+ty*side,
                    z+lift*t-.5*gravity*t*t),axis=-1)
    vel = np.stack(np.broadcast_arrays(dx,dy,lift-gravity*t),axis=-1)
    # Close both sides of the submillimetre lens, including torn corners.
    h = .00043/scale*(1-.89*v)
    grid = xyz.reshape(-1,8,13,3)
    normal = np.cross(np.gradient(grid,axis=2),np.gradient(grid,axis=1)).reshape(xyz.shape)
    delta = h[:,:,None]*normal/np.maximum(1e-12,np.linalg.norm(normal,axis=-1,keepdims=True))
    return (np.concatenate((xyz+delta,xyz-delta)).reshape(-1,3),
            np.tile(vel.reshape(-1,3),(2,1)))


def topology():
    a = np.arange(104).reshape(8,13)[:-1,:-1].ravel()
    return np.concatenate((np.stack((a,a+1,a+13),1),np.stack((a+1,a+14,a+13),1)))
