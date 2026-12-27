import numpy as np,cv2
from scipy.ndimage import gaussian_filter
A='/home/claude/game/assets/'; rng=np.random.default_rng(5)
def jpg(n,im,q=88): cv2.imwrite(A+n,np.clip(im[...,::-1]*255+.5,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q])
def nrm(H,px,wrap=False):
    if wrap: gx=(np.roll(H,-1,1)-np.roll(H,1,1))/(2*px); gy=(np.roll(H,-1,0)-np.roll(H,1,0))/(2*px)
    else: gy,gx=np.gradient(H,px)
    l=np.sqrt(1+gx*gx+gy*gy); return -gx/l,-gy/l
for name,S,hr in (('field',640,512),('mid',2560,320),('far',16000,256),('near',48,192)):
    b=np.fromfile(f'/tmp/{name}.raw',np.float32); n=2048; H=b[:n*n].reshape(n,n); O=b[n*n:].reshape(n,n,4)
    nx,nz=nrm(H,S/n); jpg(name+'_n.jpg',np.stack([nx*.5+.5,nz*.5+.5,O[...,0]],-1),86)
    m=np.stack([O[...,2],O[...,3],O[...,1]],-1); m=cv2.resize(m,(1024,1024),interpolation=cv2.INTER_AREA); jpg(name+'_m.jpg',m,86)
    # height grid: hr+1 samples at cell corners
    g=np.linspace(0,n,hr+1)-.5; mx,my=np.meshgrid(g,g); h=cv2.remap(H,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    lo,hi=h.min(),h.max(); q=np.round((h-lo)/(hi-lo)*65535).astype('<u2'); open(A+name+'_h.bin','wb').write(np.array([hr+1,lo,hi-lo,S],np.float32).tobytes()+q.tobytes()); print(name,lo,hi)
# ripples : band limited noise, tile 4 m
N=1024;f=np.fft.fftfreq(N)*N;fx,fy=np.meshgrid(f,f)
def band(k0,ang,sk,sa): 
    k=np.hypot(fx,fy);t=np.arctan2(fy,fx);d=np.abs(np.angle(np.exp(2j*(t-ang))))/2; a=np.exp(-((k-k0)/sk)**2/2-(d/sa)**2/2);a[0,0]=0; z=np.fft.ifft2(np.fft.fft2(rng.standard_normal((N,N)))*a); return z
z=band(27,0.12,2.6,.16); ph=np.angle(z.real+1j*np.fft.ifft2(np.fft.fft2(z.real)*(-1j*np.sign(fx))).real); amp=np.abs(z.real+1j*np.fft.ifft2(np.fft.fft2(z.real)*(-1j*np.sign(fx))).real); amp=np.clip(amp/np.median(amp),0,1.4)
p=(ph/np.pi+1)/2; rp=np.where(p<.68,p/.68,(1-p)/.32); rp=gaussian_filter(rp,1.1,mode='wrap')**1.15
def spec(b,lo,hi):
    r=np.hypot(fx,fy);r[0,0]=1;a=r**(-b)*(r>=lo)*(r<=hi);a[0,0]=0;q=np.fft.ifft2(np.fft.fft2(rng.standard_normal((N,N)))*a).real;return (q-q.mean())/q.std()
fine=spec(.6,60,500)
H=rp*amp*.017+fine*.0006+spec(1.6,2,30)*.004; nx,ny=nrm(H,4/N,True); ao=np.clip(.5+ (H-gaussian_filter(H,9,mode='wrap'))/.02,0,1); jpg('ripple.jpg',np.stack([nx*.7+.5,ny*.7+.5,ao],-1),88)
import subprocess
def gravel(nm,T,cnt,a,b,seed,pw,fineamp,sandh):
    subprocess.run(['/home/claude/game/build/ground','/tmp/g.raw','1024',str(T),str(cnt),str(a),str(b),str(seed),str(pw)],check=True); r=np.fromfile('/tmp/g.raw',np.float32);H=r[:N*N].reshape(N,N);C=r[N*N:].reshape(N,N,3)
    bg=C[...,0]<0; und=spec(1.7,2,60)*sandh; s=fine*fineamp; Hs=np.where(bg,0,H); H2=np.maximum(Hs,und+s-.0*T); st=(Hs>und+s)&~bg; H2=gaussian_filter(H2,.55,mode='wrap'); nx,ny=nrm(H2,T/N,True); k=T/N; ao=1-np.clip((gaussian_filter(H2,.012/k,mode='wrap')-H2)/.010,0,1)*.55-np.clip((gaussian_filter(H2,.03/k,mode='wrap')-H2)/.02,0,1)*.3
    t=1+.10*spec(1.2,2,200)*.5+.05*fine; sand=np.stack([t,t*.985,t*.96],-1)
    alb=np.where(st[...,None],C*np.array([.92,.90,.86]),sand); alb=cv2.GaussianBlur(alb.astype(np.float32),(0,0),.5)
    jpg(nm+'_n.jpg',np.stack([nx*.62+.5,ny*.62+.5,H2/H2.max()],-1),88); jpg(nm+'_c.jpg',np.clip(alb*ao[...,None]*.56,0,1),88); print(nm,H2.max(),st.mean())
gravel('gravel',2.4,15000,.0035,.045,3,2.6,.0007,.0022)
gravel('stones',6,9000,.010,.16,8,3.4,.0010,.006)

# cirrus clouds, tileable plane
from scipy.ndimage import map_coordinates
def warp(z,wx,wy):
    y,x=np.mgrid[0:N,0:N]; return map_coordinates(z,[(y+wy)%N,(x+wx)%N],order=1,mode='wrap')
def an(b,lo,hi,ax,ang):
    c,s=np.cos(ang),np.sin(ang); u=fx*c+fy*s; v=-fx*s+fy*c; r=np.hypot(u*ax,v); r[0,0]=1; a=r**(-b)*(np.hypot(fx,fy)>=lo)*(np.hypot(fx,fy)<=hi); a[0,0]=0; q=np.fft.ifft2(np.fft.fft2(rng.standard_normal((N,N)))*a).real; return (q-q.mean())/q.std()
w1,w2=spec(2.0,1,12),spec(2.0,1,12)
c=warp(an(1.5,2,400,5,.35),w1*26,w2*26)*.8+warp(an(1.1,8,500,7,.55),w2*20,w1*20)*.45
cov=spec(2.2,1,6); d=np.clip((c*.5+cov*.75-.25)/2.2,0,1)**1.25; cv2.imwrite(A+'cloud.jpg',(np.clip(d,0,1)*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,88])
