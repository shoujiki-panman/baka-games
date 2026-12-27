// 絵文字の代わりの立体。生き物は「体の型・色・耳・飾り」から組み立てる
import * as T from 'three';
const mat = (c, r = 0.55) => new T.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: 1.1 }),
  SPH = new T.SphereGeometry(1, 24, 18),
  V = (x, y, z) => new T.Vector3(x, y, z);
export const FORMS = ['beast', 'biped', 'bird', 'octo', 'frog', 'dragon', 'blob'],
  EARS = ['none', 'point', 'round', 'long'],
  EXTRA = ['horn', 'glasses', 'hat', 'wing', 'crown', 'beard', 'stripe'];
const L = (form, c1, c2, ear = 'none', ...extra) => ({ form, c1, c2, ear, extra });
const LOOK = {
  '👵': L('biped', '#8a5fb0', '#ece9e4', 'none', 'glasses'),
  '👴': L('biped', '#4c7a5a', '#ece9e4', 'none', 'beard'),
  '🧍': L('biped', '#e8b48a', '#1c1a20'),
  '🧟': L('biped', '#7fa06a', '#3a3f34'),
  '🥷': L('biped', '#26243a', '#26243a'),
  '👹': L('biped', '#c8321f', '#1c1a20', 'none', 'horn'),
  '🤖': L('blob', '#9fb0bf', '#3a5a78', 'none', 'crown'),
  '🐅': L('beast', '#f08a24', '#fff3df', 'round', 'stripe'),
  '🐕': L('beast', '#d99a55', '#fff0dc', 'point'),
  '🐺': L('beast', '#7d8794', '#e6e8ec', 'point'),
  '🦊': L('beast', '#e8641e', '#fff4e6', 'point'),
  '🐈': L('beast', '#5a5560', '#f3eee6', 'point'),
  '🐻': L('beast', '#7a4a28', '#d9a877', 'round'),
  '🐇': L('beast', '#f4efe9', '#f5b8bd', 'long'),
  '🐸': L('frog', '#4fae3f', '#e9e6a0'),
  '🐙': L('octo', '#e2503f', '#ffc2a8'),
  '🐉': L('dragon', '#2f9e63', '#f3d36a', 'none', 'horn', 'beard'),
  '🦖': L('beast', '#5fa845', '#e9e3a4', 'none', 'horn'),
  '🐍': L('dragon', '#7aa83a', '#efe7a8'),
  '🦅': L('bird', '#7b4a24', '#fff6e4'),
  '🐦': L('bird', '#3f8fd0', '#fff6e4'),
  '🐓': L('bird', '#f6f1e6', '#e23b2a', 'none', 'crown'),
  '🦈': L('dragon', '#5f7f98', '#eef3f5'),
  '👻': L('blob', '#f4f4fb', '#cfd4ee'),
  '🐛': L('dragon', '#8bc34a', '#fff2a0'),
  '🍮': L('blob', '#f3cf62', '#7a3a14'),
  '👾': L('blob', '#8d5bd6', '#5fe0c0', 'none', 'horn'),
};
export const lookOf = (e) => LOOK[e] || L('blob', '#e8a03a', '#fff1d0', 'round');
export function fitLook(r) {
  if (!r || !FORMS.includes(r.form)) return null;
  const c = (x, d) => (/^#[0-9a-f]{6}$/i.test(x) ? x : d);
  return {
    form: r.form,
    c1: c(r.c1, '#e8a03a'),
    c2: c(r.c2, '#fff1d0'),
    ear: EARS.includes(r.ear) ? r.ear : 'none',
    extra: (Array.isArray(r.extra) ? r.extra : []).filter((x) => EXTRA.includes(x)).slice(0, 3),
  };
}
/* 高さ1で作る。動く部分はpartsに入れて、毎コマ動かす */
export function creature(k) {
  const g = new T.Group(),
    b = new T.Group(),
    A = mat(k.c1),
    B = mat(k.c2),
    K = mat('#14121a', 0.25),
    W = mat('#ffffff', 0.3),
    mv = [];
  g.add(b);
  const el = (m, x, y, z, a, c, d, p = b) => {
      const o = new T.Mesh(SPH, m);
      o.position.set(x, y, z);
      o.scale.set(a, c, d);
      p.add(o);
      return o;
    },
    cap = (m, x, y, z, r, h, p = b) => {
      const o = new T.Mesh(new T.CapsuleGeometry(r, h, 5, 14), m);
      o.position.set(x, y, z);
      p.add(o);
      return o;
    },
    cone = (m, x, y, z, r, h, p = b, n = 16) => {
      const o = new T.Mesh(new T.ConeGeometry(r, h, n), m);
      o.position.set(x, y, z);
      p.add(o);
      return o;
    };
  const has = (e) => k.extra.includes(e),
    hinge = (x, y, z, f) => {
      const h = new T.Group();
      h.position.set(x, y, z);
      b.add(h);
      mv.push([h, f]);
      return h;
    };
  // 顔：大きな目。hは頭のグループ、rは頭の半径
  const face = (h, r, o = {}) => {
      const ex = (o.ex ?? 0.4) * r,
        ey = (o.ey ?? 0.12) * r,
        s = (o.s ?? 0.23) * r;
      for (const q of [-1, 1]) {
        const z = Math.sqrt(Math.max(0.05, 1 - (ex / r) ** 2 - (ey / r) ** 2)) * r * (o.dz ?? 1);
        el(W, q * ex, ey, z * 0.93, s, s * 1.15, s * 0.55, h);
        el(K, q * ex * 0.94, ey - 0.02 * r, z * 0.93 + s * 0.42, s * 0.58, s * 0.72, s * 0.3, h);
        el(W, q * ex * 0.94 + s * 0.2, ey + s * 0.3, z * 0.93 + s * 0.66, s * 0.17, s * 0.17, s * 0.1, h);
      }
      if (!o.noMouth) {
        const m = new T.Mesh(new T.TorusGeometry(r * 0.2, r * 0.028, 6, 16, Math.PI), K);
        m.rotation.z = Math.PI;
        m.position.set(0, -0.26 * r, r * 0.94 * (o.dz ?? 1));
        h.add(m);
      }
      for (const q of [-1, 1]) el(mat('#ff8f86', 0.8), q * r * 0.6, -0.16 * r, r * 0.74 * (o.dz ?? 1), r * 0.14, r * 0.09, r * 0.06, h);
    },
    ears = (h, r) => {
      for (const q of [-1, 1]) {
        if (k.ear === 'point') {
          const e = cone(A, q * r * 0.56, r * 0.86, 0, r * 0.3, r * 0.62, h, 4);
          e.rotation.z = -q * 0.25;
          const i = cone(B, q * r * 0.56, r * 0.83, r * 0.1, r * 0.17, r * 0.42, h, 4);
          i.rotation.z = -q * 0.25;
        } else if (k.ear === 'round') {
          el(A, q * r * 0.68, r * 0.72, 0, r * 0.31, r * 0.31, r * 0.15, h);
          el(B, q * r * 0.68, r * 0.72, r * 0.1, r * 0.19, r * 0.19, r * 0.08, h);
        } else if (k.ear === 'long') {
          const e = el(A, q * r * 0.34, r * 1.4, -0.05 * r, r * 0.19, r * 0.66, r * 0.13, h);
          e.rotation.z = -q * 0.14;
          const i = el(B, q * r * 0.34, r * 1.4, r * 0.05, r * 0.1, r * 0.48, r * 0.07, h);
          i.rotation.z = -q * 0.14;
        }
      }
    },
    deco = (h, r) => {
      if (has('horn'))
        for (const q of [-1, 1]) {
          const c = cone(mat('#f4e3b0', 0.4), q * r * 0.45, r * 1.02, r * 0.1, r * 0.15, r * 0.55, h);
          c.rotation.z = -q * 0.35;
        }
      if (has('glasses'))
        for (const q of [-1, 1]) {
          const t = new T.Mesh(new T.TorusGeometry(r * 0.29, r * 0.035, 8, 24), K);
          t.position.set(q * r * 0.4, r * 0.1, r * 1.06);
          h.add(t);
        }
      if (has('hat')) {
        const t = cone(mat('#d8b66a', 0.9), 0, r * 1.05, 0, r * 1.25, r * 0.7, h, 28);
        t.castShadow = true;
      }
      if (has('crown')) {
        const m = new T.MeshStandardMaterial({ color: '#ffcf33', metalness: 0.6, roughness: 0.3 });
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * 6.283;
          cone(m, Math.cos(a) * r * 0.42, r * 1.08, Math.sin(a) * r * 0.42, r * 0.13, r * 0.36, h, 6);
        }
        const t = new T.Mesh(new T.CylinderGeometry(r * 0.5, r * 0.5, r * 0.16, 20), m);
        t.position.y = r * 0.94;
        h.add(t);
      }
      if (has('beard')) {
        const m = mat('#f2efe8', 0.95);
        for (const [x, y, s] of [
          [0, -0.72, 0.36],
          [-0.3, -0.55, 0.25],
          [0.3, -0.55, 0.25],
        ])
          el(m, x * r, y * r, r * 0.72, s * r, s * r * 1.1, s * r * 0.6, h);
      }
    },
    wings = (y, z, s) => {
      if (has('wing') || k.form === 'bird')
        for (const q of [-1, 1]) {
          const h = hinge(q * 0.2 * s, y, z, (o, t) => (o.rotation.z = q * (0.3 + Math.sin(t * 1.6) * 0.7)));
          const w = el(k.form === 'bird' ? A : B, q * 0.27 * s, 0, -0.05, 0.3 * s, 0.05 * s, 0.17 * s, h);
          w.rotation.y = q * 0.3;
        }
    },
    stripes = () => {
      if (has('stripe'))
        for (const z of [-0.24, -0.06, 0.12]) {
          const t = new T.Mesh(new T.TorusGeometry(0.262 - Math.abs(z) * 0.17, 0.02, 8, 26, Math.PI * 1.15), K);
          t.position.set(0, 0.45, z);
          t.rotation.z = -Math.PI * 0.075;
          b.add(t);
        }
    };
  if (k.form === 'beast') {
    el(A, 0, 0.45, -0.04, 0.25, 0.245, 0.38);
    el(B, 0, 0.385, 0.02, 0.2, 0.2, 0.33);
    stripes();
    for (const x of [-0.14, 0.14])
      for (const z of [-0.24, 0.2]) {
        const s = x > 0 === z > 0 ? 1 : -1,
          h = hinge(x, 0.36, z, (o, t) => (o.rotation.x = Math.sin(t) * s * 0.75));
        cap(A, 0, -0.15, 0, 0.078, 0.16, h);
        el(B, 0, -0.29, 0.03, 0.088, 0.06, 0.11, h);
      }
    const h = hinge(0, 0.72, 0.3, (o, t) => {
      o.rotation.z = Math.sin(t * 0.5) * 0.07;
      o.position.y = 0.72 + Math.sin(t * 2) * 0.012;
    });
    el(A, 0, 0, 0, 0.26, 0.24, 0.24, h);
    el(B, 0, -0.07, 0.2, 0.13, 0.1, 0.1, h);
    el(K, 0, -0.02, 0.295, 0.045, 0.032, 0.03, h);
    face(h, 0.25, { noMouth: true, ey: 0.22, ex: 0.44, s: 0.22 });
    ears(h, 0.25);
    deco(h, 0.25);
    if (has('stripe')) for (const x of [-0.09, 0, 0.09]) el(K, x, 0.2, 0.13, 0.014, 0.05, 0.05, h);
    const tl = hinge(0, 0.54, -0.36, (o, t) => (o.rotation.z = Math.sin(t * 1.7) * 0.5));
    for (let i = 0; i < 6; i++) el(i > 4 ? B : A, 0, i * 0.062, -i * 0.05 - 0.02, 0.062 - i * 0.004, 0.062, 0.062, tl);
    wings(0.62, -0.04, 1);
  } else if (k.form === 'biped') {
    const sk = mat('#f0bd94', 0.7),
      r = k.c1.toLowerCase() === '#e8b48a';
    const bd = new T.Mesh(
      new T.LatheGeometry(
        [
          [0, 0.06],
          [0.21, 0.06],
          [0.245, 0.12],
          [0.22, 0.32],
          [0.17, 0.5],
          [0.09, 0.58],
          [0, 0.59],
        ].map((p) => new T.Vector2(...p)),
        28,
      ),
      A,
    );
    if (r) bd.scale.set(1.45, 1, 1.3);
    b.add(bd);
    const ob = new T.Mesh(new T.CylinderGeometry(r ? 0.33 : 0.215, r ? 0.335 : 0.228, 0.09, 26), B);
    ob.position.y = 0.31;
    if (r) ob.scale.z = 0.9;
    b.add(ob);
    for (const q of [-1, 1]) {
      const f = hinge(q * 0.1, 0.08, 0, (o, t) => {
        o.position.z = Math.sin(t) * q * 0.1;
        o.position.y = 0.06 + Math.max(0, Math.cos(t) * q) * 0.05;
      });
      el(r ? sk : K, 0, 0, 0.04, 0.075, 0.05, 0.11, f);
      const a = hinge(q * (r ? 0.28 : 0.17), 0.48, 0, (o, t) => {
        o.rotation.x = -Math.sin(t) * q * 0.8;
        o.rotation.z = q * 0.45;
      });
      cap(A, 0, -0.12, 0, 0.055, 0.16, a);
      el(sk, 0, -0.24, 0, 0.052, 0.052, 0.052, a);
    }
    const h = hinge(0, 0.77, 0.01, (o, t) => {
      o.rotation.z = Math.sin(t * 0.5) * 0.09;
    });
    el(['#7fa06a', '#c8321f', '#26243a'].includes(k.c1) ? A : sk, 0, 0, 0, 0.21, 0.215, 0.2, h);
    const hr = B;
    const hc = new T.Mesh(new T.SphereGeometry(0.222, 24, 14, 0, 6.283, 0, 1.35), hr);
    hc.position.set(0, 0.012, -0.022);
    hc.rotation.x = -0.35;
    h.add(hc);
    el(hr, 0, 0.235, -0.09, 0.09, 0.085, 0.09, h);
    el(sk, 0, -0.03, 0.2, 0.03, 0.028, 0.035, h);
    face(h, 0.205, { s: 0.17, ex: 0.38 });
    ears(h, 0.21);
    deco(h, 0.21);
    wings(0.45, -0.12, 0.9);
  } else if (k.form === 'bird') {
    el(A, 0, 0.48, 0, 0.27, 0.3, 0.29);
    el(B, 0, 0.41, 0.09, 0.21, 0.23, 0.22);
    for (const q of [-1, 1]) {
      const f = hinge(q * 0.1, 0.2, 0, (o, t) => (o.rotation.x = Math.sin(t) * q * 0.7));
      cap(mat('#f0a020'), 0, -0.08, 0, 0.022, 0.12, f);
      el(mat('#f0a020'), 0, -0.17, 0.05, 0.06, 0.022, 0.09, f);
    }
    const h = hinge(0, 0.8, 0.09, (o, t) => (o.position.z = 0.09 + Math.sin(t * 2) * 0.025));
    el(B, 0, 0, 0, 0.185, 0.18, 0.18, h);
    const bk = cone(mat('#f5a623', 0.4), 0, -0.03, 0.24, 0.065, 0.17, h);
    bk.rotation.x = Math.PI / 2;
    face(h, 0.18, { noMouth: true, ey: 0.2, s: 0.26 });
    deco(h, 0.18);
    for (const q of [-0.5, 0, 0.5]) {
      const t = el(A, q * 0.16, 0.52, -0.34, 0.05, 0.03, 0.17);
      t.rotation.set(0.5, q * 0.5, 0);
    }
    wings(0.55, 0, 1.15);
  } else if (k.form === 'octo') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + 0.39,
        h = hinge(Math.cos(a) * 0.14, 0.34, Math.sin(a) * 0.14, (o, t) => {
          o.rotation.y = -a;
          o.children[0].rotation.z = Math.sin(t + i * 1.6) * 0.28;
        });
      const q = new T.Group();
      h.add(q);
      for (let j = 0; j < 8; j++) {
        const f = j / 7;
        el(j % 2 ? A : A, 0.05 + f * 0.36, -0.1 - Math.sin(f * 2.2) * 0.2 + f * f * 0.13, 0, 0.088 - f * 0.055, 0.088 - f * 0.055, 0.088 - f * 0.055, q);
        if (j < 7) el(B, 0.05 + f * 0.36, -0.15 - Math.sin(f * 2.2) * 0.2 + f * f * 0.12, 0, 0.045 - f * 0.028, 0.04 - f * 0.026, 0.045 - f * 0.028, q);
      }
    }
    const h = hinge(0, 0.62, 0, (o, t) => (o.scale.y = 1 + Math.sin(t * 2) * 0.045));
    el(A, 0, 0.04, -0.02, 0.29, 0.33, 0.28, h);
    const m = new T.Mesh(new T.TorusGeometry(0.055, 0.028, 8, 18), B);
    m.position.set(0, -0.13, 0.27);
    h.add(m);
    face(h, 0.29, { noMouth: true, ey: 0.05, s: 0.24 });
    deco(h, 0.31);
  } else if (k.form === 'frog') {
    el(A, 0, 0.33, -0.02, 0.33, 0.27, 0.35);
    el(B, 0, 0.28, 0.07, 0.27, 0.22, 0.29);
    for (const q of [-1, 1]) {
      el(A, q * 0.17, 0.62, 0.14, 0.125, 0.125, 0.125);
      el(W, q * 0.17, 0.64, 0.21, 0.092, 0.096, 0.06);
      el(K, q * 0.165, 0.64, 0.258, 0.04, 0.062, 0.03);
      const h = hinge(q * 0.3, 0.2, -0.1, (o, t) => (o.rotation.x = Math.sin(t) * 0.35));
      el(A, 0, 0.02, 0, 0.12, 0.13, 0.22, h).rotation.x = -0.4;
      el(B, q * 0.05, -0.16, 0.12, 0.11, 0.035, 0.15, h);
      const f = hinge(q * 0.22, 0.16, 0.26, (o, t) => (o.rotation.x = -Math.sin(t) * 0.3));
      cap(A, 0, -0.03, 0, 0.05, 0.1, f);
      el(B, 0, -0.13, 0.04, 0.075, 0.03, 0.08, f);
    }
    const m = new T.Mesh(new T.TorusGeometry(0.2, 0.012, 6, 24, Math.PI * 0.8), K);
    m.rotation.set(0.12, 0, Math.PI * 1.1);
    m.position.set(0, 0.47, 0.245);
    b.add(m);
    const h = new T.Group();
    h.position.set(0, 0.5, 0.05);
    b.add(h);
    deco(h, 0.24);
  } else if (k.form === 'dragon') {
    const n = 11;
    for (let i = 0; i < n; i++) {
      const f = i / n,
        h = hinge(0, 0.5, 0.2 - i * 0.115, (o, t) => {
          o.position.x = Math.sin(t - i * 0.55) * 0.12 * f * 1.6;
          o.position.y = 0.46 + Math.sin(t * 0.7 - i * 0.6) * 0.09 + (0.12 - f * 0.2);
        }),
        r = 0.165 * (1 - f * 0.78);
      el(A, 0, 0, 0, r, r, r * 1.05, h);
      el(B, 0, -r * 0.36, 0.01, r * 0.72, r * 0.7, r * 0.9, h);
      if (i % 2 === 0 && i < n - 1) cone(B, 0, r * 1.05, 0, r * 0.28, r * 0.75, h, 6);
    }
    const h = hinge(0, 0.74, 0.36, (o, t) => {
      o.position.x = Math.sin(t + 0.5) * 0.05;
      o.position.y = 0.72 + Math.sin(t * 0.7 + 0.5) * 0.07;
    });
    el(A, 0, 0, 0, 0.215, 0.19, 0.21, h);
    el(A, 0, -0.06, 0.19, 0.14, 0.09, 0.14, h);
    for (const q of [-1, 1]) el(K, q * 0.05, -0.02, 0.32, 0.014, 0.014, 0.012, h);
    face(h, 0.2, { noMouth: true, ey: 0.35, ex: 0.5, s: 0.27 });
    deco(h, 0.2);
    wings(0.56, -0.05, 1.25);
  } else {
    const bd = new T.Mesh(
      new T.LatheGeometry(
        [
          [0, 0],
          [0.3, 0],
          [0.355, 0.05],
          [0.34, 0.25],
          [0.285, 0.52],
          [0.22, 0.6],
          [0, 0.62],
        ].map((p) => new T.Vector2(...p)),
        32,
      ),
      A,
    );
    b.add(bd);
    bd.position.y = 0.12;
    const c = new T.Mesh(
      new T.LatheGeometry(
        [
          [0, 0],
          [0.262, 0],
          [0.246, 0.055],
          [0.19, 0.095],
          [0, 0.1],
        ].map((p) => new T.Vector2(...p)),
        32,
      ),
      B,
    );
    c.position.y = 0.65;
    b.add(c);
    for (const q of [-1, 1]) {
      const f = hinge(q * 0.14, 0.09, 0.02, (o, t) => {
        o.position.z = Math.sin(t) * q * 0.12;
        o.position.y = 0.07 + Math.max(0, Math.cos(t) * q) * 0.05;
      });
      el(B, 0, 0, 0.03, 0.09, 0.065, 0.13, f);
      const a = hinge(q * 0.32, 0.42, 0.04, (o, t) => (o.rotation.z = q * (0.7 + Math.sin(t * 2) * 0.25)));
      cap(A, 0, -0.08, 0, 0.045, 0.1, a);
    }
    const h = new T.Group();
    h.position.set(0, 0.4, -0.02);
    b.add(h);
    face(h, 0.32, { s: 0.21, ex: 0.38, ey: 0.06, dz: 1.04 });
    const h2 = new T.Group();
    h2.position.set(0, 0.52, 0);
    b.add(h2);
    ears(h2, 0.25);
    deco(h2, 0.23);
    wings(0.42, -0.16, 1.1);
  }
  const hm = [];
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
      if (!hm.includes(o.material)) hm.push(o.material);
    }
  });
  g.step = (t, hit) => {
    for (const [o, f] of mv) f(o, t);
    b.position.y = Math.abs(Math.sin(t)) * 0.045;
    b.scale.y = 1 - Math.max(0, 0.06 - Math.abs(Math.sin(t)) * 0.3);
    if (g.h0 !== hit > 0) {
      g.h0 = hit > 0;
      for (const m of hm) {
        m.emissive.set(hit > 0 ? 0xff3020 : 0);
        m.emissiveIntensity = hit > 0 ? 0.9 : 0;
      }
    }
  };
  g.key = JSON.stringify(k);
  return g;
}
/* 投げる物・落ちてくる物。1つの形に色をまとめる */
const bake = (L) => {
  const p = [],
    n = [],
    c = [],
    C = new T.Color();
  for (const [g0, col, m] of L) {
    let g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (m) g.applyMatrix4(m);
    C.set(col);
    p.push(...g.attributes.position.array);
    n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(C.r, C.g, C.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
};
const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sy, sz) =>
    new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(s, sy ?? s, sz ?? s)),
  S1 = new T.SphereGeometry(1, 18, 12),
  lat = (P, n = 22) =>
    new T.LatheGeometry(
      P.map((q) => new T.Vector2(...q)),
      n,
    );
const curve = (P, r, n = 16) => new T.TubeGeometry(new T.CatmullRomCurve3(P.map((q) => V(...q))), n, r, 10);
const MK = {
  senbei: () =>
    bake([
      [
        lat(
          [
            [0, -0.06],
            [0.36, -0.06],
            [0.44, -0.02],
            [0.45, 0.03],
            [0.38, 0.07],
            [0, 0.075],
          ],
          28,
        ),
        '#c0792f',
      ],
      [new T.BoxGeometry(0.3, 0.18, 0.95), '#1b2a1c', at()],
    ]),
  chili: () =>
    bake([
      [
        lat([
          [0, -0.5],
          [0.04, -0.42],
          [0.1, -0.2],
          [0.15, 0.05],
          [0.155, 0.22],
          [0.1, 0.32],
          [0, 0.34],
        ]),
        '#d81f12',
      ],
      [
        lat([
          [0, 0.28],
          [0.15, 0.29],
          [0.12, 0.36],
          [0.03, 0.39],
          [0.025, 0.52],
          [0, 0.52],
        ]),
        '#3f8f2a',
      ],
    ]),
  kuri: () => {
    const L = [[S1, '#5c3416', at(0, 0, 0, 0, 0, 0, 0.27)]];
    for (let i = 0; i < 46; i++) {
      const u = 1 - (2 * (i + 0.5)) / 46,
        k = Math.sqrt(1 - u * u),
        a = i * 2.4,
        d = V(Math.cos(a) * k, u, Math.sin(a) * k),
        q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d);
      L.push([new T.ConeGeometry(0.045, 0.3, 5), i % 3 ? '#a8a23a' : '#7f8a2c', new T.Matrix4().compose(d.multiplyScalar(0.36), q, V(1, 1, 1))]);
    }
    return bake(L);
  },
  fish: () =>
    bake([
      [S1, '#8fa3b5', at(0, 0, 0, 0, 0, 0, 0.17, 0.2, 0.5)],
      [S1, '#f3b4a4', at(0, -0.055, 0.03, 0, 0, 0, 0.155, 0.15, 0.44)],
      [new T.ConeGeometry(0.2, 0.26, 4), '#5f7688', at(0, 0, -0.55, Math.PI / 2, 0, 0, 0.35, 1, 1)],
      [new T.ConeGeometry(0.09, 0.2, 4), '#5f7688', at(0, 0.22, 0, -0.5, 0, 0, 0.3, 1, 1)],
      [S1, '#ffffff', at(0.12, 0.05, 0.34, 0, 0, 0, 0.05)],
      [S1, '#ffffff', at(-0.12, 0.05, 0.34, 0, 0, 0, 0.05)],
      [S1, '#111111', at(0.155, 0.05, 0.35, 0, 0, 0, 0.026)],
      [S1, '#111111', at(-0.155, 0.05, 0.35, 0, 0, 0, 0.026)],
    ]),
  onigiri: () => {
    const s = new T.Shape();
    s.moveTo(-0.3, -0.36);
    s.quadraticCurveTo(-0.5, -0.36, -0.43, -0.16);
    s.lineTo(-0.13, 0.36);
    s.quadraticCurveTo(0, 0.52, 0.13, 0.36);
    s.lineTo(0.43, -0.16);
    s.quadraticCurveTo(0.5, -0.36, 0.3, -0.36);
    const g = new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4 });
    return bake([
      [g, '#fbfaf4', at(0, 0, -0.1)],
      [new T.BoxGeometry(0.36, 0.36, 0.38), '#16241a', at(0, -0.27, 0)],
    ]);
  },
  tarai: () =>
    bake([
      [
        lat(
          [
            [0, -0.12],
            [0.42, -0.12],
            [0.5, 0.14],
            [0.53, 0.15],
            [0.53, 0.11],
            [0.45, -0.17],
            [0, -0.17],
          ],
          30,
        ),
        '#c3ccd4',
      ],
    ]),
  rock: () => {
    const g = new T.IcosahedronGeometry(0.48, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i),
        k = 1 + Math.sin(a * 9 + b * 7) * 0.1 + Math.sin(c * 11) * 0.08;
      p.setXYZ(i, a * k, b * k * 0.85, c * k);
    }
    g.computeVertexNormals();
    return bake([[g, '#7d7770']]);
  },
  pudding: () =>
    bake([
      [
        lat(
          [
            [0, -0.3],
            [0.42, -0.3],
            [0.44, -0.25],
            [0.32, 0.22],
            [0.28, 0.25],
            [0, 0.25],
          ],
          28,
        ),
        '#f3cb55',
      ],
      [
        lat(
          [
            [0, 0.24],
            [0.29, 0.24],
            [0.34, 0.14],
            [0.33, 0.2],
            [0.27, 0.3],
            [0, 0.32],
          ],
          28,
        ),
        '#6d3010',
      ],
    ]),
  star: () => {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283 + 1.571,
        r = i % 2 ? 0.23 : 0.5;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    return bake([
      [new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.06, bevelSegments: 2 }), '#ffce2b', at(0, 0, -0.05)],
    ]);
  },
  heart: () => {
    const s = new T.Shape();
    s.moveTo(0, -0.42);
    s.bezierCurveTo(-0.75, 0.05, -0.42, 0.58, 0, 0.22);
    s.bezierCurveTo(0.42, 0.58, 0.75, 0.05, 0, -0.42);
    return bake([
      [new T.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 3 }), '#ff4f86', at(0, 0, -0.06)],
    ]);
  },
  bird: () =>
    bake([
      [S1, '#22406e', at(0, 0, 0, 0, 0, 0, 0.13, 0.12, 0.32)],
      [S1, '#ffffff', at(0, -0.045, 0.04, 0, 0, 0, 0.1, 0.09, 0.24)],
      [S1, '#22406e', at(0.32, 0.03, 0, 0, -0.35, 0.2, 0.3, 0.02, 0.1)],
      [S1, '#22406e', at(-0.32, 0.03, 0, 0, 0.35, -0.2, 0.3, 0.02, 0.1)],
      [new T.ConeGeometry(0.04, 0.12, 8), '#f0a020', at(0, 0, 0.36, Math.PI / 2)],
      [S1, '#22406e', at(0.07, 0, -0.38, 0, 0.3, 0, 0.03, 0.015, 0.16)],
      [S1, '#22406e', at(-0.07, 0, -0.38, 0, -0.3, 0, 0.03, 0.015, 0.16)],
    ]),
  puffy: () =>
    bake(
      [
        [0, 0, 0, 0.3],
        [0.24, 0.05, 0.05, 0.21],
        [-0.25, 0.02, 0, 0.22],
        [0.05, 0.2, 0.1, 0.2],
        [0, -0.05, -0.26, 0.2],
      ].map(([x, y, z, s], i) => [S1, i % 2 ? '#e4ecd8' : '#f4f7ee', at(x, y, z, 0, 0, 0, s)]),
    ),
  umbrella: () => {
    const L = [
      [new T.SphereGeometry(0.55, 12, 6, 0, 6.283, 0, 1.25), '#d23a2a', at(0, -0.12, 0, 0, 0, 0, 1, 0.75, 1)],
      [new T.CylinderGeometry(0.02, 0.02, 0.85, 8), '#5a3a22', at(0, -0.12, 0)],
    ];
    return bake(L);
  },
  ice: () => bake([[new T.BoxGeometry(0.62, 0.62, 0.62), '#a9defa', at(0, 0, 0, 0.2, 0.4, 0)]]),
  bone: () =>
    bake([
      [new T.CapsuleGeometry(0.09, 0.5, 4, 10), '#fbf6e8'],
      ...[
        [0.1, 0.33],
        [-0.1, 0.33],
        [0.1, -0.33],
        [-0.1, -0.33],
      ].map(([x, y]) => [S1, '#fbf6e8', at(x, y, 0, 0, 0, 0, 0.13)]),
    ]),
  box: () =>
    bake([
      [new T.BoxGeometry(0.7, 0.6, 0.7), '#c98d4e'],
      [new T.BoxGeometry(0.72, 0.62, 0.12), '#e23b2a'],
      [new T.BoxGeometry(0.12, 0.62, 0.72), '#e23b2a'],
    ]),
  ball: () =>
    bake([
      [S1, '#ff7a2a', at(0, 0, 0, 0, 0, 0, 0.36)],
      [new T.TorusGeometry(0.36, 0.03, 8, 30), '#fff3df', at(0, 0, 0, 1.2)],
    ]),
};
const EMO = {
  '🍘': 'senbei',
  '🌶️': 'chili',
  '🌰': 'kuri',
  '🐟': 'fish',
  '🦈': 'fish',
  '🍣': 'fish',
  '🍙': 'onigiri',
  '🪣': 'tarai',
  '🪨': 'rock',
  '☄️': 'rock',
  '🗿': 'rock',
  '🗻': 'rock',
  '🍮': 'pudding',
  '🍰': 'pudding',
  '⭐': 'star',
  '✨': 'star',
  '⚡': 'star',
  '🎆': 'star',
  '🎇': 'star',
  '💖': 'heart',
  '💌': 'heart',
  '❤️': 'heart',
  '🐦': 'bird',
  '🦅': 'bird',
  '🦆': 'bird',
  '💨': 'puffy',
  '☁️': 'puffy',
  '❄️': 'ice',
  '🧊': 'ice',
  '☂️': 'umbrella',
  '☔': 'umbrella',
  '🦴': 'bone',
  '🍖': 'bone',
  '🎁': 'box',
  '📦': 'box',
};
const gc = {};
export const propKind = (e) => EMO[e] || 'ball',
  propGeo = (k) => (gc[k] ??= MK[k]()),
  propMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 1.1 });
