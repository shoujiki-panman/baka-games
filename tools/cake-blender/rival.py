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
for i in range(5): box('carr',(-.5+i*.25,1.7,1.32),(.23,.5,.32),mat('Crate',R.choice([(.55,.30,.03),(.04,.22,.42),(.50,.05,.04)]),.6),K,bv=.01)
# 家

# 後ろ姿: あおり、尾灯、ナンバー、荷台の大根
TL=mat('Tail',(1,.02,.012),.3,em=9); TLd=mat('TailD',(.35,.01,.01),.25,coat=1); DK=mat('Daikon',(.80,.80,.74),.5,sss=.15); LF=mat('Leaf',(.10,.26,.05),.7)
slab('gate',(0,2.955,.95),1.42,.34,.035,.02,BODY,K,bv=.006)
for k in range(3): box('rib',(0,2.985,.86+k*.09),(1.30,.012,.018),BODY,K,bv=.004)
for s_ in(-1,1):
    slab('tlb',(s_*.585,2.99,.60),.21,.115,.04,.012,rub,K); slab('tl',(s_*.625,3.015,.60),.10,.085,.012,.010,TL,K); slab('tl2',(s_*.525,3.015,.60),.07,.085,.012,.010,OR,K)
    lathe('tyr',(s_*.60,2.25,.27),[(.27,-.08),(.28,-.06),(.28,.06),(.27,.08)],rub,K,(0,0,m.pi/2)); box('mudf',(s_*.60,2.62,.32),(.22,.008,.30),rub,K); box('hook',(s_*.72,2.6,.80),(.02,.04,.03),STEEL,K)
slab('rbmp',(0,2.97,.42),1.30,.07,.05,.02,STEEL,K); o=card('rpl',(0,2.999,.485),.33,.165,PL,K); o.rotation_euler=(0,0,m.pi); slab('rw',(0,1.31,1.42),1.05,.36,.02,.03,GL,K); box('cabb',(0,1.25,1.05),(1.36,.05,1.36),BODY,K,bv=.02)
import mathutils
for i in range(46):
    x=R.uniform(-.60,.60); z=1.16+.22*(1-abs(x))*R.random()+.05; y=R.uniform(1.75,2.70); o=lathe('dk',(x,y,z),[(.004,-.20),(.022,-.15),(.038,-.05),(.042,.06),(.036,.14),(.012,.165)],DK,K,(R.uniform(-.35,.35),0,R.uniform(-.5,.5)),N=16)
    for q_ in range(3): curve('lf',[(0,.16,0),(R.uniform(-.05,.05),.26,.03),(R.uniform(-.09,.09),.34,-.03)],.007,LF,o)
H=E_('H'); W_=mat('Siding',(.55,.50,.42),.85,var=.05); W2=mat('Siding2',(.16,.13,.11),.8); RF=mat('Roof',(.045,.048,.055),.55); LIT=mat('Lit',(1,.72,.36),.6,em=5); LIT2=mat('Lit2',(1,.80,.52),.6,em=3); FR=mat('Fr',(.05,.05,.05),.4); DR=mat('Door',(.16,.075,.035),.45); CON=mat('Con',(.22,.22,.215),.8,grain=('noise',30),gs=.6)
box('b',(0,4,1.45),(8.4,7,2.9),W_,H,bv=.02); box('b2',(-1.0,4.2,4.3),(6.2,6.4,2.8),W2,H,bv=.02)
for k in range(60): box('sd',(0,.488,.12+k*.047 if k<60 else 0),(8.4,.02,.006),W2,H,bv=.001,s=2)
def gable(cx,w,z,h,y0,y1): mesh('g',[(cx-w/2,y0,z),(cx+w/2,y0,z),(cx,y0,z+h),(cx-w/2,y1,z),(cx+w/2,y1,z),(cx,y1,z+h)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2)],RF,H,False)
gable(-1.0,7.4,5.68,1.5,.6,8); mesh('eave',[(-4.6,.0,2.95),(4.6,.0,2.95),(4.6,1.4,3.35),(-4.6,1.4,3.35),(-4.6,.0,2.86),(4.6,.0,2.86)],[(0,1,2,3),(0,4,5,1)],RF,H,False)
def win(x,z,w,h,a,y=.47):
    slab('wf',(x,y,z),w+.12,h+.12,.10,.01,FR,H); slab('wg',(x,y-.04,z),w,h,.03,.004,a,H); box('wm',(x,y-.06,z),(.045,.03,h),FR,H); 
    for q in(-1,1): 
        vv=[]; 
        for i in range(17): vv+= [(x+q*(w/2-.02-i*w*.012),y-.058+.008*m.sin(i*2.2),z-h/2+.03),(x+q*(w/2-.02-i*w*.012),y-.058+.008*m.sin(i*2.2),z+h/2-.02)]
        mesh('cur',vv,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(16)],LIT2,H)
win(-2.6,1.45,2.3,1.75,LIT); win(-2.6,4.2,1.5,1.1,LIT2,.97); win(.6,4.2,1.5,1.1,FR,.97)
slab('door',(.55,.46,1.12),.98,2.15,.08,.01,DR,H); slab('dg',(.32,.41,1.25),.10,1.4,.02,.005,LIT2,H); curve('dh',[(.86,.36,.9),(.86,.34,1.0),(.86,.34,1.35),(.86,.36,1.45)],.014,silver,H); lathe('pl',(1.35,.40,2.0),[(.07,.02),(.09,-.05),(.07,-.10),(.001,-.11)],mat('Pl',(1,.8,.5),.5,em=30),H)
box('shut',(3.05,.46,1.25),(2.4,.08,2.4),mat('Shut',(.42,.43,.42),.5),H)
for k in range(22): box('sl',(3.05,.412,.12+k*.108),(2.38,.02,.012),FR,H,bv=.002,s=2)
box('drv',(0,-1.5,.02),(9.5,4,.06),CON,H); 
for x,w in((-3.2,3.2),(4.6,.5)): box('wall',(x-.4,-2.6,.55),(w,.16,1.1),CON,H,bv=.01)
card('np',(-1.72,-2.70,.85),.30,.16,PL,H)

hid=lambda E,h:[setattr(o,'hide_render',h) for o in E.children_recursive]
hid(H,True)
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.35,.48,.80,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.035
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); C.objects.link(cam); S.camera=cam; cd.sensor_fit='HORIZONTAL'; cd.angle=2*m.atan(1.9/13)
for q_ in(-.55,.55):    # 自分の車のヘッドライトが当たっている
    l=bpy.data.lights.new('hl','SPOT'); l.energy=1500; l.color=(1,.88,.68); l.spot_size=.6; l.spot_blend=.8; l.shadow_soft_size=.07; o=bpy.data.objects.new('hl',l); C.objects.link(o); o.location=(q_,17,.66); o.rotation_euler=(V((0,2.5,.75))-o.location).to_track_quat('-Z','Y').to_euler(); o.parent=None
r=S.render; r.engine='CYCLES'; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.resolution_x,r.resolution_y=640,400; c=S.cycles; c.samples=110; c.use_denoising=True
P=bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type='METAL'; P.get_devices()
for d in P.devices: d.use=d.type=='METAL'
c.device='GPU'; S.view_settings.view_transform='AgX'; S.view_settings.exposure=.4
cam.location=(0,16.0,1.3); cam.rotation_euler=(V((0,1.5,1.0))-cam.location).to_track_quat('-Z','Y').to_euler()
RT=E_('RT',(0,1.55,0)); K.parent=RT; K.location=(0,-1.55,0)
for i in range(17):
    RT.rotation_euler=(0,0,m.radians(-56+7*i)); r.filepath=str(OUT/f'rk{i:02d}.png'); bpy.ops.render.render(write_still=True); print('DONE',i,flush=True)
print('ALLDONE',flush=True)
