import numpy as np
from math import *
rng=np.random.default_rng(3)
def srgb(h):
    h=h.lstrip('#');c=np.array([int(h[i:i+2],16)/255 for i in(0,2,4)]);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
class Mesh:
    def __init__(s): s.V=[];s.N=[];s.UV=[];s.M=[];s.F=[];s.T=[];s.n=0
    def add(s,v,f,uv=None,col='#888888',rough=.5,metal=0,tex=0,n=None,m=None,out=None):
        v=np.asarray(v,float);f=np.asarray(f,int)
        if f.shape[1]==4:f=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]])
        a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]];fn=np.cross(b-a,c-a);ok=np.linalg.norm(fn,axis=1)>1e-10;f=f[ok];fn=fn[ok]
        if out is not None:
            q=(((a+b+c)[ok]/3-np.asarray(out))*fn).sum(1)<0;f[q]=f[q][:,[0,2,1]];fn[q]*=-1
        if n is None:
            n=np.zeros_like(v)
            for k in range(3):np.add.at(n,f[:,k],fn)
            # 同じ位置の頂点（継ぎ目）はなめらかに
            key=np.round(v,4);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();q=np.zeros((inv.max()+1,3));np.add.at(q,inv,n);
            w=q[inv];same=(w*n).sum(1)>.5*np.linalg.norm(w,axis=1)*np.linalg.norm(n,axis=1);n=np.where(same[:,None],w,n)
        n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
        if m is not None:
            m=np.asarray(m,float);v=v@m[:3,:3].T+m[:3,3];n=n@m[:3,:3].T;n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
            if np.linalg.det(m[:3,:3])<0:f=f[:,[0,2,1]]
        c=srgb(col) if isinstance(col,str) else np.asarray(col)
        s.V.append(v);s.N.append(n);s.UV.append(np.zeros((len(v),2)) if uv is None else np.asarray(uv,float));s.M.append(np.tile([*c,rough,metal],(len(v),1)));s.T.append(np.full(len(v),tex));s.F.append(f+s.n);s.n+=len(v)
    def get(s): return [np.concatenate(x) for x in(s.V,s.N,s.UV,s.M,s.T,s.F)]
    def merge(s,o,m=None):
        V,N,UV,M,T,F=o.get()
        if m is not None:
            m=np.asarray(m);V=V@m[:3,:3].T+m[:3,3];N=N@m[:3,:3].T
            if np.linalg.det(m[:3,:3])<0:F=F[:,[0,2,1]]
        s.V.append(V);s.N.append(N);s.UV.append(UV);s.M.append(M);s.T.append(T);s.F.append(F+s.n);s.n+=len(V)
def grid(nu,nv,wrap=False,flip=False):
    i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1),indexing='ij');a=(i*nv+j).ravel();q=np.stack([a,a+nv,a+nv+1,a+1],1);return q[:,::-1] if flip else q
def Tm(p=(0,0,0),rz=0,ry=0,rx=0,s=1):
    cz,sz,cy,sy,cx,sx=cos(rz),sin(rz),cos(ry),sin(ry),cos(rx),sin(rx)
    R=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);m=np.eye(4);m[:3,:3]=R*np.asarray(s);m[:3,3]=p;return m
MIR=np.diag([1,-1,1,1.])
def rev(M,prof,n=32,axis='x',m=None,**k):
    """prof: [(軸方向,半径)]。向きは、軸方向が増える順に並べると外向き"""
    p=np.array(prof,float);t=np.linspace(0,2*pi,n+1);v=np.stack([np.repeat(p[:,0],n+1),(p[:,1:2]*np.cos(t)).ravel(),(p[:,1:2]*np.sin(t)).ravel()],1)
    if axis=='z':v=v[:,[1,2,0]]
    if axis=='y':v=v[:,[2,0,1]]
    M.add(v,grid(len(p),n+1,flip=True),m=m,**k)
def sharp(pr,b=.012):
    """角を小さく丸めた輪郭"""
    p=[np.array(q,float) for q in pr];o=[p[0]]
    for i in range(1,len(p)-1):
        a,c,d=p[i-1],p[i],p[i+1];u=(a-c);w=(d-c);lu,lw=np.linalg.norm(u),np.linalg.norm(w);r=min(b,lu*.4,lw*.4);o+=[c+u/lu*r*1.02,c+u/lu*r,c+w/lw*r,c+w/lw*r*1.02]
    o.append(p[-1]);return o
def tube(M,path,r,n=10,**k):
    P=np.array(path,float);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9;up=np.array([0,0,1.]) if abs(T[0][2])<.9 else np.array([1.,0,0]);v=[];r=np.broadcast_to(r,(len(P),))
    a=np.cross(T[0],up);a/=np.linalg.norm(a);t=np.linspace(0,2*pi,n+1)
    for p,d,q in zip(P,T,r):
        a=a-d*(a@d);a/=np.linalg.norm(a);b=np.cross(d,a);v.append(p+q*(np.cos(t)[:,None]*a+np.sin(t)[:,None]*b))
    v=np.concatenate(v);M.add(v,grid(len(P),n+1,flip=True),**k)
    for i,s in((0,1),(len(P)-1,-1)):
        c=v[i*(n+1):(i+1)*(n+1)];M.add(np.vstack([c,P[i]]),[[j,j+1,n+1][::s] for j in range(n)],**k)
def cyl(M,a,b,r,n=16,**k): tube(M,[np.array(a),np.array(a)+(np.array(b)-np.array(a))*.5,b],r,n,**k)
def box(M,c,size,b=.02,m=None,div=(1,1,1),**k):
    h=np.array(size,float)/2;b=min(b,*(h*.49));V=[];N=[];F=[];o=0
    def ax(i):
        a=np.linspace(-h[i]+b,h[i]-b,div[i]+1);return np.concatenate([[-h[i]+b*0],a,[h[i]-b*0]]) if size[i]>.3 else np.concatenate([[-h[i]+b*0],a,[h[i]-b*0]])
    for d in range(3):
        for s in(-1,1):
            u,w=(d+1)%3,(d+2)%3;A,B=ax(u),ax(w);g=np.zeros((len(A)*len(B),3));aa,bb=np.meshgrid(A,B,indexing='ij');g[:,u]=aa.ravel();g[:,w]=bb.ravel();g[:,d]=s*h[d]
            i=np.clip(g,-h+b,h-b);n=g-i;n/=np.linalg.norm(n,axis=1,keepdims=True);V.append(i+n*b);N.append(n);q=grid(len(A),len(B),flip=s<0);F.append(q+o);o+=len(g)
    mm=np.eye(4);mm[:3,3]=c
    if m is not None:mm=m@mm
    M.add(np.concatenate(V),np.concatenate(F),n=np.concatenate(N),m=mm,**k)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def naca(t,n=22,camber=.015):
    b=np.linspace(0,pi,n);x=(1-np.cos(b))/2;y=5*t*(.2969*np.sqrt(x)-.126*x-.3516*x**2+.2843*x**3-.1036*x**4);c=camber*4*x*(1-x)
    return x,c+y,c-y
