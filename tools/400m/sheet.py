import numpy as np,sys,cv2
base,kind,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]); outp=sys.argv[4]; sel=sys.argv[5] if len(sys.argv)>5 else None
m=open(f'{base}_{kind}.meta').read().split(); W,H,n=int(m[0]),int(m[1]),int(m[2]); loop=int(m[5])
a=np.memmap(f'{base}_{kind}.raw',dtype=np.float32,mode='r'); n=a.size//(W*H*7); a=a[:n*W*H*7].reshape(n,H,W,7)
if loop:
    keep=n-loop; b=np.array(a[:keep])
    for i in range(loop): t=i/loop; b[i]=a[i]*t+a[keep+i]*(1-t)
    a=b;n=keep
idx=list(range(n)) if not sel else [int(x) for x in sel.split(',')]
def aces(x): x=x*0.8; return np.clip((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0,1)
rows=(len(idx)+cols-1)//cols
prev=np.zeros((rows*H,cols*W,3),np.uint8)
bg=np.array([0.55,0.42,0.28])
for q,i in enumerate(idx):
    f=a[i]; c=f[...,:3]+f[...,4:7]+(1-f[...,3:4])*bg; c=aces(c)**(1/2.2)
    prev[q//cols*H:(q//cols+1)*H,q%cols*W:(q%cols+1)*W]=(c[...,::-1]*255)
cv2.imwrite(outp,prev,[cv2.IMWRITE_JPEG_QUALITY,88]); print(n,prev.shape)
