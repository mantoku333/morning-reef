import numpy as np
from PIL import Image
np.random.seed(434)
def make(n,lo,hi,k):
    f=np.fft.fftfreq(n)*n
    m=f[:,None]**2+f**2
    w=(1+m/(lo*lo))**(-k*.5)*np.exp(-m/(hi*hi))
    v=np.fft.ifft2(np.fft.fft2(np.random.randn(n,n))*w).real
    return (v-v.mean())/v.std()
def tile(v):
    return np.clip(v*255,0,255).astype('uint8')
N=2048
wave=make(N,4,11,2.2)
dx,dy=np.gradient(wave)
y,x=np.indices((N,N),dtype=np.float32)
q=512
m=np.bincount((np.int32((y+dy*81/dy.std())*q/N+q)%q*q+np.int32((x+dx*81/dx.std())*q/N+q)%q).flatten(),minlength=q*q).reshape(q,q)/16
im=Image.fromarray(tile(np.power(m/5,.8)))
from PIL import ImageFilter
im=im.filter(ImageFilter.GaussianBlur(.92))
im.save('caustic.png')
Image.merge('RGB',[Image.fromarray(tile(.5+.16*make(q,3,180,1.72))),Image.fromarray(tile(.5+.158*make(q,9,120,1.4))),Image.fromarray(tile(.5+.16*make(q,5,21,1.0)))]).save('noise.png')
