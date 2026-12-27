"""CPU checks for the foam extractor and optional 8-bit PGM film crops."""
import sys
import numpy as np
from foam_core import reconstruct, surface


def peak(image, period):
    # Hann window, remove DC and whiten the radial falloff before
    # comparing the strongest directional bin to its local background.
    h,w = image.shape
    if not 2.5 <= period <= min(w,h)/4:
        raise ValueError("Need at least four cycles below Nyquist")
    win = np.outer(np.hanning(h), np.hanning(w))
    spectrum = np.fft.fft2(win*(image-np.average(image, weights=win)))
    radius = np.hypot(np.fft.fftfreq(h)[:,None], np.fft.fftfreq(w))
    power = abs(spectrum)**2*radius**2
    distance = abs(radius-1/period)*min(h,w)
    background = power[(distance>1.5)&(distance<3.5)]
    return power[distance<=.75].max()/(1e-12+np.median(background))


def check():
    x,y,z = np.mgrid[-9:10,-9:10,-9:10]
    v,f = surface(36.5-x*x-y*y-z*z, 0)
    edges = np.concatenate((f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]))
    _,count = np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
    assert np.all(count==2)
    a,b,c = v[f].transpose(1,0,2)
    assert (np.cross(b-a,c-a)*(a-9)).sum()>0
    p = np.zeros((500,8),dtype=np.float32)
    p[:,2] = 3
    p[:,3] = .002
    p[:,4] = 11
    args = (p[:1,:3],np.ones(1),p,np.ones(len(p)),8000000,81)
    mesh = reconstruct(*args)
    assert all(np.array_equal(a,b) for a,b in zip(mesh,reconstruct(*args)))
    spans = np.ptp(mesh[0], axis=0)
    assert spans[0]>1.45*spans[1], spans
    noise = np.random.default_rng(42).standard_normal((144,192))
    assert peak(noise,12)<32
    assert peak(noise+np.cos(np.arange(192)*np.pi/6),12)>32


if __name__ == "__main__":
    check()
    if len(sys.argv)>1:
        with open(sys.argv[1],"rb") as stream:
            assert stream.readline().strip()==b"P5"
            w,h = map(int,stream.readline().split())
            assert stream.readline().strip()==b"255"
            image = np.fromfile(stream,np.uint8).reshape(h,w)
        for period in map(float,sys.argv[2:]):
            score = peak(image,period)
            print(f"{period:g} px peak/background {score:.2f}")
            if score>=32:
                raise SystemExit("Narrow spectral peak")
