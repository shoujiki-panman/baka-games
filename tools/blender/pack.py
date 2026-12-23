# 立体と写真をゲーム用の1組 (cast3.webp / cast3.bin) にまとめる。陰はBlenderで光線を飛ばして頂点に焼く
#   python3 tools/blender/pack.py CASTDIR OUTDIR
import sys, numpy as np, cv2, json, struct, math, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SRC, OUT = sys.argv[1:3]; A = 'shiba-demo/assets/'; W, H = 2048, 1440
AT = np.zeros((H, W, 4), np.uint8); AT[..., 3] = 255
def solid(n):                                            # colours spread past the outline, so that edges never pick up background
    c = cv2.imread(A+n, cv2.IMREAD_UNCHANGED); a = c[..., 3]; b = c[..., :3].copy(); core = cv2.erode((a > 236).astype(np.uint8), np.ones((3, 3), np.uint8)); _, l = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(core > 0); LX = np.zeros(l.max()+1, int); LY = LX.copy(); LX[l[ys, xs]] = xs; LY[l[ys, xs]] = ys; f = b[LY[l], LX[l]]; g = cv2.GaussianBlur(f, (0, 0), 3); return np.where((core > 0)[..., None], b, g), a
man, ma = solid('man.png'); dog = cv2.imread(f'{SRC}/dog_tex.png')
# the low sun has drawn gold lines on his trousers; they would mirror across the seat, so calm them
z = man[:, :1100].astype(np.float32); hot = np.clip((z[..., 2]-z[..., 0]-26)/40, 0, 1)*(z[..., 2] < 250); hot = cv2.GaussianBlur(hot, (0, 0), 1.2)[..., None]; base = np.array([30, 33, 38], np.float32); man[:, :1100] = (z*(1-hot*.86)+(base+z.mean(2, keepdims=True)*.16)*hot*.86).astype(np.uint8)
R = {}
def place(n, im, x, y, box, s): h, w = im.shape[:2]; AT[y:y+h, x:x+w, :im.shape[2]] = im; R[n] = (x, y, box[0], box[1], s)
b = (8, 20, 2172, 700); k = .8; place('man', cv2.resize(man[b[1]:b[3], b[0]:b[2]], None, fx=k, fy=k, interpolation=cv2.INTER_AREA), 0, 0, b, k)
AT[556:556+880, 0:1024, :3] = dog[:880]; R['dog'] = (0, 556, 0, 0, 1.)
# hair: his own, cut free of the face
b = (1366, 16, 1692, 292); h = np.dstack([man, ma])[b[1]:b[3], b[0]:b[2]].copy(); m = np.zeros(h.shape[:2], np.uint8); poly = lambda P: cv2.fillPoly(m, [np.array([(x-b[0], y-b[1]) for x, y in P])], 255)
poly([(1604, 118), (1628, 104), (1652, 122), (1668, 150), (1690, 150), (1692, 292), (1520, 292), (1530, 250), (1518, 226), (1520, 200), (1548, 198), (1566, 214), (1588, 232), (1596, 196), (1594, 150)]); poly([(1366, 270), (1420, 262), (1450, 250), (1500, 250), (1530, 262), (1530, 292), (1366, 292)])
h[..., 3] = (h[..., 3]*(1-cv2.GaussianBlur(m, (0, 0), 2)/255.)).astype(np.uint8); hc = h[..., :3]; core = (h[..., 3] > 200).astype(np.uint8); hc[:] = cv2.inpaint(hc, (1-core)*255, 4, cv2.INPAINT_TELEA); AT[556:556+h.shape[0], 1040:1040+h.shape[1]] = h; R['hair'] = (1040, 556, b[0], b[1], 1.)
# sole: worn brown leather, a heel, a nail or two
rs = np.random.RandomState(3); so = np.full((230, 100, 3), (34, 44, 62), np.float32); so += cv2.GaussianBlur(rs.randn(230, 100).astype(np.float32), (0, 0), 1.4)[..., None]*16+cv2.GaussianBlur(rs.randn(230, 100).astype(np.float32), (0, 0), 9)[..., None]*70
cv2.ellipse(so, (50, 150), (30, 48), 0, 0, 360, (58, 74, 98), -1); so = cv2.GaussianBlur(so, (0, 0), 1.5); cv2.rectangle(so, (0, 0), (100, 62), (24, 26, 30), -1); [cv2.circle(so, (22+i*28, 14+j*17), 2, (120, 130, 140), -1) for i in range(3) for j in range(3)]; cv2.line(so, (0, 64), (100, 64), (12, 14, 18), 4); [cv2.line(so, (e, 70), (e, 226), (90, 110, 130), 1) for e in (7, 93)]
AT[556:786, 1400:1500, :3] = np.clip(so, 0, 255).astype(np.uint8)
from PIL import Image
Image.fromarray(cv2.cvtColor(AT, cv2.COLOR_BGRA2RGBA)).save(OUT+'/cast3.webp', quality=84, method=6, alpha_quality=80, exact=True); cv2.imwrite('/tmp/w/cast3.png', AT)
def tris(F): return np.array([(f[0], f[i], f[i+1]) for f in F for i in range(1, len(f)-1)], np.int32)
def normals(v, t): n = np.zeros_like(v); c = np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]); [np.add.at(n, t[:, i], c) for i in range(3)]; return n/(np.linalg.norm(n, axis=1, keepdims=True)+1e-9)
def ao(v, n, t, far, skip=None):                          # share of the sky each point sees
    T = BVHTree.FromPolygons([tuple(p) for p in v], [tuple(int(i) for i in q) for q in (t if skip is None else t[~skip[t[:, 0]]])]); ds = []
    for i in range(40): y = 1-(i+.5)/40; r = math.sqrt(1-y*y); a = i*2.39996; ds.append((r*math.cos(a), r*math.sin(a), y))
    o = np.zeros(len(v))
    for i, (p, q) in enumerate(zip(v, n)):
        q = Vector(q); m = q.to_track_quat('Z', 'Y') if q.length > .1 else None
        if m is None: o[i] = 1; continue
        s = w = 0; b = Vector(p)+q*.006
        for d in ds: e = m @ Vector(d); h = T.ray_cast(b, e, far); w += d[2]; s += d[2]*(1 if h[0] is None else min(1, h[3]/far)**.7)
        o[i] = s/w
    return o
bufs = []; head = {}
def put(a): a = np.ascontiguousarray(a); off = sum(len(x) for x in bufs); r = a.tobytes(); bufs.append(r+b'\0'*(-len(r) % 4)); return off
for n in ('man', 'dog'):
    D = np.load(f'{SRC}/{n}.npz', allow_pickle=True); S = float(D['S']); o = D['o']; g = lambda v: np.c_[v[:, 2]*S, (o[1]-v[:, 1])*S, (v[:, 0]-o[0])*S]   # x: away from the camera that took the picture, y up, z forwards
    t = tris(D['f']); fr = [g(p) for p in (D['P'] if 'P' in D else [D['v']])]; a = D['a']; uv = D['uv'].copy(); hair = a[:, 0] == 4 if n == 'man' else None
    # which way round: the solid parts should face outwards
    nm = [normals(p, t) for p in fr]; body = np.ones(len(a), bool) if hair is None else (a[:, 0] < 3); c = fr[0][body]; vol = 0
    q = t[body[t[:, 0]]]; vol = np.einsum('ij,ij->i', fr[0][q[:, 0]], np.cross(fr[0][q[:, 1]], fr[0][q[:, 2]])).sum()
    if vol < 0: t = t[:, ::-1]; nm = [-x for x in nm]
    U = np.zeros((len(uv), 2)); X, Y, bx, by, k = R[n]; U[:] = np.c_[(X+(uv[:, 0]-bx)*k)/W, (Y+(uv[:, 1]-by)*k)/H]
    if hair is not None:
        X, Y, bx, by, k = R['hair']; U[hair] = np.c_[(X+(uv[hair, 0]-bx)*k)/W, (Y+(uv[hair, 1]-by)*k)/H]; so = (a[:, 2] == 1)
        for leg in (1, 2):                                # soles take their own picture, heel to toe
            i = np.where(so & (a[:, 0] == leg))[0]; p = fr[0][i]; ax = p-p.mean(0); e = np.linalg.svd(ax*np.array([.2, 1, 1]), full_matrices=False)[2][0]; l = ax@e; l = (l-l.min())/(np.ptp(l)+1e-9); far_ = p[np.argmax(l)]; heel = p[np.argmin(l)]
            if heel[2] < far_[2]: l = 1-l
            x = (p[:, 0]-p[:, 0].min())/(np.ptp(p[:, 0])+1e-9); U[i] = np.c_[(1406+x*88)/W, (562+l*218)/H]
    d = ao(fr[0], nm[0], t, .5 if n == 'man' else .45, hair); d = np.clip(.32+.78*d, 0, 1)
    if hair is not None: d[hair] = .92
    m = max(np.abs(x).max() for x in fr); P = np.array([np.round(x/m*32767) for x in fr]).astype(np.int32); dP = P.copy(); dP[1:] = P[1:]-P[:-1]; dP = np.clip(dP, -32768, 32767).astype(np.int16)
    head[n] = dict(n=len(a), f=len(fr), t=len(t), m=m, idx=put(t.astype(np.uint16)), pos=put(dP.transpose(0, 2, 1)), uv=put(np.round(np.clip(U, 0, 1)*65535).astype(np.uint16)), at=put(np.c_[a[:, 0], np.round(a[:, 1]*255), np.round(np.clip(a[:, 2]*(12 if n == 'dog' else 1), 0, 255)), np.round(d*255)].astype(np.uint8)))
    print(n, 'verts', len(a), 'tris', len(t), 'frames', len(fr), 'size', [round(x, 2) for x in np.ptp(fr[0], axis=0)], 'ao', d.min().round(2), d.mean().round(2))
j = json.dumps(head).encode(); j += b' '*(-len(j) % 4)
import os, gzip; open(OUT+'/cast3.bin', 'wb').write(gzip.compress(struct.pack('<I', len(j))+j+b''.join(bufs), 9, mtime=0)); print('bin', os.path.getsize(OUT+'/cast3.bin'), 'gz', len(gzip.compress(open(OUT+'/cast3.bin', 'rb').read())), 'webp', os.path.getsize(OUT+'/cast3.webp'))
