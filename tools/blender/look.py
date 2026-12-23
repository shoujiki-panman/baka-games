# 立体の確認用: npz を読み、写真を貼って何方向かから描く
#   python3 tools/blender/look.py model.npz photo.png out.jpg
import bpy, sys, numpy as np, math, os
from mathutils import Vector
npz, pic, out = sys.argv[1:4]; D = np.load(npz, allow_pickle=True); v = D['v']; S = float(D['S']); o = D['o']
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = True
P = [((x-o[0])*S, z*S, (o[1]-y)*S) for x, y, z in v]; me = bpy.data.meshes.new('m'); me.from_pydata(P, [], [tuple(int(i) for i in f) for f in D['f']]); me.update(); ob = bpy.data.objects.new('m', me); sc.collection.objects.link(ob)
im = bpy.data.images.load(pic); W, H = im.size; uv = me.uv_layers.new()
for l in me.loops: a = D['uv'][l.vertex_index]; uv.data[l.index].uv = (a[0]/W, 1-a[1]/H)
for p in me.polygons: p.use_smooth = True
m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); m.node_tree.links.new(t.outputs[1], b.inputs['Alpha']); b.inputs['Roughness'].default_value = .8; me.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .78, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.1
su = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(su); su.data.energy = 1.5; su.rotation_euler = (math.radians(-40), .4, 0)
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 50; sc.render.resolution_x, sc.render.resolution_y = 760, 480
B = np.array(P); mid = Vector((B.min(0)+B.max(0))/2); R = np.linalg.norm(B.max(0)-B.min(0))
import subprocess; fs = []
for i, d in enumerate(((0, -1, .08), (-.8, -.6, .45), (-1, -.05, .5), (-.75, .7, .6), (.8, -.65, .25), (1, .02, .12))):
    c.location = mid + Vector(d).normalized()*R*(1.55 if i else 1.5)*float(os.environ.get('Z', 1)); c.rotation_euler = (mid-c.location).to_track_quat('-Z', 'Y').to_euler(); f = f'/tmp/w/look{i}.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); fs.append(f)
subprocess.run(['montage', *fs, '-tile', '2x', '-geometry', '760x+3+3', out])
