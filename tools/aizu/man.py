from scene import *
from skimage.measure import marching_cubes
def caps(p,a,b,ra,rb=None):
    a,b=np.array(a,float),np.array(b,float);rb=ra if rb is None else rb;d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def ell(p,c,r): q=(p-np.array(c))/np.array(r);k=np.linalg.norm(q,axis=-1);return (k-1)*min(r)
def sm(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def noise3(p,f,s=0):
    q=p*f+s;return (np.sin(q[...,0]*1.7+np.sin(q[...,1]*1.3+s))*np.sin(q[...,1]*2.1+np.sin(q[...,2]*1.1))*np.sin(q[...,2]*1.9+np.sin(q[...,0]*1.6)))
def mc(f,lo,hi,h):
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32);D=f(P);v,F,n,_=marching_cubes(D,0,spacing=(h,)*3);v=v+np.array(lo);e=.004
    g=np.stack([f(v+np.eye(3)[i]*e)-f(v-np.eye(3)[i]*e) for i in range(3)],-1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
    # 向きをそろえる
    a,b,c=v[F[:,0]],v[F[:,1]],v[F[:,2]];q=(np.cross(b-a,c-a)*g[F[:,0]]).sum(1)<0;F=F.copy();F[q]=F[q][:,[0,2,1]];return v,F,g
def paint(M,v,F,n,colf,rough=.85,m=None):
    k=M.n;M.add(v,F,n=n,m=m,rough=rough);c,r=colf(v);M.M[-1][:,:3]=c;M.M[-1][:,3]=r
OR=srgb('#ff6a13');YE=srgb('#d9e021');NV=srgb('#1d2740');SI=srgb('#c9ced2');BK=srgb('#141416');GL=srgb('#33363a');SK=srgb('#c99775');WH=srgb('#f0efe9')
# 前=+x、左=+y。足は少し開く
def body():
    M=Mesh()
    def trou(p):
        d=9
        for s in(1,-1):
            l=caps(p,(0,.10*s,.88),(.015,.135*s,.50),.098,.078);l=sm(l,caps(p,(.015,.135*s,.50),(-.02,.155*s,.10),.078,.076),.03);d=sm(d,l,.03) if not np.isscalar(d) else l
        d=sm(d,ell(p,(-.012,0,.93),(.135,.182,.13)),.06);z=p[...,2];fold=.006*np.sin(z*95+3*np.sin(p[...,1]*20)+4*np.sin(p[...,0]*14))*(np.exp(-((z-.17)/.09)**2)*1.5+np.exp(-((z-.5)/.08)**2)+.4*np.exp(-((z-.8)/.1)**2));return d+fold+.0025*noise3(p,26)
    v,F,n=mc(trou,(-.2,-.32,.07),(.2,.32,1.0),.0125)
    def tc(v):
        c=np.tile(NV,(len(v),1));r=np.full(len(v),.9)
        for z0 in(.33,.42):b=np.abs(v[:,2]-z0)<.022;c[b]=SI;r[b]=.35
        b=(np.abs(v[:,2]-.375)<.024);c[b]=YE;return c,r
    paint(M,v,F,n,tc)
    def boot(p):
        d=9
        for s in(1,-1):
            b=sm(caps(p,(-.03,.155*s,.2),(-.03,.158*s,.07),.06,.055),caps(p,(-.045,.158*s,.045),(.13,.178*s,.04),.05,.048),.05);d=np.minimum(d,b)
        return np.maximum(d,-p[...,2]+.002)
    v,F,n=mc(boot,(-.15,-.28,-.02),(.23,.28,.3),.0105);paint(M,v,F,n,lambda v:(np.where((v[:,2:3]<.022),GL,BK),np.full(len(v),.55)))
    def tor(p):
        d=caps(p,(-.005,0,.98),(-.01,0,1.18),.15,.165);q=p.copy();q[...,1]=q[...,1]*.80;d=ell(p,(-.005,0,1.12),(.135,.195,.26));d=sm(d,ell(p,(-.012,0,1.30),(.128,.215,.17)),.07);d=sm(d,caps(p,(-.01,.17,1.415),(-.01,-.17,1.415),.072),.07);d=sm(d,caps(p,(-.01,0,1.42),(0,0,1.50),.068),.04)
        z=p[...,2];hem=caps(p*[1,1,1],(-.005,.07,.93),(-.005,-.07,.93),.142);d=sm(d,hem,.05);f=.005*np.sin(z*60+5*np.sin(p[...,1]*9+1)+2*np.sin(p[...,0]*13))*np.exp(-((z-1.04)/.13)**2)*1.6+.004*np.sin(p[...,1]*48+6*z)*np.exp(-((z-1.27)/.13)**2);return np.maximum(d+f+.002*noise3(p,22),.86-z)
    v,F,n=mc(tor,(-.21,-.3,.84),(.2,.3,1.58),.0115)
    def vc(v):
        c=np.tile(OR,(len(v),1));r=np.full(len(v),.8);z,y=v[:,2],v[:,1]
        for z0 in(1.0,1.13):
            b=np.abs(z-z0)<.052;c[b]=YE;b=np.abs(z-z0)<.027;c[b]=SI;r[b]=.3
        up=(z>1.17);b=up&(np.abs(np.abs(y)-.105)<.048);c[b]=YE;b=up&(np.abs(np.abs(y)-.105)<.026);c[b]=SI;r[b]=.3;b=np.abs(y)>.195+.0*z;c[b&(z>1.3)]=NV;b=(z>1.475);c[b]=NV;return c,r
    paint(M,v,F,n,vc)
    text4(M,(0,0,0),(0,0,0),(0,0,0),(0,0,0),(0,0,1,.25)) if 0 else None
    # 首と頭
    v,F,n=mc(lambda p:sm(sm(caps(p,(0,0,1.45),(.015,0,1.58),.052),ell(p,(.018,0,1.655),(.098,.078,.118)),.03),ell(p,(.105,0,1.635),(.02,.013,.022)),.015),(-.12,-.12,1.44),(.16,.12,1.8),.0095)
    paint(M,v,F,n,lambda v:(np.where(((v[:,2]<1.60)|(v[:,0]<.02))[:,None]&(v[:,0]<.03)[:,None]&(v[:,2]>1.535)[:,None],BK,SK),np.full(len(v),.6)))
    # ヘルメット
    pr=[(z,.001 if a==0 else 0) for z,a in()];ho=[(.0,.128),(.012,.131),(.03,.128),(.06,.124),(.09,.112),(.118,.088),(.136,.055),(.145,.02),(.146,.0005)]
    m=Tm((.008,0,1.683))@np.diag([1.13,.98,1,1.]);rev(M,ho,40,'z',m,col='#f3f3ef',rough=.22);rev(M,[(.03,.11),(.0,.128)],40,'z',m,col='#222222',rough=.8);V=[]
    for a in np.linspace(-1.1,1.1,18):
        for r in(.125,.150,.170):V.append((.008+r*1.13*cos(a),r*.98*sin(a),1.69-(r-.125)*.35))
    M.add(V,grid(18,3,flip=True),col='#f3f3ef',rough=.25);M.add(V,grid(18,3),col='#f3f3ef',rough=.4)
    rev(M,[(.028,.1295),(.05,.1272)],40,'z',m,col='#ff6a13',rough=.35)
    for s in(1,-1):
        mm=Tm((.012,.092*s,1.642))@np.diag([1,s,1,1.]);rev(M,sharp([(-.012,.03),(-.012,.046),(.022,.045),(.036,.034),(.037,.001)],.01),24,'y',mm,col='#ff6a13',rough=.3);tube(M,[(.012,.105*s,1.66),(.005,.128*s,1.72),(0,.128*s,1.76)],.006,8,col='#222222',rough=.5)
    return M
def limb(kind):
    """関節を原点、+z へ伸びる腕"""
    M=Mesh()
    if kind=='up':
        f=lambda p:caps(p,(0,0,-.01),(0,0,.29),.073,.057)+.0045*np.sin(p[...,2]*70+3*np.sin(np.arctan2(p[...,1],p[...,0])*2))*np.clip(p[...,2]/.1,0,1)+.002*noise3(p,30)
        v,F,n=mc(f,(-.1,-.1,-.1),(.1,.1,.37),.0095)
        def c(v):
            c=np.tile(OR,(len(v),1));r=np.full(len(v),.82);b=np.abs(v[:,2]-.17)<.043;c[b]=YE;b=np.abs(v[:,2]-.17)<.024;c[b]=SI;r[b]=.3;return c,r
        paint(M,v,F,n,c)
    else:
        f=lambda p:caps(p,(0,0,0),(0,0,.225),.057,.043)+.004*np.sin(p[...,2]*85+3*np.sin(np.arctan2(p[...,1],p[...,0])*2+1))*np.exp(-(p[...,2]/.12)**2)+.002*noise3(p,30)
        v,F,n=mc(f,(-.08,-.08,-.07),(.08,.08,.28),.009)
        def c(v):
            c=np.tile(OR,(len(v),1));r=np.full(len(v),.82);b=np.abs(v[:,2]-.13)<.036;c[b]=YE;b=np.abs(v[:,2]-.13)<.02;c[b]=SI;r[b]=.3;return c,r
        paint(M,v,F,n,c)
        # 手袋：棒をにぎる
        g=lambda p:sm(sm(caps(p,(0,0,.23),(0,0,.30),.036,.04),ell(p,(.004,0,.325),(.044,.042,.05)),.02),np.minimum(np.minimum(caps(p,(.034,-.022,.30),(.036,.026,.30),.014),caps(p,(.036,-.024,.325),(.038,.026,.325),.014)),caps(p,(.034,-.022,.35),(.036,.024,.35),.0135)),.012)
        v,F,n=mc(g,(-.07,-.07,.18),(.08,.07,.4),.0075);paint(M,v,F,n,lambda v:(np.tile(BK,(len(v),1)),np.full(len(v),.75)))
        rev(M,sharp([(.27,.001),(.27,.019),(.42,.021),(.425,.03),(.45,.031),(.455,.02)],.004),20,'z',Tm((.012,0,0)),col='#18181a',rough=.4)
    return M
def wand():
    M=Mesh();rev(M,sharp([(.45,.024),(.46,.027),(.80,.021),(.825,.012),(.828,.0005)],.006),20,'z',Tm((.012,0,0)),col='#ff4a0a',rough=.25);return M
def props2():
    M=Mesh();fuel(M,Tm((-4,-41,0),rz=radians(4)));loader(M,Tm((14,-38.5,0),rz=radians(12)))
    for i in range(3):uld(M,Tm((24+i*4.1,-37.5+i*.5,0),rz=.1+i*.05),i<2)
    tug(M,Tm((33,33.5,0),rz=radians(200)));gpu(M,Tm((30,-15,0),rz=radians(80)));stairs(M,Tm((12,37.6,0),rz=radians(186)))
    for p in((-9,-32.6),(6,-32.6),(20,-32.6),(-9,32.6),(6,32.6),(27,-13),(33,-13),(27,-17),(33,-17),(30,34.0-6),(36,28),(46,-9),(46,9)):cone(M,p)
    for y in(-1.2,1.2):box(M,(43.4,y*1.0+2.6,.09),(.75,.2,.18),.04,col=ye,rough=.6)
    return M
def far2():
    M=Mesh();h=Mesh();hangar(h);M.merge(h,Tm((0,14,0),rz=pi));tower(M);[mast(M,p) for p in((-70,-48),(-70,112),(58,-50),(58,50))];return M
if __name__=='__main__':
    for k,g in(('体',body()),('上腕',limb('up')),('前腕',limb('fo'))):print(k,g.n)
