# 街の小道具をまとめて作り、光と影を1枚のテクスチャに焼いて書き出す
#   python3 tools/blender/goods.py OUTDIR [preview]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from truck import *
import numpy as np, json, struct
OUT = sys.argv[1]; PRE = 'preview' in sys.argv; ALL = [truck]
font = lambda n: ImageFont.truetype(F, n)
def cloth(w, h, a, b, n, txt=None, col=(255, 255, 255), size=100, edge=None):
    im = Image.new('RGB', (w, h), a); d = ImageDraw.Draw(im)
    if n: [d.rectangle([i*w/n, 0, (i+.5)*w/n, h], fill=b) for i in range(n)]
    if txt:
        for i, c in enumerate(txt): x = w*(i+.5)/len(txt); (d.ellipse([x-size*.68, h/2-size*.68, x+size*.68, h/2+size*.68], fill=edge) if edge else None); d.text((x, h/2-size*.06), c, font=font(size), fill=col, anchor='mm')
    return im
picture('roof', cloth(1024, 512, (214, 40, 30), (238, 232, 220), 12)); picture('valance', cloth(1024, 160, (200, 30, 24), (200, 30, 24), 0, 'たこ焼き', (252, 246, 232), 118)); picture('valside', cloth(512, 160, (200, 30, 24), (200, 30, 24), 0, '熱い', (252, 246, 232), 112)); picture('apron', cloth(1024, 420, (28, 46, 92), (24, 40, 82), 24, 'たこ焼き', (28, 46, 92), 150, (240, 234, 218)))
im = Image.new('RGB', (300, 400), (246, 240, 222)); d = ImageDraw.Draw(im); [d.text((150, 60+i*92), t, font=font(50 if i else 60), fill=(190, 30, 22) if i in (0, 3) else (30, 28, 26), anchor='mm') for i, t in enumerate(('8個 500円', '6個 400円', 'ねぎ 50円', '犬 不可'))]; picture('menu', im)
picture('c100', cloth(600, 150, (246, 240, 222), (0, 0, 0), 0, '百円均一', (190, 30, 22), 112)); picture('kashi', cloth(800, 140, (44, 26, 18), (0, 0, 0), 0, '和菓子', (240, 214, 150), 104)); im = Image.new('RGB', (160, 90), (250, 246, 236)); d = ImageDraw.Draw(im); d.text((80, 44), '¥180', font=font(48), fill=(40, 30, 26), anchor='mm'); picture('price', im)
M.update(kraft=principled('kraft', (176, 138, 92), .8), oak=principled('oak', (120, 78, 44), .6, 0, .2), dkwood=principled('dkwood', (66, 40, 26), .55, 0, .2), iron=principled('iron', (36, 36, 38), .5, .6), ball=principled('ball', (190, 120, 50), .35, 0, .3), nori=principled('nori', (40, 66, 32), .8), white2=principled('white2', (240, 236, 226), .55), pink=principled('pink', (236, 168, 176), .6), brown=principled('brown', (112, 62, 34), .6), crateY=principled('crateY', (232, 178, 26), .42), glass=principled('glass', (56, 30, 14), .08, 0, .8), cap=principled('cap', (212, 214, 216), .3, .8), label=principled('label', (240, 232, 214), .6), gold=principled('gold', (206, 160, 60), .35, .7)); lit('bulb', (255, 214, 140), 9); lit('strip', (255, 226, 176), 5)
# ---- takoyaki stall. front towards -Y
for x in (-1.2, 1.2):
    for y in (-.62, .62): cyl((x, y, 0), (x, y, 2.35 if y < 0 else 2.6), .026, 'steel', 8)
def roofz(y): return 2.30+(y+.95)*.21
n = 12
for i in range(n):                                       # the cloth sags between the poles
    a, b = -1.38+2.76*i/n, -1.38+2.76*(i+1)/n; sg = lambda x: -.05*(1-(x/1.38)**2)
    for j in range(3): y0, y1 = -.95+j*.6, -.95+(j+1)*.6; sheet('roof', [(a, y1, roofz(y1)+sg(a)*(1 if j < 2 else .4)), (b, y1, roofz(y1)+sg(b)*(1 if j < 2 else .4)), (b, y0, roofz(y0)+sg(b)*(1 if j else .4)), (a, y0, roofz(y0)+sg(a)*(1 if j else .4))], [((i+u)/n, v) for u, v in ((0, (j+1)/3), (1, (j+1)/3), (1, j/3), (0, j/3))])
for i in range(24): a, b = -1.38+2.76*i/24, -1.38+2.76*(i+1)/24; w = lambda k: -.95-.03*math.sin(k*2.1); e = lambda k: .40-.045*abs(math.sin(k*math.pi/3)); z = 2.30; sheet('valance', [(a, w(i)+.03, z), (b, w(i+1)+.03, z), (b, w(i+1), z-e(i+1)), (a, w(i), z-e(i))], [(i/24, 1), ((i+1)/24, 1), ((i+1)/24, .02), (i/24, .02)])
for s in (-1, 1): sheet('valside', [(s*1.38, .85*-s, roofz(.85*-s)), (s*1.38, -.95*-s if s < 0 else .85, roofz(-.95 if s > 0 else .85) if False else roofz(-.95*-s if s < 0 else .85)), (s*1.39, -.95*-s if s < 0 else .85, 2.02), (s*1.39, .85*-s, 2.02)] if False else [(s*1.38, -.95 if s > 0 else .85, roofz(-.95 if s > 0 else .85)), (s*1.38, .85 if s > 0 else -.95, roofz(.85 if s > 0 else -.95)), (s*1.39, .85 if s > 0 else -.95, 2.0), (s*1.39, -.95 if s > 0 else .85, 2.0)])
box((0, -.30, .84), (2.36, .74, .05), 'oak', .01); box((0, -.28, .42), (2.28, .62, .80), 'dkwood', .01); sheet('apron', [(-1.17, -.675, .84), (1.17, -.675, .84), (1.17, -.665, .10), (-1.17, -.665, .10)])
for s in (-1, 1): sheet('valance', [(s*1.17, -.675 if s > 0 else .04, .84), (s*1.17, .04 if s > 0 else -.675, .84), (s*1.17, .04 if s > 0 else -.665, .10), (s*1.17, -.665 if s > 0 else .04, .10)], ((0, 1), (.02, 1), (.02, .98), (0, .98)))
for gx in (-.62, .1):
    box((gx, -.30, .905), (.66, .5, .08), 'iron', .01)
    for i in range(8):
        for j in range(6): fruit((gx-.28+i*.08, -.50+j*.08, .95), 'ball', .033)
for i in range(5): box((.78+R.uniform(-.01, .01), -.34, .885+i*.028), (.30, .17, .02), 'kraft', .004)
for i in range(6): fruit((.68+(i % 3)*.09, -.39+(i//3)*.09, 1.035), 'ball', .036)
for i, m in enumerate(('red', 'brown', 'yel')): cyl((.56+i*.075, -.02, .865), (.56+i*.075, -.02, 1.06), .028, m, 10); cyl((.56+i*.075, -.02, 1.06), (.56+i*.075, -.02, 1.11), .010, m, 8)
sheet('menu', [(.90, -.60, 1.62), (1.22, -.60, 1.62), (1.22, -.60, 1.19), (.90, -.60, 1.19)]); cyl((-1.2, .1, 2.12), (1.2, .1, 2.12), .012, 'black', 6)
for x in (-.7, 0, .7): cyl((x, -.1, 1.93), (x, -.1, 2.12), .006, 'black', 5); bpy.ops.mesh.primitive_uv_sphere_add(radius=.052, segments=12, ring_count=8, location=(x, -.1, 1.89)); add(bpy.context.object, 'bulb')
box((0, .60, 1.35), (2.3, .02, 1.5), 'white2'); box((-.7, .42, .55), (.5, .3, .9), 'blue', .02); cyl((-.1, .42, .1), (-.1, .42, .62), .15, 'steel', 14)
ALL.append(join('stall'))
# ---- fruit stand
for i, y, z in ((0, -.34, .28), (1, .02, .50), (2, .38, .72)):
    for j in range(4): crate(-.84+j*.56, y, z, ('blue', 'yel', 'wood')[(i+j) % 3], ('apple', 'orange', 'green', 'orange')[(i*2+j) % 4])
    box((0, y, z-.02), (2.26, .40, .03), 'wood', .004)
for s in (-1, 1): [box((s*1.08, y, z/2), (.05, .05, z), 'wood') for y, z in ((-.5, .27), (.18, .5), (.54, .72))]
for j in range(4): sheet('price', [(-.94+j*.56, -.56, .50), (-.74+j*.56, -.56, .50), (-.74+j*.56, -.55, .385), (-.94+j*.56, -.55, .385)])
box((0, .1, .13), (2.1, .8, .26), 'dkwood'); ALL.append(join('fruit'))
# ---- second-hand books
for x in (-.62, .62): box((x, 0, .75), (.035, .34, 1.5), 'oak', .006)
box((0, .16, .75), (1.24, .015, 1.48), 'dkwood')
for j in range(5): box((0, 0, .06+j*.36), (1.24, .33, .028), 'oak', .004)
B = [principled(f'bk{i}', c, .6) for i, c in enumerate(((150, 40, 34), (36, 66, 110), (226, 214, 184), (44, 92, 66), (190, 140, 50), (70, 60, 62), (214, 120, 60), (240, 236, 226)))]; M.update({f'bk{i}': m for i, m in enumerate(B)})
for j in range(4):
    x = -.59
    while x < .55:
        w = R.uniform(.022, .055); h = R.uniform(.22, .30); lean = R.uniform(-.03, .03) if R.random() < .8 else .14; box((x+w/2, -.03+R.uniform(-.012, .012), .078+j*.36+h/2), (w*.94, .2, h), f'bk{R.randrange(8)}', 0, (0, lean, 0)); x += w+.003
for i in range(7): box((-.36+i*.02, -.02, 1.53+i*.032), (.24, .18, .028), f'bk{R.randrange(8)}', 0, (0, 0, R.uniform(-.2, .2)))
sheet('c100', [(-.42+.3, -.168, 1.60), (.58, -.168, 1.60), (.58, -.178, 1.42), (-.12, -.178, 1.42)]); ALL.append(join('shelf'))
# ---- a case of sweets, lit from inside
box((0, 0, .27), (1.6, .62, .54), 'dkwood', .015); box((0, .27, .92), (1.56, .04, .78), 'white2'); box((0, 0, 1.32), (1.6, .62, .05), 'dkwood', .01); [box((s*.785, y, .92), (.025, .025, .78), 'gold') for s in (-1, 1) for y in (-.295, .29)]; box((0, -.295, .555), (1.56, .02, .02), 'gold'); box((0, -.2, 1.285), (1.5, .04, .02), 'strip')
sheet('kashi', [(-.5, -.316, .44), (.5, -.316, .44), (.5, -.316, .27), (-.5, -.316, .27)])
for j in range(3):
    z = .58+j*.235; box((0, .0, z), (1.52, .5, .014), 'white2')
    for i in range(10):
        k = (i//2+j) % 5
        for y in (-.15, .02, .18):
            x = -.68+i*.151; p = (x, y, z+.035)
            if k == 0: fruit(p, 'white2', .048)
            elif k == 1: fruit(p, 'pink', .046)
            elif k == 2: cyl((x, y, z+.01), (x, y, z+.055), .055, 'brown', 12)
            elif k == 3: [fruit((x, y-.045+q*.045, z+.032), m, .026) for q, m in enumerate(('pink', 'white2', 'green'))]
            else: box((x, y, z+.034), (.09, .11, .05), 'nori' if j % 2 else 'red', .012)
    for i in range(5): sheet('price', [(-.66+i*.3, -.255, z+.075), (-.56+i*.3, -.255, z+.075), (-.56+i*.3, -.262, z+.012), (-.66+i*.3, -.262, z+.012)])
ALL.append(join('case'))
# ---- beer
w, d, h = .50, .38, .30
box((0, 0, .015), (w, d, .03), 'crateY', .004)
for s in (-1, 1): [box((0, s*(d/2-.012), z), (w, .024, hh), 'crateY', .006) for z, hh in ((.07, .12), (.25, .10))]; [box((s*(w/2-.012), 0, z), (.024, d, hh), 'crateY', .006) for z, hh in ((.07, .12), (.265, .07))]; [box((x, s*(d/2-.012), .15), (.03, .024, .3), 'crateY', .004) for x in (-.23, -.08, .08, .23)]; [box((s*(w/2-.012), y, .15), (.024, .03, .3), 'crateY', .004) for y in (-.17, 0, .17)]
for i in range(5):
    for j in range(4): x, y = -.19+i*.095, -.135+j*.09; cyl((x, y, .03), (x, y, .27), .038, 'glass', 9); bpy.ops.mesh.primitive_cone_add(vertices=9, radius1=.038, radius2=.015, depth=.07, location=(x, y, .305)); add(bpy.context.object, 'glass'); cyl((x, y, .34), (x, y, .385), .015, 'glass', 8); cyl((x, y, .385), (x, y, .398), .018, 'cap', 8)
ALL.append(join('beer'))
# ---- a wooden bench with cushions
box((0, 0, .42), (1.5, .36, .05), 'oak', .01); [box((s*.62, 0, .2), (.06, .32, .4), 'dkwood', .008) for s in (-1, 1)]; box((0, 0, .16), (1.2, .04, .05), 'dkwood'); [box((x, 0, .465), (.38, .32, .05), m, .02) for x, m in ((-.42, 'red'), (.1, 'blue'))]; ALL.append(join('bench'))
if PRE:
    bpy.ops.mesh.primitive_plane_add(size=60); pl = bpy.context.object; M['g'] = principled('g', (96, 90, 88), .6); pl.data.materials.append(M['g']); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50; sc.render.resolution_x, sc.render.resolution_y = 620, 500; sc.cycles.samples = 24; os.makedirs(OUT, exist_ok=True)
    for o in ALL:
        for q in ALL: q.hide_render = q is not o
        r = max(o.dimensions)*1.7+.6; cam.location = (-r*.62, -r*.86, .9+r*.34); cam.rotation_euler = (Vector((0, 0, o.dimensions.z*.45))-cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{OUT}/pre_{o.name}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
# ======================================================================== bake
SZ = int(os.environ.get('SZ', 2048)); sc.view_settings.view_transform = 'Standard'; os.makedirs(OUT, exist_ok=True)
for o in ALL: u = o.data.uv_layers.new(name='bake'); o.data.uv_layers.active = u; u.active_render = True
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ALL]; bpy.context.view_layer.objects.active = ALL[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0008, area_weight=0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.object.mode_set(mode='OBJECT')
# what people look at gets more of the picture: enlarge islands of small goods, then pack again
def scale_uv(o, k):
    l = o.data.uv_layers['bake'].data; a = np.empty(len(l)*2, np.float32); l.foreach_get('uv', a); l.foreach_set('uv', a*k)
for o in ALL: scale_uv(o, dict(kei=1.0, stall=.95, fruit=.85, shelf=1.0, case=1.05, beer=1.2, bench=.7)[o.name])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0008, rotate=True, scale=True, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
img = bpy.data.images.new('bake', SZ, SZ, alpha=False, float_buffer=True)
for m in bpy.data.materials:
    if m.node_tree: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
bpy.ops.mesh.primitive_plane_add(size=30); pl = bpy.context.object; M['g'] = principled('g', (120, 112, 106), .8); pl.data.materials.append(M['g'])
sc.cycles.samples = int(os.environ.get('SPP', 48)); sc.render.bake.margin = 3; sc.render.bake.use_clear = False; W_.node_tree.nodes['Background'].inputs[1].default_value = 1.55; sun.data.energy = 1.9
for o in ALL:
    for q in ALL: q.hide_render = q is not o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='COMBINED'); print('BAKED', o.name, flush=True)
a = np.empty(SZ*SZ*4, np.float32); img.pixels.foreach_get(a); a = a.reshape(SZ, SZ, 4)[::-1, :, :3]; np.save(f'{OUT}/bake.npy', a)
import cv2; b = np.clip(a, 0, None); b = b/(1+np.maximum(0, b-.8)*.6); s = np.where(b < .0031308, b*12.92, 1.055*np.power(np.maximum(b, 1e-6), 1/2.4)-.055); s = (np.clip(s, 0, 1)*255).astype(np.uint8)[..., ::-1]; s = cv2.bilateralFilter(s, 5, 14, 2); cv2.imwrite(f'{OUT}/goods.png', s)
bufs = []; head = {}
def put(x): x = np.ascontiguousarray(x); off = sum(len(q) for q in bufs); r = x.tobytes(); bufs.append(r+b'\0'*(-len(r) % 4)); return off
GL = dict(paint=90, glass=220, apple=70, orange=40, green=60, chrome=220, steel=70, red=70, iron=40, gold=90, cap=90)
for o in ALL:
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers['bake'].data; cn = me.corner_normals; key = {}; vs = []; idx = []
    for t in me.loop_triangles:
        g = GL.get(me.materials[t.material_index].name.split('.')[0], 0) if me.materials[t.material_index] else 0
        for li in t.loops:
            v = me.loops[li].vertex_index; n = cn[li].vector; u = uv[li].uv; k = (v, round(n.x, 2), round(n.y, 2), round(n.z, 2), round(u.x, 5), round(u.y, 5), g)
            if k not in key: key[k] = len(vs); p = me.vertices[v].co; vs.append((p.y, p.z, p.x, n.y, n.z, n.x, u.x, 1-u.y, g))
            idx.append(key[k])
    vs = np.array(vs); m = float(np.abs(vs[:, :3]).max())
    def planar(a):                                       # one axis after another, differences only: squeezes well
        w = a.dtype; d = np.diff(a.T.astype(np.int64), axis=1, prepend=0); k = 8*w.itemsize; d = (d % (1 << k)).astype({8: np.uint8, 16: np.uint16}[k]); r = [put(q) for q in d]; return r[0], r[1]-r[0]
    ps, sp = planar(np.round(vs[:, :3]/m*32767).astype(np.int16)); ns, sn = planar(np.c_[np.round(vs[:, 3:6]*127), vs[:, 8]/2].astype(np.int8)); us, _ = planar(np.round(np.clip(vs[:, 6:8], 0, 1)*65535).astype(np.uint16)); head[o.name] = dict(n=len(vs), t=len(idx)//3, m=m, idx=put((np.diff(np.array(idx, np.int64), prepend=0) % 65536).astype(np.uint16)), pos=ps, nor=ns, uv=us, sp=sp, sn=sn)
    print('OUT', o.name, len(vs), 'verts', len(idx)//3, 'tris')
j = json.dumps(head).encode(); j += b' '*(-len(j) % 4); import gzip; open(f'{OUT}/goods.bin', 'wb').write(gzip.compress(struct.pack('<I', len(j))+j+b''.join(bufs), 9, mtime=0)); print('BIN', os.path.getsize(f'{OUT}/goods.bin'), len(gzip.compress(open(f'{OUT}/goods.bin', 'rb').read())))
bpy.data.objects.remove(pl); [setattr(q, 'hide_render', False) for q in ALL]; bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/goods.blend')
