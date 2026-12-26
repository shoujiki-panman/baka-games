import cv2,numpy as np
from math import *
a=cv2.imread('/home/claude/real/fields/rural_asphalt_road/rural_asphalt_road_2k.hdr',-1)[...,::-1].astype(np.float32);H,W,_=a.shape
el=90-(np.arange(H)+.5)/H*180;om=(2*pi/W)*(pi/H)*np.cos(np.radians(el))[:,None,None]
L=a@np.array([.2126,.7152,.0722],np.float32);y,x=np.unravel_index(L.argmax(),L.shape);u=(x+.5)/W;E=radians(el[y]);az=-(u-.5)*2*pi;sd=np.array([cos(E)*cos(az),cos(E)*sin(az),sin(E)])
az_=-((np.arange(W)+.5)/W-.5)*2*pi;D=np.stack([np.cos(np.radians(el))[:,None]*np.cos(az_),np.cos(np.radians(el))[:,None]*np.sin(az_),np.repeat(np.sin(np.radians(el))[:,None],W,1)],-1);c=D@sd
near=c>cos(radians(2.6));ring=(c>cos(radians(4)))&~near;bg=np.median(a[ring],0);sun=((a-bg).clip(0)*om*near[...,None]).sum((0,1));sunE=sun;print('太陽',sd,'放射照度',sunE,'周り',bg)
a[near]=np.minimum(a[near],bg*1.6)
sky=(a*om*np.sin(np.radians(el)).clip(0)[:,None,None]).sum((0,1));print('空の放射照度',sky)
# 木立を低くする：仰角 0..e1 を縮める
def src(e): # 出力の仰角→元の仰角
    return np.where(e<4.5,e*2.05,np.where(e<20,np.interp(e,[4.5,20],[9.225,20]),e))
HO,WO=1024,4096;e0,e1=-1.0,90.
def samp(e,w):
    ys=(90-src(e))/180*H-.5;xs=(np.arange(w)+.5)/w*W-.5;mx,my=np.meshgrid(xs,ys);b=np.concatenate([a[:,-8:],a,a[:,:8]],1);return cv2.remap(b,(mx+8).astype(np.float32),my.astype(np.float32),cv2.INTER_LANCZOS4)
# 縦は地平線ぎわを細かく
t=(np.arange(HO)+.5)/HO;eo=e0+(e1-e0)*(1-t)**1.6;s=samp(eo,WO).clip(0)
g=cv2.GaussianBlur(s,(0,0),2.2);lo=(s@np.array([.2126,.7152,.0722],np.float32));s=(s+(s-g)*.9).clip(g*.4,g*1.9);tree=np.clip((.16-lo)/.08,0,1)*np.clip((9-eo)/3,0,1)[:,None];rng=np.random.default_rng(2)
nz=rng.normal(size=(HO,WO)).astype(np.float32);nz=cv2.GaussianBlur(nz,(0,0),.8)*1.6+cv2.GaussianBlur(nz,(0,0),2)*2.4;s=s*np.exp(.24*nz*tree)[...,None]*np.exp(.006*nz)[...,None]
M=4.;cv2.imwrite('sky.png',(np.sqrt((s/M).clip(0,1))[...,::-1]*255+.5).astype(np.uint8));print('空 最大',s.max(),np.percentile(s,99.5))
# Blender用（太陽なし、下は黒）
ee=el;o=np.zeros_like(a);up=ee>0;o[up]=samp(ee[up],W).clip(0);cv2.imwrite('env.hdr',o[...,::-1])
gA=np.array([.33,.325,.31]);gr=gA*(sunE*sd[2]+sky*.95)/pi;grass=np.array([.10,.13,.045])*(sunE*sd[2]+sky)/pi;f=np.clip((-ee-1)/9,0,1)[:,None,None];f=f*f*(3-2*f);full=o.copy();full[~up]=(grass*(1-f)+gr*f)[~up]
np.save('full.npy',full);np.savez('light.npz',sd=sd,sunE=sunE,sky=sky)
