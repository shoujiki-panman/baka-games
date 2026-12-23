# 「ケーキが乗っています」車内。Cyclesで描いた絵をそのままゲームの前景に使う
# blender -b -P cabin.py -- mode(cock|wheel|env|test) 出力dir サイズ samples [frames]
import bpy, sys, math as m, random, numpy as np
from mathutils import Vector as V, Matrix as M, Euler, noise
from pathlib import Path
here=Path(__file__).resolve().parent; sys.path.insert(0,str(here)); import driver
A=sys.argv[sys.argv.index('--')+1:]; MODE,OUT,SIZE,SPP=A[0],here/A[1],int(A[2]),int(A[3]); OUT.mkdir(exist_ok=True)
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
# ---- ダッシュボード(上面はケーキのため平ら、端はドアへ回り込む) ----
wrap=lambda x:.10*max(0,abs(x)-.50)**1.5*4
def topoff(x,y,z):
    b=sst(.70,.62,y)*0; hood=.010*G(x,.345,.20)*sst(.90,.72,y)*sst(.59,.66,y)
    return (wrap(x)*sst(1.05,.7,y)*-.55, hood-.010*sst(.5,.78,abs(x)))
loft('dashtop',[(1.16,.945),(1.05,.962),(.92,.968),(.80,.968),(.70,.966),(.655,.957),(.634,.935),(.632,.915),(.648,.902),(.675,.900)],-.80,.80,pad,topoff,160)
midoff=lambda x,y,z:(wrap(x)*-.55,-.010*sst(.5,.78,abs(x)))
loft('dashmid',[(.690,.910),(.668,.898),(.652,.880),(.648,.850),(.655,.815),(.668,.800)],-.80,.80,mid,midoff)
loft('dashtrim',[(.672,.8035),(.654,.8010),(.648,.7965),(.654,.7920),(.672,.7895)],-.80,.80,silver,midoff)
loft('dashlow',[(.690,.795),(.668,.785),(.655,.745),(.662,.690),(.690,.640),(.740,.590),(.84,.54)],-.80,.80,low,midoff)
# 縫い目(上面の手前) と合わせ目
for i in range(150):
    x=-.78+i*1.56/149
    if abs(x-.345)<.19: continue
    dy,dz=topoff(x,.668,.96); box('st',(x,.669+dy,.9628+dz),(.0065,.0013,.0011),stitch,rot=(.2,0,.12),bv=.0004,s=2)
for x in(-.03,-.60): curve('seam',[(x,.690,.9645),(x,.655,.9565),(x,.6325,.935),(x,.633,.914),(x,.65,.901)],.0011,rub)
# デフロスター吹き出し
for x0 in(-.42,.0,.36):
    slab('defr',(x0,1.045,.9655),.30,.030,.006,.012,rub,rot=(m.pi/2,0,0))
    for i in range(24): box('df',(x0-.138+i*.012,1.045,.9685),(.0022,.026,.003),low,bv=.0006,s=2)
# 送風口
def vent(x,z,w,h,y=.648,rz=0,rnd=False):
    E=E_('vent',(x,y+midoff(x,0,0)[0],z),None,(0,0,rz)); slab('vback',(0,.030,0),w-.01,h-.01,.004,.006,rub,E); ring('vring',(0,-.004,0),w,h,.012,.010,.0055,silver,E,bv=.0016); ring('vin',(0,.010,0),w-.010,h-.010,.030,.006,.002,gloss,E)
    n=int((h-.012)/.0095)
    for i in range(n): box('fin',(0,.006,(i-(n-1)/2)*.0095),(w-.014,.018,.0017),low,E,(.30,0,0),.0007,2)
    for i in range(int(w/.018)): box('fin2',(-w/2+.016+i*.018,.020,0),(.0014,.012,h-.014),low,E,bv=.0005,s=2)
    box('tab',(0,-.004,0),(.013,.009,.012),gloss,E,bv=.002)
vent(-.655,.862,.115,.062,rz=-.20); vent(.655,.862,.115,.062,rz=.20); vent(-.215,.866,.110,.052); vent(.172,.866,.100,.052)
# グローブボックス
ring('gb',(-.43,.6475,.725),.40,.135,.004,.020,.0016,rub,rot=(-.06,0,0)); slab('gbh',(-.43,.646,.773),.085,.020,.010,.009,gloss,rot=(-.06,0,0)); slab('gbh2',(-.43,.641,.775),.070,.010,.006,.005,silver,rot=(-.06,0,0))
# 9インチのナビ(画面の中身はゲーム側で描く)
NAV=E_('NAV',(-.02,.606,.893),None,(m.radians(-9),0,0)); slab('navb',(0,.012,0),.236,.146,.020,.012,gloss,NAV,bv=.003); slab('navg',(0,.0008,0),.226,.136,.003,.009,black,NAV,bv=.0008); box('navleg',(0,.045,-.055),(.18,.05,.10),gloss,NAV,bv=.01)
for i in range(5): slab('nbt',(-.08+i*.04,-.0012,-.0632),.020,.0035,.001,.001,ice,NAV,bv=.0002)
# エアコン操作部
AC=E_('AC',(-.02,.640,.742),None,(m.radians(-10),0,0)); slab('acp',(0,.006,0),.235,.086,.014,.014,gloss,AC,bv=.003)
for x in(-.074,0,.074):
    lathe('dial',(x,-.004,.004),[(.0235,.006),(.0245,-.002),(.0245,-.006),(.0232,-.0075)],silver,AC); lathe('dial2',(x,-.012,.004),[(.0212,.006),(.0205,-.010),(.0190,-.0125),(.0150,-.0130),(.001,-.0125)],low,AC)
    for i in range(36): q=2*m.pi*i/36; box('kn',(x+.0212*m.cos(q),-.012,.004+.0212*m.sin(q)),(.0012,.014,.0016),low,AC,(0,-q,0),.0003,2)
    an=.6-x*9; box('mk',(x+.0135*m.sin(an),-.0252,.004+.0135*m.cos(an)),(.0016,.0008,.0075),ice,AC,(0,an,0),.0003,2)
    for i in range(9): q=m.radians(-130+i*32.5); box('tk',(x+.0305*m.sin(q),-.0015,.004+.0305*m.cos(q)),(.0012,.0006,.0036),ice,AC,(0,q,0),.0002,2)
hz=box('haz',(-.02,.641,.804),(.034,.012,.019),gloss,rot=(-.1,0,0),bv=.003); 
for w,r in((.012,.0012),): curve('tri',[(-.02+w*m.sin(2*m.pi*i/3)*.62,.6338,.8055+w*m.cos(2*m.pi*i/3)*.62) for i in range(3)],.0008,redm,None,True,True)
# シフト・小物入れ・缶コーヒー
loft('console',[(.70,.67),(.62,.655),(.56,.60),(.50,.545),(.40,.52),(.10,.515),(-.4,.515)],-.155,.115,low,lambda x,y,z:(0,-.02*(abs(x+.02)/.135)**4),24)
slab('gate',(-.02,.606,.655),.075,.10,.008,.012,gloss,rot=(m.radians(-48),0,0)); curve('sh',[(-.02,.60,.655),(-.02,.545,.705)],.0065,chrome); o=lathe('knob',(-.02,.530,.722),[(.002,-.034),(.016,-.030),(.0215,-.016),(.022,.006),(.017,.024),(.009,.030)],rim,rot=(m.radians(-48),0,0)); lathe('knobt',(-.02,.5085,.7455),[(.012,.002),(.012,-.003),(.001,-.004)],silver,rot=(m.radians(-48),0,0))
def can(x,y,z,img): 
    lathe('canb',(x,y,z),[(.022,.0),(.0262,.004),(.0264,.092),(.0235,.099),(.0238,.1015),(.0222,.1018),(.0218,.099),(.001,.099)],silver,rot=(m.pi/2,0,0)); N=48; v=[(.02655*m.cos(2*m.pi*i/N),.02655*m.sin(2*m.pi*i/N),h) for h in(.006,.090) for i in range(N+1)]; o=mesh('canl',v,[(i,i+1,N+2+i,N+1+i) for i in range(N)],mat('CanLabel',(1,1,1),.3,.4,img=img)); u=o.data.uv_layers.new(); u.data.foreach_set('uv',[q for i in range(N) for q in(i/N*2,0,(i+1)/N*2,0,(i+1)/N*2,1,i/N*2,1)]); o.location=(x,y,z); o.rotation_euler=(0,0,.6)
ring('cup',(-.115,.560,.690),.074,.074,.028,.036,.004,low,rot=(m.pi/2,0,0)); box('cuparm',(-.115,.615,.690),(.05,.07,.02),low); can(-.115,.560,.640,'can.png')
# ---- メーター(中身はゲーム側) ----
MT=E_('MT',(.345,.655,1.012),None,(m.radians(-9),0,0)); slab('mtb',(0,.016,0),.262,.100,.026,.020,low,MT,bv=.006); slab('mtg',(0,.0015,0),.252,.090,.003,.015,black,MT,bv=.0008); box('mtleg',(0,.05,-.045),(.17,.075,.05),low,MT,bv=.014)
loft('cowl',[(.64,1.066),(.632,1.071),(.65,1.076),(.70,1.071),(.76,1.03),(.80,.98)],.345-.150,.345+.150,pad,lambda x,y,z:(0,-.035*(abs(x-.345)/.15)**4),40)
# ---- ステアリング ----
COL=E_('COL',(.345,.42,.965),None,(m.radians(-24),0,0)); ST=E_('ST',(0,0,0),COL); RR=.182
NR=120; v=[]; f=[]
for i in range(NR):
    a=2*m.pi*i/NR; dg=(m.degrees(a))%360; flat=0; k=1+.10*(G((dg-25+180)%360-180,0,14)+G((dg-155+180)%360-180,0,14)); 
    for j in range(20): b=2*m.pi*j/20; r_=RR+.0148*k*m.cos(b); v.append((r_*m.cos(a),.0172*k*m.sin(b),r_*m.sin(a)))
mesh('rim',v,[(i*20+j,i*20+(j+1)%20,((i+1)%NR)*20+(j+1)%20,((i+1)%NR)*20+j) for i in range(NR) for j in range(20)],rim,ST)
for i in range(130): a=2*m.pi*i/130; box('rs',((RR-.0143)*m.cos(a),-.0045+.0006*(i%2),(RR-.0143)*m.sin(a)),(.0012,.0055,.0016),stitch,ST,(.5,-a,0),.0004,2)
def spoke(an,w0,w1):
    c=V((m.cos(an),0,m.sin(an))); t=V((-m.sin(an),0,m.cos(an))); v=[]
    pr=[(.045,w0,.020),(.09,w0*.9,.012),(.135,w1*1.05,.004),(.172,w1*1.35,.000)]
    for d,w,y in pr:
        for s_,yy in((-1,.010),(-.75,-.002),(0,-.005),(.75,-.002),(1,.010),(0,.018)): v.append(c*d+t*(s_*w)+V((0,y+yy,0)))
    o=mesh('spoke',v,[(i*6+j,i*6+(j+1)%6,(i+1)*6+(j+1)%6,(i+1)*6+j) for i in range(3) for j in range(6)],gloss,ST); q=o.modifiers.new('u','SUBSURF'); q.levels=q.render_levels=3
for a_,w0,w1 in((m.radians(-4),.036,.022),(m.radians(184),.036,.022),(m.radians(270),.030,.018)): spoke(a_,w0,w1)
pr=rrect(.150,.125,.045,10); hb=[]
for k,y in((1.02,.030),(1.03,.008),(.99,-.012),(.90,-.024),(.70,-.031),(.35,-.034),(.02,-.035)): hb+=[(x*k,y,z*k-.004) for x,z in pr]
K=len(pr); o=mesh('hub',hb,[(j*K+i,j*K+(i+1)%K,(j+1)*K+(i+1)%K,(j+1)*K+i) for j in range(6) for i in range(K)],pad,ST); q=o.modifiers.new('u','SUBSURF'); q.levels=q.render_levels=2
lathe('emb',(0,-.036,.010),[(.0165,.004),(.0165,-.0005),(.0150,-.002),(.0125,-.0005),(.001,-.0005)],chrome,ST); 
for s_ in(-1,1):
    slab('swp',(s_*.103,-.004,-.004),.040,.046,.010,.010,low,ST,(0,s_*.06,0),.002)
    for i in range(3): slab('sw',(s_*.103,-.0105,.010-i*.014),.028,.010,.004,.003,gloss,ST,(0,s_*.06,0),.001); slab('swi',(s_*.103,-.0130,.010-i*.014),.008,.0022,.0006,.0008,ice,ST,bv=.0002)
lathe('colm',(0,.10,-.008),[(.050,-.055),(.052,.0),(.058,.10),(.060,.18)],low,COL)
for s_ in(-1,1): curve('stalk',[(s_*.05,.075,.004),(s_*.12,.070,.012),(s_*.185,.058,.020)],.0072,low,COL); lathe('stk',(s_*.180,.058,.0195),[(.0088,-.018),(.0092,.012),(.0085,.018)],gloss,COL,(0,0,m.pi/2))
# ---- 窓まわり ----
WB,WT=V((0,1.12,.955)),V((0,.66,1.560)); UP=(WT-WB).normalized(); WL=(WT-WB).length; NN=V((1,0,0)).cross(UP); WS=E_('WS',WB); WS.rotation_euler=M((V((1,0,0)),UP,NN)).transposed().to_euler()
hw=lambda y:.735-.10*y/WL
def se(a,n): c,s=m.cos(a),m.sin(a); k=(abs(c)**n+abs(s)**n)**(-1/n); return c*k,s*k
NS=160
def wrg(k,n,y0=0,y1=WL): 
    out=[]
    for i in range(NS): c,s=se(2*m.pi*i/NS,n); y=(y0+y1)/2+s*(y1-y0)/2; out.append((c*(hw(y)+k),y))
    return out
def plate(n,inn,ou,z,a,t=.004): o=mesh(n,[(x,y,z) for x,y in inn]+[(x,y,z) for x,y in ou],[(i,(i+1)%NS,NS+(i+1)%NS,NS+i) for i in range(NS)],a,WS); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=t; return o
plate('frit',wrg(-.030,12,.030,WL-.045),wrg(.03,30,-.04,WL+.05),-.004,rub,.002)
for i in range(300):    # 黒セラミックのドット
    c,s=se(2*m.pi*i/300,12); y=WL/2-.0075+s*(WL-.075)/2; 
    for j,(d,r_) in enumerate(((.006,.0019),(.0115,.0013),(.016,.0008))):
        x=c*(hw(y)-.030-d); yy=y-(d*(1 if s>0 else -1) if abs(s)>.96 else 0)
        if (i+j)%2==0: o=mesh('dot',[(x+r_*m.cos(k*m.pi/4),yy+r_*m.sin(k*m.pi/4),-.004) for k in range(8)],[tuple(range(8))],rub,WS,False)
# Aピラー(布張り) と 天井
for s_ in(-1,1):
    P0=[V((s_*.775,1.14,.92)),V((s_*.745,.93,1.23)),V((s_*.690,.70,1.525)),V((s_*.665,.55,1.605))]; pts=cr([tuple(q) for q in P0],14); v=[]
    for p in pts:
        for j in range(16): b=2*m.pi*j/16; v.append((p[0]+.047*abs(m.cos(b))**.7*(1 if m.cos(b)>0 else -1),p[1]+.040*m.sin(b),p[2]+.018*m.sin(b)))
    mesh('pillar',v,[(i*16+j,i*16+(j+1)%16,(i+1)*16+(j+1)%16,(i+1)*16+j) for i in range(len(pts)-1) for j in range(16)],fabric)
    slab('tweet',(s_*.700,.935,1.045),.050,.060,.012,.024,low,rot=(.2,0,-s_*.75),bv=.004)
    for i in range(5): slab('tw',(s_*.6965,.9285,1.028+i*.0085),.030,.0022,.003,.001,rub,rot=(.2,0,-s_*.75),bv=.0004)
v=[]; NX,NY=40,30
for i in range(NX+1):
    for j in range(NY+1): x=-.82+1.64*i/NX; y=.70-1.5*j/NY; v.append((x,y,1.565+.075*sst(.70,.45,y)*(1-(abs(x)/.82)**6)-.05*(abs(x)/.82)**10))
mesh('roof',v,[(i*(NY+1)+j,i*(NY+1)+j+1,(i+1)*(NY+1)+j+1,(i+1)*(NY+1)+j) for i in range(NX) for j in range(NY)],fabric)
for s_ in(-1,1):
    slab('visor',(s_*.345,.585,1.585),.40,.150,.018,.030,fabric,rot=(m.radians(78),0,0),bv=.007); curve('vs',[(s_*.345-.2,.52,1.571),(s_*.345+.2,.52,1.571)],.0012,stitch)
box('maplamp',(0,.50,1.607),(.16,.12,.022),mid,bv=.009)
for s_ in(-1,1): slab('lamp',(s_*.042,.50,1.5945),.050,.060,.004,.008,white,rot=(m.pi/2,0,0))
# ルームミラー と ドラレコ
MR=E_('MR',(.03,.66,1.452),None,(m.radians(6),0,m.radians(10))); slab('mrb',(0,.010,0),.245,.066,.024,.028,low,MR,bv=.008); slab('mrg',(0,-.0025,0),.232,.054,.002,.023,mat('Mirror',(.75,.78,.80),.02,1),MR); curve('mrs',[(0,.03,.0),(0,.075,.05),(0,.05,.115)],.008,low,MR)
box('dr',(-.135,.755,1.475),(.075,.040,.045),low,rot=(.2,0,0),bv=.008); lathe('drl',(-.135,.782,1.473),[(.013,-.004),(.013,.010),(.009,.012)],gloss); curve('drw',[(-.17,.76,1.50),(-.35,.72,1.553),(-.62,.70,1.552)],.0022,rub)
# お守り
OM=E_('OM',(.03,.662,1.418)); curve('omh',[(0,0,.004),(.005,.002,-.02),(.0015,0,-.055)],.0012,white,OM); curve('omh2',[(0,0,.004),(-.006,.001,-.02),(-.0015,0,-.055)],.0012,white,OM)
card('om',(0,-.0036,-.089),.040,.062,mat('Omamori',(1,1,1),.7,grain=('weave',700),gs=.6,img='omamori.png'),OM,(0,.04,0)); slab('omb',(0,.0,-.089),.040,.062,.006,.005,mat('OmaRed',(.45,.012,.02),.75,grain=('weave',700),gs=.6),OM,(0,.04,0),.002); curve('omk',[(-.007,-.004,-.055),(.0,-.005,-.060),(.007,-.004,-.055),(.0,-.004,-.051),(-.007,-.004,-.055)],.0016,white,OM)
# ドア
for s_ in(-1,1):
    loft('door',[(.99,.930),(.985,.90),(.95,.80),(.95,.60),(.95,.45)],0,1,low,lambda x,y,z:(0,0),2).hide_render=True
    v=[]; pr=cr([(.765,.955),(.752,.950),(.742,.930),(.745,.89),(.735,.86),(.690,.835),(.688,.815),(.735,.800),(.745,.74),(.742,.60),(.742,.40)],7); n=len(pr); Y=[1.0-.05*i for i in range(40)]
    for y in Y:
        for x,z in pr: v.append((s_*x,y,z-.010*sst(.75,1.0,y)+.0*y))
    o=mesh('doorp',v,[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(len(Y)-1) for j in range(n-1)],pad); o.data.materials.append(mid); o.data.polygons.foreach_set('material_index',[1 if 21<=k%(n-1)<56 else 0 for k in range(len(o.data.polygons))])
    curve('dseal',[(s_*.768,1.02,.950),(s_*.768,.3,.965),(s_*.768,-.8,.975)],.006,rub); curve('dtrim',[(s_*.738,.93,.872),(s_*.738,.3,.872),(s_*.738,-.5,.872)],.0035,silver)
    for i in range(3): slab('pw',(s_*.700,.30-i*.05,.8375),.018,.030,.006,.004,gloss,rot=(m.pi/2-.25,0,0))
    curve('hand',[(s_*.735,.50,.90),(s_*.715,.47,.905),(s_*.712,.40,.905),(s_*.735,.37,.90)],.007,silver)
    curve('bpil',[(s_*.76,-.36,.90),(s_*.73,-.36,1.25),(s_*.66,-.36,1.60)],.055,fabric); curve('rail',[(s_*.690,.68,1.545),(s_*.705,.2,1.600),(s_*.70,-.9,1.600)],.026,fabric); curve('mseal',[(s_*.745,.90,1.02),(s_*.738,.80,1.24),(s_*.690,.58,1.52),(s_*.712,.2,1.570),(s_*.71,-.5,1.570)],.008,rub)
    # ドアミラー
    slab('dm',(s_*.93,.93,1.035),.20,.135,.10,.045,mat('BodyPaint',(.50,.52,.53),.25,.3,coat=1),rot=(0,0,-s_*.15),bv=.03); slab('dmg',(s_*.925,.876,1.035),.170,.105,.004,.035,mat('Mirror2',(.75,.78,.80),.02,1),rot=(0,0,s_*.35))
# ---- 生活感 ----
TB=E_('TB',(-.63,.80,.962),None,(0,0,.32)); box('tis',(0,0,.028),(.215,.112,.054),mat('TissueBox',(1,1,1),.55,img=None),TB,bv=.002); card('tisp',(0,-.0565,.028),.210,.050,mat('TissueArt',(1,1,1),.5,img='tissue.png'),TB)
v=[]; 
for i in range(26):
    for j in range(12): a=i/25*m.pi*2.0; k=j/11; r_=.010+.034*k*(1+.35*m.sin(a*3+1)); v.append((r_*m.cos(a)*1.3,r_*m.sin(a)*.55,.054+.062*k**.7*(1+.25*m.sin(a*2))+.006*noise.noise(V((a*2,k*4,0)))))
mesh('tissue',v,[(i*12+j,i*12+j+1,(i+1)*12+j+1,(i+1)*12+j) for i in range(25) for j in range(11)],paper,TB)
card('shaken',(.0,WL-.082,.0015),.058,.052,mat('Shaken',(1,1,1),.5,img='shaken.png'),WS,(-m.pi/2,0,0)); card('koshin',(.075,WL-.080,.0015),.045,.045,mat('Tenken',(1,1,1),.5,img='tenken.png'),WS,(-m.pi/2,0,0))
card('receipt',(-.345,.632,.835),.058,.12,mat('Receipt',(1,1,1),.8,img='receipt.png'),None,(m.radians(-14),.10,.05))
card('memo',(.585,.640,.845),.052,.052,mat('Memo',(1,1,1),.8,img='memo.png'),None,(m.radians(-6),.06,.12))
# シート
for s_ in(-1,1):
    o=mesh('seatb',[(s_*.36+x*.245*(1-.18*k),y-.55+.0*k-.13*k,.45+.62*k) for k in(0,.33,.66,1) for x,y in((-1,.10),(-.8,.20),(0,.165),(.8,.20),(1,.10),(.9,0),(0,-.03),(-.9,0))],[(k*8+j,k*8+(j+1)%8,k*8+8+(j+1)%8,k*8+8+j) for k in range(3) for j in range(8)]+[tuple(range(24,32))],seatf); q=o.modifiers.new('u','SUBSURF'); q.levels=q.render_levels=3
carpet=mat('Carpet',(.022,.022,.023),1,grain=('noise',500),gs=1,sheen=.3); box('floor',(0,.2,.10),(1.9,2.8,.05),carpet); box('fire',(0,1.05,.4),(1.8,.05,.9),carpet); [box('side',(q*.80,.2,.35),(.05,2.6,.62),carpet) for q in(-1,1)]; [slab('fmat',(q*.38,.45,.129),.46,.62,.008,.05,rub,rot=(m.pi/2,0,0)) for q in(-1,1)]
# ---- ケーキの台(箱のふたと中身はゲーム側) ----
CK=E_('CAKE',(-.100,.800,.9705)); slab('mat',(0,0,.0015),.300,.270,.003,.012,rub,CK,(m.pi/2,0,0),.0008); slab('board',(0,0,.0060),.252,.232,.006,.004,white,CK,(m.pi/2,0,0),.001); slab('gold',(0,0,.0096),.236,.216,.0012,.004,gold,CK,(m.pi/2,0,0),.0004)
for x,y,rz,l in((-.118,-.128,.08,.085),(.112,-.126,-.10,.080),(-.140,.05,1.5,.085),(.140,.045,1.62,.085)):
    v=[]; 
    for i in range(13):
        k=i/12-.5; d=k*l; z=.0092 if d>.012 else (.0092*sst(-.012,.012,d)+.0004)
        for w in(-.019,-.006,.006,.019): v.append((w+.0006*noise.noise(V((i,w*90,1))),d,z+.0006*noise.noise(V((i*.9,w*120,3)))))
    sg=1 if abs(rz)<1 else (1 if x<0 else -1); o=mesh('tape',v,[(i*4+j,i*4+j+1,i*4+5+j,i*4+4+j) for i in range(12) for j in range(3)],greenT,CK); o.location=(x,y,0); o.rotation_euler=(0,0,rz if abs(rz)<1 else (-m.pi/2+.06 if x<0 else m.pi/2-.05))
# ---- 運転手 ----
if MODE in('wheel','test'):
    S.frame_end=125
    for fr,a in((1,0),(30,0),(50,-62),(65,-62),(115,62)): ST.rotation_euler=(0,m.radians(a),0); ST.keyframe_insert('rotation_euler',frame=fr)
    driver.build(here,COL,ST,RR,(.345,-.035,.560),dict(glove=glove,shirt=shirt,jacket=jacket),125,None)
# ---- 光 ----
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); tc=nd(t,'ShaderNodeTexCoord'); sx=nd(t,'ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'],sx.inputs[0]); rp=nd(t,'ShaderNodeValToRGB'); e=rp.color_ramp.elements
e[0].position=.46; e[0].color=(.045,.052,.045,1); e[1].position=.80; e[1].color=(.92,.98,1.05,1); q=e.new(.505); q.color=(.085,.095,.085,1); q=e.new(.60); q.color=(.36,.42,.44,1)
ma=nd(t,'ShaderNodeMath',operation='MULTIPLY_ADD'); ma.inputs[1].default_value=.5; ma.inputs[2].default_value=.5; t.links.new(sx.outputs[2],ma.inputs[0]); t.links.new(ma.outputs[0],rp.inputs[0]); bg=nd(t,'ShaderNodeBackground',_Strength=.10); t.links.new(rp.outputs[0],bg.inputs[0]); o_=nd(t,'ShaderNodeOutputWorld'); t.links.new(bg.outputs[0],o_.inputs[0])
def area(loc,to,en,sz,col): l=bpy.data.lights.new('a','AREA'); l.energy=en; l.size=sz; l.color=col; o=bpy.data.objects.new('a',l); C.objects.link(o); o.location=loc; o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=False; return o
NB=(MODE=='back')
def rect(loc,to,en,w_,h_,col):
    o=area(loc,to,en,w_,col); o.data.shape='RECTANGLE'; o.data.size_y=h_; return o
if NB:   # 後ろの車のヘッドライトが差し込んだ時だけの光
    w.node_tree.nodes['Background'].inputs[1].default_value=0
    for q in(-.45,.45): area((q-.25,-6.0,1.10),(q*.6,.6,1.12),900,.12,(1,.86,.66))
else:
    rect((-.02,.585,.893),(-.02,-.6,1.05),.55,.21,.12,(.45,.72,1))            # ナビの光
    rect((.345,.635,1.012),(.345,-.4,1.15),.32,.22,.07,(.62,.85,1))          # メーターの光
    area((-.02,.60,.742),(-.02,.2,.76),.03,.12,(1,.55,.2))                     # エアコンの照明
    rect((0,2.6,.55),(0,.9,1.3),16,2.4,.5,(1,.88,.70))                          # 路面に返った前照灯
    area((-1.6,.2,2.2),(-.2,.6,.95),5,.6,(.50,.62,.95)); area((.1,-.75,1.35),(0,.7,.85),.55,.6,(.60,.76,1))                       # 月あかり
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); C.objects.link(cam); S.camera=cam; cd.clip_start=.02
r=S.render; r.engine='CYCLES'; r.resolution_x=r.resolution_y=SIZE; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
c=S.cycles; c.samples=SPP; c.adaptive_threshold=.015; c.use_denoising=True; c.max_bounces=8; c.sample_clamp_indirect=6
P=bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type='METAL'; P.get_devices()
for d in P.devices: d.use=d.type=='METAL'
c.device='GPU'; c.denoising_use_gpu=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=1.05
cam.location=EYE; cam.rotation_euler=(m.radians(90+PITCH),0,0); cd.angle=m.radians(FOV)
import json; json.dump({k:[list(q) for q in o.matrix_world] for k,o in dict(NAV=NAV,MT=MT,CK=CK,WS=WS,COL=COL).items()}|dict(eye=EYE,pitch=PITCH,fov=FOV,WL=WL),open(OUT/'rig.json','w')) if bpy.context.view_layer.update() is None else 0
STEER=[o for o in ST.children_recursive]; DRV=[o for o in C.objects if o.name.split('.')[0] in('GLOVES','SHIRT','JACKET')]
def go(p): r.filepath=str(p); bpy.ops.render.render(write_still=True); print('DONE',p,flush=True)
if MODE in('cock','back'):
    for o in STEER: o.hide_render=True
    go(OUT/(MODE+'.png'))
elif MODE=='test':
    for f in range(1,int(A[4])+1): S.frame_set(f)
    go(OUT/'test.png')
elif MODE=='wheel':     # 65f:-75度 … 115f:+75度 を 31枚
    for o in C.objects:
        if o.type in('MESH','CURVE') and o not in STEER and o not in DRV and o.name!='BODY': o.visible_camera=False
    r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=.42,1,0,.60
    for f in range(1,116):
        S.frame_set(f)
        if f>=65 and (f-65)%2==0 and (len(A)<5 or f in map(int,A[4].split(','))): go(OUT/f'w{(f-65)//2:02d}.png')
elif MODE=='env':
    for o in STEER: o.hide_render=False
    CK.hide_render=True; r.film_transparent=False; cd.type='PANO'; cd.panorama_type='EQUIRECTANGULAR'; cam.location=(-.100,.80,1.05); cam.rotation_euler=(m.pi/2,0,0); r.resolution_x,r.resolution_y=SIZE*2,SIZE; r.image_settings.file_format='HDR'; r.image_settings.color_mode='RGB'; S.view_settings.view_transform='Standard'; go(OUT/'env.hdr')
print('ALLDONE',flush=True)
