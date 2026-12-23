# 柴犬: 横は dog.png の写真、写真に写っていない正面・背中・お尻は毛を1本ずつ描き、立体に合わせて1枚の絵に焼く。
# 正面の比率 (目の間隔は顔幅の36%、鼻は18%、耳は65%離れる) は実物の柴犬の正面写真から測った。
#   python3 tools/blender/dog.py OUTDIR
import sys, os, math, numpy as np, cv2
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tubes import cr
rs = np.random.RandomState(5)
def solid(n):                                             # colours spread past the outline, so that edges never pick up background
    c = cv2.imread(n, cv2.IMREAD_UNCHANGED); a = c[..., 3]; b = c[..., :3].copy(); core = cv2.erode((a > 236).astype(np.uint8), np.ones((3, 3), np.uint8)); _, l = cv2.distanceTransformWithLabels(1-core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(core > 0); LX = np.zeros(l.max()+1, int); LY = LX.copy(); LX[l[ys, xs]] = xs; LY[l[ys, xs]] = ys; f = b[LY[l], LX[l]]; g = cv2.GaussianBlur(f, (0, 0), 3); return np.where((core > 0)[..., None], b, g)
PH = solid('shiba-demo/assets/dog.png').astype(np.float32)
BODY, HN, HF, FN, FF, TAIL, HEAD, JAW, EAR = range(9)
G = []                                                    # every part is a grid: rings x (around + 1)
def add(P, bone, fur, src=None, t=None, mirror=1, tex=None, share=None): G.append(dict(P=np.asarray(P, float), b=bone, f=np.asarray(fur, float), s=src, t=t, m=mirror, tex=tex, share=share)); return len(G)-1
def tube(st, rings, seg, bone, fur, sq=2.1, cap=(1, 1), mod=None, tex=(128, 128), mirror=1, share=None, uk=.92):
    st = [list(q)+[0]*(6-len(q)) for q in st]; K, T = cr(st, rings); ph = np.arange(seg+1)/seg*2*np.pi-np.pi/2; c = np.sign(np.cos(ph))*np.abs(np.cos(ph))**(2/sq); q = np.sign(np.sin(ph))*np.abs(np.sin(ph))**(2/sq); w = .45*q+.55*np.arcsin(np.clip(q, -1, 1))/(np.pi/2); rows = []; uvs = []; ts = []
    def ring(k, t, sc=1, al=(0, 0)):
        mx, my, hx, hy = (k[0]+k[2])/2+al[0], (k[1]+k[3])/2+al[1], (k[0]-k[2])/2*sc, (k[1]-k[3])/2*sc; p = np.stack([mx+hx*q, my+hy*q, k[5]+c*k[4]*sc], -1); p = np.array([mod(list(a), t, b) for a, b in zip(p, ph)]) if mod else p; rows.append(p); uvs.append(np.stack([(k[0]+k[2])/2+hx*uk*w, (k[1]+k[3])/2+hy*uk*w], -1)); ts.append(np.full(seg+1, t))
    def end(i, o):
        a, b = K[i], K[o]; d = np.array([(a[0]+a[2]-b[0]-b[2])/2, (a[1]+a[3]-b[1]-b[3])/2]); return d/(np.linalg.norm(d)+1e-9)*min(np.hypot(a[0]-a[2], a[1]-a[3])/2, a[4])*.85
    if cap[0]:
        e = end(0, 1)*cap[0]; [ring(K[0], 0, max(.02, math.cos(a)), e*math.sin(a)) for a in (1.55, 1.2, .8, .4)]
    [ring(K[i], T[i]) for i in range(rings)]
    if cap[1]:
        e = end(-1, -2)*cap[1]; [ring(K[-1], 1, max(.02, math.cos(a)), e*math.sin(a)) for a in (.4, .8, 1.2, 1.55)]
    t = np.array(ts); return add(rows, bone, [[fur(a, b) for b in ph] for a in t[:, 0]], np.array(uvs), t, mirror, tex, share)
sm = lambda x: np.clip(x, 0, 1)**2*(3-2*np.clip(x, 0, 1))
def rump(p, t, ph):
    if t < .16: p[0] += 8*math.exp(-(p[2]/8)**2)*(1-t/.16)
    return p
tube([(966, 214, 966, 262, 26), (973, 203, 975, 272, 38), (990, 190, 990, 278, 47), (1015, 178, 1015, 279, 50), (1045, 169, 1045, 268, 47), (1075, 166, 1075, 264, 43), (1105, 167, 1105, 276, 46), (1130, 172, 1132, 285, 49), (1155, 167, 1163, 284, 48), (1182, 152, 1192, 274, 44), (1204, 140, 1212, 250, 40), (1222, 134, 1228, 230, 35)], 28, 24, BODY, lambda t, ph: 5.5+6*max(0, 1-t*4)+(4 if t > .7 else 0)-2.5*max(0, -math.sin(ph)), sq=2.2, cap=(.6, .3), mod=rump, tex=(512, 448))
hf = lambda t, ph: 1.4+6.5*max(0, 1-t*1.9)+(3 if math.sin(ph) < -.2 and t < .6 else 0)
hind = [(1034, 208, 992, 214, 15, -20), (1048, 222, 974, 228, 23, -25), (1058, 242, 960, 246, 27, -28), (1054, 262, 966, 262, 23, -30), (1034, 283, 984, 277, 18, -30), (1013, 295, 981, 292, 12.5, -29), (1009, 304, 979, 301, 10.5, -28), (1017, 313, 990, 315, 10, -28), (1034, 319, 1007, 330, 10.5, -28), (1046, 327, 1022, 340, 12.5, -28), (1053, 338, 1043, 343, 10, -28)]
fore = [(1172, 220, 1124, 222, 11, -28), (1178, 236, 1113, 244, 18, -31), (1166, 264, 1108, 268, 16.5, -30), (1152, 285, 1110, 284, 13, -29), (1153, 302, 1119, 302, 11, -28), (1160, 318, 1130, 320, 10, -27), (1166, 335, 1141, 338, 10, -27), (1178, 347, 1147, 350, 12, -27), (1196, 351, 1162, 362, 13, -27), (1206, 358, 1186, 365, 10, -27)]
a = tube(hind, 18, 12, HN, hf, sq=2.2, cap=(.5, .7), tex=(256, 224), uk=.74); tube(hind, 18, 12, HF, hf, sq=2.2, cap=(.5, .7), mirror=-1, share=a)
a = tube(fore, 16, 12, FN, hf, sq=2.2, cap=(.5, .7), tex=(256, 224), uk=.8); tube(fore, 16, 12, FF, hf, sq=2.2, cap=(.5, .7), mirror=-1, share=a)
tube([(962, 214, 984, 200, 12), (953, 190, 988, 184, 17), (945, 160, 990, 166, 23), (958, 128, 996, 152, 26), (1000, 107, 1004, 148, 27), (1040, 122, 1013, 151, 26), (1055, 152, 1020, 162, 23), (1046, 170, 1022, 170, 15), (1026, 176, 1016, 172, 8)], 20, 14, TAIL, lambda t, ph: 6.5+7.5*math.sin(min(1, t*1.4)*math.pi*.55), cap=(.3, .6), tex=(384, 256))
# ---- the head, sliced like a loaf: at each height, how wide it is from the back to the tip of the nose
SL = [(125, [(1231, 7), (1239, 9), (1246, 6), (1249, 0)]), (129, [(1223, 17), (1238, 21), (1249, 15), (1255, 0)]), (136, [(1219, 26), (1238, 31), (1252, 23), (1259, 11), (1262, 0)]), (145, [(1217, 32), (1237, 37), (1253, 29), (1264, 16), (1270, 7), (1271, 0)]), (153, [(1216, 35), (1236, 40.5), (1252, 33.5), (1264, 20), (1271, 9.5), (1275, 0)]), (161, [(1215, 36.5), (1234, 42.5), (1250, 37), (1262, 24.5), (1270, 13), (1277, 7), (1280, 0)]), (167, [(1214, 36.5), (1233, 43.5), (1249, 38), (1261, 27), (1270, 15.5), (1282, 9), (1290, 0)]), (174, [(1214, 36), (1232, 43.5), (1248, 38), (1259, 28), (1269, 18.5), (1286, 12.5), (1300, 7), (1303, 0)]), (180, [(1214, 35), (1231, 43), (1246, 37), (1258, 28.5), (1269, 20.5), (1287, 15), (1302, 9), (1309, 0)]), (186, [(1215, 34), (1231, 41), (1245, 35), (1256, 27.5), (1268, 20.5), (1287, 15.5), (1300, 10), (1307, 0)]), (190.5, [(1217, 32), (1231, 38.5), (1244, 32), (1255, 25), (1267, 18.5), (1285, 14), (1297, 9), (1302, 0)]), (193.5, [(1219, 30), (1231, 36.5), (1243, 29.5), (1253, 22), (1262, 15), (1277, 10), (1289, 6), (1294, 0)]), (197, [(1221, 28), (1231, 34), (1242, 27), (1250, 19), (1256, 12), (1262, 6), (1264, 0)]), (204, [(1223, 25), (1232, 30), (1241, 24), (1248, 16), (1252, 8), (1255, 4), (1256, 0)]), (211, [(1226, 19), (1233, 22), (1240, 17), (1245, 10), (1247, 5), (1248, 2.5), (1249, 0)])]
def outline(sl, m):                                       # one slice as a closed loop, starting at the back
    p = [(sl[0][0]-7, 0)]+list(sl); p = np.array(p, float); n = len(p); Q = np.vstack([[p[1][0], -p[1][1]], p, [p[-2][0], -p[-2][1]]]); o = []
    for i in range(n-1):
        for f in np.arange(12)/12: a, b, c, d = Q[i], Q[i+1], Q[i+2], Q[i+3]; o.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    o.append(p[-1]); o = np.array(o); o[:, 1] = np.maximum(o[:, 1], 0); s = np.r_[0, np.cumsum(np.hypot(*np.diff(o, axis=0).T))]; u = np.linspace(0, s[-1], m+1); h = np.stack([np.interp(u, s, o[:, 0]), np.interp(u, s, o[:, 1])], -1); return np.vstack([h*[1, -1], h[::-1][1:]])     # near side (-) first, nose in the middle
Y = [s[0] for s in SL]; L = np.array([outline(s[1], 17) for s in SL]); yy = np.array([124.2, 126, 129, 133, 138, 143, 148, 153, 157, 161, 165, 169, 173, 177, 181, 185, 188.5, 191.5, 193.5, 196, 200, 205, 210, 213.5]); P = np.zeros((len(yy), L.shape[1], 3))
for j in range(L.shape[1]):
    for c, k in ((0, 0), (1, 2)): P[:, j, k] = np.interp(np.clip(yy, 125, 211), Y, L[:, j, c])
P[..., 1] = yy[:, None]
for i, k in ((0, .12), (-1, .2)): P[i, :, 0] = P[i, :, 0].mean()+(P[i, :, 0]-P[i, :, 0].mean())*k; P[i, :, 2] *= k
hx = P[..., 0]; add(P, HEAD, np.where(hx < 1262, 4.6*np.clip((1266-hx)/26, 0, 1)+.8, .5), None, np.zeros(P.shape[:2]), 1, (512, 448))
# lower jaw and tongue
tube([(1240, 192, 1244, 211, 20), (1256, 193, 1258, 212, 17.5), (1268, 198, 1269, 215, 13), (1278, 204, 1278, 217, 9.5), (1285, 208, 1284, 217, 6)], 9, 14, JAW, lambda t, ph: 1.0*(1-t)+.2, cap=(.2, .8), tex=(160, 160))
tube([(1252, 190.5, 1250, 195, 10), (1266, 194, 1263, 199.5, 11), (1279, 201, 1275, 207, 10.5), (1289, 210, 1284, 215, 8), (1292, 218, 1287, 219, 5)], 9, 12, JAW, lambda t, ph: 0, cap=(.3, .8), tex=(96, 96), sq=2.4)
# ears: cupped leaves that open forwards and a little outwards
def ear(m, share):
    R = []; F = []
    for t in np.r_[np.linspace(0, .97, 9), 1]:
        w = 13.0*(1-t**2.1)**.8*(.62+.38*min(1, t/.3))+.4; cx = 1230+7*t; cy = 149-42*t; cl = 23.0+6.6*t; a = math.radians(52); d = np.array([math.cos(a), -math.sin(a)]); n = np.array([math.sin(a), math.cos(a)]); r = []; f = []
        for ph in np.arange(17)/16*2*np.pi: s = math.cos(ph); th = math.sin(ph); cup = -4.2*(1-s*s)*(1-t*.5) if th > 0 else -6.8*(1-s*s)*(1-t*.5); q = d*w*s + n*(cup+3.2); r.append((cx+q[0], cy, -(cl+q[1]))); f.append(.5 if th > 0 else 1.8)
        R.append(r); F.append(f)
    return add(R, EAR, F, None, np.repeat(np.r_[np.linspace(0, .97, 9), 1][:, None], 17, 1), m, (160, 160), share)
ear(-1, ear(1, None))
# ======================================================================== painting
S = 9                                                      # pixels per photo pixel in the painted views
def lab(p): return np.array(p, np.float32)
O1, O2, CR, WH, DK = lab((52, 112, 186)), lab((34, 78, 142)), lab((150, 190, 226)), lab((222, 230, 238)), lab((22, 40, 74))   # BGR: coat, darker coat, cream, white, shadow
def strokes(im, col, dr, n, ln, wd, var=16, seed=1):       # lay down hair after hair, each in the colour of where it grows
    r = np.random.RandomState(seed); h, w = im.shape[:2]; X = r.rand(n)*w; Y = r.rand(n)*h; c = col[Y.astype(int), X.astype(int)]; d = dr[Y.astype(int), X.astype(int)]; an = r.randn(n)*.2; l = ln*(.6+.8*r.rand(n))*S; v = r.randn(n)*var; ca, sa = np.cos(an), np.sin(an); dx = d[:, 0]*ca-d[:, 1]*sa; dy = d[:, 0]*sa+d[:, 1]*ca
    for i in range(n):
        e = np.clip(c[i]+v[i]*np.array([.7, .9, 1.]), 0, 255); m = (X[i]+dx[i]*l[i]*.55+dy[i]*l[i]*.05, Y[i]+dy[i]*l[i]*.55-dx[i]*l[i]*.05); p = np.array([(X[i], Y[i]), m, (X[i]+dx[i]*l[i], Y[i]+dy[i]*l[i])])*16; cv2.polylines(im, [p.astype(np.int32).reshape(-1, 1, 2)], False, e.tolist(), max(1, int(wd*(.6+.8*r.rand()))), cv2.LINE_AA, 4)
def grid_(x0, x1, y0, y1): w, h = int((x1-x0)*S), int((y1-y0)*S); X, Y = np.meshgrid(np.linspace(x0, x1, w), np.linspace(y0, y1, h)); return X.astype(np.float32), Y.astype(np.float32)
blob = lambda X, Y, x, y, a, b, k=1.: np.exp(-(((X-x)/a)**2+((Y-y)/b)**2)**k)[..., None]
mixc = lambda a, b, k: a*(1-k)+b*k
def painted_face():
    X, Y = grid_(-50, 50, 100, 224); A = np.abs(X); c = np.ones(X.shape+(3,), np.float32)*O1
    c = mixc(c, O2, .55*blob(X, Y, 0, 140, 6, 16)); c = mixc(c, O2, .4*blob(A, Y, 30, 136, 12, 9)); c = mixc(c, O1*1.12, .5*blob(A, Y, 22, 146, 9, 7))
    c = mixc(c, CR, .85*blob(A, Y, 12.5, 151.5, 5.2, 4.4)); c = mixc(c, WH, .98*np.clip(1.35*blob(A, Y, 28, 183, 15, 17, 1.6), 0, 1)); c = mixc(c, WH, np.clip(1.2*blob(A, Y, 12, 188, 9.5, 10, 1.5), 0, 1)); c = mixc(c, O1*.98, .92*np.clip(1.25*blob(X, Y, 0, 164, 7.6, 14, 1.7), 0, 1)); c = mixc(c, WH, blob(X, Y, 0, 214, 30, 13, 1.6)); c = mixc(c, O1, .9*sm((A-37)/6)[..., None]*sm((206-Y)/14)[..., None]); c = mixc(c, O2, .35*blob(A, Y, 15, 169, 5, 5))
    # hair lies away from the nose: up the forehead, out over the cheeks
    dx, dy = X*1.0, (Y-181)*.95; dy = np.where(Y < 165, dy-6, dy+.35*A); n = np.hypot(dx, dy)+1e-3; D = np.stack([dx/n, dy/n], -1); im = c.copy()
    strokes(im, c*.86, D, 16000, 3.6, 5, 15, 1); strokes(im, c, D, 26000, 3.0, 3.4, 17, 2); strokes(im, np.clip(c*1.07+5, 0, 255), D, 15000, 2.6, 2, 20, 3)
    im = im.astype(np.uint8); px = lambda x, y: (int((x+50)*S*16), int((y-100)*S*16)); el = lambda x, y, a, b, an, col, st=0, en=360, th=-1, I=None: cv2.ellipse(im if I is None else I, px(x, y), (int(a*S*16), int(b*S*16)), an, st, en, col, th, cv2.LINE_AA, 4)
    # ears: dusky inside, pale tufts at the edge
    for s in (-1, 1):
        E = im.copy(); P_ = np.array([px(s*17.5, 140), px(s*20, 124), px(s*29.5, 107.5), px(s*34.5, 117), px(s*35, 134), px(s*29, 144)])//16; cv2.fillPoly(E, [P_.astype(np.int32)], (112, 132, 170), cv2.LINE_AA); P2 = np.array([px(s*21, 139), px(s*24, 124), px(s*30.5, 113), px(s*33.5, 121), px(s*33, 136), px(s*28, 141)])//16; cv2.fillPoly(E, [P2.astype(np.int32)], (74, 82, 112), cv2.LINE_AA); im = cv2.addWeighted(cv2.GaussianBlur(E, (0, 0), 9), 1, im, 0, 0) if False else np.where(cv2.GaussianBlur((np.abs(E.astype(int)-im).sum(2) > 0).astype(np.float32), (0, 0), 6)[..., None] > .02, (lambda k: (E*k+im*(1-k)).astype(np.uint8))(cv2.GaussianBlur((np.abs(E.astype(int)-im).sum(2) > 0).astype(np.float32), (0, 0), 6)[..., None]), im).astype(np.uint8)
        r = np.random.RandomState(8+s)
        for i in range(260): t = r.rand(); x = s*(18.5+16*r.rand()); y = 140-24*t*r.rand(); cv2.line(im, px(x, y), px(x+s*(1.2+r.randn()*1.2), y-4-4*r.rand()), [int(v) for v in np.clip(np.array([150, 176, 208])+r.randn()*26, 0, 255)], 2, cv2.LINE_AA, 4)
    for s in (-1, 1):                                      # eyes: small, dark, set close and slightly slanted
        K = im.copy(); el(s*14.8, 161.3, 6.9, 4.7, -s*14, (24, 36, 54), I=K); im = cv2.addWeighted(cv2.GaussianBlur(K, (0, 0), 7), .75, im, .25, 0) if False else (lambda k: (K*k+im*(1-k)).astype(np.uint8))(np.clip(cv2.GaussianBlur((np.abs(K.astype(int)-im).sum(2) > 0).astype(np.float32), (0, 0), 7)*1.1, 0, 1)[..., None]*.8)
        pt = np.array([px(s*a, b) for a, b in ((8.7, 163.4), (11, 159.6), (14.5, 157.6), (18.2, 158.2), (20.8, 160.2), (18.4, 164.0), (14.8, 165.4), (11.2, 165.0))]); cv2.fillPoly(im, [pt.astype(np.int32)], (10, 11, 14), cv2.LINE_AA, 4); el(s*14.8, 161.4, 3.7, 3.7, 0, (18, 32, 56)); el(s*14.8, 162.6, 2.8, 2.0, 0, (24, 48, 84)); el(s*14.8, 161.3, 2.1, 2.1, 0, (6, 6, 8)); el(s*14.8-1.1, 159.7, 1.15, .85, -20, (250, 246, 240)); el(s*14.8+1.4, 163.0, .5, .35, 0, (170, 170, 175))
    im = im.astype(np.uint8)
    el(0, 182.5, 9.6, 8.6, 0, (60, 70, 84)); im = np.where((blob(X, Y, 0, 182.5, 12, 11, 3) > .5), cv2.GaussianBlur(im, (0, 0), 8), im).astype(np.uint8)
    pt = np.array([px(a, b) for a, b in ((-7.6, 179.6), (-5.2, 176.4), (0, 175.6), (5.2, 176.4), (7.6, 179.6), (7.2, 183.8), (4.0, 187.0), (0, 188.4), (-4.0, 187.0), (-7.2, 183.8))]); cv2.fillPoly(im, [pt.astype(np.int32)], (24, 23, 25), cv2.LINE_AA, 4); N_ = im.copy(); el(0, 178.4, 5.0, 1.5, 0, (150, 146, 146), I=N_); el(0, 182, 2.0, 2.6, 0, (70, 66, 68), I=N_); k = (blob(X, Y, 0, 181, 9, 7, 3) > .4); im = np.where(k, cv2.GaussianBlur(N_, (0, 0), 6), im).astype(np.uint8); [el(s*3.7, 183.0, 1.9, 1.4, s*28, (5, 5, 6)) for s in (-1, 1)]; cv2.line(im, px(0, 187.5), px(0, 191.5), (14, 14, 16), 5, cv2.LINE_AA, 4)
    # the open mouth
    pt = np.array([px(a, b) for a, b in ((-19, 187.5), (-13, 191.8), (-6, 192.6), (0, 191.2), (6, 192.6), (13, 191.8), (19, 187.5), (17, 198), (11, 208), (4, 212.5), (-4, 212.5), (-11, 208), (-17, 198))]); cv2.fillPoly(im, [pt.astype(np.int32)], (14, 13, 18), cv2.LINE_AA, 4); el(0, 204.5, 8.8, 9.6, 0, (104, 92, 196)); T_ = im.copy(); el(0, 202, 5.6, 6.2, 0, (140, 126, 224), I=T_); im = np.where(blob(X, Y, 0, 203, 7.4, 8, 3) > .5, cv2.GaussianBlur(T_, (0, 0), 12), im).astype(np.uint8); cv2.line(im, px(0, 197), px(0, 211), (86, 70, 170), 4, cv2.LINE_AA, 4)
    for s in (-1, 1): cv2.fillPoly(im, [np.array([px(s*9.6, 191.6), px(s*11.4, 191.4), px(s*10.3, 196)]).astype(np.int32)], (214, 226, 232), cv2.LINE_AA, 4)
    r = np.random.RandomState(4)
    for s in (-1, 1):
        for i in range(9): x, y = s*(8+5*r.rand()), 183+6*r.rand(); cv2.line(im, px(x, y), px(x+s*(12+8*r.rand()), y-2+r.randn()*4), (60, 62, 70), 2, cv2.LINE_AA, 4)
    return im.astype(np.float32), (-50, 100)
def painted_top():                                         # looking down on his back: x along the body
    X, Y = grid_(930, 1300, -56, 56); A = np.abs(Y); k = np.array([PH[int(np.interp(x, [930, 966, 990, 1015, 1045, 1105, 1130, 1155, 1182, 1204, 1222, 1246, 1262, 1277, 1300], [230, 222, 198, 184, 176, 174, 180, 174, 160, 148, 142, 134, 142, 154, 172]))+5, int(x)-5:int(x)+6].mean(0) for x in X[0]]); har = (k[:, 2] > 150) & (k[:, 1] < 70); xs = np.arange(len(k)); k = np.stack([np.interp(xs, xs[~har], k[~har, j]) for j in range(3)], -1); k = cv2.GaussianBlur(k[None].astype(np.float32), (0, 0), 30)[0]; c = np.repeat(k[None], X.shape[0], 0); c = mixc(c, O2*.9, .5*np.exp(-(A/13)**2)[..., None]*sm((X-985)/30)[..., None]); c = mixc(c, O1*1.05, .35*sm((A-20)/16)[..., None]); c = mixc(c, CR, sm((985-X)/22)[..., None]*.8)
    D = np.stack([-np.ones_like(X), .22*np.sign(Y)*np.minimum(1, A/20)], -1); im = c.copy(); strokes(im, c*.8, D, 26000, 5.5, 5, 15, 5); strokes(im, c, D, 46000, 4.6, 3.6, 18, 6); strokes(im, np.clip(c*1.1+6, 0, 255), D, 26000, 4, 2, 22, 7); im = im.astype(np.uint8); px = lambda x, y: (int((x-930)*S), int((y+56)*S))
    for a, b in ((1129, 1139), (1146, 1157)): cv2.rectangle(im, px(a, -56), px(b, 56), (34, 18, 176), -1); [cv2.line(im, px(q, -56), px(q, 56), (120, 96, 226), 2, cv2.LINE_AA) for q in (a+1.4, b-1.4)]
    cv2.rectangle(im, px(1137, -9), px(1148, 9), (40, 22, 190), -1); [cv2.line(im, px(1137, q), px(1148, q), (120, 96, 226), 2, cv2.LINE_AA) for q in (-7.6, 7.6)]; cv2.ellipse(im, px(1142, 0), (26, 30), 0, 0, 360, (190, 194, 200), 9, cv2.LINE_AA)
    return im.astype(np.float32), (930, -56)
def painted_rear():                                        # the peach
    X, Y = grid_(-62, 62, 150, 330); A = np.abs(X); c = np.ones(X.shape+(3,), np.float32)*O1; c = mixc(c, CR*1.02, np.clip(1.25*blob(A, Y, 15, 246, 21, 40, 1.4), 0, 1)); c = mixc(c, WH, .75*np.clip(1.1*blob(A, Y, 13, 256, 12, 24, 1.3), 0, 1)); c = mixc(c, O2, .35*sm((A-38)/12)[..., None]); c = mixc(c, O2*.9, .75*blob(X, Y, 0, 214, 7, 7)); c = mixc(c, O1*.9, .6*np.exp(-(A/3.2)**2)[..., None]*sm((Y-222)/10)[..., None]*sm((282-Y)/12)[..., None]); c = mixc(c, O1, .85*sm((Y-276)/14)[..., None]*sm((A-10)/8)[..., None])
    D = np.stack([.42*np.sign(X)*np.minimum(1, A/16), np.ones_like(X)], -1); im = c.copy(); strokes(im, c*.84, D, 15000, 5.5, 5, 14, 8); strokes(im, c, D, 26000, 4.8, 3.6, 16, 9); strokes(im, np.clip(c*1.08+7, 0, 255), D, 16000, 4.2, 2, 20, 10); im = im.astype(np.uint8); cv2.circle(im, (int(62*S), int(66.5*S)), int(1.3*S), (44, 62, 96), -1, cv2.LINE_AA); im = np.where(blob(X, Y, 0, 216.5, 4.5, 4.5, 3) > .5, cv2.GaussianBlur(im, (0, 0), 5), im)
    return im.astype(np.float32), (-62, 150)
FACE, TOP, REAR = painted_face(), painted_top(), painted_rear(); [cv2.imwrite(f'{OUT}/paint_{n}.png', a[0]) for n, a in (('face', FACE), ('top', TOP), ('rear', REAR))]
def samp(im, x, y): return cv2.remap(im, x.astype(np.float32), y.astype(np.float32), cv2.INTER_AREA if False else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
view = lambda V, a, b: samp(cv2.GaussianBlur(V[0], (0, 0), 1.6), (a-V[1][0])*S, (b-V[1][1])*S)
try: sys.path.insert(0, os.environ.get('UPSCALER', '.')); from up import up; q = up(PH[90:380, 925:1330].astype(np.uint8), 2.); PH2 = q.astype(np.float32); side = lambda x, y: samp(PH2, (x-925)*2, (y-90)*2)
except Exception as e: print('no upscaler', e); side = lambda x, y: samp(PH, x, y)
# ---------- bake: every texel knows where it is and which way it faces, and takes the best picture
W = H = 1024; AT = np.zeros((H, W, 3), np.float32); X0 = Y0 = rh = 0; own = [g for g in G if g['share'] is None]
for g in sorted(own, key=lambda g: -g['tex'][1]):
    w, h = g['tex']
    if X0+w > W: X0 = 0; Y0 += rh; rh = 0
    g['r'] = (X0, Y0, w, h); rh = max(rh, h); x0, y0 = X0, Y0; X0 += w
    R, C = g['P'].shape[:2]; mx, my = np.meshgrid(np.linspace(0, C-1, w-4), np.linspace(0, R-1, h-4)); mx = np.pad(mx, 2, mode='edge').astype(np.float32); my = np.pad(my, 2, mode='edge').astype(np.float32); up_ = lambda a: cv2.remap(np.ascontiguousarray(a, dtype=np.float32), mx, my, cv2.INTER_LINEAR)
    p = up_(g['P']); q = g['P']; du = np.roll(q[:, :-1], -1, 1)-np.roll(q[:, :-1], 1, 1); du = np.concatenate([du, du[:, :1]], 1); dv = np.gradient(q, axis=0); n = np.cross(du, dv); n /= np.linalg.norm(n, axis=2, keepdims=True)+1e-6; cen = q.reshape(-1, 3).mean(0)
    if np.mean(np.einsum('ijk,ijk->ij', n[2:-2], q[2:-2]-q[2:-2].mean(1, keepdims=True))) < 0: n = -n; g['flip'] = 1
    n = up_(n); n /= np.linalg.norm(n, axis=2, keepdims=True)+1e-6; b = g['b']; x, y, l = p[..., 0], p[..., 1], p[..., 2]
    if g['s'] is not None: u = up_(g['s']); c = side(u[..., 0], u[..., 1])
    else: c = side(x, y)
    if b == BODY: k = sm((-n[..., 1]-.42)/.32)*sm((x-972)/20); c = mixc(c, view(TOP, x, l), k[..., None]); k = sm((-n[..., 0]-.35)/.3)*sm((1030-x)/22); c = mixc(c, view(REAR, l, y), k[..., None])
    if b == HN: k = sm((-n[..., 0]-.30)/.3)*sm((286-y)/14); c = mixc(c, view(REAR, l, y), k[..., None])
    if b == HEAD:
        k = sm((n[..., 0]-.34)/.30)*sm((x-1236)/9); k = np.maximum(k, sm((15.5-np.abs(l))/5)*sm((x-1246)/6)); kt = sm((-n[..., 1]-.35)/.3)*sm((1252-x)/8); kb = sm((-n[..., 0]-.05)/.3)*sm((1236-x)/10); c = mixc(c, view(TOP, x, l), (kt*(1-k))[..., None]); c = mixc(c, view(TOP, 1196+(y-140)*.5, l*1.1), (kb*(1-kt))[..., None]); c = mixc(c, view(FACE, l, np.where(y < 190, y, np.minimum(y, 191))), k[..., None]); under = sm((n[..., 1]-.55)/.3)*sm((x-1254)/6)*sm((y-187)/4); c = mixc(c, np.array([20, 18, 26], np.float32), under[..., None])
    if b == JAW:
        if g['tex'][0] == 160: k = sm((n[..., 0]-.3)/.3); ins = sm((-n[..., 1]-.35)/.3); c = mixc(c, np.array([176, 190, 206], np.float32), (.8*k+.2*sm((n[..., 1]-.2)/.4))[..., None]); c = mixc(c, np.array([16, 14, 20], np.float32), ins[..., None]); c = mixc(c, np.array([20, 18, 24], np.float32), (np.exp(-((y-np.minimum.accumulate(y, 1).min(1, keepdims=True)-2.2)/1.5)**2)*.9)[..., None])
        else: t = np.clip((x-1250)/42, 0, 1)[..., None]; c = np.array([122, 104, 206], np.float32)*(.72+.34*t)+np.array([14, 14, 10], np.float32)*n[..., 1:2]*-1; c = mixc(c, np.array([84, 66, 160], np.float32), (np.exp(-(l/1.1)**2)*.7)[..., None])
    if b == EAR: k = sm((n[..., 0]-.05)/.35); c = mixc(side(np.clip(x, 1222, 1244), np.maximum(y, 113)), view(FACE, -np.abs(l), y), k[..., None]); back = sm((-n[..., 0]-.1)/.3); c = mixc(c, (O1*.62+O2*.5)*(1+.1*rs.randn(*c.shape[:2]))[..., None].astype(np.float32), back[..., None])
    AT[y0:y0+h, x0:x0+w] = c
print('atlas used', Y0+rh, 'of', H); cv2.imwrite(f'{OUT}/dog_tex.png', np.clip(AT, 0, 255).astype(np.uint8))
# ---------- one list of points
V = []; UV = []; A = []; F = []
for g in G:
    P, m = g['P'], g['m']; R, C = P.shape[:2]; b0 = len(V); r = (own and (G[g['share']] if g['share'] is not None else g))['r']; fl = (G[g['share']] if g['share'] is not None else g).get('flip', 0)
    for i in range(R):
        for j in range(C): V.append((P[i, j, 0], P[i, j, 1], P[i, j, 2]*m)); UV.append(((r[0]+2+.5+j/(C-1)*(r[2]-5))/W, (r[1]+2+.5+i/(R-1)*(r[3]-5))/H)); A.append((g['b'], g['t'][i, j], g['f'][i, j]))
    for i in range(R-1):
        for j in range(C-1):
            q = (b0+i*C+j, b0+i*C+j+1, b0+(i+1)*C+j+1, b0+(i+1)*C+j); F.append(q if (m > 0) ^ bool(fl) else q[::-1])
V = np.array(V, float); A = np.array(A, float); UV = np.array(UV)
# ---------- gallop: joints read off the eight photographs
rest = dict(h=[(1008, 212), (1046, 252), (988, 300), (1022, 332), (1050, 341)], f=[(1146, 222), (1128, 280), (1153, 337), (1168, 356), (1204, 362)])
def leg(root, angs, lens): p = [np.array(root, float)]; [p.append(p[-1]+l*np.array([math.sin(a), math.cos(a)])) for a, l in zip(angs, lens)]; return p
def meas(P): P = [np.array(p, float) for p in P]; return [math.atan2(*(b-a)) for a, b in zip(P, P[1:])], [np.linalg.norm(b-a) for a, b in zip(P, P[1:])]
RA = {k: meas(v) for k, v in rest.items()}; D = math.radians
Hh = np.array([[-12, -62, -36, -28], [2, -58, -20, -4], [44, -50, 47, 72], [66, -34, 62, 82], [70, -40, 44, 70], [42, -48, 0, 34], [6, -60, -30, -14], [-10, -66, -42, -32]], float)
Ff = np.array([[50, 78, 74, 78], [36, 50, 50, 66], [-17, 24, 38, 80], [-34, -8, 14, 70], [-40, 34, -40, -30], [-10, 74, -34, -40], [32, 98, 26, 20], [48, 92, 70, 70]], float); K = 12
def curve(T, u): n = len(T); x = u*n; i = int(math.floor(x)); f = x-i; a, b, c, d = (T[(i+j) % n] for j in (-1, 0, 1, 2)); return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
spine = np.array([0, 0, 9, 17, 19, 12, 3, 0], float)
def rot(p, c, a): s, q = math.sin(a), math.cos(a); d = p-c; return c+np.stack([d[..., 0]*q-d[..., 1]*s, d[..., 0]*s+d[..., 1]*q], -1)
def pose(u, HA=None, FA=None, sp=None):
    out = V.copy(); sp = curve(spine, u) if sp is None else sp; piv = np.array([1100, 205.]); a0 = D(-(sp-9)*1.05); st = 1.10-.0085*sp
    def back(p): w = sm((1112-p[:, 0])/90)[:, None]; q = piv+(p-piv)*np.array([st, 1]); return p*(1-w)+rot(q, piv, a0)*w
    b = A[:, 0]; hd = D(3.0*math.sin(u*2*math.pi+.4)); nk = np.array([1185, 215.]); body = np.isin(b, (BODY, TAIL)); xy = V[:, :2].copy(); q = back(xy); w = sm((xy[:, 0]-1165)/60)[:, None]; q = q*(1-w)+rot(q, nk, -hd)*w; out[body, :2] = q[body]
    h = np.isin(b, (HEAD, JAW, EAR)); out[h, :2] = rot(xy[h], nk, -hd); jw = b == JAW; out[jw, :2] = rot(out[jw, :2], rot(np.array([1244, 190.]), nk, -hd), D(3+5*math.sin(u*4*math.pi))); er = b == EAR; e0 = rot(np.array([1230, 147.]), nk, -hd); k = A[er, 1][:, None]; out[er, :2] = out[er, :2]*(1-k)+rot(out[er, :2], e0, D(-9-8*math.sin(u*2*math.pi-.8)))*k
    t = b == TAIL; tb = back(np.array([[985., 196.]]))[0]; out[t, :2] = rot(out[t, :2], tb, D(7*math.sin(u*2*math.pi-1.2)))
    for k, T, j, lag in ((HN, Hh, 'h', 0), (HF, Hh, 'h', -.075), (FN, Ff, 'f', 0), (FF, Ff, 'f', .085)):
        i = np.where(b == k)[0]; ra, rl = RA[j]; an = curve(T, (u+lag) % 1) if HA is None else (HA if j == 'h' else FA)[1 if k in (HF, FF) else 0]; root = np.array(rest[j][0], float); root = back(root[None])[0] if j == 'h' else root; P = leg(root, [D(x) for x in an], rl); R = [np.array(p, float) for p in rest[j]]; p = xy[i]; mt = A[i, 1]; jt = {'h': (0, .30, .60, .86, 1.0), 'f': (0, .36, .70, .87, 1.0)}[j]; acc = np.zeros_like(p); wt = np.zeros(len(p))
        for s in range(4): c0, c1 = jt[s], jt[s+1]; m = .075; w = sm((mt-c0+m)/(2*m)) if s else np.ones(len(p)); w = w*(1-sm((mt-c1+.075)/.15)) if s < 3 else w; acc += (P[s]+rot(p-R[s], np.zeros(2), -(D(an[s])-ra[s])))*w[:, None]; wt += w
        out[i, :2] = acc/wt[:, None]; g = (1-sm(mt/(.34 if j == 'h' else .2)))[:, None]; stay = back(p) if j == 'h' else p; out[i, :2] = out[i, :2]*(1-g*.75)+stay*g*.75
    return out
P = [pose(i/K) for i in range(K)]; low = np.array([p[:, 1].max() for p in P]); air = np.array([14*max(0, math.cos((i/K+.045)*2*math.pi))**1.5 for i in range(K)]); up_ = low-365+air; up_ = .5*up_+.25*np.roll(up_, 1)+.25*np.roll(up_, -1); P = [p-np.array([0, u, 0]) for p, u in zip(P, up_)]
fly = pose(0, HA=[[-20, -74, -48, -40], [-12, -66, -40, -30]], FA=[[62, 92, 84, 80], [52, 84, 70, 74]], sp=0); fly[:, 1] -= fly[:, 1].max()-365; P.append(fly); P = np.array(P); print('dog', len(V), 'points', len(F), 'faces')
for n, p in [('dog', None)]+[(f'dog{i}', P[i]) for i in (0, 3, 6, 9)]: np.savez(f'{OUT}/{n}.npz', v=P[0] if p is None else p, **({'P': P} if p is None else {}), uv=UV*W, a=A, f=np.array(F), S=1.6/477*1.4, o=np.array([1125, 365]))
