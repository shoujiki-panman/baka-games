import numpy as np,cv2
rng=np.random.default_rng(4); N=1024
def spec(beta,lo=1,hi=512,aniso=(1,1)):
    f=np.fft.fftfreq(N)*N; fx,fy=np.meshgrid(f,f); r=np.hypot(fx*aniso[0],fy*aniso[1]); r[0,0]=1; a=r**(-beta)*(r>=lo)*(r<=hi); a[0,0]=0
    z=np.fft.ifft2(np.fft.fft2(rng.standard_normal((N,N)))*a).real; z=(z-z.mean())/z.std(); return z
def norm(z): 
    r=np.argsort(np.argsort(z.ravel())).reshape(z.shape)/z.size; return r
from scipy.ndimage import gaussian_filter,map_coordinates
w1,w2=spec(1.9,2),spec(1.9,2)
def warp(z,k): 
    y,x=np.mgrid[0:N,0:N]; return map_coordinates(z,[(y+w1*k)%N,(x+w2*k)%N],order=1,mode='wrap')
R=norm(warp(spec(1.35,2),14))                    # blotches
G=norm(spec(.55,20)*.7+warp(spec(1.0,12),6)*.6)  # fine grain
B=norm(warp(np.abs(spec(1.5,3)),16)-.5*np.abs(spec(1.1,14)))   # ridged cracks/rust edge
A=norm(warp(spec(1.2,3,512,(1,.12)),5))          # vertical streaks
im=np.stack([B,G,R,A],-1); cv2.imwrite('/home/claude/game/assets/grunge.png',(im*255).astype(np.uint8)); print(im.shape)
