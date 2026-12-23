# 「ケーキが乗っています」車内。Cyclesで描いた絵をそのままゲームの前景に使う
# blender -b -P cabin.py -- mode(cock|wheel|env|test) 出力dir サイズ samples [frames]
import bpy, sys, math as m, random, numpy as np
from mathutils import Vector as V, Matrix as M, Euler, noise
from pathlib import Path
here=Path(__file__).resolve().parent; sys.path.insert(0,str(here)); import driver
OUT=here/'spr'; OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'
S=bpy.context.scene; C=S.collection; R=random.Random(5)
EYE=(.04,-.16,1.25); PITCH=-9; FOV=84     # ゲーム側のカメラと一致させる
# ---- 素材 ----
def nd(t,k,**kw):
    n=t.nodes.new(k)
    for a,v in kw.items():
        if a[0]=='_': n.inputs[a[1:].replace('_',' ')].default_value=v
        else: setattr(n,a,v)
    return n
def mat(name,col,rough=.5,metal=0,grain=None,gs=0,coat=0,em=0,sheen=0,var=.0,dust=0,img=None,trans=0,sss=0):
    a=bpy.data.materials.new(name); a.use_nodes=True; t=a.node_tree; p=t.nodes['Principled BSDF']; L=t.links.new
    p.inputs['Base Color'].default_value=(*col,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Coat Weight'].default_value=coat; p.inputs['Sheen Weight'].default_value=sheen; p.inputs['Transmission Weight'].default_value=trans; p.inputs['Subsurface Weight'].default_value=sss
    if em: p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=em
    tc=nd(t,'ShaderNodeTexCoord'); co=tc.outputs['Object']; src=None
    if img:
        i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(str(here/img)); L(tc.outputs['UV'],i.inputs[0]); L(i.outputs[0],p.inputs['Base Color'])
        if em: L(i.outputs[0],p.inputs['Emission Color'])
        L(i.outputs[1],p.inputs['Alpha'])
    if var or dust:   # くすみ・指紋・ほこり
        n=nd(t,'ShaderNodeTexNoise',_Scale=9,_Detail=6,_Roughness=.7); L(co,n.inputs[0]); mr=nd(t,'ShaderNodeMapRange'); mr.inputs[3].default_value=max(.03,rough-var); mr.inputs[4].default_value=min(1,rough+var); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; L(n.outputs[0],mr.inputs[0]); L(mr.outputs[0],p.inputs['Roughness'])
        if dust:
            g=nd(t,'ShaderNodeNewGeometry'); sx=nd(t,'ShaderNodeSeparateXYZ'); L(g.outputs['Normal'],sx.inputs[0]); n2=nd(t,'ShaderNodeTexNoise',_Scale=60,_Detail=5); L(co,n2.inputs[0]); mu=nd(t,'ShaderNodeMath',operation='MULTIPLY',use_clamp=True); mu2=nd(t,'ShaderNodeMath',operation='MULTIPLY'); mu2.inputs[1].default_value=dust; L(sx.outputs[2],mu.inputs[0]); L(n2.outputs[0],mu.inputs[1]); L(mu.outputs[0],mu2.inputs[0]); mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*col,1); mx.inputs[7].default_value=(.33,.31,.28,1); L(mu2.outputs[0],mx.inputs[0]); L(mx.outputs[2],p.inputs['Base Color'])
    if grain:
        b=nd(t,'ShaderNodeBump',_Strength=gs,_Distance=.0008)
        if grain[0]=='leather': n=nd(t,'ShaderNodeTexVoronoi',_Scale=grain[1],feature='SMOOTH_F1'); L(co,n.inputs['Vector']); h=n.outputs['Distance']
        elif grain[0]=='weave':
            w1=nd(t,'ShaderNodeTexWave',_Scale=grain[1],bands_direction='X'); w2=nd(t,'ShaderNodeTexWave',_Scale=grain[1],bands_direction='Y'); L(co,w1.inputs[0]); L(co,w2.inputs[0]); q=nd(t,'ShaderNodeMath',operation='ADD'); L(w1.outputs[1],q.inputs[0]); L(w2.outputs[1],q.inputs[1]); h=q.outputs[0]
        else: n=nd(t,'ShaderNodeTexNoise',_Scale=grain[1],_Detail=4); L(co,n.inputs[0]); h=n.outputs[0]
        L(h,b.inputs['Height']); L(b.outputs[0],p.inputs['Normal'])
    return a
pad=mat('SoftPad',(.020,.021,.023),.62,grain=('leather',520),gs=.55,var=.10,dust=.22)
mid=mat('Greige',(.30,.265,.215),.60,grain=('leather',480),gs=.45,var=.08,dust=.08)
low=mat('LowPlastic',(.050,.048,.046),.66,grain=('noise',900),gs=.5,var=.08,dust=.15)
gloss=mat('PianoBlack',(.004,.004,.005),.07,coat=1,var=.05,dust=.05)
silver=mat('SatinSilver',(.52,.52,.51),.32,.95,var=.06)
chrome=mat('Chrome',(.8,.8,.8),.12,1)
rub=mat('Rubber',(.010,.010,.011),.75)
rim=mat('RimLeather',(.016,.016,.017),.46,grain=('leather',700),gs=.7,var=.09)
stitch=mat('Stitch',(.42,.40,.36),.8)
fabric=mat('Headliner',(.42,.40,.37),.95,grain=('noise',700),gs=.8,sheen=.3)
seatf=mat('SeatFabric',(.040,.043,.050),.95,grain=('weave',260),gs=.9,sheen=.5)
white=mat('WhiteCard',(.80,.79,.76),.55); gold=mat('GoldBoard',(.78,.55,.20),.34,.9,grain=('noise',160),gs=.25)
greenT=mat('YojoTape',(.035,.30,.13),.42,grain=('weave',420),gs=1,var=.05)
redm=mat('Hazard',(.55,.02,.02),.35); black=mat('ScreenGlass',(.0025,.0025,.003),.05,coat=1,var=.03)
paper=mat('Tissue',(.86,.86,.85),.9,sss=.2); ice=mat('IconWhite',(.55,.55,.54),.5)
glove=mat('GloveLeather',(.23,.085,.026),.42,grain=('leather',900),gs=.8,var=.08,sheen=.1); shirt=mat('Shirt',(.72,.74,.78),.85,grain=('weave',900),gs=.4,sheen=.2); jacket=mat('Wool',(.017,.022,.038),.92,grain=('weave',620),gs=1,sheen=.35)
# ---- 形 ----
def smooth(o): o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); return o
def mesh(n,v,f,a,par=None,sm=True):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(map(float,q)) for q in v],[],f); me.materials.append(a); me.update(); o=bpy.data.objects.new(n,me); C.objects.link(o); o.parent=par
    return smooth(o) if sm else o
def bev(o,w,s=4): b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=s; b.limit_method='ANGLE'; o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def box(n,loc,size,a,par=None,rot=(0,0,0),bv=.004,s=4):
    x,y,z=[q/2 for q in size]; o=mesh(n,[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],a,par); o.location=loc; o.rotation_euler=rot; return bev(o,min(bv,min(size)*.45),s)
def rrect(w,h,r,n=8): return [(sx*(w/2-r)+r*m.cos(a),sy*(h/2-r)+r*m.sin(a)) for (sx,sy,a0) in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)) for a in[m.radians(a0+90*i/n) for i in range(n+1)]]
def slab(n,loc,w,h,d,r,a,par=None,rot=(0,0,0),bv=.0015):   # 角丸の板(正面が-Y)
    p=rrect(w,h,min(r,w/2.01,h/2.01)); k=len(p); o=mesh(n,[(x,-d/2,y) for x,y in p]+[(x,d/2,y) for x,y in p],[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,k+i,k+(i+1)%k,(i+1)%k) for i in range(k)],a,par); o.location=loc; o.rotation_euler=rot; return bev(o,bv,3)
def ring(n,loc,w,h,d,r,t,a,par=None,rot=(0,0,0),bv=.0015):
    p=rrect(w,h,r); q=rrect(w-2*t,h-2*t,max(.0005,r-t)); k=len(p); v=[(x,y_,y) for y_ in(-d/2,d/2) for pts in(p,q) for x,y in pts]; f=[]
    for i in range(k):
        j=(i+1)%k; f+=[(i,j,k+j,k+i),(2*k+i,3*k+i,3*k+j,2*k+j),(i,2*k+i,2*k+j,j),(k+i,k+j,3*k+j,3*k+i)]
    o=mesh(n,v,f,a,par); o.location=loc; o.rotation_euler=rot; return bev(o,bv,3)
def lathe(n,loc,prof,a,par=None,rot=(0,0,0),N=64):   # (r, y) を Y軸まわりに
    v=[(r*m.cos(2*m.pi*i/N),y,r*m.sin(2*m.pi*i/N)) for r,y in prof for i in range(N)]; K=len(prof); f=[(k*N+i,k*N+(i+1)%N,(k+1)*N+(i+1)%N,(k+1)*N+i) for k in range(K-1) for i in range(N)]+[tuple(range(N))[::-1],tuple(range((K-1)*N,K*N))]
    o=mesh(n,v,f,a,par); o.location=loc; o.rotation_euler=rot; return bev(o,.0008,2)
def curve(n,pts,r,a,par=None,cyc=False,poly=False,res=6):
    c=bpy.data.curves.new(n,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.resolution_u=14; c.use_fill_caps=True; s=c.splines.new('POLY' if poly else 'BEZIER')
    if poly:
        s.points.add(len(pts)-1)
        for p,q in zip(s.points,pts): p.co=(*q,1)
        s.use_smooth=True
    else:
        s.bezier_points.add(len(pts)-1)
        for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    s.use_cyclic_u=cyc; c.materials.append(a); o=bpy.data.objects.new(n,c); C.objects.link(o); o.parent=par; return o
def cr(P,n):   # Catmull-Rom
    out=[]; P=[P[0]]+list(P)+[P[-1]]
    for i in range(1,len(P)-2):
        for k in range(n):
            t=k/n; out.append(tuple(.5*((2*P[i][d])+(-P[i-1][d]+P[i+1][d])*t+(2*P[i-1][d]-5*P[i][d]+4*P[i+1][d]-P[i+2][d])*t*t+(-P[i-1][d]+3*P[i][d]-3*P[i+1][d]+P[i+2][d])*t**3) for d in range(len(P[i]))))
    return out+[tuple(P[-2])]
def loft(n,prof,x0,x1,a,off=lambda x,y,z:(0,0),nx=120,par=None):
    pr=cr(prof,8); K=len(pr); v=[]
    for i in range(nx+1):
        x=x0+(x1-x0)*i/nx
        for y,z in pr: d=off(x,y,z); v.append((x,y+d[0],z+d[1]))
    return mesh(n,v,[(i*K+j,i*K+j+1,(i+1)*K+j+1,(i+1)*K+j) for i in range(nx) for j in range(K-1)],a,par)
G=lambda x,c,w:m.exp(-((x-c)/w)**2)
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
def E_(n,loc=(0,0,0),par=None,rot=(0,0,0)): o=bpy.data.objects.new(n,None); C.objects.link(o); o.location=loc; o.parent=par; o.rotation_euler=rot; return o
def card(n,loc,w,h,a,par=None,rot=(0,0,0)):
    o=mesh(n,[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[(0,1,2,3)],a,par,False); u=o.data.uv_layers.new(); u.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); o.location=loc; o.rotation_euler=rot; return o

BODY=mat('KTruck',(.62,.64,.64),.30,coat=.8,var=.08,dust=.0); GL=mat('Gl',(.010,.013,.015),.05,coat=1); LAMP=mat('Lamp',(1,.93,.78),.2,em=26); OR=mat('Orng',(.9,.28,.02),.3,em=.6); PL=mat('Plate',(1,1,1),.5,img='plate.png'); STEEL=mat('Steel',(.10,.11,.12),.5,.5)


KIND=sys.argv[sys.argv.index('--')+1]; FAST='fast' in sys.argv
TL=mat('Tail',(1,.015,.008),.3,em=4); WOOD=mat('Wood',(.21,.105,.045),.55,grain=('noise',60),gs=.5,var=.12); WOOD2=mat('Wood2',(.33,.19,.09),.5,grain=('noise',50),gs=.4); BULB=mat('Bulb',(1,.74,.40),.4,em=30); PAPERL=mat('PaperL',(1,.075,.02),.7,em=.75)
def light(loc,e,col,r=.05):
    l=bpy.data.lights.new('pl','POINT'); l.energy=e; l.color=col; l.shadow_soft_size=r; o=bpy.data.objects.new('pl',l); C.objects.link(o); o.location=loc; o.parent=K; return o
def sign(n,loc,w,h,img,em=1.5,rot=(0,0,m.pi)): return card(n,loc,w,h,mat('S'+img,(1,1,1),.6,img=img,em=em),K,rot)
if KIND=='imo':
    K=E_('K')
    def shell(n,rows,a,sub=2):   # 高さごとの(半幅, 前面y)で前面を張る
        v=[];N=18
        for z,w,y in rows:
            for i in range(N+1): q=-1+2*i/N; v.append((w*q,y+.16*abs(q)**5,z))
            v+=[(w,y+1.6,z),(-w,y+1.6,z)]
        M_=N+3; o=mesh(n,v,[(k*M_+i,k*M_+(i+1)%M_,(k+1)*M_+(i+1)%M_,(k+1)*M_+i) for k in range(len(rows)-1) for i in range(M_)]+[tuple(range((len(rows)-1)*M_,len(rows)*M_))],a,K); return o
    shell('cab',[(.34,.70,.02),(.40,.735,.0),(.62,.74,-.02),(.95,.738,-.01),(1.02,.735,.02),(1.40,.690,.20),(1.70,.640,.34),(1.755,.60,.42),(1.775,.50,.6)],BODY)
    v=[];N=20
    for z,w,y in((1.045,.655,.018),(1.20,.640,.085),(1.40,.620,.180),(1.62,.590,.295)):
        for i in range(N+1): q=-1+2*i/N; v.append((w*q,y+.10*abs(q)**5-.012,z))
    mesh('ws',v,[(k*21+i,k*21+i+1,(k+1)*21+i+1,(k+1)*21+i) for k in range(3) for i in range(N)],GL,K)
    for s_ in(-1,1):
        slab('hl',(s_*.545,-.015,.715),.235,.150,.05,.030,GL,K,bv=.008); lathe('l',(s_*.545,-.045,.715),[(.052,.01),(.052,-.004),(.001,-.012)],LAMP,K); slab('wk',(s_*.690,-.004,.715),.060,.130,.05,.02,OR,K,bv=.006)
        curve('ma',[(s_*.70,.10,1.15),(s_*.82,.04,1.22)],.010,rub,K); slab('mi',(s_*.865,.03,1.26),.115,.20,.05,.030,rub,K,bv=.012)
        lathe('ty',(s_*.62,.35,.27),[(.27,-.08),(.28,-.06),(.28,.06),(.27,.08)],rub,K,(0,0,m.pi/2)); lathe('fog',(s_*.56,-.035,.46),[(.045,.01),(.045,-.01),(.001,-.014)],silver,K)
        curve('wip',[(s_*.05-.12,-.0,1.03),(s_*.05+.20,.02,1.075),(s_*.05+.32,.06,1.18)],.007,rub,K)
    slab('bmp',(0,-.045,.44),1.45,.20,.09,.045,BODY,K,bv=.015); slab('grl',(0,-.062,.455),.80,.075,.05,.018,rub,K,bv=.006); slab('grl2',(0,-.018,.72),.74,.030,.03,.012,rub,K,bv=.004); card('pl',(0,-.105,.375),.33,.165,PL,K)
    box('bed',(0,2.0,.95),(1.42,1.9,.34),BODY,K,bv=.02); box('und',(0,1.8,.45),(1.1,3.0,.22),STEEL,K)
    for x in(-.66,.66): box('tor',(x,1.35,1.42),(.05,.05,.80),STEEL,K)
    box('tor2',(0,1.35,1.80),(1.37,.05,.05),STEEL,K)

    # 後ろ姿: あおり、尾灯、ナンバー、荷台の大根
    TL=mat('Tail',(1,.02,.012),.3,em=9); TLd=mat('TailD',(.35,.01,.01),.25,coat=1); DK=mat('Daikon',(.80,.80,.74),.5,sss=.15); LF=mat('Leaf',(.10,.26,.05),.7)
    slab('gate',(0,2.955,.95),1.42,.34,.035,.02,BODY,K,bv=.006)
    for k in range(3): box('rib',(0,2.985,.86+k*.09),(1.30,.012,.018),BODY,K,bv=.004)
    for s_ in(-1,1):
        slab('tlb',(s_*.585,2.99,.60),.21,.115,.04,.012,rub,K); slab('tl',(s_*.625,3.015,.60),.10,.085,.012,.010,TL,K); slab('tl2',(s_*.525,3.015,.60),.07,.085,.012,.010,OR,K)
        lathe('tyr',(s_*.60,2.25,.27),[(.27,-.08),(.28,-.06),(.28,.06),(.27,.08)],rub,K,(0,0,m.pi/2)); box('mudf',(s_*.60,2.62,.32),(.22,.008,.30),rub,K); box('hook',(s_*.72,2.6,.80),(.02,.04,.03),STEEL,K)
    slab('rbmp',(0,2.97,.42),1.30,.07,.05,.02,STEEL,K); o=card('rpl',(0,2.999,.485),.33,.165,PL,K); o.rotation_euler=(0,0,m.pi); slab('rw',(0,1.31,1.42),1.05,.36,.02,.03,GL,K); box('cabb',(0,1.25,1.05),(1.36,.05,1.36),BODY,K,bv=.02)

    # 荷台の窯、煙突、屋根、のぼり、ちょうちん
    IR=mat('Iron',(.035,.03,.028),.6,.7,var=.12); BR=mat('Brick',(.24,.09,.05),.85,grain=('noise',40),gs=1); FIRE=mat('Fire',(1,.25,.03),.5,em=16)
    box('kiln',(0,2.15,1.42),(1.15,1.25,.62),BR,K,bv=.02); box('lid',(0,2.15,1.75),(1.20,1.30,.05),IR,K,bv=.01); slab('fdoor',(0,2.79,1.40),.52,.30,.03,.03,IR,K); slab('fire',(0,2.81,1.40),.38,.17,.02,.02,FIRE,K); light((0,3.05,1.40),9,(1,.35,.08))
    lathe('chim',(.42,1.75,2.25),[(.055,-.5),(.055,.5),(.09,.5),(.09,.56),(.02,.62)],IR,K,(m.pi/2,0,0))
    for x in(-.68,.68):
        for y in(1.45,2.88): box('pst',(x,y,1.72),(.04,.04,1.2),WOOD,K)
    box('roof',(0,2.16,2.34),(1.62,1.72,.05),WOOD,K,bv=.008); sign('sg',(0,3.04,2.18),1.36,.34,'s_imo.png',.75)
    for x in(-.74,.74): sign('sgs',(x+(.02 if x>0 else -.02),2.16,2.18),1.3,.32,'s_imo.png',.75,(0,0,m.pi/2 if x>0 else -m.pi/2))
    for i in range(34): o=lathe('imo',(R.uniform(-.5,.5),R.uniform(1.65,2.65),1.80+R.random()*.08),[(.004,-.11),(.032,-.07),(.043,0),(.030,.07),(.004,.12)],mat('Imo',(.22,.035,.05),.7,var=.1),K,(R.uniform(-.2,.2),0,R.uniform(0,3)),N=14)
    for x in(-.55,.55): lathe('lan',(x,3.02,1.86),[(.05,-.17),(.12,-.13),(.145,0),(.12,.13),(.05,.17)],PAPERL,K,(m.pi/2,0,0),N=28)
if KIND=='bus':
    K=E_('K'); CR=mat('BusC',(.60,.57,.47),.30,coat=.8,var=.06); GRN=mat('BusG',(.02,.17,.10),.3,coat=.8); INT=mat('Int',(1,.93,.78),.7,em=1.3); SEAT=mat('SeatB',(.03,.07,.20),.9)
    Y0,Y1=-1.7,4.8; W=2.16; T=.05
    box('low',(0,(Y0+Y1)/2,.86),(W,Y1-Y0,1.02),CR,K,bv=.05,s=5); box('grn',(0,(Y0+Y1)/2,.80),(W+.012,Y1-Y0+.012,.26),GRN,K,bv=.03); box('rf',(0,(Y0+Y1)/2,2.62),(W,Y1-Y0,.36),CR,K,bv=.09,s=6); box('ac',(0,1.4,2.86),(1.5,2.2,.16),CR,K,bv=.05)
    for x in(-W/2+T/2,W/2-T/2):
        for i in range(7): box('pil',(x,Y0+.10+i*(Y1-Y0-.2)/6,1.90),(T,.11,1.12),CR,K)
    for x in(-W/2+.10,W/2-.10): box('bp',(x,Y1-.05,1.90),(.20,.08,1.12),CR,K,bv=.02)
    box('ceil',(0,(Y0+Y1)/2,2.42),(W-.12,Y1-Y0-.12,.02),INT,K); 
    for y in(-.8,.8,2.2,3.6): light((0,y,2.3),26,(1,.92,.76),.2)
    for i in range(6):
        for x in(-.62,.62): slab('st',(x,-.9+i*.95,1.42),.78,.62,.10,.10,SEAT,K,bv=.02); curve('str',[(x*.7,-.9+i*.95,2.40),(x*.7,-.9+i*.95,2.10)],.008,white,K)
    slab('rwin',(0,Y1-.01,1.62),1.66,.03,.03,.01,rub,K); sign('dst',(0,Y1+.012,2.56),1.05,.26,'s_bus.png',3); sign('ad',(-.55,Y1+.02,1.17),.62,.20,'s_slow.png',.25)
    for x in(-.90,.90):
        slab('tl',(x,Y1+.02,1.02),.15,.15,.03,.07,TL,K); slab('to',(x,Y1+.02,.84),.15,.12,.03,.05,OR,K); slab('tw',(x,Y1+.02,.68),.15,.10,.03,.05,white,K); slab('tl3',(x*.92,Y1-.0,2.70),.16,.06,.05,.02,TL,K)
        for y in(-.4,3.3): lathe('ty',(x*1.0,y,.42),[(.40,-.13),(.43,-.10),(.43,.10),(.40,.13),(.20,.14)],rub,K,(0,0,m.pi/2)); 
    slab('eng',(.30,Y1+.012,.66),1.05,.30,.02,.03,CR,K); [box('lv',(.30,Y1+.03,.56+i*.045),(.9,.02,.012),rub,K) for i in range(5)]; slab('bmp',(0,Y1+.03,.36),W-.04,.20,.10,.05,CR,K,bv=.02); o=card('rpl',(0,Y1+.09,.40),.33,.165,PL,K); o.rotation_euler=(0,0,m.pi)
    for x in(-1,1): curve('mr',[(x*1.0,Y0,2.3),(x*1.26,Y0-.18,2.25),(x*1.28,Y0-.18,2.0)],.014,rub,K); slab('mrr',(x*1.28,Y0-.18,1.86),.17,.34,.06,.05,rub,K)
if KIND=='oden':
    K=E_('K'); NOR=mat('NOR',(1,1,1),.95,img='s_nor.png',sheen=.3); STS=mat('Sts',(.55,.55,.54),.3,.9)
    cy=1.55
    box('body',(0,cy,.72),(1.0,1.9,.62),WOOD,K,bv=.012); box('top',(0,cy,1.05),(1.24,2.10,.05),WOOD2,K,bv=.01)
    for i in range(9): box('pl',(0,cy+.958,.45+i*.066),(.98,.008,.006),rub,K,bv=.001)
    for x in(-.55,.55):
        for y in(-.95,.95): box('ps',(x,cy+y,1.62),(.055,.055,1.15),WOOD,K)
        lathe('whl',(x*1.22,cy+.1,.44),[(.40,-.03),(.44,-.03),(.44,.03),(.40,.03)],rub,K,(0,0,m.pi/2)); lathe('hub',(x*1.22,cy+.1,.44),[(.06,-.06),(.06,.06)],STS,K,(0,0,m.pi/2))
        for a in range(12): t=a*m.pi/6; curve('sp',[(x*1.22,cy+.1+.05*m.cos(t),.44+.05*m.sin(t)),(x*1.22,cy+.1+.40*m.cos(t),.44+.40*m.sin(t))],.006,STS,K)
        curve('hd',[(x*.8,cy-.95,.9),(x*.8,cy-1.75,.95)],.024,WOOD2,K)
    for s_ in(-1,1): o=box('rf',(s_*.40,cy,2.33),(.92,2.5,.035),mat('RoofT',(.09,.10,.12),.6,var=.1),K,(0,s_*.30,0),bv=.006)
    mesh('gb',[(-.8,cy+1.10,2.20),(.8,cy+1.10,2.20),(0,cy+1.10,2.45)],[(0,1,2)],WOOD,K,False)
    def noren(y,rot,w,x=0):
        for i in range(3):
            n=10; vv=[]
            for a in range(n+1):
                q=a/n; X=(-w/2+(i+q)*w/3)*.99
                for z in(0,1): vv.append((X,-.03*m.sin(q*9+i)*z-.05*z,-.40*z))
            me=mesh('nr',vv,[(2*a,2*a+1,2*a+3,2*a+2) for a in range(n)],NOR,K); u=me.data.uv_layers.new()
            for p in me.data.polygons:
                for li in p.loop_indices: vi=me.data.loops[li].vertex_index; u.data[li].uv=((i+(vi//2)/n)/3,1-(vi%2))
            me.location=(x,y,2.16); me.rotation_euler=(0,0,rot)
    noren(cy+1.12,m.pi,1.3); noren(cy,m.pi/2,2.1,.66); noren(cy,-m.pi/2,2.1,-.66)
    curve('b1',[(0,cy+.5,2.3),(0,cy+.5,2.0)],.006,rub,K); lathe('bl',(0,cy+.5,1.94),[(.015,.05),(.045,0),(.03,-.04),(.001,-.05)],BULB,K,(m.pi/2,0,0),N=20); light((0,cy+.6,1.85),34,(1,.70,.36)); light((0,cy-.4,1.85),20,(1,.70,.36))
    box('pan',(0,cy,1.14),(.86,1.15,.14),STS,K,bv=.01); box('soup',(0,cy,1.20),(.80,1.08,.03),mat('Soup',(.22,.09,.02),.08,coat=1),K)
    for i in range(46):
        x,y=R.uniform(-.34,.34),R.uniform(-.48,.48); k=i%4; q=mat('Od',[(.75,.68,.52),(.30,.24,.20),(.62,.33,.10),(.72,.58,.40)][k],.5)
        if k==0: lathe('d',(x,cy+y,1.23),[(.05,-.02),(.055,0),(.05,.02)],q,K,(m.pi/2,0,0),N=20)
        elif k==1: box('kn',(x,cy+y,1.235),(.09,.07,.03),q,K,(0,0,R.random()*3))
        else: lathe('eg',(x,cy+y,1.23),[(.004,-.035),(.026,-.02),(.032,0),(.024,.024),(.003,.036)],q,K,(0,0,R.random()*3),N=16)
    for i in range(5): lathe('btl',(-.5+i*.09,cy+.93,1.17),[(.030,-.10),(.030,.03),(.012,.07),(.012,.12)],mat('Btl',(.02,.10,.05),.1,coat=1),K,(m.pi/2,0,0),N=16)
    for x in(-.62,.62):
        o=lathe('ln',(x,cy+1.2,1.80),[(.07,-.24),(.15,-.19),(.175,0),(.15,.19),(.07,.24)],PAPERL,K,(m.pi/2,0,0),N=28); sign('lt',(x,cy+1.385,1.80),.17,.34,'s_oden.png',.7)
        light((x,cy+1.6,1.80),4,(1,.15,.05))
if KIND=='kotatsu':
    K=E_('K'); cy=1.55; KT=E_('KT',(0,cy,0),K); J=json.load(open(here/'body.json')) if 0 else __import__('json').load(open(here/'body.json'))
    TAT=mat('Tatami',(.36,.33,.15),.8,grain=('weave',220),gs=1); HERI=mat('Heri',(.02,.06,.035),.8)
    for x in(-.46,.46): box('tt',(x,cy+.12,.085),(.905,2.1,.055),TAT,K,bv=.004); [box('hr',(x+q*.425,cy+.12,.1135),(.055,2.1,.003),HERI,K,bv=.001) for q in(-1,1)]
    for x in(-.7,.7):
        for y in(-.8,1.0): lathe('cs',(x,cy+y,.035),[(.035,-.015),(.035,.015)],rub,K,(0,0,m.pi/2),N=20)
    # ふとん: 角からすそへ広がる布
    Q=mat('Futon',(.42,.035,.03),.95,grain=('weave',300),gs=.6,sheen=.5); t=Q.node_tree; p=t.nodes['Principled BSDF']; tc=nd(t,'ShaderNodeTexCoord'); w1=nd(t,'ShaderNodeTexWave',_Scale=2.4,bands_direction='X'); w2=nd(t,'ShaderNodeTexWave',_Scale=2.4,bands_direction='Y'); mx=nd(t,'ShaderNodeMath',operation='ADD'); rp=t.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.interpolation='CONSTANT'; e=rp.color_ramp.elements; e[0].color=(.36,.022,.020,1); e[1].position=.62; e[1].color=(.55,.42,.24,1); q=e.new(.85); q.color=(.04,.07,.03,1)
    mu=nd(t,'ShaderNodeMath',operation='MULTIPLY'); mu.inputs[1].default_value=.5
    for a,b in((tc.outputs['Object'],w1.inputs[0]),(tc.outputs['Object'],w2.inputs[0]),(w1.outputs[1],mx.inputs[0]),(w2.outputs[1],mx.inputs[1]),(mx.outputs[0],mu.inputs[0]),(mu.outputs[0],rp.inputs[0]),(rp.outputs[0],p.inputs['Base Color'])): t.links.new(a,b)
    N=160; rows=[(.00,.500,.405),(.2,.545,.40),(.4,.60,.345),(.6,.675,.255),(.8,.76,.185),(1,.86,.165)]; vv=[(0,0,.405)]; 
    for k,(u,r,z) in enumerate(cr(rows,4)):
        for i in range(N):
            a=2*m.pi*i/N; c_,s_=m.cos(a),m.sin(a); d=(abs(c_)**6+abs(s_)**6)**(-1/6); rr=r*(d if u<.3 else d*(1-(u*.10))); f=u*.030*m.sin(a*17+m.sin(a*3)*2)+u*.018*m.sin(a*29); vv.append((c_*(rr+f),s_*(rr+f),z+u*.030*max(0,m.sin(a*13+1))+(.055*u if abs(s_)>.9 and s_>0 else 0)))
    kk=len(cr(rows,4)); o=mesh('futon',vv,[(0,1+i,1+(i+1)%N) for i in range(N)]+[(1+k*N+i,1+(k+1)*N+i,1+(k+1)*N+(i+1)%N,1+k*N+(i+1)%N) for k in range(kk-1) for i in range(N)],Q,KT); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.022; q.offset=1
    box('tab',(0,0,.455),(1.02,1.02,.035),WOOD2,KT,bv=.008)
    # 足元からもれるヒーターの赤い光(尾灯の代わり)
    light((0,cy,.20),0,(1,.06,.02)); 
    for x in(-.62,-.22,.22,.62): light((x,cy+.93,.16),1.7,(1,.045,.015),.03)
    sl=mat('Glow',(1,.02,.008),.5,em=4)
    for x in(-.50,.50): slab('gl',(x,cy+.84,.150),.44,.045,.02,.02,sl,K)
    # みかん、湯のみ、急須、テレビのリモコン
    lathe('kago',(.05,-.10,.50),[(.10,-.03),(.15,.03),(.14,.03),(.09,-.02)],WOOD,KT,(m.pi/2,0,0),N=30); mk=mat('Mikan',(.85,.26,.015),.45,grain=('noise',300),gs=.5)
    for x,y,z in((-.02,-.14,.52),(.09,-.15,.52),(.12,-.05,.52),(.0,-.04,.52),(.05,-.09,.575),(-.28,.05,.505)): lathe('mk',(x,y,z),[(.004,-.027),(.022,-.022),(.034,0),(.022,.022),(.004,.025)],mk,KT,(m.pi/2,0,0),N=20)
    lathe('yu',(.30,.20,.515),[(.030,-.04),(.036,.045),(.031,.045),(.028,-.03)],mat('Yu',(.10,.16,.15),.35,coat=.6),KT,(m.pi/2,0,0),N=24); lathe('kyu',(-.32,-.22,.53),[(.05,-.05),(.075,-.01),(.06,.04),(.02,.055),(.012,.075)],mat('Kyu',(.13,.035,.02),.5),KT,(m.pi/2,0,0),N=28)
    # おばあちゃん(後ろ姿): MakeHuman(CC0)
    SK=mat('Skin',(.46,.25,.16),.55,sss=.25); HR=mat('Hair',(.42,.42,.43),.6,grain=('noise',500),gs=1,sheen=.4); HT=mat('Hanten',(.055,.075,.20),.95,grain=('weave',260),gs=.8,sheen=.5); KA=mat('Kasuri',(.16,.028,.075),.95)
    ar=bpy.data.armatures.new('RIG'); A=bpy.data.objects.new('RIG',ar); C.objects.link(A); bpy.context.view_layer.objects.active=A; A.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n,b in J['bones'].items():
        e=ar.edit_bones.new(n); e.head=b['h']; e.tail=b['t']; e.roll=b['r']
        if (e.tail-e.head).length<1e-4: e.tail=e.head+V((0,0,.02))
    for n,b in J['bones'].items():
        if b['p']: ar.edit_bones[n].parent=ar.edit_bones[b['p']]
    bpy.ops.object.mode_set(mode='POSE'); pb=A.pose.bones
    def turn(n,axis,deg): b=pb[n]; Q_=ar.bones[n].matrix_local.to_3x3(); b.rotation_mode='QUATERNION'; b.rotation_quaternion=(Q_.inverted()@M.Rotation(m.radians(deg),3,axis)@Q_).to_quaternion()
    X=V((1,0,0))
    for s in 'lr': turn('thigh_'+s,X,-80); turn('calf_'+s,X,2)
    turn('spine_01',X,9); turn('spine_02',X,9); turn('spine_03',X,10); turn('neck_01',X,6); turn('head',X,-14)
    for s,sg in(('l',1),('r',-1)):
        c=pb['lowerarm_'+s].constraints.new('IK'); e=E_('T'+s,(sg*.13,cy+.33,.56),K); pl=E_('P'+s,(sg*.75,cy+.75,.35),K); c.target=e; c.chain_count=2; c.pole_target=pl; best=(9,0)
        for a in range(-180,180,15):
            c.pole_angle=m.radians(a); bpy.context.view_layer.update(); d=((A.matrix_world@pb['lowerarm_'+s].head)-V((sg*.75,.75-.72,.25-.24))).length
            if d<best[0]: best=(d,a)
        c.pole_angle=m.radians(best[1])
    A.parent=K; A.location=(0,cy+.70,.27); A.scale=(.90,.90,.88); bpy.ops.object.mode_set(mode='OBJECT'); lathe('zab',(0,cy+.72,.155),[(.04,-.03),(.30,-.03),(.33,0),(.30,.03),(.04,.03)],KA,K,(m.pi/2,0,0),N=40)
    dom={}
    for n,w in J['w'].items():
        for i,x in w:
            if x>dom.get(i,('',0))[1]: dom[i]=(n,x)
    me=bpy.data.meshes.new('b'); me.from_pydata([tuple(q) for q in J['v']],[],J['f']); me.update()
    def sub(name,keep,a,off,sol=0,lv=2):
        q=[f for f in J['f'] if all(keep(i) for i in f)]; us=sorted({i for f in q for i in f}); mp={a_:k for k,a_ in enumerate(us)}
        mm=bpy.data.meshes.new(name); mm.from_pydata([tuple(V(J['v'][i])+me.vertices[i].normal*off(i)) for i in us],[],[[mp[i] for i in f] for f in q]); o=bpy.data.objects.new(name,mm); C.objects.link(o); mm.materials.append(a); o.parent=A; smooth(o)
        for n,w in J['w'].items():
            ww=[(mp[i],x) for i,x in w if i in mp]
            if ww:
                g=o.vertex_groups.new(name=n)
                for i,x in ww: g.add([i],x,'REPLACE')
        d=o.modifiers.new('arm','ARMATURE'); d.object=A; d.use_deform_preserve_volume=True
        if sol: d=o.modifiers.new('sm','SMOOTH'); d.iterations=8; d.factor=.5; d=o.modifiers.new('sol','SOLIDIFY'); d.thickness=sol; d.offset=1
        d=o.modifiers.new('sub','SUBSURF'); d.levels=d.render_levels=lv; return o
    nm=lambda i:dom.get(i,('',0))[0]; hd=lambda i:nm(i) in('head','neck_01'); VV=J['v']
    sub('skin',lambda i:hd(i) or nm(i).split('_')[0] in('hand','index','middle','ring','pinky','thumb'),SK,lambda i:0)
    sub('hair',lambda i:nm(i)=='head' and (VV[i][1]>-.075 and VV[i][2]>.60+max(0,-(VV[i][1]+.03))*2.4 and not(abs(VV[i][0])>.070 and VV[i][2]<.69) or VV[i][2]>.765),HR,lambda i:.012+.003*m.sin(VV[i][0]*260),.004)
    ht=sub('hanten',lambda i:nm(i).split('_')[0] in('spine','clavicle','upperarm','pelvis','neck','Root') and VV[i][2]<.60 and VV[i][2]>-.12 or nm(i).split('_')[0]=='lowerarm',HT,lambda i:.042 if nm(i).split('_')[0] in('spine','pelvis') else .030,.014)
    bn=E_('bun',(0,0,0)); 
    hw=V((0,.075,.735)); o=lathe('dango',(0,0,0),[(.004,-.035),(.030,-.028),(.044,0),(.030,.028),(.004,.034)],HR,None,N=28); o.parent=A; o.parent_type='BONE'; o.parent_bone='head'; bpy.context.view_layer.update(); o.matrix_world=A.matrix_world@pb['head'].matrix@ar.bones['head'].matrix_local.inverted()@M.Translation(hw); 
    o=lathe('kan',(0,0,0),[(.004,-.09),(.004,.09)],redm,None,(0,0,m.pi/2),N=10); o.parent=A; o.parent_type='BONE'; o.parent_bone='head'; bpy.context.view_layer.update(); o.matrix_world=A.matrix_world@pb['head'].matrix@ar.bones['head'].matrix_local.inverted()@M.Translation(hw+V((0,.02,.015)))@M.Rotation(m.pi/2+.25,4,'Z')
    # 半纏の衿と背中の紋
    lathe('mon',(0,cy+.70+.20,.62),[(.07,0),(.07,.004),(.055,.004),(.055,0)],white,K,(m.radians(20),0,0),N=36)
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.35,.48,.80,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.035
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); C.objects.link(cam); S.camera=cam; cd.sensor_fit='HORIZONTAL'; WD,CZ={'imo':(5.0,1.35),'bus':(8.6,1.75),'oden':(4.4,1.3),'kotatsu':(3.3,.75)}[KIND]; DI=26 if KIND=='bus' else 16; cd.angle=2*m.atan(WD/2/DI)
for q_ in(-.55,.55):    # 自分の車のヘッドライトが当たっている
    l=bpy.data.lights.new('hl','SPOT'); l.energy=1500; l.color=(1,.88,.68); l.spot_size=.6; l.spot_blend=.8; l.shadow_soft_size=.07; o=bpy.data.objects.new('hl',l); C.objects.link(o); o.location=(q_,17,.66); o.rotation_euler=(V((0,2.5,.75))-o.location).to_track_quat('-Z','Y').to_euler(); o.parent=None
r=S.render; r.engine='CYCLES'; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.resolution_x,r.resolution_y=640,400; c=S.cycles; c.samples=40 if FAST else 110; c.use_denoising=True
P=bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type='METAL'; P.get_devices()
for d in P.devices: d.use=d.type=='METAL'
c.device='GPU'; S.view_settings.view_transform='AgX'; S.view_settings.exposure=.4
cam.location=(0,1.55+DI,CZ+.3); cam.rotation_euler=(V((0,1.55,CZ))-cam.location).to_track_quat('-Z','Y').to_euler()
RT=E_('RT',(0,1.55,0)); K.parent=RT; K.location=(0,-1.55,0)
for i in ((3,8,12) if FAST else range(17)):
    RT.rotation_euler=(0,0,m.radians(-56+7*i)); r.filepath=str(OUT/f'{KIND}{i:02d}.png'); bpy.ops.render.render(write_still=True); print('DONE',i,flush=True)
print('ALLDONE',flush=True)
