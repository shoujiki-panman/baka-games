# 座った人の体に布をかぶせる（布の計算は Blender）
import bpy,json,math,struct,numpy as np,random,sys
from mathutils import Vector; from mathutils.bvhtree import BVHTree
r=json.load(open('/home/claude/game/build/seiza.json')); V=np.array(r['v']).reshape(-1,3); I=np.array(r['i']).reshape(-1,3)
out=sys.argv[-1]
def sim(seed,rot,size):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(seed)
    me=bpy.data.meshes.new('b'); me.from_pydata([(x,-z,y) for x,y,z in V],[],I.tolist()); b=bpy.data.objects.new('b',me); sc.collection.objects.link(b)
    m=b.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.022
    b.modifiers.new('c','COLLISION'); b.collision.thickness_outer=.012; b.collision.cloth_friction=28
    fl=bpy.data.meshes.new('f'); fl.from_pydata([(-3,-3,0),(3,-3,0),(3,3,0),(-3,3,0)],[],[(0,1,2,3)]); f=bpy.data.objects.new('f',fl); sc.collection.objects.link(f); f.modifiers.new('c','COLLISION'); f.collision.thickness_outer=.012; f.collision.cloth_friction=30
    N=66; vs=[]; top=V[:,1].max()
    for j in range(N+1):
        for i in range(N+1):
            x=(i/N-.5)*size; y=(j/N-.5)*size*1.05; c,s=math.cos(rot),math.sin(rot); vs.append((x*c-y*s+random.uniform(-.004,.004),x*s+y*c-.02,top+.05+random.uniform(-.004,.004)))
    fs=[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(N) for i in range(N)]
    cm=bpy.data.meshes.new('c'); cm.from_pydata(vs,[],fs); c=bpy.data.objects.new('c',cm); sc.collection.objects.link(c)
    k=c.modifiers.new('k','CLOTH'); S=k.settings; S.quality=10; S.mass=.35; S.tension_stiffness=18; S.compression_stiffness=14; S.shear_stiffness=6; S.bending_stiffness=.35; S.air_damping=1.4
    k.collision_settings.distance_min=.012; k.collision_settings.collision_quality=4; k.collision_settings.use_self_collision=True; k.collision_settings.self_distance_min=.010
    k.point_cache.frame_start=1; k.point_cache.frame_end=130; sc.frame_end=130
    for fr in range(1,131): sc.frame_set(fr)
    d=bpy.context.evaluated_depsgraph_get(); ev=c.evaluated_get(d).to_mesh(); P=np.array([v.co[:] for v in ev.vertices]); 
    # なめらかに
    Q=P.reshape(N+1,N+1,3).copy()
    for _ in range(1): Q[1:-1,1:-1]=Q[1:-1,1:-1]*.6+.1*(Q[:-2,1:-1]+Q[2:,1:-1]+Q[1:-1,:-2]+Q[1:-1,2:])
    P=Q.reshape(-1,3); T=np.array([[a,b,c] for a,b,c,d in fs]+[[a,c,d] for a,b,c,d in fs])
    n=np.zeros_like(P); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(n,T[:,q],fn) for q in range(3)]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    bvh=BVHTree.FromPolygons([Vector(p) for p in P],T.tolist()); fb=BVHTree.FromPolygons([Vector(p) for p in [(-3,-3,0),(3,-3,0),(3,3,0),(-3,3,0)]],[(0,1,2,3)])
    ao=[]; rs=np.random.RandomState(1); D=rs.normal(size=(36,3)); D/=np.linalg.norm(D,axis=1,keepdims=True)
    for p,nn in zip(P,n):
        h=0;w=0
        for dd in D:
            q=dd if dd@nn>0 else -dd; cs=q@nn; w+=cs; o=Vector(p+nn*.006); hit=bvh.ray_cast(o,Vector(q),.7)[0] or (fb.ray_cast(o,Vector(q),.5)[0]); h+=0 if hit else cs
        ao.append(h/w)
    P3=np.c_[P[:,0],P[:,2],-P[:,1]]; n3=np.c_[n[:,0],n[:,2],-n[:,1]]; print('cloth',seed,P3.min(0).round(2),P3.max(0).round(2),'ao',np.mean(ao).round(2)); return P3,n3,np.array(ao),T
for q,(sd,ro,sz) in enumerate([(1,.35,2.05),(2,1.05,1.95)]):
    P,n,ao,T=sim(sd,ro,sz); lo=P.min(0); sc_=P.max(0)-lo; b=struct.pack('<4I6f',1,len(P),len(T)*3,0,*lo,*sc_)
    b+=((P-lo)/sc_*65535).astype('<u2').tobytes()+(n*127).round().astype('i1').tobytes()+(ao*255).clip(0,255).astype('u1').tobytes()+T.astype('<u2').tobytes(); open(f'{out}/veil{q}.bin','wb').write(b)
