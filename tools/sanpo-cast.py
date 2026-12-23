# 犬・飼い主の切り抜きと凹凸図（cast.webp, cast-n.webp）、街の高解像度版（atlas-hd.webp）を作る。先に sanpo-atlas.py を実行。
# 拡大には Real-ESRGAN の realesr-general-x4v3（BSD-3-Clause）を ONNX に変換して tools/sr.onnx に置く（要 onnxruntime）。
import sys,time,numpy as np,cv2,onnxruntime as ort
S=ort.InferenceSession('tools/sr.onnx',providers=['CPUExecutionProvider'])
def up(bgr,out=2.0,mix=.85,tile=256,pad=12):
    h,w=bgr.shape[:2];src=cv2.copyMakeBorder(bgr,pad,pad,pad,pad,cv2.BORDER_REFLECT);R=np.zeros((h*4,w*4,3),np.uint8)
    for y in range(0,h,tile):
        for x in range(0,w,tile):
            hh=min(tile,h-y);ww=min(tile,w-x);t=src[y:y+hh+2*pad,x:x+ww+2*pad,::-1].astype('f4').transpose(2,0,1)[None]/255
            o=S.run(None,{'in':t})[0][0].transpose(1,2,0)[pad*4:(pad+hh)*4,pad*4:(pad+ww)*4,::-1];R[y*4:(y+hh)*4,x*4:(x+ww)*4]=np.clip(o*255+.5,0,255)
    W,H=round(w*out),round(h*out);a=cv2.resize(R,(W,H),interpolation=cv2.INTER_AREA);b=cv2.resize(bgr,(W,H),interpolation=cv2.INTER_LANCZOS4);return cv2.addWeighted(a,mix,b,1-mix,0)
# dog (8 gallop poses), owner, bicycle and other cut-outs -> one picture + one relief map
import cv2,numpy as np,json,os,sys
A='shiba-demo/assets/'
def rd(n):return cv2.imread(A+n,cv2.IMREAD_UNCHANGED)
def bleed(c):
    a=c[...,3];b=c[...,:3].copy();k=(a<250).astype(np.uint8);b=cv2.inpaint(b,k*255 if 0 else (a<40).astype(np.uint8)*255,3,cv2.INPAINT_TELEA);return b
def grow(c,s):
    b=bleed(c);u=up(b,s) if s>1.01 else cv2.resize(b,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);a=cv2.resize(c[...,3],(u.shape[1],u.shape[0]),interpolation=cv2.INTER_CUBIC if s>1 else cv2.INTER_AREA);return np.dstack([u,a])
def crop(c,p=3):
    ys,xs=np.where(c[...,3]>12);x0,x1,y0,y1=max(0,xs.min()-p),min(c.shape[1],xs.max()+p+1),max(0,ys.min()-p),min(c.shape[0],ys.max()+p+1);return c[y0:y1,x0:x1],x0,y0
it={};meta={}
dog=rd('dog.png');S=1.4;cw=1774/4;ch=887/2;fr=[]
n,l,st_,cen=cv2.connectedComponentsWithStats((dog[...,3]>20).astype(np.uint8));big=sorted(np.argsort(-st_[1:,4])[:8]+1,key=lambda k:(cen[k][1]>443,cen[k][0]))
for i,k in enumerate(big):
    c=dog.copy();m=cv2.dilate((l==k).astype(np.uint8),np.ones((9,9),np.uint8));c[m==0]=0
    hsv=cv2.cvtColor(c[...,:3],cv2.COLOR_BGR2HSV).astype(int);red=((hsv[...,0]<4)|(hsv[...,0]>172))&(hsv[...,1]>170)&(hsv[...,2]>90)&(c[...,3]>200);nn,ll,ss,_=cv2.connectedComponentsWithStats(red.astype(np.uint8));kk=1+np.argmax(ss[1:,4]);red=ll==kk;ys,xs=np.where(red);top=int(ys.min())+3;hx=float(xs[ys<top+6].mean());cx=float(xs.mean())
    q,ox,oy=crop(c);it[f'd{i}']=grow(q,S);g=443 if i>3 else 0;fr.append([round(ox-hx,1),int(oy)-g,q.shape[1],q.shape[0],top-g,round(cx-hx,1)]);print(i,fr[-1],'feet',int(oy)-g+q.shape[0])
meta['dog']=fr
man=rd('man.png');q,ox,oy=crop(man);it['man']=grow(q,.72);print('man',q.shape,ox,oy)
P=rd('props.png');it['bike']=grow(crop(P[60:470,1010:1536].copy())[0],.95)
st=cv2.imread(A+'street.png')
def rect(x0,y0,x1,y1):return np.dstack([st[y0:y1,x0:x1],np.full((y1-y0,x1-x0),255,np.uint8)])
def poly(x0,y0,x1,y1,pts):
    c=rect(x0,y0,x1,y1);m=np.zeros(c.shape[:2],np.uint8);cv2.fillPoly(m,[np.array([(a-x0,b-y0) for a,b in pts])],255,cv2.LINE_AA);c[...,3]=m;return c
it['keg']=grow(poly(512,466,554,516,[(516,470),(550,470),(551,512),(515,512)]),2);it['crate']=grow(poly(572,470,616,516,[(574,472),(613,472),(613,513),(574,513)]),2);it['bench']=grow(poly(690,462,778,510,[(694,465),(774,465),(774,508),(766,508),(764,474),(704,474),(704,508),(696,508)]),2)
json.dump(meta,open('/tmp/atlas/cast0.json','w'))
G=6;WD=2560;X=Y=G;rh=0;pos={}
for k,s in sorted(it.items(),key=lambda a:-a[1].shape[0]):
    h,w=s.shape[:2]
    if X+w+G>WD:X=G;Y+=rh+2*G;rh=0
    pos[k]=(X,Y,w,h);X+=w+2*G;rh=max(rh,h)
HT=(Y+rh+G+7)//8*8;C=np.zeros((HT,WD,4),np.uint8);N=np.zeros((HT,WD,3),np.uint8);N[...]=(0,128,128)
for k,s in it.items():
    x,y,w,h=pos[k];C[y:y+h,x:x+w]=s;b=cv2.inpaint(s[...,:3],(s[...,3]<60).astype(np.uint8)*255,2,cv2.INPAINT_TELEA);C[y:y+h,x:x+w,:3]=b
    a=cv2.copyMakeBorder((s[...,3]>140).astype(np.uint8),1,1,1,1,cv2.BORDER_CONSTANT);R={'d':74,'m':46}.get(k[0],16);D=cv2.distanceTransform(a,cv2.DIST_L2,5)[1:-1,1:-1];t=np.clip(D/R,0,1);H=np.sqrt(np.clip(1-(1-t)**2,0,1))*R*.72;H=cv2.GaussianBlur(H,(0,0),5)
    L=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32);L=cv2.GaussianBlur(L,(0,0),1.1)-cv2.GaussianBlur(L,(0,0),7);H2=H+L*.045
    gx=cv2.Sobel(H2,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(H2,cv2.CV_32F,0,1,ksize=3)/8;n=np.dstack([-gx,gy,np.ones_like(gx)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    N[y:y+h,x:x+w]=np.dstack([np.clip(H/(R*.72)*255,0,255),n[...,1]*127+128,n[...,0]*127+128]).astype(np.uint8)
from PIL import Image
O='sanpo/'
Image.fromarray(cv2.cvtColor(C,cv2.COLOR_BGRA2RGBA)).save(O+'cast.webp',quality=80,method=6,alpha_quality=80);Image.fromarray(cv2.resize(N,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)[...,::-1]).save(O+'cast-n.webp',quality=82,method=6)
json.dump({'w':WD,'h':HT,'S':S,'r':{k:list(v) for k,v in pos.items()},'dog':meta['dog'],'cell':[cw,ch]},open('src/sanpo-cast.json','w'))
print(WD,HT,os.path.getsize(O+'cast.webp'),os.path.getsize(O+'cast-n.webp'))
bg=np.full((HT,WD,3),(150,90,60),np.uint8);a=C[...,3:]/255.;cv2.imwrite('/tmp/atlas/cast.jpg',(C[...,:3]*a+bg*(1-a)).astype(np.uint8));cv2.imwrite('/tmp/atlas/castn.jpg',N)
import cv2,numpy as np,os,sys
from PIL import Image
im=np.array(Image.open('/tmp/atlas/atlas.png'));print(im.shape)
rgb=cv2.cvtColor(im[...,:3],cv2.COLOR_RGB2BGR);u=up(rgb,2.0,.88);a=cv2.resize(im[...,3],(u.shape[1],u.shape[0]),interpolation=cv2.INTER_CUBIC)
o=np.dstack([cv2.cvtColor(u,cv2.COLOR_BGR2RGB),a]);Image.fromarray(o).save('/tmp/atlas/hd.png')
for q in (72,):Image.fromarray(o).save(f'sanpo/atlas-hd.webp',quality=q,method=6,alpha_quality=60);print(q,os.path.getsize(f'sanpo/atlas-hd.webp'))
