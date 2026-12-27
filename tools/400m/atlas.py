import os; os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import cv2,numpy as np,sys,OpenEXR
def exr(p):
    f=OpenEXR.File(p).channels(); k=list(f)[0]; x=f[k].pixels if k in('RGBA',) else None
    if x is None: x=np.stack([f[c].pixels for c in 'RGBA'],-1)
    return x.astype(np.float32)
from PIL import Image
A='/home/claude/game/assets/'
def srgb(x): x=np.clip(x,0,1); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def bleed(rgb,a,it=6):
    # spread colour into transparent area (pull-push)
    lv=[(rgb*a[...,None],a)]
    while min(lv[-1][1].shape)>4: r,b=lv[-1]; lv.append((cv2.resize(r,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.resize(b,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)))
    r,b=lv[-1]; out=r/np.maximum(b,1e-4)[...,None]
    for r,b in lv[-2::-1]: up=cv2.resize(out,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_LINEAR); k=np.clip(b*4,0,1)[...,None]; out=up*(1-k)+(r/np.maximum(b,1e-4)[...,None])*k
    return out
def webp(n,im,q): Image.fromarray(np.clip(im*255+.5,0,255).astype(np.uint8),'RGBA').save(A+n,'WEBP',quality=q,method=5,exact=True,alpha_quality=85); print(n,im.shape,os.path.getsize(A+n)//1024,'KB')
which=sys.argv[1:]
if 'bush' in which:
    col=np.zeros((1024,3072,4),np.float32)
    for i in range(6):
        c=exr(f'/tmp/bush_{i}_c.exr'); a=np.clip(c[...,3],0,1); rgb=bleed(c[...,:3]/np.maximum(a,1e-3)[...,None],a); col[:512,i*512:i*512+512,:3]=srgb(rgb*.9); col[:512,i*512:i*512+512,3]=np.clip(a*1.35,0,1)
        s=exr(f'/tmp/bush_{i}_s.exr'); col[512:,i*512:i*512+512,3]=np.clip(s[...,3],0,1); col[512:,i*512:i*512+512,:3]=0
    webp('bush.webp',col,84)
def fx(kind,cols,first=0,n=None,step=1,q=80,emi=False,topfade=0,again=1.0):
    m=open(f'/tmp/fx_{kind}.meta').read().split(); W,H=int(m[0]),int(m[1]); loop=int(m[5]); a=np.fromfile(f'/tmp/fx_{kind}.raw',np.float32).reshape(-1,H,W,7)
    if loop:
        k=len(a)-loop; b=a[:k].copy()
        for i in range(loop): t=i/loop; b[i]=a[i]*t+a[k+i]*(1-t)
        a=b
    a=a[first:][::step]; a=a[:n] if n else a; R=(len(a)+cols-1)//cols; S=np.zeros((R*H,cols*W,4),np.float32); E=np.zeros((R*H,cols*W,3),np.float32)
    yy,xx=np.mgrid[0:H,0:W]; edge=np.clip(np.minimum(np.minimum(xx,W-1-xx)/(W*.06),1),0,1)
    if topfade: edge=edge*np.clip(yy/(H*topfade),0,1)
    for i,f in enumerate(a):
        al=np.clip(f[...,3]*again,0,1)*edge; rgb=bleed(f[...,:3]/np.maximum(f[...,3],1e-3)[...,None],np.clip(f[...,3],0,1)); y,x=i//cols*H,i%cols*W; S[y:y+H,x:x+W,:3]=srgb(rgb); S[y:y+H,x:x+W,3]=al; e=f[...,4:7]*edge[...,None]; E[y:y+H,x:x+W]=(e/(1+e))**(1/2.2)
    webp(f'fx_{kind}.webp',S,q)
    if emi: cv2.imwrite(A+f'fx_{kind}_e.jpg',(E[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,84]); print('emi',E.shape,os.path.getsize(A+f'fx_{kind}_e.jpg')//1024)
    print(kind,cols,R,W,H,'world',m[3],m[4],'frames',len(a))
if 'exp' in which: fx('explosion',8,emi=True,q=78)
if 'fire' in which: fx('fire',8,emi=True,q=66,topfade=.35)
for k in ('puff','dust','kick'):
    if k in which: fx(k,8,q=76)
