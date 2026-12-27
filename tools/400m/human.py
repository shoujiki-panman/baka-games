import bpy,bmesh,json,sys,math,numpy as np,time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
D='/home/claude/dl/mh/makehuman/data/'; OUT=sys.argv[1]; SEED=int(sys.argv[2]); MUS=float(sys.argv[3]); WGT=float(sys.argv[4]); GROW=float(sys.argv[5]); FRAMES=int(sys.argv[6])
V=[];groups={};g=None
for l in open(D+'3dobjs/base.obj'):
    if l[0]=='v' and l[1]==' ': V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g=l.split()[1]; groups.setdefault(g,[])
    elif l.startswith('f '): groups[g].append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V=np.array(V)
def tgt(name,w):
    if w==0: return
    for l in open(D+'targets/macrodetails/'+name+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); V[int(a[0])]+=w*np.array([float(x) for x in a[1:4]])
eth={0:'caucasian',1:'african',2:'asian',3:'caucasian'}[SEED%4]
tgt(eth+'-male-young',1); 
tgt('universal-male-young-averagemuscle-averageweight',(1-MUS)*(1-WGT)); tgt('universal-male-young-maxmuscle-averageweight',MUS*(1-WGT)); tgt('universal-male-young-averagemuscle-maxweight',(1-MUS)*WGT); tgt('universal-male-young-maxmuscle-maxweight',MUS*WGT)
V*=0.1
rig=json.load(open('/home/claude/dl/rig/rig.cmu_mb.json')); W0=json.load(open('/home/claude/dl/rig/weights.cmu_mb.json'))['weights']
def cube(n): return V[sorted({i for f in groups[n] for i in f})].mean(0)
J={k:(cube(v['head']['cube_name']) if v['head']['strategy']=='CUBE' else V[v['head']['vertex_indices']].mean(0)) for k,v in rig.items()}
# --- curl fingers
def rot(p,o,ax,a):
    ax=ax/np.linalg.norm(ax); q=p-o; c,s=math.cos(a),math.sin(a); return o+q*c+np.cross(ax,q)*s+np.outer(q@ax,ax)*(1-c)
for sd,L in (('l','Left'),('r','Right')):
    w={}
    for bn in (L+'FingerBase',L+'HandFinger1',L[0]+'Thumb'): w[bn]=np.zeros(len(V)); 
    for bn in w:
        for i,x in W0.get(bn,[]): w[bn][i]=x
    ax=cube(f'joint-{sd}-finger-5-1')-cube(f'joint-{sd}-finger-2-1')
    if sd=='r': ax=-ax
    base=(cube(f'joint-{sd}-finger-2-1')+cube(f'joint-{sd}-finger-5-1'))/2
    hand=V.copy(); fing=w[L+'HandFinger1']+0
    mid=(cube(f'joint-{sd}-finger-3-2')); tip=cube(f'joint-{sd}-finger-3-3')
    dirh=mid-base; dirh/=np.linalg.norm(dirh)
    # mask: vertices beyond knuckles along finger dir, not thumb
    sel=sorted({i for f in groups['body'] for i in f}); P=V[sel]
    th=np.array([w[L[0]+'Thumb'][i] for i in sel])
    near=np.linalg.norm(P-J[L+'Hand'],axis=1)<.24
    s=(P-base)@dirh; m=near&(th<.3)
    sg=-1 if sd=='l' else 1
    for off,ang in ((0.0,1.0),(np.linalg.norm(mid-base),1.15),(np.linalg.norm(tip-base),.7)):
        o=base+dirh*off; k=np.clip((s-off+.012)/.024,0,1)*m
        Q=np.array(V[sel]); 
        # rotate progressively: later joints first would need FK; do from tip to base
    for off,ang in ((np.linalg.norm(tip-base),.75),(np.linalg.norm(mid-base),1.15),(0.0,.95)):
        o=base+dirh*off; k=np.clip((s-off+.010)/.020,0,1)*m
        for idx,kk in zip(np.nonzero(k>0)[0],k[k>0]): V[sel[idx]]=rot(V[sel[idx]][None],o,ax,sg*ang*kk)[0]
    k=np.clip(th*1.3-.2,0,1)*near; o=J[L[0]+'Thumb']
    for idx,kk in zip(np.nonzero(k>0)[0],k[k>0]): V[sel[idx]]=rot(V[sel[idx]][None],o,dirh,(-sg)*.55*kk)[0]
B=['Hips','Spine','Chest','Neck','Head','LClav','LArm','LFore','LHand','RClav','RArm','RFore','RHand','LUp','LLeg','LFoot','RUp','RLeg','RFoot']
MAP=dict(Hips='Hips',LHipJoint='Hips',RHipJoint='Hips',LowerBack='Spine',Spine='Spine',Spine1='Chest',Neck='Neck',Neck1='Neck',Head='Head')
for s,L in (('L','Left'),('R','Right')): MAP.update({L+'Shoulder':s+'Clav',L+'Arm':s+'Arm',L+'ForeArm':s+'Fore',L+'Hand':s+'Hand',L+'FingerBase':s+'Hand',L+'HandFinger1':s+'Hand',s+'Thumb':s+'Hand',L+'UpLeg':s+'Up',L+'Leg':s+'Leg',L+'Foot':s+'Foot',L+'ToeBase':s+'Foot'})
HD=dict(Hips='Hips',Spine='LowerBack',Chest='Spine1',Neck='Neck',Head='Head',LClav='LeftShoulder',LArm='LeftArm',LFore='LeftForeArm',LHand='LeftHand',RClav='RightShoulder',RArm='RightArm',RFore='RightForeArm',RHand='RightHand',LUp='LeftUpLeg',LLeg='LeftLeg',LFoot='LeftFoot',RUp='RightUpLeg',RLeg='RightLeg',RFoot='RightFoot')
W=np.zeros((len(V),19))
for k,v in W0.items():
    if k in MAP:
        for i,x in v: W[i,B.index(MAP[k])]+=x
W/=np.maximum(W.sum(1,keepdims=True),1e-6)
bodyv=sorted({i for f in groups['body'] for i in f}); floor=V[bodyv][:,1].min(); V[:,1]-=floor
for k in J: J[k]=J[k]-np.array([0,floor,0])
joints={b:[round(float(x),4) for x in J[HD[b]]] for b in B}
joints['tip']={'Head':[0,round(float(V[bodyv][:,1].max()),4),0.0],'LHand':list(map(float,(V[:,:][[i for i in bodyv if V[i,0]>.3 and W[i,8]>.9]]).mean(0))),'LToe':list(map(float,J['LeftToeBase']))}
print('height',V[bodyv][:,1].max(),json.dumps(joints))
bt=cKDTree(V[bodyv]); BW=W[bodyv]
def skin(P):
    d,i=bt.query(P,k=6); w=1/(d**2+1e-5); w/=w.sum(1,keepdims=True); return (BW[i]*w[...,None]).sum(1)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=FRAMES+2
def mk(name,verts,faces):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(x) for x in verts],[],faces); m.update(); o=bpy.data.objects.new(name,m); sc.collection.objects.link(o); return o
def sub(faces,cond=None):
    f=[x for x in faces if cond is None or cond(V[x].mean(0))]; ids=sorted({i for x in f for i in x}); r={i:n for n,i in enumerate(ids)}; return ids,[[r[i] for i in x] for x in f]
# collision body (Z-up not needed; gravity along -Y)
ids,fs=sub(groups['body']); bo=mk('body',V[ids],fs); bo.modifiers.new('c','COLLISION'); bo.collision.thickness_outer=.004; bo.collision.cloth_friction=8
sc.gravity=(0,-9.81,0)
rng=np.random.default_rng(SEED)
hipY=J['LeftUpLeg'][1]; waistY=hipY+.10; wr=J['LeftHand']; elb=J['LeftForeArm']; neckY=J['Neck'][1]
def garment(kind,infl,sublev):
    if kind=='shirt': cond=lambda c:(c[1]>waistY-.03) and not (abs(c[0])>.25 and np.dot(np.array([abs(c[0]),c[1],c[2]])-wr,wr-elb)/np.linalg.norm(wr-elb)>-.004) and c[1]<neckY+.035
    else: cond=lambda c:(c[1]<waistY+.05) and c[1]>.10 and abs(c[0])<.34 and not (abs(c[0])>.24 and c[1]>hipY-.25)
    ids,fs=sub(groups['helper-tights'],cond)
    o=mk(kind,V[ids],fs); me=o.data
    n=np.zeros((len(ids),3)); me.calc_loop_triangles(); me.vertices.foreach_get('normal',n.ravel()) if False else None
    n=np.array([v.normal[:] for v in me.vertices]); P=V[ids]+n*infl
    for i,v in enumerate(me.vertices): v.co=P[i]
    s=o.modifiers.new('s','SUBSURF'); s.levels=sublev; s.subdivision_type='CATMULL_CLARK'
    dg=bpy.context.evaluated_depsgraph_get(); m2=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=m2
    co=np.array([v.co[:] for v in m2.vertices]); pin=np.zeros(len(co))
    if kind=='shirt':
        pin=np.maximum(pin,np.clip((waistY+.012-co[:,1])/.02,0,1)); a=np.abs(co[:,0]); q=np.stack([a,co[:,1],co[:,2]],1); t=((q-wr)@(wr-elb))/np.linalg.norm(wr-elb); pin=np.maximum(pin,np.where(a>.25,np.clip((t+.035)/.02,0,1),0)); pin=np.maximum(pin,np.where(a<.13,np.clip((co[:,1]-neckY-.0)/.02,0,1),0))
    else:
        pin=np.maximum(np.clip((co[:,1]-(waistY+.012))/.02,0,1),np.clip((.165-co[:,1])/.03,0,1))
    vg=o.vertex_groups.new(name='pin')
    for i,p in enumerate(pin):
        if p>0: vg.add([i],float(p),'REPLACE')
    c=o.modifiers.new('cl','CLOTH'); st=c.settings; st.quality=7; st.mass=.35; st.tension_stiffness=22; st.compression_stiffness=22; st.shear_stiffness=8; st.bending_stiffness=1.1; st.vertex_group_mass='pin'; st.pin_stiffness=1; st.shrink_min=-GROW; st.air_damping=2; st.time_scale=.7
    c.collision_settings.distance_min=.009; c.collision_settings.use_self_collision=False; c.collision_settings.collision_quality=3
    c.point_cache.frame_start=1; c.point_cache.frame_end=FRAMES+2
    # small random push for asymmetry
    for v in o.data.vertices:
        if pin[v.index]<.5: v.co+=v.normal*float(rng.normal(0,.0025))
    return o
t=time.time(); G=[garment('shirt',.014,1),garment('pants',.016,1)]
for o in G: print(o.name,len(o.data.vertices))
for f in range(1,FRAMES+1): sc.frame_set(f)
print('cloth',round(time.time()-t,1))
dg=bpy.context.evaluated_depsgraph_get(); parts=[]
for mi,o in enumerate(G):
    ss=o.modifiers.new('s2','SUBSURF'); ss.levels=1; dg=bpy.context.evaluated_depsgraph_get(); m=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); 
    bm=bmesh.new(); bm.from_mesh(m); bmesh.ops.smooth_vert(bm,verts=bm.verts,factor=.25,use_axis_x=True,use_axis_y=True,use_axis_z=True); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(m); m.update()
    P=np.array([v.co[:] for v in m.vertices]); N=np.array([v.normal[:] for v in m.vertices]); F=np.array([p.vertices[:] for p in m.polygons]); parts.append((P,N,F,np.full(len(P),mi)))
# skin: head+neck, hands
def bodypart(cond,mat):
    f=[x for x in groups['body'] if cond(V[x].mean(0),x)]; ids=sorted({i for x in f for i in x}); r={i:n for n,i in enumerate(ids)}; o=mk('p',V[ids],[[r[i] for i in x] for x in f]); m=o.data; bm=bmesh.new(); bm.from_mesh(m); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(m); m.update()
    P=np.array([v.co[:] for v in m.vertices]); N=np.array([v.normal[:] for v in m.vertices]); F=np.array([p.vertices[:] for p in m.polygons]); parts.append((P,N,F,np.full(len(P),mat)))
bodypart(lambda c,x:c[1]>neckY-.03 and abs(c[0])<.12,4)
bodypart(lambda c,x:abs(c[0])>.25 and np.dot(np.array([abs(c[0]),c[1],c[2]])-wr,wr-elb)/np.linalg.norm(wr-elb)>-.05 and c[1]>.3,4)
off=0;PP=[];NN=[];FF=[];MM=[]
for P,N,F,M in parts: PP.append(P);NN.append(N);FF.append(F+off);MM.append(M);off+=len(P)
PP=np.concatenate(PP);NN=np.concatenate(NN);FF=np.concatenate(FF);MM=np.concatenate(MM); WW=skin(PP)
np.savez(OUT,P=PP,N=NN,F=FF,M=MM,W=WW,joints=json.dumps(joints)); json.dump(joints,open(OUT+'.json','w'))
# torso slices for gear
for y in np.arange(waistY-.1,neckY+.05,.04):
    s=PP[(np.abs(PP[:,1]-y)<.02)&(np.abs(PP[:,0])<.21)&(MM<2)]; 
    if len(s): print('slice y%.2f x+-%.3f z %.3f..%.3f'%(y,np.abs(s[:,0]).max(),s[:,2].min(),s[:,2].max()))
hd=PP[(PP[:,1]>J['Head'][1]+.02)&(np.abs(PP[:,0])<.12)]; print('head',hd.min(0),hd.max(0)); 
ft=V[bodyv]; ft=ft[(ft[:,1]<.10)&(ft[:,0]>0)]; print('foot',ft.min(0),ft.max(0)); ft=V[bodyv]; ft=ft[(np.abs(ft[:,1]-.2)<.02)&(ft[:,0]>0)]; print('calf',ft.min(0),ft.max(0))
print('tris',len(FF),'verts',len(PP))
