# 軽トラ: 図面 (窓・ドア・灯り) を側面と正面から投影した、丸みのある車体
from common import *
P = 700                                                  # pixels per metre in the drawings
WHITE = (226, 224, 216); SEAM = (58, 58, 58); GLASS = (22, 27, 31); RUB = (20, 20, 21)
def paper(w, h): return Image.new('RGB', (int(w*P), int(h*P)), WHITE), Image.new('L', (int(w*P), int(h*P)), 120)
def rpoly(d, pts, rad, fill):                            # polygon with rounded corners
    out = []
    n = len(pts)
    for i in range(n):
        a, b, c = Vector(pts[i-1]), Vector(pts[i]), Vector(pts[(i+1) % n]); u = (a-b).normalized()*rad; v = (c-b).normalized()*rad
        for k in range(9):
            t = k/8; out.append(tuple((b+u)*(1-t)**2 + b*2*t*(1-t) + (b+v)*t*t))
    d.polygon(out, fill=fill)
def side(flip):
    """x -1.75..1.75, z 0..2"""
    im, gl = paper(3.5, 2); d = ImageDraw.Draw(im); g = ImageDraw.Draw(gl)
    X = lambda x: (x+1.75)*P; Z = lambda z: (2-z)*P; pt = lambda *a: [(X(x), Z(z)) for x, z in a]; ln = lambda p, w=5, c=SEAM: d.line(pt(*p), fill=c, width=w, joint='curve')
    # black skirt
    d.rectangle([X(-1.75), Z(.40), X(-.3), Z(0)], fill=(44, 45, 47))
    win = [(-1.40, 1.04), (-1.02, 1.58), (-.50, 1.60), (-.47, 1.04)]
    big = [(-1.47, 1.00), (-1.045, 1.625), (-.46, 1.645), (-.43, 1.00)]
    rpoly(d, pt(*big), 34, RUB); rpoly(d, pt(*win), 26, GLASS); rpoly(g, pt(*win), 26, 0)
    d.line(pt((-1.17, 1.04), (-1.17, 1.37)), fill=RUB, width=20)
    # door
    ln([(-.415, 1.68), (-.41, .47), (-.44, .44), (-.66, .44)]); ln([(-1.49, 1.0), (-1.49, .74)], 5); ln([(-1.49, .985), (-.415, .985)], 3, (150, 150, 146)); ln([(-1.6, .70), (-.36, .70)], 4, (176, 175, 168)); ln([(-1.6, .688), (-.36, .688)], 3, (240, 239, 234))
    d.rounded_rectangle([X(-.62), Z(.925), X(-.47), Z(.875)], 14, fill=(28, 28, 30)); d.rounded_rectangle([X(-.61), Z(.920), X(-.49), Z(.905)], 6, fill=(70, 70, 72))
    d.rounded_rectangle([X(-1.625), Z(.80), X(-1.55), Z(.755)], 8, fill=(232, 120, 24))
    t = Image.new('RGBA', (int(.82*P), int(.2*P)), (0, 0, 0, 0)); q = ImageDraw.Draw(t)
    q.text((t.width/2, t.height*.36), 'よけて青果', font=ImageFont.truetype(F, 88), fill=(24, 92, 58, 255), anchor='mm'); q.text((t.width/2, t.height*.84), '毎朝 市場から まっすぐ', font=ImageFont.truetype(F, 27), fill=(60, 60, 60, 255), anchor='mm')
    if flip: t = t.transpose(Image.FLIP_LEFT_RIGHT)
    im.paste(t, (int(X(-1.36)), int(Z(.90))), t)
    # drop side of the bed: pressed ribs, latches, tape
    d.rectangle([X(-.32), Z(1.02), X(1.75), Z(0)], fill=WHITE)
    for z in (.965, .885, .805): d.rounded_rectangle([X(-.22), Z(z+.022), X(1.6), Z(z-.022)], 12, fill=(208, 206, 198)); ln([(-.22, z+.022), (1.6, z+.022)], 3, (150, 148, 142)); ln([(-.22, z-.022), (1.6, z-.022)], 3, (246, 245, 240))
    for x in (-.24, 1.61): d.rectangle([X(x-.03), Z(1.0), X(x+.03), Z(.76)], fill=(120, 120, 118)); d.rectangle([X(x-.018), Z(.93), X(x+.018), Z(.84)], fill=(60, 60, 60))
    for x in (.2, .69, 1.18): d.rectangle([X(x-.02), Z(.79), X(x+.02), Z(.745)], fill=(96, 96, 94))
    for i in range(6): d.rectangle([X(-.1+i*.3), Z(.775), X(.02+i*.3), Z(.757)], fill=(206, 60, 34))
    if flip: pass
    return im, gl
def front():
    """y -.8..+.8, z 0..2"""
    im, gl = paper(1.6, 2); d = ImageDraw.Draw(im); g = ImageDraw.Draw(gl)
    X = lambda y: (y+.8)*P; Z = lambda z: (2-z)*P; pt = lambda *a: [(X(x), Z(z)) for x, z in a]
    rpoly(d, pt((-.665, 1.0), (-.575, 1.655), (.575, 1.655), (.665, 1.0)), 60, RUB); rpoly(d, pt((-.625, 1.05), (-.545, 1.62), (.545, 1.62), (.625, 1.05)), 50, GLASS); rpoly(g, pt((-.625, 1.05), (-.545, 1.62), (.545, 1.62), (.625, 1.05)), 50, 0)
    # someone's dashboard: papers and a charm
    d.rectangle([X(-.3), Z(1.075), X(-.08), Z(1.055)], fill=(210, 206, 190)); d.rectangle([X(.32), Z(1.085), X(.44), Z(1.055)], fill=(190, 40, 36))
    for a, b in ((-.5, .02), (.05, .5)): d.line(pt((a, 1.03), (b, 1.10)), fill=(8, 8, 8), width=13)
    d.rounded_rectangle([X(-.6), Z(1.0), X(.6), Z(.955)], 14, fill=(30, 30, 32))
    # face: one dark slot, two lamps in deep bowls
    d.rounded_rectangle([X(-.7), Z(.89), X(.7), Z(.70)], 40, fill=(34, 34, 36)); d.rounded_rectangle([X(-.36), Z(.862), X(.36), Z(.728)], 14, fill=(198, 197, 190)); d.rounded_rectangle([X(-.33), Z(.826), X(.33), Z(.80)], 8, fill=(16, 16, 17)); d.rounded_rectangle([X(-.33), Z(.785), X(.33), Z(.765)], 8, fill=(16, 16, 17))
    for s in (-1, 1):
        d.rounded_rectangle([X(s*.535-.145), Z(.875), X(s*.535+.145), Z(.715)], 26, fill=(150, 154, 158))
        for r, c in ((.066, (206, 210, 214)), (.054, (238, 240, 240)), (.036, (170, 176, 182)), (.021, (255, 252, 236))): d.ellipse([X(s*.515-r), Z(.795+r), X(s*.515+r), Z(.795-r)], fill=c)
        d.rounded_rectangle([X(s*.63-.035), Z(.862), X(s*.63+.035), Z(.728)], 12, fill=(236, 128, 28))
    # bumper
    d.line(pt((-.8, .665), (.8, .665)), fill=SEAM, width=6); d.rectangle([X(-.8), Z(.43), X(.8), Z(0)], fill=(44, 45, 47)); d.rounded_rectangle([X(-.5), Z(.62), X(.5), Z(.44)], 22, fill=(30, 30, 32))
    for i in range(5): d.line(pt((-.48, .475+i*.03), (.48, .475+i*.03)), fill=(52, 52, 54), width=5)
    for s in (-1, 1): d.ellipse([X(s*.6-.035), Z(.55+.035), X(s*.6+.035), Z(.55-.035)], fill=(70, 72, 74))
    return im, gl
def plate():
    im = Image.new('RGB', (330, 165), (238, 196, 26)); d = ImageDraw.Draw(im); d.rounded_rectangle([5, 5, 324, 159], 16, outline=(24, 24, 24), width=3)
    d.text((165, 34), '散歩 480', font=ImageFont.truetype(F, 34), fill=(20, 20, 20), anchor='mm'); d.text((48, 104), 'わ', font=ImageFont.truetype(F, 40), fill=(20, 20, 20), anchor='mm'); d.text((196, 104), '・・11', font=ImageFont.truetype(F, 74), fill=(20, 20, 20), anchor='mm'); return im
T = TEX; os.makedirs(T, exist_ok=True)
for n, (a, b) in dict(sideL=side(0), sideR=side(1), front=front()).items(): a.filter(ImageFilter.GaussianBlur(.8)).save(f'{T}/{n}.png'); b.filter(ImageFilter.GaussianBlur(1)).save(f'{T}/{n}_g.png')
plate().save(f'{T}/plate.png')

def paint():
    """white enamel with the drawings projected from the sides and the front"""
    m = principled('paint', WHITE, .32, 0, .4); t = m.node_tree; N = t.nodes; L = t.links; b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); geo = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0]); sn = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['True Normal'], sn.inputs[0])
    def math_(op, a, b_=None):
        q = N.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((a, b_)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L.new(v, q.inputs[i])
        return q.outputs[0]
    def img(n, ux, x0, w):
        c = N.new('ShaderNodeCombineXYZ'); L.new(math_('DIVIDE', math_('SUBTRACT', ux, x0), w), c.inputs[0]); L.new(math_('DIVIDE', sp.outputs[2], 2.), c.inputs[1]); r = []
        for s in ('', '_g'):
            i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{T}/{n}{s}.png'); i.extension = 'EXTEND'; i.interpolation = 'Cubic'
            if s: i.image.colorspace_settings.name = 'Non-Color'
            L.new(c.outputs[0], i.inputs[0]); r.append(i.outputs[0])
        return r
    A = img('sideL', sp.outputs[0], -1.75, 3.5); B = img('sideR', sp.outputs[0], -1.75, 3.5); C = img('front', sp.outputs[1], -.8, 1.6)
    ay = math_('ABSOLUTE', sn.outputs[1]); isf = math_('GREATER_THAN', math_('MULTIPLY', sn.outputs[0], -1), math_('MULTIPLY', ay, 1.0)); isf = math_('MULTIPLY', isf, math_('LESS_THAN', sp.outputs[0], -.7)); isl = math_('LESS_THAN', sn.outputs[1], 0); top = math_('GREATER_THAN', sn.outputs[2], .82); bck = math_('MULTIPLY', math_('GREATER_THAN', sn.outputs[0], .6), 1); off = math_('MAXIMUM', top, bck)
    def mix(f, a, b_):
        q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; L.new(f, q.inputs[0])
        for i, v in ((6, a), (7, b_)):
            if isinstance(v, tuple): q.inputs[i].default_value = v
            else: L.new(v, q.inputs[i])
        return q.outputs[2]
    w = (*[(c/255)**2.2 for c in WHITE], 1); col = mix(off, mix(isf, mix(isl, B[0], A[0]), C[0]), w); gl = mix(off, mix(isf, mix(isl, B[1], A[1]), C[1]), (.47, .47, .47, 1)); L.new(col, b.inputs['Base Color'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = .4; mr.inputs[3].default_value = .06; mr.inputs[4].default_value = .34; L.new(gl, mr.inputs[0]); L.new(mr.outputs[0], b.inputs['Roughness'])
    # a little dirt low down
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 9; nz.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], nz.inputs['Vector'])
    lo = N.new('ShaderNodeMapRange'); lo.inputs[1].default_value = 1.0; lo.inputs[2].default_value = .3; lo.inputs[3].default_value = 0; lo.inputs[4].default_value = .8; L.new(sp.outputs[2], lo.inputs[0]); dr = math_('MULTIPLY', lo.outputs[0], math_('POWER', nz.outputs[0], 2.2)); L.new(mix(dr, col, (.16, .11, .07, 1)), b.inputs['Base Color']); return m
M['paint'] = paint(); picture('plate', plate())
# ---- cab: a stack of rounded rectangles
S = [  # z, nose x, half width, corner radius front, rear x
 (.28, -1.60, .660, .10, -.36), (.31, -1.655, .700, .13, -.36), (.40, -1.680, .718, .14, -.36), (.56, -1.690, .726, .15, -.36), (.66, -1.690, .728, .15, -.36), (.675, -1.678, .722, .15, -.36), (.80, -1.672, .728, .16, -.36), (.92, -1.650, .728, .16, -.36), (.985, -1.612, .722, .15, -.36), (1.03, -1.572, .714, .14, -.36), (1.20, -1.442, .694, .13, -.36), (1.40, -1.290, .668, .12, -.37), (1.58, -1.150, .640, .12, -.38), (1.66, -1.075, .618, .13, -.39), (1.705, -1.00, .585, .15, -.41), (1.728, -.92, .53, .16, -.45), (1.738, -.86, .46, .16, -.50)]
def ring(z, x0, hw, r, x1):
    v = []; K = 7
    for (cx, cy, a0, rr) in ((x0+r, -hw+r, math.pi, r), (x1-.05, -hw+.05, 1.5*math.pi, .05), (x1-.05, hw-.05, 0, .05), (x0+r, hw-r, .5*math.pi, r)):
        for i in range(K): a = a0 + i/(K-1)*math.pi/2; v.append((cx+math.cos(a)*rr, cy+math.sin(a)*rr, z))
    # the nose bulges a touch
    return [(x - (.028*max(0, 1-(y/hw)**2) if x < x0+r+1e-6 else 0), y, z) for x, y, z in v]
v = []; f = []; n = 28
for s in S: v += ring(*s)
for j in range(len(S)-1):
    for i in range(n): a, b = j*n+i, j*n+(i+1) % n; f.append((a, b, b+n, a+n))
f.append(tuple(range((len(S)-1)*n, len(S)*n))); f.append(tuple(reversed(range(n))))
cab = meshob('cab', v, f)
def cut(o, p, r, w=2):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=w, vertices=28, location=p, rotation=(math.pi/2, 0, 0)); c = bpy.context.object; m = o.modifiers.new('c', 'BOOLEAN'); m.object = c; m.solver = 'EXACT'; apply(o); bpy.data.objects.remove(c)
WF, WR = -1.02, .88
cut(cab, (WF, 0, .27), .345); add(cab, 'paint')
mod = cab.modifiers.new('e', 'EDGE_SPLIT'); mod.split_angle = math.radians(38); apply(cab)
# roof ribs, wipers' cowl, mirrors, rear window with its guard
for y in (-.3, 0, .3): box((-.72, y, 1.742), (.46, .05, .014), 'white', .006)
for s in (-1, 1):
    box((-1.44, s*.80, 1.22), (.05, .13, .22), 'black', .02); cyl((-1.46, s*.69, 1.10), (-1.44, s*.79, 1.16), .012, 'black'); box((-1.412, s*.80, 1.22), (.008, .105, .19), 'chrome', .003)
box((-.352, 0, 1.33), (.012, .9, .4), 'black', .004)
for i in range(6): cyl((-.33, -.4+i*.16, 1.12), (-.33, -.4+i*.16, 1.54), .009, 'white', 6)
# the frame behind the cab
for s in (-1, 1): cyl((-.25, s*.62, .75), (-.25, s*.62, 1.84), .022, 'pipe')
cyl((-.25, -.62, 1.84), (-.25, .62, 1.84), .022, 'pipe'); cyl((-.25, -.62, 1.45), (-.25, .62, 1.45), .016, 'pipe'); cyl((-.25, -.2, 1.45), (-.25, -.2, 1.84), .014, 'pipe'); cyl((-.25, .2, 1.45), (-.25, .2, 1.84), .014, 'pipe')
# ---- bed
box((.70, 0, .70), (1.98, 1.36, .06), 'dark'); 
for s in (-1, 1): box((.70, s*.705, .885), (1.98, .034, .275), 'paint', .008)
box((1.69, 0, .885), (.034, 1.42, .275), 'white', .008); box((-.275, 0, .90), (.03, 1.40, .30), 'white', .006)
for z in (.95, .82): box((1.71, 0, z), (.012, 1.2, .04), 'white', .004)
for s in (-1, 1): box((.62, s*.32, .55), (2.0, .07, .13), 'black'); box((1.695, s*.60, .60), (.05, .17, .09), 'red', .012); box((1.70, s*.60, .575), (.05, .17, .03), 'amber', .006); box((1.28, s*.62, .36), (.012, .2, .3), 'black')
box((1.70, 0, .47), (.05, 1.1, .07), 'dark', .01); box((.05, -.5, .47), (.5, .26, .22), 'black', .03); box((.05, .5, .47), (.4, .2, .2), 'dark', .02)
# plates
for x, z, s in ((-1.728, .53, 1), (1.732, .55, -1)): h, w = .0825, .165; sheet('plate', [(x, s*w, z+h), (x, -s*w, z+h), (x, -s*w, z-h), (x, s*w, z-h)])
# ---- wheels
def wheel(x, s):
    prof = [(.0, .055, 'st'), (.05, .06, 'st'), (.055, .035, 'st'), (.10, .03, 'st'), (.135, .055, 'st'), (.150, .06, 'st'), (.158, .078, 'st'), (.165, .078, 'ty'), (.185, .085, 'ty'), (.24, .084, 'ty'), (.262, .066, 'ty'), (.268, .035, 'ty'), (.268, -.05, 'ty'), (.25, -.075, 'ty'), (.14, -.075, 'ty')]; K = 26; v = []; f = []; mi = []
    for r, y, m in prof:
        for i in range(K): a = i/K*2*math.pi; v.append((x+math.cos(a)*r, s*(.62+y), .268+math.sin(a)*r))
    for j in range(len(prof)-1):
        for i in range(K): a, b = j*K+i, j*K+(i+1) % K; q = (a, a+K, b+K, b); f.append(q if s > 0 else q[::-1]); mi.append(0 if prof[j+1][2] == 'st' else 1)
    o = meshob('wh', v, f); add(o, 'steel'); o.data.materials.append(M['tyre'])
    for p, m in zip(o.data.polygons, mi): p.material_index = m
    for i in range(8): a = i/8*2*math.pi; q = Vector((x+math.cos(a)*.115, s*.664, .268+math.sin(a)*.115)); bpy.ops.mesh.primitive_cylinder_add(radius=.016, depth=.012, vertices=8, location=q, rotation=(math.pi/2, 0, 0)); add(bpy.context.object, 'black')
for x in (WF, WR):
    for s in (-1, 1): wheel(x, s)
    cyl((x, -.55, .268), (x, .55, .268), .045, 'black')
# ---- the load: crates of fruit
Z = .735
for x, y, l, m, fr in ((-.0+.04, -.4, 0, 'blue', 'apple'), (.04, .02, 0, 'yel', 'orange'), (.04, .44, 0, 'blue', 'green'), (.60, -.4, 0, 'yel', 'orange'), (.60, .02, 0, 'blue', 'apple'), (.60, .44, 0, 'yel', 'apple'), (1.16, -.4, 0, 'blue', 'green'), (1.16, .02, 0, 'yel', 'orange'), (.10, -.38, 1, 'yel', 'orange'), (.10, .08, 1, 'blue', 'apple'), (.66, -.36, 1, 'blue', 'apple')): crate(x+R.uniform(-.015, .015), y+R.uniform(-.015, .015), Z+l*.275, m, fr)
truck = join('kei')
