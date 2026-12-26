from plane import *
wh='#e8e8e5';dk='#26282b';gr='#8c9196';ye='#e2a30f'
def text4(M,a,b,c,d,uv,**k):M.add([a,b,c,d],[[0,1,2,3]],[(uv[0],uv[3]),(uv[2],uv[3]),(uv[2],uv[1]),(uv[0],uv[1])],tex=4,rough=.5,**k)
def axle(M,m,xs,w,r=.5):
    for x in xs:
        for y in(w,-w):wheel(M,(x,y,r),r,.32,m,1)
        cyl(M,(x,-w,r),(x,w,r),.07,10,m=m,col=dk,rough=.7)
def cab(M,m,col=wh,x=0,l=1.9,w=2.3,z=.75,h=1.75):
    box(M,(x,0,z+h*.28),(l,w,h*.56),.09,m,div=(3,3,2),col=col,rough=.28)
    # 上は少し細く、窓は黒いガラス
    def fr(o,c,r,a,b):
        z0,z1=z+h*.5,z+h;V=[];
        for zz,xf,xb,ww in((z0,x+l/2-.04+o,x-l/2+.04-o,w/2-.05+o),(z1,x+l/2-.42+o*.8,x-l/2+.10-o,w/2-.2+o)):
            zz2=z0+(zz-z0);V+=[(xf,ww,zz2),(xb,ww,zz2),(xb,-ww,zz2),(xf,-ww,zz2)]
        V=np.array(V)
        for i in range(4):
            j=(i+1)%4;q=[V[j],V[i],V[i+4],V[j+4]];q=np.array(q);cx=q.mean(0);
            lo=q[0]*(1-a)+q[3]*a,q[1]*(1-a)+q[2]*a;hi=q[0]*(1-b)+q[3]*b,q[1]*(1-b)+q[2]*b;q=np.array([lo[0],lo[1],hi[1],hi[0]])
            if o>0:q=q.mean(0)+(q-q.mean(0))*np.array([.86,.86,1])
            M.add(q,[[0,1,2,3]],m=m,col=c,rough=r,out=(x,0,z+h*.7))
        return V
    V=fr(0,col,.3,0,1);fr(.012,'#0a0d10',.05,.12,.9);t=V[4:]+np.array([0,0,0]);box(M,(x-.16,0,z+h+.0),(l-.5,w-.36,.09),.04,m,col=col,rough=.3)
    box(M,(x+l/2,0,z+.12),(.14,w-.05,.22),.04,m,col=dk,rough=.6)
    for y in(w*.36,-w*.36):box(M,(x+l/2+.02,y,z+.42),(.06,.36,.2),.03,m,col='#e9ecec',rough=.08,metal=.3)
    for y in(w*.5+.13,-w*.5-.13):box(M,(x+l*.36,y,z+1.12),(.08,.2,.34),.03,m,col=dk,rough=.4)
    rev(M,sharp([(0,.01),(0,.09),(.13,.08),(.16,.01)],.02),16,'z',m@Tm((x-.2,0,z+h+.04)),col='#e06a10',rough=.15)
def fuel(M,m):
    axle(M,m,(3.6,-1.4,-2.6),1.0,.52);box(M,(0,0,.86),(9.4,.9,.24),.03,m,div=(6,1,1),col=dk,rough=.7);cab(M,m,x=3.9,w=2.45)
    L_=3.35;pr=[(-L_,.02),(-L_,.7),(-L_+.09,1.0),(-L_+.25,1.13),(L_-.25,1.13),(L_-.09,1.0),(L_,.7),(L_,.02)];pr=pr[:4]+[(x,1.13) for x in np.linspace(-L_+.5,L_-.5,10)]+pr[4:];rev(M,pr,44,'x',m@Tm((-.95,0,2.2)),col=wh,rough=.22)
    for x in(-2.9,-.95,1.0):rev(M,sharp([(-.05,1.12),(-.05,1.16),(.05,1.16),(.05,1.12)],.01),44,'x',m@Tm((x,0,2.2)),col=gr,rough=.3,metal=.9)
    for y in(1.135,-1.135):
        rev(M,[(x,1.142) for x in np.linspace(-2.7,.8,8)],6,'x',m@Tm((-.95,0,2.2))) if 0 else None
        box(M,(-.95,y*.99,2.2),(5.3,.03,.5),.012,m,div=(6,1,1),col='#d4500f',rough=.3);box(M,(-1.0,y,1.05),(3.2,.5,.6),.03,m,div=(4,1,1),col=wh,rough=.4)
    for i in range(7):cyl(M,(-4.42,-.22,.8+i*.36),(-4.42,.22,.8+i*.36),.018,8,m=m,col=gr,rough=.4,metal=.8)
    for y in(.22,-.22):cyl(M,(-4.42,y,.6),(-4.42,y,3.4),.022,8,m=m,col=gr,rough=.4,metal=.8)
    box(M,(-.95,0,3.36),(6,.7,.05),.01,m,div=(5,1,1),col=gr,rough=.6,metal=.5)
def stairs(M,m):
    axle(M,m,(3.4,-1.6),.95,.42);box(M,(.4,0,.72),(7.6,2.0,.28),.04,m,div=(6,2,1),col=wh,rough=.4);cab(M,m,x=3.4,w=2.1,z=.6,h=1.6,l=1.6)
    a=np.array([-4.2,0,.75]);b=np.array([4.9,0,4.55]);n=22
    for i in range(n):p=a+(b-a)*(i+.5)/n;box(M,p,(.40,1.5,.04),.008,m,col=gr,rough=.6,metal=.5);box(M,p+[.2,0,-.09],(.02,1.5,.17),.005,m,col='#6d7276',rough=.6)
    for y in(.82,-.82):
        an=-atan2(b[2]-a[2],b[0]-a[0]);c=(a+b)/2;ln=np.linalg.norm(b-a);box(M,(0,0,0),(ln,.07,.42),.015,m@Tm(c+[0,y,-.05],ry=an),div=(10,1,1),col=wh,rough=.38);box(M,(0,0,0),(ln,.03,.72),.01,m@Tm(c+[0,y,.72],ry=an),div=(10,1,2),col='#c9d2d6',rough=.12);tube(M,[a+[0,y,1.12],c+[0,y,1.12],b+[0,y,1.12],b+[1.6,y,1.12]],.03,10,m=m,col='#d4500f',rough=.35)
        box(M,(5.7,y,5.05),(1.6,.04,1.0),.01,m,div=(2,1,2),col=wh,rough=.4)
        for x,z in((.2,2.4),(3.9,4.1),(5.5,4.4)):cyl(M,(x,y,.75),(x,y,z),.05,10,m=m,col=gr,rough=.45,metal=.6)
    box(M,(5.75,0,4.52),(1.8,1.7,.1),.02,m,div=(2,2,1),col=gr,rough=.6,metal=.4)
def loader(M,m):
    axle(M,m,(1.6,-1.6),.8,.38);box(M,(0,0,.62),(4.4,1.7,.42),.06,m,div=(4,2,1),col=ye,rough=.4);a=np.array([-3.9,-.35,.7]);b=np.array([4.1,-.35,2.75]);an=-atan2(b[2]-a[2],b[0]-a[0]);c=(a+b)/2;ln=np.linalg.norm(b-a)
    box(M,(0,0,0),(ln,1.0,.2),.03,m@Tm(c,ry=an),div=(10,2,1),col=ye,rough=.42);box(M,(0,0,.115),(ln-.1,.78,.03),.01,m@Tm(c,ry=an),div=(10,1,1),col='#1b1c1e',rough=.85)
    for y in(.5,-.5):box(M,(0,y,.2),(ln*.96,.03,.12),.01,m@Tm(c,ry=an),div=(8,1,1),col=gr,rough=.4,metal=.7)
    for t,c2 in((-.3,'#2f4a6d'),(-.05,'#7b2320'),(.2,'#24262a')):box(M,(ln*t,0,.38),(.7,.45,.42),.07,m@Tm(c,ry=an),col=c2,rough=.5);box(M,(ln*t,0,.61),(.2,.05,.05),.02,m@Tm(c,ry=an),col=dk)
    box(M,(.4,.55,1.05),(.6,.5,.12),.05,m,col=dk,rough=.7);box(M,(.1,.55,1.35),(.12,.5,.55),.05,m,col=dk,rough=.7);cyl(M,(1.05,.55,.8),(.85,.55,1.35),.03,8,m=m,col=dk)
def uld(M,m,full=True):
    axle(M,m,(1.1,-1.1),.8,.2);box(M,(0,0,.46),(3.3,1.9,.12),.02,m,div=(3,2,1),col=ye,rough=.5);cyl(M,(1.6,0,.42),(2.5,0,.36),.035,8,m=m,col=dk,rough=.6)
    for x in np.linspace(-1.5,1.5,9):cyl(M,(x,-.85,.54),(x,.85,.54),.03,8,m=m,col=gr,rough=.35,metal=.9)
    if full:
        V=[];pr=[(-.78,.58),(.78,.58),(1.18,1.05),(1.18,2.2),(-.78,2.2)]
        for x in np.linspace(-1.52,1.52,5):V+=[(x,y,z) for y,z in pr+pr[:1]]
        al=dict(col='#c4c8ca',rough=.38,metal=.35);
        V=np.array(V).reshape(5,6,3)
        for i in range(5):q=V[:,[i,i+1]].reshape(-1,3);M.add(q,grid(5,2,flip=True),m=m,out=(0,.2,1.4),**al)
        for s in(0,-1):M.add(V[s][:5],[[2,1,0],[3,2,0],[4,3,0]] if not s else [[0,1,2],[0,2,3],[0,3,4]],m=m,out=(0,.2,1.4),**al)
        for x in(-1.52,-.5,.5,1.52):
            for i in range(5):cyl(M,V[0][i]*[0,1,1]+[x,0,0],V[0][i+1]*[0,1,1]+[x,0,0],.028,6,m=m,col='#a4a9ac',rough=.4,metal=.9)
        for i in range(5):cyl(M,V[0][i],V[-1][i],.03,6,m=m,col='#a4a9ac',rough=.4,metal=.9)
        box(M,(0,-.8,1.45),(1.2,.02,.5),.005,m,col='#d4500f',rough=.5)
def tug(M,m):
    axle(M,m,(1.5,-1.5),1.0,.55);box(M,(0,0,.85),(5.0,2.3,.7),.1,m,div=(5,3,2),col=wh,rough=.32);cab(M,m,x=.9,w=1.9,z=.85,h=1.6,l=1.7);box(M,(2.6,0,.6),(.3,2.3,.4),.06,m,col=dk,rough=.7)
    for i in range(6):box(M,(2.66,-1.0+.4*i,.98),(.06,.2,.2),.005,m@Tm(rx=0),col=ye if i%2 else dk,rough=.5)
def cone(M,p):
    m=Tm((*p,0));box(M,(0,0,.02),(.42,.42,.04),.015,m,col='#1d1d1f',rough=.8);r=lambda z:.15-.125*z/.72
    for a,b,c in((.04,.26,'#d9480f'),(.26,.40,'#ecebe6'),(.40,.50,'#d9480f'),(.50,.60,'#ecebe6'),(.60,.72,'#d9480f')):rev(M,[(a,r(a)),(b,r(b))],20,'z',m,col=c,rough=.55)
    rev(M,[(.72,r(.72)),(.735,r(.72)*.7),(.735,.001)],20,'z',m,col='#d9480f',rough=.55)
def gpu(M,m):
    axle(M,m,(1.0,-1.0),.75,.32);box(M,(0,0,1.05),(2.9,1.5,1.2),.08,m,div=(3,2,2),col=wh,rough=.36);box(M,(-.6,-.76,1.1),(1.1,.02,.7),.005,m,col=dk,rough=.6);box(M,(.8,-.76,1.2),(.5,.02,.4),.005,m,col='#16191c',rough=.2);cyl(M,(-1.0,.3,1.6),(-1.0,.3,2.0),.07,12,m=m,col='#4b4440',rough=.5,metal=.8)
def mast(M,p):
    cyl(M,(*p,0),(*p,20),.2,16,col=gr,rough=.5,metal=.6);box(M,(p[0],p[1],20),(.5,4.2,.12),.02,col=gr,rough=.5)
    for y in np.linspace(-1.8,1.8,5):box(M,(p[0]+.3,p[1]+y,20.0),(.5,.5,.2),.04,Tm(),col='#d8dadb',rough=.3,metal=.5)
def hangar(M):
    X=-62;y0,y1=-34,62;H=19;wall=dict(col='#b7c0c4',rough=.42,metal=.1,tex=5)
    def quad(a,b,c,d,nu,nv,**k):
        a,b,c,d=map(np.array,(a,b,c,d));V=[(a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v for u in np.linspace(0,1,nu) for v in np.linspace(0,1,nv)];M.add(V,grid(nu,nv),**k)
    # 開いた戸口 y -20..36, 高さ15
    def face(ya,yb,za,zb,x=X,k=wall):quad((x,ya,za),(x,yb,za),(x,yb,zb),(x,ya,zb),max(2,int((yb-ya)/2)),max(2,int((zb-za)/1.5)),**k)
    face(y0,-22,0,H);face(40,y1,0,H);face(-22,40,14.5,H);dw=dict(col='#8f9ca3',rough=.45,metal=.1,tex=5)
    face(-22,-6,0,14.5,X-.9,dw);face(26,40,0,14.5,X-.9,dw)
    quad((X,y1,0),(X-55,y1,0),(X-55,y1,H),(X,y1,H),16,8,**wall);quad((X-55,y0,0),(X,y0,0),(X,y0,H),(X-55,y0,H),20,8,**wall)
    quad((X-55,y1,0),(X-55,y0,0),(X-55,y0,H),(X-55,y1,H),16,6,col='#6c7478',rough=.6);quad((X-54.8,y0,0),(X-54.8,y1,0),(X-54.8,y1,H),(X-54.8,y0,H),24,6,col='#7b8387',rough=.6)
    quad((X,y0,H),(X,y1,H),(X-55,y1,H),(X-55,y0,H),20,10,col='#8a9296',rough=.6);quad((X-55,y0,H-1),(X-55,y1,H-1),(X,y1,H-1),(X,y0,H-1),20,10,col='#8a9296',rough=.6)
    quad((X-55,y1-.2,0),(X,y1-.2,0),(X,y1-.2,H),(X-55,y1-.2,H),14,6,col='#7b8387',rough=.6);quad((X,y0+.2,0),(X-55,y0+.2,0),(X-55,y0+.2,H),(X,y0+.2,H),14,6,col='#7b8387',rough=.6)
    for y in np.linspace(-20,38,9):box(M,(X-28,y,H-2),(54,.25,1.2),.03,div=(10,1,1),col='#5d6569',rough=.6)
    box(M,(X+.15,(y0+y1)/2,H+.15),(.7,y1-y0+.6,.7),.05,div=(1,30,1),col='#d4500f',rough=.4);box(M,(X+.1,9,14.5),(.5,62.4,.5),.04,div=(1,20,1),col='#4e565a',rough=.5)
    box(M,(X+.08,9,16.8),(.18,14.6,3.4),.03,div=(1,4,1),col='#e9e8e3',rough=.5);text4(M,(X+.18,2,15.2),(X+.18,16,15.2),(X+.18,16,18.4),(X+.18,2,18.4),(0,0,1,.25))
    for y in(-28,50):box(M,(X+.03,y,1.1),(.1,1.1,2.2),.02,col='#4b5f74',rough=.4)
    for y in(-31,-25,-19,-3,29,47,53,59):cyl(M,(X+1.6,y,0),(X+1.6,y,.95),.09,12,col=ye,rough=.5)
def tower(M):
    x,y=-150,-95;cyl(M,(x,y,0),(x,y,30),3.0,28,col='#d6d3ca',rough=.7);rev(M,sharp([(29,2.9),(32,5),(32.2,5.2)],.05),28,'z',Tm((x,y,0)),col='#d6d3ca',rough=.7);rev(M,[(32.2,4.7),(35.2,5.4)],12,'z',Tm((x,y,0)),col='#17262b',rough=.06);rev(M,sharp([(35.2,5.8),(35.8,5.8),(36.2,.05)],.05),28,'z',Tm((x,y,0)),col='#d6d3ca',rough=.7);cyl(M,(x,y,36),(x,y,43),.1,8,col=gr)
    for i,(xx,yy,l,h) in enumerate(((-150,-60,40,9),(-190,-120,60,13),(-160,120,70,11))):box(M,(xx,yy,h/2),(22,l,h),.1,div=(4,10,3),col=['#c9c6bd','#a9b3b8','#c4bfb3'][i],rough=.7);[box(M,(xx+11.02,yy+q,h*.55),(.1,2.2,1.6),.02,col='#1a2429',rough=.08) for q in np.arange(-l/2+3,l/2-2,4)]
def props():
    M=Mesh();fuel(M,Tm((1.5,-19.5,0),rz=radians(174)));stairs(M,Tm((19.0,10.2,0),rz=radians(-90)));loader(M,Tm((11.6,-8.1,0),rz=radians(90)))
    for i,(x,y,r) in enumerate(((15.2,-14.6,.05),(19.4,-14.2,.12),(23.5,-13.4,.22))):uld(M,Tm((x,y,0),rz=r),i<2)
    tug(M,Tm((28.8,.3,0),rz=radians(3)));cyl(M,(20.7,0,.5),(26.0,.1,.62),.07,12,col=ye,rough=.45);gpu(M,Tm((23.5,5.2,0),rz=radians(20)))
    tube(M,[(22.2,4.7,.9),(21.7,4.0,.2),(21.3,3.0,.05),(20.9,1.7,.06),(20.6,.7,.5),(20.6,.4,1.6),(20.7,.35,2.5)],.04,10,col='#1a1b1d',rough=.6)
    for p in((27.4,-3.2),(27.6,3.4),(-9,-29.4),(-9,29.6),(8.6,-13.4),(8.2,-9.0),(9,9),(9,13.6),(-31,-3),(-31,3),(-14,-29.2),(33,-6),(34.5,-9.5),(37,-12.5)):cone(M,p)
    for x,y in((-3-1.5,4.05),(-3+1.5,4.05),(-3-1.5,-4.05),(-3+1.5,-4.05),(20.2+.62,-.3),(20.2-.62,.3)):box(M,(x,y,.09),(.2,.75,.18),.04,col=ye,rough=.6)
    hangar(M);tower(M);mast(M,(-55,-42));mast(M,(-55,33.5));mast(M,(-55,72));return M
def kotatsu():
    M=Mesh();n=160;hs=.56;rr_=lambda a,p:(abs(cos(a))**p+abs(sin(a))**p)**(-1/p);V=[];UV=[];prof=[(.0,.375,.80),(.3,.378,.80),(.70,.38,.9),(.93,.378,1),(1.0,.362,1),(1.055,.32,1),(1.09,.24,1),(1.14,.15,1),(1.22,.075,1),(1.36,.045,1),(1.55,.04,1),(1.63,.03,1),(1.645,.012,1),(1.63,.0,1)]
    for i in range(n+1):
        a=i/n*2*pi;L_=0;pv=None
        for k,(q,z,_) in enumerate(prof):
            e=np.interp(q,[0,1,1.6],[7,7,3.4]);fold=np.clip((q-1.02)/.35,0,1)*(.028*sin(a*13+1.2*sin(a*3))+.018*sin(a*29+2)+.02*sin(a*7+1));r=hs*(q+fold)*rr_(a,e);zz=z+np.clip((q-1.15)/.25,0,1)*np.clip((1.65-q)/.1,0,1)*(.018+.018*sin(a*21+1)+.012*sin(a*9));V.append((r*cos(a),r*sin(a),max(zz,.0)))
            UV.append((.25+.0+V[-1][0]*.5/1.9,.75+V[-1][1]*.5/1.9))
    V=np.array(V);UV=np.array(UV)
    M.add(V,grid(n+1,len(prof),flip=True),UV,'#a3231c',.92,0,4)
    box(M,(0,0,.405),(1.16,1.16,.042),.013,div=(6,6,1),col='#4a2a17',rough=.32);g=.565;q=[(-g,-g,.4265),(g,-g,.4265),(g,g,.4265),(-g,g,.4265)];xs=np.linspace(-g,g,10);T=[(x,y,.4268) for x in xs for y in xs];M.add(T,grid(10,10),[(.505+(x+g)/2/g*.49,.505+(y+g)/2/g*.49) for x,y,_ in T],'#6b3f22',.26,0,4)
    bk=dict(col='#8a5f31',rough=.75);m=Tm((.06,-.05,.427))
    rev(M,[(.004,.02),(.004,.13),(.03,.15),(.075,.17),(.08,.166),(.03,.14),(.012,.12),(.012,.001)],36,'z',m,**bk)
    for z,r in((.018,.143),(.036,.155),(.054,.163),(.074,.17)):tube(M,[(r*cos(a),r*sin(a),z) for a in np.linspace(0,2*pi,41)],.0075,8,m=m,**bk)
    for x,y,z,r in((.07,.03,.052,.043),(-.05,.065,.052,.042),(-.045,-.06,.052,.044),(.05,-.07,.052,.041),(0,0,.105,.044)):
        pr=[(-r*.8,.001)]+[(r*.82*sin(t),r*cos(t)) for t in np.linspace(-1.45,1.35,14)]+[(r*.77,.004)];rev(M,pr,22,'z',m@Tm((x,y,z),rx=x*4,ry=y*4),col='#ee7d0c',rough=.42);rev(M,[(0,.006),(.006,.004),(.007,.0005)],8,'z',m@Tm((x,y,z+r*.76)),col='#4d6b25',rough=.6)
    c=Tm((-.32,.26,.427));rev(M,[(0,.001),(0,.026),(.008,.028),(.03,.037),(.075,.041),(.077,.039),(.03,.034),(.058,.0375),(.058,.001)][:6]+[(.06,.0375)],28,'z',c,col='#e9e6da',rough=.15);rev(M,[(.0600,.0378),(.0601,.001)],28,'z',c,col='#6f7d22',rough=.05)
    return M
def car(): return None
