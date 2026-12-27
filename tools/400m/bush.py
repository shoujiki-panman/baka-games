import bpy,numpy as np,math,sys
from mathutils import Vector
rng=np.random.default_rng(11)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def tube(vs,fs,pts,r0,r1,sides=4):
    b=len(vs); n=len(pts)
    for i,p in enumerate(pts):
        d=(pts[min(i+1,n-1)]-pts[max(i-1,0)]); d/=np.linalg.norm(d)+1e-9; a=np.cross(d,[0,0,1] if abs(d[2])<.9 else [1,0,0]); a/=np.linalg.norm(a); c=np.cross(d,a); r=r0+(r1-r0)*i/(n-1)
        for k in range(sides): t=2*math.pi*k/sides; vs.append(p+r*(a*math.cos(t)+c*math.sin(t)))
    for i in range(n-1):
        for k in range(sides): q=b+i*sides; fs.append((q+k,q+(k+1)%sides,q+sides+(k+1)%sides,q+sides+k))
def grow(o,d,L,r,depth,cfg,tw,lv):
    n=cfg.get('seg',5); pts=[o]; p=o.copy(); d=d/np.linalg.norm(d)
    for i in range(n):
        d=d+rng.normal(0,cfg['wob'],3)+np.array([0,0,cfg['up']]); d/=np.linalg.norm(d); p=p+d*L/n; p[2]=max(p[2],.004); pts.append(p.copy())
    tube(tw[0],tw[1],pts,r,r*.55,4 if depth else 3)
    if depth>0:
        for k in range(cfg['kids']):
            t=rng.uniform(.25,1); i=int(t*n); q=pts[i]+(pts[min(i+1,n)]-pts[i])*(t*n-i); dd=d+rng.normal(0,cfg['spr'],3); grow(q,dd,L*rng.uniform(.45,.8)*cfg.get('sh',1),r*.55,depth-1,cfg,tw,lv)
    if depth==0 or cfg.get('leafall'):
        for k in range(rng.poisson(cfg['leaf'])):
            i=rng.integers(1,n+1); q=pts[i]; a=rng.normal(size=3); a/=np.linalg.norm(a); b_=np.cross(a,rng.normal(size=3)); b_/=np.linalg.norm(b_); s=cfg['ls']*rng.uniform(.6,1.3); w=s*cfg.get('lw',.45); b=len(lv[0]); c=q+a*s
            lv[0].extend([q-b_*w*.2,q+b_*w*.2,q+a*s*.55+b_*w*.5,c,q+a*s*.55-b_*w*.5]); lv[1].append((b,b+1,b+2,b+3,b+4))
T=[dict(n=46,L=.42,r=.006,depth=2,kids=4,wob=.16,up=.03,spr=.55,leaf=13,ls=.028,lw=.8,el=(.1,1.3),stem=(.20,.15,.10),leafc=(.215,.225,.125),size=1.3),
 dict(n=70,L=.50,r=.006,depth=2,kids=5,wob=.17,up=.02,spr=.6,leaf=.8,ls=.022,el=(.1,1.35),stem=(.23,.145,.085),leafc=(.30,.20,.10),size=1.45),
 dict(n=210,L=.80,r=.0042,depth=1,kids=3,wob=.075,up=.05,spr=.20,leaf=2.0,ls=.045,lw=.12,el=(.55,1.45),stem=(.20,.22,.09),leafc=(.24,.27,.10),size=1.55,seg=6),
 dict(n=13,L=.62,r=.011,depth=3,kids=3,wob=.19,up=.02,spr=.55,leaf=0,ls=.02,el=(.25,1.3),stem=(.25,.19,.14),leafc=(.3,.2,.1),size=1.7),
 dict(n=330,L=.42,r=.0022,depth=0,kids=0,wob=.10,up=-.035,spr=.2,leaf=0,ls=.02,el=(.6,1.5),stem=(.46,.35,.17),leafc=(.4,.3,.15),size=.9,seg=6),
 dict(n=5,L=1.25,r=.045,depth=4,kids=3,wob=.17,up=.05,spr=.60,leaf=9,ls=.055,lw=.55,el=(.75,1.35),stem=(.17,.125,.09),leafc=(.20,.21,.09),size=3.6,sh=1.0)]
def mat(c,tr=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.85
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=9; cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.3; cr.color_ramp.elements[1].position=.7; cr.color_ramp.elements[0].color=(*[x*.62 for x in c],1); cr.color_ramp.elements[1].color=(*[min(1,x*1.45) for x in c],1); nt.links.new(nz.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],b.inputs['Base Color'])
    if tr: 
        t=nt.nodes.new('ShaderNodeBsdfTranslucent'); mx=nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=tr; nt.links.new(cr.outputs[0],t.inputs[0]); nt.links.new(b.outputs[0],mx.inputs[1]); nt.links.new(t.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],nt.nodes['Material Output'].inputs[0])
    return m
sc.render.engine='CYCLES'; sc.cycles.samples=56; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=512; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'
L=Vector((-.78,-.38,.50)).normalized(); el=math.asin(L.z)
s=bpy.data.lights.new('s','SUN'); s.energy=3.14159*1.0; s.color=(1,.86,.68); s.angle=.01; so=bpy.data.objects.new('s',s); sc.collection.objects.link(so); so.rotation_euler=L.to_track_quat('Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.40,.42,.46,1); bg.inputs[1].default_value=.62
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
# ground bounce, invisible to camera
bpy.ops.mesh.primitive_plane_add(size=30); gp=bpy.context.object; gp.data.materials.append(mat((.45,.33,.21))); gp.visible_camera=False
meta=[]
for ti,c in enumerate(T):
    tw=([],[]);lv=([],[])
    for i in range(c['n']):
        e=rng.uniform(*c['el']); a=rng.uniform(0,2*math.pi); R=(.05 if ti not in(0,1) else .16)*rng.uniform(0,1); d=np.array([math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)]); grow(np.array([math.cos(a)*R,math.sin(a)*R,.0]),d,c['L']*rng.uniform(.6,1.15),c['r'],c['depth'],c,tw,lv)
    obs=[]
    for k,(vs,fs) in enumerate((tw,lv)):
        if not vs: continue
        m=bpy.data.meshes.new('b'); m.from_pydata([tuple(x) for x in vs],[],fs); o=bpy.data.objects.new('b',m); sc.collection.objects.link(o); m.materials.append(mat(c['stem'] if k==0 else c['leafc'],.35 if k else 0)); obs.append(o)
    allv=np.array(tw[0]+lv[0]); S=float(max(2*np.abs(allv[:,0]).max()*1.03,allv[:,2].max()*1.06)); a=math.radians(5.4); 
    cam.ortho_scale=S; co.location=(0,-20*math.cos(a),S/2*.985+20*math.sin(a)); co.rotation_euler=(math.radians(90)-a,0,0); gp.hide_render=False; sc.render.filepath=f'/tmp/bush_{ti}_c.exr'; bpy.ops.render.render(write_still=True)
    # silhouette from the sun : base at v = 12% from bottom
    up=Vector((0,0,1)); r=L.to_track_quat('Z','Y'); co.rotation_euler=r.to_euler(); upv=r@Vector((0,1,0)); rt=r@Vector((1,0,0)); co.location=L*20+upv*(S*.5-S*.12); gp.hide_render=True; sc.cycles.samples=16; sc.render.filepath=f'/tmp/bush_{ti}_s.exr'; bpy.ops.render.render(write_still=True); sc.cycles.samples=56
    meta.append((S,float(allv[:,2].max()),float(np.abs(allv[:,0]).max()))); print('bush',ti,meta[-1],len(allv),flush=True)
    for o in obs: bpy.data.objects.remove(o)
