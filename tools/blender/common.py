# 小道具づくりの共通部分: 光、材質、箱・筒・果物箱
# Blender: X=進む向き(鼻は -X), Y=奥, Z=上
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = random.Random(4); OBJ = []; M = {}
WHITE = (226, 224, 216)
TEX = '/tmp/w/bltex'
F = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
W_ = bpy.data.worlds.new('w'); sc.world = W_; W_.use_nodes = True; nt = W_.node_tree; bg = nt.nodes['Background']
gr = nt.nodes.new('ShaderNodeTexGradient'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); cr = nt.nodes.new('ShaderNodeValToRGB'); mp.inputs['Rotation'].default_value = (0, math.pi/2, 0); mp.inputs['Location'].default_value = (.5, 0, 0); mp.inputs['Scale'].default_value = (.5, .5, .5)
nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], gr.inputs[0]); nt.links.new(gr.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.05
e = cr.color_ramp.elements; e[0].position = 0; e[0].color = (1, .98, .95, 1); e[1].position = 1; e[1].color = (.25, .22, .2, 1); k = e.new(.47); k.color = (.95, .86, .78, 1); k = e.new(.53); k.color = (.3, .26, .24, 1)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun); sun.data.energy = 1.1; sun.data.angle = .3; sun.rotation_euler = (math.radians(-38), math.radians(8), 0); sun.data.color = (1, .93, .85)

def principled(n, col, rough=.5, metal=0, coat=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*[(c/255)**2.2 for c in col], 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; return m
M.update(white=principled('white', WHITE, .4, 0, .2), dark=principled('dark', (44, 45, 47), .7), black=principled('black', (22, 22, 23), .6), tyre=principled('tyre', (30, 30, 31), .88), steel=principled('steel', (176, 178, 180), .38, .5), pipe=principled('pipe', (120, 122, 122), .45, .4), wood=principled('wood', (150, 112, 70), .8), blue=principled('blue', (30, 84, 150), .45), yel=principled('yel', (226, 168, 24), .45), red=principled('red', (190, 24, 20), .3, 0, .5), amber=principled('amber', (236, 120, 20), .3, 0, .5), apple=principled('apple', (196, 34, 22), .28, 0, .3), orange=principled('orange', (240, 128, 14), .5), green=principled('green', (132, 172, 50), .35, 0, .2), chrome=principled('chrome', (200, 204, 208), .15, .9))
def add(o, m, smooth=True):
    o.data.materials.clear(); o.data.materials.append(M[m]); OBJ.append(o)
    for p in o.data.polygons: p.use_smooth = smooth
    return o
def apply(o):
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def box(p, s, m, bev=.0, r=(0, 0, 0), seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=r); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'NONE'; apply(o)
    return add(o, m)
def cyl(a, b, r, m, n=8):
    a, b = Vector(a), Vector(b); bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(b-a).length, vertices=n, location=(a+b)/2); o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b-a).to_track_quat('Z', 'Y'); return add(o, m)
def meshob(n, v, f):
    me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
def half(o, z):                                          # nobody will ever see the bottom of a heaped fruit
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.calc_center_median().z < z], context='FACES'); b.to_mesh(o.data); b.free(); return o
def fruit(p, m, r=.054): bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=2, location=p); return add(half(bpy.context.object, -r*.25), m)
def picture(name, im):                                   # a material that is a drawing
    f = os.path.join(TEX, name+'.png'); os.makedirs(TEX, exist_ok=True); im.save(f); m = principled(name, (255, 255, 255), .62); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f); u = m.node_tree.nodes.new('ShaderNodeUVMap'); u.uv_map = 'pic'; m.node_tree.links.new(u.outputs[0], t.inputs[0]); m.node_tree.links.new(t.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); M[name] = m; return m
def sheet(name, P, uv=((0, 1), (1, 1), (1, 0), (0, 0))):  # one quad of it: top left, top right, bottom right, bottom left
    o = meshob('q', [tuple(p) for p in P], [(0, 1, 2, 3)]); l = o.data.uv_layers.new(name='pic')
    for q, c in zip(o.data.loops, uv): l.data[q.index].uv = c
    return add(o, name, False)
def lit(name, col, k): m = principled(name, col, .5); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*[(c/255)**2.2 for c in col], 1); b.inputs['Emission Strength'].default_value = k; M[name] = m
def join(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in OBJ:
        o.select_set(True)
        if 'pic' not in o.data.uv_layers: o.data.uv_layers.new(name='pic')
    bpy.context.view_layer.objects.active = OBJ[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.object; o.name = name; o.data.calc_loop_triangles(); print('MODEL', name, len(o.data.loop_triangles), 'tris', [round(x, 2) for x in o.dimensions], flush=True); OBJ.clear(); return o
def crate(x, y, z, m, fr, rot=0):
    w, d, h = .52, .38, .26; g = []
    for q in ((0, 0, .012, w, d, .024),): g.append(box((x, y, z+.012), (w, d, .02), m))
    for s in (-1, 1): g += [box((x, y+s*(d/2-.01), z+h/2), (w, .02, h), m, .004), box((x+s*(w/2-.01), y, z+h/2), (.02, d, h), m, .004)]
    for i in range(5):
        for j in range(3):
            fruit( (x-.2+i*.1+R.uniform(-.008, .008), y-.115+j*.115, z+h-.012+R.uniform(-.012, .015)), fr if R.random() < .93 else 'green')
