import cairocffi as C,numpy as np,cv2
from math import *
rng=np.random.default_rng(1)
W,H=4096,2048;K=2
def noise(h,w,cx,cy,o=4):
    a=np.zeros((h,w),np.float32);s=0
    for i in range(o):
        n=rng.random((max(2,int(cy*2**i)),max(2,int(cx*2**i)))).astype(np.float32);a+=cv2.resize(np.concatenate([n,n[:1]]),(w,h),interpolation=cv2.INTER_CUBIC)*.5**i;s+=.5**i
    return a/s
def hexc(h):return tuple(int(h[i:i+2],16)/255 for i in(1,3,5))
def surf_(w,h,c):
    s=C.ImageSurface(C.FORMAT_ARGB32,w,h);x=C.Context(s);x.set_source_rgb(*hexc(c));x.paint();return s,x
def arr(s):return np.frombuffer(s.get_data(),np.uint8).reshape(s.get_height(),s.get_width(),4)[...,:3].astype(np.float32)/255
def rr(x,a,b,w,h,r):
    x.new_path();x.arc(a+w-r,b+r,r,-pi/2,0);x.arc(a+w-r,b+h-r,r,0,pi/2);x.arc(a+r,b+h-r,r,pi/2,pi);x.arc(a+r,b+r,r,pi,1.5*pi);x.close_path()
def fuselage():
    s,x=surf_(W,H,'#ececea');r,q=surf_(W,H,'#4a4a4a')  # r=粗さ
    px=lambda m:m/56*W;py=lambda d:d/360*H
    # 腹は灰色
    x.set_source_rgb(*hexc('#b9bec1'));x.rectangle(0,py(118),W,py(124));x.fill()
    # 尾のだいだい色：左右対称
    for sg in(0,1):
        f=(lambda d:py(d)) if not sg else (lambda d:py(360-d))
        x.set_source_rgb(*hexc('#d4500f'));x.move_to(px(56.1),f(-1));x.line_to(px(39.5),f(-1));x.curve_to(px(41),f(40),px(39),f(80),px(31),f(118));x.line_to(px(25),f(140));x.curve_to(px(38),f(150),px(44),f(181),px(46),f(181));x.line_to(px(56.1),f(181));x.close_path();x.fill()
        x.set_source_rgb(*hexc('#f1a51e'));x.set_line_width(26);x.move_to(px(38.6),f(-1));x.curve_to(px(40.1),f(40),px(38.1),f(80),px(30.1),f(117));x.line_to(px(23.5),f(140));x.stroke()
        x.set_source_rgb(*hexc('#2a2d33'));x.set_line_width(5);x.move_to(0,f(118));x.line_to(px(30),f(118));x.stroke()
    for c,al in((x,.30),(q,.35)): # 外板の継ぎ目
        c.set_source_rgba(.12,.13,.15,al)
        for i in range(1,22):c.set_line_width(1.7);c.move_to(px(1.2+i*2.52),0);c.line_to(px(1.2+i*2.52),H);c.stroke()
        for d in(24,52,96,128,156):
            for dd in(d,360-d):c.set_line_width(1.5);c.move_to(px(4),py(dd));c.line_to(px(54),py(dd));c.stroke()
    x.set_source_rgba(.1,.1,.12,.16) # びょう
    for i in range(1,22):
        for y in range(0,H,9):
            for o in(-5,5):x.rectangle(px(1.2+i*2.52)+o,y,1.6,1.6)
    for d in(24,52,96,128,156):
        for dd in(d,360-d):
            for X in range(int(px(4)),int(px(54)),9):x.rectangle(X,py(dd)-5,1.6,1.6);x.rectangle(X,py(dd)+5,1.6,1.6)
    x.fill()
    doors=(6.6,17.6,33.5,46.2)
    for dd in(77,283):
        i=0;m=8.1
        while m<45.2:
            if all(abs(m-d)>1.05 for d in doors):
                w,h=.27,.40;X,Y=px(m-w/2),py(dd)-h*112/2;ww,hh=w*73.1,h*112.6
                x.set_source_rgb(*hexc('#8f9599'));rr(x,X-3.5,Y-4.5,ww+7,hh+9,11);x.fill();x.set_source_rgb(*hexc('#14181d'));rr(x,X,Y,ww,hh,8);x.fill()
                if rng.random()<.35:x.set_source_rgb(*hexc('#a9a69e'));rr(x,X+1,Y+1,ww-2,hh*(.3+rng.random()*.65),7);x.fill() # 日よけ
                q.set_source_rgb(.09,.09,.09);rr(q,X,Y,ww,hh,8);q.fill()
            m+=.533
        for d in doors:
            w,h=1.1,1.95;X,Y=px(d-w/2),py(dd)+(.62*112 if dd<180 else -.62*112)-h*112.6/2;x.set_source_rgba(.1,.11,.13,.75);x.set_line_width(2.6);rr(x,X,Y,w*73.1,h*112.6,16);x.stroke();x.set_source_rgba(.1,.11,.13,.28);x.set_line_width(2);rr(x,X-7,Y-9,w*73.1+14,h*112.6+18,22);x.stroke()
            x.set_source_rgb(*hexc('#14181d'));rr(x,px(d)-7,py(dd)-13,14,26,6);x.fill();x.set_source_rgba(.2,.2,.22,.8);rr(x,px(d)-14,py(dd)+(60 if dd<180 else -72),28,11,3);x.set_line_width(2);x.stroke()
    for d,w in((14.6,2.7),(36.5,2.6)): # 貨物扉（右）
        x.set_source_rgba(.1,.11,.13,.75);x.set_line_width(2.6);rr(x,px(d-w/2),py(222),px(w),py(28),14);x.stroke()
    # 操縦席の窓
    for sg in(0,1):
        f=(lambda d:py(d)) if not sg else (lambda d:py(360-d))
        for P in([(2.02,4),(2.98,3.2),(3.22,27),(2.36,40)],[(2.42,42.5),(3.27,29),(3.95,45),(3.35,60)],[(3.42,61),(4.02,46.5),(4.75,57),(4.55,66)]):
            for c,col,lw in((x,'#70767a',13),(x,'#0c1015',0),(q,'#0d0d0d',0)):
                c.move_to(px(P[0][0]),f(P[0][1]));[c.line_to(px(a),f(b)) for a,b in P[1:]];c.close_path();c.set_source_rgb(*hexc(col));c.set_line_join(C.LINE_JOIN_ROUND)
                if lw:c.set_line_width(lw);c.stroke_preserve()
                c.fill()
    # 文字
    def text(t,m,d,h,flip,col,font='Noto Sans CJK JP',al=1):
        x.save();x.translate(px(m),py(d))
        if flip:x.rotate(pi)
        x.scale(73.1/112.6,1);x.select_font_face(font,C.FONT_SLANT_NORMAL,C.FONT_WEIGHT_BOLD);x.set_font_size(h*112.6);x.set_source_rgba(*hexc(col),al);x.move_to(0,0);x.show_text(t);x.restore()
    text('こたつ航空',9.0,63,1.35,0,'#2a2d33');text('こたつ航空',19.6,297,1.35,1,'#2a2d33');text('KOTATSU AIR',18.6,63,.6,0,'#d4500f');text('KOTATSU AIR',26.4,297,.6,1,'#d4500f')
    text('JA 0K0T',40.6,101,.62,0,'#ececea');text('JA 0K0T',44.6,259,.62,1,'#ececea')
    for m,d,fl in((13,150,0),(21,146,0),(29.5,150,0),(14,212,1),(27,210,1)):text('NO STEP',m,d,.1,fl,'#7a1f12',al=.8)
    c=arr(s)[...,::-1].copy();ro=arr(r)[...,0].copy()
    # 汚れ：後ろへ流れるすじ、腹の油、日やけ
    th=np.linspace(0,360,H,endpoint=False)[:,None];bel=np.exp(-((th-180)/38)**2)
    st=noise(H,W,14,260,4);g=np.clip((st-.5)*3.2,0,1)*bel*.42+np.clip((noise(H,W,60,300,3)-.58)*3,0,1)*.07
    drip=np.zeros((H,W),np.float32)
    for i in range(420):
        X=int(rng.random()*W);D=rng.choice([24,52,96,128,156,77]);D=D if rng.random()<.5 else 360-D;l=int(rng.uniform(20,150));y=int(D/360*H);sg=1 if D<180 else -1;a=np.linspace(1,0,l)*rng.uniform(.05,.24);yy=np.clip(y+sg*np.arange(l),0,H-1)
        for k in range(int(rng.integers(1,4))):drip[yy,np.clip(X+k,0,W-1)]=np.maximum(drip[yy,np.clip(X+k,0,W-1)],a)
    g=np.clip(g+cv2.GaussianBlur(drip,(0,0),.9),0,1)[...,None];c=c*(1-g)+np.array([.16,.13,.10])*g;pn=np.zeros((H,W),np.float32);ed=[0]+[int((1.2+i*2.52)/56*W) for i in range(1,22)]+[W];rows=sorted([0]+[int(d/360*H) for d in(24,52,96,128,156,204,232,264,308,336)]+[H])
    for a,b in zip(ed,ed[1:]):
        for u,v in zip(rows,rows[1:]):pn[u:v,a:b]=rng.normal()
    c=np.clip(c*(1+.012*pn[...,None])*(1+(noise(H,W,20,10,4)-.5)[...,None]*.05),0,1);ro=np.clip(ro*(1+.10*pn)+g[...,0]*.6+(noise(H,W,60,60,4)-.5)*.14*(ro>.15),.04,1)
    return c,ro
def wing():
    W,H=2048,2048;s,x=surf_(W,H,'#a7acaf');h=W//2
    # 左半分=上面、右半分=下面。横=弦（前→後）、縦=付け根→先
    for o in(0,h):
        x.set_source_rgb(*hexc('#c9cdcf'));x.rectangle(o,0,h*.075,H);x.fill()
        x.set_source_rgb(*hexc('#b4b9bb'));x.rectangle(o+h*.70,0,h*.30,H*.74);x.fill();x.set_source_rgb(*hexc('#9ca2a5'));x.rectangle(o+h*.16,0,h*.44,H);x.fill()
        x.set_source_rgba(.08,.09,.1,.7);x.set_line_width(4)
        for a in(.075,.60 if o==0 else .16,.70):x.move_to(o+h*a,0);x.line_to(o+h*a,H*(.98 if a<.6 else .74));x.stroke()
        for b in(.30,.34,.74):x.move_to(o+h*.70,H*b);x.line_to(o+h,H*b);x.stroke()
        x.move_to(o+h*.75,H*.76);x.line_to(o+h*.75,H*.95);x.stroke();x.move_to(o+h*.75,H*.95);x.line_to(o+h,H*.95);x.stroke()
        x.set_line_width(2);x.set_source_rgba(.08,.09,.1,.33)
        for i in range(26):x.move_to(o,H*i/26+7);x.line_to(o+h*.7,H*i/26+7);x.stroke()
        for a in(.25,.34,.43,.52):x.move_to(o+h*a,0);x.line_to(o+h*a,H);x.stroke()
        for i in range(1,9):x.move_to(o,H*i/9);x.line_to(o+h*.075,H*i/9);x.stroke()
        x.set_source_rgba(.08,.09,.1,.22)
        for i in range(26):
            for X in range(0,int(h*.7),10):
                for d in(1,13):x.rectangle(o+X,H*i/26+d,2,2)
        x.fill()
    x.set_line_width(3)
    for i in range(18):x.save();x.translate(h+h*.38,H*(.06+.05*i));x.scale(1,.42);x.arc(0,0,44,0,2*pi);x.restore();x.set_source_rgba(.08,.09,.1,.55);x.stroke()
    x.set_source_rgba(.62,.13,.05,.85);x.set_line_width(5);x.rectangle(h*.18,H*.08,h*.40,H*.84);x.stroke()
    c=arr(s)[...,::-1].copy();st=noise(H,W,10,170,4);g=np.clip((st-.5)*2.6,0,1)*np.linspace(.15,1,W//2)[None].repeat(2,0).reshape(1,-1)*.36;g=g[...,None];c=c*(1-g)+np.array([.13,.11,.09])*g
    return np.clip(c*(1+(noise(H,W,24,24,4)-.5)[...,None]*.12),0,1)
def fin():
    W=1024;s,x=surf_(W,W,'#d4500f');X=lambda a:a*W
    # 横=弦、縦=付け根(0)→先(1)。みかんのしるし（縦長に直す）
    x.save();x.translate(X(.44),X(.52));x.scale(1,.70);x.set_source_rgb(*hexc('#f6a21b'));x.arc(0,0,250,0,2*pi);x.fill();x.set_source_rgba(1,.80,.35,.8);x.arc(-80,70,90,0,2*pi);x.fill()
    x.set_source_rgb(*hexc('#3f7a2c'));x.move_to(0,235);x.curve_to(60,330,190,330,230,290);x.curve_to(180,210,70,205,0,235);x.fill();x.set_source_rgb(*hexc('#5b3b1c'));x.arc(0,236,20,0,2*pi);x.fill();x.restore()
    x.set_source_rgba(.08,.06,.05,.6);x.set_line_width(4);x.move_to(X(.68),0);x.line_to(X(.68),W);x.stroke();x.move_to(X(.68),X(.5));x.line_to(W,X(.5));x.stroke();x.set_line_width(1.6);x.set_source_rgba(.08,.06,.05,.3)
    for i in range(1,12):x.move_to(0,X(i/12));x.line_to(X(.68),X(i/12));x.stroke()
    x.set_source_rgb(*hexc('#c6cacc'));x.rectangle(0,0,X(.05),W);x.fill()
    c=arr(s)[...,::-1].copy();return np.clip(c*(1+(noise(W,W,10,30,4)-.5)[...,None]*.10),0,1)
if __name__=='__main__':
    sv=lambda n,a:cv2.imwrite(n,(a[...,::-1]*255+.5).astype(np.uint8) if a.ndim==3 else (a*255+.5).astype(np.uint8))
    c,r=fuselage();sv('fus.png',c);sv('fusr.png',cv2.resize(r,(2048,1024),interpolation=cv2.INTER_AREA));sv('wing.png',wing());sv('fin.png',fin())
def atlas():
    """左上=看板(1024x256) 下=こたつ布団(512) 天板(512)"""
    s,x=surf_(1024,1024,'#e9e8e3')
    x.set_source_rgb(*hexc('#d4500f'));x.rectangle(0,0,150,256);x.fill();x.set_source_rgb(*hexc('#f6a21b'));x.arc(75,128,48,0,2*pi);x.fill();x.set_source_rgb(*hexc('#3f7a2c'));x.move_to(75,84);x.curve_to(90,55,125,60,128,70);x.curve_to(115,90,90,92,75,84);x.fill()
    x.select_font_face('Noto Sans CJK JP',C.FONT_SLANT_NORMAL,C.FONT_WEIGHT_BOLD);x.set_source_rgb(*hexc('#2a2d33'));x.set_font_size(138);x.move_to(176,176);x.show_text('こたつ整備場')
    # 布団：赤い格子
    y0=512;x.save();x.rectangle(0,y0,512,512);x.clip();x.set_source_rgb(*hexc('#93170f'));x.paint();x.translate(0,y0)
    for i in range(4):
        p=i*128
        for a,w,c in((14,44,(.93,.84,.68,.38)),(80,10,(.10,.13,.25,.75)),(98,5,(.95,.75,.3,.8)),(112,10,(.10,.13,.25,.75))):
            x.set_source_rgba(*c);x.rectangle(p+a,0,w,512);x.fill();x.rectangle(0,p+a,512,w);x.fill()
    x.restore();c=arr(s)[...,::-1].copy()
    wv=np.sin(np.arange(512)*pi*.5)[None]*np.sin(np.arange(512)*pi*.5+np.pi/4)[:,None];c[512:,:512]*=(1+.05*wv+.10*(noise(512,512,40,40,3)-.5))[...,None]
    # 天板：木目
    yy,xx=np.mgrid[0:512,0:512]/512;n=noise(512,512,5,2,4);g=np.sin((yy*9+n*5.5)*2*pi)*.5+.5;f=noise(512,512,4,180,3);w=np.array([.36,.19,.085])+g[...,None]*np.array([.17,.105,.05])+(f-.5)[...,None]*.16;c[512:,512:]=w
    return np.clip(c,0,1)
if __name__=='__main__':cv2.imwrite('atlas.png',(atlas()[...,::-1]*255).astype(np.uint8))
