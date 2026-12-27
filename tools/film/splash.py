"""Small liquid fans launched from the moving contact patch."""
import numpy as np


def curtains(fans,scale):
    # The leading edge follows a ballistic arc. The trailing edge releases
    # after 55 ms. Faster central columns taper towards a ragged crown.
    u,v = np.meshgrid(np.linspace(-1,1,13),np.linspace(0,1,8))
    u,v = u.ravel()[None,:],v.ravel()[None,:]
    x,y,z,dx,dy,dz,width,age,phase = fans.T[:,:,None]
    speed = np.maximum(1e-5,np.hypot(dx,dy))
    tx,ty = dy/speed,-dx/speed
    lifespan = np.minimum(.24,1.8*dz*scale/9.81)
    t = age-(1-v)*np.minimum(.055,age)
    spread = width*(1+v*.65)*np.clip((lifespan-age)*18,.05,1)
    lift = dz*(1-.46*u*u+.13*np.sin(9*u+phase)+.09*np.sin(17*u-phase))
    side = spread*u
    gravity = 9.81/scale
    xyz = np.stack((x+dx*t+tx*side,y+dy*t+ty*side,
                    z+lift*t-.5*gravity*t*t),axis=-1)
    vel = np.stack(np.broadcast_arrays(dx,dy,lift-gravity*t),axis=-1)
    # Close both sides of the submillimetre lens, including torn corners.
    h = .00043/scale*(1-.89*v)
    delta = np.stack(np.broadcast_arrays(dx/speed*h,dy/speed*h,0.),axis=-1)
    return (np.concatenate((xyz+delta,xyz-delta)).reshape(-1,3),
            np.tile(vel.reshape(-1,3),(2,1)))


def topology():
    a = np.arange(104).reshape(8,13)[:-1,:-1].ravel()
    return np.concatenate((np.stack((a,a+1,a+13),1),np.stack((a+1,a+14,a+13),1)))
