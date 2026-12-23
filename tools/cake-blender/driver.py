# 運転手: MakeHuman(CC0)の人体と骨格を使い、手首IKと指の関節でハンドルを握らせる
import bpy, json, math as m
from mathutils import Vector as V, Matrix as M, noise
from pathlib import Path
def build(here,COL,ST,RR,seat,mats,FR,col_rot,settle=36):
    C=bpy.context.scene.collection; J=json.load(open(Path(here)/'body.json'))
    ar=bpy.data.armatures.new('RIG'); A=bpy.data.objects.new('RIG',ar); C.objects.link(A); bpy.context.view_layer.objects.active=A; A.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for n,b in J['bones'].items():
        e=ar.edit_bones.new(n); e.head=b['h']; e.tail=b['t']; e.roll=b['r']
        if (e.tail-e.head).length<1e-4: e.tail=e.head+V((0,0,.02))
    for n,b in J['bones'].items():
        if b['p']: ar.edit_bones[n].parent=ar.edit_bones[b['p']]
    bpy.ops.object.mode_set(mode='POSE')
    me=bpy.data.meshes.new('BODY'); me.from_pydata([tuple(q) for q in J['v']],[],J['f']); O=bpy.data.objects.new('BODY',me); C.objects.link(O)
    for n,w in J['w'].items():
        g=O.vertex_groups.new(name=n)
        for i,x in w: g.add([i],x,'REPLACE')
    A.rotation_euler=(0,0,m.pi); A.location=seat; O.parent=A
    md=O.modifiers.new('arm','ARMATURE'); md.object=A; md.use_deform_preserve_volume=True
    pb=A.pose.bones; H=lambda n:V(J['bones'][n]['h'])
    def turn(n,axis,deg):   # 静止姿勢の座標での回転
        b=pb[n]; R=ar.bones[n].matrix_local.to_3x3(); b.rotation_mode='QUATERNION'; q=(R.inverted()@M.Rotation(m.radians(deg),3,axis)@R).to_quaternion(); b.rotation_quaternion=b.rotation_quaternion@q if False else q
    # 腰掛け
    X=V((1,0,0))
    for s in 'lr': turn('thigh_'+s,X,-82); turn('calf_'+s,X,62)
    turn('spine_01',X,-7); turn('spine_02',X,3); turn('spine_03',X,5)
    IK={}
    for s,ang in(('r',4),('l',176)):   # A は180度回っているので _r が車の右(+x)
        f0=(H('middle_01_'+s)-H('hand_'+s)).normalized(); a0=(H('index_01_'+s)-H('pinky_01_'+s)); a0=(a0-f0*a0.dot(f0)).normalized(); p0=f0.cross(a0).normalized()
        tip=H('middle_03_'+s)-H('middle_01_'+s)
        if p0.dot(tip)<0: p0=-p0
        rot0=M((f0,a0,p0)).transposed()
        th=m.radians(ang); r=V((m.cos(th),0,m.sin(th))); up=V((-m.sin(th),0,m.cos(th)))*(1 if s=='r' else -1); fw=V((0,1,0))
        f1=(fw*.93-r*.30+up*.16).normalized(); a1=(up-f1*up.dot(f1)).normalized(); p1=f1.cross(a1); p1=p1 if p1.dot(-r)>0 else -p1
        if (f0.cross(a0)).dot(p0)*(f1.cross(a1)).dot(p1)<0: print('MIRROR',s)
        rot1=M((f1,a1,p1)).transposed(); D=rot1@rot0.inverted()@ar.bones['hand_'+s].matrix_local.to_3x3()
        kn=(H('middle_01_'+s)-H('hand_'+s)).length
        e=bpy.data.objects.new('GRIP_'+s,None); C.objects.link(e); e.parent=ST; e.matrix_local=M.Translation(r*RR-p1*.0275-f1*(kn-.0125))@D.to_4x4()
        pl=bpy.data.objects.new('POLE_'+s,None); C.objects.link(pl); pl.location=V(seat)+V((.62 if s=='r' else -.62,.05,.02))
        c=pb['lowerarm_'+s].constraints.new('IK'); c.target=e; c.chain_count=2; c.pole_target=pl; IK[s]=c
        c=pb['hand_'+s].constraints.new('COPY_ROTATION'); c.target=e
        turn('clavicle_'+s,V((0,0,1)),14 if s=='r' else -14)
        for k,n in enumerate(('index','middle','ring','pinky')):
            for j,d in((1,58+k*2),(2,80),(3,36)):
                ax=a0; sg=1 if (M.Rotation(.3,3,ax)@f0).dot(p0)>0 else -1; turn(f'{n}_0{j}_{s}',ax,sg*d)
        td=(H('thumb_03_'+s)-H('thumb_01_'+s)).normalized(); 
        axp=td.cross(p0).normalized(); turn('thumb_01_'+s,axp,14); turn('thumb_02_'+s,a0.cross(td).normalized()*(1),10); turn('thumb_03_'+s,axp,18)
    # ポール角: 肘がポールへ最も近づく角度を探す
    dg=bpy.context.evaluated_depsgraph_get
    for s,c in IK.items():
        best=(9,0); pl=c.pole_target.matrix_world.translation.copy()
        for a in range(-180,180,10):
            c.pole_angle=m.radians(a); bpy.context.view_layer.update(); el=A.matrix_world@pb['lowerarm_'+s].head; dd=(el-c.pole_target.location).length
            if dd<best[0]: best=(dd,a)
        c.pole_angle=m.radians(best[1]); bpy.context.view_layer.update(); w=A.matrix_world@pb['hand_'+s].head; print('IK',s,best,'reach err',(w-c.target.matrix_world.translation).length)
    # 部位で素材を分ける
    dom={}
    for n,w in J['w'].items():
        for i,x in w:
            if x>dom.get(i,('',0))[1]: dom[i]=(n,x)
    hw={s:H('hand_'+s) for s in 'lr'}; la={s:(H('hand_'+s)-H('lowerarm_'+s)).normalized() for s in 'lr'}
    def zone(i):
        n=dom.get(i,('',0))[0]; s=n[-1]
        if n[:-2] in('hand','lowerarm') or n.split('_')[0] in('index','middle','ring','pinky','thumb'):
            t=(V(J['v'][i])-hw[s]).dot(la[s])
            return ('G' if t>-.030 else 'A'),t
        if n[:-2]=='upperarm': return 'A',-9
        return 'B',0
    Z=[zone(i) for i in range(len(J['v']))]
    # 手袋 = 手の面だけ残す
    def sub(name,keep,mat,off):
        q=[f for f in J['f'] if all(keep(i) for i in f)]; us=sorted({i for f in q for i in f}); mp={a:k for k,a in enumerate(us)}
        me.update(); mm=bpy.data.meshes.new(name); mm.from_pydata([tuple(V(J['v'][i])+me.vertices[i].normal*off(i)) for i in us],[],[[mp[i] for i in f] for f in q]); mm.polygons.foreach_set('use_smooth',[True]*len(mm.polygons)); o=bpy.data.objects.new(name,mm); C.objects.link(o); mm.materials.append(mat); o.parent=A
        for n,w in J['w'].items():
            ww=[(mp[i],x) for i,x in w if i in mp]
            if ww:
                g=o.vertex_groups.new(name=n)
                for i,x in ww: g.add([i],x,'REPLACE')
        d=o.modifiers.new('arm','ARMATURE'); d.object=A; d.use_deform_preserve_volume=True; return o,us
    gl,_=sub('GLOVES',lambda i:Z[i][0]=='G' ,mats['glove'],lambda i:.0016); s_=gl.modifiers.new('sub','SUBSURF'); s_.levels=s_.render_levels=2; q=gl.modifiers.new('sol','SOLIDIFY'); q.thickness=.0015; q.offset=1
    sh,_=sub('SHIRT',lambda i:Z[i][0]!='B' and -.10<Z[i][1]<.004,mats['shirt'],lambda i:.0065); s_=sh.modifiers.new('sub','SUBSURF'); s_.levels=s_.render_levels=2; q=sh.modifiers.new('sol','SOLIDIFY'); q.thickness=.0018
    # 上着: 体を膨らませた筒を布として落とす
    head=H('head').z-.03
    jk,us=sub('JACKET',lambda i:(Z[i][0]=='A' and Z[i][1]<-.022) or (Z[i][0]=='B' and dom.get(i,('',0))[0] and not any(k in dom[i][0] for k in('head','neck','thigh','calf','foot','ball','Root','pelvis')) and J['v'][i][2]<head),mats['jacket'],lambda i:.017 if Z[i][0]=='A' else .014)
    pin=jk.vertex_groups.new(name='PIN')
    for k,i in enumerate(us):
        z,t=Z[i]; w=.9 if z=='B' else (.75 if t>-.045 else .04 if t>-8 else .10); pin.add([k],w,'REPLACE')
    s_=jk.modifiers.new('sub','SUBSURF'); s_.levels=s_.render_levels=2
    O.modifiers.new('col','COLLISION'); O.collision.thickness_outer=.004; O.collision.damping=.6; O.hide_render=True
    cl=jk.modifiers.new('cloth','CLOTH'); cs=cl.settings; cs.quality=8; cs.mass=.35; cs.tension_stiffness=22; cs.compression_stiffness=22; cs.shear_stiffness=8; cs.bending_stiffness=.7; cs.air_damping=2; cs.vertex_group_mass='PIN'; cs.pin_stiffness=1.2; cs.use_dynamic_mesh=False; cs.shrink_min=-.09; cl.collision_settings.distance_min=.004; cl.collision_settings.collision_quality=3
    cl.point_cache.frame_start=1; cl.point_cache.frame_end=FR
    q=jk.modifiers.new('sm','SMOOTH'); q.iterations=2; q.factor=.4
    q=jk.modifiers.new('sol','SOLIDIFY'); q.thickness=.0035; q.offset=1
    bpy.ops.object.mode_set(mode='OBJECT')
    return A,O,jk
