# 兵士: Rocketbox(MIT) の人体を軽くし、銃と背のうを足し、構え・走り・伏せなどの動きを計算して1ファイルに書き出す
import bpy,numpy as np,json,struct,os,sys,math
from PIL import Image
RB='rb/Assets/';AV=RB+'Avatars/Professions/Military_Male_03/'
OUT=sys.argv[-1] if len(sys.argv)>1 else 'out';os.makedirs(OUT,exist_ok=True)
C=np.array([[1,0,0],[0,0,1],[0,-1,0.]])            # Blender -> 画面(y上, +z前)
def load(p):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=p)
    return bpy.data.objects['Bip01']
def restW(A): return {b.name[6:]:C@np.array((A.matrix_world@b.matrix_local).to_3x3().normalized())for b in A.data.bones if b.name.startswith('Bip01 ')}
A=load(AV+'Export/Military_Male_03.fbx')
R0=restW(A);P0={b.name[6:]:C@np.array(A.matrix_world@b.head_local)for b in A.data.bones if b.name.startswith('Bip01 ')}
par={b.name[6:]:(b.parent.name[6:] if b.parent else None)for b in A.data.bones}
o=[o for o in bpy.data.objects if o.type=='MESH'][0]
KEEP=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','R Thigh','R Calf','R Foot']
BN=KEEP+['Gun']
def keep(n):
    while n not in KEEP:
        n=par.get(n)
        if n is None:return 'Pelvis'
    return n
# 銃は拳銃を外して作り直す
import bmesh
bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if 'pistol' in o.data.materials[f.material_index].name],context='FACES')
bmesh.ops.remove_doubles(bm,verts=[v for v in bm.verts],dist=1e-5);bm.to_mesh(o.data);bm.free()
for m in list(o.modifiers):o.modifiers.remove(m)
bpy.context.view_layer.objects.active=o;o.select_set(True)
d=o.modifiers.new('d','DECIMATE');d.ratio=.30;bpy.ops.object.modifier_apply(modifier='d')
me=o.data;me.calc_loop_triangles();uv=me.uv_layers[0].data
MW=np.array(o.matrix_world);gn=[g.name[6:] for g in o.vertex_groups]
V=np.array([(MW@np.array([*v.co,1]))[:3]for v in me.vertices])@C.T
W=[]
for v in me.vertices:W.append([(gn[g.group],g.weight)for g in v.groups if g.weight>0])
# 指を握らせる
def rodr(a,t):
    a=a/np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+math.sin(t)*K+(1-math.cos(t))*K@K
FQ={};FP={}
def curl(n):
    if n in FQ:return FQ[n],FP[n]
    if 'Finger' not in n:return np.eye(3),P0[n]
    q,p=curl(par[n]);s=n[0];palm=R0[s+' Hand'][:,2]*(1 if s=='R' else -1);f=P0[s+' Finger2']-P0[s+' Hand']
    ang=.95 if 'Finger0' not in n else .35
    pp=q@(P0[n]-P0[par[n]])+p;Q=q@rodr(np.cross(f,palm),ang);FQ[n]=Q;FP[n]=pp;return Q,pp
V2=V.copy()
for i,w in enumerate(W):
    if not any('Finger' in n for n,_ in w):continue
    t=sum(x for _,x in w);s=np.zeros(3)
    for n,x in w:q,p=curl(n) if n in par else(np.eye(3),P0['Pelvis']);s+=x/t*(q@(V[i]-P0.get(n,P0['Pelvis']))+p)
    V2[i]=s
V=V2
slot={'body':0,'head':1,'helmet':2,'equipment':3}
def at(k,u,v):u=u%1;v=v%1;u=.008+u*.984;v=.008+v*.984;return ((k%2)+u)/2,((k//2)+(1-v))/2
pos=[];nor=[];uvs=[];jnt=[];wgt=[];team=[];idx=[];seen={}
N3=C@np.array(o.matrix_world.to_3x3())
def vw(i):
    a={}
    for n,x in W[i]:k=BN.index(keep(n));a[k]=a.get(k,0)+x
    L=sorted(a.items(),key=lambda t:-t[1])[:4] or [(0,1)];s=sum(x for _,x in L);return [k for k,_ in L]+[0]*(4-len(L)),[x/s for _,x in L]+[0]*(4-len(L))
for t in me.loop_triangles:
    k=[v for q,v in slot.items() if q in me.materials[t.material_index].name.split('_',1)[1]][0]
    for l,vi in zip(t.loops,t.vertices):
        n=N3@np.array(me.corner_normals[l].vector);n/=np.linalg.norm(n)
        u=at(k,*uv[l].uv);key=(vi,round(u[0],4),round(u[1],4),*np.round(n,1))
        if key not in seen:
            seen[key]=len(pos);pos.append(V[vi]);nor.append(n);uvs.append(u);j,w=vw(vi);jnt.append(j);wgt.append(w)
            p=V[vi];T=0
            for s in 'LR':                                   # 腕章
                a,b=P0[s+' UpperArm'],P0[s+' Forearm'];h=np.dot(p-a,b-a)/np.dot(b-a,b-a)
                if .38<h<.68 and BN[j[0]]==s+' UpperArm':T=1
            if k==2 and p[1]>1.72 and p[1]<1.765:T=1        # 鉄かぶとの帯
            if k==3:T=max(T,.45)
            team.append(T)
        idx.append(seen[key])
# 箱を足す（背のう・無線機・小銃）
DARK=(.4960,.4960)
def box(c,s,bone,taper=1,rot=None,t=0,col=DARK):
    c=np.array(c,float);s=np.array(s,float)/2
    for ax in range(3):
        for sg in(1,-1):
            n=np.zeros(3);n[ax]=sg;a,b=(ax+1)%3,(ax+2)%3;q=[]
            for da,db in((-1,-1),(1,-1),(1,1),(-1,1)):
                p=np.zeros(3);p[ax]=sg;p[a]=da;p[b]=db
                if taper!=1 and p[2]>0:p[:2]*=taper
                q.append(p*s)
            if sg<0:q=q[::-1]
            b0=len(pos)
            for p in q:
                m=n
                if rot is not None:p=rot@p;m=rot@n
                pos.append(p+c);nor.append(m);uvs.append(col);jnt.append([BN.index(bone),0,0,0]);wgt.append([1,0,0,0]);team.append(t)
            idx.extend([b0,b0+1,b0+2,b0,b0+2,b0+3])
packuv=at(3,.3,.35)
box((0,1.30,-.235),(.33,.40,.17),'Spine2',.86,col=packuv,t=.14);box((0,1.27,-.335),(.24,.22,.07),'Spine2',col=packuv,t=.10);box((0,1.53,-.23),(.34,.11,.12),'Spine2',col=packuv,t=.75)
box((-.13,1.72,-.25),(.012,.50,.012),'Spine2')
G=[((0,.0,.02),(.045,.075,.24)),((0,.012,.25),(.05,.055,.26)),((0,.02,.47),(.018,.018,.2)),((0,.02,.585),(.03,.03,.06)),((0,-.02,-.2),(.04,.10,.20)),((0,.0,-.1),(.03,.035,.12)),((0,.062,.03),(.022,.018,.22)),((0,.095,.02),(.04,.05,.09)),((0,.05,.36),(.012,.05,.012))]
for c,s in G:box(c,s,'Gun')
box((0,-.085,-.045),(.034,.12,.045),'Gun',rot=rodr(np.array([1.,0,0]),-.3));box((0,-.13,.085),(.03,.18,.06),'Gun',rot=rodr(np.array([1.,0,0]),.22))
print('tris',len(idx)//3,'verts',len(pos))
# ---- 動き：骨ごとの世界回転 Q（基準姿勢からの差）と位置
PP={n:P0[n] for n in KEEP};PP['Gun']=np.zeros(3);BP={n:(par[n] if par[n] in KEEP else None)for n in KEEP};BP['Pelvis']=None;BP['Gun']=None
nz=lambda v:np.array(v,float)/np.linalg.norm(v)
def frame(d,b):d=nz(d);b=np.array(b,float);b=nz(b-d*np.dot(b,d));return np.stack([d,b,np.cross(d,b)],1)
def turn(d0,b0,d1,b1):return frame(d1,b1)@frame(d0,b0).T
def eul(x=0,y=0,z=0):return rodr(np.array([0,1.,0]),y)@rodr(np.array([1.,0,0]),x)@rodr(np.array([0,0,1.]),z)
def ik(Q,X,a,b,c,T,pole):
    l1=np.linalg.norm(PP[b]-PP[a]);l2=np.linalg.norm(PP[c]-PP[b]);S=X[a];v=T-S;L=min(np.linalg.norm(v),(l1+l2)*.995);d=v/np.linalg.norm(v)
    ca=(l1*l1+L*L-l2*l2)/(2*l1*L);h=l1*math.sqrt(max(0,1-ca*ca));p=np.array(pole,float);p=nz(p-d*np.dot(p,d));E=S+d*l1*ca+p*h;T=S+d*L
    r0=PP[b]-PP[a];r1=PP[c]-PP[b];rp=PP[b]-(PP[a]+PP[c])/2;rp=rp-nz(PP[c]-PP[a])*np.dot(rp,nz(PP[c]-PP[a]))
    if 'Thigh' in a:rp=np.array([0,0,1.])
    Q[a]=turn(r0,rp,E-S,p);Q[b]=turn(r1,rp,T-E,p);X[b]=E;X[c]=T
def pose(pel,pq,spine,head,gun,gq,feet,legs=None,hands=True,lh=None,fq=None):
    Q={};X={};Q['Pelvis']=pq;X['Pelvis']=np.array(pel,float)
    for n,k in zip(('Spine','Spine1','Spine2'),(.3,.65,1)):
        w,v=ax(spine);Q[n]=(rodr(v,w*k) if w>1e-6 else np.eye(3))@pq if True else 0
        X[n]=X[BP[n]]+Q[BP[n]]@(PP[n]-PP[BP[n]])
    X['Neck']=X['Spine2']+Q['Spine2']@(PP['Neck']-PP['Spine2']);Q['Neck']=mix(Q['Spine2'],head,.5);X['Head']=X['Neck']+Q['Neck']@(PP['Head']-PP['Neck']);Q['Head']=head
    for s in 'LR':
        c=s+' Clavicle';Q[c]=Q['Spine2'];X[c]=X['Spine2']+Q['Spine2']@(PP[c]-PP['Spine2']);X[s+' UpperArm']=X[c]+Q[c]@(PP[s+' UpperArm']-PP[c])
    gun=np.array(gun,float);Q['Gun']=gq;X['Gun']=gun
    tr=gun+gq@np.array([-.035,-.10,-.10]);ik(Q,X,'R UpperArm','R Forearm','R Hand',tr,Q['Spine2']@np.array([-.75,-.75,-.25]))
    tl=gun+gq@np.array([.045,-.075,.20]) if lh is None else np.array(lh,float);ik(Q,X,'L UpperArm','L Forearm','L Hand',tl,Q['Spine2']@np.array([.55,-1,-.1]))
    for s,sg in(('R',1),('L',-1)):
        f=PP[s+' Forearm'];fd=P0[s+' Finger2']-P0[s+' Hand'];pm=R0[s+' Hand'][:,2]*sg
        if s=='R':Q['R Hand']=turn(fd,pm,gq@np.array([.25,.12,1.]),gq@np.array([1.,0,0]))
        elif lh is None:Q['L Hand']=turn(fd,pm,gq@np.array([-.35,.45,.8]),gq@np.array([-.5,.85,0]))
        else:Q['L Hand']=Q['L Forearm']
    if legs:
        for n in legs:Q[n]=legs[n]
        for s in 'LR':
            X[s+' Thigh']=X['Pelvis']+pq@(PP[s+' Thigh']-PP['Pelvis'])
            for a,b in((' Thigh',' Calf'),(' Calf',' Foot')):X[s+b]=X[s+a]+Q[s+a]@(PP[s+b]-PP[s+a])
    else:
        for s in 'LR':
            X[s+' Thigh']=X['Pelvis']+pq@(PP[s+' Thigh']-PP['Pelvis']);T,pl=feet[s][:2];ik(Q,X,s+' Thigh',s+' Calf',s+' Foot',np.array(T,float),pl);Q[s+' Foot']=feet[s][2] if len(feet[s])>2 else eul(0,.35 if s=='L' else -.35)
    return Q,X
def ax(R):
    w=math.acos(max(-1,min(1,(np.trace(R)-1)/2)));
    if w<1e-6:return 0,np.array([1.,0,0])
    v=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]]);return w,v/np.linalg.norm(v)
def mix(A_,B_,t):
    w,v=ax(B_@A_.T);return (rodr(v,w*t) if w>1e-6 else np.eye(3))@A_
def qt(R):
    w=math.sqrt(max(0,1+np.trace(R)))/2
    if w>.1:q=[(R[2,1]-R[1,2])/(4*w),(R[0,2]-R[2,0])/(4*w),(R[1,0]-R[0,1])/(4*w),w]
    else:
        i=int(np.argmax(np.diag(R)));j,k=(i+1)%3,(i+2)%3;s=math.sqrt(1+R[i,i]-R[j,j]-R[k,k])*2;q=[0]*4;q[i]=s/4;q[j]=(R[i,j]+R[j,i])/s;q[k]=(R[i,k]+R[k,i])/s;q[3]=(R[k,j]-R[j,k])/s
    q=np.array(q);return q/np.linalg.norm(q)
clips={}
def put(name,frames,fps,loop=False):
    D=[]
    for Q,X in frames:
        r=[*X['Pelvis'],*X['Gun']]
        for n in BN:r+=list(qt(Q[n] if BP[n] is None else Q[BP[n]].T@Q[n]))
        D.append(r)
    D=np.array(D,'f4')
    for b in range(len(BN)):
        for i in range(1,len(D)):
            if np.dot(D[i,6+b*4:10+b*4],D[i-1,6+b*4:10+b*4])<0:D[i,6+b*4:10+b*4]*=-1
    clips[name]=dict(n=len(D),fps=fps,loop=loop,data=D)
I=np.eye(3);sin=math.sin
def stand(t,rec=0):b=.006*sin(t*2*math.pi);return pose((0,.86+b*.5,0),eul(0,-.45),eul(.18,.12),eul(.08,0,.10),(-.13,1.415+b,.30-rec*.05),eul(-.0-rec*.05,0),{'L':((.13,.10,.20),(.2,0,1)),'R':((-.16,.10,-.24),(-.4,0,1),eul(0,-.7))})
def kneel(t,rec=0):b=.006*sin(t*2*math.pi);return pose((0,.47+b*.4,-.03),eul(.02,-.42),eul(.16,.10),eul(.06,0,.10),(-.125,1.015+b,.31-rec*.05),eul(-rec*.05,0),{'L':((.14,.10,.30),(.25,.3,1)),'R':((-.15,.10,-.42),(-.35,-1,.8),eul(1.15,-.35))})
def duck(t):b=.008*sin(t*2*math.pi);return pose((0,.36+b*.4,-.06),eul(.12,-.25),eul(.62,-.1),eul(.42,.15),(-.10,.64+b,.36),eul(.42,.75,0),{'L':((.15,.10,.20),(.35,.4,1)),'R':((-.15,.10,-.33),(-.45,-.6,.9),eul(1.05,-.35))})
def prone(t,rec=0):b=.003*sin(t*2*math.pi);pq=eul(1.45,.12);return pose((.02,.15,-.42),pq,eul(-.42,0),eul(.06,0,.08),(-.12,.33+b,.46-rec*.05),eul(-rec*.03,0),{'L':((.27,.07,-1.22),(.5,-.3,-.1),eul(2.6,.5)),'R':((-.25,.07,-1.24),(-.5,-.3,-.1),eul(2.6,-.5))})
T24=[i/24 for i in range(24)]
put('stand',[stand(t)for t in T24],10,True);put('kneel',[kneel(t)for t in T24],10,True);put('duck',[duck(t)for t in T24],10,True);put('prone',[prone(t)for t in T24],10,True)
rc=[0,1,.7,.35,.1,0]
put('standF',[stand(0,r)for r in rc],40);put('kneelF',[kneel(0,r)for r in rc],40);put('proneF',[prone(0,r)for r in rc],40)
# 手榴弾
def thr(t):
    k=lambda a,b:max(0,min(1,(t-a)/(b-a)));w=k(0,.35);f=k(.42,.62);e=k(.7,1);tw=.5*w-1.05*f+.55*e
    lh=np.array([.42,1.55,-.35])*w*(1-f)+np.array([.10,1.62,.62])*f*(1-e)+np.array([.2,1.1,.3])*((1-w)+e)
    return pose((0,.84-.04*w,-.05+.13*f),eul(0,tw*.4),eul(-.12*w+.45*f-.2*e,tw),eul(-.05,0),(-.24,1.18,.16),eul(.55,.5),{'L':((.14,.10,.25*f+.1),(.2,0,1)),'R':((-.16,.10,-.28),(-.4,0,1),eul(.2,-.6))},lh=lh)
put('throw',[thr(i/29)for i in range(30)],26)
# 倒れる
def fall(t,back):
    k=min(1,t/.75);g=k*k;yaw=.5*k;s=-1 if back else 1
    pel=np.array([0,.86-(.86-.13)*g,s*.42*g]);pq=eul(s*1.5*g,-.4+yaw);kn=math.sin(k*math.pi)*.3
    sp=eul((-.35 if back else .3)*math.sin(k*math.pi)-s*.05*g,.15);hd=eul(s*1.35*g,.5*g);gun=np.array([-.13-.25*g,1.41-1.37*g,.30+s*.15*g+(.15 if back else .4)*g]);gq=eul(.3*k*(1-k),1.2*g,1.5*g)
    fl=lambda x:((x*.13+x*.1*g,.10-.03*g,(.2 if x>0 else -.2)*(1-g)-(.42*g if s>0 else -.42*g)*0+(-.42 if s>0 else .45)*g*1.0),(x*.4,.2,1 if s>0 else .6),eul((1.3 if s>0 else -.9)*g,x*.6))
    Q,X=pose(pel,pq,sp,hd,gun,gq,{'L':fl(1),'R':fl(-1)})
    if k>.45:                                                   # 腕は投げ出す
        m=(k-.45)/.55
        for sd,x in(('L',1),('R',-1)):
            Y=dict(X);Z=dict(Q);ik(Z,Y,sd+' UpperArm',sd+' Forearm',sd+' Hand',X[sd+' UpperArm']+np.array([x*.42,-.06,s*.25*x+.1]),(0,1,0))
            for n in(' UpperArm',' Forearm'):Q[sd+n]=mix(Q[sd+n],Z[sd+n],m)
            Q[sd+' Hand']=mix(Q[sd+' Hand'],Z[sd+' Forearm'],m)
    return Q,X
put('dieB',[fall(i/23,True)for i in range(24)],30);put('dieF',[fall(i/23,False)for i in range(24)],30)
# 走り（実際の動きの記録から脚と腰を使う）
A2=load(RB+'Animations/all_animations_max_motextr_xy/m_run_fast_01.max.fbx');sc=bpy.context.scene;fr=[]
for f in range(1,19):
    sc.frame_set(f);bpy.context.view_layer.update();q={};x={}
    for n in ['Pelvis','L Thigh','L Calf','L Foot','R Thigh','R Calf','R Foot']:
        M=A2.matrix_world@A2.pose.bones['Bip01 '+n].matrix;q[n]=C@np.array(M.to_3x3().normalized())@R0[n].T;x[n]=C@np.array(M.to_translation())
    fr.append((q,x))
mid=np.mean([x['Pelvis'] for _,x in fr],0);out=[]
for i,(q,x) in enumerate(fr):
    p=np.array([0,x['Pelvis'][1],0.]);ph=i/18*2*math.pi;b=.02*sin(ph*2)
    out.append(pose(p,q['Pelvis'],eul(.30,.06*sin(ph)),eul(.05,0),(-.06+.02*sin(ph),p[1]+.33+b,.30),eul(.25,.55+.08*sin(ph),0),None,legs={k:v for k,v in q.items() if k!='Pelvis'}))
fps=30;put('run',out,fps,True);print('run pelvis',mid, 'anim fps',sc.render.fps)
# ---- 絵
AT=Image.new('RGB',(1024,1024),(70,72,70));T=AV+'Textures/sm004_'
for n,k in slot.items():
    im=Image.open(T+n+'_color'+('_acu' if n!='head' or os.path.exists(T+n+'_color_acu.tga') else '')+'.tga').convert('RGB').resize((512,512),Image.LANCZOS);AT.paste(im,((k%2)*512,(k//2)*512))
AT.paste((26,27,29),(500,500,524,524));AT.save(OUT+'/soldier.webp',quality=86)
hd=dict(verts=len(pos),tris=len(idx)//3,bones=[dict(n=n,p=BN.index(BP[n]) if BP[n] else -1,o=[round(float(v),5)for v in PP[n]])for n in BN],clips={k:dict(n=c['n'],fps=c['fps'],loop=c['loop'])for k,c in clips.items()})
hj=json.dumps(hd,separators=(',',':')).encode();hj+=b' '*(-len(hj)%4)
q=np.concatenate([(np.array(wgt)*255).round().astype('u1')]).tobytes()
buf=struct.pack('<I',len(hj))+hj+np.array(pos,'f4').tobytes()+np.array(uvs,'f4').tobytes()+(np.array(nor)*127).round().astype('i1').tobytes()+b'\0'*(-(len(nor)*3)%4)+np.array(jnt,'u1').tobytes()+q+(np.array(team)*255).round().astype('u1').tobytes()+b'\0'*(-len(team)%4)+np.array(idx,'u2').tobytes()+b'\0'*(-(len(idx)*2)%4)
for c in clips.values():
    D=c['data'];buf+=(np.clip(D[:,:6]/3,-1,1)*32767).round().astype('i2').tobytes()+(D[:,6:]*32767).round().astype('i2').tobytes()
open(OUT+'/soldier.bin','wb').write(buf);print(len(buf),os.path.getsize(OUT+'/soldier.webp'))
