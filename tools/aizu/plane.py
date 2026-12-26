from geo import *
L=56.;R=2.9;CZ=5.15
def fus(s):
    s=np.asarray(s,float);t=np.clip(s/9.5,0,1);top=-.7+3.6*(1-(1-t)**2.15)**.66
    cp=ss(1.6,3.6,s)*(1-ss(3.6,8,s));top-=.0*cp
    t=np.clip(s/7.5,0,1);bot=-.7-2.2*(1-(1-t)**2.2)**.55
    t=np.clip(s/8.6,0,1);w=2.9*(1-(1-t)**2.2)**.56
    q=np.clip((s-37)/19,0,1);bot=bot+q**1.55*4.1;top=top-q**2.2*.75;w=w*(1-q**1.75*.93)
    return top,bot,w
def fuselage():
    M=Mesh();s=np.concatenate([[0,.015,.05,.12,.22,.36,.55],np.linspace(.8,10,38),np.linspace(10.7,37,38),np.linspace(37.7,55.6,30),[55.8,55.92,56]]);n=72
    top,bot,w=fus(s);k=np.ones_like(s);k[-3:]=[.8,.5,.05];mid=(top+bot)/2;h=(top-bot)/2*k;w=w*k
    th=np.linspace(0,2*pi,n+1);v=np.stack([np.repeat(26-s,n+1),(w[:,None]*np.sin(th)).ravel(),(mid[:,None]+h[:,None]*np.cos(th)).ravel()+CZ],1)
    uv=np.stack([np.repeat(s/L,n+1),np.tile(th/2/pi,len(s))],1);M.add(v,grid(len(s),n+1,flip=True),uv,'#e6e6e4',.3,0,1);return M
def surf(M,root,tip,cr,ct,tr,tt,nz=40,uvr=(0,0,1,1),vert=False,kink=None,bend=None,camber=.015,pw=1,twist=(0,0)):
    """翼。root/tip=(前縁x, y, z)。テクスチャは上下で上半分・下半分"""
    r=np.linspace(0,1,nz)**pw;xs,u,l=naca(1,24,0);c4=.0
    for up in(1,0):
        V=[];UV=[]
        for q in r:
            le=np.array(root)*(1-q)+np.array(tip)*q;c=cr*(1-q)+ct*q
            if kink and q<kink[0]:c=kink[1]*(1-q/kink[0])+(cr*(1-kink[0])+ct*kink[0])*q/kink[0]
            th=tr*(1-q)+tt*q;z=(u if up else l)*th+camber*4*xs*(1-xs);a=twist[0]*(1-q)+twist[1]*q
            X=-xs*c;Z=z*c+X*0-xs*c*sin(a)*0;Z=Z+(xs-.3)*c*(-sin(a))
            b=bend(q) if bend else 0
            for x,y in zip(X,Z):V.append(le+(np.array([x,y,0]) if vert else np.array([x,0,y+b])))
            UV+=[(uvr[0]+(uvr[2]-uvr[0])*xx,uvr[1]+(uvr[3]-uvr[1])*q) for xx in xs]
        UV=np.array(UV);UV[:,0]=UV[:,0]*.5+(0 if up else .5)
        f=(not up) if not vert else up
        M.add(V,grid(nz,24,flip=bool(f)),UV,'#a9adb0',.42,.0,2)
    # 翼端のふた
    c=ct;tipv=np.array(V[-24:]);
    le=np.array(tip);th=tt;A=[];b=bend(1) if bend else 0
    for x,y1,y2 in zip(xs,u,l):
        for y,o in((y1,0),(y1*.6,.05),(y2*.6,.05),(y2,0)):
            z=(y*th+camber*4*x*(1-x))*c;A.append(le+(np.array([-x*c,z,o]) if vert else np.array([-x*c,o,z+b])))
    M.add(A,grid(24,4,flip=bool(vert)),None,'#b9bcbe',.4,.1)
def wingpos(q): # 主翼の前縁・弦
    rt=np.array([9.2,2.2,-1.55+CZ]);tp=np.array([-9.6,27.6,-1.55+CZ+2.5]);p=rt*(1-q)+tp*q
    c=8.6*(1-q)+2.1*q
    if q<.36:c=12.2*(1-q/.36)+(8.6*(1-.36)+2.1*.36)*q/.36
    return p,c
def wheel(M,p,r=.6,w=.42,m=None,lo=0):
    m=(m if m is not None else np.eye(4))@Tm(p)
    h=w/2;pr=[(-h*.72,r*.56),(-h*.9,r*.6),(-h,r*.72),(-h*.97,r*.86),(-h*.8,r*.95),(-h*.6,r*.985)]
    for g in(() if lo else (-.38,-.13,.13,.38)):pr+=[(h*(g-.05),r),(h*(g-.045),r*.972),(h*(g+.045),r*.972),(h*(g+.05),r)]
    pr+=[(-a,b) for a,b in pr[:6][::-1]];rev(M,pr,24 if lo else 40,'y',m,col='#17181a',rough=.86)
    for s in(1,-1):
        mm=m@np.diag([1,s,1,1.]);rev(M,sharp([(h*.35,r*.02),(h*.35,r*.16),(h*.05,r*.2),(h*.05,r*.44),(h*.55,r*.5),(h*.72,r*.565)][::-1],.01),20 if lo else 40,'y',mm,col='#9a9fa1' if lo else '#b9bcbd',rough=.42,metal=.4)
        for i in range(5 if lo else 9):
            a=i/(5 if lo else 9)*2*pi;box(M,(cos(a)*r*.33,h*.08,sin(a)*r*.33),(.09,.04,.09),.012,mm,col='#8d9193',rough=.5,metal=.6)
def gear():
    M=Mesh();ch=dict(col='#d9dbdc',rough=.16,metal=1);wt=dict(col='#c9cccc',rough=.45);dk=dict(col='#3a3d40',rough=.6)
    # 主脚（4輪）
    for sd in(1,-1):
        m=Tm((-3.0,4.6*sd,0))@np.diag([1,sd,1,1.])
        for x in(.74,-.74):
            for y in(.56,-.56):wheel(M,(x,y,.6),.6,.44,m)
            tube(M,[(x,-.78,.6),(x,0,.6),(x,.78,.6)],.085,14,m=m,**dk)
            for y in(.27,-.27):rev(M,sharp([(-.09,.02),(-.09,.27),(.09,.27),(.09,.02)],.02),24,'y',m@Tm((x,y,.6)),col='#54575a',rough=.7,metal=.3)
        tube(M,[(.85,0,.6),(.3,0,.66),(0,0,.7),(-.3,0,.66),(-.85,0,.6)],[.1,.12,.17,.12,.1],16,m=m,**wt)
        cyl(M,(0,0,.65),(0,0,1.75),.125,24,m=m,**ch);rev(M,sharp([(1.6,.1),(1.6,.215),(1.78,.235),(1.9,.205),(3.0,.205),(3.05,.25),(3.3,.25),(3.3,.1)],.02),28,'z',m,**wt)
        cyl(M,(0,-.05,3.0),(.1,-1.75,3.75),.09,14,m=m,**wt);cyl(M,(.1,0,2.9),(1.9,-.2,3.8),.085,14,m=m,**wt);cyl(M,(-.1,0,2.6),(-1.3,-.4,3.8),.06,12,m=m,**wt)
        for z0,z1,z2 in((1.75,1.25,.82),):  # トルクリンク
            box(M,(-.36,0,1.5),(.46,.16,.07),.02,m@Tm((0,0,0)),**wt);tube(M,[(-.16,0,1.85),(-.38,0,1.55),(-.58,0,1.3)],[.07,.05,.05],10,m=m,**wt);tube(M,[(-.58,0,1.3),(-.38,0,1.05),(-.16,0,.8)],[.05,.05,.07],10,m=m,**wt)
        for k,(o,r) in enumerate(((.23,.014),(.27,.011),(.2,.017))): # 油圧の管
            tube(M,[(o*.6,.12+k*.03,3.3),(o,.1+k*.03,2.6),(o*.95,.1,1.9),(o*1.2,.14,1.4),(o*1.1,.12,1.0),(.4,.15,.75)],r,8,m=m,col='#1d1e20' if k<2 else '#a7552b',rough=.45)
        box(M,(-.05,.42,2.45),(1.25,.05,1.75),.02,m@Tm(rx=.06),div=(3,1,4),col='#dfe0de',rough=.35)
    # 前脚
    m=Tm((20.2,0,0))
    for y in(.3,-.3):wheel(M,(0,y,.5),.5,.32,m)
    tube(M,[(0,-.4,.5),(0,0,.5),(0,.4,.5)],.07,12,m=m,**dk);cyl(M,(0,0,.5),(-.05,0,1.5),.085,20,m=m,**ch);rev(M,sharp([(1.35,.06),(1.35,.15),(1.55,.17),(1.65,.14),(2.6,.14),(2.6,.05)],.02),24,'z',m@Tm((-.05,0,0)),**wt)
    cyl(M,(-.05,0,2.2),(1.6,0,2.9),.06,12,m=m,**wt);tube(M,[(-.16,0,1.5),(-.42,0,1.15),(-.14,0,.72)],.04,10,m=m,**wt)
    for y in(.2,-.2):
        rev(M,sharp([(0,.02),(.02,.1),(-.1,.09),(-.16,.03)][::-1],.01),20,'x',m@Tm((.18,y,1.9)),col='#d8dadb',rough=.2,metal=.9);rev(M,[(.022,.09),(.035,.05),(.04,.001)],20,'x',m@Tm((.18,y,1.9)),col='#f4f4ee',rough=.06)
        box(M,(.55,y*2.6,2.42),(2.3,.04,.62),.015,m,div=(4,1,2),col='#e2e2e0',rough=.35)
    tube(M,[(.12,.1,2.4),(.16,.12,1.7),(.2,.1,1.1),(.1,.1,.7)],.012,8,m=m,col='#1d1e20',rough=.4)
    return M
def engine():
    M=Mesh();m=np.eye(4) # 前が+x。中心原点
    out=[(-3.0,1.08),(-2.7,1.2),(-2.0,1.38),(-1.2,1.5),(-.3,1.57),(.6,1.58),(1.3,1.53),(1.75,1.45)]
    rev(M,out,72,'x',col='#e4e4e2',rough=.26)
    lip=[(1.75,1.45),(1.9,1.41),(2.0,1.36),(2.06,1.3),(2.07,1.25),(2.04,1.2),(1.95,1.165),(1.8,1.14)];rev(M,lip,72,'x',col='#e3e5e7',rough=.13,metal=1)
    rev(M,[(1.8,1.14),(1.4,1.13),(.9,1.17),(.55,1.19)],72,'x',col='#9fa3a6',rough=.5);rev(M,[(-3.0,1.08),(-2.99,1.05),(-2.6,1.12),(-1.6,1.2)][::1],64,'x',col='#5d6062',rough=.6,metal=.3)
    rev(M,[(-1.6,1.2),(-1.6,.5)],48,'x',col='#0d0e10',rough=.9);rev(M,[(-1.6,.78),(-2.6,.76),(-3.3,.62),(-3.75,.5)][::-1],56,'x',col='#8b8279',rough=.38,metal=.9)
    rev(M,[(-3.75,.5),(-3.74,.47),(-3.2,.5)],48,'x',col='#3b3632',rough=.6,metal=.6);rev(M,[(-4.35,.005),(-4.2,.1),(-3.8,.24),(-3.2,.34)],40,'x',col='#6f655c',rough=.42,metal=.9)
    rev(M,[(-3.2,.34),(-3.2,.5)],40,'x',col='#0c0c0c',rough=.9);rev(M,[(.35,.3),(.35,1.19)][::-1],64,'x',col='#0b0c0e',rough=.9)
    sp=[(.55,.4),(.75,.38),(.95,.3),(1.12,.18),(1.2,.07),(1.215,.002)];rev(M,sp,48,'x',col='#26282b',rough=.35)
    for i in range(24):  # ファンの羽根
        V=[];n=9
        for j in range(n):
            r=.36+(1.165-.36)*j/(n-1);tw=radians(28+38*j/(n-1));c=.34+.1*sin(j/(n-1)*pi);sw=.1*(j/(n-1))**2
            for t in(-.5,-.2,.15,.5):
                a=i/24*2*pi+(t*c*sin(tw)+sw)/r;V.append((.56+.0-t*c*cos(tw)*.9+.03*(1-4*t*t),r*cos(a),r*sin(a)))
        for fl in(0,1):M.add(V,grid(n,4,flip=bool(fl)),col='#5b6066',rough=.3,metal=.85)
    t=np.linspace(0,2.1*pi,26);V=[];  # 渦巻き
    for a in t:
        q=a/t[-1];x=.62+q*.55;r=np.interp(x,[p[0] for p in sp],[p[1] for p in sp])+.004
        for d in(0,.05):xx=x+d*.6;V.append((xx+.003,np.interp(xx,[p[0] for p in sp],[p[1] for p in sp])*cos(a)*1.012,np.interp(xx,[p[0] for p in sp],[p[1] for p in sp])*sin(a)*1.012))
    for fl in(0,1):M.add(V,grid(26,2,flip=bool(fl)),col='#f0f0ee',rough=.4)
    for s in(1,-1): box(M,(.2,s*1.62,.35),(1.1,.04,.34),.018,Tm(rx=-s*.22),col='#dcdcda',rough=.35) # 整流板
    return M
def plane():
    M=fuselage();bend=lambda q:1.1*q*q
    W=Mesh();surf(W,(9.2,2.2,-1.55+CZ),(-9.6,27.6,-1.55+CZ+2.5),8.6,2.1,.13,.095,54,kink=(.36,12.2),bend=bend,twist=(.05,-.01))
    p=np.array([-9.6,27.6,-1.55+CZ+3.6]) # ウイングレット
    V=[];UV=[];xs,u,l=naca(1,18,0)
    for q in np.linspace(0,1,14):
        a=min(1,q*2.2)*radians(74);y=.75*sin(min(1,q*2.2)*pi/2)+max(0,q-.45)*1.1;z=.0+(.72*(1-cos(min(1,q*2.2)*pi/2)))+max(0,q-.45)*3.5;c=2.1-1.35*q;x0=-1.9*q**1.3
        for up in(1,-1):
            for x,h in zip(xs,(u if up>0 else l)):V.append(p+np.array([x0-x*c,y-h*.09*c*sin(a),z+h*.09*c*cos(a)+.06*x*(1-x)*c*(1-q)]))
    V=np.array(V).reshape(14,2,18,3)
    W.add(V[:,0].reshape(-1,3),grid(14,18),col='#d8561c',rough=.3);W.add(V[:,1].reshape(-1,3),grid(14,18,flip=True),col='#e4e4e2',rough=.3)
    for q,ln,r in((.2,4.2,.3),(.36,3.9,.27),(.52,3.5,.23),(.68,3.0,.19)): # フラップの覆い
        pp,c=wingpos(q);z=pp[2]+1.1*q*q;pr=[(x*ln,r*max(0,1-abs(2*(x+.05)-0)**2.4)**.6) for x in np.linspace(-.55,.45,20)];m=Tm((pp[0]-c*.93,pp[1],z-.36-.1*(1-q)),ry=-.04)@np.diag([1,.75,1.25,1]);rev(W,pr,18,'x',m,col='#b4b8ba',rough=.4)
    E_=engine();pe,c=wingpos(.29);W.merge(E_,Tm((pe[0]+1.9,pe[1],2.32),rz=-.02))
    # パイロン
    V=[];
    for t in np.linspace(0,1,14):
        x=pe[0]+2.6-t*8.2;zt=np.interp(t,[0,.25,.42,1],[3.9,4.05,pe[2]+.25,pe[2]-.25]);zb=np.interp(t,[0,.3,.7,1],[3.8,3.3,2.95,pe[2]-.35]);w=.23*sin(pi*min(1,t*1.6+.02)/1.6*1.0)**.6+.01 if t<.95 else .03
        for y,z in((0,zt),(w,zt-.05),(w,zb),(-w,zb),(-w,zt-.05),(0,zt)):V.append((x,pe[1]+y,z))
    W.add(V,grid(14,6,flip=True),col='#dededc',rough=.32)
    T_=[];surf(W,(-19.6,.5,CZ+1.35),(-25.6,10.0,CZ+2.15),6.0,2.0,.10,.08,30,uvr=(0,0,1,.45))
    M.merge(W);M.merge(W,MIR)
    F_=Mesh();surf(F_,(-14.6,0,CZ+2.2),(-24.6,0,CZ+12.4),9.3,3.3,.10,.09,40,vert=True,camber=0);V,N,UV,MM,TT,FF=F_.get();TT[TT==2]=3;UV[:,0]=(UV[:,0]%.5)*2;F_.V,F_.N,F_.UV,F_.M,F_.T,F_.F=[V],[N],[UV],[MM],[TT],[FF];F_.n=len(V);M.merge(F_)
    # 腹のふくらみ
    n=40;V=[]
    for x in np.linspace(0,1,44):
        k=max(0,1-abs(2*x-1)**2.4)**1.15
        for a in np.linspace(0,pi,n):V.append((11.6-x*22.5,cos(a)*(1.5+1.7*k),CZ-1.0-sin(a)**.75*(1.0+1.32*k)))
    M.add(V,grid(44,n,flip=True),col='#d3d5d5',rough=.36)
    M.merge(gear())
    for x,s in((12,1),(-6,1),(6,-1)): # 機体の上と下のアンテナ
        V=[];z=CZ+2.88 if s>0 else CZ-3.1
        for q in(0,.5,1):
            for t in np.linspace(0,1,9):V.append((x-.5*q-(1-.55*q)*.55*t,.035*sin(pi*t**.7)*(1-.5*q),z+s*.38*q))
        for f in(0,1):
            VV=np.array(V);VV[:,1]*=1 if f else -1;M.add(VV,grid(3,9,flip=(f==1)==(s>0)),col='#cfd1d1',rough=.4)
    for y in(1,-1):  # ピトー管
        tube(M,[(23.4,y*1.72,CZ-.72),(23.45,y*1.86,CZ-.74),(23.75,y*1.88,CZ-.74)],.022,8,col='#6b6e70',rough=.35,metal=.9)
    return M
