# 嵐喰いの鯉・竜・雷さまの一味・ばあちゃんとハルを作り、陰影を焼き込んで arashi/models.js に書き出す
import bpy,math,random,json,base64,sys
import numpy as np
from mathutils import Vector as V,noise,Matrix,Euler
random.seed(5)
def wipe():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24
    w=bpy.data.worlds.new('w');s.world=w;w.light_settings.distance=1.6
def obj(vs,fs,name='o'):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(v) for v in vs],[],fs);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);return o
def ell(l,s,r=(0,0,0),sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=l,rotation=r);o=bpy.context.object;o.scale=s;act(o);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);return o
def act(*os):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os:o.select_set(True)
    bpy.context.view_layer.objects.active=os[0]
def cr(P,n):
    P=[V(p) for p in P];P=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]];out=[]
    for i in range(n+1):
        u=i/n*(len(P)-3);k=min(int(u),len(P)-4);t=u-k;a,b,c,d=P[k:k+4]
        out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return out
def tube(P,rf,n=14,m=8,flat=1,ring=0):
    pts=cr(P,n);vs=[];fs=[];N=None
    for i,p in enumerate(pts):
        t=(pts[min(i+1,n)]-pts[max(i-1,0)]).normalized()
        if N is None:N=t.orthogonal().normalized()
        N=(N-t*N.dot(t)).normalized();B=t.cross(N);u=i/n;r=rf(u)*(1+(ring*(i%2)))
        for j in range(m):
            a=j/m*2*math.pi;vs.append(p+N*math.cos(a)*r+B*math.sin(a)*r*flat)
    for i in range(n):
        for j in range(m):a=i*m+j;b=i*m+(j+1)%m;fs.append((a,b,b+m,a+m))
    fs.append(tuple(range(m))[::-1]);fs.append(tuple(range(n*m,n*m+m)));return obj(vs,fs)
def fuse(os,vox,tris,sm=6):
    act(*os);bpy.ops.object.join();o=bpy.context.object
    for t,k in (('REMESH',dict(mode='VOXEL',voxel_size=vox)),('SMOOTH',dict(factor=.5,iterations=sm))):
        m=o.modifiers.new('m',t)
        for a,b in k.items():setattr(m,a,b)
        bpy.ops.object.modifier_apply(modifier=m.name)
    n=sum(len(p.vertices)-2 for p in o.data.polygons)
    if n>tris:
        m=o.modifiers.new('d','DECIMATE');m.ratio=tris/n;bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def reg(o,f):o['f']=1;REG[o.name]=f if callable(f) else (lambda p,f=f:f);return o
def mir(f):return [f(1),f(-1)]
def finish(name,os,smooth=True):
    out=[];mat=bpy.data.materials.new('x');mat.use_nodes=True
    for o in os:
        o.data.materials.clear();o.data.materials.append(mat)
        for p in o.data.polygons:p.use_smooth=smooth
        act(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False) if o.get('solid',1) else None;bpy.ops.mesh.quads_convert_to_tris();bpy.ops.object.mode_set(mode='OBJECT')
        c=o.data.color_attributes.new('ao','FLOAT_COLOR','POINT');o.data.color_attributes.active_color=c
    bpy.context.scene.render.bake.target='VERTEX_COLORS'
    for o in os:
        act(o);bpy.ops.object.bake(type='AO')
        me=o.data;f=REG[o.name];b=len(out)
        for i,v in enumerate(me.vertices):
            g=f(v.co);g=g if isinstance(g,tuple) else (g,1);out.append((*v.co,*v.normal,g[0],max(.0,min(1,me.color_attributes['ao'].data[i].color[0]*g[1]))))
        IX.extend(b+i for p in me.polygons for i in p.vertices)
    a=np.array(out);s=float(np.abs(a[:,:3]).max());P=(a[:,:3]/s*32767).astype('<i2');N=(a[:,3:6]*127).astype('i1');G=a[:,6].astype('u1');S=(a[:,7]*255).astype('u1')
    e=lambda x:base64.b64encode(x.tobytes()).decode()
    MODELS[name]=dict(s=round(s,4),p=e(P),n=e(N),g=e(G),a=e(S),i=e(np.array(IX,dtype='<u2')));print(name,len(a),len(IX)//3,flush=True);assert len(a)<65535
    IX.clear();REG.clear()
MODELS={};REG={};IX=[]
def crease(p,k,w=.1):
    d,_=noise.voronoi(p*k);return .5 if d[1]-d[0]<w else 1
# 領域: 0地肌(上→腹) 1白 2黒 3金 4ひれ/たてがみ 5赤 6光る目 7たてがみ先
# ───── 鯉の頭
def carp(horn):
    wipe();vs=[];fs=[];n=48;prof=[(.02,.80),(-.12,.86),(-.5,.93),(-1,1.0),(-1.6,1.05),(-2.05,1.07),(-2.3,1.02),(-2.3,.94),(-1.6,.93),(-.8,.86),(-.2,.74),(.0,.72)]
    for z,r in prof:
        for j in range(n):a=j/n*2*math.pi;vs.append((r*math.sin(a),r*math.cos(a)*(1.0),z))
    m=len(prof)
    for i in range(m):
        for j in range(n):q=((i+1)%m)*n;fs.append((i*n+j,i*n+(j+1)%n,q+(j+1)%n,q+j))
    parts=[obj(vs,fs)]
    bpy.ops.mesh.primitive_torus_add(major_radius=.83,minor_radius=.13,major_segments=48,minor_segments=12,location=(0,0,.04));lip=bpy.context.object;act(lip);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);parts.append(lip)
    for s in(1,-1):
        parts+=[ell((s*.86,.34,-.95),(.2,.4,.4)),ell((s*.4,.8,-.42),(.13,.1,.17)),tube([(s*.3,.92,-.45),(s*.74,.72,-.75),(s*.95,.55,-1.35)],lambda u:.12*math.sin(math.pi*(.15+u*.8)),10),ell((s*.86,-.3,-1.35),(.22,.5,.6))]
        parts.append(tube([(s*.45,1.0,-1.75),(s*.98,.45,-2.12),(s*1.03,-.25,-2.1),(s*.55,-.95,-1.7)],lambda u:.1,16))
    h=fuse(parts,.045,7600)
    def rg(p):
        r=math.hypot(p.x,p.y)
        if p.z>-.1 and r>.66:return 1
        if r<.86+(-p.z)*.05 and p.z<-.1 and r<.92:return (5,.75)
        g=p.z+1.95+.18*abs(p.y)
        if abs(g)<.09 :return 3
        return (0,crease(p,4.2,.09) if p.z<-1.9 else 1)
    os=[reg(h,rg)]
    for s in(1,-1):
        os+=[reg(ell((s*.98,.36,-.95),(.14,.31,.31)),1),reg(ell((s*1.075,.37,-.93),(.075,.19,.19)),2),reg(ell((s*1.13,.45,-.86),(.03,.055,.055),sub=2),1)]
        bpy.ops.mesh.primitive_torus_add(major_radius=.33,minor_radius=.05,major_segments=28,minor_segments=8,location=(s*1.0,.36,-.95),rotation=(0,math.pi/2,0));t=bpy.context.object;act(t);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);os.append(reg(t,3))
        for L,y in((1.9,-.32),(1.2,-.5)):os.append(reg(tube([(s*.8,y,.02),(s*(1.05+L*.12),y-.25,.12),(s*(1.2+L*.3),y-.35-L*.12,-L*.45),(s*(1.15+L*.42),y-.1-L*.25,-L)],lambda u:.075*(1-u)+.012,14,6),3))
        # むなびれ：扇の骨つき
        vs=[];fs=[];A=26;B=12
        for i in range(A+1):
            a=-.15+i/A*1.75;Lg=(2.35-.75*(i/A))*(1+.07*math.cos(i*math.pi*.77));
            for j in range(B+1):
                q=.12+j/B*Lg*(1-.0*j);x=math.cos(a)*q;z=-math.sin(a)*q
                vs.append((s*(.82+x),-.45-.12*q*q+.045*math.cos(i*math.pi)*min(1,j/3),-1.95+z))
        for i in range(A):
            for j in range(B):k=i*(B+1)+j;fs.append((k,k+1,k+B+2,k+B+1))
        f=obj(vs,fs);f['solid']=0;os.append(reg(f,lambda p,s=s:(4,.72 if int((math.atan2(-(p.z+1.95),abs(p.x)-.82)+.15)/1.75*26+.5)%2 else 1)))
        if horn:
            os.append(reg(tube([(s*.45,.8,-1.2),(s*.72,1.35,-1.6),(s*.9,1.85,-2.3),(s*.92,2.3,-3.2)],lambda u:.19*(1-u)**.8+.02,20,9,ring=.13),3))
            os.append(reg(tube([(s*.78,1.45,-1.75),(s*1.15,1.9,-1.85),(s*1.35,2.3,-2.3)],lambda u:.11*(1-u)+.015,10,7,ring=.1),3))
    if horn:
        for i in range(26):
            a=random.uniform(-1.9,1.9);b=V((math.sin(a)*.98,math.cos(a)*.98,-1.95));d=V((math.sin(a),math.cos(a),0));L=random.uniform(.9,1.7)
            os.append(reg(tube([b,b+d*.35+V((0,0,-.3*L)),b+d*.4+V((0,-.1,-.8*L)),b+d*.25+V((0,.1,-1.3*L))],lambda u:.14*math.sin(math.pi*min(1,.25+u*.75))+.005,9,5,flat=.45),lambda p,z=b.z,L=L:7 if z-p.z>L*.75 else 4))
    finish('horn' if horn else 'carp',os)
# ───── 竜
def dragon():
    wipe();p=[ell((0,0,-.45),(1.1,1.06,1.0)),ell((0,.18,.35),(1.0,.86,1.05)),ell((0,.14,1.7),(.64,.46,1.3)),ell((0,.36,2.72),(.5,.3,.42)),ell((0,.55,1.7),(.2,.16,1.0))]
    for s in(1,-1):
        p+=[ell((s*.27,.5,2.88),(.19,.17,.22)),tube([(s*.3,.66,1.75),(s*.62,.9,1.1),(s*.95,.95,.3),(s*1.12,1.08,-.35)],lambda u:.12+.12*math.sin(math.pi*u),14),ell((s*.8,-.05,.35),(.4,.5,.72)),tube([(s*.1,-.06,3.02),(s*.45,-.1,2.5),(s*.62,-.16,1.4),(s*.9,-.32,.4),(s*1.0,-.5,-.3)],lambda u:.14,18),ell((s*.66,.52,.92),(.24,.27,.32)),tube([(s*.95,.1,.1),(s*1.25,.15,-.6),(s*1.4,.3,-1.3)],lambda u:.2*(1-u)+.02,8)]
    for i in range(6):p.append(ell((0,.66+.06*i-.01*i*i,2.3-i*.42),(.09,.13,.16),sub=2))
    h=fuse(p,.05,13000,5)
    def rg(q):
        if q.y<-.12 and q.z>.55 and abs(q.x)<.5:return (5,.8)
        if q.z>2.95 and abs(q.x)>.17 and abs(q.x)<.38 and q.y>.42 :return 2
        return (0,crease(q,3.6,.11))
    os=[reg(h,rg)]
    for s in(1,-1):
        os+=[reg(ell((s*.78,.55,.98),(.17,.2,.23)),6),reg(ell((s*.915,.56,1.02),(.05,.16,.05),sub=2),2)]
        hf=lambda P,r,n=18:os.append(reg(tube(P,lambda u:r*(1-u)**.8+.02,n,9,ring=.12),3))
        hf([(s*.42,.85,.0),(s*.72,1.5,-.5),(s*1.0,2.05,-1.4),(s*1.0,2.75,-2.5)],.25,24);hf([(s*.78,1.6,-.62),(s*1.3,2.1,-.75),(s*1.65,2.7,-1.3)],.15,12);hf([(s*1.0,2.1,-1.5),(s*.75,2.75,-1.6),(s*.7,3.2,-2.05)],.12,10);hf([(s*1.02,2.3,-1.85),(s*1.5,2.55,-2.2),(s*1.7,2.9,-2.8)],.1,10)
        os.append(reg(tube([(s*.45,.2,2.75),(s*1.3,.5,2.9),(s*2.2,.1,1.9),(s*2.5,-.5,.2),(s*3.1,-.3,-1.6),(s*3.7,.2,-3.4)],lambda u:.085*(1-u)+.018,40,6),3))
        for i in range(7):
            z=2.75-i*.33;L=.42 if i in(0,3) else .24;x=.3+.045*i+.02;os.append(reg(tube([(s*x,-.1,z),(s*x,-.15-L*.6,z+.03),(s*(x-.03),-.12-L*1.15,z-.05)],lambda u,L=L:.1*(1-u)+.006,5,6),1))
        os.append(reg(tube([(s*.98,.55,-.1),(s*1.6,.85,-.6),(s*2.1,.9,-1.4)],lambda u:.26*math.sin(math.pi*min(1,.3+u*.7))+.01,10,8,flat=.35),4))
    for row,(z,r,n,l0,l1) in enumerate(((-.35,1.0,19,1.3,2.0),(-.8,1.03,22,1.7,2.6),(-1.25,1.0,22,2.0,3.2))):
        for i in range(n):
            a=(i+.5*(row%2)+random.uniform(-.25,.25))/n*2*math.pi;d=V((math.sin(a),math.cos(a),0));b=d*r*.9+V((0,0,z));L=random.uniform(l0,l1)*(1.12 if math.cos(a)>0 else .8);w=random.uniform(-.35,.35);t=V((math.cos(a),-math.sin(a),0))
            os.append(reg(tube([b,b+d*.42*L*.6+V((0,0,-.18*L)),b+d*.6*L*.62+t*w*.5+V((0,0,-.6*L)),b+d*.5*L*.6+t*w+V((0,0,-L)),b+d*.68*L*.6+t*w*1.2+V((0,0,-1.32*L))],lambda u:.19*math.sin(math.pi*min(1,.22+u*.78))+.004,11,5,flat=.42),lambda q,b=b,L=L:7 if (q-b).length>L*.95 else 4))
    finish('dragon',os)
    # 下あご（別の部品。口の開閉に使う。原点はちょうつがい）
    p=[ell((0,-.12,1.2),(.5,.2,1.25)),ell((0,-.06,2.2),(.36,.22,.36))]
    for s in(1,-1):p+=[ell((s*.62,0,.1),(.24,.36,.5)),tube([(s*.1,.05,2.5),(s*.4,.06,1.9),(s*.56,.08,1.0),(s*.68,.1,.2)],lambda u:.12,14)]
    j=fuse(p,.05,3600,4);os=[reg(j,lambda q:(5,.8) if q.y>-.02 and abs(q.x)<.42 and q.z>.2 else (0,1) if q.y>-.2 else (8,1))]
    os.append(reg(tube([(0,.08,.3),(0,.16,1.2),(0,.14,2.0),(0,.3,2.6)],lambda u:.26*(1-u**3)+.01,12,8,flat=.3),5))
    for s in(1,-1):
        for i in range(6):
            z=2.35-i*.33;L=.36 if i==0 else .2;x=.24+.05*i;os.append(reg(tube([(s*x,.08,z),(s*x,.14+L*.6,z),(s*x,.12+L*1.1,z-.05)],lambda u:.085*(1-u)+.005,5,6),1))
    for i in range(15):
        x=random.uniform(-.32,.32);z=random.uniform(.9,2.3);L=random.uniform(.8,1.5);os.append(reg(tube([(x,-.2,z),(x*1.2,-.55,z-.1),(x*1.5,-.7*L,z-.7*L),(x*1.7,-.8*L,z-1.3*L)],lambda u:.11*(1-u)+.006,8,5,flat=.5),lambda q:7 if q.y<-.85 else 4))
    finish('jaw',os)
    wipe();p=[tube([(0,.1,0),(.8,-.3,.1),(1.15,-.95,-.45)],lambda u:.5-.2*u,10,10),tube([(1.15,-.95,-.45),(1.3,-1.4,.0),(1.4,-1.75,.5)],lambda u:.29-.08*u,8,10),ell((1.42,-1.82,.6),(.36,.2,.36))]
    tips=[(1.0,-2.15,1.25),(1.42,-2.2,1.45),(1.85,-2.15,1.2),(1.45,-2.2,-.1)]
    for t in tips:p.append(tube([(1.42,-1.82,.6),((1.42+t[0])/2,-1.75,(.6+t[2])/2),(t[0],t[1]+.18,t[2])],lambda u:.15-.04*u,8,8))
    os=[reg(fuse(p,.05,2200,3),lambda q:(0,crease(q,3.4,.1)))]
    for t in tips:
        d=(V(t)-V((1.42,-1.82,.6)));d.y=0;d.normalize();os.append(reg(tube([V(t)+V((0,.18,0)),V(t)+d*.22+V((0,.1,0)),V(t)+d*.36+V((0,-.2,0))],lambda u:.13*(1-u)+.005,6,6),3))
    for i in range(6):b=V((1.05+.04*i,-.7-.1*i,-.62+.05*i));os.append(reg(tube([b,b+V((.1,.1,-.4)),b+V((.1,.35,-.95))],lambda u:.12*(1-u)+.005,6,5,flat=.5),4))
    finish('leg',os)
# ───── からくり烏・河豚
def crow():
    wipe();p=[ell((0,0,0),(.62,.6,1.5)),ell((0,.42,1.55),(.55,.5,.6)),tube([(0,.1,-1),(0,.1,-1.8),(0,.12,-2.4)],lambda u:.4-.12*u,6,8,flat=.4)]
    os=[reg(fuse(p,.13,300,3),lambda q:3 if abs(q.z-.75)<.13 or abs(q.z+.55)<.1 else 2)]
    os.append(reg(tube([(0,.5,1.95),(0,.46,2.6),(0,.2,3.1)],lambda u:.27*(1-u)+.02,5,6),3))
    for s in(1,-1):
        os.append(reg(ell((s*.42,.62,1.82),(.17,.17,.17),sub=1),6))
        os.append(reg(tube([(s*.3,.2,.5),(s*2,.35,.75),(s*3.9,.25,.2)],lambda u:.2-.1*u,5,5),3))
        for i in range(8):
            u=i/7;x=.7+u*3.3;L=1.5+1.3*math.sin(u*2.4);b=V((s*x,.27,.55-.35*u*u));d=V((s*(.1+.75*u*u),-.05,-1)).normalized();w=.3;t=V((1,0,0)) if u<.8 else V((.75,0,.5*s))
            f=obj([b-t*w*.7,b+t*w*.7,b+d*L*.7+t*w,b+d*L,b+d*L*.7-t*w],[(0,1,2,3,4)]);f['solid']=0;os.append(reg(f,(2,1 if i%2 else .75)))
    for x in(-.5,0,.5):f=obj([(x*.4-.16,.1,-2),(x*.4+.16,.1,-2),(x*1.4+.3,.1,-3.4),(x*1.4-.3,.1,-3.4)],[(0,1,2,3)]);f['solid']=0;os.append(reg(f,2))
    finish('crow',os)
def fugu():
    wipe();p=[ell((0,0,0),(5,4.7,5)),ell((0,-1.1,4.9),(1.5,1.0,.7))]
    for s in(1,-1):p+=[ell((s*2.5,1.7,3.7),(1.5,1.5,1.2)),tube([(s*1.1,3.3,4.2),(s*2.6,3.5,4.1),(s*3.9,2.6,3.3)],lambda u:.45,8)]
    os=[reg(fuse(p,.3,1500,4),lambda q:5 if (abs(q.x)<1.35 and abs(q.y+1.1)<.45 and q.z>5) else (3 if abs(q.y-.2)<.28 and q.z<3.4 else 0))]
    for i in range(34):
        y=1-(i+.5)/17;r=math.sqrt(1-y*y);a=i*2.4;d=V((math.cos(a)*r,y,math.sin(a)*r))
        if d.z>.72 and abs(d.x)<.7:continue
        os.append(reg(tube([d*4.6,d*5.9,d*7.2],lambda u:.62*(1-u)+.03,3,5),3))
    for s in(1,-1):
        os+=[reg(ell((s*2.6,1.7,4.45),(1.0,1.0,.7),sub=2),1),reg(ell((s*2.7,1.65,5.05),(.48,.5,.25),sub=2),2)]
        vs=[(s*4.7,.6,.6),(s*7.4,1.9,-.4),(s*8,.4,-1),(s*7.3,-1,-.6),(s*4.7,-.8,.4)];f=obj(vs,[(0,1,2,3,4)]);f['solid']=0;os.append(reg(f,4))
    finish('fugu',os)

# ───── ばあちゃんとハル（0服 1白 2黒 3肌 4髪 5赤 6帽子 7帯）
def granny():
    wipe();os=[reg(fuse([ell((0,.9,0),(.62,.95,.52)),ell((0,.25,.02),(.66,.35,.56)),tube([(.45,1.45,0),(.75,1.1,.25),(.45,.95,.62)],lambda u:.2,8,8),tube([(-.45,1.45,0),(-.75,1.1,.25),(-.45,.95,.62)],lambda u:.2,8,8)],.06,1500),lambda p:1 if p.z>.3 and abs(p.x)<.42 and p.y<1.15 else (7 if abs(p.y-1.2)<.08 else 0))]
    os+=[reg(ell((0,2.05,.08),(.52,.5,.5)),3),reg(fuse([ell((0,2.2,-.12),(.57,.5,.5)),ell((0,2.72,-.2),(.24,.2,.22))],.06,700),4),reg(ell((0,2.0,.58),(.07,.06,.07),sub=2),3)]
    for s in(1,-1):
        os+=[reg(ell((s*.45,.94,.68),(.14,.13,.14),sub=2),3),reg(tube([(s*.1,2.1,.56),(s*.2,2.16,.55),(s*.3,2.1,.5)],lambda u:.022,6,5),2),reg(ell((s*.32,1.93,.47),(.08,.05,.05),sub=2),5),reg(ell((s*.25,.02,.15),(.18,.1,.28),sub=2),1)]
    os.append(reg(tube([(-.13,1.86,.56),(0,1.81,.585),(.13,1.86,.56)],lambda u:.02,6,5),5));finish('granny',os)
def haru():
    wipe();os=[reg(fuse([ell((0,1.15,0),(.36,.45,.27)),tube([(.28,1.42,0),(.6,1.85,.05),(.62,2.35,.05)],lambda u:.12,8,8),tube([(-.28,1.42,0),(-.55,1.1,.05),(-.62,.75,.12)],lambda u:.12,8,8)],.05,1300),lambda p:3 if abs(p.x)>.5 else 1)]
    os+=[reg(fuse([ell((.17,.68,0),(.2,.28,.22)),ell((-.17,.68,0),(.2,.28,.22))],.05,500),0),reg(ell((0,1.95,.03),(.44,.43,.42)),3),reg(ell((0,2.02,-.08),(.47,.42,.43)),4),reg(ell((0,2.2,-.02),(.49,.3,.46)),6),reg(ell((0,2.13,.45),(.34,.05,.28)),6),reg(ell((.62,2.42,.05),(.13,.14,.12),sub=2),3)]
    for s in(1,-1):os+=[reg(tube([(s*.16,.5,0),(s*.17,.1,0)],lambda u:.09,3,8),3),reg(ell((s*.17,.05,.08),(.12,.09,.2),sub=2),5),reg(ell((s*.15,1.93,.43),(.045,.075,.03),sub=2),2)]
    os.append(reg(ell((0,1.76,.41),(.12,.08,.05),sub=2),5));finish('haru',os)

def tor(l,R,r,rot=(0,0,0),a=32,b=8):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=a,minor_segments=b,location=l,rotation=rot);t=bpy.context.object;act(t);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);return t
def lathe(P,n=20,wav=0,k=8):
    vs=[];fs=[]
    for y,r in P:
        for j in range(n):a=j/n*2*math.pi;q=r*(1+wav*math.cos(a*k)*max(0,(P[0][0]-y)/(P[0][0]-P[-1][0]))**2);vs.append((q*math.sin(a),y,q*math.cos(a)))
    m=len(P)
    for i in range(m-1):
        for j in range(n):fs.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n))
    return obj(vs,fs)
def eyes(os,x,y,z,r,brow=1,w=1,ang=.5):
    for s in(1,-1):
        os.append(reg(ell((s*x,y,z),(r*w,r,r*.45),sub=2),1));os.append(reg(ell((s*x*.93,y-.05*r,z+r*.36),(r*.42,r*.5,r*.2),sub=1),2))
        if brow:os.append(reg(tube([(s*(x-r),y+r*(1.0-ang),z+r*.35),(s*(x+r*1.1),y+r*(1.3+ang*.6),z+r*.1)],lambda u:r*.2,2,5),2))
# 0地 1白 2黒 3金/木 4布/雲 5赤 6光 7差し色 8腹
def teru():
    wipe();h=lathe([(1.95,.02),(1.85,.45),(1.5,.82),(1.05,.93),(.62,.78),(.36,.5),(.25,.44),(.1,.55),(-.5,.95),(-1.2,1.35),(-1.75,1.75)],18,.13,6);h['solid']=0
    os=[reg(h,lambda p:0),reg(tor((0,.27,0),.47,.09,(math.pi/2,0,0),14,5),5),reg(tube([(.1,.25,.45),(.4,-.1,.75),(.3,-.5,.95)],lambda u:.07,3,4),5)]
    eyes(os,.33,1.2,.82,.2,1,1,.7);os.append(reg(tube([(-.25,.78,.8),(0,.88,.9),(.25,.78,.8)],lambda u:.05,4,4),2))
    finish('teru',os)
def kasa():
    wipe();P=[(2.3,.03),(2.1,.3),(1.2,.95),(.2,1.6),(-.5,1.95)];c=lathe(P,24,.06,8);c['solid']=0
    os=[reg(c,lambda p:(5 if int((math.atan2(p.x,p.z)/(2*math.pi)*8+8.5))%2 else 7,1)),reg(tube([(0,2.2,0),(0,2.8,0)],lambda u:.12,2,6),3),reg(tube([(0,.6,0),(0,-1.3,.05),(0,-2.5,0)],lambda u:.26-.06*u,5,8),8)]
    os+=[reg(ell((0,-2.65,.25),(.3,.18,.5),sub=2),8),reg(obj([(-.42,-2.8,-.4),(.42,-2.8,-.4),(.42,-2.8,.85),(-.42,-2.8,.85),(-.42,-2.95,-.4),(.42,-2.95,-.4),(.42,-2.95,.85),(-.42,-2.95,.85)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]),3)]
    os+=[reg(ell((0,.75,1.24),(.62,.62,.3),sub=3),1),reg(ell((0,.72,1.5),(.27,.3,.12),sub=2),2),reg(ell((.1,.85,1.6),(.08,.08,.05),sub=1),1)]
    os.append(reg(tube([(0,-.1,1.65),(0,-.5,2.15),(.1,-1.2,2.2),(0,-1.7,1.95)],lambda u:.34*(1-u*.5),7,7,flat=.3),lambda p:(5,.9)))
    for s in(1,-1):os.append(reg(tube([(s*1.2,.1,.6),(s*2.1,.3,1.0),(s*2.6,.9,.9)],lambda u:.15,4,5),8))
    finish('kasa',os)
def oni(os,o=(0,0,0),k=1,hi=0):
    T=lambda p:tuple(o[i]+p[i]*k for i in range(3));S=lambda p:tuple(q*k for q in p);sb=3
    B=[ell(T((0,0,0)),S((1.15,1.05,1.0)),sub=sb)]
    for s in(1,-1):B+=[tube([T((s*.9,.45,.1)),T((s*1.75,.75,.25)),T((s*1.85,1.6,.45))],lambda u:(.34-.08*u)*k,8,8),ell(T((s*1.87,1.8,.5)),S((.32,.32,.32)),sub=2),ell(T((s*.62,-.95,.55)),S((.48,.42,.75)),sub=2)]
    os.append(reg(fuse(B,.075*k if hi else .13*k,5200 if hi else 700,4),lambda p:(3 if (p.y-o[1])<-.28*k and abs(p.x-o[0])<1.35*k and math.sin((p.x-o[0])/k*6+math.sin((p.y-o[1])/k*7)*1.5)<.35 else 2) if -1.15*k<(p.y-o[1])<-.28*k and abs(p.x-o[0])<1.2*k and p.z-o[2]<1.02*k else (8 if (p.x-o[0])**2+(p.y-o[1]-.05*k)**2<(.72*k)**2 and p.z>o[2]+.4*k else 0)))
    os.append(reg(ell(T((0,-.02,.99)),S((.09,.12,.05)),sub=2),2)) # へそ
    H=[ell(T((0,1.75,.12)),S((1.0,.9,.9)),sub=sb),ell(T((0,1.5,.75)),S((.6,.42,.45)),sub=sb),ell(T((0,1.78,1.05)),S((.24,.2,.24)),sub=2)]
    os.append(reg(fuse(H,.07*k if hi else .13*k,4200 if hi else 600,4),0))
    e=[];eyes(e,.4,1.98,.88,.25,1,1,.8)
    for q in e:
        for v in q.data.vertices:v.co=V(T(v.co))
    os+=e
    os.append(reg(tube([T((-.5,1.42,1.0)),T((0,1.3,1.22)),T((.5,1.42,1.0))],lambda u:.12*k*math.sin(math.pi*(.1+.8*u))+.01,8,6,flat=.8),2))
    for s in(1,-1):
        os.append(reg(tube([T((s*.3,1.35,1.12)),T((s*.33,1.62,1.2))],lambda u:.1*k*(1-u)+.005,3,5),1));os.append(reg(tube([T((s*.5,2.45,.1)),T((s*.62,2.95,.1)),T((s*.52,3.35,.15))],lambda u:.24*k*(1-u)+.01,6,8,ring=.12),3))
        os.append(reg(tube([T((s*1.55,1.5,.45)),T((s*2.0,2.5,.7))],lambda u:.1*k,2,6),3));os.append(reg(ell(T((s*2.05,2.62,.74)),S((.2,.2,.2)),sub=2),5))
    for i in range(34 if hi else 15):
        a=random.uniform(0,2*math.pi);b=random.uniform(.1,1.15);d=V((math.sin(a)*math.sin(b),math.cos(b),math.cos(a)*math.sin(b)-.25)).normalized();p=V((d.x*.95,1.85+d.y*.8,d.z*.85-.02))
        if p.z>.55 and p.y<2.3:continue
        r=random.uniform(.24,.38);os.append(reg(ell(T(tuple(p)),S((r,r,r)),sub=2 if hi else 1),7))
def cloud(n,R,vox,tris,y):
    B=[ell((0,y,0),(R,R*.42,R*.85))]
    for i in range(n):a=i/n*2*math.pi;r=R*random.uniform(.3,.45);B.append(ell((math.sin(a)*R*.8,y+random.uniform(-.1,.15)*R,math.cos(a)*R*.7),(r,r*.85,r)))
    return fuse(B,vox,tris,5)
def kooni():
    wipe();os=[reg(cloud(9,2.3,.2,900,-1.7),4)];oni(os,(0,0,0),1);finish('kooni',os)
def raijin():
    wipe();os=[reg(cloud(13,4.2,.17,5200,-2.6),4)];oni(os,(0,0,0),1.55,1)
    os.append(reg(tor((0,2.4,-1.6),4.3,.15,(0,0,0),64,10),3))
    for i in range(9):
        a=(i-4)*.52;c=V((math.sin(a)*4.3,2.4+math.cos(a)*4.3,-1.6));bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.82,depth=.85,location=c);d=bpy.context.object;act(d);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        m=d.modifiers.new('b','BEVEL');m.width=.12;m.segments=2;bpy.ops.object.modifier_apply(modifier=m.name);os.append(reg(d,5))
        for z in(.44,-.44):os.append(reg(ell((c.x,c.y,c.z+z),(.7,.7,.06),sub=3),8))
        for j in range(3):b=j*2.094;os.append(reg(ell((c.x+math.sin(b)*.27,c.y+math.cos(b)*.27,c.z+.5),(.19,.19,.04),sub=2),2))
    finish('raijin',os)
def yakan():
    wipe();B=[ell((0,0,0),(1.35,1.05,1.35)),ell((0,-.75,0),(1.05,.3,1.05)),tube([(0,-.25,.9),(0,.05,1.75),(0,.75,2.2),(0,.95,2.55)],lambda u:.46-.24*u,12,10)]
    os=[reg(fuse(B,.075,4600,4),lambda p:(0,1)),reg(tor((0,.88,0),.72,.1,(math.pi/2,0,0),32,8),3),reg(ell((0,.95,0),(.7,.22,.7)),0),reg(ell((0,1.27,0),(.2,.17,.2),sub=2),2)]
    os.append(reg(tube([(0,.75,.85),(0,1.75,.8),(0,2.1,0),(0,1.75,-.8),(0,.75,-.85)],lambda u:.12,18,8),2))
    e=[]
    for s in(1,-1):
        e+=[ell((s*.72,.32,1.02),(.3,.32,.2),sub=2)]
        os.append(reg(ell((s*.75,.3,1.2),(.13,.16,.08),sub=2),2));os.append(reg(tube([(s*.38,.55,1.2),(s*1.08,.85,.85)],lambda u:.08,3,6),2))
        os.append(reg(tube([(s*1.2,-.2,.3),(s*1.9,-.45,.7),(s*2.1,.05,1.0)],lambda u:.12,6,6),2));os.append(reg(ell((s*2.12,.18,1.05),(.24,.24,.24),sub=2),1))
    for q in e:os.append(reg(q,1))
    for i in range(9):a=i/9*2*math.pi;os.append(reg(tube([(math.sin(a)*.75,-.95,math.cos(a)*.75),(math.sin(a)*.95,-1.35,math.cos(a)*.95),(math.sin(a)*.6,-1.95,math.cos(a)*.6)],lambda u:.28*math.sin(math.pi*min(1,.3+.7*u))+.01,6,6),lambda p:6 if p.y>-1.45 else 5))
    finish('yakan',os)
def kama():
    wipe();b=lathe([(1.15,1.18),(1.0,1.3),(.55,1.42),(.3,1.5),(.28,1.95),(.16,1.95),(.12,1.5),(-.4,1.45),(-.95,1.05),(-1.25,.5),(-1.32,.02)],36);b['solid']=0
    os=[reg(b,0)]
    for i in range(7):
        x=-.95+i*.317;w=math.sqrt(max(.05,1.25**2-x*x));os.append(reg(obj([(x-.15,1.15,-w),(x+.15,1.15,-w),(x+.15,1.15,w),(x-.15,1.15,w),(x-.15,1.32,-w),(x+.15,1.32,-w),(x+.15,1.32,w),(x-.15,1.32,w)],[(0,3,2,1)[::-1],(4,5,6,7)[::-1],(0,1,5,4)[::-1],(1,2,6,5)[::-1],(2,3,7,6)[::-1],(3,0,4,7)[::-1]]),(3,1 if i%2 else .82)))
    for z in(-.45,.45):os.append(reg(tube([(-.8,1.42,z),(.8,1.42,z)],lambda u:.13,2,4),3))
    for i in range(26):a=i/26*2*math.pi;os.append(reg(ell((math.sin(a)*1.46,.72+.04*(i%2),math.cos(a)*1.46),(.2,.15,.15),(0,a,.5),sub=1),3))
    for a in(-.9,-.45,.45,.9):
        x,z=math.sin(a)*1.6,math.cos(a)*1.6;t=V((math.cos(a),0,-math.sin(a)))*.16;p=V((x,.6,z));q=[p-t,p+t,p+t*2+V((0,-.35,0)),p+V((0,-.35,0)),p+t+V((0,-.75,0)),p-t+V((0,-.4,0)),p+V((0,-.35,0))];f=obj([p-t,p+t,p+t*1.6+V((0,-.4,0)),p-t*.4+V((0,-.4,0)),p+t*.8+V((0,-.85,0)),p-t*1.2+V((0,-.85,0))],[(0,1,2,3),(3,2,4,5)]);f['solid']=0;os.append(reg(f,1))
    eyes(os,.55,-.2,1.38,.28,1,1.1,.6);os.append(reg(tube([(-.55,-.72,1.18),(0,-.62,1.38),(.55,-.72,1.18)],lambda u:.1,8,6),2))
    for s in(1,-1):os.append(reg(tube([(s*.25,-.7,1.33),(s*.27,-.42,1.42)],lambda u:.09*(1-u)+.01,3,5),1))
    for i in range(9):a=i/9*2*math.pi;os.append(reg(tube([(math.sin(a)*.7,-1.1,math.cos(a)*.7),(math.sin(a)*1.0,-1.6,math.cos(a)*1.0),(math.sin(a)*.55,-2.3,math.cos(a)*.55)],lambda u:.33*math.sin(math.pi*min(1,.3+.7*u))+.01,6,6),lambda p:6 if p.y>-1.7 else 5))
    finish('kama',os)
granny();haru();carp(0);carp(1);dragon();teru();kasa();kooni();yakan();kama();raijin()
open(sys.argv[1] if len(sys.argv)>1 else 'arashi/models.js','w').write('window.MODELS='+json.dumps(MODELS))
