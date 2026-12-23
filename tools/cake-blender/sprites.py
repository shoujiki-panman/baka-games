# 雨の林道ラリー 6秒ワンカット。rig.py(型)の道の関数・親子関係・24fps/144fを引き継いだ完成版
# blender -b -P rally.py -- [blend保存先] [解像度%] [samples] [frames: 1,7,13 or 1-144] [出力dir]
import bpy, math as m, random, sys, numpy as np
from mathutils import Vector as V, Matrix as M, Euler, noise
from pathlib import Path
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
here=Path(__file__).resolve().parent
BL='-' if A else str(here/'rally.blend'); PCT=int(A[1]) if len(A)>1 else 100
SPP=int(A[2]) if len(A)>2 else 96; FR=A[3] if len(A)>3 else ''; OUT=Path(A[4]) if len(A)>4 else here/'frames'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.edit.keyframe_new_interpolation_type='LINEAR'
S=bpy.context.scene; C=S.collection; R=random.Random(17); N=np.random.default_rng(17)
FPS=24; END=144; SPEED=16; T=1.0
S.render.fps=FPS; S.frame_end=END
# ---------- 道 ----------
def rx(y): return 5*m.sin(y/22)
def ryaw(y): return -m.atan(5/22*m.cos(y/22))
def rz(y): return .9*m.sin(y/37+.6)+.35*m.sin(y/17)
def ground(u,y):
    a=abs(u); h=rz(y)-.012*u*u*(a<3)-.108*(a>=3)
    if a>3: h-=.28*m.exp(-((a-4.1)/.7)**2)*min(1,(a-3)/.6)
    if a>4.6:
        k=min(1,(a-4.6)/6); n=noise.noise(V((u*.09,y*.05,3)))
        h+=k*((1.5 if u>0 else .7)+1.8*n)+max(0,a-9)*(.10 if u>0 else .03)
        h+=.12*noise.noise(V((u*.7,y*.7,1)))
    return h
# ---------- 素材 ----------
FOG=(.55,.63,.68)
def nodes(name):
    a=bpy.data.materials.new(name); a.use_nodes=True; t=a.node_tree; t.nodes.clear(); return a,t
def nd(t,k,**kw):
    n=t.nodes.new(k)
    for a,v in kw.items():
        if a.startswith('_'): n.inputs[a[1:].replace('_',' ')].default_value=v
        else: setattr(n,a,v)
    return n
def math(t,op,a,b=None,c=None,clamp=False):
    n=t.nodes.new('ShaderNodeMath'); n.operation=op; n.use_clamp=clamp
    for i,v in enumerate((a,b,c)):
        if v is None: continue
        if isinstance(v,(int,float)): n.inputs[i].default_value=v
        else: t.links.new(v,n.inputs[i])
    return n.outputs[0]
def ramp(t,fac,stops):
    n=t.nodes.new('ShaderNodeValToRGB'); e=n.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for x,(p,c) in zip(e,stops): x.position=p; x.color=(*c,1) if len(c)==3 else c
    t.links.new(fac,n.inputs[0]); return n.outputs[0]
def mixc(t,f,a,b):
    n=t.nodes.new('ShaderNodeMix'); n.data_type='RGBA'
    for s,v in ((n.inputs[0],f),(n.inputs[6],a),(n.inputs[7],b)):
        if isinstance(v,(int,float)): s.default_value=v
        elif isinstance(v,tuple): s.default_value=(*v,1)
        else: t.links.new(v,s)
    return n.outputs[2]
def tex(t,scale,vec=None,detail=4,rough=.55):
    n=nd(t,'ShaderNodeTexNoise',_Scale=scale,_Detail=detail,_Roughness=rough)
    if vec: t.links.new(vec,n.inputs['Vector'])
    return n.outputs[0]
def empty(name,loc=(0,0,0),par=None):
    o=bpy.data.objects.new(name,None); C.objects.link(o); o.location=loc; o.parent=par; return o
CAR=empty('CAR')
def out_fog(a,t,sh):   # 車からの距離で霧に溶かす
    tc=nd(t,'ShaderNodeTexCoord',object=CAR); L=nd(t,'ShaderNodeVectorMath',operation='LENGTH')
    t.links.new(tc.outputs['Object'],L.inputs[0])
    d=math(t,'MAXIMUM',math(t,'SUBTRACT',L.outputs['Value'],6),0)
    f=math(t,'SUBTRACT',1,math(t,'EXPONENT',math(t,'MULTIPLY',d,0)))
    e=nd(t,'ShaderNodeEmission',_Color=(*FOG,1),_Strength=.95); x=nd(t,'ShaderNodeMixShader')
    t.links.new(f,x.inputs[0]); t.links.new(sh,x.inputs[1]); t.links.new(e.outputs[0],x.inputs[2])
    o=nd(t,'ShaderNodeOutputMaterial'); t.links.new(x.outputs[0],o.inputs[0])
    try: a.cycles.emission_sampling='NONE'
    except Exception: pass
def simple(name,col,rough=.5,metal=0,bump=0,bscale=300,em=0,coat=0,fog=False,sheen=0):
    a,t=nodes(name); p=nd(t,'ShaderNodeBsdfPrincipled',_Base_Color=(*col,1),_Roughness=rough,_Metallic=metal,_Coat_Weight=coat,_Sheen_Weight=sheen)
    if em: p.inputs['Emission Color'].default_value=(*col,1); p.inputs['Emission Strength'].default_value=em
    if bump:
        tc=nd(t,'ShaderNodeTexCoord'); b=nd(t,'ShaderNodeBump',_Strength=bump,_Distance=.002)
        t.links.new(tex(t,bscale,tc.outputs['Object'],3),b.inputs['Height']); t.links.new(b.outputs[0],p.inputs['Normal'])
    if fog: out_fog(a,t,p.outputs[0])
    else: o=nd(t,'ShaderNodeOutputMaterial'); t.links.new(p.outputs[0],o.inputs[0])
    return a
def leafmat(name,cols,tr=.35,rough=.45):
    a,t=nodes(name); oi=nd(t,'ShaderNodeObjectInfo'); g=nd(t,'ShaderNodeNewGeometry')
    f=math(t,'FRACT',math(t,'ADD',math(t,'MULTIPLY',oi.outputs['Random'],.8),math(t,'MULTIPLY',g.outputs['Random Per Island'],.2)))
    c=ramp(t,f,[(i/(len(cols)-1),k) for i,k in enumerate(cols)])
    p=nd(t,'ShaderNodeBsdfPrincipled',_Roughness=rough); l=nd(t,'ShaderNodeBsdfTranslucent'); x=nd(t,'ShaderNodeMixShader',_Fac=tr)
    for q in (p.inputs['Base Color'],l.inputs['Color']): t.links.new(c,q)
    t.links.new(p.outputs[0],x.inputs[1]); t.links.new(l.outputs[0],x.inputs[2]); out_fog(a,t,x.outputs[0]); return a
bark=simple('Bark',(.055,.042,.034),.8,fog=True,bump=1,bscale=14)
birchbark=simple('BirchBark',(.42,.40,.37),.7,fog=True)
needle=leafmat('Needle',[(.012,.030,.016),(.020,.045,.020),(.028,.050,.022),(.016,.036,.024)],.15)
yellow=leafmat('Autumn',[(.10,.13,.02),(.28,.20,.025),(.36,.20,.02),(.30,.11,.015),(.13,.14,.03)])
green=leafmat('Bush',[(.03,.07,.018),(.06,.10,.02),(.13,.12,.025),(.045,.08,.02)])
grass=leafmat('Grass',[(.08,.11,.03),(.20,.17,.06),(.26,.20,.085),(.12,.14,.04)],.3,.35)
black=simple('Trim',(.016,.017,.019),.55,bump=.6,bscale=420)
plastic=simple('Plastic',(.010,.011,.012),.32)
rubber=simple('Rubber',(.008,.008,.009),.7)
suede=simple('Suede',(.018,.018,.019),.95,bump=1,bscale=600,sheen=.3)
tube=simple('Cage',(.045,.050,.055),.38,coat=.3)
metalm=simple('Metal',(.45,.46,.48),.3,1)
orange=simple('Orange',(.75,.17,.02),.5)
red=simple('RedButton',(.55,.02,.015),.35,coat=.5)
helmetm=simple('Helmet',(.62,.64,.64),.18,coat=1); teal=simple('HelmetTeal',(.01,.16,.18),.18,coat=1)
_t=helmetm.node_tree; _tc=nd(_t,'ShaderNodeTexCoord'); _sx=nd(_t,'ShaderNodeSeparateXYZ'); _t.links.new(_tc.outputs['Object'],_sx.inputs[0])
_w=math(_t,'SUBTRACT',math(_t,'DIVIDE',_sx.outputs[2],.148),math(_t,'MULTIPLY',_sx.outputs[1],1.9))   # 斜めの塗り分け
_b=lambda a_,b_:math(_t,'MULTIPLY',math(_t,'GREATER_THAN',_w,a_),math(_t,'LESS_THAN',_w,b_))
_t.links.new(mixc(_t,_b(-.18,-.12),mixc(_t,_b(-.50,-.22),(.62,.64,.64),(.01,.16,.18)),(.75,.17,.02)),next(q for q in _t.nodes if q.type=='BSDF_PRINCIPLED').inputs['Base Color'])
visor=simple('Visor',(.006,.007,.009),.06,coat=1)
suit=simple('Suit',(.030,.036,.050),.85,bump=.8,bscale=900,sheen=.35)
glove=simple('Glove',(.23,.235,.24),.85,bump=1,bscale=260,sheen=.2)
amber=simple('AmberLED',(1,.20,.01),.4,em=1.4); greenL=simple('GreenLED',(.03,.9,.18),.4,em=.8); dimL=simple('DimLED',(.03,.03,.03),.3)
reflector=simple('Reflector',(1,.16,.008),.3,em=2.2,fog=True); post=simple('Post',(.55,.56,.55),.5,fog=True)
# ---------- メッシュ補助 ----------
def mesh(name,v,f,mats,par=None,mi=None,smooth=False,link=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,q)) for q in v],[],f)
    for a in (mats if isinstance(mats,(list,tuple)) else [mats]): me.materials.append(a)
    if mi is not None: me.polygons.foreach_set('material_index',mi)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.update(); o=bpy.data.objects.new(name,me)
    if link: C.objects.link(o)
    o.parent=par; return o
def bevel(o,w=.006,s=3):
    b=o.modifiers.new('bevel','BEVEL'); b.width=w; b.segments=s; b.limit_method='ANGLE'
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
def box(name,loc,size,a,par=None,rot=(0,0,0),bv=.006):
    x,y,z=[q/2 for q in size]
    o=mesh(name,[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],a,par)
    o.location=loc; o.rotation_euler=rot
    return bevel(o,min(bv,min(size)*.35))
def cyl(name,loc,r,h,a,par=None,rot=(0,0,0),r2=None,n=28):
    r2=r if r2 is None else r2; v=[];f=[]
    for z,q in((-h/2,r),(h/2,r2)): v+=[(q*m.cos(2*m.pi*i/n),q*m.sin(2*m.pi*i/n),z) for i in range(n)]
    f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
    o=mesh(name,v,f,a,par); o.location=loc; o.rotation_euler=rot; return bevel(o,min(r,h)*.2,2)
def curve(name,pts,r,a,par=None,cyc=False,poly=False,res=6):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.resolution_u=10; c.use_fill_caps=True
    s=c.splines.new('POLY' if poly else 'BEZIER')
    if poly:
        s.points.add(len(pts)-1)
        for p,q in zip(s.points,pts): p.co=(*q,1)
        s.use_smooth=True
    else:
        s.bezier_points.add(len(pts)-1)
        for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    s.use_cyclic_u=cyc; c.materials.append(a); o=bpy.data.objects.new(name,c); C.objects.link(o); o.parent=par; return o
def blob(name,lines,vox,a,par=None,smooth=6,wr=0):   # 球を連ねてボクセルで一体化(手・腕・胴)
    import bmesh
    bm=bmesh.new()
    for pts in lines:
        for (p,r),(q,s) in zip(pts,pts[1:]):
            d=(V(q)-V(p)).length; n=max(2,int(d/(min(r,s)*.45))+1)
            for i in range(n):
                k=i/(n-1); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r+(s-r)*k,matrix=M.Translation(V(p).lerp(V(q),k)))
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); C.objects.link(o)
    q=o.modifiers.new('r','REMESH'); q.mode='VOXEL'; q.voxel_size=vox; q.use_smooth_shade=True
    q=o.modifiers.new('s','SMOOTH'); q.iterations=smooth; q.factor=.5
    dg=bpy.context.evaluated_depsgraph_get(); nm=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=nm
    if wr:   # 布のしわ: 腕軸(+Y)まわりの斜めうねり
        nm.update(); co=[(q.co.copy(),q.normal.copy()) for q in nm.vertices]
        for q,(c_,n_) in zip(nm.vertices,co):
            w_=noise.noise(V((c_.x*16,c_.y*34+c_.x*22,c_.z*16)))+.5*noise.noise(V((c_.x*34,c_.y*75-c_.z*40,c_.z*34)))
            q.co=c_+n_*wr*(1-2*abs(w_))
        nm.update()
    nm.materials.clear(); nm.materials.append(a); o.parent=par; return o
# ---------- 地面と路面 ----------
us=sorted(set([round(q*.25,3) for q in range(-28,29)]+[s*q for s in(-1,1) for q in(7.6,8.4,9.4,10.6,12,14,16.5,19.5,23,27,32,38,46,56,70)]))
ys=[-24+.5*i for i in range(620)]; W=len(us)
v=[(rx(y)+u,y,ground(u,y)) for y in ys for u in us]
f=[(j*W+i,j*W+i+1,(j+1)*W+i+1,(j+1)*W+i) for j in range(len(ys)-1) for i in range(W-1)]
a,t=nodes('Ground')
at=nd(t,'ShaderNodeAttribute',attribute_name='lat'); u=at.outputs['Fac']; geo=nd(t,'ShaderNodeNewGeometry'); P=geo.outputs['Position']
st=nd(t,'ShaderNodeVectorMath',operation='MULTIPLY'); st.inputs[1].default_value=(1,.22,1); t.links.new(P,st.inputs[0]); PS=st.outputs[0]
big=tex(t,.55,PS,3); mid=tex(t,2.6,P,5,.65); fine=tex(t,55,P,3,.7); grit=nd(t,'ShaderNodeTexVoronoi',_Scale=75); t.links.new(P,grit.inputs['Vector'])
au=math(t,'ABSOLUTE',u); aw=math(t,'ADD',au,math(t,'MULTIPLY',math(t,'SUBTRACT',mid,.5),1.1))
rut=math(t,'EXPONENT',math(t,'MULTIPLY',math(t,'POWER',math(t,'DIVIDE',math(t,'SUBTRACT',math(t,'ABSOLUTE',math(t,'SUBTRACT',au,.0)),.85),.42),2),-1))
wet=math(t,'ADD',math(t,'MULTIPLY',rut,.40),math(t,'MULTIPLY',math(t,'SUBTRACT',big,.33),2.2),clamp=True)     # 1=水たまり
pud=nd(t,'ShaderNodeMapRange',interpolation_type='SMOOTHSTEP',_From_Min=.48,_From_Max=.74); t.links.new(wet,pud.inputs[0]); pud=pud.outputs[0]
asp=mixc(t,fine,(.022,.024,.026),(.075,.077,.078)); asp=mixc(t,math(t,'MULTIPLY',pud,.75),asp,(.018,.020,.021))
line=math(t,'MULTIPLY',math(t,'LESS_THAN',math(t,'ABSOLUTE',math(t,'SUBTRACT',au,2.62)),.05),math(t,'MULTIPLY',math(t,'SUBTRACT',mid,.38),4,clamp=True))
asp=mixc(t,math(t,'MULTIPLY',line,.7),asp,(.42,.43,.42))
gravel=mixc(t,grit.outputs['Distance'],(.16,.13,.10),(.055,.045,.036))
moss=ramp(t,mid,[(.3,(.030,.028,.012)),(.48,(.055,.062,.018)),(.62,(.11,.085,.03)),(.75,(.05,.036,.018))])
def sm(x,a0,b0):
    q=nd(t,'ShaderNodeMapRange',interpolation_type='SMOOTHSTEP',_From_Min=a0,_From_Max=b0); t.links.new(x,q.inputs[0]); return q.outputs[0]
g1=sm(aw,2.75,2.95); g2=sm(aw,3.5,4.0)
col=mixc(t,g2,mixc(t,g1,asp,gravel),moss)
rr=math(t,'SUBTRACT',.36,math(t,'MULTIPLY',pud,.31)); rg=math(t,'ADD',math(t,'MULTIPLY',g1,.35),rr)
p=nd(t,'ShaderNodeBsdfPrincipled',_IOR=1.36); t.links.new(col,p.inputs['Base Color']); t.links.new(rg,p.inputs['Roughness'])
hh=math(t,'MULTIPLY',math(t,'ADD',math(t,'MULTIPLY',grit.outputs['Distance'],.7),fine),math(t,'SUBTRACT',1,math(t,'MULTIPLY',pud,.96)))
b1=nd(t,'ShaderNodeBump',_Strength=.55,_Distance=.012); t.links.new(hh,b1.inputs['Height']); t.links.new(b1.outputs[0],p.inputs['Normal'])
out_fog(a,t,p.outputs[0])
G=mesh('GROUND',v,f,a,smooth=True); q=G.data.attributes.new('lat','FLOAT','POINT'); q.data.foreach_set('value',[u_ for y in ys for u_ in us])
# ---------- 植生 ----------
class Q:
    def __init__(s): s.v=[];s.f=[];s.m=[]
    def quad(s,p,d,w,mi=0,tip=.35):   # p から d 方向の細い葉
        i=len(s.v); s.v+=[p-w,p+w,p+d+w*tip,p+d-w*tip]; s.f.append((i,i+1,i+2,i+3)); s.m.append(mi)
    def stick(s,pts,r0,r1,mi,n=5):
        i=len(s.v)
        for k,p in enumerate(pts):
            r=r0+(r1-r0)*k/(len(pts)-1)
            s.v+=[p+V((r*m.cos(2*m.pi*j/n),r*m.sin(2*m.pi*j/n),0)) for j in range(n)]
        for k in range(len(pts)-1):
            for j in range(n): s.f.append((i+k*n+j,i+k*n+(j+1)%n,i+(k+1)*n+(j+1)%n,i+(k+1)*n+j)); s.m.append(mi)
    def obj(s,name,mats): return mesh(name,s.v,s.f,mats,mi=s.m,link=False)
def rv(k=1): return V((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized()*k
def conifer(H,bare,Lm):
    q=Q(); lean=V((R.uniform(-.02,.02),R.uniform(-.02,.02),1)); q.stick([lean*(H*k/8) for k in range(9)],H*.013+.03,.015,1,7)
    z=H*bare*.5
    while z<H*.985:
        k=z/H; live=k>bare; L=Lm*(1-k)**.75*(1 if live else .35)+.12
        for _ in range(R.choice((3,4,5)) if live else 1):
            az=R.uniform(0,2*m.pi); l=L*R.uniform(.65,1.1); d=V((m.cos(az),m.sin(az),0)); sd=V((-d.y,d.x,0)); o=lean*z
            pt=lambda s:o+d*(l*s)+V((0,0,l*(.10*s-.42*s*s+.14*s**4)*(1.2-k*.8)))
            q.stick([pt(0),pt(.5),pt(1)],.018*(1.1-k)+.004,.003,1,3)
            if not live: continue
            s=.12
            while s<1.02:
                b=pt(s); tl=(.42*(1-s)+.16)*min(1,l*.6+.25)
                for sg in(-1,1):
                    td=(sd*sg+d*.75+V((0,0,-.32))).normalized()
                    for e in range(3):
                        c=b+td*(tl*e/3); q.quad(c,(td+rv(.35))*tl*.55,(d*.7+rv(.6))*.028)
                q.quad(b,(d+V((0,0,-.5))+rv(.3))*.2,rv(.03)); s+=.15/max(.6,l)
        z+=(.13+.09*R.random()) if live else .4
    return q.obj('conifer',[needle,bark])
def broad(H,mat,n,trunk,rad):
    q=Q(); pts=[V((0,0,0))]
    for k in range(6): pts.append(pts[-1]+V((R.gauss(0,.05*H/6),R.gauss(0,.05*H/6),H/6)))
    if trunk: q.stick(pts,.035+H*.007,.02,1,7)
    for _ in range(n):
        k=R.uniform(.3,1) if trunk else R.uniform(.15,.8); o=pts[0].lerp(pts[-1],k)
        rr=rad*(m.sin(m.pi*min(1,k*.85+.12))**.6)*R.uniform(.3,1); az=R.uniform(0,2*m.pi)
        c=o+V((rr*m.cos(az),rr*m.sin(az),rr*.45*(1 if trunk else .6))); q.stick([o,(o+c)/2+rv(.08),c],.016,.004,1,3)
        for _ in range(170):
            p=c+V((R.gauss(0,.27),R.gauss(0,.27),R.gauss(0,.2)))*(1 if trunk else .75)
            q.quad(p,rv(.075),rv(.028),0,.5)
    return q.obj('broad',[mat,birchbark if trunk else bark])
def tuft(h,n):
    q=Q()
    for _ in range(n):
        b=V((R.gauss(0,.10),R.gauss(0,.10),0)); d=V((R.gauss(0,.35),R.gauss(0,.35),1)).normalized()*h*R.uniform(.5,1)*.55; w=V((R.gauss(0,1),R.gauss(0,1),0)).normalized()*.004
        i=len(q.v); e=b+d+V((d.x*1.3,d.y*1.3,d.z*.55)); q.v+=[b-w,b+w,b+d+w*.8,b+d-w*.8,e]; q.f+=[(i,i+1,i+2,i+3),(i+3,i+2,i+4)]; q.m+=[0,0]
    return q.obj('tuft',[grass])
def gn(name,ob,pts,scale,rot,extra=None,par=None,build=None):  # 点群→インスタンス
    o=mesh(name,pts,[],[],par)
    for k,ty,val in [('s','FLOAT',scale)]+[(k,'FLOAT',x) for k,x in (extra or {}).items()]:
        o.data.attributes.new(k,ty,'POINT').data.foreach_set('value',np.asarray(val,dtype=np.float32))
    o.data.attributes.new('r','FLOAT_VECTOR','POINT').data.foreach_set('vector',np.asarray(rot,dtype=np.float32).ravel())
    g=bpy.data.node_groups.new(name,'GeometryNodeTree'); g.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    i=g.nodes.new('NodeGroupInput'); u=g.nodes.new('NodeGroupOutput'); n=g.nodes.new('GeometryNodeInstanceOnPoints'); oi=g.nodes.new('GeometryNodeObjectInfo'); oi.inputs['Object'].default_value=ob; oi.inputs['As Instance'].default_value=True
    def attr(k,ty='FLOAT'):
        x=g.nodes.new('GeometryNodeInputNamedAttribute'); x.data_type=ty; x.inputs['Name'].default_value=k; return next(s for s in x.outputs if s.enabled and s.name=='Attribute')
    gs=i.outputs[0]; sc=attr('s')
    if build: gs,sc=build(g,attr,gs,sc)
    L=g.links.new; L(gs,n.inputs['Points']); L(oi.outputs['Geometry'],n.inputs['Instance']); L(sc,n.inputs['Scale']); L(attr('r','FLOAT_VECTOR'),n.inputs['Rotation']); L(n.outputs[0],u.inputs[0])
    o.modifiers.new('gn','NODES').node_group=g; return o
def scatter(name,obs,count,umin,umax,smin,smax,y0=-20,y1=268,bias=1.0,sink=.05,pred=None):
    b=[[] for _ in obs]
    for _ in range(count):
        y=R.uniform(y0,y1); u=R.choice((-1,1))*(umin+(umax-umin)*R.random()**bias)
        if pred and not pred(u,y): continue
        b[R.randrange(len(obs))].append((rx(y)+u,y,ground(u,y)-sink,R.uniform(smin,smax),R.uniform(0,2*m.pi)))
    for k,(o,p) in enumerate(zip(obs,b)):
        if p: gn(f'{name}{k}',o,[q[:3] for q in p],[q[3] for q in p],[(0,0,q[4]) for q in p])
dens=lambda s,off,th:(lambda u,y:noise.noise(V((u*s+off,y*s,off)))>th)
con=[conifer(H,b,L) for H,b,L in((15,.12,2.6),(18,.42,2.3),(12,.05,2.4),(20,.55,2.2),(9,.03,1.9))]
bir=[broad(9,yellow,46,True,1.7),broad(7,yellow,38,True,1.5),broad(10,green,48,True,1.8)]
bus=[broad(1.3,green,22,False,.6),broad(1.0,yellow,18,False,.5),broad(1.7,green,28,False,.7)]
tuf=[tuft(.5,60),tuft(.75,55),tuft(.35,60)]

# ---- 木・草を1本ずつ正面から撮って、ゲームの板ポリに使う ----
mats_=0
OUT=here/'spr'; OUT.mkdir(exist_ok=True)
con=[conifer(H,b,L) for H,b,L in((15,.10,2.7),(18,.36,2.5),(12,.04,2.6),(19,.50,2.4))]
L_=[('c0',con[0],15.6,.42),('c1',con[1],18.6,.36),('c2',con[2],12.5,.5),('c3',con[3],19.6,.34),('b0',bir[0],10.6,.5),('b1',bir[1],8.4,.55),('b2',bir[2],11.6,.5),('s0',bus[0],2.1,1.3),('s1',bus[1],1.7,1.3),('s2',bus[2],2.6,1.2)]
g=bpy.data.collections.new('G'); 
def tufts(n,w,obs):
    p=bpy.data.objects.new('clump',None); C.objects.link(p); q=[]
    for i in range(n):
        o=bpy.data.objects.new('t',R.choice(obs).data); C.objects.link(o); o.location=(R.uniform(-w,w)*(1-.2*R.random()),R.uniform(-.35,.35),-.03); o.rotation_euler=(0,0,R.uniform(0,6.28)); o.scale=[R.uniform(.7,1.25)*(1-.45*(abs(o.location.x)/w)**2)]*3; q.append(o)
    return q
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.80,.88,.95,1); wd.node_tree.nodes['Background'].inputs[1].default_value=1.0
l=bpy.data.lights.new('top','SUN'); l.energy=1.6; l.angle=2.2; o=bpy.data.objects.new('top',l); C.objects.link(o); o.rotation_euler=(.5,.2,0)
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); C.objects.link(cam); S.camera=cam; cd.type='ORTHO'; cam.rotation_euler=(m.pi/2,0,0)
r=S.render; r.engine='CYCLES'; r.film_transparent=True; r.image_settings.color_mode='RGBA'; c=S.cycles; c.samples=64; c.use_denoising=True; c.transparent_max_bounces=16
P_=bpy.context.preferences.addons['cycles'].preferences; P_.compute_device_type='METAL'; P_.get_devices()
for d in P_.devices: d.use=d.type=='METAL'
c.device='GPU'; S.view_settings.view_transform='Standard'
def shot(n,H,asp,px=1024):
    r.resolution_y=px if H>5 else 512; r.resolution_x=int(r.resolution_y*asp); cd.ortho_scale=H*max(1,asp); cam.location=(0,-30,H/2-.05); r.filepath=str(OUT/f'{n}.png'); bpy.ops.render.render(write_still=True); print('DONE',n,flush=True)
G.hide_render=True
for n,o,H,asp in L_:
    C.objects.link(o); shot(n,H,asp); C.objects.unlink(o)
for n,mix in(('f0','cccccccbs'),('f1','ccccbbbss'),('f2','cccccccccs'),('f3','bbbbbccss')):
    q=[]
    for k in mix*2:
        ob=R.choice({'c':con,'b':bir,'s':bus}[k]); o=bpy.data.objects.new('t',ob.data); C.objects.link(o); y=R.uniform(0,9) if k!='s' else R.uniform(-1.5,1); o.location=(R.uniform(-6.6,6.6)*(.55+.45*R.random()),y,-.1+y*.06); o.rotation_euler=(0,0,R.uniform(0,6.28)); e=R.uniform(.62,.92)*(1.25 if k=='s' else 1); o.scale=(e,e,e); q.append(o)
    shot(n,18.0,1.0)
    for o in q: C.objects.unlink(o)
for n in('g0','g1','g2'):
    q=tufts(26,.75,tuf); shot(n,1.0,2.0)
    for o in q: C.objects.unlink(o)
print('ALLDONE',flush=True)
