# 写真の輪郭 (上のふち, 下のふち, 厚み) を順に並べて立体にし、写真をそのまま貼る。左右どちらからも写真が見える。
import numpy as np
def cr(P, m):                                             # Catmull-Rom through the stations, evenly spaced
    P = np.asarray(P, float); n = len(P); Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); t = np.linspace(0, n-1, (n-1)*24+1); i = np.minimum(t.astype(int), n-2); f = (t-i)[:, None]; a, b, c, d = Q[i], Q[i+1], Q[i+2], Q[i+3]
    R = .5*((2*b) + (c-a)*f + (2*a-5*b+4*c-d)*f*f + (3*b-a-3*c+d)*f**3)
    mid = np.c_[(R[:, 0]+R[:, 2])/2, (R[:, 1]+R[:, 3])/2, R[:, 5]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1)+1e-6)]; u = np.linspace(0, s[-1], m); k = np.array([np.interp(u, s, R[:, j]) for j in range(R.shape[1])]).T
    return k, np.interp(u, s, t)/(n-1)
class Mesh:
    def __init__(s): s.v = []; s.f = []; s.uv = []; s.a = []; s.n = 0
    def tube(s, st, rings, seg, attr=lambda t, ph: (0, 0, 0), sq=2.1, cap=(1, 1), src=None, uvk=.93, shift=(0, 0), mirror=1, mod=None):
        """st: (topx, topy, botx, boty, halfwidth, lateral). lateral < 0 is the side the camera stood on"""
        st = [list(q)+[0]*(6-len(q)) for q in st]; K, T = cr(st, rings); U = cr([list(q)+[0]*(6-len(q)) for q in src], rings)[0] if src else K; base = s.n; ph = np.arange(seg)/seg*2*np.pi
        c = np.sign(np.cos(ph))*np.abs(np.cos(ph))**(2/sq); q = np.sign(np.sin(ph))*np.abs(np.sin(ph))**(2/sq); w = .45*q + .55*np.arcsin(np.clip(q, -1, 1))/(np.pi/2)
        def ring(k, u, t, sc=1, along=None):
            mx, my, hx, hy = (k[0]+k[2])/2, (k[1]+k[3])/2, (k[0]-k[2])/2*sc, (k[1]-k[3])/2*sc; ux, uy, gx, gy = (u[0]+u[2])/2, (u[1]+u[3])/2, (u[0]-u[2])/2*sc*uvk, (u[1]-u[3])/2*sc*uvk
            for j in range(seg):
                p = [mx+hx*q[j]+shift[0], my+hy*q[j]+shift[1], (k[5]+c[j]*k[4]*sc)*mirror]
                if along is not None: p[0] += along[0]; p[1] += along[1]
                if mod: p = mod(p, t, ph[j])
                s.v.append(p); s.uv.append((ux+gx*w[j], uy+gy*w[j])); s.a.append(attr(t, ph[j])); s.n += 1
        def end(i, sg):
            a, b = K[i], K[i-sg] if 0 <= i-sg < rings else K[i]; d = np.array([(a[0]+a[2])/2-(b[0]+b[2])/2, (a[1]+a[3])/2-(b[1]+b[3])/2]); l = np.linalg.norm(d)+1e-9; r = min(np.hypot(a[0]-a[2], a[1]-a[3])/2, a[4])*cap[0 if i == 0 else 1]*.8; return d/l*r
        rs = []
        def put(*a, **k): rs.append(s.n); ring(*a, **k)
        if cap[0]:
            e = end(0, -1)
            for th in (1.35, .95, .5): put(K[0], U[0], 0, np.cos(th), e*np.sin(th))
        for i in range(rings): put(K[i], U[i], T[i])
        if cap[1]:
            e = end(rings-1, 1)
            for th in (.5, .95, 1.35): put(K[-1], U[-1], 1, np.cos(th), e*np.sin(th))
        for a, b in zip(rs, rs[1:]):
            for j in range(seg):
                g = (a+j, a+(j+1) % seg, b+(j+1) % seg, b+j); s.f.append(g if mirror > 0 else g[::-1])
        if cap[0]: g = tuple(rs[0]+j for j in range(seg)); s.f.append(g[::-1] if mirror > 0 else g)
        if cap[1]: g = tuple(rs[-1]+j for j in range(seg)); s.f.append(g if mirror > 0 else g[::-1])
        return base, s.n
    def sheet(s, P, UV, attr, two=False):                 # a flat patch, grid of points
        P = np.asarray(P, float); h, w = P.shape[:2]; b = s.n
        for i in range(h):
            for j in range(w): s.v.append(list(P[i, j])); s.uv.append(tuple(UV[i][j])); s.a.append(attr(i/(h-1), j/(w-1))); s.n += 1
        for i in range(h-1):
            for j in range(w-1): s.f.append((b+i*w+j, b+i*w+j+1, b+(i+1)*w+j+1, b+(i+1)*w+j))
        return b, s.n
