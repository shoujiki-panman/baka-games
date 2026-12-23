# Blender の剛体シミュレーションで「壊れたら中身が飛び出す」動きを作り、1つのファイルに焼く。
#   pip install bpy && python3 tools/blender/spill.py sanpo/spill.bin
# ゲーム側の座標: x=奥, y=上, z=進む向き  →  Blender: X=進む向き, Y=奥, Z=上
import bpy, math, random, struct, sys, json
from mathutils import Vector, Euler
OUT = sys.argv[-1]; FPS = 30; N = 45
R = random.Random(11)

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.fps = FPS; s.frame_start = 1; s.frame_end = 400
    bpy.ops.rigidbody.world_add(); w = s.rigidbody_world; w.substeps_per_frame = 12; w.solver_iterations = 20
    w.point_cache.frame_end = 400; s.gravity = (0, 0, -15)      # a touch heavier than life, like the game
    return s

def rb(o, kind='ACTIVE', shape='BOX', mass=1, fr=.5, bo=.3, ld=.04, ad=.1):
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.rigidbody.object_add(type=kind); b = o.rigid_body
    b.collision_shape = shape; b.mass = mass; b.friction = fr; b.restitution = bo
    b.linear_damping = ld; b.angular_damping = ad; b.use_margin = True; b.collision_margin = .001
    if kind == 'ACTIVE': b.use_deactivation = True; b.use_start_deactivated = True      # waits, asleep, until something touches it
    return o

def box(p, s, r=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=r); o = bpy.context.object; o.scale = s
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return o
def cyl(p, r, h, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=20, location=p, rotation=rot); return bpy.context.object
def ball(p, r):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=14, ring_count=8, location=p); return bpy.context.object

def world(crash=True, v=9.5, h=.62, dy=0, tilt=.3, r=.2, burst=46):
    g = box((0, 0, -.5), (60, 60, 1)); rb(g, 'PASSIVE', 'BOX', fr=.7, bo=.35)
    w = box((0, 2.75, 5), (80, .6, 12)); rb(w, 'PASSIVE', 'BOX', fr=.4, bo=.5)       # the shop fronts
    if not crash: return
    # the owner, arms first: a long smooth thing that only knows one direction
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=1.9, vertices=16); m = bpy.context.object
    m.rotation_euler = (0, math.pi/2 + tilt, 0)              # head low, so that he scoops
    rb(m, 'PASSIVE', 'CAPSULE', fr=.2, bo=.4); m.rigid_body.kinematic = True
    T0 = 6
    for f, x in ((1, -2.6), (T0, -2.6), (T0 + 60, -2.6 + v*60/FPS)):
        m.location = (x, dy, h); m.keyframe_insert('location', frame=f)
    a = m.animation_data.action
    try: cs = a.fcurves
    except AttributeError: cs = [c for l in a.layers for st in l.strips for cb in st.channelbags for c in cb.fcurves]
    for c in cs:
        for k in c.keyframe_points: k.interpolation = 'LINEAR'
    # and the jolt of the hit itself, for three frames
    bpy.ops.object.effector_add(type='FORCE', location=(-.45, .1, -.75)); e = bpy.context.object; fl = e.field
    fl.falloff_power = 1; fl.use_max_distance = True; fl.distance_max = 4; fl.noise = 9
    for f, q in ((1, 0), (T0 + 3, 0), (T0 + 4, burst), (T0 + 6, burst), (T0 + 7, 0)): fl.strength = q; fl.keyframe_insert('strength', frame=f)
    return T0

def run(name, objs, start, kick=None):
    s = bpy.context.scene; out = []
    for f in range(1, start + N):
        s.frame_set(f)
        if f >= start:
            row = []
            dg = bpy.context.evaluated_depsgraph_get()
            for o in objs:
                m = o.evaluated_get(dg).matrix_world; p = m.translation; q = m.to_quaternion()
                row.append((p.y, p.z, p.x, q.y, q.z, q.x, q.w))      # game axes
            out.append(row)
    # keep the quaternions on one side so that blending two frames never flips
    for i in range(len(objs)):
        for f in range(1, N):
            a, b = out[f-1][i], out[f][i]
            if sum(a[k]*b[k] for k in range(3, 7)) < 0: out[f][i] = b[:3] + tuple(-v for v in b[3:])
    far = max(r[2] for r in out[-1]); hi = max(r[1] for fr in out for r in fr)
    m = len(objs); h2 = sorted(max(fr[i][1] for fr in out) for i in range(m)); x2 = sorted(out[24][i][2] for i in range(m)); d2 = sorted(out[24][i][0] for i in range(m))
    print('SIM', name, m, 'after .8s z %.1f/%.1f/%.1f' % (x2[0], x2[m//2], x2[-1]), 'top %.1f/%.1f/%.1f' % (h2[0], h2[m//2], h2[-1]), 'depth %.1f..%.1f' % (d2[0], d2[-1]), flush=True)
    return dict(n=name, c=len(objs), d=out)

S = []
def vend(k):
    clear(); T0 = world(v=9.5, h=1.0 + .2*k, burst=3700); o = []
    for j in range(4):
        z = .5 + j*.36
        t = box((0, 0, z - .012), (.86, .4, .02)); rb(t, 'ACTIVE', 'BOX', mass=.6)
        for i in range(6):
            for d in range(2 if j else 1):
                c = cyl((-.36 + i*.145, -.08 + d*.17, z + .105), .056, .2); rb(c, 'ACTIVE', 'CYLINDER', mass=.35, bo=.45, fr=.35); o.append(c)
    for q in (-.5, .5): b = box((q, .02, .92), (.03, .5, 1.84)); rb(b, mass=1.5)
    S.append(run('can%d' % k, o, T0 + 4))
def fruit(k):
    clear(); T0 = world(v=9, h=.75 + .3*k, burst=2500); o = []
    b = box((0, 0, .3), (1.9, .7, .6)); rb(b, mass=6)
    for i in range(12):
        for j in range(4):
            for l in range(1 if (i+j) % 3 else 2):
                if len(o) >= 56: break
                c = ball((-.85 + i*.155 + R.uniform(-.01, .01), -.26 + j*.165, .69 + l*.15), .072); rb(c, shape='SPHERE', mass=.3, bo=.4, fr=.5, ad=.25); o.append(c)
    S.append(run('fruit%d' % k, o, T0 + 4))
def book(k):
    clear(); T0 = world(v=9, h=.8 + .25*k, burst=3900); o = []
    for j in range(3):
        z = .1 + j*.38; t = box((0, 0, z), (1.15, .3, .03)); rb(t, mass=1)
        for i in range(14):
            h = R.uniform(.22, .28); c = box((-.5 + i*.077, 0, z + .02 + h/2), (.055, .19, h)); rb(c, mass=.4, fr=.6, bo=.15); o.append(c)
    for q in (-.6, .6): b = box((q, 0, .6), (.03, .32, 1.2)); rb(b, mass=1)
    S.append(run('book%d' % k, o, T0 + 4))
def bottle(k):
    clear(); T0 = world(v=9, h=.45 + .15*k, burst=3000); o = []
    for i in range(5):
        for j in range(3):
            c = cyl((-.26 + i*.13, -.13 + j*.13, .26), .048, .34); rb(c, shape='CYLINDER', mass=.4, bo=.35, fr=.35); o.append(c)
    for q in (-.36, .36): b = box((q, 0, .17), (.03, .44, .34)); rb(b, mass=.6)
    S.append(run('bottle%d' % k, o, T0 + 4))
def sweet(k):
    clear(); T0 = world(v=9, h=.8 + .25*k, burst=2100); o = []
    for j in range(3):
        z = .35 + j*.34; t = box((0, 0, z), (1.5, .5, .02)); rb(t, mass=1)
        for i in range(8):
            for d in range(2):
                c = ball((-.63 + i*.18, -.1 + d*.2, z + .075), .062); rb(c, shape='SPHERE', mass=.2, bo=.15, fr=.8, ad=.5); o.append(c)
    S.append(run('sweet%d' % k, o, T0 + 4))
def bowl(k):
    clear(); T0 = world(v=9, h=.4, burst=3000); o = []
    for i in range(2):
        for j in range(4):
            c = cyl((-.14 + i*.28, R.uniform(-.05, .05), .06 + j*.1), .125, .07); rb(c, shape='CYLINDER', mass=.4, bo=.5, fr=.3); o.append(c)
    S.append(run('bowl%d' % k, o, T0 + 5))
def load(k):                                    # what flies off the truck: crates of fruit thrown up and over
    clear(); world(False); o = []
    for i in range(48):
        c = ball((R.uniform(-.8, .8), R.uniform(-.5, .5), 1.0 + (i // 16)*.15), .078); rb(c, shape='SPHERE', mass=.3, bo=.45, fr=.5, ad=.25); o.append(c)
    f = box((0, 0, .85), (2.0, 1.3, .1)); rb(f, 'PASSIVE'); f.rigid_body.kinematic = True
    f.keyframe_insert('location', frame=8); f.keyframe_insert('rotation_euler', frame=8)
    f.location = (.75, -.1, 1.75); f.rotation_euler = (.25, .7, 0); f.keyframe_insert('location', frame=13); f.keyframe_insert('rotation_euler', frame=13)
    f.location = (.75, 9, 9); f.keyframe_insert('location', frame=14)
    S.append(run('load%d' % k, o, 9))
for k in range(2):
    vend(k); fruit(k); book(k); bottle(k); sweet(k); bowl(k)
load(0)

# file: json header, then int16: position (mm * .5) and quaternion, frame by frame; deltas squeeze well under gzip
head = json.dumps(dict(f=N, fps=FPS, s=[[a['n'], a['c']] for a in S])).encode(); head += b' ' * (-len(head) % 4)
import gzip
with gzip.GzipFile(OUT, 'wb', 9, mtime=0) as f:
    f.write(struct.pack('<I', len(head))); f.write(head)
    for a in S:
        for i in range(a['c']):
            for c in range(7):
                last = 0; r = []
                for fr in range(N):
                    v = a['d'][fr][i][c]; v = int(round(v*1000)) if c < 3 else int(round(v*8000)); v = max(-32000, min(32000, v)); r.append(max(-32768, min(32767, v - last))); last = v
                f.write(struct.pack('<%dh' % N, *r))
print('bytes', __import__('os').path.getsize(OUT))
