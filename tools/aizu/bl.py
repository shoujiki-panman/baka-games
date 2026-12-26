BAKE=0
import bpy,numpy as np
from mathutils import Matrix,Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.render.threads_mode='AUTO';return s
def img(p,cs='sRGB'):
    i=bpy.data.images.load(p,check_existing=True);i.colorspace_settings.name=cs;return i
def mat(name,tex=None,rough=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED');L=t.links.new
    a=t.nodes.new('ShaderNodeAttribute');a.attribute_name='alb';r=t.nodes.new('ShaderNodeAttribute');r.attribute_name='rm';s=t.nodes.new('ShaderNodeSeparateColor');L(r.outputs['Color'],s.inputs[0])
    L(a.outputs['Color'],b.inputs['Base Color']);L(s.outputs[0],b.inputs['Roughness']);(L(s.outputs[1],b.inputs['Metallic']) if not BAKE else 0)
    if tex:n=t.nodes.new('ShaderNodeTexImage');n.image=img(tex);L(n.outputs[0],b.inputs['Base Color'])
    if rough:n=t.nodes.new('ShaderNodeTexImage');n.image=img(rough,'Non-Color');L(n.outputs[0],b.inputs['Roughness'])
    return m
def obj(name,g,mats,flipv=True):
    V,N,UV,M,T,F=g;me=bpy.data.meshes.new(name);me.from_pydata(V.tolist(),[],F.tolist());me.update()
    u=me.uv_layers.new(name='uv');vi=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',vi);uv=UV[vi].copy();uv[:,1]=1-uv[:,1];u.data.foreach_set('uv',uv.ravel().astype(np.float32))
    for n,a in(('alb',M[:,:3]),('rm',np.c_[M[:,3:5],np.zeros(len(M))])):
        c=me.color_attributes.new(n,'FLOAT_COLOR','POINT');c.data.foreach_set('color',np.c_[a,np.ones(len(a))].ravel().astype(np.float32))
    for m in mats:me.materials.append(m)
    me.polygons.foreach_set('material_index',T[F[:,0]].astype(np.int32) if len(mats)>1 else np.zeros(len(F),np.int32))
    me.normals_split_custom_set_from_vertices(N.tolist());o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def world(p,st=1):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree;e=t.nodes.new('ShaderNodeTexEnvironment');e.image=img(p,'Linear Rec.709');b=next(n for n in t.nodes if n.type=='BACKGROUND');t.links.new(e.outputs[0],b.inputs[0]);b.inputs[1].default_value=st;return b
def sun(d,E,col,ang=.0093):
    l=bpy.data.lights.new('sun','SUN');l.energy=E;l.color=col;l.angle=ang;o=bpy.data.objects.new('sun',l);bpy.context.scene.collection.objects.link(o);o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler();return o
def shot(p,at,out,fov=60,wh=(960,540),sm=24):
    s=bpy.context.scene;c=bpy.data.cameras.new('c');c.angle=np.radians(fov);c.clip_end=5000;o=bpy.data.objects.new('c',c);s.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector(at)-Vector(p)).to_track_quat('-Z','Y').to_euler();s.camera=o;s.render.resolution_x,s.render.resolution_y=wh;s.cycles.samples=sm;s.cycles.use_denoising=True;s.view_settings.view_transform='AgX';s.view_settings.look='None';s.render.filepath=out;s.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
