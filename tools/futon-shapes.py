# 布団から出社の手・人・猫などの形を作る。使い方: pip install numpy scikit-image fast-simplification; python3 tools/futon-shapes.py
import numpy as np, base64, json
from skimage.measure import marching_cubes
import fast_simplification as fs
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in(0,2,4)],float)
V=np.array
def cap(a,b,r1,r2=None):
    a,b=V(a,float),V(b,float); r2=r1 if r2 is None else r2
    def f(p):
        ab=b-a; t=np.clip(((p-a)@ab)/(ab@ab+1e-9),0,1); return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(r1+(r2-r1)*t)
    return f
def ell(c,r):
    c,r=V(c,float),V(r,float)
    def f(p):
        q=(p-c)/r; k=np.linalg.norm(q,axis=-1); k2=np.linalg.norm(q/r,axis=-1); return k*(k-1)/(k2+1e-9)
    return f
def box(c,h,r=.01,rot=0):
    c,h=V(c,float),V(h,float); s,co=np.sin(rot),np.cos(rot)
    def f(p):
        q=p-c
        if rot: q=np.stack([q[...,0],q[...,1]*co+q[...,2]*s,-q[...,1]*s+q[...,2]*co],-1)
        q=np.abs(q)-h+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
    return f
class M:
    def __init__(s): s.p=[]
    def add(s,f,col,k=.02): s.p.append((f,hexc(col),k)); return s
    def ev(s,p):
        d=None
        for f,c,k in s.p:
            e=f(p)
            if d is None: d=e; continue
            if k<=0: d=np.minimum(d,e); continue
            h=np.maximum(k-np.abs(d-e),0)/k; d=np.minimum(d,e)-h*h*k*.25
        return d
    def col(s,p):
        D=np.stack([f(p) for f,c,k in s.p],-1); w=np.exp(-(D-D.min(-1,keepdims=True))*900); w/=w.sum(-1,keepdims=True)
        return w@np.stack([c for f,c,k in s.p])
def mesh(m,lo,hi,step,faces,disp=None):
    lo,hi=V(lo,float),V(hi,float); n=((hi-lo)/step).astype(int)+1
    ax=[lo[i]+step*np.arange(n[i]) for i in range(3)]
    out=np.empty(n,np.float32)
    for i in range(0,n[0],16):
        g=np.stack(np.meshgrid(ax[0][i:i+16],ax[1],ax[2],indexing='ij'),-1); d=m.ev(g)
        if disp: d=d+disp(g)
        out[i:i+16]=d
    v,f,_,_=marching_cubes(out,0); v=v*step+lo; f=f[:,::-1] if False else f
    v=v.astype(np.float32); f=f.astype(np.uint32)
    if len(f)>faces: v,f=fs.simplify(v,f,1-faces/len(f))
    # orientation: outward
    vol=np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])).sum()
    if vol<0: f=f[:,::-1]
    return v,f
OUT={}
def b(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def put(name,v,f,c,extra=None):
    s=float(np.abs(v).max())/32000
    d=dict(s=s,p=b(np.round(v/s).astype('<i2')),c=b(np.clip(c,0,255).astype('u1')),i=b(f.astype('<u2')))
    if extra: d.update(extra)
    OUT[name]=d; print(name,len(v),len(f))
SK='#e9b594'
# ---------- hand (right, palm down, fingers -z)
F=[ # base, dir, lengths, radii
 ((-.030,.000,-.018),(-.72,-.12,-.68),(.040,.030,.026),(.0135,.0115,.0105,.0090)),
 ((-.029,.004,-.092),(-.13,0,-1),(.043,.026,.022),(.0100,.0092,.0084,.0074)),
 ((-.0085,.006,-.097),(-.03,0,-1),(.048,.030,.023),(.0103,.0095,.0086,.0076)),
 ((.0125,.004,-.092),(.07,0,-1),(.044,.028,.022),(.0098,.0090,.0082,.0072)),
 ((.0320,.000,-.082),(.19,0,-1),(.034,.021,.019),(.0088,.0080,.0072,.0064))]
m=M(); bones=[((0,0,.02),(0,0,-.05))]; par=[-1]
m.add(cap((0,0,.05),(0,0,.0),.0215,.0235),SK)
for i,(o,d,L,R) in enumerate(F):
    o=V(o);d=V(d,float);d/=np.linalg.norm(d)
    if i: m.add(cap((o[0]*.45,0,-.012),o,.0170,.0128),SK,.022)
    else: m.add(cap((-.012,-.004,.0),o,.0180,.0165),SK,.024)
    p=o
    for j in range(3):
        q=p+d*L[j]; m.add(cap(p,q,R[j],R[j+1]),SK if j<2 else '#ea9f84',.010 if j==0 else .004)
        m.add(ell(p+V((0,R[j]*.28,0)),(R[j]*1.02,R[j]*.86,R[j]*1.02)),'#df8f78',.008)
        bones.append((tuple(p),tuple(q))); par.append(0 if j==0 else len(bones)-2); p=q
    up=V((0,1,0)) if i else V((-.45,.85,.25)); up=up-d*(up@d); up/=np.linalg.norm(up); sd=np.cross(d,up)
    c=p-d*R[3]*.35+up*R[3]*.62; Rm=np.stack([sd,up,d]); 
    def nail(P,c=c,Rm=Rm,r=R[3]):
        q=(P-c)@Rm.T/V((r*.78,r*.42,r*1.05)); k=(np.abs(q)**2.6).sum(-1)**(1/2.6); return (k-1)*r*.42
    m.add(nail,'#ffd9cf',.0)
m.add(ell((-.021,-.010,-.030),(.017,.013,.030)),SK,.016); m.add(ell((.024,-.009,-.034),(.012,.012,.032)),SK,.016)
v,f=mesh(m,(-.105,-.04,-.215),(.075,.04,.066),.00115,15000)
c=m.col(v)
B=bones
def seg(p,a,bb):
    a,bb=V(a),V(bb);ab=bb-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-t[:,None]*ab,axis=1)
D=np.stack([seg(v,*x) for x in B],1); D[:,0]=np.maximum(0,np.maximum(np.abs(v[:,0])-.034,0))+np.maximum(-(v[:,2]+.078),0)*1.2+.004
# palm wins behind knuckle line; keep fingers from leaking to neighbours
fi=np.array([-1]+[k//3 for k in range(15)]); best=np.stack([D[:,1+3*k:4+3*k].min(1) for k in range(5)],1).argmin(1)
W=1/(D+.0025)**5
for k in range(1,16): W[:,k]*=(best==fi[k])
isth=(best==0)&(v[:,2]>-.062)&(v[:,0]>-.03); W[isth,1:]*=.15
idx=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,idx,1); w/=w.sum(1,keepdims=True)
put('hand',v,f,c,dict(si=b(idx.astype('u1')),sw=b(np.round(w*255).astype('u1')),bones=[list(map(float,x[0])) for x in B],par=par))
v2,f2=fs.simplify(v.astype(np.float32),f.astype(np.uint32),1-2200/len(f)); put('handL',v2,f2,m.col(v2))
# ---------- people. face +z
def face(m,y,z,sk=SK,hair='#241c1a',style=0,x=0):
    m.add(ell((x,y,z),(.083,.112,.098)),sk,.02); m.add(cap((x,y-.10,z-.02),(x,y-.19,z-.03),.05),sk,.03)
    m.add(ell((x,y-.012,z+.098),(.014,.022,.018)),sk,.02)
    for s in(-1,1):
        m.add(ell((x+s*.034,y+.012,z+.086),(.012,.014,.010)),'#15110f',0); m.add(ell((x+s*.084,y,z-.005),(.014,.028,.02)),sk,.01)
        m.add(cap((x+s*.022,y+.040,z+.091),(x+s*.048,y+.042,z+.080),.0055),hair,0)
    m.add(cap((x-.02,y-.055,z+.086),(x+.02,y-.055,z+.086),.006),'#a8564c',0)
    if style!=9: m.add(ell((x,y+.040,z-.022),(.095,.098,.098)),hair,.01)
def person(name,top,shirt,pants,shoe,hair,style=0,H=1.0,faces=3400):
    m=M(); 
    m.add(ell((0,1.22,0),(.20,.27,.125)),top,.06); m.add(ell((0,.99,0),(.175,.17,.12)),top,.08)
    if style in(1,3): m.add(cap((0,1.0,0),(0,.66,0),.165,.215),top,.08)
    else: m.add(ell((0,.90,0),(.165,.12,.12)),top,.05)
    m.add(cap((-.17,1.37,0),(.17,1.37,0),.068),top,.08)
    m.add(cap((-.03,1.42,.08),(0,1.24,.128),.03),shirt,.0); m.add(cap((.03,1.42,.08),(0,1.24,.128),.03),shirt,.0)
    if style==0: m.add(cap((0,1.40,.115),(0,1.12,.142),.012,.022),'#a92c2c',0)
    # arms: right holds bag, left holds phone
    m.add(cap((-.215,1.35,0),(-.265,1.09,-.03),.056,.047),top,.03); m.add(cap((-.265,1.09,-.03),(-.27,.84,.03),.045,.038),top,.02); m.add(ell((-.27,.79,.04),(.035,.05,.04)),SK,.01)
    m.add(cap((.215,1.35,0),(.27,1.10,.02),.056,.047),top,.03); m.add(cap((.27,1.10,.02),(.13,1.17,.24),.045,.036),top,.02); m.add(ell((.10,1.19,.27),(.04,.036,.042)),SK,.01)
    m.add(box((.07,1.235,.30),(.037,.072,.006),.004,-.5),'#101418',0)
    if style in(0,1): m.add(box((-.27,.60,.03),(.05,.13,.19),.02),'#3b2a20' if style==0 else '#b98a5a',0); m.add(cap((-.27,.77,-.04),(-.27,.77,.10),.011),'#3b2a20',0)
    if style==2: m.add(box((0,1.17,-.20),(.15,.21,.085),.05),'#e0b400',.02)
    if style==1: 
        m.add(ell((0,1.47,.01),(.125,.062,.115)),'#c8402f',.02); m.add(cap((.05,1.45,.11),(.07,1.12,.155),.042,.036),'#c8402f',.02)
    face(m,1.63,.01,hair=hair,style=style)
    if style==1: m.add(cap((0,1.66,-.05),(0,1.42,-.075),.095,.075),hair,.03)
    v,f=mesh(m,(-.36,.40,-.32),(.36,1.80,.38),.0095,faces); put(name,v,f,m.col(v))
    l=M(); l.add(cap((0,-.02,0),(0,-.45,.012),.088,.062),pants,.02); l.add(cap((0,-.45,.012),(0,-.82,0),.060,.050),pants,.02)
    l.add(cap((0,-.87,-.03),(0,-.885,.13),.042,.036),shoe,.012)
    v,f=mesh(l,(-.12,-.95,-.12),(.12,.10,.20),.0115,700); put(name+'L',v,f,l.col(v))
person('sala','#2b3346','#f2f2f0','#262d3e','#1a1512','#1d1816',0)
person('ol','#c9a77c','#f2f2f0','#2a2a30','#5a2a22','#4a2d20',1)
person('gaku','#23262e','#f2f2f0','#23262e','#e8e6e0','#15120f',2)
# grandma bent
m=M(); P='#7a5c86'
m.add(cap((0,.72,-.05),(0,1.05,.16),.17,.15),P,.06); m.add(cap((0,.72,-.05),(0,.36,-.04),.17,.20),'#4a4350',.06)
for s in(-1,1): m.add(cap((s*.17,1.05,.16),(s*.19,.88,.36),.055,.045),P,.03); m.add(cap((s*.19,.88,.36),(s*.17,.86,.52),.042,.034),P,.02); m.add(ell((s*.17,.86,.56),(.033,.033,.04)),SK,.01); m.add(cap((s*.08,.36,-.04),(s*.08,.05,-.02),.05,.04),'#d9c4b0',.02); m.add(cap((s*.08,.04,-.03),(s*.08,.035,.09),.04,.035),'#5a3a2a',.01)
face(m,1.27,.30,hair='#d8d4d2'); m.add(ell((0,1.36,.22),(.055,.055,.055)),'#d8d4d2',.01)
v,f=mesh(m,(-.32,-.02,-.32),(.32,1.45,.66),.0095,5600); put('baa',v,f,m.col(v))
# boss: pajama, seated in futon (upper body)
m=M(); G='#c9952e'
m.add(ell((0,.34,0),(.25,.34,.19)),G,.08); m.add(cap((-.2,.55,0),(.2,.55,0),.085),G,.08)
for s in(-1,1): m.add(cap((s*.26,.52,0),(s*.33,.26,.08),.068,.058),G,.03); m.add(cap((s*.33,.26,.08),(s*.18,.12,.28),.055,.045),G,.02); m.add(ell((s*.14,.10,.32),(.05,.04,.055)),SK,.01); m.add(cap((s*.05,.64,.10),(0,.48,.185),.028),'#e8c26a',0)
for y in(.42,.30,.18): m.add(ell((0,y,.20),(.016,.016,.012)),'#fff4d0',0)
face(m,.86,.02,hair='#3a3230',style=9); m.add(ell((-.088,.85,-.02),(.022,.05,.06)),'#3a3230',.01);m.add(ell((.088,.85,-.02),(.022,.05,.06)),'#3a3230',.01)
m.add(cap((-.03,.822,.108),(.03,.822,.108),.013,.013),'#3a3230',.004)
v,f=mesh(m,(-.45,-.02,-.26),(.45,1.02,.42),.0095,7000); put('boss',v,f,m.col(v))
# sleeper head (hero), lying: peek
m=M(); face(m,0,0,hair='#1b1614'); 
for i in range(14):
    a=i*2.4; m.add(cap((.05*np.cos(a),.08,.05*np.sin(a)-.02),(.13*np.cos(a),.135+.03*np.sin(i*7),.11*np.sin(a)-.03),.03,.006),'#1b1614',.02)
v,f=mesh(m,(-.17,-.2,-.18),(.17,.2,.14),.006,4200); put('neru',v,f,m.col(v))
# cat loaf
m=M(); C='#e09a4a'; Wt='#fff4e4'
m.add(ell((0,.14,-.06),(.115,.125,.19)),C,.04); m.add(ell((0,.12,.08),(.09,.10,.09)),Wt,.03); m.add(ell((0,.285,.13),(.082,.072,.075)),C,.03); m.add(ell((0,.262,.19),(.036,.028,.03)),Wt,.02)
for s in(-1,1):
    m.add(cap((s*.05,.33,.12),(s*.062,.385,.11),.03,.006),C,.01); m.add(ell((s*.034,.295,.197),(.012,.015,.008)),'#10100e',0); m.add(ell((s*.045,.03,.15),(.03,.03,.05)),Wt,.01); m.add(ell((s*.085,.07,-.12),(.05,.07,.09)),C,.02)
m.add(ell((0,.272,.219),(.008,.006,.006)),'#d06a60',0)
for z in(-.20,-.12,-.04): m.add(cap((-.05,.262-abs(z+.06)*.35,z),(.05,.262-abs(z+.06)*.35,z),.012),'#b5692a',.01)
for a in range(9): t=a/8*2.4; m.add(ell((.13+.03*np.sin(t),.035,-.22+.30*t/2.4),(.026,.026,.034)),C if a%2 else '#b5692a',.02)
v,f=mesh(m,(-.18,-.01,-.32),(.21,.41,.27),.006,4600); put('cat',v,f,m.col(v))
# tanuki statue
m=M(); C='#6b4630'
m.add(ell((0,.36,0),(.21,.27,.19)),C,.05); m.add(ell((0,.33,.075),(.165,.20,.135)),'#e9ddc6',.02); m.add(ell((0,.73,.02),(.165,.145,.145)),C,.05); m.add(ell((0,.685,.12),(.085,.06,.075)),'#c9a27e',.03); m.add(ell((0,.715,.19),(.024,.018,.016)),'#17110e',0)
for s in(-1,1):
    m.add(ell((s*.068,.77,.115),(.052,.055,.04)),'#2a1a12',.01); m.add(ell((s*.064,.772,.152),(.022,.025,.014)),'#fffdf5',0); m.add(ell((s*.062,.770,.164),(.011,.013,.008)),'#0c0a09',0)
    m.add(ell((s*.13,.855,-.0),(.045,.05,.03)),C,.02); m.add(ell((s*.12,.06,.08),(.085,.06,.12)),C,.03)
m.add(cap((.19,.50,.05),(.25,.30,.13),.055,.045),C,.03); m.add(ell((.26,.22,.17),(.06,.08,.06)),'#e6e0d2',0); m.add(cap((.26,.28,.17),(.26,.34,.17),.022),'#e6e0d2',.01)
m.add(cap((-.19,.50,.05),(-.23,.32,.15),.055,.045),C,.03); m.add(box((-.23,.27,.20),(.05,.075,.012),.006),'#b98a5a',0)
def hat(p): 
    y=p[...,1]-.86; r=np.hypot(p[...,0],p[...,2]-.0); return np.maximum(np.abs(y+r*.55-.115)-.014, r-.27)*.8
m.add(hat,'#c79a4b',0)
v,f=mesh(m,(-.32,-.01,-.30),(.36,1.02,.32),.008,6500); put('tanuki',v,f,m.col(v))
# trash bag
m=M(); m.add(ell((0,.27,0),(.27,.28,.24)),'#dfe6e8',.05); m.add(cap((0,.50,0),(.01,.60,0),.05,.03),'#dfe6e8',.06); m.add(cap((-.03,.62,0),(-.09,.70,.01),.02,.035),'#dfe6e8',.03); m.add(cap((.03,.62,0),(.09,.69,-.01),.02,.035),'#dfe6e8',.03)
def dp(p): 
    x,y,z=p[...,0],p[...,1],p[...,2]; a=np.arctan2(z,x); return .012*np.sin(a*9+y*7)*np.clip(y*2.4,0,1.3)+.010*np.sin(x*31+z*17)*np.sin(y*24+x*9)
v,f=mesh(m,(-.34,-.03,-.30),(.34,.78,.30),.0115,2600,dp); put('gomi',v,f,m.col(v)*(.86+.14*np.sin(v[:,:1]*40+v[:,1:2]*30)))
# daikon
m=M(); m.add(cap((0,0,0),(0,.36,0),.02,.062),'#f7f5ec',.02); m.add(ell((0,.38,0),(.062,.05,.062)),'#b9cf86',.03)
for i in range(7):
    a=i*.9; m.add(cap((0,.41,0),(.10*np.cos(a),.62+.04*(i%3),.10*np.sin(a)),.012,.03),'#3f8a34',.01)
v,f=mesh(m,(-.17,-.04,-.17),(.17,.76,.17),.0085,1500); put('daikon',v,f,m.col(v))
open('src/futon-meshes.js','w').write('// SDFから作った形。tools/futon-shapes.pyで生成\nexport default '+json.dumps(OUT,separators=(',',':')))
