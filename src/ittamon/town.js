// 広い町：商店街・校庭・無人駅・杉林。左右は同じ配置で公平にしてある
import * as T from 'three';
import { solids, box, cyl } from './solid.js';
import { outer, homes } from './outer.js';
const R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const D = '"Dela Gothic One",sans-serif';
const SHOPS = [
  ['喫茶 もや', '#5a2b20', '#f3e3c2'],
  ['理容 カミシモ', '#e9e6da', '#1f5fa8'],
  ['電器のミライ堂', '#d8a80c', '#8c1410'],
  ['酒 たぬきや', '#21402c', '#f2e8cf'],
  ['ナオル薬局', '#eef0ea', '#157a4c'],
  ['駄菓子 ひとつぶ', '#c4391f', '#fff3d6'],
  ['豆腐 しろ', '#e8ecec', '#26455e'],
  ['写真 ハイ堂', '#20262b', '#ffce3a'],
  ['文具 けしごむ', '#2b5fa0', '#fff'],
  ['金物 トンカン', '#7b1d18', '#f4e6c8'],
  ['手芸 いとや', '#8a4a7c', '#fff'],
  ['そば 一枚', '#1d2f4a', '#f0e4c8'],
  ['米 ふくら', '#b98d3a', '#2a1a08'],
  ['時計 チクタク', '#2c2f33', '#e8d9a8'],
  ['花 さくや', '#3b6b47', '#ffe1ea'],
  ['本 よみち', '#4a3423', '#f2dfb0'],
];
export function plan(big) {
  // 当たり判定に使う配置（絵と同じ数字を使う）
  const B = [];
  let n = 0;
  for (const s of [1, -1])
    for (const [x, w] of [
      [8.6, 9],
      [21.2, 9.4],
      [34.6, 9.6],
      [48, 9.4],
    ]) {
      B.push({ x: x * s, z: -36.3, w, d: 7.6, f: 1, n: n++, st: n % 3 }, { x: x * s, z: -19.8, w, d: 7.2, f: -1, n: n++, st: (n + 1) % 3 });
    }
  for (const s of [1, -1]) B.push({ x: 42 * s, z: 3.4, w: 10.5, d: 7.4, f: -1, n: -1, st: 0, home: 1 });
  if (big) for (const [x, z, f] of homes) B.push({ x, z, w: 10.5, d: 7.6, f, n: -1, st: Math.abs(x) % 2, home: 1 });
  return B;
}
export function buildTown(root, q, tex, big) {
  const mats = {},
    acc = {};
  const M = (k, o) => {
    mats[k] = new T.MeshStandardMaterial({ vertexColors: true, ...o });
    acc[k] = { p: [], n: [], u: [], c: [] };
  };
  /* ---- 表面の絵 ---- */
  const dirt = (g, w, h, n, a = 0.12) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${R() < 0.75 ? '52,40,24' : '255,250,235'},${R(a)})`;
      g.beginPath();
      g.ellipse(R(w), R(h), R(3, 50), R(2, 26), R(3), 0, 7);
      g.fill();
    }
  };
  const T2 = (w, h, f, rep = true) => {
    const [c, g] = cv(w, h);
    f(g, w, h);
    const t = tex(c);
    if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };
  const wood = T2(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      const b = R(26, 44);
      g.fillStyle = `rgb(${b + 18},${b + 8},${b})`;
      g.fillRect(i * 64, 0, 64, h);
      for (let k = 0; k < 46; k++) {
        g.strokeStyle = `rgba(${R() < 0.5 ? '0,0,0' : '150,120,90'},${R(0.2)})`;
        g.lineWidth = R(0.5, 2);
        const x = i * 64 + R(64);
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + R(-6, 6), h * 0.3, x + R(-6, 6), h * 0.7, x, h);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,.6)';
      g.fillRect(i * 64, 0, 3, h);
    }
    dirt(g, w, h, 60);
  });
  const plas = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#cfc6b0';
    g.fillRect(0, 0, w, h);
    dirt(g, w, h, 260, 0.1);
    for (let i = 0; i < 7; i++) {
      let x = R(w),
        y = R(h);
      g.strokeStyle = 'rgba(60,50,36,.45)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        x += R(-22, 22);
        y += R(4, 26);
        g.lineTo(x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 30; i++) {
      const x = R(w),
        q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, `rgba(56,46,30,${R(0.22)})`);
      q.addColorStop(1, 'rgba(56,46,30,0)');
      g.fillStyle = q;
      g.fillRect(x, 0, R(2, 14), h);
    }
  });
  const tin = T2(512, 512, (g, w, h) => {
    for (let x = 0; x < w; x++) {
      const s = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 2 * 16),
        b = 74 + s * 66;
      g.fillStyle = `rgb(${b * 0.86},${b * 0.98},${b * 1.0})`;
      g.fillRect(x, 0, 1, h);
    }
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${(120 + R(40)) | 0},${(58 + R(22)) | 0},26,${R(0.4)})`;
      g.beginPath();
      g.ellipse(R(w), R(h), R(3, 26), R(6, 60), 0, 0, 7);
      g.fill();
    }
  });
  const tile = T2(512, 512, (g, w, h) => {
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 64,
          y = j * 64,
          b = R(44, 62),
          q = g.createLinearGradient(x, 0, x + 64, 0);
        q.addColorStop(0, `rgb(${b * 0.5},${b * 0.52},${b * 0.56})`);
        q.addColorStop(0.35, `rgb(${b * 1.5},${b * 1.55},${b * 1.65})`);
        q.addColorStop(1, `rgb(${b * 0.6},${b * 0.62},${b * 0.66})`);
        g.fillStyle = q;
        g.fillRect(x, y, 64, 64);
        g.fillStyle = 'rgba(0,0,0,.55)';
        g.fillRect(x, y + 58, 64, 6);
      }
    dirt(g, w, h, 50);
  });
  const asp = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#5a5852';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const b = R(50, 150) | 0;
      g.fillStyle = `rgba(${b},${b},${(b * 0.95) | 0},.5)`;
      g.fillRect(R(w), R(h), R(1, 2.4), R(1, 2.4));
    }
    dirt(g, w, h, 70, 0.1);
    for (let i = 0; i < 5; i++) {
      let x = R(w),
        y = R(h);
      g.strokeStyle = 'rgba(20,18,14,.7)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 12; k++) {
        x += R(-30, 30);
        y += R(-30, 30);
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
  const grav = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#4c463c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const b = R(60, 150) | 0;
      g.fillStyle = `rgb(${b},${(b * 0.94) | 0},${(b * 0.84) | 0})`;
      g.beginPath();
      g.ellipse(R(w), R(h), R(2, 6), R(2, 4.5), R(3), 0, 7);
      g.fill();
    }
  });
  const conc = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#a09a8c';
    g.fillRect(0, 0, w, h);
    dirt(g, w, h, 240, 0.12);
    g.fillStyle = 'rgba(30,26,18,.5)';
    g.fillRect(0, 0, w, 3);
    g.fillRect(0, 0, 3, h);
  });
  const flo = T2(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      const b = R(62, 86);
      g.fillStyle = `rgb(${b * 1.25},${b * 0.9},${b * 0.6})`;
      g.fillRect(0, i * 64, w, 64);
      g.fillStyle = 'rgba(0,0,0,.45)';
      g.fillRect(0, i * 64, w, 2);
    }
    dirt(g, w, h, 120, 0.16);
  });
  M('wood', { map: wood, roughness: 0.85 });
  M('plas', { map: plas, roughness: 0.92 });
  M('tin', { map: tin, roughness: 0.55, metalness: 0.35 });
  M('tile', { map: tile, roughness: 0.5, side: T.DoubleSide });
  M('asp', { map: asp, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 });
  M('grav', { map: grav, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  M('conc', { map: conc, roughness: 0.92 });
  M('flo', { map: flo, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -3 });
  M('pl', { roughness: 0.6 });
  M('met', { roughness: 0.4, metalness: 0.6 });
  /* ---- 部品 ---- */
  const quad = (k, a, b, c, d, n, u, col) => {
    const A = acc[k];
    for (const [i, w] of [
      [a, 0],
      [b, 1],
      [c, 2],
      [a, 0],
      [c, 2],
      [d, 3],
    ]) {
      A.p.push(...i);
      A.n.push(...n);
      A.u.push(...u[w]);
      A.c.push(...col);
    }
  };
  // 箱。uは模様1枚ぶんの長さ(m)。inは「建物の中心」。中向きの面は暗くする
  const bx = (k, x0, y0, z0, x1, y1, z1, o = {}) => {
    const S = o.u || 2,
      c = o.c || [1, 1, 1],
      ic = o.in,
      mul = (m) => c.map((v) => v * m),
      low = (v) => v;
    const sh = (nx, nz) => {
      if (!ic) return 1;
      const mx = (x0 + x1) / 2,
        mz = (z0 + z1) / 2;
      return nx * (ic[0] - mx) > 0.5 || nz * (ic[1] - mz) > 0.5 ? 0.42 : 1;
    };
    const F = (a, b, c2, d, n, uv, m) => quad(k, a, b, c2, d, n, uv, mul(m));
    const V = (p, q2) => [p / S, q2 / S];
    F([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [V(x0, y0), V(x1, y0), V(x1, y1), V(x0, y1)], sh(0, 1));
    F([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [V(-x1, y0), V(-x0, y0), V(-x0, y1), V(-x1, y1)], sh(0, -1));
    F([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [V(-z1, y0), V(-z0, y0), V(-z0, y1), V(-z1, y1)], sh(1, 0));
    F([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [V(z0, y0), V(z1, y0), V(z1, y1), V(z0, y1)], sh(-1, 0));
    F([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [V(x0, -z1), V(x1, -z1), V(x1, -z0), V(x0, -z0)], ic ? 0.6 : 1);
    if (y0 > 0.3) F([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [V(x0, z0), V(x1, z0), V(x1, z1), V(x0, z1)], ic ? 0.35 : 0.5);
    if (!o.ghost) solids.push(box(x0, y0, z0, x1, y1, z1));
  };
  // 穴のあいた壁。ax='x'なら x 方向にのびる
  const wall = (k, ax, at, a, b, h, ops, ic, c) => {
    const t = 0.11,
      put = (p, q2, y0, y1) => {
        if (q2 - p < 0.02 || y1 - y0 < 0.02) return;
        ax === 'x' ? bx(k, p, y0, at - t, q2, y1, at + t, { in: ic, c }) : bx(k, at - t, y0, p, at + t, y1, q2, { in: ic, c });
      };
    ops = ops.slice().sort((m, n) => m[0] - n[0]);
    let p = a;
    for (const [o0, o1, y0, y1] of ops) {
      put(p, o0, 0, h);
      put(o0, o1, 0, y0);
      put(o0, o1, y1, h);
      p = o1;
    }
    put(p, b, 0, h);
  };
  const plane = (k, x0, z0, x1, z1, y, S, c = [1, 1, 1]) =>
    quad(
      k,
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
      [0, 1, 0],
      [
        [x0 / S, -z1 / S],
        [x1 / S, -z1 / S],
        [x1 / S, -z0 / S],
        [x0 / S, -z0 / S],
      ],
      c,
    );
  const signs = [],
    straw = [],
    lg = [];
  for (const b of plan(big)) {
    const x0 = b.x - b.w / 2,
      x1 = b.x + b.w / 2,
      z0 = b.z - b.d / 2,
      z1 = b.z + b.d / 2,
      H = 2.85,
      ic = [b.x, b.z],
      k = ['plas', 'wood', 'tin'][b.st],
      F = b.f > 0 ? z1 : z0,
      K = b.f > 0 ? z0 : z1,
      m = b.x > 0 ? 1 : -1,
      col =
        b.st === 0
          ? [
              [1, 1, 1],
              [0.92, 0.86, 0.74],
              [0.8, 0.87, 0.88],
            ][(b.n + 3) % 3]
          : b.st === 1
            ? [1.35, 1.2, 1.05]
            : [1, 1, 1];
    const X = (a, c) => (m > 0 ? [b.x + a, b.x + c] : [b.x - c, b.x - a]);
    // 表：入口と大きな窓、裏：勝手口と窓、横：小窓
    wall(
      k,
      'x',
      F,
      x0,
      x1,
      H,
      [
        [...X(-3.6, -1.9), 0, 2.15],
        [...X(-0.7, 2.9), 0.98, 2.05],
      ],
      ic,
      col,
    );
    wall(
      k,
      'x',
      K,
      x0,
      x1,
      H,
      [
        [...X(1.7, 3.3), 0, 2.15],
        [...X(-3.1, -0.9), 0.98, 1.95],
      ],
      ic,
      col,
    );
    wall(k, 'z', x0, z0 + 0.11, z1 - 0.11, H, [[b.z - 1.1, b.z + 1.1, 1, 1.95]], ic, col);
    wall(k, 'z', x1, z0 + 0.11, z1 - 0.11, H, [[b.z - 1.1, b.z + 1.1, 1, 1.95]], ic, col);
    plane('flo', x0, z0, x1, z1, 0.015, 2.2, [0.62, 0.6, 0.58]);
    // 中の台と棚
    {
      const [a, c] = X(-1.4, 1.2);
      bx('wood', a, 0, b.z - 0.3, c, 1.02, b.z + 0.3, { c: [1.5, 1.25, 1], in: null });
    }
    {
      const [a, c] = X(3.3, 4);
      bx('wood', a, 0, b.z - 1.6, c, 1.9, b.z + 0.6, { c: [1.2, 1.05, 0.9] });
    }
    // 屋根（切妻）と妻壁
    const ov = 0.55,
      rh = 1.55,
      X0 = x0 - ov,
      X1 = x1 + ov,
      sl = (za, zb, n) => {
        const L = Math.hypot(b.d / 2 + ov, rh),
          e = [
            [X0 / 2.4, 0],
            [X1 / 2.4, 0],
            [X1 / 2.4, L / 2.4],
            [X0 / 2.4, L / 2.4],
          ];
        const y0 = H - 0.28,
          y1 = H + rh;
        quad(
          'tile',
          n > 0 ? [X0, y0, za] : [X1, y0, za],
          n > 0 ? [X1, y0, za] : [X0, y0, za],
          n > 0 ? [X1, y1, zb] : [X0, y1, zb],
          n > 0 ? [X0, y1, zb] : [X1, y1, zb],
          [0, 0.86, 0.5 * n],
          e,
          [1, 1, 1],
        );
      };
    sl(z1 + ov, b.z, 1);
    sl(z0 - ov, b.z, -1);
    bx('tile', X0, H + rh - 0.1, b.z - 0.14, X1, H + rh + 0.12, b.z + 0.14, { ghost: 1, c: [0.8, 0.8, 0.85] });
    for (const [x, n] of [
      [x0 - 0.11, -1],
      [x1 + 0.11, 1],
    ]) {
      const A = acc[k];
      const P =
        n > 0
          ? [
              [x, H, z1],
              [x, H, z0],
              [x, H + rh - 0.1, b.z],
            ]
          : [
              [x, H, z0],
              [x, H, z1],
              [x, H + rh - 0.1, b.z],
            ];
      for (const p of P) {
        A.p.push(...p);
        A.n.push(n, 0, 0);
        A.u.push(p[2] / 2, p[1] / 2);
        A.c.push(...col);
      }
    }
    solids.push(box(x0, H, z0, x1, H + 0.9, z1));
    plane('wood', x0, z0, x1, z1, H - 0.02, 2, [0.3, 0.3, 0.3]);
    {
      // 天井は下から見える向き
      const A = acc.wood,
        i = A.n.length - 18;
      for (let j = 0; j < 6; j++) {
        A.n[i + j * 3 + 1] = -1;
      }
      const s = A.p.length - 18,
        o = A.p.slice(s);
      [0, 2, 1, 3, 5, 4].forEach((w, j) => {
        for (let t = 0; t < 3; t++) A.p[s + j * 3 + t] = o[w * 3 + t];
      });
    }
    if (b.n >= 0) {
      signs.push([SHOPS[b.n % 16], b.x, H + 0.18, F + b.f * 0.62, b.w * 0.78, b.f]);
      bx('tin', x0 + 0.3, 2.32, b.f > 0 ? F : F - 1, x1 - 0.3, 2.4, b.f > 0 ? F + 1 : F, { ghost: 1, c: [0.9, 0.75, 0.7] });
    }
    // 柱と軒先の荷物
    const [a] = X(3.3, 3.3);
    bx('wood', a - 0.45, 0, F + b.f * 0.55 - 0.4, a + 0.45, 0.92, F + b.f * 0.55 + 0.4, { c: [2, 1.6, 1.1] });
  }
  // 看板
  {
    const [c, g] = cv(1024, 2048);
    SHOPS.forEach(([t, bg, fg], i) => {
      const y = i * 128;
      g.fillStyle = bg;
      g.fillRect(0, y, 1024, 128);
      g.strokeStyle = fg;
      g.globalAlpha = 0.6;
      g.lineWidth = 5;
      g.strokeRect(12, y + 10, 1000, 108);
      g.globalAlpha = 1;
      g.fillStyle = fg;
      g.font = '400 78px ' + D;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, 512, y + 68);
      dirt.call(
        null,
        {
          fillStyle: 0,
          beginPath() {
            g.beginPath();
          },
          ellipse(x, yy, a, b2, r, s, e) {
            g.fillStyle = this.fillStyle;
            g.ellipse(x, y + (yy % 128), a, b2 * 0.5, r, s, e);
          },
          fill() {
            g.fill();
          },
        },
        1024,
        128,
        18,
        0.18,
      );
    });
    const t = tex(c),
      m = new T.MeshStandardMaterial({ map: t, roughness: 0.7 }),
      dk = new T.MeshStandardMaterial({ color: 0x22201c });
    for (const [s, x, y, z, w, f] of signs) {
      const i = SHOPS.indexOf(s),
        e = new T.Mesh(new T.PlaneGeometry(w, 0.95), m),
        u = e.geometry.attributes.uv;
      for (let j = 0; j < 4; j++) u.setY(j, 1 - (i + (1 - u.getY(j))) / 16);
      e.position.set(x, y, z);
      e.rotation.y = f > 0 ? 0 : Math.PI;
      const bk = new T.Mesh(new T.BoxGeometry(w + 0.08, 1.02, 0.1), dk);
      bk.position.set(x, y, z - f * 0.06);
      bk.castShadow = true;
      root.add(e, bk);
    }
  }
  /* ---- 道 ---- */
  plane('asp', -60, -31.4, 60, -24.6, 0.02, 5);
  for (let x = -58; x < 58; x += 6) bx('pl', x, 0.0, -28.08, x + 2.6, 0.026, -27.94, { ghost: 1, c: [0.8, 0.78, 0.7] });
  for (const z of [-31.55, -24.6]) bx('conc', -60, 0, z, 60, 0.1, z + 0.16, { ghost: 1 });
  for (const s of [1, -1]) {
    plane('asp', Math.min(28 * s, 31.6 * s) - (s > 0 ? 0.2 : 0), -24.6, Math.max(28 * s, 31.6 * s), 24, 0.018, 5);
  }
  /* ---- 車・バス・自販機 ---- */
  const wheel = (x, z, r = 0.32, w = 0.2) => {
    const g = new T.CylinderGeometry(r, r, w, 14).rotateX(Math.PI / 2),
      A = acc.pl,
      G = g.toNonIndexed(),
      P = G.attributes.position,
      N = G.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      A.p.push(P.getX(i) + x, P.getY(i) + r, P.getZ(i) + z);
      A.n.push(N.getX(i), N.getY(i), N.getZ(i));
      A.u.push(0, 0);
      A.c.push(0.035, 0.035, 0.035);
    }
  };
  const kei = (x, z, s, c) => {
    const g = (a, b2) => (s > 0 ? [x + a, x + b2] : [x - b2, x - a]);
    let [a, b2] = g(-1.65, 0.55);
    bx('pl', a, 0.55, z - 0.72, b2, 0.78, z + 0.72, { c, ghost: 1 });
    for (const e of [-1, 1]) bx('pl', a, 0.78, z + e * 0.7 - 0.03, b2, 1.08, z + e * 0.7 + 0.03, { c, ghost: 1 });
    [a, b2] = g(0.5, 1.7);
    bx('pl', a, 0.38, z - 0.72, b2, 1.08, z + 0.72, { c, ghost: 1 });
    [a, b2] = g(0.52, 1.42);
    bx('pl', a, 1.08, z - 0.66, b2, 1.68, z + 0.66, { c: [0.03, 0.04, 0.05], ghost: 1 });
    bx('pl', a - 0.02, 1.68, z - 0.7, b2 + 0.02, 1.77, z + 0.7, { c, ghost: 1 });
    for (const e of [-1.05, 1.1]) for (const f of [-0.62, 0.62]) wheel(x + e * s, z + f, 0.27);
    solids.push(box(x - 1.7, 0, z - 0.74, x + 1.7, 1.08, z + 0.74));
    [a, b2] = g(0.5, 1.45);
    solids.push(box(a, 1.08, z - 0.7, b2, 1.76, z + 0.7));
  };
  for (const s of [1, -1]) {
    kei(17 * s, -26.3, s, [0.82, 0.82, 0.78]);
    kei(41 * s, -29.8, -s, [0.5, 0.62, 0.68]);
    kei(29.6 * s, 8, s, [0.75, 0.76, 0.72]);
  }
  // 路線バス（商店街の真ん中）
  bx('pl', -4.6, 0.35, -29.3, 4.6, 1.25, -26.9, { c: [0.72, 0.68, 0.56], ghost: 1 });
  bx('pl', -4.6, 1.25, -29.28, 4.6, 1.32, -26.88, { c: [0.55, 0.1, 0.07], ghost: 1 });
  bx('pl', -4.5, 1.32, -29.24, 4.5, 2.2, -26.96, { c: [0.04, 0.05, 0.06], ghost: 1 });
  bx('pl', -4.6, 2.2, -29.3, 4.6, 2.85, -26.9, { c: [0.72, 0.68, 0.56], ghost: 1 });
  for (let i = 0; i < 8; i++)
    for (const z of [-29.31, -26.93]) bx('pl', -4.6 + i * 1.29, 1.3, z, -4.48 + i * 1.29, 2.22, z + 0.04, { c: [0.72, 0.68, 0.56], ghost: 1 });
  for (const x of [-3, 2.9]) for (const z of [-29.1, -27.1]) wheel(x, z, 0.46, 0.3);
  solids.push(box(-4.6, 0, -29.3, 4.6, 2.85, -26.9));
  const vend = (x, z, f, c) => {
      bx('pl', x - 0.5, 0, z - 0.36, x + 0.5, 1.85, z + 0.36, { c });
      vends.push([x, z + f * 0.375, f]);
    },
    vends = [];
  for (const s of [1, -1]) {
    vend(14.8 * s, -32.6, 1, [0.6, 0.08, 0.06]);
    vend(27.7 * s, -23.6, -1, [0.12, 0.28, 0.6]);
    vend(15 * s, 31, -1, [0.75, 0.75, 0.72]);
  }
  function drawVends() {
    const [c, g] = cv(256, 470);
    g.fillStyle = '#e9f1f4';
    g.fillRect(0, 0, 256, 470);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 7; i++) {
        g.fillStyle = ['#c22', '#264', '#d90', '#37a', '#532', '#eee'][(i * 3 + j * 5) % 6];
        g.fillRect(16 + i * 33, 22 + j * 76, 22, 48);
        g.fillStyle = 'rgba(255,255,255,.4)';
        g.fillRect(19 + i * 33, 24 + j * 76, 5, 44);
        g.fillStyle = '#2a6';
        g.fillRect(17 + i * 33, 75 + j * 76, 20, 8);
      }
    g.fillStyle = '#20262a';
    g.fillRect(16, 380, 224, 60);
    g.fillStyle = '#c33';
    g.font = '400 26px ' + D;
    g.fillText('つめた〜い', 20, 290);
    const m = new T.MeshStandardMaterial({ map: tex(c), emissiveMap: tex(c), emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.3 });
    for (const [x, z, f] of vends) {
      const e = new T.Mesh(new T.PlaneGeometry(0.9, 1.68), m);
      e.position.set(x, 0.98, z);
      e.rotation.y = f > 0 ? 0 : Math.PI;
      root.add(e);
    }
  }
  /* ---- 電柱と電線 ---- */
  const pole = [];
  for (let i = -4; i <= 4; i++)
    if (i) {
      const x = i * 13.2 + (i < 0 ? 1.5 : -1.5);
      pole.push(x);
      solids.push(cyl(x, -24.1, 0.17, 8));
    }
  const pg = new T.InstancedMesh(
      new T.CylinderGeometry(0.11, 0.17, 8.4, 8).translate(0, 4.2, 0),
      new T.MeshStandardMaterial({ map: conc, roughness: 0.9 }),
      pole.length,
    ),
    m4 = new T.Matrix4();
  pole.forEach((x, i) => {
    pg.setMatrixAt(i, m4.makeTranslation(x, 0, -24.1));
    bx('wood', x - 0.05, 7.4, -24.95, x + 0.05, 7.52, -23.25, { ghost: 1 });
    bx('met', x - 0.2, 5.9, -24.45, x + 0.2, 6.6, -24.1, { ghost: 1, c: [0.35, 0.36, 0.36] });
  });
  pg.castShadow = true;
  root.add(pg);
  {
    const P = [];
    const seg = (a, b2, z, y) => {
      for (let i = 0; i < 12; i++) {
        const f = i / 12,
          g = (i + 1) / 12,
          s = (t) => y - Math.sin(t * Math.PI) * 0.55;
        P.push(a + (b2 - a) * f, s(f), z, a + (b2 - a) * g, s(g), z);
      }
    };
    for (let i = 0; i < pole.length - 1; i++)
      for (const [z, y] of [
        [-24.9, 7.56],
        [-24.1, 7.56],
        [-23.3, 7.56],
        [-24.3, 6.2],
      ])
        seg(pole[i], pole[i + 1], z, y);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    root.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x14130f })));
  }
  /* ---- 線路・ホーム・電車 ---- */
  plane('grav', -60, 23.6, 60, 28.4, 0.02, 2.6);
  {
    const n = Math.floor(118 / 0.75),
      sl = new T.InstancedMesh(new T.BoxGeometry(0.22, 0.1, 2.2), new T.MeshStandardMaterial({ map: wood, color: 0xb09a80, roughness: 0.95 }), n);
    for (let i = 0; i < n; i++) sl.setMatrixAt(i, m4.makeTranslation(-59 + i * 0.75, 0.05, 26));
    sl.receiveShadow = true;
    root.add(sl);
  }
  for (const z of [25.45, 26.55]) bx('met', -60, 0.08, z - 0.035, 60, 0.2, z + 0.035, { ghost: 1, c: [0.42, 0.34, 0.28] });
  bx('conc', -15, 0, 28.6, 15, 0.98, 32, {});
  bx('pl', -15, 0.981, 28.75, 15, 0.985, 28.95, { ghost: 1, c: [0.85, 0.68, 0.1] });
  for (const x of [-9, -3, 3, 9]) bx('met', x - 0.06, 0.98, 30.9, x + 0.06, 3.5, 31.02, { c: [0.3, 0.36, 0.34] });
  bx('tin', -11, 3.5, 29, 11, 3.62, 32, {});
  bx('wood', -7, 0.98, 31.3, -3.4, 1.45, 31.8, { c: [1.7, 1.3, 0.9] });
  bx('wood', 3.4, 0.98, 31.3, 7, 1.45, 31.8, { c: [1.7, 1.3, 0.9] });
  const car = (x) => {
    const c = [0.78, 0.79, 0.76],
      bl = [0.05, 0.17, 0.38];
    bx('pl', x - 7.6, 0.75, 24.6, x + 7.6, 1.75, 27.4, { c, ghost: 1 });
    bx('pl', x - 7.61, 1.05, 24.59, x + 7.61, 1.45, 27.41, { c: bl, ghost: 1 });
    bx('pl', x - 7.5, 1.75, 24.64, x + 7.5, 2.65, 27.36, { c: [0.035, 0.045, 0.055], ghost: 1 });
    for (let i = 0; i <= 10; i++) for (const z of [24.6, 27.34]) bx('pl', x - 7.6 + i * 1.5, 1.74, z, x - 7.38 + i * 1.5, 2.66, z + 0.06, { c, ghost: 1 });
    bx('pl', x - 7.6, 2.65, 24.6, x + 7.6, 3.35, 27.4, { c, ghost: 1 });
    bx('met', x - 7.4, 3.35, 24.8, x + 7.4, 3.5, 27.2, { c: [0.4, 0.41, 0.4], ghost: 1 });
    bx('met', x - 6.8, 0.3, 25, x + 6.8, 0.75, 27, { c: [0.1, 0.1, 0.1], ghost: 1 });
    for (const e of [-5.8, -4.2, 4.2, 5.8]) for (const f of [25.45, 26.55]) wheel(x + e, f, 0.4, 0.14);
    solids.push(box(x - 7.6, 0, 24.6, x + 7.6, 3.4, 27.4));
  };
  car(-8);
  car(8);
  {
    const [c, g] = cv(512, 256);
    g.fillStyle = '#f2f2ec';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#17467f';
    g.fillRect(0, 186, 512, 26);
    g.fillStyle = '#16181a';
    g.textAlign = 'center';
    g.font = '400 84px ' + D;
    g.fillText('あさもや', 256, 112);
    g.font = '700 32px sans-serif';
    g.fillText('朝もや　ASAMOYA', 256, 160);
    g.font = '700 24px sans-serif';
    g.fillStyle = '#fff';
    g.fillText('ひるね　　　　　　　　ゆうやけ', 256, 207);
    const m = new T.MeshStandardMaterial({ map: tex(c), side: T.DoubleSide });
    for (const x of [-13, 13]) {
      const e = new T.Mesh(new T.PlaneGeometry(1.9, 0.95), m);
      e.position.set(x, 2.3, 31.6);
      e.rotation.y = Math.PI;
      root.add(e);
      bx('met', x - 0.04, 0.98, 31.62, x + 0.04, 2, 31.68, { ghost: 1, c: [0.3, 0.3, 0.3] });
    }
  }
  for (const s of [1, -1]) {
    // 踏切と石塀、はざ掛け（稲の干し場）
    for (const z of [23, 29]) {
      bx('pl', 32.4 * s - 0.07, 0, z - 0.07, 32.4 * s + 0.07, 3, z + 0.07, { c: [0.8, 0.65, 0.05] });
      bx('pl', 32.4 * s - 0.5, 2.7, z - 0.05, 32.4 * s + 0.5, 2.85, z + 0.05, { ghost: 1, c: [0.06, 0.06, 0.06] });
      bx('pl', 32.4 * s - 0.28, 2.2, z - 0.08, 32.4 * s + 0.28, 2.42, z + 0.08, { ghost: 1, c: [0.5, 0.03, 0.03] });
    }
    for (const [x, z, w] of [
      [12, 16.5, 3.4],
      [20.5, 19, 3.4],
      [25, 14.6, 2.6],
      [38, 17.4, 3.6],
      [46, 20, 3.4],
      [52, 15, 3],
    ])
      hasa(x * s, z, w);
    for (const [x, z, w, d, h] of [
      [52.5, -9, 0.36, 7, 1.25],
      [36, -4.2, 0.36, 5, 1.25],
      [23.5, -12.6, 6, 0.36, 1.25],
      [8, -13.6, 5, 0.36, 1.05],
      [24.5, 30.6, 5, 0.4, 1.2],
      [41, 31.2, 6, 0.4, 1.2],
      [52, 9, 0.36, 6, 1.3],
      [20, 35.5, 0.4, 5, 1.15],
    ])
      bx('conc', x * s - w / 2, 0, z - d / 2, x * s + w / 2, h, z + d / 2, { c: [0.8, 0.8, 0.76] });
    for (const [x, z] of [
      [31, 34.6],
      [47, 35.4],
    ])
      logs(x * s, z);
    // 本部テントのそばの土のう
    for (const z of [-5.4, 5.4]) bx('plas', 56 * s - 0.4, 0, z - 1.6, 56 * s + 0.4, 0.95, z + 1.6, { c: [0.62, 0.55, 0.4] });
  }
  function hasa(x, z, w) {
    for (const e of [-w / 2 + 0.1, w / 2 - 0.1]) bx('wood', x + e - 0.05, 0, z - 0.05, x + e + 0.05, 1.85, z + 0.05, { ghost: 1, c: [1.6, 1.3, 1] });
    straw.push([x, z, w]);
    solids.push(box(x - w / 2, 0, z - 0.28, x + w / 2, 1.72, z + 0.28));
  }
  function logs(x, z) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) lg.push([x + (i - (4 - j) / 2) * 0.42, 0.21 + j * 0.36, z]);
    solids.push(box(x - 1.1, 0, z - 1.4, x + 1.1, 1.45, z + 1.4));
  }
  /* ---- 神社（南の真ん中） ---- */
  const red = [0.5, 0.07, 0.035];
  for (const x of [-1.7, 1.7]) {
    bx('pl', x - 0.14, 0, 33.4, x + 0.14, 3.5, 33.68, { c: red });
  }
  bx('pl', -2.6, 3.45, 33.38, 2.6, 3.72, 33.7, { c: red, ghost: 1 });
  bx('pl', -2.8, 3.72, 33.34, 2.8, 3.86, 33.74, { c: [0.04, 0.04, 0.04], ghost: 1 });
  bx('pl', -1.9, 2.85, 33.44, 1.9, 3.05, 33.64, { c: red, ghost: 1 });
  bx('conc', -2.6, 0, 38, 2.6, 0.5, 41.4, {});
  bx('wood', -2, 0.5, 38.8, 2, 2.7, 41, { c: [1.5, 1.2, 0.9] });
  {
    const X0 = -2.9,
      X1 = 2.9,
      q2 = (za, zb, n) =>
        quad(
          'tile',
          n > 0 ? [X0, 2.5, za] : [X1, 2.5, za],
          n > 0 ? [X1, 2.5, za] : [X0, 2.5, za],
          n > 0 ? [X1, 4.1, zb] : [X0, 4.1, zb],
          n > 0 ? [X0, 4.1, zb] : [X1, 4.1, zb],
          [0, 0.8, 0.6 * n],
          [
            [0, 0],
            [2.4, 0],
            [2.4, 1],
            [0, 1],
          ],
          [0.8, 1, 0.9],
        );
    q2(37.6, 39.9, -1);
    q2(42, 39.9, 1);
  }
  for (const x of [-3.6, 3.6]) {
    bx('conc', x - 0.3, 0, 35.7, x + 0.3, 0.35, 36.3, { ghost: 1 });
    bx('conc', x - 0.14, 0.35, 35.86, x + 0.14, 1.1, 36.14, { ghost: 1 });
    bx('conc', x - 0.28, 1.1, 35.72, x + 0.28, 1.5, 36.28, { ghost: 1 });
    bx('conc', x - 0.4, 1.5, 35.6, x + 0.4, 1.64, 36.4, { ghost: 1 });
    solids.push(box(x - 0.32, 0, 35.68, x + 0.32, 1.64, 36.32));
  }
  /* ---- 本部 ---- */
  for (const s of [1, -1]) {
    bx('conc', 61.4 * s - 0.1, 0, -3.6, 61.4 * s + 0.1, 0.06, 3.6, { ghost: 1 });
  }
  const trX = [];
  if (big) outer({ bx, wall, plane, wheel, kei, vend, logs, tr: trX });
  drawVends();
  /* ---- まとめて1枚ずつの形にする ---- */
  for (const k in acc) {
    const A = acc[k];
    if (!A.p.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(A.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(A.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(A.u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(A.c, 3));
    const m = new T.Mesh(g, mats[k]);
    const flat = ['asp', 'grav', 'flo'].includes(k);
    m.castShadow = !flat;
    m.receiveShadow = true;
    if (flat) m.renderOrder = 1;
    root.add(m);
  }
  const mm = new T.Matrix4(),
    Q = new T.Quaternion(),
    V = new T.Vector3(),
    W = new T.Vector3(),
    E = new T.Euler();
  if (lg) {
    const e = T2(
        128,
        128,
        (g) => {
          g.fillStyle = '#8a6a44';
          g.fillRect(0, 0, 128, 128);
          for (let r = 60; r > 2; r -= 6) {
            g.strokeStyle = 'rgba(60,38,18,.6)';
            g.lineWidth = 2;
            g.beginPath();
            g.arc(64, 64, r, 0, 7);
            g.stroke();
          }
        },
        false,
      ),
      L = new T.InstancedMesh(
        new T.CylinderGeometry(0.2, 0.21, 2.7, 10).rotateX(Math.PI / 2),
        [new T.MeshStandardMaterial({ map: wood, color: 0xd8c0a0 }), new T.MeshStandardMaterial({ map: e }), new T.MeshStandardMaterial({ map: e })],
        lg.length,
      );
    lg.forEach((p, i) => L.setMatrixAt(i, mm.makeTranslation(...p)));
    L.castShadow = L.receiveShadow = true;
    root.add(L);
  }
  /* 稲束・切り株・草むら：葉の絵を立てて並べる */
  const blade = (w, h, f) => {
    const [c, g] = cv(w, h);
    f(g, w, h);
    const t = tex(c);
    return t;
  };
  const strawT = blade(256, 256, (g, w, h) => {
    for (let i = 0; i < 900; i++) {
      const x = R(w),
        b = R(0.6, 1.15);
      g.strokeStyle = `rgb(${(196 * b) | 0},${(158 * b) | 0},${(82 * b) | 0})`;
      g.lineWidth = R(1, 3);
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + R(-16, 16), R(h * 0.72, h));
      g.stroke();
    }
  });
  if (straw) {
    const g = new T.PlaneGeometry(1, 1.6, 1, 1),
      L = new T.InstancedMesh(g, new T.MeshStandardMaterial({ map: strawT, alphaTest: 0.4, side: T.DoubleSide, roughness: 1 }), straw.length * 4);
    let i = 0;
    for (const [x, z, w] of straw)
      for (const [o, r] of [
        [0.24, 0.14],
        [-0.24, -0.14],
        [0.1, 0.05],
        [-0.1, -0.05],
      ]) {
        mm.compose(V.set(x, 0.98, z + o), Q.setFromEuler(E.set(-r, 0, 0)), W.set(w, 1, 1));
        L.setMatrixAt(i++, mm);
      }
    L.castShadow = L.receiveShadow = true;
    root.add(L);
  }
  const tuftT = blade(128, 128, (g, w, h) => {
    for (let i = 0; i < 90; i++) {
      const x = w / 2 + R(-34, 34),
        b = R(0.55, 1.1);
      g.strokeStyle = `rgb(${(128 * b) | 0},${(126 * b) | 0},${(52 * b) | 0})`;
      g.lineWidth = R(1.4, 3.4);
      g.beginPath();
      g.moveTo(x, h);
      g.quadraticCurveTo(x + R(-8, 8), h * 0.5, x + R(-40, 40), R(6, h * 0.5));
      g.stroke();
    }
  });
  {
    const N = q.hi ? 2600 : 1100,
      g = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0),
      L = new T.InstancedMesh(g, new T.MeshStandardMaterial({ map: tuftT, alphaTest: 0.35, side: T.DoubleSide, roughness: 1 }), N);
    let i = 0,
      gd = 0;
    while (i < N && gd++ < N * 9) {
      const pad = R() < 0.5;
      let x, z, s;
      if (pad) {
        x = Math.round(R(12, 56) / 0.9) * 0.9 * (R() < 0.5 ? 1 : -1) + R(-0.1, 0.1);
        z = Math.round(R(14, 22.4) / 0.5) * 0.5;
        s = R(0.22, 0.34);
        if (Math.abs(Math.abs(x) - 30) < 2.4) continue;
      } else {
        x = R(-60, 60);
        z = R() < 0.6 ? R(29, 41.5) : R() < 0.5 ? R(-41.6, -40.4) : R(-14.6, -13.2);
        s = R(0.35, 0.95);
      }
      if (solids.some((o) => o.y0 < 0.5 && x > o.x0 - 0.15 && x < o.x1 + 0.15 && z > o.z0 - 0.15 && z < o.z1 + 0.15)) continue;
      mm.compose(V.set(x, 0, z), Q.setFromEuler(E.set(0, R(6.3), 0)), W.set(s * 1.3, s, 1));
      L.setMatrixAt(i++, mm);
    }
    L.count = i;
    L.receiveShadow = true;
    root.add(L);
  }
  /* 杉の木 */
  const tr = [];
  for (const s of [1, -1])
    for (const [x, z] of [
      [10, 35.6],
      [13.5, 39],
      [17, 33.6],
      [22, 39.4],
      [26, 36],
      [28.5, 40],
      [34, 38.4],
      [37, 34],
      [39, 40],
      [43.5, 37.6],
      [50, 39.6],
      [53, 34],
      [56.5, 37.5],
      [57.5, 31],
      [8, 40.6],
      [55, 24 - 2.8],
    ])
      tr.push([x * s, z, R(0.9, 1.25)]);
  for (const t of trX) if (!solids.some((o) => t[0] > o.x0 - 1 && t[0] < o.x1 + 1 && t[1] > o.z0 - 1 && t[1] < o.z1 + 1)) tr.push(t);
  for (let i = 0; i < (big ? 46 : 34); i++) {
    const a = R(6.3);
    tr.push(big ? [Math.cos(a) * R(128, 146), Math.sin(a) * R(97, 112), R(1, 1.7)] : [Math.cos(a) * R(72, 84), Math.sin(a) * R(56, 66), R(1, 1.7)]);
  }
  const leafT = blade(256, 256, (g, w, h) => {
    g.translate(w / 2, h / 2);
    for (let i = 0; i < 150; i++) {
      const a = R(6.3),
        r = Math.sqrt(R()) * 98,
        x = Math.cos(a) * r,
        y = Math.sin(a) * r * 0.72,
        b = R(0.4, 1.15);
      g.save();
      g.translate(x, y);
      g.rotate(R(-0.5, 0.5) + (x > 0 ? 0.35 : -0.35));
      for (let k = 0; k < 9; k++) {
        g.strokeStyle = `rgb(${(46 * b) | 0},${(66 * b) | 0},${(26 * b) | 0})`;
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(0, -9 + k * 2.4);
        g.lineTo(R(6, 17), -3 + k * 2.6);
        g.moveTo(0, -9 + k * 2.4);
        g.lineTo(-R(6, 17), -3 + k * 2.6);
        g.stroke();
      }
      g.restore();
    }
  });
  const trunk = new T.InstancedMesh(
      new T.CylinderGeometry(0.1, 0.34, 9.5, 9).translate(0, 4.75, 0),
      new T.MeshStandardMaterial({ map: wood, color: 0xd0a888, roughness: 1 }),
      tr.length,
    ),
    per = q.hi ? 30 : 18,
    crown = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshStandardMaterial({ map: leafT, alphaTest: 0.42, side: T.DoubleSide, roughness: 1 }),
      tr.length * per,
    );
  let li = 0;
  tr.forEach(([x, z, s], i) => {
    trunk.setMatrixAt(i, mm.compose(V.set(x, 0, z), Q.identity(), W.set(s, s, s)));
    if (Math.abs(x) < (big ? 110 : 60) && Math.abs(z) < (big ? 80 : 42)) solids.push(cyl(x, z, 0.33 * s, 9));
    for (let k = 0; k < per; k++) {
      const f = k / per,
        y = (2.9 + f * 7.6) * s,
        r = (1.9 * (1 - f) + 0.25) * s,
        a = k * 2.4;
      crown.setMatrixAt(
        li++,
        mm.compose(
          V.set(x + Math.cos(a) * r * 0.55, y, z + Math.sin(a) * r * 0.55),
          Q.setFromEuler(E.set(-0.35, -a + Math.PI / 2, 0, 'YXZ')),
          W.set(r * 2.1 + 0.4, r * 1.5 + 0.5, 1),
        ),
      );
    }
  });
  trunk.castShadow = crown.castShadow = true;
  trunk.receiveShadow = true;
  trunk.frustumCulled = crown.frustumCulled = false;
  root.add(trunk, crown);
}
