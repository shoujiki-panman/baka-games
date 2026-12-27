// 忍者の里：夕暮れの隠れ里。瓦屋根、大木、五重の塔、竹林、川と赤い橋、石段の社
import * as T from 'three';
import { solids, box, cyl, build, normal, free, surf, ymode } from './solid.js';
const R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
  pick = (a) => a[(Math.random() * a.length) | 0];
const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
export const river = (z) => 42 + Math.sin(z * 0.06) * 3.4;
const HOUSE = [
  // x z 幅 奥行 表の向き(1=南) 屋根(0瓦 1茅)
  [-52, 23, 9.5, 7, -1, 0],
  [-40, 23.5, 8.5, 7.2, -1, 1],
  [-27, 23, 9.5, 7, -1, 0],
  [-14, 23.6, 9, 7.4, -1, 0],
  [12, 23.4, 9.4, 7.2, -1, 0],
  [25, 23, 9, 7, -1, 1],
  [55, 23.4, 9.5, 7, -1, 0],
  [67, 23, 8.6, 7, -1, 0],
  [-53, 8, 9, 7, 1, 1],
  [-41, 7.6, 9.4, 7, 1, 0],
  [-28.5, 8, 8.8, 7, 1, 0],
  [27, 7.8, 9.4, 7, 1, 0],
  [55, 8, 9, 7, 1, 0],
  [67.5, 7.6, 9.4, 7, 1, 1],
  [-25, -20, 10, 7.6, 1, 0],
  [-41, -13, 9, 7, -1, 0],
  [25, -19, 9.6, 7.4, 1, 0],
  [22, -38, 9, 7, 1, 1],
  [-21, -42, 9.6, 7.2, 1, 0],
  [-5, -46, 9.4, 7, 1, 0],
  [8, -52, 8.6, 7, -1, 0],
  [60, -12, 9.4, 7.2, 1, 0],
  [72, -27, 9, 7, -1, 1],
  [56, -33, 9.4, 7, 1, 0],
  [-75, -8, 9, 7, 1, 0],
  [-76, 12, 9, 7, -1, 0],
  [69, 45, 9.6, 7.4, -1, 0],
  [53, 51, 9, 7, -1, 1],
];
const GIANT = [
  [-34, -30],
  [-46, -50],
  [-12.5, -27],
  [13.5, -28],
  [34, -7],
  [-36, 34],
  [28, 35],
  [-28, 52],
  [29, 55],
  [62, -2],
  [79, -10],
  [-80, -26],
  [-83, 27],
  [62, 34],
  [81, 24],
  [-3.5, 31],
  [57, -50],
  [74, -47],
  [-16, -5],
  [16, -2],
];
export function buildSato(renderer, scene, q, tools) {
  const { tex, grass, env, splatAtlas, FX, FZ } = tools,
    root = new T.Group();
  scene.add(root);
  solids.length = 0;
  ymode(true);
  const perch = [],
    lamps = [],
    glows = [],
    rocks = [];
  scene.background = new T.Color(0x3b2a55);
  scene.environment = env;
  scene.environmentIntensity = 1.05;
  scene.environmentRotation.set(0, 2.2, 0);
  scene.fog = new T.FogExp2(0xd09a80, 0.0034);
  const sd = new T.Vector3(-0.8, 0.4, 0.42).normalize(),
    sun = new T.DirectionalLight(0xffc890, 4.9);
  sun.position.copy(sd).multiplyScalar(75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(q.hi ? 3072 : 1024, q.hi ? 3072 : 1024);
  {
    const c = sun.shadow.camera;
    c.left = -34;
    c.right = 34;
    c.top = 30;
    c.bottom = -26;
    c.near = 5;
    c.far = 170;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.04;
  }
  root.add(sun, sun.target, new T.HemisphereLight(0xc6baf5, 0x8a6a50, 2.5));
  /* 空：日の沈む側が燃えて、反対側に月 */
  const dome = new T.Mesh(
    new T.SphereGeometry(420, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { s: { value: sd.clone().setY(0.03).normalize() }, m: { value: new T.Vector3(0.72, 0.34, -0.52).normalize() } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 s,m;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     float f(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*n(p);p=p*2.1+3.;k*=.5;}return a;}
     void main(){vec3 v=normalize(d);float y=max(v.y,0.),w=pow(max(dot(normalize(vec3(v.x,.03,v.z)),s),0.),2.);
      vec3 c=mix(mix(vec3(.62,.30,.36),vec3(1.,.56,.22),w),mix(vec3(.30,.18,.40),vec3(.62,.24,.34),w),smoothstep(0.,.28,y));c=mix(c,vec3(.075,.07,.19),smoothstep(.16,.8,y));
      float cl=smoothstep(.46,.78,f(v.xz*vec2(4.6,4.6)+vec2(y*9.,y*15.)));c=mix(c,mix(vec3(.42,.20,.34),vec3(1.,.50,.30),w),cl*.75*(1.-smoothstep(.1,.6,y)));
      float a=dot(v,m);c+=vec3(1.,.92,.78)*(smoothstep(.9972,.9976,a)*(.75+.2*n(v.xy*60.))+pow(max(a,0.),90.)*.22);c+=vec3(1.,.6,.25)*pow(max(dot(v,s),0.),26.)*.7;
      if(y>.3)c+=step(.9975,h(floor(v.xz*260.)))*smoothstep(.3,.7,y)*.7;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
    }),
  );
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  root.add(dome);
  // 山並み
  for (const [r, h, c, sd2] of [
    [330, 95, '#6a3f5c', 1],
    [250, 62, '#53324f', 2],
    [185, 36, '#3a2740', 3],
  ]) {
    const N = 160,
      p = [],
      ix = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2,
        y = h * (0.42 + 0.3 * Math.sin(a * 5 + sd2) + 0.2 * Math.sin(a * 11 + sd2 * 2.3) + 0.1 * Math.sin(a * 23 + sd2) + 0.06 * Math.sin(a * 51));
      p.push(Math.cos(a) * r, -6, Math.sin(a) * r, Math.cos(a) * r, Math.max(6, y), Math.sin(a) * r);
      if (i < N) {
        const k = i * 2;
        ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false }));
    m.frustumCulled = false;
    m.renderOrder = -4;
    root.add(m);
  }
  /* ---- 表面の絵 ---- */
  const T2 = (w, h, f) => {
      const [c, g] = cv(w, h);
      f(g, w, h);
      const t = tex(c);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    },
    dirt = (g, w, h, n, a = 0.12) => {
      for (let i = 0; i < n; i++) {
        g.fillStyle = `rgba(${R() < 0.7 ? '34,24,18' : '255,240,220'},${R(a)})`;
        g.beginPath();
        g.ellipse(R(w), R(h), R(3, 46), R(2, 22), R(3), 0, 7);
        g.fill();
      }
    };
  const wood = T2(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      const b = R(92, 126);
      g.fillStyle = `rgb(${(b * 1.12) | 0},${(b * 0.86) | 0},${(b * 0.64) | 0})`;
      g.fillRect(i * 64, 0, 64, h);
      for (let k = 0; k < 54; k++) {
        g.strokeStyle = `rgba(${R() < 0.6 ? '30,16,8' : '220,170,120'},${R(0.26)})`;
        g.lineWidth = R(0.5, 2.2);
        const x = i * 64 + R(64);
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + R(-7, 7), h * 0.3, x + R(-7, 7), h * 0.7, x, h);
        g.stroke();
      }
      g.fillStyle = 'rgba(12,6,3,.75)';
      g.fillRect(i * 64, 0, 3, h);
    }
    dirt(g, w, h, 40);
  });
  const plas = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#e6dcc8';
    g.fillRect(0, 0, w, h);
    dirt(g, w, h, 240, 0.07);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(${R() < 0.5 ? '120,100,70' : '255,255,250'},.1)`;
      g.fillRect(R(w), R(h), R(1, 7), 1);
    }
  });
  const tile = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#1a1c24';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 64,
          y = j * 64,
          b = R(66, 92),
          l = g.createLinearGradient(x, 0, x + 64, 0);
        l.addColorStop(0, `rgb(${b * 0.3},${b * 0.32},${b * 0.4})`);
        l.addColorStop(0.18, `rgb(${b * 0.62},${b * 0.66},${b * 0.78})`);
        l.addColorStop(0.56, `rgb(${b * 0.55},${b * 0.58},${b * 0.7})`);
        l.addColorStop(0.64, `rgb(${b * 1.75},${b * 1.8},${b * 2})`);
        l.addColorStop(0.8, `rgb(${b * 1.25},${b * 1.3},${b * 1.5})`);
        l.addColorStop(1, `rgb(${b * 0.35},${b * 0.38},${b * 0.46})`);
        g.fillStyle = l;
        g.fillRect(x, y, 64, 64);
        const s = g.createLinearGradient(0, y + 44, 0, y + 64);
        s.addColorStop(0, 'rgba(0,0,0,0)');
        s.addColorStop(0.8, 'rgba(0,0,0,.75)');
        s.addColorStop(1, 'rgba(255,255,255,.12)');
        g.fillStyle = s;
        g.fillRect(x, y + 44, 64, 20);
      }
    dirt(g, w, h, 60, 0.1);
  });
  const kaya = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#8a6f48';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const b = R(0.5, 1.35);
      g.strokeStyle = `rgba(${(150 * b) | 0},${(118 * b) | 0},${(74 * b) | 0},.6)`;
      g.lineWidth = R(0.6, 1.8);
      const x = R(w),
        y = R(h);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + R(-3, 3), y + R(10, 38));
      g.stroke();
    }
    for (let j = 0; j < 4; j++) {
      g.fillStyle = 'rgba(30,18,8,.4)';
      g.fillRect(0, j * 128 + 118, w, 9);
    }
  });
  const stone = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#4d4a48';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++) {
      let x = -R(70);
      while (x < w) {
        const W = R(60, 130),
          b = R(95, 150);
        g.fillStyle = `rgb(${b},${(b * 0.97) | 0},${(b * 0.92) | 0})`;
        g.beginPath();
        g.roundRect(x + 3, j * 85.4 + 3, W - 6, 79, 14);
        g.fill();
        for (let k = 0; k < 26; k++) {
          g.fillStyle = `rgba(${R() < 0.5 ? '20,20,16' : '240,236,220'},${R(0.16)})`;
          g.beginPath();
          g.ellipse(x + R(W), j * 85 + R(80), R(2, 14), R(2, 9), R(3), 0, 7);
          g.fill();
        }
        x += W;
      }
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(80,98,42,${R(0.3)})`;
      g.beginPath();
      g.ellipse(R(w), R(h), R(6, 40), R(4, 16), 0, 0, 7);
      g.fill();
    }
  });
  const rock = T2(512, 512, (g, w, h) => {
    g.fillStyle = '#6b625a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const b = R(50, 150);
      g.fillStyle = `rgba(${b},${(b * 0.93) | 0},${(b * 0.86) | 0},.35)`;
      g.beginPath();
      g.moveTo(R(w), R(h));
      for (let k = 0; k < 4; k++) g.lineTo(R(w), R(h));
      if (i > 560) g.fill();
      else {
        const x = R(w),
          y = R(h);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + R(-40, 40), y + R(10, 60));
        g.lineTo(x + R(10, 50), y + R(20));
        g.fill();
      }
    }
    dirt(g, w, h, 120, 0.2);
  });
  const bark = T2(256, 512, (g, w, h) => {
    g.fillStyle = '#4a3628';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i++) {
      const b = R(24, 120);
      g.strokeStyle = `rgba(${(b * 1.1) | 0},${(b * 0.8) | 0},${(b * 0.58) | 0},.6)`;
      g.lineWidth = R(1, 6);
      const x = R(w),
        y = R(-40, h);
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + R(-9, 9), y + 30, x + R(-9, 9), y + 60, x + R(-5, 5), y + R(60, 130));
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(96,120,50,${R(0.3)})`;
      g.beginPath();
      g.ellipse(R(w), R(h), R(4, 20), R(6, 30), 0, 0, 7);
      g.fill();
    }
  });
  const shoji = T2(256, 256, (g, w, h) => {
    const l = g.createRadialGradient(128, 150, 10, 128, 128, 190);
    l.addColorStop(0, '#ffe2a0');
    l.addColorStop(1, '#e8913c');
    g.fillStyle = l;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a170c';
    for (let i = 0; i <= 4; i++) g.fillRect(i * 62 - 1, 0, i % 4 ? 5 : 9, h);
    for (let i = 0; i <= 5; i++) g.fillRect(0, i * 49.5 - 1, w, i % 5 ? 4 : 9);
  });
  const tata = T2(256, 256, (g, w, h) => {
    g.fillStyle = '#a39a5e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < h; i += 2) {
      g.fillStyle = `rgba(${R() < 0.5 ? '70,60,24' : '210,200,130'},.22)`;
      g.fillRect(0, i, w, 1);
    }
    g.fillStyle = '#241c14';
    g.fillRect(0, 0, 9, h);
    g.fillRect(w - 9, 0, 9, h);
  });
  const mats = {},
    acc = {},
    M = (k, m) => {
      mats[k] = m;
      acc[k] = { p: [], n: [], u: [], c: [] };
    },
    S = (k, o) => M(k, new T.MeshStandardMaterial({ vertexColors: true, ...o }));
  S('wood', { map: wood, roughness: 0.8 });
  S('plas', { map: plas, roughness: 0.95 });
  S('tile', { map: tile, roughness: 0.42, metalness: 0.1, envMapIntensity: 1.6, side: T.DoubleSide });
  S('kaya', { map: kaya, roughness: 1, side: T.DoubleSide });
  S('stone', { map: stone, roughness: 0.95 });
  S('rock', { map: rock, roughness: 1 });
  S('bark', { map: bark, roughness: 1 });
  S('red', { roughness: 0.5 });
  S('tata', { map: tata, roughness: 1 });
  S('cloth', { roughness: 1, side: T.DoubleSide });
  M('shoji', new T.MeshBasicMaterial({ map: shoji, vertexColors: true, side: T.DoubleSide }));
  const quad = (k, a, b, c, d, n, u, col = [1, 1, 1]) => {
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
      A.n.push(...(n.length === 4 ? n[w] : n));
      A.u.push(...u[w]);
      A.c.push(...col);
    }
  };
  const bx = (k, x0, y0, z0, x1, y1, z1, o = {}) => {
    const s = o.u || 2,
      c = o.c || [1, 1, 1],
      m = (v) => c.map((t) => t * v),
      V = (a, b) => [a / s, b / s],
      ic = o.in,
      sh = (nx, nz) => (ic && (nx * (ic[0] - (x0 + x1) / 2) > 0.5 || nz * (ic[1] - (z0 + z1) / 2) > 0.5) ? 0.6 : 1);
    quad(k, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [V(x0, y0), V(x1, y0), V(x1, y1), V(x0, y1)], m(sh(0, 1)));
    quad(k, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [V(-x1, y0), V(-x0, y0), V(-x0, y1), V(-x1, y1)], m(sh(0, -1)));
    quad(k, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [V(-z1, y0), V(-z0, y0), V(-z0, y1), V(-z1, y1)], m(sh(1, 0)));
    quad(k, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [V(z0, y0), V(z1, y0), V(z1, y1), V(z0, y1)], m(sh(-1, 0)));
    quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [V(x0, -z1), V(x1, -z1), V(x1, -z0), V(x0, -z0)], m(1));
    if (y0 > 0.3) quad(k, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [V(x0, z0), V(x1, z0), V(x1, z1), V(x0, z1)], m(0.5));
    if (!o.ghost) {
      const s2 = box(x0, y0, z0, x1, y1, z1);
      if (o.pl) s2.pl = true;
      solids.push(s2);
      return s2;
    }
  };
  const plane = (k, x0, z0, x1, z1, y, s, c) =>
    quad(
      k,
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
      [0, 1, 0],
      [
        [x0 / s, -z1 / s],
        [x1 / s, -z1 / s],
        [x1 / s, -z0 / s],
        [x0 / s, -z0 / s],
      ],
      c,
    );
  // 円柱。上下で太さを変えられる
  const tube = (k, x0, y0, z0, x1, y1, z1, r0, r1, n = 10, c = [1, 1, 1], s = 1.6) => {
    const a = new T.Vector3(x0, y0, z0),
      d = new T.Vector3(x1 - x0, y1 - y0, z1 - z0),
      L = d.length();
    d.normalize();
    const u = new T.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(),
      v = d.clone().cross(u),
      P = (i, t) => {
        const w = (i / n) * Math.PI * 2,
          nn = u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v, Math.sin(w)),
          r = t ? r1 : r0;
        return [
          a
            .clone()
            .addScaledVector(d, t * L)
            .addScaledVector(nn, r)
            .toArray(),
          nn.toArray(),
        ];
      };
    for (let i = 0; i < n; i++) {
      const [A, a1] = P(i, 0),
        [B, b1] = P(i + 1, 0),
        [C, c1] = P(i + 1, 1),
        [D, d1] = P(i, 1),
        W = (2 * Math.PI * r0) / n / s;
      quad(
        k,
        B,
        A,
        D,
        C,
        [b1, a1, d1, c1],
        [
          [(i + 1) * W, 0],
          [i * W, 0],
          [i * W, L / s],
          [(i + 1) * W, L / s],
        ],
        c,
      );
    }
  };
  /* 反りのある寄棟の屋根。当たり判定も同じ式なので、上を走れる */
  const roof = (x, z, a, b, rl, e, y1, k = 'tile', o = {}) => {
    const s = { k: 'roof', x, z, a, b, rl, e, y1, x0: x - a, x1: x + a, z0: z - b, z1: z + b, y0: e - 0.22, pl: true };
    solids.push(s);
    const f = (t) => e + (y1 - e) * Math.pow(1 - t, 1.3),
      N = q.hi ? 7 : 5,
      U = 1.5,
      cor = (t) => [rl + (a - rl) * t, b * t],
      lift = (t) => (t > 0.6 ? Math.pow((t - 0.6) / 0.4, 2) * 0.22 : 0);
    for (let j = 0; j < N; j++) {
      const t0 = j / N,
        t1 = (j + 1) / N,
        [X0, Z0] = cor(t0),
        [X1, Z1] = cor(t1),
        h0 = f(t0),
        h1 = f(t1),
        l0 = lift(t0),
        l1 = lift(t1),
        v0 = (t0 * Math.hypot(b, y1 - e)) / U,
        v1 = (t1 * Math.hypot(b, y1 - e)) / U;
      const nz = (h0 - h1) / Math.max(0.01, Z1 - Z0),
        nx = (h0 - h1) / Math.max(0.01, X1 - X0),
        lz = Math.hypot(1, nz),
        lx = Math.hypot(1, nx),
        M2 = q.hi ? 3 : 2;
      for (const g of [1, -1]) {
        for (let i = 0; i < M2 * 2; i++) {
          const p0 = -1 + i / M2,
            p1 = -1 + (i + 1) / M2,
            c = (p) => Math.pow(Math.abs(p), 6);
          quad(
            k,
            [x + g * X1 * p0, h1 + l1 * c(p0), z + g * Z1],
            [x + g * X1 * p1, h1 + l1 * c(p1), z + g * Z1],
            [x + g * X0 * p1, h0 + l0 * c(p1), z + g * Z0],
            [x + g * X0 * p0, h0 + l0 * c(p0), z + g * Z0],
            [0, 1 / lz, (g * nz) / lz],
            [
              [(X1 * p0) / U, -v1],
              [(X1 * p1) / U, -v1],
              [(X0 * p1) / U, -v0],
              [(X0 * p0) / U, -v0],
            ],
            o.c,
          );
          quad(
            k,
            [x + g * X1, h1 + l1 * c(p0), z - g * Z1 * p0],
            [x + g * X1, h1 + l1 * c(p1), z - g * Z1 * p1],
            [x + g * X0, h0 + l0 * c(p1), z - g * Z0 * p1],
            [x + g * X0, h0 + l0 * c(p0), z - g * Z0 * p0],
            [(g * nx) / lx, 1 / lx, 0],
            [
              [(Z1 * p0) / U, -v1],
              [(Z1 * p1) / U, -v1],
              [(Z0 * p1) / U, -v0],
              [(Z0 * p0) / U, -v0],
            ],
            o.c,
          );
        }
      }
    }
    const dk = [0.42, 0.36, 0.32],
      th = 0.2;
    for (const g of [1, -1]) {
      quad(
        'wood',
        [x - g * a, e - th, z + g * b],
        [x + g * a, e - th, z + g * b],
        [x + g * a, e + 0.02, z + g * b],
        [x - g * a, e + 0.02, z + g * b],
        [0, 0, g],
        [
          [0, 0],
          [a, 0],
          [a, 0.1],
          [0, 0.1],
        ],
        dk,
      );
      quad(
        'wood',
        [x + g * a, e - th, z + g * b],
        [x + g * a, e - th, z - g * b],
        [x + g * a, e + 0.02, z - g * b],
        [x + g * a, e + 0.02, z + g * b],
        [g, 0, 0],
        [
          [0, 0],
          [b, 0],
          [b, 0.1],
          [0, 0.1],
        ],
        dk,
      );
    }
    quad(
      'wood',
      [x - a, e - th, z - b],
      [x + a, e - th, z - b],
      [x + a, e - th, z + b],
      [x - a, e - th, z + b],
      [0, -1, 0],
      [
        [0, 0],
        [a, 0],
        [a, b],
        [0, b],
      ],
      [0.3, 0.25, 0.22],
    );
    if (rl > 0.3) {
      bx(k, x - rl - 0.25, y1 - 0.08, z - 0.16, x + rl + 0.25, y1 + 0.2, z + 0.16, {
        ghost: 1,
        u: 0.8,
        c: k === 'tile' ? [1.1, 1.1, 1.15] : [0.75, 0.6, 0.45],
      });
      for (const g of [-1, 1]) bx(k, x + g * (rl + 0.2) - 0.1, y1 + 0.1, z - 0.12, x + g * (rl + 0.2) + 0.1, y1 + 0.5, z + 0.12, { ghost: 1, u: 0.8 });
    }
    return s;
  };
  // 穴のあいた壁。下は板、上は漆喰
  const wall = (ax, at, a, b, h, ops, ic, pc) => {
    const t = 0.1,
      part = (k, p, y0, q2, y1, c, g) =>
        ax === 'x' ? bx(k, p, y0, at - t, q2, y1, at + t, { in: ic, c, ghost: g }) : bx(k, at - t, y0, p, at + t, y1, q2, { in: ic, c, ghost: g });
    const put = (p, q2, y0, y1) => {
      if (q2 - p < 0.03 || y1 - y0 < 0.03) return;
      if (y0 < 0.95 && y1 > 0.95) {
        part('wood', p, y0, q2, 0.95, [0.62, 0.55, 0.5], 1);
        part('plas', p, 0.95, q2, y1, pc, 1);
      } else part(y1 <= 0.95 ? 'wood' : 'plas', p, y0, q2, y1, y1 <= 0.95 ? [0.62, 0.55, 0.5] : pc, 1);
      solids.push(ax === 'x' ? box(p, y0, at - t, q2, y1, at + t) : box(at - t, y0, p, at + t, y1, q2));
    };
    ops = ops.slice().sort((m, n) => m[0] - n[0]);
    let p = a;
    for (const [o0, o1, y0, y1] of ops) {
      put(p, o0, 0, h);
      put(o0, o1, 0, y0);
      put(o0, o1, y1, h);
      p = o1;
      for (const e of [o0, o1]) part('wood', e - 0.07, Math.max(0, y0 - 0.05), e + 0.07, y1 + 0.07, [0.4, 0.32, 0.28], 1);
      part('wood', o0 - 0.07, y1, o1 + 0.07, y1 + 0.1, [0.4, 0.32, 0.28], 1);
    }
    put(p, b, 0, h);
    for (let e = a; e <= b + 0.01; e += (b - a) / Math.max(1, Math.round((b - a) / 2.4)))
      if (!ops.some((o) => e > o[0] - 0.1 && e < o[1] + 0.1)) {
        ax === 'x'
          ? bx('wood', e - 0.08, 0, at - t - 0.03, e + 0.08, h, at + t + 0.03, { ghost: 1, c: [0.42, 0.34, 0.3] })
          : bx('wood', at - t - 0.03, 0, e - 0.08, at + t + 0.03, h, e + 0.08, { ghost: 1, c: [0.42, 0.34, 0.3] });
      }
  };
  const lamp = (x, y, z, s = 1, r = 1) => {
    lamps.push([x, y, z, s, r]);
    glows.push([x, y, z, s * 2.6, r]);
  };
  /* 地面の下絵：土の道と草 */
  const OX = 220,
    OZ = 165,
    OW = q.hi ? 2048 : 1024,
    [gc, gg] = cv(OW, OW * 0.75),
    K = OW / OX,
    X = (x) => (x + OX / 2) * K,
    Y = (z) => (z + OZ / 2) * K,
    soil = (x, z, r, a, c = '150,112,72') => {
      const l = gg.createRadialGradient(X(x), Y(z), 0, X(x), Y(z), r * K);
      l.addColorStop(0, `rgba(${c},${a})`);
      l.addColorStop(0.6, `rgba(${c},${a * 0.6})`);
      l.addColorStop(1, `rgba(${c},0)`);
      gg.fillStyle = l;
      gg.fillRect(X(x) - r * K, Y(z) - r * K, r * 2 * K, r * 2 * K);
    },
    road = (x0, z0, x1, z1, w) => {
      const L = Math.hypot(x1 - x0, z1 - z0);
      for (let i = 0; i < L * 1.6; i++) {
        const f = i / (L * 1.6),
          n = Math.sin(f * L * 0.21) * 0.8;
        soil(x0 + (x1 - x0) * f + ((z1 - z0) / L) * n + R(-0.5, 0.5), z0 + (z1 - z0) * f + ((x1 - x0) / L) * n + R(-0.5, 0.5), w * R(0.85, 1.25), 0.4);
      }
    };
  road(-88, 15.6, 88, 15.6, 3.6);
  road(0, 15, 0, -62, 3.4);
  road(-34, 60, -34, -60, 2.6);
  road(33, 60, 33, -46, 2.6);
  road(-62, 14, -62, -32, 2.6);
  road(-88, -31, 30, -31, 2.3);
  road(46, -22, 88, -20, 2.4);
  road(0, 16, 0, 40, 3);
  road(66, 16, 62, 60, 2.4);
  for (let i = 0; i < 260; i++) soil(R(-15, 15), -8 + R(-14, 14), R(1.5, 4), 0.28);
  for (let i = 0; i < 240; i++) soil(R(-22, 22), R(36, 60), R(1.5, 4), 0.3);
  for (const [x, z, w, d] of HOUSE) for (let i = 0; i < 14; i++) soil(x + R(-w * 0.7, w * 0.7), z + R(-d * 0.8, d * 0.8), R(1, 2.6), 0.3);
  for (let z = -82; z <= 82; z += 0.7) soil(river(z), z, R(5, 6.5), 0.5, '70,60,48');
  /* 家 */
  for (const [x, z, w, d, f, kd] of HOUSE) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2,
      H = 2.9,
      ic = [x, z],
      Fz = f > 0 ? z1 : z0,
      Bz = f > 0 ? z0 : z1,
      pc = pick([
        [1, 1, 1],
        [0.95, 0.86, 0.7],
        [0.9, 0.9, 0.95],
      ]),
      g = R() < 0.5 ? 1 : -1;
    wall(
      'x',
      Fz,
      x0,
      x1,
      H,
      [
        [x + g * 0.9 - 0.95, x + g * 0.9 + 0.95, 0, 2.15],
        [x - g * 2.6 - 0.9, x - g * 2.6 + 0.9, 1, 2.1],
      ],
      ic,
      pc,
    );
    wall(
      'x',
      Bz,
      x0,
      x1,
      H,
      [
        [x - g * 1.8 - 0.85, x - g * 1.8 + 0.85, 0, 2.15],
        [x + g * 2.3 - 0.8, x + g * 2.3 + 0.8, 1, 2.05],
      ],
      ic,
      pc,
    );
    wall('z', x0, z0 + 0.1, z1 - 0.1, H, [[z - 0.8, z + 0.8, 1, 2.05]], ic, pc);
    wall('z', x1, z0 + 0.1, z1 - 0.1, H, [[z - 0.8, z + 0.8, 1, 2.05]], ic, pc);
    // 灯りのついた障子（撃ち抜けない壁の上に貼る）
    for (const [sx, Z, s] of [
      [x + g * 3.35, Fz, f],
      [x - g * 3.5, Bz, -f],
    ]) {
      const y = Z + s * 0.115;
      quad(
        'shoji',
        s > 0 ? [sx - 0.62, 1.02, y] : [sx + 0.62, 1.02, y],
        s > 0 ? [sx + 0.62, 1.02, y] : [sx - 0.62, 1.02, y],
        s > 0 ? [sx + 0.62, 2.1, y] : [sx - 0.62, 2.1, y],
        s > 0 ? [sx - 0.62, 2.1, y] : [sx + 0.62, 2.1, y],
        [0, 0, s],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        [1.15, 1, 0.85],
      );
      glows.push([sx, 1.5, y + s * 0.25, 2.4, 0.55]);
    }
    plane('tata', x0, z0, x1, z1, 0.02, 1.8, [0.8, 0.75, 0.65]);
    bx('wood', x - g * 3.6 - 0.4, 0, z - 1.1, x - g * 3.6 + 0.4, 1.05, z + 0.5, { c: [0.8, 0.6, 0.45] });
    bx('wood', x + g * 3.2 - 0.6, 0, z - f * 1.6 - 0.3, x + g * 3.2 + 0.6, 1.7, z - f * 1.6 + 0.3, { c: [0.7, 0.52, 0.4] });
    lamp(x + g * 1.5, 1.3, z - f * 2.2, 0.7, 0.9);
    const hi = kd ? 2.6 : R(1.7, 2.1);
    roof(x, z, w / 2 + 1, d / 2 + 1, w * 0.24, H - 0.12, H + hi, kd ? 'kaya' : 'tile', {
      c: kd
        ? [1, 1, 1]
        : pick([
            [1, 1, 1],
            [1.1, 1, 0.95],
            [0.9, 0.97, 1.12],
          ]),
    });
    // 縁側と軒の提灯、樽と薪
    bx('wood', x0 + 0.1, 0, Fz + (f > 0 ? 0.1 : -1), x1 - 0.1, 0.34, Fz + (f > 0 ? 1 : -0.1), { c: [0.85, 0.68, 0.52] });
    lamp(x + g * 2.2, 2.25, Fz + f * 0.85, 0.85, 1);
    if (R() < 0.8) {
      const a = x + g * (w / 2 - 0.6),
        b2 = Bz - f * 0.7;
      tube('wood', a, 0, b2, a, 1.05, b2, 0.42, 0.46, 12, [0.95, 0.75, 0.55], 1);
      tube('red', a, 0.25, b2, a, 0.32, b2, 0.45, 0.455, 12, [0.08, 0.07, 0.06]);
      solids.push(cyl(a, b2, 0.44, 1.05));
      plane('wood', a - 0.3, b2 - 0.3, a + 0.3, b2 + 0.3, 1.0, 1, [0.5, 0.4, 0.3]);
    }
    // 布のれん
    {
      const Z = Fz + f * 0.16,
        c = pick([
          [0.09, 0.1, 0.28],
          [0.42, 0.05, 0.06],
          [0.08, 0.22, 0.18],
        ]);
      for (let i = 0; i < 4; i++) {
        const a = x + g * 0.9 - 0.92 + i * 0.46;
        quad(
          'cloth',
          [a, 1.55, Z],
          [a + 0.44, 1.55, Z],
          [a + 0.44, 2.12, Z],
          [a, 2.12, Z],
          [0, 0, f],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
          c,
        );
      }
    }
    const bz = Bz - f * 1.55;
    perch.push({ bx: x + g * 0.4, bz: Bz - f * 0.62, px: x + g * 0.4, pz: z - f * (d * 0.18), py: 0, k: 'roof' });
  }
  /* 五重の塔 */
  const PZ = -8;
  {
    let y = 0,
      h = 5.4;
    const red = [0.42, 0.075, 0.05];
    for (const s of [-1, 1]) {
      wall(
        'x',
        PZ + s * h,
        -h,
        h,
        3.3,
        [
          [-1.2, 1.2, 0, 2.5],
          [-4.1, -2.6, 1, 2.2],
          [2.6, 4.1, 1, 2.2],
        ],
        [0, PZ],
        [1, 0.96, 0.88],
      );
      wall(
        'z',
        s * h,
        PZ - h + 0.1,
        PZ + h - 0.1,
        3.3,
        [
          [PZ - 1.2, PZ + 1.2, 0, 2.5],
          [PZ - 4, PZ - 2.6, 1, 2.2],
          [PZ + 2.6, PZ + 4, 1, 2.2],
        ],
        [0, PZ],
        [1, 0.96, 0.88],
      );
    }
    plane('wood', -h, PZ - h, h, PZ + h, 0.02, 2.4, [0.8, 0.62, 0.48]);
    for (const [a, b] of [
      [-2.2, -2.2],
      [2.2, -2.2],
      [-2.2, 2.2],
      [2.2, 2.2],
    ]) {
      tube('red', a, 0, PZ + b, a, 3.4, PZ + b, 0.3, 0.3, 12, red);
      solids.push(cyl(a, PZ + b, 0.3, 3.4));
    }
    for (const a of [-h, h]) for (const b of [-h, h]) tube('red', a, 0, PZ + b, a, 3.4, PZ + b, 0.24, 0.24, 10, red);
    lamp(0, 2.5, PZ, 1.5, 1.1);
    for (let i = 0; i < 5; i++) {
      const e = y + 3.15,
        a = h + 1.9;
      const r = roof(0, PZ, a, a, 0.02, e, e + (i === 4 ? 3.6 : 2.5));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(sx * (a - 0.35), e - 0.5, PZ + sz * (a - 0.35), 0.7, 0.8);
      if (i < 4) perch.push({ bx: pick([-1, 1]) * 3.6, bz: PZ + 5.4 + 0.65, px: R(-3, 3), pz: PZ + a - 1.1, py: 0, k: 'roof', lv: i });
      if (i === 4) {
        tube('red', 0, e + 3.4, PZ, 0, e + 7.4, PZ, 0.09, 0.05, 8, [0.55, 0.36, 0.1]);
        for (let k = 0; k < 6; k++) tube('red', 0, e + 4 + k * 0.45, PZ, 0, e + 4.1 + k * 0.45, PZ, 0.42 - k * 0.04, 0.42 - k * 0.04, 12, [0.6, 0.4, 0.12]);
        break;
      }
      h -= 0.82;
      y = e + 0.95;
      bx('plas', -h, y - 0.4, PZ - h, h, y + 3.3, PZ + h, { c: [1, 0.96, 0.88] });
      for (const s of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const p = -h + (k * h * 2) / 3;
          for (const o of [
            [p - 0.13, PZ + s * h - 0.06, p + 0.13, PZ + s * h + 0.06],
            [s * h - 0.06, PZ + p - 0.13, s * h + 0.06, PZ + p + 0.13],
          ])
            bx('red', o[0], y - 0.3, o[1], o[2], y + 3.3, o[3], { ghost: 1, c: red });
        }
      for (const s of [-1, 1]) {
        bx('red', -h - 0.1, y + 1, PZ + s * h - 0.09, h + 0.1, y + 1.2, PZ + s * h + 0.09, { ghost: 1, c: red });
        bx('red', s * h - 0.09, y + 1, PZ - h - 0.1, s * h + 0.09, y + 1.2, PZ + h + 0.1, { ghost: 1, c: red });
        const Z = PZ + s * (h + 0.02);
        quad(
          'shoji',
          [-s * 0.8, y + 1.25, Z],
          [s * 0.8, y + 1.25, Z],
          [s * 0.8, y + 2.5, Z],
          [-s * 0.8, y + 2.5, Z],
          [0, 0, s],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        );
        const W = s * (h + 0.02);
        quad(
          'shoji',
          [W, y + 1.25, PZ + s * 0.8],
          [W, y + 1.25, PZ - s * 0.8],
          [W, y + 2.5, PZ - s * 0.8],
          [W, y + 2.5, PZ + s * 0.8],
          [s, 0, 0],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
        );
      }
    }
  }
  /* 社：石段の上 */
  {
    const x = -62,
      z = -46;
    bx('stone', x - 10, 0, z - 8, x + 10, 3.2, z + 8, { u: 3 });
    for (let i = 0; i < 8; i++) bx('stone', x - 2.4, 0, z + 8 + i * 0.55, x + 2.4, 3.2 - (i + 1) * 0.36, z + 8 + (i + 1) * 0.55, { u: 2, c: [1.1, 1.1, 1.08] });
    bx('wood', x - 4, 3.2, z - 5, x + 4, 3.6, z + 2.4, { c: [0.8, 0.6, 0.45] });
    for (const a of [-3.6, 0, 3.6])
      for (const b of [-4.6, 2])
        if (a || b < 0) {
          tube('red', x + a, 3.6, z + b, x + a, 6.4, z + b, 0.18, 0.18, 10, [0.45, 0.08, 0.05]);
          solids.push({ ...cyl(x + a, z + b, 0.18, 6.4), y0: 3.6 });
        }
    bx('plas', x - 3.6, 3.6, z - 4.7, x + 3.6, 6.3, z - 1.6, {});
    quad(
      'shoji',
      [x - 1.6, 3.8, z - 1.58],
      [x + 1.6, 3.8, z - 1.58],
      [x + 1.6, 5.9, z - 1.58],
      [x - 1.6, 5.9, z - 1.58],
      [0, 0, 1],
      [
        [0, 0],
        [2, 0],
        [2, 1],
        [0, 1],
      ],
    );
    roof(x, z - 1.3, 5.6, 5.4, 2, 6.2, 9.2);
    lamp(x - 2, 5.4, z + 2.3, 1, 1);
    lamp(x + 2, 5.4, z + 2.3, 1, 1);
    const tori = (X, Z, s) => {
      const c = [0.62, 0.09, 0.05];
      for (const g of [-1, 1]) {
        tube('red', X + g * 1.9 * s, 0, Z, X + g * 1.75 * s, 3.7 * s, Z, 0.17 * s, 0.14 * s, 10, c);
        solids.push(cyl(X + g * 1.85 * s, Z, 0.17 * s, 3.7 * s));
        tube('red', X + g * 1.9 * s, 0, Z, X + g * 1.9 * s, 0.4, Z, 0.24 * s, 0.22 * s, 10, [0.05, 0.05, 0.06]);
      }
      bx('red', X - 2.3 * s, 2.75 * s, Z - 0.09, X + 2.3 * s, 2.98 * s, Z + 0.09, { ghost: 1, c });
      const b = bx('red', X - 2.9 * s, 3.62 * s, Z - 0.2 * s, X + 2.9 * s, 3.9 * s, Z + 0.2 * s, { c });
      b.pl = true;
      bx('red', X - 3.05 * s, 3.9 * s, Z - 0.26 * s, X + 3.05 * s, 4.04 * s, Z + 0.26 * s, { ghost: 1, c: [0.05, 0.045, 0.05] });
    };
    for (let i = 0; i < 9; i++) tori(x, -31 + i * 3.9, 1);
    tori(0, 34, 1.35);
  }
  /* 川、滝、赤い橋 */
  const wm = new T.ShaderMaterial({
    transparent: true,
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec2 u;varying vec3 w;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){vec3 v=normalize(cameraPosition-w);vec2 p=vec2(u.x*7.,u.y);float a=n(p*vec2(1.,1.3)-vec2(0.,t*1.5)),b=n(p*vec2(2.6,2.2)-vec2(0.,t*2.3)+a);vec3 nn=normalize(vec3((a-.5)*.5,1.,(b-.5)*.6));vec3 r=reflect(-v,nn);float k=pow(max(dot(normalize(vec3(r.x,0.,r.z)),vec3(-.885,0.,.465)),0.),2.);vec3 sk=mix(mix(vec3(.62,.30,.36),vec3(1.,.55,.25),k),vec3(.16,.12,.32),smoothstep(.05,.7,r.y));float fr=.18+.82*pow(1.-max(dot(v,nn),0.),3.);
      vec3 c=mix(vec3(.05,.10,.12),sk,fr)+smoothstep(.72,.85,b)*.35;float e=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x);c+=(1.-e)*smoothstep(.45,.6,b)*.4;gl_FragColor=vec4(c,.93*smoothstep(0.,.05,u.x)*smoothstep(1.,.95,u.x));\n#include <colorspace_fragment>\n}`,
  });
  {
    const p = [],
      u = [],
      ix = [];
    let k = 0;
    for (let z = -62; z <= 86; z += 1.5) {
      const x = river(z);
      p.push(x - 3.6, 0.035, z, x + 3.6, 0.035, z);
      u.push(0, z, 1, z);
      if (k) ix.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1);
      k++;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    const m = new T.Mesh(g, wm);
    m.renderOrder = 1;
    root.add(m);
    for (let z = -60; z < 64; z += R(1.6, 3.4))
      for (const s of [-1, 1])
        if (R() < 0.7 && Math.abs(z - 15.6) > 4 && Math.abs(z + 22) > 4 && Math.abs(z - 44) > 4) {
          const r = R(0.25, 0.75),
            x = river(z) + s * (3.6 + R(0.6));
          rocks.push([x, z, r]);
        }
  }
  for (const z of [15.6, -22, 44]) {
    const x = river(z),
      c = [0.6, 0.085, 0.05];
    bx('wood', x - 5.2, 0, z - 1.7, x + 5.2, 0.38, z + 1.7, { c: [0.95, 0.72, 0.52] });
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 5; i++) tube('red', x - 5 + i * 2, 0, z + s * 1.62, x - 5 + i * 2, 1.35, z + s * 1.62, 0.1, 0.1, 8, c);
      const b = bx('red', x - 5.1, 0.95, z + s * 1.62 - 0.06, x + 5.1, 1.12, z + s * 1.62 + 0.06, { c, ghost: 1 });
      bx('red', x - 5.1, 0.62, z + s * 1.62 - 0.04, x + 5.1, 0.7, z + s * 1.62 + 0.04, { c, ghost: 1 });
      solids.push(box(x - 5.1, 0.38, z + s * 1.62 - 0.06, x + 5.1, 1.12, z + s * 1.62 + 0.06));
    }
    lamp(x - 5, 1.75, z - 1.62, 0.7, 0.8);
    lamp(x + 5, 1.75, z + 1.62, 0.7, 0.8);
  }
  {
    const X0 = river(-62);
    for (const [x, z, w, d, h] of [
      [X0 - 9, -64, 13, 8, 9],
      [X0 + 9.4, -64, 13, 8, 10.5],
      [X0, -66, 9, 5, 8.2],
      [X0 + 18, -62, 9, 10, 7],
      [X0 - 18, -63, 8, 9, 5.6],
    ]) {
      crag(x, z, w, d, h);
    }
    const f = new T.Mesh(
      new T.PlaneGeometry(5, 8.4, 1, 12),
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        uniforms: { t: wm.uniforms.t },
        vertexShader: 'varying vec2 u;void main(){u=uv;vec3 p=position;p.z+=(1.-uv.y)*(1.-uv.y)*1.6;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader: `varying vec2 u;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float a=n(vec2(u.x*22.,u.y*3.+t*3.4)),b=n(vec2(u.x*60.,u.y*6.+t*5.));float e=smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x);gl_FragColor=vec4(mix(vec3(.62,.55,.72),vec3(1.,.93,.88),a*.6+b*.5),(.45+.55*a)*e);\n#include <colorspace_fragment>\n}`,
      }),
    );
    f.position.set(X0, 4.2, -63.3);
    f.renderOrder = 2;
    root.add(f);
    glows.push([X0, 0.9, -61.5, 6, -0.35], [X0 - 1.5, 1.4, -61, 5, -0.25]);
  }
  function crag(x, z, w, d, h) {
    solids.push(box(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2));
    const g = new T.BoxGeometry(w, h, d, Math.ceil(w / 1.1), Math.ceil(h / 1.1), Math.ceil(d / 1.1)).toNonIndexed(),
      p = g.attributes.position,
      A = acc.rock,
      H = (a, b, c) => Math.sin(a * 1.7 + b * 2.3 + x) * Math.sin(b * 1.9 + c * 1.3) * 0.24 + Math.sin(a * 4.1 + c * 3.7 + b * 3.3) * 0.12;
    const P = [];
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i),
        n = H(a, b, c);
      P.push([x + a * (1 + n * 0.13), h / 2 + b + (b > h / 2 - 0.01 ? 0 : n * 0.5), z + c * (1 + n * 0.18)]);
    }
    for (let i = 0; i < P.length; i += 3) {
      const u = new T.Vector3(...P[i + 1]).sub(new T.Vector3(...P[i])),
        v = new T.Vector3(...P[i + 2]).sub(new T.Vector3(...P[i])),
        n = u.cross(v).normalize(),
        c = n.y > 0.7 ? [0.62, 0.72, 0.4] : [1, 0.95, 0.9];
      for (let k = 0; k < 3; k++) {
        A.p.push(...P[i + k]);
        A.n.push(n.x, n.y, n.z);
        A.u.push((P[i + k][0] + P[i + k][2]) / 3.4, (P[i + k][1] + (n.y > 0.7 ? P[i + k][2] : 0)) / 3.4);
        A.c.push(...c);
      }
    }
  }
  for (const [x, z, r] of rocks) solids.length && boulder(x, z, r);
  function boulder(x, z, r) {
    const g = new T.IcosahedronGeometry(r, 1),
      p = g.attributes.position,
      A = acc.rock,
      s = [R(0.8, 1.3), R(0.6, 0.9), R(0.8, 1.2)],
      o = R(9);
    for (let i = 0; i < p.count; i += 3) {
      const P = [0, 1, 2].map((k) => {
          const a = p.getX(i + k),
            b = p.getY(i + k),
            c = p.getZ(i + k),
            n = 1 + Math.sin((a * 5) / r + o) * 0.1 + Math.sin((c * 6) / r + (b * 4) / r + o) * 0.1;
          return [x + a * n * s[0], b * n * s[1] + r * 0.15, z + c * n * s[2]];
        }),
        u = new T.Vector3(...P[1]).sub(new T.Vector3(...P[0])),
        v = new T.Vector3(...P[2]).sub(new T.Vector3(...P[0])),
        n = u.cross(v).normalize();
      for (const q2 of P) {
        A.p.push(...q2);
        A.n.push(n.x, n.y, n.z);
        A.u.push((q2[0] + q2[2]) / 2, q2[1] / 2);
        A.c.push(1, 0.97, 0.93);
      }
    }
    if (r > 0.5) solids.push(cyl(x, z, r * 0.95, r * 0.8));
  }
  /* 木 */
  const SAK = ['#f7b3c8', '#ef8fb0', '#ffd0dc', '#e87a9f'].map((c) => new T.Color(c)),
    leaf = [],
    pine = [],
    put = (L, x, y, z, s, cx, cy, cz, c) => L.push([x, y, z, s, cx, cy, cz, c]),
    RED = ['#c2371c', '#d9581f', '#e07a24', '#a82a1f'].map((c) => new T.Color(c)),
    GRN = ['#3f5a26', '#55702c', '#6b7d33', '#34502a'].map((c) => new T.Color(c)),
    PIN = ['#1f3d2c', '#2a4b32', '#36573a'].map((c) => new T.Color(c));
  const puffT = (L, x, y, z, r, n, C) => {
    const c = pick(C);
    for (let i = 0; i < n; i++) {
      const u = R(-1, 1),
        a = R(6.3),
        k = Math.sqrt(1 - u * u),
        d = r * Math.pow(R(), 0.35),
        dx = Math.cos(a) * k * d,
        dy = u * d * 0.62,
        dz = Math.sin(a) * k * d;
      put(L, x + dx, y + dy, z + dz, r * R(0.75, 1.15), dx, dy + r * 0.35, dz, c.clone().multiplyScalar(R(0.75, 1.25) * (0.72 + 0.4 * (u * 0.5 + 0.5))));
    }
  };
  GIANT.forEach(([x, z], gi) => {
    const r = R(0.72, 0.95),
      h = R(13, 16.5),
      mp = gi % 3 === 0,
      C = gi % 5 === 2 ? SAK : mp ? RED : gi % 3 === 1 ? GRN : [...GRN, RED[2]],
      D = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].sort(() => R() - 0.5);
    tube('bark', x, -0.1, z, x, 1.3, z, r * 1.75, r * 1.05, 14, [1, 1, 1], 1.4);
    tube('bark', x, 1.3, z, x, h, z, r * 1.05, r * 0.5, 14, [1, 1, 1], 1.4);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28 + R(0.5),
        L = r * R(1.9, 2.8);
      tube(
        'bark',
        x + Math.cos(a) * r * 0.6,
        0.75,
        z + Math.sin(a) * r * 0.6,
        x + Math.cos(a) * L,
        -0.12,
        z + Math.sin(a) * L,
        0.34 * r,
        0.1,
        6,
        [0.9, 0.9, 0.9],
        1.4,
      );
    }
    const t = cyl(x, z, r, h);
    t.tree = true;
    solids.push(t);
    const hs = [4.6 + R(0.5), 7.6 + R(0.5), 10.6 + R(0.4)];
    hs.forEach((y, i) => {
      const n = i === 0 ? 2 : 3;
      for (let k = 0; k < n; k++) {
        const [a, b] = D[(k + i) % 4],
          L = R(3.6, 4.8) - i * 0.4,
          e = [x + a * (L + r), z + b * (L + r)];
        tube('bark', x, y - 0.55, z, x + a * (L * 0.5 + r), y - 0.28, z + b * (L * 0.5 + r), 0.34, 0.28, 8, [1, 1, 1], 1.2);
        tube('bark', x + a * (L * 0.5 + r), y - 0.28, z + b * (L * 0.5 + r), e[0], y - 0.22, e[1], 0.28, 0.16, 8, [1, 1, 1], 1.2);
        const wd = 0.42;
        solids.push({
          ...box(
            a ? Math.min(x + a * r * 0.6, e[0]) : x - wd,
            y - 0.35,
            b ? Math.min(z + b * r * 0.6, e[1]) : z - wd,
            a ? Math.max(x + a * r * 0.6, e[0]) : x + wd,
            y,
            b ? Math.max(z + b * r * 0.6, e[1]) : z + wd,
          ),
          pl: true,
        });
        perch.push({ bx: x + a * (r + 0.55), bz: z + b * (r + 0.55), px: x + a * (r + R(1, L * 0.6)), pz: z + b * (r + R(1, L * 0.6)), py: y, k: 'tree' });
        puffT(leaf, e[0] + a * 0.7, y + R(0.7, 1.4), e[1] + b * 0.7, R(1.7, 2.4), q.hi ? 26 : 15, C);
      }
    });
    // 見張り台
    if (gi % 4 === 0) {
      const y = hs[1];
      tube('wood', x, y - 0.12, z, x, y, z, 2.1, 2.1, 14, [0.95, 0.72, 0.52], 1);
      {
        const n = 14;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283,
            b = ((i + 1) / n) * 6.283;
          quad(
            'wood',
            [x, y, z],
            [x + Math.cos(b) * 2.1, y, z + Math.sin(b) * 2.1],
            [x + Math.cos(a) * 2.1, y, z + Math.sin(a) * 2.1],
            [x, y, z],
            [0, 1, 0],
            [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 0],
            ],
            [0.95, 0.72, 0.52],
          );
          if (i % 2)
            tube('wood', x + Math.cos(a) * 2, y, z + Math.sin(a) * 2, x + Math.cos(a) * 2, y + 0.8, z + Math.sin(a) * 2, 0.05, 0.05, 6, [0.8, 0.6, 0.45]);
        }
      }
      solids.push({ ...cyl(x, z, 2.1, y), y0: y - 0.14, pl: true });
      lamp(x + 1.8, y + 1.1, z, 0.8, 1);
    }
    for (let i = 0; i < 8; i++) {
      const a = R(6.3),
        d = R(0.5, 3.2);
      puffT(leaf, x + Math.cos(a) * d, h + R(-1.6, 1.8), z + Math.sin(a) * d, R(2, 2.9), q.hi ? 30 : 17, C);
    }
    solids.push({ ...cyl(x, z, 1.2, h), y0: h - 0.2, pl: true });
  });
  const small = (x, z, out) => {
    const h = R(6.5, 10),
      r = R(0.2, 0.3),
      mp = R() < 0.32;
    tube('bark', x, 0, z, x + (out ? R(-0.4, 0.4) : 0), h, z, r * 1.3, r * 0.5, out ? 6 : 9, [1, 1, 1], 1.4);
    if (!out) {
      const t = cyl(x, z, r * 1.15, h * 0.8);
      t.tree = true;
      solids.push(t);
      solids.push({ ...cyl(x, z, 0.9, h * 0.8), y0: h * 0.8 - 0.2, pl: true });
    }
    if (mp) for (let i = 0; i < 4; i++) puffT(leaf, x + R(-1, 1), h * R(0.6, 0.95), z + R(-1, 1), R(1.4, 2), out ? 11 : 18, RED);
    else {
      const n = out ? 4 : 5;
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1);
        puffT(pine, x + R(-0.3, 0.3), h * (0.38 + f * 0.64), z + R(-0.3, 0.3), 2.5 - f * 1.6, out ? 9 : q.hi ? 17 : 10, PIN);
      }
    }
  };
  build(FX, FZ, 0.8);
  const okAt = (x, z, r) =>
    free(x, z, r) &&
    Math.hypot(x + 19, z - 3) > 5 &&
    Math.hypot(x - 23.5, z + 5.6) > 5 &&
    Math.abs(x - river(z)) > 5 &&
    Math.abs(z - 15.6) > 4.4 &&
    Math.abs(x) > 3 &&
    !GIANT.some((g) => Math.hypot(g[0] - x, g[1] - z) < 4) &&
    !(Math.abs(x + 62) < 4 && z > -36 && z < 16) &&
    !(Math.abs(x) < 17 && z > -24 && z < 10) &&
    !(Math.abs(x) < 23 && z > 34);
  const sm = [];
  for (let g = 0, n = 0; g < 2600 && n < 74; g++) {
    const x = R(-FX + 2, FX - 2),
      z = R(-FZ + 2, FZ - 2);
    if (x < -40 && z > 31) continue;
    const fo = (x > 48 && (z < -38 || z > 28)) || x < -66;
    if (!fo && R() < 0.55) continue;
    if (!okAt(x, z, 1.6) || sm.some((o) => Math.hypot(o[0] - x, o[1] - z) < 3.4)) continue;
    sm.push([x, z]);
    n++;
  }
  for (const [x, z] of sm) small(x, z);
  for (let i = 0; i < (q.hi ? 120 : 70); i++) {
    const a = R(6.283),
      x = Math.cos(a) * R(100, 132),
      z = Math.sin(a) * R(76, 106);
    small(x, z, true);
  }
  /* 竹林 */
  const bam = [];
  for (let g = 0; g < 4000 && bam.length < (q.hi ? 520 : 300); g++) {
    const x = R(-88, -41),
      z = R(32, 64);
    if (!okAt(x, z, 0.5) || Math.abs(x + 34) < 4) continue;
    const w = Math.abs(z - (47 + Math.sin(x * 0.18) * 7));
    if (w < 1.9) continue;
    bam.push([x, z, R(8, 12), R(0.045, 0.075), R(-0.05, 0.05), R(-0.05, 0.05)]);
  }
  {
    const g = new T.CylinderGeometry(0.8, 1, 1, 7, 1).translate(0, 0.5, 0),
      t = T2(64, 512, (c, w, h) => {
        const l = c.createLinearGradient(0, 0, w, 0);
        l.addColorStop(0, '#5a7a2c');
        l.addColorStop(0.5, '#a9bf5a');
        l.addColorStop(1, '#4c6a28');
        c.fillStyle = l;
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 2; i++) {
          c.fillStyle = '#e6e6b4';
          c.fillRect(0, i * 256, w, 7);
          c.fillStyle = '#3a4a1c';
          c.fillRect(0, i * 256 + 7, w, 4);
        }
      });
    t.repeat.set(1, 9);
    const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ map: t, roughness: 0.45 }), bam.length),
      M = new T.Matrix4(),
      Q = new T.Quaternion(),
      E = new T.Euler();
    bam.forEach(([x, z, h, r, a, b], i) => {
      m.setMatrixAt(i, M.compose(new T.Vector3(x, 0, z), Q.setFromEuler(E.set(a, 0, b)), new T.Vector3(r, h, r)));
      m.setColorAt(i, new T.Color().setHSL(R(0.18, 0.25), R(0.4, 0.6), R(0.42, 0.6)));
    });
    m.castShadow = true;
    m.frustumCulled = false;
    root.add(m);
    const C = ['#6f8f35', '#8aa545', '#587a30'].map((c) => new T.Color(c));
    for (const [x, z, h, r, a, b] of bam) for (let i = 0; i < (q.hi ? 4 : 2); i++) puffT(pine, x - b * h, h * R(0.68, 1), z + a * h, R(0.9, 1.4), 2, C);
  }
  /* 修行場：高さの違う丸太、木人、的 */
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283 * 1.6,
      x = -9 + Math.cos(a) * (3 + i * 0.33),
      z = 48 + Math.sin(a) * (2.4 + i * 0.24),
      h = 0.4 + i * 0.27;
    if (!free(x, z, 0.5)) continue;
    tube('bark', x, 0, z, x, h, z, 0.46, 0.44, 12, [1.25, 1.1, 0.95], 1.2);
    tube('wood', x, h - 0.02, z, x, h + 0.01, z, 0.42, 0.42, 12, [1.3, 1, 0.75]);
    {
      for (let k = 0; k < 12; k++) {
        const u = (k / 12) * 6.283,
          v = ((k + 1) / 12) * 6.283;
        quad(
          'wood',
          [x, h + 0.01, z],
          [x + Math.cos(v) * 0.43, h + 0.01, z + Math.sin(v) * 0.43],
          [x + Math.cos(u) * 0.43, h + 0.01, z + Math.sin(u) * 0.43],
          [x, h + 0.01, z],
          [0, 1, 0],
          [
            [0.5, 0.5],
            [0.7, 0.5],
            [0.7, 0.7],
            [0.5, 0.5],
          ],
          [1.35, 1.05, 0.8],
        );
      }
    }
    solids.push(cyl(x, z, 0.46, h));
  }
  for (const [x, z] of [
    [7, 42],
    [11, 45],
    [15, 42],
    [9, 52],
    [14, 55],
  ]) {
    tube('wood', x, 0, z, x, 1.75, z, 0.2, 0.18, 10, [1, 0.78, 0.58], 1);
    for (const y of [0.9, 1.3]) tube('wood', x - 0.6, y, z + 0.12, x + 0.6, y, z + 0.12, 0.06, 0.06, 8, [0.9, 0.7, 0.5]);
    tube('cloth', x, 1.75, z, x, 2.05, z, 0.17, 0.13, 10, [0.75, 0.65, 0.5]);
    solids.push(cyl(x, z, 0.24, 2));
  }
  for (const x of [-4, 0, 4]) {
    const c = x + 18;
    bx('kaya', c - 0.8, 0.3, 58.6, c + 0.8, 2, 58.9, { c: [1.3, 1.15, 0.9] });
    for (let k = 0; k < 4; k++)
      quad(
        'cloth',
        ...[
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]
          .map(([a, b]) => [c + a * (0.62 - k * 0.15), 1.2 + b * (0.62 - k * 0.15), 58.58 - k * 0.008])
          .reverse(),
        [0, 0, -1],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        k % 2 ? [0.85, 0.82, 0.72] : [0.5, 0.07, 0.05],
      );
  }
  /* 太鼓：踏むと高く跳ねる */
  const drums = [],
    barrels = [];
  for (const [x, z] of [
    [-9, 6],
    [9, 5.6],
    [-11, -21],
    [11, -20.5],
    [24, 14.5],
    [-25, 14.8],
    [0, 27],
    [-31, -9],
    [33.6, 2],
    [-7, 38.5],
    [14, -33],
    [-41, 0],
  ]) {
    const a = [0.62, 0.07, 0.045];
    tube('red', x, 0, z, x, 0.34, z, 1.12, 1.2, 26, a);
    tube('red', x, 0.02, z, x, 0.07, z, 1.19, 1.19, 26, [0.06, 0.05, 0.05]);
    tube('red', x, 0.27, z, x, 0.32, z, 1.26, 1.26, 26, [0.06, 0.05, 0.05]);
    const n = 26;
    for (let i = 0; i < n; i++) {
      const u = (i / n) * 6.283,
        v = ((i + 1) / n) * 6.283;
      quad(
        'plas',
        [x, 0.345, z],
        [x + Math.cos(v) * 1.2, 0.345, z + Math.sin(v) * 1.2],
        [x + Math.cos(u) * 1.2, 0.345, z + Math.sin(u) * 1.2],
        [x, 0.345, z],
        [0, 1, 0],
        [
          [0.5, 0.5],
          [0.6, 0.5],
          [0.6, 0.6],
          [0.5, 0.5],
        ],
        [1.15, 1.05, 0.9],
      );
      quad(
        'red',
        [x, 0.352, z],
        [x + Math.cos(v) * 0.5, 0.352, z + Math.sin(v) * 0.5],
        [x + Math.cos(u) * 0.5, 0.352, z + Math.sin(u) * 0.5],
        [x, 0.352, z],
        [0, 1, 0],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
        ],
        i % 9 < 5 ? [0.75, 0.05, 0.04] : [0.95, 0.9, 0.8],
      );
      if (i % 2)
        tube('red', x + Math.cos(u) * 1.21, 0.17, z + Math.sin(u) * 1.21, x + Math.cos(u) * 1.25, 0.17, z + Math.sin(u) * 1.25, 0.03, 0.02, 6, [0.9, 0.7, 0.2]);
    }
    drums.push({ x, z });
  }
  /* 花火の樽：当てると爆発する */
  for (const [x, z] of [
    [-4.6, 12],
    [5.4, 13],
    [-15, -17],
    [15.5, -15],
    [21, 18.6],
    [-22, 19],
    [-30, 3],
    [30.5, -13],
    [3, 36],
    [-9, 31],
    [-28, -24],
    [6, -31],
  ]) {
    if (!free(x, z, 0.5)) continue;
    const s = cyl(x, z, 0.5, 1.2);
    s.boom = 1;
    solids.push(s);
    barrels.push(s);
    const g = new T.Group(),
      bm = new T.MeshStandardMaterial({ color: 0xe8432a, roughness: 0.5 }),
      b = new T.Mesh(
        new T.LatheGeometry(
          [
            [0, 0],
            [0.42, 0],
            [0.52, 0.55],
            [0.42, 1.1],
            [0, 1.1],
          ].map((q) => new T.Vector2(...q)),
          22,
        ),
        bm,
      );
    b.castShadow = true;
    g.add(b);
    for (const y of [0.14, 0.55, 0.96]) {
      const o = new T.Mesh(
        new T.TorusGeometry(y === 0.55 ? 0.525 : 0.455, 0.03, 8, 26).rotateX(Math.PI / 2),
        new T.MeshStandardMaterial({ color: 0xffd24a, metalness: 0.5, roughness: 0.35 }),
      );
      o.position.y = y;
      g.add(o);
    }
    const f = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.3, 6), new T.MeshStandardMaterial({ color: 0xf4efe0 }));
    f.position.set(0, 1.22, 0);
    f.rotation.z = 0.3;
    const sp = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), new T.MeshBasicMaterial({ color: 0xfff2a0 }));
    sp.position.set(-0.045, 1.38, 0);
    g.add(f, sp);
    g.position.set(x, 0, z);
    root.add(g);
    s.g = g;
    s.h0 = 1.2;
  }
  /* 温泉：入ると体力が戻る */
  const spa = { x: -19, z: 3, r: 3.3 };
  {
    const { x, z, r: q2 } = spa;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 6.283;
      const sv = solids.length;
      boulder(x + Math.cos(a) * q2, z + Math.sin(a) * q2, R(0.42, 0.5));
      solids.length = sv;
    }
    const m = new T.Mesh(
      new T.CircleGeometry(q2 - 0.1, 40).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0x4fbfb8, roughness: 0.3, metalness: 0, envMapIntensity: 0.7, emissive: 0x1f6a66 }),
    );
    m.position.set(x, 0.13, z);
    root.add(m);
    bx('wood', x - 1.1, 0, z - q2 - 0.9, x + 1.1, 0.1, z - q2 - 0.2, { ghost: 1 });
    lamp(x - 2.9, 1.9, z - 2.9, 0.9, 1);
    tube('wood', x - 2.9, 0, z - 2.9, x - 2.9, 1.7, z - 2.9, 0.06, 0.05, 6, [0.7, 0.55, 0.4]);
  }
  /* 巨大な招き猫 */
  const cat = new T.Group();
  {
    const W2 = new T.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.35 }),
      O = new T.MeshStandardMaterial({ color: 0xe98a2c, roughness: 0.4 }),
      K2 = new T.MeshStandardMaterial({ color: 0x17141c, roughness: 0.3 }),
      RD = new T.MeshStandardMaterial({ color: 0xcf2418, roughness: 0.4 }),
      GO = new T.MeshStandardMaterial({ color: 0xffc52e, metalness: 0.7, roughness: 0.28 }),
      PK = new T.MeshStandardMaterial({ color: 0xf59aa0, roughness: 0.5 }),
      e = (m, x, y, z, a, b, c, P2 = cat) => {
        const o = new T.Mesh(new T.SphereGeometry(1, 30, 22), m);
        o.position.set(x, y, z);
        o.scale.set(a, b, c);
        o.castShadow = true;
        P2.add(o);
        return o;
      };
    e(W2, 0, 2.5, 0, 2.3, 2.6, 2.05);
    e(W2, 0, 6, 0.1, 2.05, 1.75, 1.8);
    e(O, 1.05, 7, 0.0, 0.95, 0.75, 1.2);
    for (const g of [-1, 1]) {
      const h = new T.Mesh(new T.ConeGeometry(0.72, 1.35, 4), g > 0 ? O : W2);
      h.position.set(g * 1.25, 7.65, 0.1);
      h.rotation.z = -g * 0.3;
      h.castShadow = true;
      cat.add(h);
      const i = new T.Mesh(new T.ConeGeometry(0.42, 0.85, 4), PK);
      i.position.set(g * 1.22, 7.55, 0.4);
      i.rotation.z = -g * 0.3;
      cat.add(i);
      e(K2, g * 0.75, 6.15, 1.66, 0.2, 0.34, 0.16);
      e(W2, g * 0.75 + 0.07, 6.28, 1.79, 0.07, 0.09, 0.05);
      e(PK, g * 1.2, 5.65, 1.42, 0.3, 0.17, 0.1);
      for (const y of [-0.12, 0.12]) {
        const w = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.1, 5), K2);
        w.position.set(g * 1.65, 5.75 + y, 1.2);
        w.rotation.set(0, g * 0.5, Math.PI / 2 + y * 1.6);
        cat.add(w);
      }
      e(W2, g * 1.05, 0.45, 1.55, 0.75, 0.5, 0.95);
    }
    e(PK, 0, 5.85, 1.86, 0.13, 0.1, 0.08);
    const c = new T.Mesh(new T.TorusGeometry(1.62, 0.2, 12, 36).rotateX(Math.PI / 2), RD);
    c.position.y = 4.55;
    c.scale.z = 0.9;
    cat.add(c);
    e(GO, 0, 4.25, 1.62, 0.42, 0.42, 0.38);
    const k = new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 0.16, 34).scale(0.8, 1, 1.2).rotateX(Math.PI / 2), GO);
    k.position.set(-0.15, 2.7, 2.02);
    k.rotation.x = -0.12;
    cat.add(k);
    const arm = new T.Group();
    arm.position.set(1.75, 4, 0.3);
    e(W2, 0.25, 0.9, 0.25, 0.5, 1.35, 0.5, arm);
    e(W2, 0.3, 2.1, 0.45, 0.62, 0.6, 0.6, arm);
    cat.add(arm);
    cat.arm = arm;
    e(W2, -1.65, 3.1, 1.1, 0.5, 1.15, 0.55).rotation.x = 0.4;
    cat.position.set(23.5, 0.5, -5.6);
    cat.rotation.y = -1.1;
    cat.scale.setScalar(1.05);
    root.add(cat);
    bx('stone', 20.9, 0, -8.2, 26.1, 0.5, -3, { u: 2 });
    solids.push({ ...cyl(23.5, -5.6, 2.3, 8), y0: 0.5 });
  }
  /* こいのぼり */
  const koi = [];
  for (const [x, z, y] of [
    [36, 20, 9],
    [36, 20, 7.4],
    [36, 20, 6],
    [-16.5, 33, 9],
    [-16.5, 33, 7.5],
  ]) {
    const col = koi.length % 3 === 0 ? '#20242e' : koi.length % 3 === 1 ? '#c8281c' : '#2458b0',
      t = T2(256, 128, (g, w, h) => {
        g.fillStyle = col;
        g.fillRect(0, 0, w, h);
        for (let i = 2; i < 9; i++)
          for (let j = 0; j < 5; j++) {
            g.strokeStyle = 'rgba(255,255,255,.8)';
            g.lineWidth = 5;
            g.beginPath();
            g.arc(i * 26, j * 32 + (i % 2) * 16 - 8, 15, -1.5, 1.5);
            g.stroke();
          }
        g.fillStyle = '#fff';
        g.fillRect(0, 0, 46, h);
        g.fillStyle = '#111';
        for (const v of [36, 92]) {
          g.beginPath();
          g.arc(26, v, 12, 0, 7);
          g.fill();
        }
      }),
      gm2 = new T.CylinderGeometry(0.5, 0.24, 3.6, 14, 8, true).rotateZ(Math.PI / 2).translate(1.9, 0, 0);
    const uv = gm2.attributes.uv,
      ps = gm2.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 3.7, uv.getX(i));
    const m = new T.Mesh(gm2, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: 0.8 }));
    m.position.set(x, y, z);
    m.castShadow = true;
    root.add(m);
    koi.push(m);
  }
  for (const [x, z] of [
    [36, 20],
    [-16.5, 33],
  ]) {
    tube('wood', x, 0, z, x, 10.5, z, 0.12, 0.07, 8, [0.9, 0.7, 0.5]);
    solids.push(cyl(x, z, 0.14, 10));
  }
  /* 石垣、石灯籠、木箱、のぼり */
  for (const [x, z, w, d, h] of [
    [-18, 14.2, 0.5, 1, 1.2],
    [-20, -32, 8, 0.6, 1.25],
    [13, -34, 7, 0.6, 1.25],
    [-46, -24, 0.6, 8, 1.25],
    [40 - 7, 30, 0.6, 6, 1.2],
    [52, 38, 8, 0.6, 1.2],
    [80, 2, 0.6, 9, 1.25],
    [-68, 24, 8, 0.6, 1.2],
    [-28, 43, 0.6, 7, 1.25],
    [24, 44, 0.6, 8, 1.25],
    [-6, 8, 6, 0.6, 1.1],
    [8, 8, 6, 0.6, 1.1],
    [-12, -14, 0.6, 6, 1.1],
    [12, -12, 0.6, 6, 1.1],
    [48, -44, 7, 0.6, 1.25],
    [-50, -34, 8, 0.6, 1.2],
    [64, -20, 0.6, 6, 1.2],
    [-86, -20, 7, 0.6, 1.2],
  ]) {
    bx('stone', x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2, { u: 1.7 });
    bx('tile', x - w / 2 - 0.1, h, z - d / 2 - 0.1, x + w / 2 + 0.1, h + 0.12, z + d / 2 + 0.1, { ghost: 1, u: 0.8 });
  }
  const toro = (x, z) => {
    tube('stone', x, 0, z, x, 0.2, z, 0.42, 0.36, 8);
    tube('stone', x, 0.2, z, x, 1.05, z, 0.15, 0.13, 8);
    tube('stone', x, 1.05, z, x, 1.2, z, 0.2, 0.36, 8);
    bx('shoji', x - 0.2, 1.2, z - 0.2, x + 0.2, 1.55, z + 0.2, { ghost: 1, u: 0.4 });
    tube('stone', x, 1.55, z, x, 1.95, z, 0.5, 0.06, 8);
    solids.push(cyl(x, z, 0.36, 1.75));
    glows.push([x, 1.38, z, 2.6, 0.8]);
  };
  for (const [x, z] of [
    [-4.2, 6.5],
    [4.2, 6.5],
    [-4.2, -22],
    [4.2, -22],
    [-65, -32],
    [-59, -32],
    [-65, 0],
    [-59, 0],
    [-37, 12],
    [-31, 12],
    [30, 12.4],
    [36.5, 12.4],
    [-9, 38],
    [4.6, 33],
    [-4.6, 33],
    [60, 18.8],
    [-66, 18.6],
    [-22, -35],
  ])
    toro(x, z);
  for (let g = 0, n = 0; g < 900 && n < 34; g++) {
    const x = R(-FX + 5, FX - 5),
      z = R(-FZ + 5, FZ - 5);
    if (!okAt(x, z, 1.5) || (x < -40 && z > 31)) continue;
    n++;
    const s = R(0.9, 1.25);
    bx('wood', x, 0, z, x + s, s, z + s, { u: 1.2, c: [1.15, 0.88, 0.62] });
    for (const e of [0, s - 0.1]) bx('wood', x - 0.02, e, z - 0.02, x + s + 0.02, e + 0.1, z + s + 0.02, { ghost: 1, c: [0.6, 0.45, 0.35] });
    if (R() < 0.4) bx('wood', x + 0.2, s, z + 0.2, x + s - 0.1, s * 1.75, z + s - 0.1, { u: 1.2, c: [1.05, 0.8, 0.58] });
  }
  const flagT = (t, c) =>
      T2(128, 512, (g, w, h) => {
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#f4ead2';
        g.font = '400 92px "Dela Gothic One",sans-serif';
        g.textAlign = 'center';
        [...t].forEach((s, i) => g.fillText(s, 64, 120 + i * 112));
      }),
    flags = [];
  const FM = [
    ['言霊の里', '#7a1712'],
    ['術くらべ', '#1c2450'],
    ['忍', '#143a30'],
  ].map(([t, c]) => new T.MeshStandardMaterial({ map: flagT(t, c), side: T.DoubleSide, roughness: 1 }));
  [
    [-22, 12.4],
    [-10, 12.4],
    [10, 12.4],
    [19, 12.4],
    [-47, 12.4],
    [50, 12.4],
    [61, 12.4],
    [-24, 38],
    [21, 38],
    [-7, -31],
    [8, -31],
    [-57, -36],
    [-67, -36],
  ].forEach(([x, z], i) => {
    tube('wood', x, 0, z, x, 4.6, z, 0.05, 0.04, 6, [0.7, 0.55, 0.4]);
    const g = new T.PlaneGeometry(0.8, 3.2, 1, 6).translate(0.44, 0, 0),
      m = new T.Mesh(g, FM[i % 3]);
    m.position.set(x, 2.9, z);
    m.rotation.y = R(-0.4, 0.4);
    m.castShadow = true;
    root.add(m);
    flags.push(m);
  });
  /* 通りの提灯 */
  const str = (x0, z0, x1, z1, h, n) => {
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        y = h - Math.sin(f * Math.PI) * 0.7;
      if (i && i < n) lamp(x0 + (x1 - x0) * f, y - 0.3, z0 + (z1 - z0) * f, 0.62, 1);
      if (i) {
        const g = (i - 1) / n;
        tube(
          'red',
          x0 + (x1 - x0) * g,
          h - Math.sin(g * Math.PI) * 0.7,
          z0 + (z1 - z0) * g,
          x0 + (x1 - x0) * f,
          y,
          z0 + (z1 - z0) * f,
          0.012,
          0.012,
          3,
          [0.03, 0.02, 0.02],
        );
      }
    }
  };
  for (const x of [-58, -46, -33.5, -20.5, -7, 6, 18.5, 32, 49, 61]) str(x, 12, x + 1.5, 19.4, 4.2, 5);
  for (const [a, b] of [
    [-FX - 1.4, 0],
    [FX + 1.4, 0],
  ])
    for (let z = -FZ - 1; z < FZ + 1; z += 1.02) fence(a, z);
  for (const b of [-FZ - 1, FZ + 1])
    for (let x = -FX - 1; x < FX + 1; x += 1.02) if (!(b < 0 && Math.abs(x - river(-62)) < 22) && Math.abs(x - river(b)) > 4) fence(x, b);
  function fence(x, z) {
    const h = R(2.7, 3.3);
    tube('bark', x, 0, z, x, h, z, 0.5, 0.46, 6, [1.05, 0.9, 0.78], 1.4);
    tube('bark', x, h, z, x, h + 0.5, z, 0.46, 0.02, 6, [1.4, 1.1, 0.85], 1.4);
  }
  /* まとめて1枚ずつにする */
  for (const k in acc) {
    const A = acc[k];
    if (!A.p.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(A.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(A.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(A.u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(A.c, 3));
    const m = new T.Mesh(g, mats[k]);
    m.castShadow = k !== 'shoji';
    m.receiveShadow = k !== 'shoji';
    root.add(m);
  }
  /* 葉 */
  const card = (fn) => T2(256, 256, fn),
    lt = card((g) => {
      for (let i = 0; i < 150; i++) {
        const a = R(6.3),
          d = Math.sqrt(R()) * 108,
          x = 128 + Math.cos(a) * d,
          y = 128 + Math.sin(a) * d,
          b = R(150, 255) | 0;
        g.save();
        g.translate(x, y);
        g.rotate(R(6.3));
        g.fillStyle = `rgb(${b},${b},${b})`;
        g.beginPath();
        for (let k = 0; k < 5; k++) {
          const t = (k / 5) * 6.283;
          g.ellipse(Math.cos(t) * 5, Math.sin(t) * 5, 7.4, 2.7, t, 0, 7);
        }
        g.fill();
        g.restore();
      }
    }),
    pt = card((g) => {
      for (let i = 0; i < 34; i++) {
        const a = R(6.3),
          d = Math.sqrt(R()) * 88,
          x = 128 + Math.cos(a) * d,
          y = 128 + Math.sin(a) * d;
        for (let k = 0; k < 22; k++) {
          const t = R(6.3),
            b = R(130, 255) | 0;
          g.strokeStyle = `rgb(${b},${b},${b})`;
          g.lineWidth = 2.6;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(t) * 30, y + Math.sin(t) * 30);
          g.stroke();
        }
      }
    });
  const leaves = (L, t) => {
    const g = new T.PlaneGeometry(1, 1),
      n = new Float32Array(L.length * 3),
      m = new T.MeshStandardMaterial({ map: t, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.9, envMapIntensity: 0.8 });
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        'attribute vec3 cn;\n' +
        s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal=normalMatrix*cn;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16;');
    };
    // 近い物どうしを区画に分け、見えない区画は描かない
    const Z = {};
    for (const l of L) (Z[((l[0] / 46 + 9) | 0) + '_' + ((l[2] / 46 + 9) | 0)] ??= []).push(l);
    for (const k in Z) {
      const A = Z[k],
        G = g.clone(),
        cn = new Float32Array(A.length * 3),
        I = new T.InstancedMesh(G, m, A.length),
        M = new T.Matrix4(),
        Q = new T.Quaternion(),
        E = new T.Euler(),
        v = new T.Vector3();
      A.forEach(([x, y, z, s, a, b, c, col], i) => {
        I.setMatrixAt(i, M.compose(v.set(x, y, z), Q.setFromEuler(E.set(R(-0.9, 0.9), R(6.3), R(6.3))), new T.Vector3(s, s, s)));
        v.set(a, b, c).normalize();
        cn.set([v.x, v.y, v.z], i * 3);
        I.setColorAt(i, col);
      });
      G.setAttribute('cn', new T.InstancedBufferAttribute(cn, 3));
      I.computeBoundingSphere();
      I.castShadow = true;
      I.receiveShadow = false;
      root.add(I);
    }
  };
  leaves(leaf, lt);
  leaves(pine, pt);
  /* 草むら */
  {
    const n = q.hi ? 2600 : 1000,
      gt = T2(128, 128, (g) => {
        for (let i = 0; i < 26; i++) {
          const x = R(8, 120),
            b = R(140, 255) | 0;
          g.strokeStyle = `rgb(${b},${b},${(b * 0.9) | 0})`;
          g.lineWidth = R(2, 5);
          g.beginPath();
          g.moveTo(x, 128);
          g.quadraticCurveTo(x + R(-8, 8), 70, x + R(-26, 26), R(8, 60));
          g.stroke();
        }
      });
    const g = new T.PlaneGeometry(0.9, 0.5).translate(0, 0.24, 0),
      m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ map: gt, alphaTest: 0.4, side: T.DoubleSide, roughness: 1 }), n),
      M = new T.Matrix4(),
      Q = new T.Quaternion(),
      E = new T.Euler();
    const d = gg.getImageData(0, 0, OW, OW * 0.75).data;
    let c = 0;
    for (let k = 0; k < n * 9 && c < n; k++) {
      const x = R(-FX - 4, FX + 4),
        z = R(-FZ - 3, FZ + 3),
        o = ((Y(z) | 0) * OW + (X(x) | 0)) * 4 + 3;
      if (d[o] > 80) continue;
      const s = R(0.7, 1.5);
      m.setMatrixAt(c, M.compose(new T.Vector3(x, 0, z), Q.setFromEuler(E.set(0, R(6.3), 0)), new T.Vector3(s, s, s)));
      m.setColorAt(c++, new T.Color().setHSL(R(0.14, 0.24), R(0.3, 0.5), R(0.24, 0.4)));
    }
    m.count = c;
    m.frustumCulled = false;
    m.receiveShadow = true;
    root.add(m);
  }
  /* 地面 */
  const ot = tex(gc);
  grass.wrapS = grass.wrapT = T.RepeatWrapping;
  const gm = new T.MeshStandardMaterial({ map: grass, roughness: 1, envMapIntensity: 0.6 });
  gm.customProgramCacheKey = () => 'sato';
  gm.onBeforeCompile = (s) => {
    s.uniforms.tO = { value: ot };
    s.vertexShader = 'varying vec2 wP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=vec2(position.x,-position.y);');
    s.fragmentShader =
      'varying vec2 wP;uniform sampler2D tO;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `vec3 g1=texture2D(map,wP*.31).rgb,g2=texture2D(map,wP.yx*.093+.37).rgb;float d1=dot(g1,vec3(.35,.5,.15)),d2=dot(g2,vec3(.35,.5,.15)),m=textureLod(map,wP*.011,5.).g;vec3 gr=mix(vec3(.17,.15,.06),vec3(.10,.15,.05),clamp(m*2.4,0.,1.))*(.3+d1*4.2)*(.6+d2*2.);vec2 ou=vec2(wP.x/${OX}.+.5,.5-wP.y/${OZ}.);vec4 o=ou.x>0.&&ou.x<1.&&ou.y>0.&&ou.y<1.?texture2D(tO,ou):vec4(0.);vec3 so=o.a>.01?o.rgb:vec3(.3,.2,.12);diffuseColor.rgb=mix(gr,so*(.5+d1*1.7+d2*1.2),smoothstep(.12,.75,o.a+(d1-.25)*.5));`,
      );
  };
  const ground = new T.Mesh(new T.PlaneGeometry(700, 700), gm);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -1;
  root.add(ground);
  /* 提灯と、にじむ光 */
  {
    const lg = new T.SphereGeometry(0.24, 12, 10).scale(1, 1.25, 1),
      [c, g] = cv(64, 64);
    const l = g.createLinearGradient(0, 0, 0, 64);
    l.addColorStop(0, '#a8260f');
    l.addColorStop(0.5, '#ffb04a');
    l.addColorStop(1, '#a8260f');
    g.fillStyle = l;
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = 'rgba(60,10,0,.35)';
      g.fillRect(0, i * 7, 64, 1.5);
    }
    g.fillStyle = '#150b08';
    g.fillRect(0, 0, 64, 7);
    g.fillRect(0, 57, 64, 7);
    const m = new T.InstancedMesh(lg, new T.MeshBasicMaterial({ map: tex(c) }), lamps.length),
      M = new T.Matrix4();
    lamps.forEach(([x, y, z, s], i) => m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z)));
    m.frustumCulled = false;
    root.add(m);
    const [c2, g2] = cv(128, 128),
      r = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,190,110,.85)');
    r.addColorStop(0.25, 'rgba(255,140,60,.32)');
    r.addColorStop(1, 'rgba(255,110,40,0)');
    g2.fillStyle = r;
    g2.fillRect(0, 0, 128, 128);
    const gl = tex(c2),
      mk = (col) =>
        new T.PointsMaterial({
          map: gl,
          size: 1,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          sizeAttenuation: true,
          color: col,
          fog: false,
        });
    for (const w of [0, 1]) {
      const A = glows.filter((o) => o[4] < 0 === !!w);
      if (!A.length) continue;
      const G = new T.BufferGeometry();
      G.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          A.flatMap((o) => o.slice(0, 3)),
          3,
        ),
      );
      G.setAttribute(
        'sz',
        new T.Float32BufferAttribute(
          A.map((o) => o[3] * (w ? 1 : 1)),
          1,
        ),
      );
      const m = mk(w ? 0x8090c0 : 0xffffff);
      m.opacity = w ? 0.4 : 0.8;
      m.onBeforeCompile = (s) => {
        s.vertexShader = 'attribute float sz;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size*sz;');
      };
      const p = new T.Points(G, m);
      p.frustumCulled = false;
      p.renderOrder = 4;
      root.add(p);
    }
    // 地面に落ちる灯り
    const low = glows.filter((o) => o[4] > 0 && o[1] < 4.6),
      pm = new T.InstancedMesh(
        new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({ map: gl, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.34, fog: false }),
        low.length,
      );
    low.forEach(([x, y, z, s], i) => pm.setMatrixAt(i, M.makeScale(s * 1.9, 1, s * 1.9).setPosition(x, 0.05, z)));
    pm.frustumCulled = false;
    pm.renderOrder = 2;
    root.add(pm);
  }
  /* 打ち上げ花火 */
  const FW = [0, 1, 2, 3].map((i) => {
    const n = q.hi ? 150 : 80,
      g = new T.BufferGeometry(),
      d = [];
    for (let k = 0; k < n; k++) {
      const u = 1 - (2 * (k + 0.5)) / n,
        s2 = Math.sqrt(1 - u * u),
        a = k * 2.39996;
      d.push(Math.cos(a) * s2, u, Math.sin(a) * s2);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(d.slice(), 3));
    const m = new T.Points(
      g,
      new T.PointsMaterial({
        size: 2.6,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
        color: 0xffffff,
        map: (() => {
          const [c, x] = cv(32, 32),
            l = x.createRadialGradient(16, 16, 0, 16, 16, 16);
          l.addColorStop(0, '#fff');
          l.addColorStop(0.4, 'rgba(255,255,255,.6)');
          l.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = l;
          x.fillRect(0, 0, 32, 32);
          return tex(c);
        })(),
      }),
    );
    m.frustumCulled = false;
    m.visible = false;
    root.add(m);
    return { m, t: -i * 1.3 - 1, s: 1 };
  });
  /* 舞う葉 */
  const FL = q.hi ? 150 : 70,
    fl = new T.InstancedMesh(
      new T.PlaneGeometry(0.11, 0.08),
      new T.MeshStandardMaterial({ color: 0xd8602a, side: T.DoubleSide, roughness: 0.8, emissive: 0x5a1c08 }),
      FL,
    ),
    fp = Array.from({ length: FL }, () => [R(-22, 22), R(9), R(-22, 22), R(6.3), R(0.5, 1.1)]);
  fl.frustumCulled = false;
  root.add(fl);
  /* 墨の跡 */
  const M4 = new T.Matrix4(),
    Q4 = new T.Quaternion(),
    V = new T.Vector3(),
    W = new T.Vector3(),
    A = new T.Vector3(),
    B = new T.Vector3(),
    UP = new T.Vector3(0, 1, 0),
    DN = q.hi ? 900 : 420,
    E4 = new T.Euler();
  const dm = new T.MeshStandardMaterial({
    map: splatAtlas(),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    roughness: 0.4,
  });
  dm.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float cell;varying float vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=cell;');
    s.fragmentShader =
      'varying float vC;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        'float aa=texture2D(map,vec2((vMapUv.x+vC)*.25,vMapUv.y)).a;if(aa<.12)discard;diffuseColor.a*=smoothstep(.12,.6,aa);',
      );
  };
  const dg = new T.PlaneGeometry(1, 1);
  dg.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(DN), 1));
  const dec = new T.InstancedMesh(dg, dm, DN);
  dec.instanceColor = new T.InstancedBufferAttribute(new Float32Array(DN * 3), 3);
  dec.count = 0;
  dec.frustumCulled = false;
  root.add(dec);
  let di = 0;
  const decal = (p, n, c, s = 0.3) => {
    if (n.y > 0.95) A.set(1, 0, 0);
    else A.crossVectors(UP, n).normalize();
    B.crossVectors(n, A);
    M4.makeBasis(A, B, n);
    M4.scale(W.set(s, s, s)).setPosition(p.x + n.x * 0.014, p.y + n.y * 0.014, p.z + n.z * 0.014);
    const i = di++ % DN;
    dec.count = Math.min(DN, di);
    dec.setMatrixAt(i, M4);
    dec.setColorAt(i, c);
    dg.attributes.cell.setX(i, R(4) | 0);
    dec.instanceMatrix.needsUpdate = dec.instanceColor.needsUpdate = dg.attributes.cell.needsUpdate = true;
  };
  const [ac, ag] = cv(128, 128),
    ar = ag.createRadialGradient(64, 64, 10, 64, 64, 64);
  ar.addColorStop(0, 'rgba(8,5,8,.75)');
  ar.addColorStop(1, 'rgba(8,5,8,0)');
  ag.fillStyle = ar;
  ag.fillRect(0, 0, 128, 128);
  const aoM = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: tex(ac), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, fog: false }),
    14,
  );
  aoM.frustumCulled = false;
  for (let i = 0; i < 14; i++) aoM.setMatrixAt(i, M4.makeScale(0, 0, 0));
  root.add(aoM);
  /* 呪いの霧 */
  const N2 =
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
  const U = { c: { value: new T.Vector2() }, r: { value: 999 }, n: { value: 999 }, t: { value: 0 } },
    lava = new T.Mesh(
      new T.PlaneGeometry(300, 260).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: U,
        vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 w;uniform vec2 c;uniform float r,n,t;${N2}void main(){vec2 p=w.xz;float d=length(p-c);if(d<r){float l=smoothstep(.35,0.,abs(d-n));if(l<.02)discard;gl_FragColor=vec4(.95,.85,1.,l*.7);return;}float a=n2(p*.35+vec2(t*.3,t*.12)),b=n2(p*.9-vec2(t*.2,-t*.3)+a);gl_FragColor=vec4(mix(vec3(.10,.02,.18),vec3(.52,.16,.72),b*a*1.5),smoothstep(0.,3.,d-r)*(.72+.25*a));}`,
      }),
    );
  lava.position.y = 0.07;
  lava.renderOrder = 3;
  lava.frustumCulled = false;
  root.add(lava);
  const mist = new T.Mesh(
    new T.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: U,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float r,t;${N2}void main(){vec2 p=vec2(u.x*r*.9,u.y*5.);float a=n2(p*vec2(.35,1.)-vec2(t*.25,t*.5)),b=n2(p*vec2(1.1,2.)+vec2(t*.4,-t*.7)+a*2.);float v=1.-u.y;gl_FragColor=vec4(mix(vec3(.16,.04,.26),vec3(.70,.32,.95),b*a*1.7),clamp((.25+a*.75)*v*v*1.15,0.,.93));}`,
    }),
  );
  mist.renderOrder = 5;
  mist.frustumCulled = false;
  root.add(mist);
  // 屋根の高さを、登る場所に書き込む
  for (const p of perch)
    if (p.k === 'roof') {
      const L = solids
        .filter((s) => s.k === 'roof' && p.px > s.x0 && p.px < s.x1 && p.pz > s.z0 && p.pz < s.z1)
        .map((s) => [surf(s, p.px, p.pz), s])
        .sort((a, b) => a[0] - b[0]);
      const o = L[Math.min(p.lv || 0, L.length - 1)];
      p.py = o ? o[0] : 3.5;
    }
  build(FX, FZ, 0.8);
  let ct = 0;
  const nm = (b, x, y, z) => normal(b, x, y, z, new T.Vector3()),
    cam = new T.Vector3();
  return {
    lava,
    mist,
    root,
    sun,
    sd,
    ground,
    decal,
    nrm: nm,
    aoM,
    flags,
    bunkers: [],
    perch: perch.filter((p) => free(p.bx, p.bz, 0.36)),
    splatGround(x, z, c, s) {
      decal(V.set(x, 0.03, z).clone(), UP, c, s * 0.9);
    },
    focus(x, z) {
      cam.set(x, 0, z);
      const a = Math.round(x / 1.5) * 1.5,
        b = Math.round(z / 1.5) * 1.5;
      sun.target.position.set(a, 0, b);
      sun.position.copy(sd).multiplyScalar(85).add(sun.target.position);
    },
    dispose() {
      scene.remove(root);
      sun.shadow.map?.dispose();
      root.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) {
          if (m.map && m.map !== grass) m.map.dispose();
          m.dispose();
        }
      });
      ot.dispose();
    },
    scuff() {},
    cheer() {},
    board() {},
    drums,
    barrels,
    spa,
    tick(t, dt) {
      cat.arm.rotation.x = Math.sin(t * 2.6) * 0.38;
      koi.forEach((k, i) => {
        k.rotation.y = 0.5 + Math.sin(t * 0.9 + i) * 0.22;
        k.rotation.z = Math.sin(t * 2 + i * 1.3) * 0.09;
      });
      for (const f of FW) {
        f.t += dt;
        if (f.t > 2.4) {
          f.t = -R(0.5, 4);
          f.m.visible = false;
          continue;
        }
        if (f.t < 0) continue;
        if (!f.m.visible) {
          f.m.visible = true;
          const a = R(6.283),
            d = R(120, 190);
          f.m.position.set(Math.cos(a) * d, R(52, 95), Math.sin(a) * d);
          f.m.material.color.setHSL(R(), 0.9, 0.62);
          f.s = R(17, 30);
        }
        const k = f.t / 2.4;
        f.m.scale.setScalar(f.s * (1 - Math.pow(1 - k, 3)) + 0.1);
        f.m.position.y -= dt * k * 7;
        f.m.material.opacity = (1 - k) * 1.2;
      }
      wm.uniforms.t.value = t;
      flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 1.3 + i) * 0.35));
      for (let i = 0; i < FL; i++) {
        const f = fp[i];
        f[1] -= dt * f[4] * 0.8;
        f[0] += Math.sin(t + f[3]) * dt * 0.8 + dt * 0.7;
        f[2] += Math.cos(t * 0.8 + f[3]) * dt * 0.6;
        if (f[1] < 0.05) {
          f[0] = R(-22, 22);
          f[2] = R(-22, 22);
          f[1] = R(6, 10);
        }
        if (f[0] > 24) f[0] -= 46;
        M4.compose(V.set(cam.x + f[0], f[1], cam.z + f[2]), Q4.setFromEuler(E4.set(t * f[4] * 2 + f[3], t + f[3], f[3])), W.setScalar(1));
        fl.setMatrixAt(i, M4);
      }
      fl.instanceMatrix.needsUpdate = true;
    },
  };
}
