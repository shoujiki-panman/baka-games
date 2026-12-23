# Blenderで描いた素材(cake/の元画像)をゲーム用のwebpに詰める。使い方: python3 tools/cake-pack.py 素材フォルダ
import sys,json,numpy as np,cv2
from PIL import Image
A=sys.argv[1]; O='cake/'
def bleed(i):   # 透明な縁の色を埋めて、黒い縁取りを防ぐ
    a=np.asarray(i.convert('RGBA')).astype(np.float32)/255; al=a[...,3:]; c=a[...,:3]*al; w=al.copy()
    out=a[...,:3].copy(); got=al[...,0]>.02
    for s in(3,9,27,81):
        n=cv2.blur(c,(s,s)); d=cv2.blur(w,(s,s)); d=d[...,None] if d.ndim==2 else d; m=(~got)&(d[...,0]>1e-4); out[m]=(n/np.maximum(d,1e-5))[m]; got|=m
    return Image.fromarray((np.concatenate([out,al],-1)*255).round().clip(0,255).astype(np.uint8),'RGBA')
sv=lambda i,n,q=80,aq=85:i.save(O+n,quality=q,alpha_quality=aq,method=6,exact=True)
sv(bleed(Image.open(A+'/out/cock.png')).resize((2048,2048),Image.LANCZOS),'cock.webp',84,92)
W,H=780,806; S=Image.new('RGBA',(W*5,H*5))
for k in range(25): S.paste(bleed(Image.open(A+f'/out/w{k:02d}.png').resize((W,H),Image.LANCZOS)),((k%5)*W,(k//5)*H))
sv(S,'wheel.webp',78,85)
# 林: 0-3は2x2の1024角、単体は下のアトラス
G=Image.new('RGBA',(2048,2048)); R={}
for k in range(4): i=bleed(Image.open(A+f'/spr/f{k}.png')); G.paste(i,((k%2)*1024,(k//2)*1024))
sv(G,'grove.webp',76,80)
T=Image.new('RGBA',(2048,2048)); x=y=0; row=0
for n,h in(('c0',740),('c2',740),('b0',740),('b1',740),('b2',740),('s0',330),('s1',330),('s2',330),('g0',210),('g1',210),('g2',210),('truck',500),('house',440)):
    i=Image.open(A+f'/spr/{n}.png'); b=i.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox(); fw,fh=i.size; b=(b[0],b[1],b[2],fh if n[0] in 'gcbs' else b[3]); j=i.crop(b); k=h/j.height; j=bleed(j.resize((max(1,int(j.width*k)),h),Image.LANCZOS))
    if x+j.width>2048: x=0; y+=row+6; row=0
    T.paste(j,(x,y)); R[n]=[x/2048,1-(y+h)/2048,j.width/2048,h/2048,j.width/h,(b[3]-b[1])/fh]; x+=j.width+6; row=max(row,h); assert y+h<=2048,(n,y+h)
sv(T,'single.webp',78,80)
e=cv2.imread(A+'/out/env.hdr',cv2.IMREAD_UNCHANGED); cv2.imwrite(O+'env.hdr',cv2.resize(e,(256,128),interpolation=cv2.INTER_AREA))
json.dump(R,open('src/cake-atlas.json','w')); print(R)
