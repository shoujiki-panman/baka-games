// 会場：空、芝、バルーン、網、観客、塗料の跡
import * as T from 'three';
import { solids, build, hitAt, normal, ymode } from './solid.js';
import { buildSato } from './sato.js';
import { buildTown, plan } from './town.js';
export let FX = 23,
  FZ = 17,
  STAGE = 0; // 競技エリアの半分の大きさ(m)と、いまの会場（0=競技場 1=町）
const R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
export const tex = (c, srgb = true) => {
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/* ---------- バルーンの形。見た目と当たり判定を同じ式で作る ---------- */
const P = {
  // n:角ばり  k:縁の丸み  s(t):高さごとの太さ
  can: { n: 2, k: 7, s: () => 1 },
  brick: { n: 4.6, k: 6, s: (t) => 1 + 0.05 * Math.sin(t * 3.14) },
  dorito: { n: 2.7, k: 5, s: (t) => 1 - 0.86 * t },
  temple: { n: 4, k: 6, s: (t) => 1 - 0.42 * t * t - 0.06 * t },
  tower: { n: 4.2, k: 7, s: (t) => 1 - 0.2 * t },
  beam: { n: 2.5, k: 9, s: () => 1 },
};
const half = [
  // [種類, x, z, 半幅x, 半幅z, 高さ, 色]
  ['can', -17.4, 0, 0.82, 0.82, 1.85, 0],
  ['brick', -14, 8, 0.55, 0.95, 1.55, 1],
  ['brick', -14, -7.4, 0.55, 0.95, 1.55, 0],
  ['can', -16.6, 14.2, 0.72, 0.72, 1.7, 1],
  ['temple', -16.2, -13.8, 0.8, 1.2, 1.4, 0],
  ['dorito', -11, 13.6, 1, 1.05, 1.65, 0],
  ['dorito', -6.6, 14.6, 1, 1.05, 1.55, 1],
  ['dorito', -2.4, 13.4, 0.9, 0.95, 1.45, 0],
  ['temple', -9.6, 4.2, 0.85, 1.35, 1.45, 1],
  ['can', -10.2, -3.2, 0.78, 0.78, 1.8, 1],
  ['brick', -5, 7.6, 0.5, 0.85, 1.45, 0],
  ['dorito', -4.6, -4.6, 0.95, 1, 1.5, 0],
  ['temple', -6.2, -9.4, 0.75, 1.15, 1.3, 1],
  ['beam', -10.2, -14.2, 2, 0.44, 0.86, 0],
  ['beam', -5.6, -14.2, 2, 0.44, 0.86, 1],
];
const yard = [
  // 町の校庭に置くバルーン
  ['can', -6.4, -5, 0.82, 0.82, 1.85, 0],
  ['brick', -13, 6, 0.55, 0.95, 1.55, 1],
  ['dorito', -10, -9.6, 1, 1.05, 1.6, 0],
  ['temple', -18, -2, 0.85, 1.35, 1.45, 1],
  ['brick', -23, 6.6, 0.55, 0.95, 1.55, 0],
  ['dorito', -17, 10.6, 1, 1.05, 1.6, 1],
  ['can', -26, -9, 0.78, 0.78, 1.8, 1],
  ['temple', -24.6, 1, 0.8, 1.2, 1.4, 0],
  ['dorito', -34.2, -9.4, 1, 1.05, 1.6, 0],
  ['can', -49.6, -3, 0.82, 0.82, 1.85, 1],
  ['brick', -51.4, 3.6, 0.55, 0.95, 1.55, 0],
  ['dorito', -6.4, 3, 0.95, 1, 1.5, 1],
];
export const bunkers = [];
const edge = (t, k) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), k)), 1 / k);
function setBunkers(n) {
  bunkers.length = 0;
  for (const b of n ? yard : half) for (const m of [1, -1]) bunkers.push({ ty: b[0], x: b[1] * m, z: b[2], a: b[3], b: b[4], h: b[5], c: b[6] });
  bunkers.push(
    ...(n
      ? [
          { ty: 'tower', x: 0, z: -0.4, a: 0.75, b: 1.6, h: 2.15, c: 0 },
          { ty: 'can', x: 0, z: 9.4, a: 0.75, b: 0.75, h: 1.8, c: 0 },
          { ty: 'temple', x: 0, z: -10.4, a: 1.3, b: 0.8, h: 1.4, c: 1 },
        ]
      : [
          { ty: 'tower', x: 0, z: 0.4, a: 0.75, b: 1.6, h: 2.15, c: 0 },
          { ty: 'beam', x: 0, z: -14.2, a: 2.1, b: 0.44, h: 0.86, c: 0 },
          { ty: 'can', x: 0, z: 9.6, a: 0.7, b: 0.7, h: 1.7, c: 1 },
          { ty: 'temple', x: 0, z: -8.2, a: 0.8, b: 1.1, h: 1.35, c: 0 },
        ]),
  );
  solids.length = 0;
  for (const b of bunkers) {
    b.p = P[b.ty];
    b.r = Math.hypot(b.a, b.b, b.h / 2) + 0.05;
    b.k = 'bal';
    b.x0 = b.x - b.a * 1.06;
    b.x1 = b.x + b.a * 1.06;
    b.z0 = b.z - b.b * 1.06;
    b.z1 = b.z + b.b * 1.06;
    b.y0 = 0;
    b.y1 = b.h;
    solids.push(b);
  }
}
function bunkerGeo(b, hi) {
  const nu = hi ? 44 : 28,
    nt = hi ? 26 : 16,
    pos = [],
    uv = [],
    col = [],
    idx = [],
    beam = b.ty === 'beam';
  for (let j = 0; j <= nt; j++) {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * j) / nt);
    for (let i = 0; i <= nu; i++) {
      const th = (i / nu) * Math.PI * 2,
        c = Math.cos(th),
        s = Math.sin(th),
        n = b.p.n;
      const rr = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n),
        e = b.p.s(t) * edge(t, b.p.k);
      let x, y, z;
      if (beam) {
        x = (t * 2 - 1) * b.a;
        y = b.h / 2 + (s * rr * e * b.h) / 2;
        z = c * rr * e * b.b;
      } else {
        x = c * rr * e * b.a;
        z = s * rr * e * b.b;
        y = t * b.h;
      }
      pos.push(x, y, z);
      uv.push(1 - i / nu, t);
      const g = Math.min(1, 0.42 + 0.58 * Math.pow(Math.max(0, y) / 0.55, 0.7));
      col.push(g, g * 0.985, g * 0.96);
    }
  }
  const w = nu + 1;
  for (let j = 0; j < nt; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * w + i,
        d = a + w;
      beam ? idx.push(a, a + 1, d, d, a + 1, d + 1) : idx.push(a, d, a + 1, d, d + 1, a + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let j = 0; j <= nt; j++) {
    const a = j * w,
      z = a + nu,
      v = new T.Vector3(N.getX(a) + N.getX(z), N.getY(a) + N.getY(z), N.getZ(a) + N.getZ(z)).normalize();
    N.setXYZ(a, v.x, v.y, v.z);
    N.setXYZ(z, v.x, v.y, v.z);
  }
  // 向きの確認（裏返っていたら直す）
  const m = Math.floor(nt / 2) * w + 5,
    o = pos[m * 3] * N.getX(m) + (pos[m * 3 + 1] - b.h / 2) * N.getY(m) + pos[m * 3 + 2] * N.getZ(m);
  if (o < 0) {
    for (let i = 0; i < idx.length; i += 3) {
      const q = idx[i];
      idx[i] = idx[i + 1];
      idx[i + 1] = q;
    }
    g.setIndex(idx);
    for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  }
  return g;
}
const TEAL = '#0d7f84',
  CREAM = '#d9cfb8',
  INK = '#10262b',
  CORAL = '#e4572e';
function vinyl(ty, c) {
  const [k, g] = cv(1024, 512),
    main = c ? CREAM : TEAL,
    sub = c ? TEAL : CREAM;
  g.fillStyle = main;
  g.fillRect(0, 0, 1024, 512);
  if (ty === 'beam') {
    g.fillStyle = sub;
    g.fillRect(0, 0, 1024, 70);
    g.fillRect(0, 442, 1024, 70);
  } else if (ty === 'dorito') {
    g.fillStyle = sub;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(i * 256 + 64, 512);
      g.lineTo(i * 256 + 128, 250);
      g.lineTo(i * 256 + 192, 512);
      g.fill();
    }
  } else {
    g.fillStyle = sub;
    g.fillRect(0, 0, 1024, 62);
    g.fillRect(0, 440, 1024, 72);
    g.fillStyle = CORAL;
    g.fillRect(0, 434, 1024, 8);
    g.fillRect(0, 62, 1024, 7);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) {
    const x = i * 256 + 128;
    g.save();
    if (ty === 'beam') {
      g.translate(x, 256);
      g.rotate(Math.PI / 2);
      g.scale(-1, 1);
      g.fillStyle = c ? INK : '#fff';
      g.font = '400 78px "Dela Gothic One",sans-serif';
      g.scale(1, 0.62);
      g.fillText('言ったもん勝ち', 0, 0);
    } else {
      g.translate(x, ty === 'dorito' ? 330 : 250);
      g.scale(1, -1);
      g.fillStyle = c ? CORAL : '#fff';
      g.font = '400 ' + (ty === 'dorito' ? 58 : 92) + 'px "Dela Gothic One",sans-serif';
      g.scale(ty === 'tower' ? 0.75 : 0.9, 1);
      g.fillText('勝ち', 0, 0);
      if (ty !== 'dorito') {
        g.font = '400 26px "Dela Gothic One",sans-serif';
        g.fillStyle = c ? INK : CREAM;
        g.fillText('SAY IT WIN IT', 0, -72 * -1);
      }
    }
    g.restore();
  }
  // 溶着の継ぎ目
  for (let i = 0; i < 8; i++) {
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(i * 128, 0, 2, 512);
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(i * 128 + 2, 0, 2, 512);
  }
  // 日焼けと汚れ
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(${R() < 0.72 ? '70,52,30' : '255,255,255'},${R(0.085)})`;
    g.beginPath();
    g.ellipse(R(1024), R(512), R(4, 60), R(2, 22), R(3), 0, 7);
    g.fill();
  }
  const y0 = ty === 'beam' ? 0 : 1;
  if (y0) {
    const q = g.createLinearGradient(0, 0, 0, 130);
    q.addColorStop(0, 'rgba(78,56,28,.75)');
    q.addColorStop(1, 'rgba(78,56,28,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 1024, 130);
  }
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = `rgba(60,45,30,${R(0.04, 0.2)})`;
    g.lineWidth = R(1, 3);
    const x = R(1024),
      y = R(300);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + R(-30, 30), y + R(-12, 12));
    g.stroke();
  }
  const t = tex(k);
  t.flipY = false;
  t.wrapS = T.RepeatWrapping;
  return t;
}
function wrinkle() {
  const [k, g] = cv(512, 512);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 26; j++) {
      const y = j * 20 + R(10),
        x = i * 64;
      const q = g.createLinearGradient(x - 26, 0, x + 26, 0);
      const a = R(0.1, 0.5);
      q.addColorStop(0, 'rgba(60,60,60,0)');
      q.addColorStop(0.5, `rgba(40,40,40,${a})`);
      q.addColorStop(1, 'rgba(60,60,60,0)');
      g.fillStyle = q;
      g.save();
      g.translate(x, y);
      g.rotate(R(-0.25, 0.25));
      g.translate(-x, -y);
      g.fillRect(x - 26, y, 52, R(2, 5));
      g.restore();
    }
  g.filter = 'blur(2px)';
  g.drawImage(k, 0, 0);
  g.filter = 'none';
  const t = tex(k, false);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
/* ---------- 塗料のはね ---------- */
function splatAtlas() {
  // 4種類を横に並べる。白い形だけ
  const [k, g] = cv(1024, 256);
  g.fillStyle = '#fff';
  for (let s = 0; s < 4; s++) {
    const cx = s * 256 + 128,
      cy = 118;
    const blob = (x, y, r) => {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
    blob(cx, cy, R(26, 34));
    for (let i = 0; i < 9; i++) {
      const a = R(6.3),
        d = R(14, 34);
      blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, R(9, 20));
    }
    for (let i = 0; i < 26; i++) {
      const a = R(6.3),
        d = R(40, 104),
        r = R(1.5, 8) * (1 - d / 150);
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 2.4, r, a, 0, 7);
      g.fill();
      if (R() < 0.4) {
        g.lineWidth = R(1, 4);
        g.strokeStyle = '#fff';
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
        g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
        g.stroke();
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = cx + R(-34, 34),
        l = R(26, 88);
      g.fillRect(x - 1.6, cy, 3.4, l);
      blob(x, cy + l, 3.4);
    }
  }
  return tex(k, false);
}
export const PAINT = [new T.Color('#ff2f8e'), new T.Color('#ffd60a')]; // 藍の弾はピンク、緋の弾は黄

let sky, env, grass, envT;
export async function buildWorld(renderer, scene, q, load, stage = 0) {
  STAGE = stage;
  FX = [23, 60, 110, 90][stage];
  FZ = [17, 42, 80, 66][stage];
  ymode(false);
  const wide = !!stage,
    big = stage === 2,
    root = new T.Group();
  scene.add(root);
  setBunkers(stage);
  const got = (t, f) => t || load(f);
  [sky, env, grass] = await Promise.all([stage === 3 ? sky : got(sky, 'sky.jpg'), got(env, 'env.jpg'), got(grass, 'grass.jpg')]);
  for (const t of [sky, env, grass]) if (t) t.colorSpace = T.SRGBColorSpace;
  if (sky) sky.mapping = T.EquirectangularReflectionMapping;
  env.mapping = T.EquirectangularReflectionMapping;
  grass.wrapS = grass.wrapT = T.RepeatWrapping;
  grass.anisotropy = q.hi ? 8 : 2;
  if (!envT) {
    envT = new T.PMREMGenerator(renderer).fromEquirectangular(env).texture;
    env.dispose();
  }
  const e = envT;
  if (stage === 3) {
    bunkers.length = 0;
    scene.backgroundRotation.set(0, 0, 0);
    return buildSato(renderer, scene, q, { tex, grass, env: e, splatAtlas, FX, FZ });
  }
  const rot = -0.42;
  scene.background = sky;
  scene.environment = e;
  scene.environmentIntensity = wide ? 2.05 : 1.35;
  scene.backgroundRotation.set(0, rot, 0);
  scene.environmentRotation.set(0, rot, 0);
  scene.fog = new T.FogExp2(0xc9b48c, 0.0042);
  // 太陽（写真の太陽と同じ方角。影が長すぎないよう高さだけ少し上げる）
  const az = 0.635 - rot,
    sd = new T.Vector3(Math.cos(az) * 0.93, 0.36, Math.sin(az) * 0.93).normalize();
  const sun = new T.DirectionalLight(0xffd9a0, 4.3);
  sun.position.copy(sd).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(q.hi ? 3072 : 1024, q.hi ? 3072 : 1024);
  const sc = sun.shadow.camera;
  sc.left = wide ? -34 : -27;
  sc.right = wide ? 34 : 27;
  sc.top = wide ? 20 : 16;
  sc.bottom = wide ? -20 : -15;
  sc.near = 5;
  sc.far = wide ? 150 : 110;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  root.add(sun, sun.target);

  /* 芝：写真の芝の上に、線・土・塗料を焼き付ける層を重ねる */
  const OW = q.hi ? 2048 : 1280,
    OH = (OW * 3) / 4,
    OX = big ? 240 : wide ? 134 : 56,
    OZ = big ? 180 : wide ? 100.5 : 42;
  const rt = new T.WebGLRenderTarget(OW, OH, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  rt.texture.anisotropy = 8;
  const os = new T.Scene(),
    oc = new T.OrthographicCamera(-OX / 2, OX / 2, OZ / 2, -OZ / 2, -1, 1);
  const [lc, lg] = cv(2048, 1536);
  const X = (x) => (x / OX + 0.5) * 2048,
    Z = (z) => (z / OZ + 0.5) * 1536,
    S = 2048 / OX;
  const soil = (x, z, r, a) => {
    const g = lg.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * S);
    g.addColorStop(0, `rgba(92,68,42,${a})`);
    g.addColorStop(0.6, `rgba(98,74,46,${a * 0.55})`);
    g.addColorStop(1, 'rgba(98,74,46,0)');
    lg.fillStyle = g;
    lg.fillRect(X(x) - r * S, Z(z) - r * S, r * 2 * S, r * 2 * S);
  };
  if (wide) {
    // 校庭は土。白線のトラックと、よく通る道
    for (let i = 0; i < 900; i++) soil(R(-33, 33), R(-12.5, 11.5), R(1.5, 4), R(0.1, 0.3));
    for (let i = 0; i < 500; i++) {
      soil(R(-60, 60), R(-3, 3) + Math.sin(i) * 2, R(1, 2.4), R(0.05, 0.2));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 120; i++) soil(s * R(53, 61), R(-5, 5), R(0.8, 2), R(0.1, 0.26));
    lg.strokeStyle = 'rgba(236,232,218,.75)';
    lg.lineWidth = 0.12 * S;
    for (const k of [0, 1.6, 3.2]) {
      lg.beginPath();
      lg.ellipse(X(0), Z(-0.6), (24 - k) * S, (10.6 - k * 0.8) * S, 0, 0, 7);
      lg.stroke();
    }
  }
  for (const b of bunkers) {
    for (let i = 0; i < 10; i++) {
      const s = b.x < 0 ? -1 : b.x > 0 ? 1 : R() < 0.5 ? -1 : 1;
      soil(b.x + s * R(0.3, 1.5), b.z + R(-b.b - 0.8, b.b + 0.8), R(0.5, 1.3), R(0.2, 0.5));
    }
    if (b.x && !wide)
      for (let i = 0; i < 22; i++) {
        const f = i / 22,
          sx = Math.sign(b.x) * 22.5;
        soil(sx + (b.x - sx) * f + R(-0.5, 0.5), b.z * f + R(-0.6, 0.6), R(0.35, 1), R(0.06, 0.2));
      }
  }
  if (!wide) {
    for (const s of [-1, 1]) for (let i = 0; i < 40; i++) soil(s * R(20.6, 23.4), R(-3.4, 3.4), R(0.5, 1.3), R(0.1, 0.26));
    lg.strokeStyle = 'rgba(240,238,226,.88)';
    lg.lineWidth = 0.11 * S;
    lg.strokeRect(X(-FX - 0.6), Z(-FZ), (FX * 2 + 1.2) * S, FZ * 2 * S);
    lg.lineWidth = 0.09 * S;
    lg.beginPath();
    lg.moveTo(X(0), Z(-FZ));
    lg.lineTo(X(0), Z(FZ));
    lg.stroke();
    for (let i = -4; i <= 4; i++) {
      for (const s of [-1, 1]) {
        lg.fillStyle = 'rgba(240,238,226,.88)';
        lg.fillRect(X(i * 5) - 0.05 * S, s > 0 ? Z(FZ - 1.1) : Z(-FZ), 0.1 * S, 1.1 * S);
        lg.save();
        lg.translate(X(i * 5), Z(s * (FZ - 1.9)));
        if (s < 0) lg.rotate(Math.PI);
        lg.font = `400 ${1.15 * S}px "Dela Gothic One",sans-serif`;
        lg.textAlign = 'center';
        lg.textBaseline = 'middle';
        lg.fillText(String((5 - Math.abs(i)) * 10), 0, 0);
        lg.restore();
      }
    }
  }
  for (let i = 0; i < 2600; i++) {
    lg.globalCompositeOperation = 'destination-out';
    lg.fillStyle = `rgba(0,0,0,${R(0.5)})`;
    lg.fillRect(R(2048), R(1536), R(1, 5), R(1, 5));
  }
  lg.globalCompositeOperation = 'source-over';
  const quad = new T.Mesh(new T.PlaneGeometry(OX, OZ), new T.MeshBasicMaterial({ map: tex(lc), transparent: true, depthTest: false, toneMapped: false }));
  const atlas = splatAtlas();
  const dotTex = (() => {
    const [k, g] = cv(64, 64);
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return tex(k, false);
  })();
  const splatMat = (o = {}) => {
    const m = new (o.lit ? T.MeshStandardMaterial : T.MeshBasicMaterial)(o.lit ? { roughness: 0.28, envMapIntensity: 1.2 } : { toneMapped: false });
    m.map = atlas;
    m.transparent = true;
    m.depthWrite = false;
    m.depthTest = !!o.lit;
    m.side = T.DoubleSide;
    m.polygonOffset = !!o.lit;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute float cell;varying float vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=cell;');
      s.fragmentShader =
        'varying float vC;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          'float aa=texture2D(map,vec2((vMapUv.x+vC)*.25,vMapUv.y)).a;if(aa<.12)discard;diffuseColor.a*=smoothstep(.12,.6,aa);',
        );
    };
    return m;
  };
  const inst = (n, mat, dyn = true) => {
    const g = new T.PlaneGeometry(1, 1);
    g.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(n), 1));
    const m = new T.InstancedMesh(g, mat, n);
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    m.count = 0;
    m.frustumCulled = false;
    return m;
  };
  const oSpl = inst(64, splatMat()),
    oDotM = new T.MeshBasicMaterial({ map: dotTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 1 });
  const oDot = new T.InstancedMesh(new T.PlaneGeometry(1, 1), oDotM, 64);
  oDot.instanceColor = new T.InstancedBufferAttribute(new Float32Array(64 * 3), 3);
  oDot.count = 0;
  oDot.frustumCulled = false;
  oDotM.opacity = 0.05;
  os.add(quad, oDot, oSpl);
  const drawOver = () => {
    const p = renderer.getRenderTarget(),
      ac = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(rt);
    renderer.render(os, oc);
    renderer.setRenderTarget(p);
    renderer.autoClear = ac;
  };
  {
    const p = renderer.getClearAlpha();
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.setClearColor(0, p);
    renderer.setRenderTarget(null);
    drawOver();
    quad.visible = false;
  }
  const M = new T.Matrix4(),
    Q = new T.Quaternion(),
    V = new T.Vector3(),
    W = new T.Vector3(),
    E3 = new T.Euler();
  const stamp = (m, x, z, s, c, cell) => {
    if (m.count >= 64) return;
    const i = m.count++;
    M.compose(V.set(x, -z, 0), Q.setFromEuler(E3.set(0, 0, R(6.3))), W.set(s, s, 1));
    m.setMatrixAt(i, M);
    m.setColorAt(i, c);
    if (cell !== undefined) {
      m.geometry.attributes.cell.setX(i, cell);
      m.geometry.attributes.cell.needsUpdate = true;
    }
    m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  };
  const SOIL = new T.Color('#5c442a');
  const gm = new T.MeshStandardMaterial({ map: grass, roughness: 1, envMapIntensity: 0.7, transparent: true });
  gm.customProgramCacheKey = () => 'g' + stage;
  gm.onBeforeCompile = (s) => {
    s.uniforms.tO = { value: rt.texture };
    s.vertexShader = 'varying vec2 wP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=vec2(position.x,-position.y);');
    s.fragmentShader =
      'varying vec2 wP;uniform sampler2D tO;float wet;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     vec3 g1=texture2D(map,wP*.31).rgb,g2=texture2D(map,wP.yx*.093+.37).rgb,g3=textureLod(map,wP*.011,5.).rgb,g4=textureLod(map,wP.yx*.05+.2,6.).rgb;
     float d1=dot(g1,vec3(.35,.5,.15)),d2=dot(g2,vec3(.35,.5,.15));
     float mac=clamp((g3.g-g3.r)*2.2+(g4.g-.32)*1.6,0.,1.);
     vec3 lush=vec3(.15,.225,.05),dry=vec3(.30,.27,.115);
     vec3 gr=mix(dry,lush,clamp(mac*1.1+.12,0.,1.))*(.22+d1*4.4)*(.62+d2*2.);
     vec2 ou=vec2(wP.x/${OX.toFixed(1)}+.5,.5-wP.y/${OZ.toFixed(1)});
     vec4 o=vec4(0.);if(ou.x>0.&&ou.x<1.&&ou.y>0.&&ou.y<1.)o=texture2D(tO,ou);
     float cover=clamp(o.a*(.78+d1*1.5),0.,1.);
     vec3 oc=o.a>.001?o.rgb/max(o.a,.02):vec3(0.);
     vec3 col=mix(gr,oc*(.55+d1*2.9),cover);
     float sat=max(max(oc.r,oc.g),oc.b)-min(min(oc.r,oc.g),oc.b);wet=o.a*smoothstep(.3,.7,sat);
     diffuseColor.rgb=col;float rr=length(wP*vec2(1.,1.12));diffuseColor.a=1.-smoothstep(${big ? '165.,225.' : wide ? '98.,140.' : '44.,74.'},rr);`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(1.,.45,wet);');
  };
  const ground = new T.Mesh(new T.PlaneGeometry(500, 500, 1, 1), gm);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -1;
  root.add(ground);

  /* バルーン */
  const bump = wrinkle(),
    mats = {};
  for (const b of bunkers) {
    const k = b.ty + b.c;
    mats[k] ??= new T.MeshStandardMaterial({ map: vinyl(b.ty, b.c), bumpMap: bump, bumpScale: 5, roughness: 0.36, envMapIntensity: 1.15, vertexColors: true });
    const m = new T.Mesh(bunkerGeo(b, q.hi), mats[k]);
    m.position.set(b.x, 0, b.z);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  }
  const ao = (() => {
    const [k, g] = cv(128, 128);
    const r = g.createRadialGradient(64, 64, 20, 64, 64, 64);
    r.addColorStop(0, 'rgba(10,8,4,.8)');
    r.addColorStop(0.45, 'rgba(10,8,4,.55)');
    r.addColorStop(1, 'rgba(10,8,4,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return tex(k);
  })();
  const aoM = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: ao, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, fog: false }),
    bunkers.length + 14,
  );
  bunkers.forEach((b, i) => aoM.setMatrixAt(i, M.compose(V.set(b.x, 0.012, b.z), Q.identity(), W.set(b.a * 2.9, 1, b.b * 2.9))));
  aoM.frustumCulled = false;
  root.add(aoM);
  // ペグとロープ
  const pegG = new T.BoxGeometry(0.03, 0.04, 0.09),
    pegs = new T.InstancedMesh(pegG, new T.MeshStandardMaterial({ color: 0x15181a, roughness: 0.7 }), bunkers.length * 4);
  let pi = 0;
  for (const b of bunkers)
    for (const [sx, sz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      pegs.setMatrixAt(
        pi++,
        M.compose(V.set(b.x + sx * b.a * 0.82, 0.03, b.z + sz * (b.b + 0.05)), Q.setFromEuler(E3.set(0, R(-0.5, 0.5), 0)), W.set(1, 1, 1)),
      );
  root.add(pegs);

  /* 落ちて転がっている弾 */
  const nb = q.hi ? 520 : 140,
    lb = new T.InstancedMesh(new T.SphereGeometry(0.0125, 8, 6), new T.MeshStandardMaterial({ roughness: 0.25 }), nb);
  const bc = ['#ff2f8e', '#ffd60a', '#3ec7ff', '#ff7a1a', '#7bd63a'].map((c) => new T.Color(c));
  for (let i = 0; i < nb; i++) {
    const b = bunkers[(Math.random() * bunkers.length) | 0],
      s = R() < 0.65;
    lb.setMatrixAt(i, M.compose(V.set(s ? b.x + R(-2, 2) : R(-FX, FX), 0.012, s ? b.z + R(-2, 2) : R(-FZ, FZ)), Q.identity(), W.setScalar(R(0.9, 1.2))));
    lb.setColorAt(i, bc[(Math.random() * 5) | 0]);
  }
  root.add(lb);

  /* 網と柱・横断幕 */
  if (wide) buildTown(root, q, tex, big);
  build(FX, FZ, big ? 0.8 : wide ? 0.6 : 0.5);
  const NX = FX + 3.5,
    NZ = FZ + 3,
    H = 6.4,
    dark = new T.MeshStandardMaterial({ color: 0x17191b, roughness: 0.55, metalness: 0.4 });
  const [nc, ng] = cv(64, 64);
  ng.strokeStyle = 'rgba(18,20,20,.85)';
  ng.lineWidth = 2.4;
  ng.strokeRect(0, 0, 64, 64);
  const nt = tex(nc);
  nt.wrapS = nt.wrapT = T.RepeatWrapping;
  const poles = [];
  const net = (x0, z0, x1, z1, n) => {
    const L = Math.hypot(x1 - x0, z1 - z0),
      g = new T.PlaneGeometry(L, H, n * 6, 8),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) / L + 0.5) * n,
        f = u - Math.floor(u),
        v = p.getY(i) / H + 0.5;
      p.setY(i, p.getY(i) - Math.sin(f * Math.PI) * 0.42 * v);
    }
    const u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L * 7, u.getY(i) * H * 7);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: nt, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: 0.75 }));
    m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2);
    m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    root.add(m);
    const pts = [];
    for (let i = 0; i <= n * 8; i++) {
      const f = i / (n * 8);
      pts.push(new T.Vector3(x0 + (x1 - x0) * f, H - Math.sin(((i % 8) / 8) * Math.PI) * 0.42, z0 + (z1 - z0) * f));
    }
    root.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), n * 8, 0.018, 4), dark));
    for (let i = 0; i <= n; i++) poles.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]);
  };
  const nx = Math.round((NX * 2) / 6.62),
    nz = Math.round((NZ * 2) / 6.66);
  net(-NX, -NZ, NX, -NZ, nx);
  net(NX, NZ, -NX, NZ, nx);
  net(NX, -NZ, NX, NZ, nz);
  net(-NX, NZ, -NX, -NZ, nz);
  const pg = new T.InstancedMesh(new T.CylinderGeometry(0.055, 0.065, H + 0.15, 8).translate(0, H / 2, 0), dark, poles.length);
  poles.forEach((p, i) => pg.setMatrixAt(i, M.makeTranslation(p[0], 0, p[1])));
  pg.castShadow = true;
  root.add(pg);
  const ban = (txt, bg, fg, sub) => {
    const [k, g] = cv(1024, 192);
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 192);
    g.fillStyle = sub;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(20 + i * 26, 192);
      g.lineTo(60 + i * 26, 0);
      g.lineTo(74 + i * 26, 0);
      g.lineTo(34 + i * 26, 192);
      g.fill();
      g.beginPath();
      g.moveTo(900 + i * 26, 192);
      g.lineTo(940 + i * 26, 0);
      g.lineTo(954 + i * 26, 0);
      g.lineTo(914 + i * 26, 192);
      g.fill();
    }
    g.fillStyle = fg;
    g.font = '400 112px "Dela Gothic One",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, 512, 102);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = `rgba(80,60,35,${R(0.12)})`;
      g.fillRect(R(1024), R(110, 192), R(80), R(20));
    }
    return new T.MeshStandardMaterial({ map: tex(k), roughness: 0.8, side: T.DoubleSide });
  };
  const bs = [
      ban('言ったもん勝ち', '#10262b', '#fff', CORAL),
      ban('当たったら、負け。', TEAL, '#fff', CREAM),
      ban('藍 対 緋', CREAM, INK, CORAL),
      ban('SAY IT WIN IT', CORAL, '#fff', INK),
    ],
    bg = new T.PlaneGeometry(6.4, 1.15);
  let bi = 0;
  const wall = (x, z, ry) => {
    const m = new T.Mesh(bg, bs[bi++ % 4]);
    m.position.set(x, 0.6, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    root.add(m);
  };
  if (!wide)
    for (let i = 0; i < 8; i++) {
      wall(-NX + 3.3 + i * 6.62, -NZ + 0.06, 0);
      wall(-NX + 3.3 + i * 6.62, NZ - 0.06, Math.PI);
    }
  for (let i = 0; i < nz; i++) {
    wall(NX - 0.06, -NZ + 3.3 + i * 6.66, -Math.PI / 2);
    wall(-NX + 0.06, -NZ + 3.3 + i * 6.66, Math.PI / 2);
  }
  // のぼり旗
  const flag = (x, z, m, ry) => {
    const s = new T.Shape();
    s.moveTo(0, 0);
    s.lineTo(0, 3.9);
    s.quadraticCurveTo(0.95, 3.8, 1, 2.5);
    s.lineTo(0.8, 0);
    const g = new T.ShapeGeometry(s, 10),
      u = g.attributes.uv,
      p = g.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, 0.14 + (p.getY(i) / 3.9) * 0.72, 1 - p.getX(i));
    const f = new T.Mesh(g, m);
    f.position.set(x, 1, z);
    f.rotation.y = ry;
    f.castShadow = true;
    const k = new T.Mesh(new T.CylinderGeometry(0.02, 0.03, 5, 6), dark);
    k.position.set(x, 2.5, z);
    root.add(f, k);
    flags.push(f);
  };
  const flags = [];
  if (!wide)
    for (let i = 0; i < 5; i++) {
      flag(-20 + i * 10, NZ + 1.2, bs[i % 4], 0);
      flag(-22 + i * 11, -NZ - 1.2, bs[(i + 1) % 4], 0);
    }
  for (const z of [-12, -4, 6, 14]) {
    flag(NX + 1.2, z, bs[((z + 16) >> 1) % 4], Math.PI / 2);
    flag(-NX - 1.2, z, bs[((z + 17) >> 1) % 4], Math.PI / 2);
  }
  // テント
  const tent = (x, z, c) => {
    const g = new T.Group(),
      r = new T.Mesh(new T.ConeGeometry(2.75, 1.05, 4, 1).rotateY(Math.PI / 4), new T.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    r.position.y = 3;
    const v = new T.Mesh(new T.BoxGeometry(3.9, 0.36, 3.9), r.material);
    v.position.y = 2.34;
    g.add(r, v);
    for (const [a, b] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const l = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 2.4, 6), dark);
      l.position.set(a * 1.9, 1.2, b * 1.9);
      g.add(l);
    }
    const t = new T.Mesh(new T.BoxGeometry(2.6, 0.8, 0.8), new T.MeshStandardMaterial({ color: 0x2a2c2e }));
    t.position.y = 0.4;
    g.add(t);
    g.position.set(x, 0, z);
    g.traverse((o) => (o.castShadow = true));
    root.add(g);
  };
  const tc = [0xf0ece2, 0x0d6f74, 0x1c2226, 0xe4572e];
  for (let i = 0; i < 7; i++) {
    if (!wide) tent(NX + 5.5, -16 + i * 5.4, tc[i % 4]);
    tent(-NX - 5.5, -16 + i * 5.4, tc[(i + 2) % 4]);
  }
  // 照明塔
  for (const [x, z] of big
    ? [
        [-70, -90],
        [70, -90],
        [-70, 90],
        [70, 90],
      ]
    : wide
      ? [
          [-34, -47],
          [34, -47],
          [-34, 47],
          [34, 47],
        ]
      : [
          [-24, -34],
          [24, -34],
          [-30, 26],
          [30, 26],
        ]) {
    const m = new T.Mesh(new T.CylinderGeometry(0.12, 0.2, 13, 8), dark);
    m.position.set(x, 6.5, z);
    root.add(m);
    const l = new T.Mesh(new T.BoxGeometry(3, 1.3, 0.25), new T.MeshStandardMaterial({ color: 0xbfc4c6, metalness: 0.6, roughness: 0.4 }));
    l.position.set(x, 13, z);
    l.lookAt(0, 4, 0);
    root.add(l);
  }
  /* 観客席 */
  const alu = new T.MeshStandardMaterial({ color: 0x9a9d9c, metalness: 0.5, roughness: 0.5 }),
    rows = 9,
    ax = 17,
    z0 = -(wide ? NX : NZ) - 3.2,
    sg = new T.Group();
  if (wide) sg.rotation.y = -Math.PI / 2;
  root.add(sg);
  const stand = new T.InstancedMesh(new T.BoxGeometry(ax * 2, 0.07, 0.42), alu, rows * 2);
  for (let i = 0; i < rows; i++) {
    stand.setMatrixAt(i * 2, M.makeTranslation(0, 0.75 + i * 0.46, z0 - i * 0.82));
    stand.setMatrixAt(i * 2 + 1, M.makeTranslation(0, 0.36 + i * 0.46, z0 + 0.42 - i * 0.82));
  }
  stand.castShadow = true;
  stand.frustumCulled = false;
  sg.add(stand);
  const leg = new T.InstancedMesh(new T.BoxGeometry(0.07, 1, 0.07), alu, rows * 12);
  let li = 0;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < 12; j++) {
      const h = 0.75 + i * 0.46;
      leg.setMatrixAt(li++, M.compose(V.set(-ax + (j * ax * 2) / 11, h / 2, z0 - i * 0.82), Q.identity(), W.set(1, h, 1)));
    }
  leg.frustumCulled = false;
  sg.add(leg);
  const mg = (list) => {
    const p = [],
      n = [],
      c = [],
      ix = [];
    let o = 0;
    for (const [g, k] of list) {
      const G = g.toNonIndexed();
      for (let i = 0; i < G.attributes.position.count; i++) {
        p.push(G.attributes.position.getX(i), G.attributes.position.getY(i), G.attributes.position.getZ(i));
        n.push(G.attributes.normal.getX(i), G.attributes.normal.getY(i), G.attributes.normal.getZ(i));
        c.push(...k);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    return g;
  };
  const skin = [0.52, 0.32, 0.2],
    wh = [1, 1, 1],
    jean = [0.09, 0.1, 0.15],
    hair = [0.05, 0.035, 0.03];
  const cap = (r, l, x, y, z, rx = 0, rz = 0) => new T.CapsuleGeometry(r, l, 1, q.hi ? 6 : 4).rotateX(rx).rotateZ(rz).translate(x, y, z);
  const person = (u) =>
    mg([
      [cap(0.15, 0.3, 0, 0.36, 0).scale(1.18, 1, 0.8), wh],
      [new T.SphereGeometry(0.092, 6, 5).scale(0.88, 1.15, 1).translate(0, 0.77, 0.02), skin],
      [new T.SphereGeometry(0.1, 6, 3, 0, 7, 0, 1.5).translate(0, 0.795, 0), hair],
      [cap(0.075, 0.34, 0.1, 0.1, 0.24, 1.5), jean],
      [cap(0.075, 0.34, -0.1, 0.1, 0.24, 1.5), jean],
      [cap(0.06, 0.32, 0.11, -0.16, 0.44), jean],
      [cap(0.06, 0.32, -0.11, -0.16, 0.44), jean],
      ...(u
        ? [
            [cap(0.045, 0.46, 0.27, 0.78, 0.04, 0, -0.25), wh],
            [cap(0.045, 0.46, -0.27, 0.78, 0.04, 0, 0.25), wh],
          ]
        : [
            [cap(0.045, 0.3, 0.22, 0.4, 0.1, 0.5, 0.2), wh],
            [cap(0.045, 0.3, -0.22, 0.4, 0.1, 0.5, -0.2), wh],
          ]),
    ]);
  const NC = q.hi ? 340 : 170,
    cm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    crowd = [new T.InstancedMesh(person(0), cm, NC), new T.InstancedMesh(person(1), cm, NC)],
    seat = [];
  const cc = ['#152238', '#2b4a68', '#bdb7aa', '#5e2222', '#2a2d31', '#9a7a35', '#4d5a42', '#8f897c', '#54303a', '#1b1d21'].map((c) => new T.Color(c));
  for (let i = 0; i < NC; i++) {
    const r = (Math.random() * rows) | 0;
    seat.push({ x: R(-ax + 0.3, ax - 0.3), y: 0.8 + r * 0.46, z: z0 - r * 0.82, p: R(6.3), s: R(0.92, 1.08), k: R() });
    seat[i].c = cc[(Math.random() * 10) | 0];
  }
  for (const c of crowd) {
    c.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NC * 3), 3);
    c.frustumCulled = false;
    sg.add(c);
  }
  let cheer = 0,
    ct = 0;
  const setCrowd = (t) => {
    const n = [0, 0];
    for (let i = 0; i < NC; i++) {
      const s = seat[i],
        up = s.k < cheer,
        y = s.y + (up ? Math.abs(Math.sin(t * 7 + s.p)) * 0.16 * cheer : 0);
      M.compose(V.set(s.x, y, s.z), Q.setFromEuler(E3.set(0, Math.sin(t * 0.6 + s.p) * 0.25, 0)), W.setScalar(s.s));
      const u = up ? 1 : 0;
      crowd[u].setMatrixAt(n[u], M);
      crowd[u].setColorAt(n[u]++, s.c);
    }
    crowd.forEach((c, u) => {
      c.count = n[u];
      c.instanceMatrix.needsUpdate = c.instanceColor.needsUpdate = true;
    });
  };
  setCrowd(0);
  // 電光掲示板
  const [sbC, sbG] = cv(512, 160),
    sbT = tex(sbC),
    sb = new T.Mesh(new T.PlaneGeometry(6, 1.9), new T.MeshBasicMaterial({ map: sbT, toneMapped: false })),
    sbx = new T.Mesh(new T.BoxGeometry(6.3, 2.2, 0.3), dark);
  if (wide) {
    sb.position.set(0, 6.4, -15.6);
    sbx.position.set(0, 6.4, -15.8);
  } else {
    sb.position.set(0, 5.2, NZ + 3);
    sb.rotation.y = Math.PI;
    sbx.position.set(0, 5.2, NZ + 3.2);
  }
  root.add(sb, sbx);
  for (const x of [-2.6, 2.6]) {
    const l = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 4.4, 6), dark);
    l.scale.y = wide ? 1.25 : 1;
    l.position.set(x, wide ? 2.7 : 2.2, wide ? -15.8 : NZ + 3.2);
    root.add(l);
  }

  /* バルーンに残る塗料 */
  const DN = q.hi ? 1300 : 640,
    dec = inst(DN, splatMat({ lit: true }));
  dec.receiveShadow = true;
  let di = 0;
  root.add(dec);
  const hard = (x, z) =>
      big ||
      (wide &&
        ((z > -31.4 && z < -24.6) ||
          (z > 23.6 && z < 28.4) ||
          (Math.abs(Math.abs(x) - 29.8) < 1.8 && z > -24 && z < 24) ||
          plan().some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2))),
    YU = new T.Vector3(0, 1, 0);
  const UP = new T.Vector3(0, 1, 0),
    A = new T.Vector3(),
    B = new T.Vector3();
  function decal(p, n, c, s = 0.3) {
    if (n.y > 0.95) A.set(1, 0, 0);
    else A.crossVectors(UP, n).normalize();
    B.crossVectors(n, A);
    M.makeBasis(A, B, n);
    M.scale(W.set(s, s, s)).setPosition(p.x + n.x * 0.012, p.y + n.y * 0.012, p.z + n.z * 0.012);
    const i = di++ % DN;
    dec.count = Math.min(DN, di);
    dec.setMatrixAt(i, M);
    dec.setColorAt(i, c);
    dec.geometry.attributes.cell.setX(i, (Math.random() * 4) | 0);
    dec.instanceMatrix.needsUpdate = dec.instanceColor.needsUpdate = dec.geometry.attributes.cell.needsUpdate = true;
  }
  // 前の試合の塗料をあらかじめ付けておく
  const nrm = (b, x, y, z) => normal(b, x, y, z, new T.Vector3());
  for (let i = 0; i < (q.hi ? 620 : 320); i++) {
    const b = bunkers[(Math.random() * bunkers.length) | 0],
      s = b.x < 0 ? 1 : b.x > 0 ? -1 : R() < 0.5 ? 1 : -1,
      y = b.h * R(0.25, 0.9),
      z = b.z + R(-b.b, b.b);
    let x = b.x + s * 2;
    for (let k = 0; k < 60 && !(hitAt(x, y, z) === b); k++) x -= s * 0.04;
    if (hitAt(x, y, z) === b) decal(new T.Vector3(x, y, z), nrm(b, x, y, z), bc[R() < 0.86 ? (s > 0 ? 1 : 0) : (2 + Math.random() * 3) | 0], R(0.16, 0.46));
  }
  for (let i = 0; i < 420; i++) {
    if (i % 60 === 0 && i) {
      drawOver();
      oSpl.count = 0;
    }
    stamp(oSpl, R(-FX, FX), R(-FZ, FZ), R(0.12, 0.5), bc[(Math.random() * 5) | 0], (Math.random() * 4) | 0);
  }
  drawOver();
  oSpl.count = 0;
  let lava = null;
  if (big) {
    lava = new T.Mesh(
      new T.PlaneGeometry(300, 240).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { c: { value: new T.Vector2() }, r: { value: 999 }, n: { value: 999 }, t: { value: 0 } },
        vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 w;uniform vec2 c;uniform float r,n,t;
     float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){vec2 p=w.xz;float d=length(p-c);if(d<r){float l=smoothstep(.35,0.,abs(d-n));if(l<.02)discard;gl_FragColor=vec4(1.,.95,.7,l*.7);return;}
      float a=ns(p*.5+vec2(t*.12,-t*.08)),b=ns(p*1.3-vec2(t*.2,t*.15)+a*2.),e=smoothstep(3.2,0.,d-r);float k=pow(1.-abs(a*.6+b*.4-.5)*2.,3.);
      vec3 col=mix(vec3(.10,.018,.01),vec3(1.,.27,.02),k);col=mix(col,vec3(1.,.82,.3),pow(k,4.));col+=vec3(1.,.5,.12)*e*.9;gl_FragColor=vec4(col,.94);}`,
      }),
    );
    lava.position.y = 0.055;
    lava.renderOrder = 3;
    lava.frustumCulled = false;
    root.add(lava);
  }
  let last = '',
    ot = 0;
  return {
    lava,
    root,
    sun,
    sd,
    ground,
    atlas,
    decal,
    nrm,
    aoM,
    flags,
    bunkers,
    splatGround(x, z, c, s) {
      if (hard(x, z)) decal(V.set(x, 0.02, z).clone(), YU, c, s * 0.8);
      else stamp(oSpl, x, z, s, c, (Math.random() * 4) | 0);
    },
    focus(x, z) {
      if (!wide) return;
      const a = Math.round(x / 1.5) * 1.5,
        b = Math.round(z / 1.5) * 1.5;
      sun.target.position.set(a, 0, b);
      sun.position.copy(sd).multiplyScalar(75).add(sun.target.position);
    },
    dispose() {
      scene.remove(root);
      rt.dispose();
      sun.shadow.map?.dispose();
      os.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
      root.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) {
          for (const k of ['map', 'bumpMap', 'emissiveMap']) if (m[k] && m[k] !== grass) m[k].dispose();
          m.dispose();
        }
      });
    },
    scuff(x, z) {
      if (!big && !hard(x, z)) stamp(oDot, x, z, R(0.35, 0.8), SOIL);
    },
    cheer(v) {
      cheer = v;
    },
    board(a, b, t) {
      const k = a + ' ' + b + ' ' + t;
      if (k === last) return;
      last = k;
      sbG.fillStyle = '#0a0c0d';
      sbG.fillRect(0, 0, 512, 160);
      sbG.font = '400 118px "Dela Gothic One",sans-serif';
      sbG.textBaseline = 'middle';
      sbG.textAlign = 'center';
      sbG.fillStyle = '#4fb4ff';
      sbG.fillText(a, 60, 86);
      sbG.fillStyle = '#ff5a4a';
      sbG.fillText(b, 452, 86);
      sbG.fillStyle = '#ffe9b0';
      sbG.font = '400 84px "Dela Gothic One",sans-serif';
      sbG.fillText(t, 256, 86);
      sbT.needsUpdate = true;
    },
    tick(t, dt) {
      ot += dt;
      if ((oSpl.count || oDot.count) && ot > (q.hi ? 0.05 : 0.2)) {
        ot = 0;
        drawOver();
        oSpl.count = oDot.count = 0;
      }
      ct += dt;
      if (ct > (cheer > 0.05 ? 0.05 : 0.4)) {
        ct = 0;
        setCrowd(t);
      }
      flags.forEach((f, i) => (f.rotation.x = Math.sin(t * 2.1 + i) * 0.05));
    },
  };
}
