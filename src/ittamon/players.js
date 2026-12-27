// 選手の体と銃。走りは収録済みの動き、構えと膝の曲げはその場で計算する
import * as T from 'three';
import { propGeo, propKind, propMat } from './creature.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const cyl = (r0, r1, l, s = 14) => new T.CylinderGeometry(r0, r1, l, s).rotateX(Math.PI / 2);
const at = (g, x, y, z) => g.translate(x, y, z);
const rbox = (w, h, d, r = 0.25) => {
  const g = new T.SphereGeometry(0.5, 14, 10),
    p = g.attributes.position,
    k = (v) => Math.sign(v) * Math.pow(Math.abs(v) * 2, r) * 0.5;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      n = (1 / r) * 2,
      l = Math.pow(Math.pow(Math.abs(x), n) + Math.pow(Math.abs(y), n) + Math.pow(Math.abs(z), n), 1 / n) * 2;
    p.setXYZ(i, (x / l) * w, (y / l) * h, (z / l) * d);
  }
  g.computeVertexNormals();
  return g;
};
export function gunGeos() {
  // 前は-Z
  const main = [
    at(cyl(0.0165, 0.019, 0.13), 0, 0, -0.3),
    at(rbox(0.036, 0.05, 0.25), 0, -0.004, -0.02),
    at(cyl(0.021, 0.021, 0.05), 0, 0, -0.16),
    at(rbox(0.03, 0.075, 0.045), 0, -0.05, -0.115),
    at(rbox(0.026, 0.03, 0.12), 0, 0.026, 0.02),
    at(cyl(0.0185, 0.0185, 0.012), 0, 0, -0.375),
  ];
  const dark = [
    at(cyl(0.0118, 0.0125, 0.24), 0, 0, -0.48),
    at(cyl(0.0145, 0.0145, 0.03), 0, 0, -0.6),
    at(rbox(0.028, 0.115, 0.042).rotateX(-0.28), 0, -0.085, 0.075),
    at(rbox(0.014, 0.01, 0.085), 0, -0.06, 0.02),
    at(rbox(0.033, 0.09, 0.036), 0, -0.085, -0.118),
    at(cyl(0.02, 0.02, 0.05).rotateX(Math.PI / 2), 0, 0.045, -0.045),
    at(rbox(0.04, 0.018, 0.05), 0, 0.036, -0.045),
    at(rbox(0.02, 0.028, 0.05), 0, -0.135, 0.1),
  ];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) dark.push(at(new T.SphereGeometry(0.0035, 5, 4), s * 0.011, 0.004, -0.54 + i * 0.018));
  const tank = [
    at(cyl(0.047, 0.047, 0.15, 18), 0, -0.13, 0.25),
    at(new T.SphereGeometry(0.047, 16, 8), 0, -0.13, 0.325),
    at(new T.SphereGeometry(0.047, 16, 8), 0, -0.13, 0.175),
    at(cyl(0.02, 0.026, 0.05), 0, -0.13, 0.125),
  ];
  // ホッパー（弾の入れ物）
  const h = new T.SphereGeometry(1, 28, 18),
    p = h.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const sq = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.82);
    x = sq(x) * 0.05 * (1 - 0.25 * Math.max(0, -z));
    y = y > 0 ? Math.pow(y, 0.6) * 0.036 : -Math.pow(-y, 1.15) * 0.056;
    z = sq(z) * 0.102;
    p.setXYZ(i, x, y, z);
  }
  h.computeVertexNormals();
  const hop = [at(h, 0, 0.13, -0.01)];
  const lid = [at(rbox(0.074, 0.014, 0.13), 0, 0.166, 0.0), at(rbox(0.04, 0.024, 0.012), 0, 0.115, 0.09), at(rbox(0.03, 0.008, 0.04), 0, 0.173, 0.05)];
  const m = (a) =>
    mergeGeometries(
      a.map((g) => {
        const q = g.index ? g.toNonIndexed() : g;
        for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
        return q;
      }),
    );
  return { main: m(main), dark: m([...dark, ...lid]), tank: m(tank), hop: hop[0] };
}
const grime = (g, w, h, n) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.4 ? '210,200,180' : '22,18,12'},${Math.random() * 0.1})`;
    g.beginPath();
    g.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 30, 1 + Math.random() * 9, Math.random() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < n / 3; i++) {
    g.strokeStyle = `rgba(230,225,210,${Math.random() * 0.3})`;
    g.lineWidth = 0.6 + Math.random();
    const x = Math.random() * w,
      y = Math.random() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.random() * 50 - 25, y + Math.random() * 14 - 7);
    g.stroke();
  }
  for (let i = 0; i < n / 9; i++) {
    g.fillStyle = Math.random() < 0.5 ? '#ffd60a' : '#ff2f8e';
    g.globalAlpha = 0.75;
    g.beginPath();
    g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3.4, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  }
};
const ctex = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const skins = {};
function skin(team) {
  return (skins[team] ??= {
    hop: ctex(1024, 512, (g) => {
      const C = team ? '#6d1511' : '#143560';
      g.fillStyle = C;
      g.fillRect(0, 0, 1024, 512);
      for (const x of [0, 512]) {
        // スモークの窓と継ぎ目
        g.fillStyle = '#0b0d0f';
        g.beginPath();
        g.moveTo(x + 70, 120);
        g.lineTo(x + 300, 104);
        g.lineTo(x + 380, 176);
        g.lineTo(x + 330, 222);
        g.lineTo(x + 110, 222);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(170,200,230,.16)';
        g.fillRect(x + 120, 134, 160, 10);
        for (let i = 0; i < 46; i++) {
          g.fillStyle = team ? 'rgba(255,214,10,.32)' : 'rgba(255,47,142,.34)';
          g.beginPath();
          g.arc(x + 118 + Math.random() * 200, 186 + Math.random() * 28, 9, 0, 7);
          g.fill();
        }
        g.font = '400 50px "Dela Gothic One"';
        g.textAlign = 'center';
        g.fillStyle = '#eef0ee';
        g.fillText('一発', x + 215, 300);
      }
      g.fillStyle = 'rgba(0,0,0,.7)';
      g.fillRect(0, 252, 1024, 4);
      g.fillStyle = 'rgba(255,255,255,.2)';
      g.fillRect(0, 256, 1024, 2);
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(0, 330, 1024, 182);
      grime(g, 1024, 512, 330);
    }),
    met: ctex(512, 512, (g) => {
      const C = team ? '#7e1a15' : '#17477f';
      g.fillStyle = '#1d2226';
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = C;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(i * 128, 512);
        g.lineTo(i * 128 + 70, 0);
        g.lineTo(i * 128 + 118, 0);
        g.lineTo(i * 128 + 48, 512);
        g.fill();
      }
      grime(g, 512, 512, 110);
    }),
    blk: ctex(256, 256, (g) => {
      g.fillStyle = '#24272a';
      g.fillRect(0, 0, 256, 256);
      grime(g, 256, 256, 70);
    }),
  });
}
export function makeGun(geo, team, vm) {
  const g = new T.Group(),
    mk = (q, o) => {
      const m = new T.Mesh(q, new T.MeshStandardMaterial(o));
      m.castShadow = !vm;
      g.add(m);
      return m;
    };
  const K = skin(team);
  mk(geo.main, { map: K.met, metalness: 0.6, roughness: 0.42, envMapIntensity: 1.1 });
  mk(geo.dark, { map: K.blk, metalness: 0.3, roughness: 0.58 });
  mk(geo.tank, { map: K.blk, metalness: 0.55, roughness: 0.34 });
  mk(geo.hop, { map: K.hop, metalness: 0.05, roughness: 0.33 });
  if (vm) {
    const l = new T.Mesh(new T.SphereGeometry(0.0026, 8, 6), new T.MeshBasicMaterial({ color: 0x5dff8a }));
    l.position.set(0, 0.119, 0.0965);
    g.add(l);
    const f = (L) => {
      const G = [];
      const s = L ? -1 : 1;
      G.push(at(rbox(0.052, 0.085, 0.05), 0, 0, 0));
      for (let i = 0; i < 4; i++) G.push(new T.CapsuleGeometry(0.0115, 0.036, 3, 8).rotateZ(1.45).translate(-s * 0.004, 0.03 - i * 0.021, -0.03));
      G.push(new T.CapsuleGeometry(0.0125, 0.04, 3, 8).rotateX(1.2).translate(-s * 0.028, 0.028, 0.0));
      G.push(new T.CapsuleGeometry(0.034, 0.2, 4, 12).rotateX(1.25).translate(s * 0.012, -0.055, 0.15));
      const m = new T.Mesh(
        mergeGeometries(
          G.map((q) => {
            const r = q.index ? q.toNonIndexed() : q;
            return r;
          }),
        ),
        new T.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.85 }),
      );
      const sl = new T.Mesh(new T.CylinderGeometry(0.043, 0.058, 0.34, 14).rotateX(1.25), new T.MeshStandardMaterial({ color: 0x14305c, roughness: 0.8 }));
      sl.position.set(s * 0.02, -0.115, 0.32);
      const st = new T.Mesh(new T.CylinderGeometry(0.0455, 0.0465, 0.03, 14).rotateX(1.25), new T.MeshStandardMaterial({ color: 0xeef4f8, roughness: 0.8 }));
      st.position.set(s * 0.015, -0.072, 0.19);
      const q = new T.Group();
      q.add(m, sl, st);
      return q;
    };
    const r = f(0);
    r.position.set(0.004, -0.085, 0.082);
    const q = f(1);
    q.position.set(-0.004, -0.085, -0.112);
    q.rotation.y = -0.35;
    g.add(r, q);
  }
  return g;
}
const v = () => new T.Vector3(),
  a = v(),
  b = v(),
  c = v(),
  d = v(),
  e = v(),
  f = v(),
  n = v(),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  q3 = new T.Quaternion(),
  UP = new T.Vector3(0, 1, 0),
  M = new T.Matrix4();
const spin = (bone, dq) => {
  bone.getWorldQuaternion(q2);
  bone.parent.getWorldQuaternion(q3).invert();
  bone.quaternion.copy(q3.multiply(dq).multiply(q2));
  bone.updateWorldMatrix(false, true);
};
function ik(U, L, E, t, pole) {
  a.setFromMatrixPosition(U.matrixWorld);
  b.setFromMatrixPosition(L.matrixWorld);
  c.setFromMatrixPosition(E.matrixWorld);
  const la = a.distanceTo(b),
    lb = b.distanceTo(c);
  d.copy(t).sub(a);
  let D = Math.min(d.length(), (la + lb) * 0.995);
  d.normalize();
  const al = (la * la - lb * lb + D * D) / (2 * D),
    h = Math.sqrt(Math.max(0, la * la - al * al));
  e.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  e.multiplyScalar(h).addScaledVector(d, al).add(a);
  f.copy(d).multiplyScalar(D).add(a);
  spin(U, q1.setFromUnitVectors(n.copy(b).sub(a).normalize(), e.sub(a).normalize()));
  b.setFromMatrixPosition(L.matrixWorld);
  c.setFromMatrixPosition(E.matrixWorld);
  spin(L, q1.setFromUnitVectors(c.sub(b).normalize(), f.sub(b).normalize()));
}
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
/* 忍具 */
const steel = () => new T.MeshStandardMaterial({ color: 0x8d94a2, metalness: 0.9, roughness: 0.27 }),
  wrapM = () => new T.MeshStandardMaterial({ color: 0x6a1f1a, roughness: 0.9 });
export function ninjaTool() {
  const g = new T.Group(),
    K = new T.Group(),
    A = (q, m, p, x, y, z) => {
      const o = new T.Mesh(q, m);
      o.position.set(x || 0, y || 0, z || 0);
      o.castShadow = true;
      p.add(o);
      return o;
    };
  const bl = new T.ConeGeometry(0.055, 0.26, 4, 1).rotateX(-Math.PI / 2).scale(1, 0.35, 1);
  A(bl, steel(), K, 0, 0, -0.2);
  A(new T.ConeGeometry(0.055, 0.07, 4).rotateX(Math.PI / 2).scale(1, 0.35, 1), steel(), K, 0, 0, -0.036);
  A(new T.CylinderGeometry(0.013, 0.013, 0.13, 8).rotateX(Math.PI / 2), wrapM(), K, 0, 0, 0.05);
  A(new T.TorusGeometry(0.026, 0.007, 6, 14), steel(), K, 0, 0, 0.14).rotation.y = Math.PI / 2;
  const S = new T.Group(),
    sh = new T.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283,
      r = i % 2 ? 0.036 : 0.13;
    sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const ho = new T.Path();
  ho.absarc(0, 0, 0.017, 0, 6.3, true);
  sh.holes.push(ho);
  A(
    new T.ExtrudeGeometry(sh, { depth: 0.007, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1 }).rotateX(-Math.PI / 2),
    steel(),
    S,
  );
  A(S.children[0].geometry, steel(), S, 0.02, -0.018, 0.03).rotation.y = 0.5;
  const M2 = new T.Group();
  A(new T.SphereGeometry(0.085, 16, 12), new T.MeshStandardMaterial({ color: 0x2a2530, roughness: 0.8 }), M2);
  A(new T.TorusGeometry(0.086, 0.011, 6, 20), wrapM(), M2);
  for (let i = 0; i < 9; i++) {
    const c = A(new T.ConeGeometry(0.013, 0.04, 5), steel(), M2),
      u = 1 - (2 * (i + 0.5)) / 9,
      k = Math.sqrt(1 - u * u),
      t = i * 2.4;
    c.position.set(Math.cos(t) * k * 0.095, u * 0.095, Math.sin(t) * k * 0.095);
    c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), c.position.clone().normalize());
  }
  const F = new T.Group();
  A(new T.CylinderGeometry(0.018, 0.02, 0.95, 10).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x7d8a3a, roughness: 0.5 }), F, 0, 0, -0.2);
  for (const z of [-0.6, -0.3, 0, 0.2]) A(new T.CylinderGeometry(0.022, 0.022, 0.025, 10).rotateX(Math.PI / 2), wrapM(), F, 0, 0, z);
  g.add(K, S, M2, F);
  const L = { pistol: K, auto: S, shot: M2, snipe: F };
  g.show = (w) => {
    for (const k in L) L[k].visible = k === w;
  };
  g.traverse((o) => (o.userData.t = 1));
  K.scale.setScalar(1.7);
  S.scale.setScalar(1.7);
  M2.scale.setScalar(1.7);
  return g;
}
export function ninjaHand(em) {
  const g = new T.Group(),
    sp = new T.Mesh(propGeo('senbei'), propMat),
    t = ninjaTool(),
    h = new T.Group(),
    cl = new T.MeshStandardMaterial({ color: 0x1b1a28, roughness: 0.95 }),
    sk = new T.MeshStandardMaterial({ color: 0xb98660, roughness: 0.75 }),
    A = (q, m, x, y, z) => {
      const o = new T.Mesh(q, m);
      o.position.set(x, y, z);
      h.add(o);
      return o;
    };
  A(rbox(0.062, 0.034, 0.075), sk, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const f = A(new T.CapsuleGeometry(0.0095, 0.04, 3, 8).rotateX(Math.PI / 2), sk, -0.022 + i * 0.0155, -0.006 - (i === 1 ? 0 : 0.003), -0.052);
    f.rotation.x = -0.55 - i * 0.06;
  }
  const th = A(new T.CapsuleGeometry(0.0105, 0.035, 3, 8).rotateX(Math.PI / 2), sk, -0.036, 0.008, -0.02);
  th.rotation.y = -0.5;
  A(new T.CylinderGeometry(0.036, 0.052, 0.32, 14).rotateX(Math.PI / 2), cl, 0, -0.004, 0.2);
  for (let i = 0; i < 5; i++)
    A(new T.TorusGeometry(0.0385 + i * 0.0022, 0.0042, 6, 18), new T.MeshStandardMaterial({ color: 0x4a4660, roughness: 1 }), 0, -0.004, 0.07 + i * 0.035);
  t.scale.setScalar(0.52);
  t.position.set(0, 0.012, -0.075);
  t.visible = false;
  sp.position.set(0, 0.04, -0.075);
  h.add(sp);
  g.add(h);
  h.traverse((o) => {
    o.castShadow = false;
    o.frustumCulled = false;
  });
  g.set = (w, rec, run, bx, by, lx, ly, p) => {
    const E = propGeo(propKind(em(w)));
    if (sp.geometry !== E || !sp.ok) {
      sp.ok = 1;
      sp.geometry = E;
      sp.scale.setScalar(0.1);
      sp.rotation.set(w === 'pistol' ? 1.2 : w === 'snipe' ? 0.2 : -0.5, w === 'snipe' ? 0.4 : 0, 0);
    }
    const k = Math.min(1, Math.max(0, rec)),
      th = Math.sin(k * Math.PI);
    sp.visible = k < 0.45;
    h.position.set(0.15 - th * 0.03 - lx * 0.001 + bx * 0.6, -0.135 + th * 0.01 + ly * 0.001 + by * 0.7 - run * 0.02, -0.36 - th * 0.1);
    h.rotation.set(0.18 - th * 0.35 + run * 0.1, 0.32 + th * 0.05, -0.35 + th * 0.3);
    if (p.cl) {
      h.position.y -= 0.02;
      h.position.x += Math.sin(performance.now() * 0.02) * 0.02;
    }
  };
  return g;
}
export class Body {
  constructor(gltf, mats, geo, team) {
    this.root = new T.Group();
    const m = skClone(gltf.scene);
    this.root.add(m);
    this.b = {};
    this.team = team;
    m.traverse((o) => {
      if (o.isSkinnedMesh) {
        o.material = o.name.includes('visor') ? mats.visor : mats[team];
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;
      }
      if (o.isBone) this.b[o.name.replace(/^mixamorig:?/, '')] = o;
    });
    this.mx = new T.AnimationMixer(m);
    this.act = {};
    for (const k of gltf.animations) {
      const x = (this.act[k.name] = this.mx.clipAction(k));
      x.play();
      x.weight = k.name === 'Idle' ? 1 : 0;
    }
    this.root.updateMatrixWorld(true);
    a.setFromMatrixPosition(this.b.LeftToeBase.matrixWorld);
    b.setFromMatrixPosition(this.b.LeftFoot.matrixWorld);
    a.sub(b);
    this.fwd = Math.atan2(a.x, a.z);
    this.by = null;
    this.w = 0;
    this.h = 0;
    this.rec = 0;
    this.ph = Math.random() * 9;
    if (team < 2) {
      this.gun = makeGun(geo, team);
      this.root.add(this.gun);
    }
  }
  // 忍び装束：黒布の頭巾、色の鉢巻き、首巻き、背中の刀
  dress(col) {
    const g = (this.shi = new T.Group()),
      m = (q, c, o = {}) => {
        const x = new T.Mesh(q, new T.MeshStandardMaterial({ color: c, roughness: 0.95, side: T.DoubleSide, ...o }));
        x.castShadow = true;
        return x;
      },
      K = new T.Color(col).lerp(new T.Color(0x101018), 0.12);
    const h = (this.hd = new T.Group()),
      hood = m(new T.SphereGeometry(0.142, 20, 14), K);
    hood.scale.set(1, 1.14, 1.08);
    const face = m(new T.SphereGeometry(0.137, 16, 10, Math.PI * 0.18, Math.PI * 0.64, 1.28, 0.42), 0xc08a62, { roughness: 0.7 });
    face.scale.set(1, 1.14, 1.12);
    face.position.z = 0.008;
    hood.material.emissive = K.clone().multiplyScalar(0.14);
    const eye = (x) => {
        const e = m(new T.SphereGeometry(0.012, 8, 6), 0x0a0a0a, { roughness: 0.2 });
        e.position.set(x, 0.012, 0.152);
        return e;
      },
      band = m(new T.CylinderGeometry(0.147, 0.147, 0.05, 22, 1, true), 0xffffff);
    band.material.color.set(0x14121c);
    band.position.y = 0.066;
    band.scale.z = 1.08;
    const pl = m(new T.BoxGeometry(0.11, 0.042, 0.012), 0xb8bec8, { metalness: 0.8, roughness: 0.3 });
    pl.position.set(0, 0.066, 0.158);
    const kn = m(new T.PlaneGeometry(0.045, 0.3).translate(0, -0.15, 0), 0xffffff);
    kn.material.color.copy(col);
    kn.position.set(0.02, 0.06, -0.15);
    kn.rotation.x = 0.5;
    this.kn = kn;
    h.add(hood, face, eye(-0.045), eye(0.045), band, pl, kn);
    const n2 = (this.nk = new T.Group()),
      w = m(new T.TorusGeometry(0.105, 0.05, 10, 18).rotateX(Math.PI / 2), 0xffffff);
    w.material.color.copy(col).multiplyScalar(0.8);
    this.tl = [0, 1].map((i) => {
      const G = new T.PlaneGeometry(0.13, 0.85, 1, 7).translate(0, -0.425, 0),
        x = m(G, 0xffffff);
      x.material.color.copy(col).multiplyScalar(0.8);
      x.position.set(i ? 0.05 : -0.05, 0, -0.13);
      n2.add(x);
      return x;
    });
    n2.add(w);
    const sw = m(new T.BoxGeometry(0.035, 0.78, 0.05), 0x14121c, { roughness: 0.4 }),
      hi = m(new T.CylinderGeometry(0.02, 0.02, 0.24, 8), 0x5a1a16),
      gd = m(new T.BoxGeometry(0.075, 0.014, 0.075), 0xb08a3a, { metalness: 0.7, roughness: 0.35 });
    hi.position.y = 0.52;
    gd.position.y = 0.4;
    const k = new T.Group();
    k.add(sw, hi, gd);
    k.position.set(0, -0.24, -0.19);
    k.rotation.z = 0.75;
    n2.add(k);
    g.add(h, n2);
    this.root.parent?.add(g);
    g.visible = false;
    this.mats0 = [];
    this.root.traverse((o) => {
      if (o.isSkinnedMesh) {
        const c = o.material.clone();
        c.color = new T.Color(col).lerp(new T.Color(0x101018), 0.1);
        c.emissive = c.color.clone().multiplyScalar(0.16);
        c.map = null;
        c.normalMap = o.material.normalMap;
        c.roughness = 1;
        c.metalness = 0;
        c.envMapIntensity = 0.7;
        this.mats0.push([o, o.material, c]);
      }
    });
  }
  hold(p) {
    const w = this.nj && p.wp && !p.out && this.root.visible;
    if (!this.it) {
      this.it = new T.Mesh(propGeo('senbei'), propMat);
      this.it.castShadow = true;
      this.it.scale.setScalar(0.36);
      this.root.parent?.add(this.it);
    }
    if (!this.it.parent && this.root.parent) this.root.parent.add(this.it);
    this.it.visible = !!w && !(this.rec > 0.35);
    if (!w) return;
    this.it.geometry = propGeo(propKind({ pistol: '🍘', auto: '🌶️', shot: '🌰', snipe: '🐟' }[p.wp]));
    a.setFromMatrixPosition(this.b.RightHand.matrixWorld);
    this.it.position.copy(a);
    this.it.position.y += 0.07;
    this.it.quaternion.setFromAxisAngle(UP, Math.PI / 2 - p.yaw);
  }
  wear(p, t) {
    this.hold(p);
    const on = !!this.nj && this.root.visible;
    if (this.shi) {
      if (!this.shi.parent && this.root.parent) this.root.parent.add(this.shi);
      this.shi.visible = on;
    }
    if (this.on !== on && this.mats0) {
      this.on = on;
      for (const [o, a2, b2] of this.mats0) o.material = on ? b2 : a2;
    }
    if (!on) return;
    const B = this.b,
      s = this.root.scale.x,
      q = q1.setFromAxisAngle(UP, Math.PI / 2 - p.yaw),
      tilt = q2.setFromAxisAngle(n.set(1, 0, 0), -(p.pitch || 0) * 0.7);
    a.setFromMatrixPosition(B.Head.matrixWorld);
    b.set(0, 0.085 * s, 0.02 * s).applyQuaternion(q);
    this.hd.position.copy(a).add(b);
    this.hd.quaternion.copy(q).multiply(tilt);
    this.hd.scale.setScalar(s);
    a.setFromMatrixPosition(B.Neck.matrixWorld);
    this.nk.position.copy(a);
    this.nk.quaternion.setFromAxisAngle(UP, Math.PI / 2 - this.by);
    if (this.cl > 0.02) this.nk.quaternion.premultiply(q3.setFromAxisAngle(n.set(-Math.sin(this.by), 0, Math.cos(this.by)), this.cl * 1.25));
    this.nk.scale.setScalar(s);
    const sp = Math.min(1, (p.sp || 0) / 7 + (p.air || 0) * 2);
    this.tl.forEach((x, i) => {
      x.rotation.x = 0.22 + sp * 1.15 + Math.sin(t * 9 + i * 1.7 + this.ph) * (0.05 + sp * 0.14);
      const P = x.geometry.attributes.position;
      for (let k = 0; k < P.count; k++) {
        const y = -P.getY(k);
        P.setZ(k, Math.sin(t * 10 - y * 7 + i) * 0.07 * y * (0.3 + sp));
      }
      P.needsUpdate = true;
    });
    this.kn.rotation.x = 0.4 + sp * 0.9 + Math.sin(t * 8 + this.ph) * 0.15;
  }
  update(p, dt, t) {
    this.step(p, dt, t);
    this.wear(p, t);
  }
  step(p, dt, t) {
    const B = this.b,
      sp = p.sp || 0,
      run = (sp > 1.1 && !(p.air > 0.1)) || p.cl ? 1 : 0;
    let face = p.yaw,
      dirn = 1;
    if (sp > 1.1) {
      const r = wrap(p.mv - p.yaw);
      if (Math.abs(r) > 1.9) {
        face = p.mv + Math.PI;
        dirn = -1;
      } else face = p.mv;
    }
    if (this.by === null) this.by = face;
    this.by += wrap(face - this.by) * Math.min(1, dt * 14);
    this.w += (run - this.w) * Math.min(1, dt * 9);
    const slow = p.out || sp < 2.6;
    this.act.Idle.weight = 1 - this.w;
    this.act.Run.weight = slow ? 0 : this.w;
    this.act.Walk.weight = slow ? this.w : 0;
    this.act.Run.timeScale = dirn * Math.min(2.1, sp / 4.6);
    this.act.Walk.timeScale = dirn * Math.min(1.6, sp / 1.5);
    this.mx.update(dt);
    const cr = p.out ? 0 : Math.max(p.c, Math.min(0.75, (p.air || 0) * 4));
    const py = p.y || 0;
    this.cl = (this.cl || 0) + ((p.cl ? 1 : 0) - (this.cl || 0)) * Math.min(1, dt * 12);
    this.root.position.set(p.x + Math.cos(this.by) * this.cl * 0.22, py + this.cl * 0.5, p.z + Math.sin(this.by) * this.cl * 0.22);
    this.root.rotation.set(0, Math.PI / 2 - this.by - this.fwd, 0);
    if (p.fly) {
      this.root.rotation.x = (p.spin || 0) * 1.3;
      this.root.rotation.z = p.spin || 0;
    }
    if (this.cl > 0.02) this.root.quaternion.premultiply(q1.setFromAxisAngle(n.set(-Math.sin(this.by), 0, Math.cos(this.by)), this.cl * 1.25));
    if (p.dv > 0.02 && !p.out) {
      this.root.quaternion.premultiply(q1.setFromAxisAngle(n.set(-Math.sin(this.by), 0, Math.cos(this.by)), -1.25 * p.dv));
      this.root.position.x -= Math.cos(this.by) * 0.75 * p.dv;
      this.root.position.z -= Math.sin(this.by) * 0.75 * p.dv;
      this.root.position.y += 0.18 * p.dv;
    }
    this.root.updateMatrixWorld(true);
    // 体の向き: yawは x=cos, z=sin
    const bx = Math.cos(this.by),
      bz = Math.sin(this.by),
      rx = -bz,
      rz = bx;
    const drop = (0.07 + cr * 0.36) * (1 - this.w * 0.62) + this.w * 0.05;
    const lf = v().setFromMatrixPosition(B.LeftFoot.matrixWorld),
      rf = v().setFromMatrixPosition(B.RightFoot.matrixWorld),
      k = 1 - this.w,
      sd = (0.12 + cr * 0.17) * k;
    lf.x += bx * sd - rx * 0.05 * k;
    lf.z += bz * sd - rz * 0.05 * k;
    rf.x -= bx * (sd + cr * 0.06 * k) - rx * 0.05 * k;
    rf.z -= bz * (sd + cr * 0.06 * k) - rz * 0.05 * k;
    if (cr > 0.6) rf.y += 0.05 * k;
    const hp = v().setFromMatrixPosition(B.Hips.matrixWorld);
    hp.y -= drop;
    const ln = p.lean || 0;
    hp.x += rx * ln * 0.12 - bx * cr * 0.08 * k;
    hp.z += rz * ln * 0.12 - bz * cr * 0.08 * k;
    B.Hips.parent.worldToLocal(hp);
    B.Hips.position.copy(hp);
    B.Hips.updateWorldMatrix(false, true);
    const kn = v().set(bx, 0.1, bz);
    ik(B.LeftUpLeg, B.LeftLeg, B.LeftFoot, lf, kn);
    ik(B.RightUpLeg, B.RightLeg, B.RightFoot, rf, kn);
    if (!p.out) {
      const ay = p.yaw,
        cy = Math.cos(ay),
        sy = Math.sin(ay),
        R0 = v().set(-sy, 0, cy);
      const lean = 0.16 + cr * 0.28 + this.w * 0.12;
      spin(B.Spine, q1.setFromAxisAngle(v().set(-sy, 0, cy), -lean));
      let tw = wrap(ay - this.by);
      tw = Math.max(-1.5, Math.min(1.5, tw));
      for (const s of [B.Spine, B.Spine1, B.Spine2]) spin(s, q1.setFromAxisAngle(UP, -tw / 3 - 0.12));
      if (ln) spin(B.Spine1, q1.setFromAxisAngle(v().set(cy, 0, sy), ln * 0.38));
      // 頭は狙う先を見る
      const F = v().set(cy * Math.cos(p.pitch), Math.sin(p.pitch), sy * Math.cos(p.pitch));
      spin(B.Head, q1.setFromAxisAngle(R0, lean * 0.85 + p.pitch * 0.6));
      spin(B.Neck, q1.setFromAxisAngle(UP, 0.25));
      const sh = v().setFromMatrixPosition(B.RightArm.matrixWorld),
        hd = v().setFromMatrixPosition(B.Head.matrixWorld);
      this.rec = Math.max(0, this.rec - dt * 9);
      const U = v().crossVectors(R0, F);
      const g = sh
        .lerp(hd, 0.32)
        .addScaledVector(F, 0.33 - this.rec * 0.018)
        .addScaledVector(U, -0.03);
      M.makeBasis(R0, U, F.clone().negate());
      this.gun.quaternion.setFromRotationMatrix(M);
      this.root.getWorldQuaternion(q2);
      this.gun.quaternion.premultiply(q2.invert());
      this.gun.position.copy(this.root.worldToLocal(g.clone()));
      this.gp = g.clone().addScaledVector(F, 0.6);
      const o = (z, y, x) => g.clone().addScaledVector(F, z).addScaledVector(U, y).addScaledVector(R0, x);
      if (p.wp !== null && !this.nj) ik(B.RightArm, B.RightForeArm, B.RightHand, o(-0.17, -0.09, 0.02), v().set(-sy * 0.7 - cy * 0.2, -1, cy * 0.7 - sy * 0.2));
      if (p.wp !== null && !this.nj) ik(B.LeftArm, B.LeftForeArm, B.LeftHand, o(0.05, -0.12, -0.02), v().set(sy * 0.5, -1, -cy * 0.5));
      if (this.nj && !p.cl && p.wp) {
        const w = this.rec;
        ik(
          B.RightArm,
          B.RightForeArm,
          B.RightHand,
          o(w > 0.05 ? 0.32 : -0.12, w > 0.05 ? -0.02 : 0.02, w > 0.05 ? -0.04 : 0.16),
          v().set(-sy * 0.6, -1, cy * 0.6),
        );
      }
    } else {
      const hd = v().setFromMatrixPosition(B.Head.matrixWorld);
      ik(B.RightArm, B.RightForeArm, B.RightHand, hd.clone().add(v().set(rx * 0.16, 0.5 + Math.sin(t * 6 + this.ph) * 0.02, rz * 0.16)), v().set(rx, 0, rz));
      if (this.gun) {
        const h = v().setFromMatrixPosition(B.LeftHand.matrixWorld);
        this.gun.position.copy(this.root.worldToLocal(h));
        this.gun.rotation.set(-1.2, 0, 0);
      }
    }
  }
}
