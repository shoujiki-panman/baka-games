// 当たり判定・見通し・道さがし。形は「バルーン」「箱」「柱」の3種類
export const solids = [];
let G = null,
  CS = 4,
  gx = 0,
  gz = 0,
  ox = 0,
  oz = 0; // 広域の格子（近くの物だけ調べるため）
let nav = null,
  NC = 0.6,
  nw = 0,
  nh = 0,
  nx0 = 0,
  nz0 = 0; // 歩ける場所の格子
const edge = (t, k) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), k)), 1 / k);
export const box = (x0, y0, z0, x1, y1, z1) => ({ k: 'box', x0, y0, z0, x1, y1, z1 });
// 屋根の上面の高さ。絵と同じ式
export function surf(s, x, z) {
  const dx = Math.abs(x - s.x),
    dz = Math.abs(z - s.z),
    t = Math.min(1, Math.max(dz / s.b, Math.max(0, dx - s.rl) / (s.a - s.rl)));
  return s.e + (s.y1 - s.e) * Math.pow(1 - t, 1.3);
}
let YM = false;
export const ymode = (v) => {
    YM = v;
  },
  STEP = 0.42; // 高さのある会場では、低い段は乗り越え、足より下の物にはぶつからない
export function ground(x, z, y) {
  let h = 0;
  for (const s of at(x, z)) {
    if (x < s.x0 - 0.1 || x > s.x1 + 0.1 || z < s.z0 - 0.1 || z > s.z1 + 0.1) continue;
    let t;
    if (s.k === 'roof') t = surf(s, x, z);
    else if (s.k === 'box') t = s.y1;
    else if (s.k === 'cyl') {
      if (Math.hypot(x - s.x, z - s.z) > s.r + 0.12) continue;
      t = s.y1;
    } else continue;
    if (t <= y + STEP && t > h) h = t;
  }
  return h;
}
// すぐ上にある屋根。軒をつかんで上がるのに使う
export function roofUp(x, z, y, d) {
  for (const s of at(x, z))
    if (s.k === 'roof' && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) {
      const t = surf(s, x, z);
      if (t > y && t < y + d) return t;
    }
  return 0;
}
export const cyl = (x, z, r, h) => ({ k: 'cyl', x, z, r, h, x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: 0, y1: h });
export function build(FX, FZ, cell) {
  ox = -FX - 4;
  oz = -FZ - 4;
  gx = Math.ceil((FX * 2 + 8) / CS);
  gz = Math.ceil((FZ * 2 + 8) / CS);
  G = Array.from({ length: gx * gz }, () => []);
  solids.forEach((s, i) => {
    s.id = i;
    const a = Math.max(0, Math.floor((s.x0 - ox - 0.6) / CS)),
      b = Math.min(gx - 1, Math.floor((s.x1 - ox + 0.6) / CS)),
      c = Math.max(0, Math.floor((s.z0 - oz - 0.6) / CS)),
      d = Math.min(gz - 1, Math.floor((s.z1 - oz + 0.6) / CS));
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) G[z * gx + x].push(s);
  });
  NC = cell;
  nx0 = -FX - 0.9;
  nz0 = -FZ + 0.4;
  nw = Math.floor((FX * 2 + 1.8) / NC);
  nh = Math.floor((FZ * 2 - 0.8) / NC);
  nav = new Uint8Array(nw * nh);
  for (let j = 0; j < nh; j++)
    for (let i = 0; i < nw; i++) {
      const x = nx0 + (i + 0.5) * NC,
        z = nz0 + (j + 0.5) * NC;
      nav[j * nw + i] = free(x, z, 0.37) ? 1 : 0;
    }
}
const at = (x, z) => {
  const i = Math.floor((x - ox) / CS),
    j = Math.floor((z - oz) / CS);
  return i < 0 || j < 0 || i >= gx || j >= gz ? [] : G[j * gx + i];
};
export const nearby = at;
export function inside(s, x, y, z) {
  if (y < s.y0 || y > s.y1 || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return false;
  if (s.k === 'box') return true;
  if (s.k === 'roof') {
    const t = surf(s, x, z);
    return y <= t && y > t - 0.22;
  }
  if (s.k === 'cyl') {
    const a = x - s.x,
      b = z - s.z;
    return a * a + b * b < s.r * s.r;
  }
  const dx = Math.abs(x - s.x),
    dz = Math.abs(z - s.z),
    p = s.p;
  if (s.ty === 'beam') {
    const r = Math.max(0.01, edge(0.5 + dx / (2 * s.a), p.k));
    return Math.pow(Math.abs(y - s.h / 2) / ((s.h / 2) * r), p.n) + Math.pow(dz / (s.b * r), p.n) < 1;
  }
  const t = y / s.h,
    q = p.s(t) * edge(t, p.k);
  return q > 0.02 && Math.pow(dx / (s.a * q), p.n) + Math.pow(dz / (s.b * q), p.n) < 1;
}
export function hitAt(x, y, z) {
  const L = at(x, z);
  for (let i = 0; i < L.length; i++) if (inside(L[i], x, y, z)) return L[i];
  return null;
}
export function blocked(ax, ay, az, bx, by, bz) {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    L = Math.hypot(dx, dy, dz),
    n = Math.ceil(L / 0.15);
  for (let i = 1; i < n; i++) {
    const t = i / n,
      h = hitAt(ax + dx * t, ay + dy * t, az + dz * t);
    if (h) return h;
  }
  return null;
}
export function normal(s, x, y, z, v) {
  // ぶつかった面の向き
  if (s.k === 'box') {
    const d = [x - s.x0, s.x1 - x, y - s.y0, s.y1 - y, z - s.z0, s.z1 - z];
    let m = 0;
    for (let i = 1; i < 6; i++) if (d[i] < d[m]) m = i;
    return v.set(m === 0 ? -1 : m === 1 ? 1 : 0, m === 2 ? -1 : m === 3 ? 1 : 0, m === 4 ? -1 : m === 5 ? 1 : 0);
  }
  if (s.k === 'roof') {
    const e = 0.1;
    return v.set(surf(s, x - e, z) - surf(s, x + e, z), 2 * e, surf(s, x, z - e) - surf(s, x, z + e)).normalize();
  }
  if (s.k === 'cyl') return v.set(x - s.x, 0, z - s.z).normalize();
  const e = 0.06,
    p = s.p,
    f = (x, y, z) => {
      const t = Math.max(0.001, Math.min(0.999, y / s.h));
      if (s.ty === 'beam')
        return Math.pow(Math.abs(y - s.h / 2) / (s.h / 2), p.n) + Math.pow(Math.abs(z - s.z) / s.b, p.n) + Math.pow(Math.abs(x - s.x) / s.a, 9);
      const q = Math.max(0.05, p.s(t) * edge(t, p.k));
      return Math.pow(Math.abs(x - s.x) / (s.a * q), p.n) + Math.pow(Math.abs(z - s.z) / (s.b * q), p.n);
    };
  return v.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
}
const LOW = 1.75; // これより上にある物（まぐさ・屋根）は歩くのを邪魔しない
export function push(p, r, FX, FZ) {
  const Y = YM ? p.y || 0 : 0;
  let hit = null;
  for (const s of at(p.x, p.z)) {
    if (s.y0 > Y + LOW || (YM && (s.pl || s.y1 <= Y + STEP))) continue;
    if (s.k === 'box') {
      const cx = Math.max(s.x0, Math.min(s.x1, p.x)),
        cz = Math.max(s.z0, Math.min(s.z1, p.z)),
        dx = p.x - cx,
        dz = p.z - cz,
        d = dx * dx + dz * dz;
      if (d >= r * r) continue;
      hit = s;
      if (d > 1e-8) {
        const l = Math.sqrt(d);
        p.x = cx + (dx / l) * r;
        p.z = cz + (dz / l) * r;
      } else {
        const a = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z];
        let m = 0;
        for (let i = 1; i < 4; i++) if (a[i] < a[m]) m = i;
        if (m === 0) p.x = s.x0 - r;
        else if (m === 1) p.x = s.x1 + r;
        else if (m === 2) p.z = s.z0 - r;
        else p.z = s.z1 + r;
      }
      continue;
    }
    if (s.k === 'cyl') {
      const dx = p.x - s.x,
        dz = p.z - s.z,
        l = Math.hypot(dx, dz) || 0.01,
        R = s.r + r;
      if (l < R) {
        hit = s;
        p.x = s.x + (dx / l) * R;
        p.z = s.z + (dz / l) * R;
      }
      continue;
    }
    const dx = p.x - s.x,
      dz = p.z - s.z,
      A = s.a + r,
      B = s.b + r;
    if (Math.abs(dx) >= A || Math.abs(dz) >= B) continue;
    const n = s.ty === 'beam' ? 8 : Math.max(2, s.p.n),
      f = Math.pow(Math.pow(Math.abs(dx) / A, n) + Math.pow(Math.abs(dz) / B, n), 1 / n);
    if (f >= 1) continue;
    hit = s;
    if (n > 3.5) {
      if (A - Math.abs(dx) < B - Math.abs(dz)) p.x = s.x + Math.sign(dx || 1) * A * 0.999;
      else p.z = s.z + Math.sign(dz || 1) * B * 0.999;
    } else {
      const q = 1 / Math.max(f, 0.05);
      p.x = s.x + dx * q;
      p.z = s.z + dz * q;
    }
  }
  p.x = Math.max(-FX - 0.8, Math.min(FX + 0.8, p.x));
  p.z = Math.max(-FZ + 0.4, Math.min(FZ - 0.4, p.z));
  return hit;
}
export function free(x, z, r) {
  const p = { x, z };
  for (const s of at(x, z)) {
    if (s.y0 > LOW || (YM && (s.pl || s.y1 <= STEP))) continue;
    const q = { x, z };
    if (s.k === 'box') {
      const dx = x - Math.max(s.x0, Math.min(s.x1, x)),
        dz = z - Math.max(s.z0, Math.min(s.z1, z));
      if (dx * dx + dz * dz < r * r) return false;
    } else if (s.k === 'cyl') {
      if (Math.hypot(x - s.x, z - s.z) < s.r + r) return false;
    } else {
      const n = s.ty === 'beam' ? 8 : Math.max(2, s.p.n);
      if (Math.pow(Math.abs(x - s.x) / (s.a + r), n) + Math.pow(Math.abs(z - s.z) / (s.b + r), n) < 1) return false;
    }
  }
  return true;
}
/* ---------- 道さがし（A*） ---------- */
let gS,
  fr,
  st,
  run = 0,
  LK = new Map();
// 乗り越えられる低い壁・窓：足元が空いていて、向こう側にも立てる物だけ
export const low = (s, y) => s.k === 'box' && !s.tree && !s.pl && s.y0 < y + 0.3 && s.y1 - y > STEP && s.y1 - y < 1.45;
export function over(s, x, z, ax, y) {
  const R = 0.42,
    t = ax === 'x' ? s.x1 - s.x0 : s.z1 - s.z0;
  if (t > 1.7) return null;
  const top = s.y1 + 0.25,
    c = ax === 'x' ? (s.x0 + s.x1) / 2 : (s.z0 + s.z1) / 2;
  for (const h of [top, top + 0.6]) if (ax === 'x' ? hitAt(c, h, z) : hitAt(x, h, c)) return null;
  const sd = ax === 'x' ? Math.sign(x - c) || 1 : Math.sign(z - c) || 1,
    q = ax === 'x' ? { x: c - sd * (t / 2 + R), z } : { x, z: c - sd * (t / 2 + R) };
  for (const h of [y + 0.6, y + 1.2]) if (hitAt(q.x, h, q.z)) return null;
  return free(q.x, q.z, 0.34) ? q : null;
}
export function links() {
  LK = new Map();
  if (!YM) return 0;
  let n = 0;
  for (const s of solids) {
    if (!low(s, 0) || s.y0 > 0.3) continue;
    for (const ax of ['x', 'z']) {
      const T = ax === 'x' ? s.x1 - s.x0 : s.z1 - s.z0,
        a = ax === 'x' ? s.z0 : s.x0,
        b = ax === 'x' ? s.z1 : s.x1;
      if (T > 1.7 || b - a < 1) continue;
      for (let v = a + 0.5; v <= b - 0.45; v += 0.55) {
        const c = ax === 'x' ? (s.x0 + s.x1) / 2 : (s.z0 + s.z1) / 2,
          A = ax === 'x' ? { x: c - T / 2 - 0.42, z: v } : { x: v, z: c - T / 2 - 0.42 },
          B = ax === 'x' ? { x: c + T / 2 + 0.42, z: v } : { x: v, z: c + T / 2 + 0.42 };
        if (!free(A.x, A.z, 0.34) || !free(B.x, B.z, 0.34) || !over(s, A.x, A.z, ax, 0)) continue;
        const i = near(A.x, A.z),
          j = near(B.x, B.z);
        if (!i || !j) continue;
        const p = i[1] * nw + i[0],
          q = j[1] * nw + j[0];
        if (p === q) continue;
        const add = (p, q, to, fr) => {
          const L = LK.get(p) || [];
          if (!L.some((o) => o.q === q)) {
            L.push({ q, to, fr });
            LK.set(p, L);
            n++;
          }
        };
        add(p, q, B, A);
        add(q, p, A, B);
      }
    }
  }
  return n;
}
const ci = (x, z) => [Math.max(0, Math.min(nw - 1, Math.floor((x - nx0) / NC))), Math.max(0, Math.min(nh - 1, Math.floor((z - nz0) / NC)))];
function open(i, j) {
  if (nav[j * nw + i]) return [i, j];
  for (let r = 1; r < 5; r++)
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        const x = i + a,
          y = j + b;
        if (x >= 0 && y >= 0 && x < nw && y < nh && nav[y * nw + x]) return [x, y];
      }
  return null;
}
// 壁の向こう側のマスを選ばないよう、まっすぐ行ける一番近いマスを選ぶ
function near(x, z) {
  const [i, j] = ci(x, z);
  if (nav[j * nw + i]) return [i, j];
  let o = null,
    bd = 1e9;
  for (let b = -3; b < 4; b++)
    for (let a = -3; a < 4; a++) {
      const X = i + a,
        Y = j + b;
      if (X < 0 || Y < 0 || X >= nw || Y >= nh || !nav[Y * nw + X]) continue;
      const cx = nx0 + (X + 0.5) * NC,
        cz = nz0 + (Y + 0.5) * NC,
        d = Math.hypot(cx - x, cz - z);
      if (d < bd && !blocked(x, 0.6, z, cx, 0.6, cz)) {
        bd = d;
        o = [X, Y];
      }
    }
  return o || open(i, j);
}
const clear = (x0, z0, x1, z1) => {
  const D = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(D / (NC * 0.5));
  for (let i = 0; i <= n; i++) {
    const t = n ? i / n : 0,
      [a, b] = ci(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
    if (!nav[b * nw + a]) return false;
  }
  return true;
};
export const straight = clear;
export function path(x0, z0, x1, z1, jp) {
  if (clear(x0, z0, x1, z1)) return [{ x: x1, z: z1 }];
  const N = nw * nh;
  if (!gS || gS.length !== N) {
    gS = new Float32Array(N);
    fr = new Int32Array(N);
    st = new Int32Array(N);
    run = 0;
  }
  const s = near(x0, z0),
    e = near(x1, z1);
  if (!s || !e) return null;
  run++;
  const S = s[1] * nw + s[0],
    E = e[1] * nw + e[0],
    H = [],
    F = [];
  const pu = (n, f) => {
    let i = H.length;
    H.push(n);
    F.push(f);
    while (i) {
      const p = (i - 1) >> 1;
      if (F[p] <= f) break;
      H[i] = H[p];
      F[i] = F[p];
      i = p;
    }
    H[i] = n;
    F[i] = f;
  };
  const po = () => {
    const r = H[0],
      n = H.pop(),
      f = F.pop();
    if (H.length) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= H.length) break;
        if (c + 1 < H.length && F[c + 1] < F[c]) c++;
        if (F[c] >= f) break;
        H[i] = H[c];
        F[i] = F[c];
        i = c;
      }
      H[i] = n;
      F[i] = f;
    }
    return r;
  };
  const h = (n) => Math.hypot((n % nw) - e[0], ((n / nw) | 0) - e[1]);
  gS[S] = 0;
  st[S] = run;
  fr[S] = -1;
  pu(S, h(S));
  let ok = false,
    it = 0;
  while (H.length && it++ < N) {
    const n = po();
    if (n === E) {
      ok = true;
      break;
    }
    const x = n % nw,
      y = (n / nw) | 0;
    for (let b = -1; b < 2; b++)
      for (let a = -1; a < 2; a++) {
        if (!a && !b) continue;
        const X = x + a,
          Y = y + b;
        if (X < 0 || Y < 0 || X >= nw || Y >= nh) continue;
        const m = Y * nw + X;
        if (!nav[m] || (a && b && (!nav[y * nw + X] || !nav[Y * nw + x]))) continue;
        const g = gS[n] + (a && b ? 1.414 : 1);
        if (st[m] === run && gS[m] <= g) continue;
        st[m] = run;
        gS[m] = g;
        fr[m] = n;
        pu(m, g + h(m));
      }
    if (jp) {
      const L = LK.get(n);
      if (L)
        for (const { q: m } of L) {
          const g = gS[n] + 5;
          if (st[m] === run && gS[m] <= g) continue;
          st[m] = run;
          gS[m] = g;
          fr[m] = n;
          pu(m, g + h(m));
        }
    }
  }
  if (!ok) return null;
  const R = [];
  for (let n = E; n >= 0; n = fr[n]) {
    R.push({ x: nx0 + ((n % nw) + 0.5) * NC, z: nz0 + (((n / nw) | 0) + 0.5) * NC });
    const f = fr[n],
      l = jp && f >= 0 && LK.get(f)?.find((o) => o.q === n);
    if (l && (Math.abs((n % nw) - (f % nw)) > 1 || Math.abs(((n / nw) | 0) - ((f / nw) | 0)) > 1 || 1)) {
      R.push({ ...l.to, v: 1 }, { ...l.fr, v: 2 });
    }
  }
  R.reverse();
  R.push({ x: x1, z: z1 });
  const o = [];
  let i = 0;
  while (i < R.length - 1) {
    let j = Math.min(R.length - 1, i + 40);
    while (j > i + 1 && !clear(R[i].x, R[i].z, R[j].x, R[j].z)) j--;
    if (jp)
      for (let k = i + 1; k < j; k++)
        if (R[k].v) {
          j = k;
          break;
        }
    o.push(R[j]);
    i = j;
  }
  return o;
}
/* ---------- 隠れ場所：物の陰を自動で見つける ---------- */
export function findSpots(FX, FZ) {
  const out = [];
  const add = (s, f, lat, only, side, over, c) => {
    const fx = [1, 0, -1, 0][f],
      fz = [0, 1, 0, -1][f],
      rx = -fz,
      rz = fx,
      X = (s.x0 + s.x1) / 2,
      Z = (s.z0 + s.z1) / 2,
      E = fx ? (s.x1 - s.x0) / 2 : (s.z1 - s.z0) / 2;
    const x = X - fx * (E + 0.43) + rx * lat,
      z = Z - fz * (E + 0.43) + rz * lat;
    if (Math.abs(x) > FX || Math.abs(z) > FZ - 0.6 || !free(x, z, 0.35)) return;
    if (!blocked(x, over ? 0.6 : 1, z, x + fx * 2.2, over ? 0.6 : 1, z + fz * 2.2) && s.k === 'box') return;
    const pk = [];
    for (const d of over ? [0] : only ? [only] : [1, -1]) {
      const a = x + rx * d * side,
        b = z + rz * d * side;
      if (!over && !free(a, b, 0.3)) continue;
      if (blocked(a, over ? 1.12 : 1.25, b, a + fx * 5, 1.25, b + fz * 5)) continue;
      pk.push(d);
    }
    if (!pk.length) return;
    out.push({ x, z, fx, fz, rx, rz, side, over, c, only: pk.length === 1 && !over ? pk[0] : 0, s });
  };
  for (const s of solids) {
    if (s.y0 > 0.3 || s.y1 < 0.75 || s.pl) continue;
    const h = s.y1;
    for (let f = 0; f < 4; f++) {
      const fx = f % 2 === 0,
        E = fx ? (s.x1 - s.x0) / 2 : (s.z1 - s.z0) / 2,
        W = fx ? (s.z1 - s.z0) / 2 : (s.x1 - s.x0) / 2;
      if (E > 9 || W < 0.2) continue;
      const c = h < 1 ? 1.75 : h < 1.25 ? 1.5 : h < 1.62 ? 1 : 0.45;
      if (h < 1.2) {
        for (let l = -W + 0.5; l <= W - 0.4; l += 2.4) add(s, f, W < 0.9 ? 0 : l, 0, 0, true, c);
        if (W < 0.9) add(s, f, 0, 0, 0, true, c);
      } else if (W <= 1.75) add(s, f, 0, 0, W + 0.28, false, c);
      else {
        add(s, f, W - 0.4, 1, 0.72, false, c);
        add(s, f, -W + 0.4, -1, 0.72, false, c);
      }
    }
  }
  // 近すぎる重複をまとめる
  const u = [];
  for (const q of out) if (!u.some((o) => o.fx === q.fx && o.fz === q.fz && Math.hypot(o.x - q.x, o.z - q.z) < 0.7)) u.push(q);
  return u;
}
export const navInfo = () => ({ nw, nh, NC, nx0, nz0, nav });

// 真ん中から歩いて行ける場所だけを残す
export function reach(L) {
  const seen = new Uint8Array(nw * nh),
    c = open(...ci(0, 0)),
    q = [c[1] * nw + c[0]];
  seen[q[0]] = 1;
  while (q.length) {
    const n = q.pop(),
      x = n % nw,
      y = (n / nw) | 0;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const X = x + a,
        Y = y + b,
        m = Y * nw + X;
      if (X < 0 || Y < 0 || X >= nw || Y >= nh || seen[m] || !nav[m]) continue;
      seen[m] = 1;
      q.push(m);
    }
  }
  return L.filter((p) => {
    const o = open(...ci(p.x, p.z));
    return o && seen[o[1] * nw + o[0]] && Math.hypot(nx0 + (o[0] + 0.5) * NC - p.x, nz0 + (o[1] + 0.5) * NC - p.z) < 1.1;
  });
}
