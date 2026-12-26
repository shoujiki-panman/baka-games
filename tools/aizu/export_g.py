import pickle,numpy as np,cv2,gzip,json,struct
from math import *
gs,R,(X0,Y0,SZ)=pickle.load(open('baked_g.pkl','rb'));z=np.load('light.npz')
AM=1.6  # 環境光の最大（放射輝度/反射率）
enc=lambda a:(np.sqrt((a/AM).clip(0,1))*255+.5).astype(np.uint8)
meta={};blob=b''
def put(a):
    global blob
    while len(blob)%4:blob+=b'\0'
    o=len(blob);blob+=a.tobytes();return o
for k in('plane','near','far','body','up','fo','wand','boss','bup','bfo','mosq','phone'):
    V,N,UV,M,T,F=gs[k];a,s=R[k]
    # 焼き込みのざらつきを、となりの点とならす
    A=np.concatenate([a,s[:,None]],1);e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
    for it in range(2 if k in('plane','near','far') else 1):
        S=np.zeros_like(A);C=np.zeros(len(A));w=((N[e[:,0]]*N[e[:,1]]).sum(1).clip(0)**4);d=np.linalg.norm(V[e[:,0]]-V[e[:,1]],axis=1);w=w*np.exp(-d/.8)*.35
        for x,y in((0,1),(1,0)):np.add.at(S,e[:,x],A[e[:,y]]*w[:,None]);np.add.at(C,e[:,x],w)
        B=(A+S)/(1+C)[:,None];A[:,:3]=B[:,:3]
    a=A[:,:3];c=(V.min(0)+V.max(0))/2;h=(V.max(0)-V.min(0)).max()/2
    # 頂点の順番を、使う順に並べ直す（圧縮が効く）
    _,first=np.unique(F.ravel(),return_index=True);order=F.ravel()[np.sort(first)];inv=np.full(len(V),-1);inv[order]=np.arange(len(order));V,N,UV,M,T,a,s=[q[order] for q in(V,N,UV,M,T,a,s)];F=inv[F]
    p=np.round((V-c)/h*32767).astype(np.int16);uv=np.round(UV.clip(0,1)*65535).astype(np.uint16);n=np.round(N*32767).astype(np.int16)
    alb=np.concatenate([(np.sqrt(M[:,:3].clip(0,1))*255+.5).astype(np.uint8),(M[:,3:4].clip(0,1)*255).astype(np.uint8)],1);am=np.concatenate([enc(a),(s[:,None]*255).astype(np.uint8)],1);mt=np.stack([(M[:,4]*255).astype(np.uint8),(T).astype(np.uint8)],1)
    idx=F.ravel().astype(np.uint32);dl=np.diff(idx.astype(np.int64),prepend=0);zz=((dl<<1)^(dl>>63)).astype(np.uint32)
    planes=lambda q:np.stack([q.reshape(len(q),-1).astype(np.uint16)>>8,q.reshape(len(q),-1).astype(np.uint16)&255]).astype(np.uint8)
    def split(q): # 16ビットは差分→上位と下位に分ける
        d=np.diff(q.astype(np.int32),axis=0,prepend=np.zeros((1,q.shape[1]),np.int32))&0xffff;return np.concatenate([(d&255).astype(np.uint8).T.ravel(),(d>>8).astype(np.uint8).T.ravel()])
    ib=np.concatenate([((zz>>(8*i))&255).astype(np.uint8) for i in range(3)]);u8=lambda q:np.diff(q.astype(np.int16),axis=0,prepend=np.zeros((1,q.shape[1]),np.int16)).astype(np.uint8).T.ravel()
    meta[k]=dict(n=len(V),i=len(idx),c=c.tolist(),h=float(h),p=put(split(p)),nr=put(split(n)),uv=put(split(uv)),alb=put(u8(alb)),am=put(u8(am)),mt=put(u8(mt)),idx=put(ib));print(k,len(V),len(F))
# 当たり判定：地面から0.9mまでにある物への距離
res=800;im=np.zeros((res,res),np.uint8)
def ras(g,off=(0,0)):
    V,F=g[0],g[5];t=V[F];lo=t[...,2].min(1)<2.2;t=t[lo];q=np.round(((t[...,:2]+off)-[X0,Y0])/SZ*res*16).astype(np.int32)
    for a in q:cv2.fillPoly(im,[a],255,shift=4);cv2.polylines(im,[a],True,255,1,shift=4)
ras(gs['plane'],(0,68));ras(gs['near']);ras(gs['far']);cv2.imwrite('col.png',im[::-1]);d=cv2.distanceTransform(255-im,cv2.DIST_L2,5)*SZ/res;meta['col']=put((d/4*255).clip(0,255).astype(np.uint8));meta['res']=res
meta.update(X0=X0,Y0=Y0,SZ=SZ,AM=AM,sd=z['sd'].tolist(),sunE=z['sunE'].tolist())
j=json.dumps(meta).encode();j+=b' '*(-len(j)%4);raw=struct.pack('<I',len(j))+j+blob;gz=gzip.compress(raw,9);open('outg/scene.bin','wb').write(gz);print('形',len(raw)//1000,'KB →',len(gz)//1000,'KB')
# 画像
def wp(n,a,q):cv2.imwrite('outg/'+n+'.webp',a,[cv2.IMWRITE_WEBP_QUALITY,q])
wp('fus',cv2.imread('fus.png'),84);wp('fusr',cv2.imread('fusr.png'),78);wp('wing',cv2.imread('wing.png'),78);wp('fin',cv2.imread('fin.png'),82);wp('atlas',cv2.imread('atlas.png'),84);wp('sky',cv2.imread('sky.png'),90)
g,g2=R['ground'];sm_=lambda q:cv2.GaussianBlur(cv2.bilateralFilter(q.astype(np.float32),7,.08,2.0),(0,0),.7)
ra=(g2.sum(-1)/g.sum(-1).clip(.02)).clip(0,1);L=lambda x,y:((x-X0)/SZ*1024,1024-(y-Y0)/SZ*1024);a,b=L(-40,40);n=int(round(80/SZ*1024));ra=ra[int(b):int(b)+n,int(a):int(a)+n].astype(np.float32);ra=cv2.resize(cv2.GaussianBlur(cv2.medianBlur(ra,3),(0,0),1.0),(512,512),interpolation=cv2.INTER_CUBIC)
e=np.minimum.outer(*[np.minimum(np.arange(512),511-np.arange(512))/40.]*2).clip(0,1);ra=(1-(1-ra)*e).clip(0,1);wp('occ',(ra*255).astype(np.uint8),86)
wp('lm',enc(sm_(g))[...,::-1],88);wp('lms',(cv2.GaussianBlur(np.load('mask_g.npy').astype(np.float32),(0,0),.5)).clip(0,255).astype(np.uint8),80)
c=cv2.imread('dl/c_diff.jpg').astype(np.float32);lo=cv2.GaussianBlur(np.tile(c,(3,3,1)),(0,0),160)[1024:2048,1024:2048];c=(c/lo*lo.mean((0,1))).clip(0,255);wp('conc',c.astype(np.uint8),88);print('路面の色',c.mean((0,1)))
n=cv2.imread('dl/c_nor_gl.jpg');r=cv2.imread('dl/c_rough.jpg',0);wp('concn',np.dstack([r,n[...,1],n[...,2]]),90)
gr=cv2.imread('dl/g.jpg').astype(np.float32);lo=cv2.GaussianBlur(np.tile(gr,(3,3,1)),(0,0),120)[1024:2048,1024:2048];wp('grass',cv2.resize((gr/lo*lo.mean((0,1))).clip(0,255).astype(np.uint8),(512,512),interpolation=3),72)
# 映り込み用に、粗さごとにぼかした空
full=np.load('full.npy').astype(np.float32);H,W=128,256;src=cv2.resize(full,(512,256),interpolation=3);h,w=256,512
def dirs(h,w):
    e=(.5-(np.arange(h)+.5)/h)*pi;a=-((np.arange(w)+.5)/w-.5)*2*pi;return np.stack([np.cos(e)[:,None]*np.cos(a),np.cos(e)[:,None]*np.sin(a),np.repeat(np.sin(e)[:,None],w,1)],-1).astype(np.float32),np.cos(e)
sm=cv2.resize(full,(128,64),interpolation=3);D,co=dirs(64,128);D=D.reshape(-1,3);S=sm.reshape(-1,3);om=np.repeat(co,128)
atl=np.zeros((768,1024,3),np.float32);atl[:512]=cv2.resize(full,(1024,512),interpolation=3)
O,_=dirs(64,128)
for i,ro in enumerate((.2,.35,.55,.8)):
    al=ro*ro;# 反射方向のまわりのひろがり（GGXの近似）
    if i==0:
        k=cv2.resize(full,(512,256),interpolation=3);p=np.concatenate([k[:,-64:],k,k[:,:64]],1);p=cv2.GaussianBlur(p,(0,0),6);o=cv2.resize(p[:,64:-64],(256,128),interpolation=3)
    else:
        c=(O.reshape(-1,3)@D.T).clip(-1,1);nh=np.sqrt((1+c)/2);wgt=(al*al/((nh*nh*(al*al-1)+1)**2)*c.clip(0))*om;o=(wgt@S)/wgt.sum(1,keepdims=True);o=cv2.resize(o.reshape(64,128,3).astype(np.float32),(256,128),interpolation=cv2.INTER_CUBIC)
    atl[512:640,i*256:(i+1)*256]=o
wp('env',(np.sqrt((atl[:640]/4).clip(0,1))[...,::-1]*255+.5).astype(np.uint8),88)
import os;t=0
for f in sorted(os.listdir('outg')):t+=os.path.getsize('outg/'+f);print(f,os.path.getsize('outg/'+f)//1000)
print('合計KB',t//1000)
