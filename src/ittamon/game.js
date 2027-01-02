// 試合の進行、AI、操作、カメラ
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sharer, cover as crop } from '../share.js';
import { buildWorld, bunkers, PAINT, FX, FZ, STAGE, tex } from './world.js';
import { free, over, low, links, solids, hitAt, blocked, normal, push as shove, path, findSpots, reach, ground, roofUp, nearby, surf } from './solid.js';
import { Body, gunGeos, makeGun, ninjaHand, ninjaTool } from './players.js';
import { creature, lookOf, propGeo, propKind, propMat } from './creature.js';
import { NICO, LINE, GAG, BUB, NW, NCHIP, NSTYLE, nprompt, NEX, NHEX } from './shinobi.js';
import { revFit, revPrompt, revGuess, revPlay, REX } from './rev.js';
import {
  helpFit,
  helpPrompt,
  helpGuess,
  helpLabel,
  HEX,
  boost,
  PARTS,
  CAP,
  fit,
  prompt as modPrompt,
  parse as modParse,
  guess,
  label,
  chip,
  WP,
  zoneR,
  zoneNext,
  STYLE,
} from './mods.js';
import { audioOn, hush, play, ear, crowd, mute } from './audio.js';
const $ = (i) => document.getElementById(i),
  R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
  clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x)),
  pick = (a) => a[(Math.random() * a.length) | 0];
const touch = matchMedia('(pointer:coarse)').matches,
  hi = !touch,
  test = location.hash === '#test';
const NAMES = [
  ['あなた', 'ソラ', 'ゲン', 'ミナト', 'アオ'],
  ['レンガ', 'カガリ', 'ホムラ', 'アカネ', 'トウガ'],
];
const LV = { easy: { sp: 1.5, re: 0.9, ag: 0.7 }, mid: { sp: 1, re: 0.6, ag: 1 }, hard: { sp: 0.74, re: 0.44, ag: 1.2 } };
const push = (p, q) => shove(p, q, FX, FZ);
const G = {
  quiet: 0,
  phase: 'load',
  score: [0, 0],
  t: 0,
  clock: 0,
  lv: 'mid',
  watch: false,
  cheer: 0,
  spirit: 0,
  round: 0,
  wins: 3,
  LIMIT: 100,
  e0: 0.1,
  bf: 0.15,
};

// 設定（端末に保存。使えないときは初期値のまま）
// auto:自動で撃つ  help:狙いの補助(0なし 1弱 2強)  mark:相手の位置を出す
const OPT = { v: 5, lv: 'easy', stage: 3, sens: 1, auto: false, help: touch ? 1 : 0, mark: false };
try {
  const o = JSON.parse(localStorage.getItem('ippatsu') || '{}');
  if (o.v !== 5) {
    delete o.lv;
    delete o.done;
    if (o.v < 2 || !o.v) {
      delete o.auto;
      delete o.help;
    }
    delete o.stage;
    o.v = 5;
  }
  Object.assign(OPT, o);
} catch (_) {}
const save = () => {
  try {
    localStorage.setItem('ippatsu', JSON.stringify(OPT));
  } catch (_) {}
};

/* ---------- 描画の準備 ---------- */
const rd = new T.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: test, powerPreference: 'high-performance' });
rd.toneMapping = T.ACESFilmicToneMapping;
rd.toneMappingExposure = 1.0;
rd.shadowMap.enabled = true;
rd.shadowMap.type = hi ? T.PCFSoftShadowMap : T.PCFShadowMap;
rd.shadowMap.autoUpdate = hi;
let fr = 0;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(65, 1, 0.04, 400);
scene.add(cam);
// 画質は画素の総数で決める。下げても速くならないとき（端末側が毎秒30コマに抑えている等）は元に戻す
let pr = 1,
  qual = 1,
  ad = { skip: 90, prev: 0, lock: false };
const budget = (n) => Math.sqrt(n / (innerWidth * innerHeight));
const setPr = () => {
  const d = devicePixelRatio || 1;
  pr = Math.max(Math.min(d, 1), Math.min(d, touch ? 2.6 : 2, budget(touch ? 1.15e6 : 3.2e6) * qual));
};
// 横向き：端末が縦のままでも、画面ごと90度倒して横長で描く
let VW = innerWidth,
  VH = innerHeight,
  ROT = false,
  UI = 1; // UI：高さが足りない画面では、文字やボタンごと縮めて全部収める
const XY = (e) => (ROT ? [e.clientY / UI, (innerWidth - e.clientX) / UI] : [e.clientX / UI, e.clientY / UI]);
function size() {
  const tall = innerWidth < innerHeight;
  ROT = !!(OPT.rot && tall);
  VW = ROT ? innerHeight : innerWidth;
  VH = ROT ? innerWidth : innerHeight;
  UI = touch ? clamp(VH / 300, 0.6, 1) : 1;
  VW = Math.round(VW / UI);
  VH = Math.round(VH / UI);
  setPr();
  const w = VW,
    h = VH,
    B = document.body.classList;
  document.documentElement.style.setProperty('--W', w + 'px');
  document.documentElement.style.setProperty('--H', h + 'px');
  document.documentElement.style.setProperty('--u', UI);
  B.toggle('rot', ROT);
  B.toggle('low', h <= 460);
  B.toggle('nar', w <= 520);
  B.toggle('tall', w <= h);
  B.toggle('can', touch && tall);
  for (const b of document.querySelectorAll('.ro')) b.textContent = ROT ? '縦向きに戻す' : '横向きにする';
  rd.setPixelRatio(pr * UI);
  rd.setSize(w, h, false);
  cam.aspect = w / h;
  baseFov = clamp(2 * Math.atan(Math.tan((47 * Math.PI) / 180) / cam.aspect) * 57.3, 52, 74);
  cam.fov = baseFov;
  cam.updateProjectionMatrix();
  placeGun();
}
let baseFov = 65,
  vm = null,
  W = null,
  bodies = [],
  refs = [],
  gunHome = new T.Vector3();
function placeGun() {
  if (!vm) return;
  const p = clamp((cam.aspect - 0.5) / 1.2, 0, 1);
  gunHome.set(0.085 + 0.065 * p, -0.235 + 0.035 * p, -0.44 + 0.02 * p);
}

/* 改造バトルか。色は10人ぶん */
const MD = () => STAGE >= 2 && !G.prac;
const PC = ['#ff2f8e', '#ffd60a', '#3ec7ff', '#7bd63a', '#ff7a1a', '#b36bff', '#ffffff', '#19d3a2', '#ff5a4a', '#8fa3ff'].map((c) => new T.Color(c)),
  INK = new T.Color('#0d0b14'),
  pc = (s) => (STAGE === 3 ? INK : STAGE >= 2 ? PC[s % 10] : PAINT[s]);
/* 忍者の里か。言葉も里のものに替える */
const NJ = () => STAGE === 3 && !G.prac,
  JA = (a, b) => ((G.phase === 'menu' || G.phase === 'load' ? OPT.stage === 3 : STAGE === 3) ? b : a),
  wn = (w) => (NJ() ? NW[w] : WP[w].n);
/* ---------- 選手 ---------- */
const P = [];
for (let s = 0; s < 2; s++)
  for (let i = 0; i < 5; i++)
    P.push({
      id: s * 5 + i,
      s,
      i,
      name: NAMES[s][i],
      x: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      c: 0,
      ct: 0,
      sp: 0,
      mv: 0,
      vx: 0,
      vz: 0,
      lean: 0,
      lt: 0,
      out: false,
      gone: false,
      cool: 0,
      ammo: 180,
      rl: 0,
      k: 0,
      step: 0,
    });
const me = P[0];
const sz = (p) => (p.m ? p.m.size : 1),
  eye = (p) => (p.y || 0) + (1.6 - 0.54 * p.c) * sz(p),
  top = (p) => (p.y || 0) + (1.76 - 0.55 * p.c) * sz(p);
let SP = [];
const spots = SP;
const prog = (s, x) => (s ? -x : x); // 前へ出た量
const LANE = [
  [0, -9, 14, 6, -14.4],
  [2, -27, 31, 9, -17],
];
// 隠れ場所を選ぶ：相手のほうを向いた陰で、近すぎず、見られていない所
function chooseSpot(p, first) {
  if (MD()) return chooseMD(p);
  const taken = P.filter((o) => o.s === p.s && o !== p && !o.out && o.spot).map((o) => o.spot),
    alive = [0, 1].map((s) => P.filter((o) => o.s === s && !o.out).length),
    W1 = STAGE;
  const adv = alive[p.s] - alive[1 - p.s] + (G.LIMIT - G.clock < 30 ? 1 : 0),
    ag = LV[G.lv].ag * (p.s ? 1 : 0.9),
    foe = P.filter((o) => o.s !== p.s && !o.out);
  if (!foe.length) return null;
  let E = null,
    bt = G.t - 8;
  for (const o of foe) {
    const k = p.seen[o.id];
    if (k && k.t > bt) {
      bt = k.t;
      E = k;
    }
  }
  if (!E) {
    if (G.quiet > 9) E = foe.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b));
    else E = { x: foe.reduce((a, o) => a + o.x, 0) / foe.length, z: first ? p.z : p.z * 0.6 + (foe.reduce((a, o) => a + o.z, 0) / foe.length) * 0.4 };
  }
  const dE = Math.hypot(E.x - p.x, E.z - p.z),
    L = [];
  for (const q of SP) {
    const ex = E.x - q.x,
      ez = E.z - q.z,
      d = Math.hypot(ex, ez) || 1,
      face = first ? q.fx * (p.s ? -1 : 1) : (q.fx * ex + q.fz * ez) / d;
    if (face < 0.6) continue;
    const D = Math.hypot(q.x - p.x, q.z - p.z),
      pg = prog(p.s, q.x);
    let sc;
    if (first) {
      if (pg > (W1 ? -7 : -3.2) + ag || pg < (W1 ? -34 : -18)) continue;
      sc = -Math.abs(q.z - LANE[W1][p.i]) * (W1 ? 0.7 : 1.1) + pg * 0.32 * ag * (W1 ? 0.7 : 1) + R(W1 ? 6 : 3.4);
    } else {
      if (D > (W1 ? 26 : 11.5) || D < 1 || d < 4.5 || (!W1 && pg > (adv > 0 ? 9 : 3.5))) continue;
      const gain = dE - d;
      if (gain < -4) continue;
      sc = gain * (0.5 + 0.25 * adv) * (W1 ? 0.6 : 1) - D * (W1 ? 0.12 : 0.28) + R(2.5);
    }
    if (taken.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 1.3)) continue;
    L.push([sc, q]);
  }
  L.sort((a, b) => b[0] - a[0]);
  let best = null,
    bs = -1e9;
  for (const [sc, q] of L.slice(0, 9)) {
    let seen = 0;
    if (!first) for (const o of foe) if (Math.hypot(o.x - q.x, o.z - q.z) < 45 && !blocked(o.x, 1.3, o.z, q.x, 1, q.z)) seen++;
    const v = sc - seen * 2.6;
    if (v > bs) {
      bs = v;
      best = q;
    }
  }
  return best;
}
// 道さがしの結果に沿って、次に向かう点を返す
function route(p, tx, tz) {
  const k = ((tx * (p.hk ? 1 : 10)) | 0) + '_' + ((tz * (p.hk ? 1 : 10)) | 0);
  if (p.rk !== k || p.stuck > 0.9) {
    p.rk = k;
    p.stuck = 0;
    p.rt = path(p.x, p.z, tx, tz, NJ());
    p.ri = 0;
  }
  const r = p.rt;
  if (!r) return [tx, tz, true];
  while (p.ri < r.length - 1 && Math.hypot(r[p.ri].x - p.x, r[p.ri].z - p.z) < 0.5) p.ri++;
  return [r[p.ri].x, r[p.ri].z, p.ri === r.length - 1];
}
function place(p) {
  const d = p.s ? 1 : -1;
  p.x = d * (FX - 0.6);
  p.z = (p.i - 2) * 1.35;
  p.rk = null;
  p.rt = null;
  p.yaw = p.s ? Math.PI : 0;
  Object.assign(p, {
    w2: null,
    am2: 0,
    prey: null,
    hk: 0,
    fly: null,
    spin: 0,
    bT: 0,
    y: 0,
    vy: 0,
    mt: 0,
    air: 0,
    jn: 0,
    cl: 0,
    sta: 0,
    pc: null,
    kx: 0,
    kz: 0,
    pitch: 0,
    c: 0,
    ct: 0,
    sp: 0,
    vx: 0,
    vz: 0,
    lean: 0,
    lt: 0,
    out: false,
    gone: false,
    cool: 0,
    ammo: 180,
    rl: 0,
    spot: null,
    st: 'run',
    tm: 0,
    tgt: null,
    see: 0,
    err: 1,
    ld: 1,
    sup: 0,
    hold: 0,
    stuck: 0,
    mvx: 0,
    mvz: 0,
    seen: {},
  });
  p.bot = p !== me || G.watch;
}

/* ---------- 弾 ---------- */
const NB = 420,
  balls = [];
for (let i = 0; i < NB; i++) balls.push({ on: false, p: new T.Vector3(), v: new T.Vector3(), s: 0, o: null, l: 0, w: false });
let bi = 0,
  bMesh,
  tMesh;
const V = new T.Vector3(),
  V2 = new T.Vector3(),
  M = new T.Matrix4(),
  Q = new T.Quaternion(),
  ONE = new T.Vector3(1, 1, 1),
  Z = new T.Vector3(0, 0, 1);
const SPD = 86,
  GR = 9.8,
  DRAG = 0.0085;
function fire(p, yaw, pitch, ox, oy, oz) {
  const b = balls[bi++ % NB];
  b.on = true;
  b.s = p.s;
  b.o = p;
  b.l = 0;
  b.w = false;
  b.p.set(ox, oy, oz);
  b.v.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)).multiplyScalar((MD() ? WP[p.wp].spd : SPD) * R(0.985, 1.015));
  b.hm = 0;
  b.bn = 0;
  b.rad = 0;
  b.em = '';
  b.dm = 0;
  if (MD()) {
    const w = WP[p.wp],
      m = p.m;
    const dress = (b) => {
      b.hm = NJ() && p === me && !G.watch ? Math.max(0.3, m.homing) : m.homing;
      b.bn = m.bounce;
      b.rad = m.big * 0.22 + (NJ() && p === me && !G.watch ? 0.13 : 0);
      b.em = m.bullet || (NJ() ? NICO[p.wp] : '');
    };
    dress(b);
    b.dm = w.dmg * (1 + m.big * 0.5);
    const n = (w.pel || 1) - 1 + m.multi;
    p.fkT = 0;
    for (let i = 0; i < n; i++) {
      const c = balls[bi++ % NB],
        sp = w.pel ? w.spr : 0.03,
        a = yaw + (R() + R() - 1) * sp,
        q = pitch + (R() + R() - 1) * sp * 0.7;
      c.on = true;
      c.s = p.s;
      c.o = p;
      c.l = 0;
      c.w = false;
      c.dm = b.dm * (i < (w.pel || 1) - 1 ? 1 : 0.6);
      c.p.set(ox, oy, oz);
      c.v.set(Math.cos(a) * Math.cos(q), Math.sin(q), Math.sin(a) * Math.cos(q)).multiplyScalar(w.spd * R(0.97, 1.03));
      dress(c);
    }
  }
  p.ammo--;
  p.cool = MD() ? (WP[p.wp].rate / p.m.rate) * (p.bot ? 1.5 : 1) : p.bot ? G.bf : 1 / 10.5;
  if (p === me && !G.watch) {
    play(NJ() ? 'throw' : 'shot', 0.6);
    rec = 1;
  } else {
    play(NJ() ? 'throw' : 'shot', 0.85, p);
    const bd = bodies[p.id];
    if (bd) bd.rec = 1;
  }
}
const lift = (D, p) => {
  const v = MD() && p?.wp ? WP[p.wp].spd : SPD;
  return (0.5 * GR * (D / v) * (D / v) * 1.45) / Math.max(1, D);
}; // 山なりの分だけ上を狙う
const puffs = [];
let puffM;
function puff(p, c, n, s = 1) {
  for (let i = 0; i < n; i++)
    puffs.push({ p: p.clone(), v: new T.Vector3(R(-1, 1), R(-0.3, 1.3), R(-1, 1)).multiplyScalar(2.2 * s), l: R(0.25, 0.6), c, r: R(0.008, 0.03) * s });
  if (puffs.length > 240) puffs.splice(0, puffs.length - 240);
}
function hitP(p, q, ex = 0) {
  // 弾が体に当たったか
  if (p.out) return false;
  if (MD()) {
    const h = top(p),
      k = sz(p),
      dx = q.x - p.x + Math.sin(p.yaw) * p.lean * 0.3,
      dz = q.z - p.z - Math.cos(p.yaw) * p.lean * 0.3;
    return q.y < h + ex && q.y > (p.y || 0) + 0.02 && Math.hypot(dx, dz) < (q.y > h - 0.3 * k ? 0.15 : 0.24) * k + ex;
  }
  const h = top(p),
    dx = q.x - p.x + Math.sin(p.yaw) * p.lean * 0.3,
    dz = q.z - p.z - Math.cos(p.yaw) * p.lean * 0.3,
    d2 = dx * dx + dz * dz;
  if (d2 > 0.2 || q.y > h || q.y < 0.04) return false;
  return q.y > h - 0.3 ? d2 < 0.0225 : q.y > h * 0.45 ? d2 < 0.062 : d2 < 0.05;
}
// 生き物に当てる：のけぞり、残りが見え、0になると空へ飛んでいく
function hitMon(n, d, by) {
  n.mx ??= n.hp;
  n.hp -= d;
  n.hit = 0.18;
  n.st = 0.35;
  n.see = 3;
  const a = by ? Math.atan2(n.z - by.z, n.x - by.x) : R(6.28);
  n.x += Math.cos(a) * 0.4;
  n.z += Math.sin(a) * 0.4;
  push(n, 0.35);
  n.ba = a;
  if (by === me && !G.watch) {
    $('x').classList.remove('h');
    void $('x').offsetWidth;
    $('x').classList.add('h');
    navigator.vibrate?.(12);
  }
  if (n.hp <= 0 && !n.dead) {
    n.dead = 1;
    (G.ff ??= []).push({ n, t: 0, vx: Math.cos(a) * 9, vz: Math.sin(a) * 9, vy: 25 });
    play('whee', 0.6, n);
    loot.push({ k: 'f', x: n.x, z: n.z });
    if (by === me && !G.watch) {
      G.kn2 = (G.kn2 || 0) + 1;
      jik('ふっ飛ばした！');
    }
  }
}
/* 花火の樽 */
function boom(s, by) {
  if (s.gone) return;
  s.gone = true;
  s.y1 = -9;
  s.y0 = -10;
  s.g.visible = false;
  const C = new T.Vector3(s.x, 0.9, s.z);
  for (const i of [0, 1, 2, 3, 4]) puff(C, PC[i], 26, 3.4);
  play('boom', 0.8, C);
  G.bang2 = { x: s.x, y: 0.9, z: s.z, t: 0 };
  const D0 = Math.hypot(me.x - s.x, me.z - s.z);
  if (D0 < 18) G.shk = Math.max(G.shk || 0, 1 - D0 / 18);
  for (const o of P)
    if (!o.out) {
      const D = Math.hypot(o.x - s.x, o.z - s.z, (o.y || 0) - 0);
      if (D < 4.8 && !(o.shT > 0) && !safe()) hurt(o, by || null, o === me ? 26 : 60, { bang: 1 });
    }
  for (const n of mons.slice()) if (Math.hypot(n.x - s.x, n.z - s.z) < 5.2) hitMon(n, 4, by);
  for (const b of W.barrels || []) if (!b.gone && Math.hypot(b.x - s.x, b.z - s.z) < 4) setTimeout(() => boom(b, by), 180);
}
function stepBalls(dt) {
  for (const b of balls) {
    if (!b.on) continue;
    b.l += dt;
    const sp = b.v.length();
    b.v.multiplyScalar(1 - DRAG * sp * dt);
    b.v.y -= GR * dt;
    if (b.hm && b.l > 0.05) {
      let t = null,
        bd = 0.55;
      const vy = Math.atan2(b.v.z, b.v.x);
      for (const o of P) {
        if (o.out || o.s === b.s || hiddenP(o)) continue;
        const D = Math.hypot(o.x - b.p.x, o.z - b.p.z);
        if (D > 40) continue;
        const a = Math.abs(wrap(Math.atan2(o.z - b.p.z, o.x - b.p.x) - vy));
        if (a < bd) {
          bd = a;
          t = o;
        }
      }
      if (t) {
        const s = b.v.length();
        V.set(t.x - b.p.x, top(t) * 0.65 - b.p.y, t.z - b.p.z).normalize();
        b.v
          .normalize()
          .lerp(V, Math.min(1, dt * b.hm * 9))
          .normalize()
          .multiplyScalar(s);
      }
    }
    const n = 5,
      h = dt / n;
    for (let k = 0; k < n && b.on; k++) {
      b.p.addScaledVector(b.v, h);
      const p = b.p;
      if (p.y < 0) {
        b.on = false;
        p.y = 0;
        W.splatGround(p.x, p.z, pc(b.s), R(0.16, 0.42));
        puff(p, pc(b.s), 2, 0.6);
        break;
      }
      if (Math.abs(p.x) > FX + 3.4 || Math.abs(p.z) > FZ + 2.9) {
        b.on = false;
        break;
      }
      const q = hitAt(p.x, p.y, p.z);
      if (q) {
        for (let i = 0; i < 6 && hitAt(p.x, p.y, p.z) === q; i++) p.addScaledVector(b.v, -h * 0.25);
        if (q.boom) {
          b.on = false;
          boom(q, b.o);
          break;
        }
        const nn = W.nrm(q, p.x, p.y, p.z);
        if (b.bn > 0) {
          b.bn--;
          const d = b.v.dot(nn);
          b.v.addScaledVector(nn, -2 * d).multiplyScalar(0.8);
          p.addScaledVector(nn, 0.12);
          play('tick', 0.25, p);
          continue;
        }
        W.decal(p, nn, pc(b.s), R(0.16, 0.32));
        puff(p, pc(b.s), 4);
        play('thud', Math.hypot(p.x - ear.x, p.z - ear.z) < 3 ? 0.8 : 0.4, p);
        b.on = false;
        break;
      }
      if (!b.on) break;
      for (const o of P) {
        if (o === b.o || o.gone) continue;
        if (o.s === b.s) continue;
        if (hitP(o, p, b.rad || 0)) {
          b.on = false;
          if (o.shT > 0 || safe()) {
            play('tick', 0.6, p);
            puff(p, PC[2], 8);
            break;
          }
          puff(p, pc(b.s), 16, 1.3);
          if (G.phase === 'play') {
            if (MD()) hurt(o, b.o, b.dm);
            else outP(o, b.o, p);
          }
          break;
        }
        const d = Math.hypot(p.x - o.x, p.z - o.z);
        if (d < 1.15 && !b.w) {
          b.w = true;
          o.sup = Math.min(1, o.sup + 0.22);
          if (o === me && !o.out && !G.watch) {
            play('whiz', 0.35, p);
            threat(b.o);
          }
        }
      }
    }
    if (b.on && mons.length)
      for (const n of mons)
        if (n.o !== b.o && Math.hypot(b.p.x - n.x, b.p.z - n.z) < n.h * (NJ() ? 0.34 : 0.42) && b.p.y < n.h * 1.1) {
          b.on = false;
          const mm = b.o === me && !G.watch;
          hitMon(n, mm ? 1.5 : 1, b.o);
          puff(b.p, PC[1], 10, 1.2);
          play('splat', 0.7, mm ? null : n);
          break;
        }
    if (b.l > 2.5) b.on = false;
  }
}

/* ---------- アウト ---------- */
const feed = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  $('feed').prepend(d);
  while ($('feed').children.length > 3) $('feed').lastChild.remove();
  setTimeout(() => d.remove(), 3800);
};
let flash = 0,
  thT = 0,
  thO = null;
const threat = (o) => {
  thT = 0.9;
  thO = o;
};
// 改造バトルは体力制。0になったらアウト。6秒当たらなければ、少しずつ戻る
/* やられた人は、空の彼方へ飛んでいって星になる */
let cause = null;
const cos0 = (a, b) => a - b;
function fling(o, by) {
  const a = by && by !== o ? Math.atan2(o.z - by.z, o.x - by.x) : R(6.28);
  o.fly = { vx: Math.cos(a) * R(7, 12), vz: Math.sin(a) * R(7, 12), vy: R(24, 30), sp: R(5, 9) * (R() < 0.5 ? -1 : 1) };
  o.y = o.y || 0;
  play('whee', o === me && !G.watch ? 0.8 : 0.6, o === me && !G.watch ? null : o);
  if (o === me && !G.watch) {
    $('big').textContent = 'あ〜〜れ〜〜！';
  }
  const n = (x) => `<b>${esc(x.name)}</b>`,
    c = cause;
  let t;
  if (!by || by === o) t = pick(LINE[NJ() ? 'mist' : 'lava'])(n(o));
  else if (c?.mon) t = pick(LINE.mon)(n(o), n(by), c.mon);
  else if (c?.drop) t = pick(LINE.drop)(n(o), n(by), c.drop);
  else if (c?.punch) t = pick(LINE.punch)(n(o), n(by));
  else if (c?.bang) t = pick(LINE.bang)(n(o), n(by));
  else t = pick(LINE.hit)(n(o), n(by), NJ() ? NW[by.wp] || '何か' : WP[by.wp]?.n || '何か');
  jik(t);
  if (by && by !== o) bub(by, pick(BUB.win));
  G.gagT = G.t + R(7, 11);
}
/* 実況と、頭の上のひとこと */
function jik(t) {
  const f = $('feed');
  f.innerHTML = '';
  const d = document.createElement('div');
  d.className = 'jk';
  d.innerHTML = t;
  f.append(d);
  clearTimeout(f.tm);
  f.tm = setTimeout(() => {
    if (d.parentNode) d.remove();
  }, 2600);
}
function bub(p, t, d = 2.4) {
  p.bt = t;
  p.bT = d;
}
function hurt(o, by, dm, cz) {
  cause = cz || null;
  if (!o.out && R() < 0.3 && (o.bT || 0) <= 0) bub(o, pick(BUB.ouch), 1.4);
  if (o.out || G.phase !== 'play') return;
  dm = typeof dm === 'number' ? dm : 34;
  const own = o === me && !G.watch;
  if (NJ() && own && by && by !== me) dm *= { easy: 0.5, mid: 0.9, hard: 1.35 }[G.lv] * (G.clock < 22 ? 0.5 : 1);
  else if (NJ() && !own && by && by.bot && by !== o) dm *= 0.62;
  if (NJ() && by === me && !G.watch) dm *= { easy: 2.6, mid: 2, hard: 1.4 }[G.lv];
  o.hp -= dm;
  o.hurtT = G.t;
  o.sup = Math.min(1, o.sup + 0.3);
  o.fkT = 0;
  if (by && by !== o) {
    by.gave = (by.gave || 0) + dm;
    if (o.bot && !o.out) o.seen[by.id] = { x: by.x, z: by.z, t: G.t };
  }
  if (by === me && !G.watch) {
    $('x').classList.remove('h');
    void $('x').offsetWidth;
    $('x').classList.add('h');
    navigator.vibrate?.(12);
    G.foe = o;
    G.foeT = 1.6;
  }
  if (o.hp <= 0) {
    o.hp = 0;
    if (o === me && (!G.watch || G.mine) && !G.rev && !me.dummy) {
      openRev(by);
      return;
    }
    outP(o, by);
    return;
  }
  play('hit', own ? 0.7 : 0.4, own ? null : o);
  if (by && bodies[o.id] && !own) puff(V.set(o.x, top(o) - 0.5, o.z).clone(), pc(by.s), 6);
  if (own) {
    navigator.vibrate?.(45);
    if (by) threat(by);
    G.red = Math.min(1, (G.red || 0) + 0.25 + dm / 90);
  }
}
function outP(o, by, at) {
  if (G.prac) {
    if (o === me) return;
    o.out = true;
    o.ot = 0;
    G.phit = true;
    play('hit', 0.7, o);
    bodies[o.id].mark(PAINT[0]);
    $('x').classList.remove('h');
    void $('x').offsetWidth;
    $('x').classList.add('h');
    return;
  }
  o.out = true;
  o.ot = 0;
  if (by) by.k++;
  play('hit', o === me ? 0.9 : 0.7, o === me ? null : o);
  G.cheer = 1;
  const n = (x) => `<b class="t${x.s}">${x.name}</b>`;
  if (!MD()) feed(by === me && !G.watch ? `${n(o)} を<em>アウトにした！</em>` : by ? `${n(by)} → ${n(o)} アウト` : `${n(o)} アウト`);
  const bd = bodies[o.id];
  if (bd) bd.mark(MD() ? (by ? pc(by.s) : new T.Color('#ff5a10')) : PAINT[by ? by.s : 1 - o.s]);
  if (MD()) dropMD(o);
  if (o === me && !G.watch) {
    setCov(null);
    trig = false;
    navigator.vibrate?.(120);
    flash = 1;
    if (!NJ()) goggles();
    $('big').textContent = MD() ? 'あ〜〜れ〜〜！' : 'アウト！';
    $('big').className = 'on';
    setTimeout(
      () => {
        if (G.phase === 'play') {
          $('big').className = '';
          spect(true);
        }
      },
      MD() ? 2300 : 800,
    );
  } else if (by === me && !G.watch) {
    navigator.vibrate?.(30);
    $('x').classList.remove('h');
    void $('x').offsetWidth;
    $('x').classList.add('h');
  }
  if (G.view === o)
    setTimeout(() => {
      if (G.view === o) nextView();
    }, 900);
  pips();
  if (G.tut) {
    G.phit = true;
    fling(o, by);
    return;
  }
  if (MD()) {
    const l = P.filter((p) => !p.out);
    o.rank = l.length + 1;
    fling(o, by);
    if (l.length <= 1) endMD(l[0] || o);
    return;
  }
  const a = [0, 1].map((s) => P.filter((p) => p.s === s && !p.out).length);
  if (!a[0] || !a[1]) endPoint(a[0] ? 0 : 1, '全員アウト');
}
function goggles() {
  const s = $('spl');
  s.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const d = document.createElement('i'),
      r = R(5, 26);
    d.style.cssText = `left:${R(12, 88)}%;top:${R(12, 80)}%;width:${r}vmin;height:${r * R(0.7, 1.2)}vmin;border-radius:${R(35, 65)}% ${R(35, 65)}% ${R(35, 65)}% ${R(35, 65)}%`;
    s.append(d);
  }
  s.className = 'on';
  setTimeout(() => (s.className = ''), 1500);
}
function endPoint(w, why) {
  if (G.phase !== 'play') return;
  G.phase = 'point';
  G.pt = 0;
  if (w >= 0) G.score[w]++;
  play('horn', 0.7);
  G.cheer = 1.2;
  pips();
  const fin = G.score[0] >= G.wins || G.score[1] >= G.wins;
  $('big').innerHTML =
    (w < 0 ? '引き分け' : w === 0 ? '<span class="t0">藍</span> の勝ち' : '<span class="t1">緋</span> の勝ち') +
    `<small>${why}　${G.score[0]} − ${G.score[1]}</small>`;
  $('big').className = 'on';
  G.fin = fin;
}
function pips() {
  if (MD()) {
    $('s0').textContent = (NJ() ? '' : '残り') + P.filter((p) => !p.out).length + '人';
    return;
  }
  for (let s = 0; s < 2; s++)
    $('p' + s).innerHTML = P.filter((p) => p.s === s)
      .map((p) => `<i class="${p.out ? 'o' : ''}"></i>`)
      .join('');
  $('s0').textContent = G.score[0];
  $('s1').textContent = G.score[1];
}

/* ---------- 応援 ---------- */
let view = null;
Object.defineProperty(G, 'view', { get: () => view, set: (v) => (view = v) });
function spect(on) {
  document.body.classList.toggle('spec', on);
  if (on) nextView();
}
function nextView() {
  const a = P.filter((p) => !p.out && (MD() || p.s === 0));
  const l = a.length ? a : P.filter((p) => !p.out);
  if (!l.length) return;
  view = l[(l.indexOf(view) + 1) % l.length];
  $('who').textContent = view.name + (MD() && view.mod ? `（${view.mod.name}）` : '') + 'を応援中';
}
function doCheer() {
  if (G.mine) G.pw = Math.min(G.pm || 100, G.pw + 0.8);
  G.spirit = Math.min(1, G.spirit + 0.09);
  G.cheer = Math.min(1.3, G.cheer + 0.12);
  play('clap', 0.5);
  const d = document.createElement('b');
  d.textContent = pick(['いけー！', 'がんばれ！', '今だ！', '走れ！', 'ナイス！', '落ち着いて！']);
  d.style.left = R(12, 80) + '%';
  d.style.fontSize = R(18, 34) + 'px';
  $('yell').append(d);
  setTimeout(() => d.remove(), 1100);
}

/* ---------- AI ---------- */
const gunY = (p) => eye(p) - 0.12;
function hiddenP(o) {
  return o.ghT > 0 || o.fkT > 0 || (o.prT > 0 && o.sp < 1);
}
function sees(p, o) {
  if (hiddenP(o) && Math.hypot(o.x - p.x, o.z - p.z) > 2.5) return false;
  return Math.hypot(o.x - p.x, o.z - p.z) < (MD() ? 36 : 50) && !blocked(p.x, gunY(p), p.z, o.x, top(o) - 0.18, o.z);
}
function bot(p, dt) {
  if (safe()) {
    p.tgt = null;
    p.look = 1 / 30;
  }
  const g0 = MD() ? goalMD(p, dt) : null;
  const L = LV[G.lv],
    mySide = p.s === 0,
    sp = (mySide ? 1.0 : L.sp) * (1 - (mySide ? G.spirit * 0.4 : 0)),
    re = (mySide ? 0.6 : L.re) * (1 - (mySide ? G.spirit * 0.35 : 0));
  p.sup = Math.max(0, p.sup - dt * 0.55);
  p.tm -= dt;
  let tx = p.x,
    tz = p.z,
    go = 0,
    want = null;
  p.look = (p.look || 0) - dt;
  if (p.look <= 0) {
    p.look = 0.13;
    let bd = 1e9,
      bt = null;
    for (const o of P) {
      if (o.s === p.s || o.out) continue;
      if (sees(p, o)) {
        p.seen[o.id] = { x: o.x, z: o.z, t: G.t };
        G.quiet = 0;
        const d = Math.hypot(o.x - p.x, o.z - p.z) - (o === p.tgt ? 3 : 0) - (o.sp > 2 ? 2 : 0);
        if (d < bd) {
          bd = d;
          bt = o;
        }
      }
    }
    if (bt !== p.tgt) {
      p.tgt = bt;
      p.see = 0;
      p.err = 1.25;
    }
  }
  if (p.tgt) p.see += dt;
  if (g0) {
    p.hk = 0;
    return g0();
  }
  const hu = NJ() && p.st !== 'perch' && !safe() ? hunt(p, dt) : null;
  p.hk = hu ? 1 : 0;
  if (hu) {
    [tx, tz, go] = hu;
    p.ct = 0;
    p.lt = 0;
    p.st = 'run';
    p.spot = null;
  } else {
    if (!p.spot && G.clock < p.id * 0.034) return [p.x, p.z, 0, null]; // 全員が同時に考えて引っかからないよう少しずらす
    if (p.st === 'perch') {
      tx = p.x;
      tz = p.z;
      p.ct = p.sup > 0.4 || !p.tgt ? 0.8 : 0;
      p.lt = 0;
      if (p.tm <= 0 || p.sup > 0.85 || (NJ() && (p.noT = p.tgt ? 0 : (p.noT || 0) + dt) > 1.8)) leap(p);
    } else if (p.st === 'run') {
      if (!p.spot) {
        p.spot =
          chooseSpot(p, G.clock < 1) ||
          chooseSpot(p, false) ||
          SP.filter((q) => q.fx === (p.s ? -1 : 1)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
        p.stuck = 0;
        p.stc = 0;
      }
      const q = p.spot;
      tx = q.x;
      tz = q.z;
      const D = Math.hypot(tx - p.x, tz - p.z);
      go = D > 0.25 ? 1 : 0;
      p.ct = D < 1.6 ? q.c : 0;
      if (p.sup > 0.5 && D < 4) p.ct = Math.max(p.ct, 0.6);
      p.lt = 0;
      if (!go || (p.stuck > 1.2 && D < 1.6)) {
        p.st = 'hide';
        p.tm = R(0.7, 2.4);
        p.held = 0;
      } else {
        p.stc = (p.stc || 0) + dt;
        if (p.stc > (STAGE ? 14 : 7)) {
          p.spot = null;
        } else {
          const n = down(p) || route(p, tx, tz);
          tx = n[0];
          tz = n[1];
          p.last = !!n[2] && n.length === 3;
        }
      }
    } else {
      const q = p.spot;
      p.held += dt;
      if (p.st === 'hide') {
        tx = q.x;
        tz = q.z;
        p.ct = q.c;
        p.lt = 0;
        go = Math.hypot(tx - p.x, tz - p.z) > 0.12 ? 0.45 : 0;
        if (p.ammo < 40 && !p.rl && !MD()) {
          p.rl = 1.9;
          play('reload', 0.35, p);
        }
        if (p.tm <= 0 && !p.rl) {
          const al = P.filter((o) => o.s !== p.s && !o.out).length,
            my = P.filter((o) => o.s === p.s && !o.out).length;
          if (p.held > (G.quiet > 5 ? 1.4 : 4.5 / L.ag) && p.sup < 0.35 && R() < (MD() ? 0.3 : 0.3 + 0.16 * (my - al) + (G.LIMIT - G.clock < 35 ? 0.25 : 0))) {
            const n = chooseSpot(p, false);
            if (n) {
              p.spot = n;
              p.st = 'run';
              p.stuck = 0;
              return [tx, tz, 0, null];
            }
          }
          p.st = 'peek';
          p.tm = R(0.8, 1.9);
          const tg = bestGuess(p);
          p.pk = q.over ? 0 : q.only || (tg ? (Math.sign((tg.x - p.x) * q.rx + (tg.z - p.z) * q.rz) || 1) * (R() < 0.8 ? 1 : -1) : R() < 0.5 ? 1 : -1);
        }
      } else {
        // のぞいて撃つ
        if (q.over) {
          tx = q.x;
          tz = q.z;
          p.ct = 0.92;
          p.lt = 0;
        } else {
          tx = q.x + q.rx * p.pk * (q.side - 0.02);
          tz = q.z + q.rz * p.pk * (q.side - 0.02);
          p.ct = q.c;
          p.lt = p.pk;
        }
        go = Math.hypot(tx - p.x, tz - p.z) > 0.08 ? 0.55 : 0;
        if (p.tm <= 0 || p.sup > 0.75) {
          p.st = 'hide';
          p.tm = (R(0.8, 2.5) + p.sup * 0.7) / L.ag;
        }
      }
    }
  }
  // 狙い
  const g = p.tgt || bestGuess(p);
  let sh = false;
  if (g) {
    const D = Math.hypot(g.x - p.x, g.z - p.z),
      tt = D / (SPD * 0.86);
    let ax = g.x,
      az = g.z,
      ay = p.tgt ? top(g) - (R() < 0.5 ? 0.2 : 0.45) : 1.05;
    if (p.tgt) {
      ax += g.vx * tt * p.ld;
      az += g.vz * tt * p.ld;
    }
    p.err = Math.max(0.32, p.err - dt * 0.32);
    const e =
      (MD() ? { easy: 3, mid: 2.3, hard: 1.6 }[G.lv] : 1) *
      G.e0 *
      sp *
      p.err *
      (NJ() ? (p.tgt !== me || G.watch ? 0.8 : G.clock < 24 ? 1.9 : G.lv === 'hard' ? 0.8 : 1) : 1) *
      (p.sp > 1.5 ? (NJ() ? 1.35 : 2.6) : 1) *
      (p.tgt ? 1 + Math.min(1.6, g.sp * 0.3) : 1.8) *
      (p.st === 'perch' ? { easy: 1.7, mid: 1.35, hard: 1.1 }[G.lv] : 1);
    p.jt = (p.jt || 0) - dt;
    if (p.jt <= 0) {
      p.jt = 0.1;
      p.ld = R(0.55, 1.25);
      p.ey = (R() + R() - 1) * e;
      p.ep = (R() + R() - 1) * e * 0.7;
    }
    const yw = Math.atan2(az - p.z, ax - p.x),
      pt = Math.atan2(ay - gunY(p), D) + lift(D, p);
    p.yaw += wrap(yw - p.yaw) * Math.min(1, dt * 11);
    p.pitch += (pt - p.pitch) * Math.min(1, dt * 11);
    const on = Math.abs(wrap(yw - p.yaw)) < 0.1;
    sh =
      on &&
      D < (MD() ? WP[p.wp]?.rng || 0 : 48) &&
      ((p.tgt && p.see > re + (MD() && p.tgt === me && !G.watch ? { easy: 0.7, mid: 0.35, hard: 0.1 }[G.lv] : 0)) ||
        (!MD() && !p.tgt && p.st === 'peek' && (G.t * 1.3 + p.id * 0.7) % 1 < 0.55) ||
        (p.st === 'run' && G.clock < 4 && (G.t + p.id * 0.37) % 1 < 0.4));
  } else {
    const yw = MD() ? p.mv : p.s ? Math.PI : 0;
    p.yaw += wrap(yw - p.yaw) * Math.min(1, dt * 4);
    p.pitch *= 0.9;
  }
  if (p.sp > 5 && !p.tgt) sh = sh && G.clock < 4;
  if (sh && p.cool <= 0 && !p.rl && p.ammo > 0) {
    const lx = -Math.sin(p.yaw) * p.lean * 0.22,
      lz = Math.cos(p.yaw) * p.lean * 0.22,
      ox = p.x + lx + Math.cos(p.yaw) * 0.75,
      oz = p.z + lz + Math.sin(p.yaw) * 0.75;
    if (!hitAt(ox, gunY(p), oz) && !P.some((o) => o.s === p.s && o !== p && !o.out && near(p, o)))
      fire(p, p.yaw + (p.ey || 0), p.pitch + (p.ep || 0), ox, gunY(p), oz);
    else p.cool = 0.1;
  }
  return [tx, tz, go, want];
}
const near = (p, o) => {
  const dx = o.x - p.x,
    dz = o.z - p.z,
    f = dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw);
  return f > 0 && f < 12 && Math.abs(-dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) < 0.35;
};
/* 里の忍者は、敵を決めて自分から攻める。遠ければ詰め、近ければ回りこみながら投げる */
const IDEAL = { pistol: 9, auto: 8.5, shot: 4.8, snipe: 15 };
function hunt(p, dt) {
  if (!p.prey || p.prey.out || hiddenP(p.prey) || p.prT0 < G.t || (p.tgt && p.tgt !== p.prey)) {
    p.prT0 = G.t + R(3, 5);
    const mx = { easy: 1, mid: 2, hard: 3 }[G.lv];
    let b = null,
      bs = 1e9;
    for (const o of P) {
      if (o === p || o.out || hiddenP(o)) continue;
      const n = P.filter((q) => q !== p && q.bot && !q.out && q.prey === o).length;
      let sc = Math.hypot(o.x - p.x, o.z - p.z) + n * 7 - (o === p.tgt ? 14 : 0) - (o === p.prey ? 5 : 0) + (o.hp < 40 ? -4 : 0);
      if (o === me && !G.watch && n >= mx && o !== p.tgt) sc += 60;
      if (sc < bs) {
        bs = sc;
        b = o;
      }
    }
    p.prey = b;
  }
  const o = p.prey;
  if (!o) return null;
  const D = Math.hypot(o.x - p.x, o.z - p.z),
    fl = down(p);
  if (fl && !(p.tgt && D < 16)) return fl;
  // 弱ったら、近くの回復を取りに行く
  if (p.hp < 38 && (!p.tgt || D > 7)) {
    let f = null,
      bd = 20;
    for (const l of loot)
      if (l.k === 'f') {
        const d = Math.hypot(l.x - p.x, l.z - p.z);
        if (d < bd && Math.hypot(l.x - Zc.x, l.z - Zc.z) < Zc.r - 2) {
          bd = d;
          f = l;
        }
      }
    if (f) return route(p, f.x, f.z).slice(0, 2).concat(1);
  }
  const id = IDEAL[p.wp] || 1;
  if (!p.tgt || D > id + 2.5) {
    const n = route(p, o.x, o.z);
    let [x, z] = n;
    if (p.tgt) {
      const a = Math.sin(G.t * 2.3 + p.id * 1.7) * 0.45,
        c = Math.cos(a),
        q = Math.sin(a),
        dx = x - p.x,
        dz = z - p.z;
      if (Math.hypot(dx, dz) > 2.5) {
        x = p.x + dx * c - dz * q;
        z = p.z + dx * q + dz * c;
      }
    }
    return [x, z, 1];
  }
  if (!(p.sdT > G.t) || p.stuck > 0.25) {
    p.sdT = G.t + R(0.7, 1.7);
    p.sd = p.stuck > 0.25 ? -(p.sd || 1) : R() < 0.5 ? 1 : -1;
    p.stuck = 0;
    p.bk = R(-0.35, 0.35);
  }
  const ux = (o.x - p.x) / D,
    uz = (o.z - p.z) / D,
    f = D < id - 3 ? -0.8 : D > id ? 0.55 : p.bk;
  let x = p.x - uz * p.sd * 2 + ux * f * 2,
    z = p.z + ux * p.sd * 2 + uz * f * 2;
  if (Math.hypot(x - Zc.x, z - Zc.z) > zR(G.clock + 3) - 1) {
    x = p.x + (Zc.x - p.x) * 0.2;
    z = p.z + (Zc.z - p.z) * 0.2;
  }
  return [x, z, 0.72];
}
/* 低い壁や窓を、走ったまま乗り越える */
function vaultAt(p, a, rch) {
  if (!NJ() || p.pc || p.out || p.y > 3) return null;
  const cx = Math.cos(a),
    cz = Math.sin(a);
  let b = null,
    bd = rch;
  const S = new Set(nearby(p.x, p.z));
  for (const s of nearby(p.x + cx * rch, p.z + cz * rch)) S.add(s);
  for (const s of S) {
    if (!low(s, p.y)) continue;
    for (const ax of ['x', 'z']) {
      const u = ax === 'x' ? cx : cz,
        L = ax === 'x' ? p.x : p.z,
        V0 = ax === 'x' ? p.z : p.x,
        l0 = ax === 'x' ? s.x0 : s.z0,
        l1 = ax === 'x' ? s.x1 : s.z1,
        v0 = ax === 'x' ? s.z0 : s.x0,
        v1 = ax === 'x' ? s.z1 : s.x1;
      if (Math.abs(u) < 0.6 || v1 - v0 < 0.7) continue;
      const d = u > 0 ? l0 - L : L - l1;
      if (d < -0.05 || d > bd || V0 < v0 - 0.45 || V0 > v1 + 0.45) continue;
      const v = clamp(V0, v0 + Math.min(0.42, (v1 - v0) / 2), v1 - Math.min(0.42, (v1 - v0) / 2)),
        q = ax === 'x' ? over(s, p.x, v, 'x', p.y) : over(s, v, p.z, 'z', p.y);
      if (q) {
        bd = d;
        b = { s, x: q.x, z: q.z, top: s.y1 };
      }
    }
  }
  return b;
}
function vault(p, q) {
  const D = Math.hypot(q.x - p.x, q.z - p.z);
  p.pc = { v: 1, t: 0, T: clamp(D / 6.2, 0.26, 0.5), sx: p.x, sz: p.z, sy: p.y, q };
  p.jq = 0;
  if (p === me && !G.watch) setCov(null);
  play('jump', 0.4, p === me && !G.watch ? null : p);
}
function vaultStep(p, dt) {
  const c = p.pc,
    q = c.q;
  c.t += dt;
  const k = Math.min(1, c.t / c.T),
    e = ground(q.x, q.z, c.sy + 0.3);
  p.x = c.sx + (q.x - c.sx) * k;
  p.z = c.sz + (q.z - c.sz) * k;
  p.y = Math.max(c.sy + (e - c.sy) * k, Math.min(1, k * 3.2, (1 - k) * 3.2) * (q.top + 0.06));
  p.mv = Math.atan2(q.z - c.sz, q.x - c.sx);
  p.cl = 0;
  p.air = 0.2;
  p.vy = 0;
  p.c = 0.85 * Math.sin(k * 3.14);
  p.sp = 7;
  p.dv = Math.sin(k * 3.14);
  if (k >= 1) p.dv = 0;
  p.stuck = 0;
  if (k >= 1) {
    p.pc = null;
    p.y = e;
    p.air = 0;
    p.c = 0;
    p.vx = Math.cos(p.mv) * 7;
    p.vz = Math.sin(p.mv) * 7;
    play('step', 0.6, p === me && !G.watch ? null : p);
  }
}
function bestGuess(p) {
  let b = null,
    bt = -1;
  for (const id in p.seen) {
    const s = p.seen[id];
    if (P[id].out || G.t - s.t > 9) continue;
    if (s.t > bt) {
      bt = s.t;
      b = s;
    }
  }
  if (!b && !MD()) {
    let bd = 1e9;
    for (const o of P)
      if (o.s !== p.s && !o.out && o.spot) {
        const d = Math.abs(o.z - p.z) + Math.abs(o.x - p.x) * 0.4;
        if (d < bd) {
          bd = d;
          const q = o.spot;
          b = { x: q.x + q.rx * (q.side || 0) * ((G.t | 0) % 2 ? 1 : -1), z: q.z + q.rz * (q.side || 0) * ((G.t | 0) % 2 ? 1 : -1) };
        }
      }
  }
  return b;
}

/* ---------- 操作 ---------- */
const K = {};
let trig = false,
  crouch = false,
  rec = 0,
  bob = 0,
  lkx = 0,
  lky = 0,
  assist = null,
  lockT = 0,
  aPrev = null,
  lkS = 0;
const live = () => !G.pause && (G.phase === 'play' || G.phase === 'count') && !me.out && !G.watch;
const typing = (e) => e.target?.tagName === 'TEXTAREA';
addEventListener('keydown', (e) => {
  if (typing(e) || e.repeat || G.pause) return;
  K[e.code] = 1;
  if (MD() && G.phase === 'play') {
    if (e.code === 'KeyF') NJ() ? castMe() : useMD(me);
    if (e.code === 'KeyX') blast();
    if (e.code === 'KeyT') {
      e.preventDefault();
      openMod();
    }
    if (e.code === 'KeyG') NJ() ? useBag() : swapMD();
    if (NJ() && e.code === 'Space') {
      e.preventDefault();
      jump(me);
      return;
    }
  }
  if (G.phase === 'play' || G.phase === 'count') {
    if (e.code === 'KeyC' || e.code === 'ControlLeft') setCr(!crouch);
    if (e.code === 'KeyR') reload();
    if (e.code === 'Space') {
      e.preventDefault();
      if (document.body.classList.contains('spec')) doCheer();
      else cover();
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      if (view) nextView();
    }
  }
});
addEventListener('keyup', (e) => (K[e.code] = 0));
addEventListener('blur', () => {
  for (const k in K) K[k] = 0;
  trig = false;
});
const setCr = (v) => {
  crouch = v;
};
const reload = () => {
  if (!me.rl && me.ammo < 180 && !me.out) {
    me.rl = 1.6;
    play('reload', 0.5);
  }
};

/* 隠れる：近くのバルーンの陰まで自動で走ってしゃがむ。そのまま左右でのぞく */
const setCov = (q) => {
  me.cov = q;
  me.cst = 'go';
  me.chold = 0;
  me.stuck = 0;
  me.cs = 0;
  $('cr').classList.toggle('on', !!q);
  $('cr').querySelector('span').textContent = q ? '出る' : '隠れる';
};
function coverSpot() {
  const L = [],
    cy = Math.cos(me.yaw),
    sy = Math.sin(me.yaw),
    foe = P.filter((o) => o.s !== 0 && !o.out && o.kn);
  for (const q of SP) {
    const dx = q.x - me.x,
      dz = q.z - me.z,
      D = Math.hypot(dx, dz);
    if (D > (STAGE ? 12 : 9)) continue;
    if (P.some((o) => o !== me && o.s === 0 && !o.out && o.spot && Math.hypot(o.spot.x - q.x, o.spot.z - q.z) < 1 && Math.hypot(o.x - q.x, o.z - q.z) < 1.5))
      continue;
    let f = q.fx * cy + q.fz * sy;
    for (const o of foe) {
      const ex = o.x - q.x,
        ez = o.z - q.z,
        d = Math.hypot(ex, ez) || 1;
      f += (((q.fx * ex + q.fz * ez) / d) * 25) / (20 + d);
    }
    if (q.fx * cy + q.fz * sy < -0.3 && !foe.length) continue;
    const a = D < 0.8 ? 1 : (dx * cy + dz * sy) / D;
    L.push([D - a * 2.6 - f * 3, q]);
  }
  L.sort((a, b) => a[0] - b[0]);
  for (const [, q] of L.slice(0, 5)) {
    const r = path(me.x, me.z, q.x, q.z);
    if (!r) continue;
    let l = 0,
      x = me.x,
      z = me.z;
    for (const n of r) {
      l += Math.hypot(n.x - x, n.z - z);
      x = n.x;
      z = n.z;
    }
    if (l < Math.hypot(q.x - me.x, q.z - me.z) * 1.7 + 3) return q;
  }
  return null;
}
function cover() {
  if (!live() || G.phase !== 'play') return;
  if (me.cov) {
    setCov(null);
    return;
  }
  const q = coverSpot();
  if (q) {
    setCov(q);
    setCr(false);
    play('tick', 0.25);
  } else note('近くに隠れる場所がない');
}

/* 見回す：ゆっくりなぞると細かく、普通になぞると画面の右半分の中央から端で約90度。縦は控えめ */
const look = (dx, dy, k, dt) => {
  let g = OPT.sens;
  if (dt) {
    const v = (Math.hypot(dx, dy) / Math.max(4, dt)) * 1000;
    g *= 0.55 + 0.45 * clamp((v - 40) / 260, 0, 1);
    lkS = lkS * 0.7 + v * 0.3;
  }
  const s = assist ? [1, 0.75, 0.6][OPT.help] : 1;
  G.py = (G.py || 0) + Math.abs(dx * k * g * s);
  me.yaw = wrap(me.yaw + dx * k * g * s);
  me.pitch = clamp(me.pitch - dy * k * g * s * (dt ? 0.6 : 1), -0.9, 0.7);
  lkx += dx;
  lky += dy;
};
const kT = () => 1.57 / Math.max(110, VW * 0.27);
const cvs = $('c'),
  J = { x: 0, y: 0, id: null, ox: 0, oy: 0 },
  LK = { id: null, x: 0, y: 0, t: 0 },
  RAD = 48,
  DZ = 0.14;
const stick = (x, y) => {
  $('st').style.left = x + 'px';
  $('st').style.top = y + 'px';
};
const home = () => {
  J.id = null;
  J.x = J.y = 0;
  $('st').className = '';
  $('st').style.left = $('st').style.top = '';
  $('nb').style.transform = '';
};
cvs.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    e.preventDefault();
    cvs.setPointerCapture(e.pointerId);
    const [X, Y] = XY(e);
    if (X < VW * 0.42 && J.id === null) {
      J.id = e.pointerId;
      J.ox = X;
      J.oy = Y;
      $('st').className = 'on';
      stick(J.ox, J.oy);
    } else if (LK.id === null) {
      LK.id = e.pointerId;
      LK.x = X;
      LK.y = Y;
      LK.t = e.timeStamp;
    }
  } else {
    if (G.phase !== 'play' && G.phase !== 'count') return;
    if (document.pointerLockElement !== cvs && !G.watch) {
      try {
        const r = cvs.requestPointerLock();
        r?.catch?.(() => {});
      } catch (_) {}
    }
    if (e.button === 0) trig = true;
    if (e.button === 2) cover();
  }
});
cvs.addEventListener('contextmenu', (e) => e.preventDefault());
let mx = null,
  my = null;
const FK = { x: 0, y: 0, t: 0 };
let fid = null;
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') {
    const [X, Y] = XY(e);
    if (e.pointerId === J.id) {
      let dx = X - J.ox,
        dy = Y - J.oy,
        l = Math.hypot(dx, dy);
      if (l > RAD) {
        J.ox += (dx / l) * (l - RAD);
        J.oy += (dy / l) * (l - RAD);
        stick(J.ox, J.oy);
        dx *= RAD / l;
        dy *= RAD / l;
        l = RAD;
      } // 指が行きすぎたら土台がついてくる
      const m = l / RAD,
        q = m < DZ ? 0 : Math.min(1, (m - DZ) / (0.8 - DZ));
      J.x = l ? (dx / l) * q : 0;
      J.y = l ? (dy / l) * q : 0;
      $('nb').style.transform = `translate(${dx}px,${dy}px)`;
    } else if (e.pointerId === LK.id || e.pointerId === fid) {
      const o = e.pointerId === LK.id ? LK : FK;
      if (live()) look(X - o.x, Y - o.y, kT(), e.timeStamp - o.t || 8);
      o.x = X;
      o.y = Y;
      o.t = e.timeStamp;
    }
  } else if (document.pointerLockElement === cvs) look(clamp(e.movementX, -120, 120), clamp(e.movementY, -120, 120), 0.0024);
  else if (mx !== null && live()) look(e.clientX - mx, e.clientY - my, 0.0044);
  if (e.pointerType !== 'touch') {
    mx = e.clientX;
    my = e.clientY;
  }
});
const up = (e) => {
  if (e.pointerId === J.id) home();
  if (e.pointerId === LK.id) LK.id = null;
  if (e.pointerId === fid) {
    fid = null;
    trig = false;
  }
  if (e.pointerType !== 'touch') trig = false;
};
addEventListener('pointerup', up);
addEventListener('pointercancel', up);
$('fi').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  trig = true;
  fid = e.pointerId;
  [FK.x, FK.y] = XY(e);
  FK.t = e.timeStamp;
  $('fi').setPointerCapture(e.pointerId);
});
$('jp').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (live()) jump(me);
});
$('cr').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  cover();
});
$('yl').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  doCheer();
});
$('nv').addEventListener('click', nextView);
let muted = false;
$('mu').addEventListener('click', () => {
  muted = !muted;
  mute(muted);
  $('mu').textContent = muted ? '音なし' : '音あり';
});
const LN = { easy: 'やさしい', mid: 'ふつう', hard: 'つよい' };
const SN = ['競技場（5対5）', '町（5対5）', '町で改造バトル', '忍者の里'],
  SUBS = () =>
    OPT.stage === 3
      ? '考えた術が、言葉にすると本当に出る。<br>里で最後の1人になれ。'
      : OPT.stage >= 2
        ? '武器は落ちている。言葉で自分を改造して、<br>最後の1人になれ。'
        : '1発当たればアウト。相手5人を全員倒せ。';
const optUI = () => {
  $('og').textContent = SN[OPT.stage];
  $('ol').textContent = LN[OPT.lv];
  $('now').textContent = SN[OPT.stage] + '・' + LN[OPT.lv];
  if (G.phase === 'menu' || G.phase === 'load') $('sub').innerHTML = SUBS();
  $('gw').style.display = OPT.stage >= 2 ? '' : 'none';
  $('go').textContent = OPT.stage >= 2 ? '自分で戦う' : '試合に出る';
  $('os').value = OPT.sens;
  $('ov').textContent = OPT.sens.toFixed(1);
  $('oa').setAttribute('aria-pressed', OPT.auto);
  $('oa').textContent = OPT.auto ? '自動' : '手動';
  $('oh').setAttribute('aria-pressed', OPT.help > 0);
  $('oh').textContent = ['なし', '弱い', '強い'][OPT.help];
  $('om').setAttribute('aria-pressed', OPT.mark);
  $('om').textContent = OPT.mark ? '出す' : '出さない';
};
$('os').oninput = (e) => {
  OPT.sens = +e.target.value;
  optUI();
  save();
};
$('oa').onclick = () => {
  OPT.auto = !OPT.auto;
  optUI();
  save();
};
$('og').onclick = () => {
  OPT.stage = (OPT.stage + 3) % 4;
  optUI();
  save();
};
$('ol').onclick = () => {
  OPT.lv = { easy: 'mid', mid: 'hard', hard: 'easy' }[OPT.lv];
  optUI();
  save();
};
$('om').onclick = () => {
  OPT.mark = !OPT.mark;
  optUI();
  save();
};
$('oh').onclick = () => {
  OPT.help = (OPT.help + 1) % 3;
  optUI();
  save();
};
/* 一時停止：試合も音も止める。再開は3つ数えてから */
let rsT = 0;
const inGame = () => G.phase !== 'menu' && G.phase !== 'load';
function pause() {
  if (!inGame() || $('opt').classList.contains('on')) return;
  rsT++;
  $('rs').textContent = '';
  $('oc').textContent = '続ける';
  $('oti').textContent = '一時停止';
  G.pause = true;
  trig = false;
  fid = LK.id = null;
  home();
  for (const k in K) K[k] = 0;
  $('opt').classList.add('on');
  document.exitPointerLock?.();
  hush(true);
  $('oc').focus({ preventScroll: true });
}
function resume() {
  if (!$('opt').classList.contains('on')) return;
  $('opt').classList.remove('on', 'mo');
  if (!inGame()) {
    loadStage(OPT.stage);
    return;
  }
  hush(false);
  const id = ++rsT;
  let n = G.phase === 'play' ? 3 : 0;
  (function c() {
    if (id !== rsT) return;
    if (!n) {
      $('rs').textContent = '';
      G.pause = false;
      return;
    }
    $('rs').textContent = n--;
    play('beep', 0.35);
    setTimeout(c, 550);
  })();
}
function quit() {
  $('opt').classList.remove('on');
  rsT++;
  $('rs').textContent = '';
  hush(false);
  G.tut = 0;
  document.body.classList.remove('tut');
  G.hold = false;
  $('rev').className = '';
  G.pause = false;
  G.prac = 0;
  G.watch = false;
  setCov(null);
  balls.forEach((b) => (b.on = false));
  P.forEach((p) => {
    p.out = p.gone = p.dummy = false;
    if (p.mk) p.mk.visible = false;
  });
  bodies.forEach((b) => b.clean());
  G.phase = 'menu';
  if (STAGE !== OPT.stage) loadStage(OPT.stage);
  else scatter();
  document.body.classList.remove('play', 'spec', 'prac', 'watch');
  $('big').className = '';
  $('ttl').textContent = '言ったもん勝ち';
  $('shr').hidden = true;
  $('sub').innerHTML = SUBS();
  closeMod();
  document.body.classList.remove('md');
  G.radT = 0;
  $('go').textContent = '試合に出る';
  $('menu').className = 'on';
}
for (const b of document.querySelectorAll('.ro'))
  b.onclick = () => {
    OPT.rot = !OPT.rot;
    save();
    home();
    LK.id = null;
    size();
    if (G.pause || G.phase === 'menu') draw(0);
  };
const openOpt = () => {
  $('opt').classList.add('on', 'mo');
  $('oc').textContent = '閉じる';
  $('oti').textContent = 'オプション';
};
$('op').onclick = openOpt;
$('gr').onclick = pause;
$('oc').onclick = resume;
$('oq').onclick = quit;
optUI();
addEventListener('keydown', (e) => {
  if (e.repeat || typing(e)) return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if ($('opt').classList.contains('on')) resume();
    else pause();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
let wasLock = false;
document.addEventListener('pointerlockchange', () => {
  const l = !!document.pointerLockElement;
  if (wasLock && !l && live()) pause();
  wasLock = l;
});

function human(p, dt) {
  let fx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + J.x,
    fy = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - J.y;
  const l = Math.hypot(fx, fy);
  if (l > 1) {
    fx /= l;
    fy /= l;
  }
  const cy = Math.cos(p.yaw),
    sy = Math.sin(p.yaw);
  lkS *= 1 - Math.min(1, dt * 8);
  /* 狙いの補助：近い相手で少し遅くなり、相手の動きについていく。指を動かしている間は邪魔をしない */
  let tgt = null,
    best = 1e9;
  for (const o of P) {
    if (o.s === 0 || o.out || (o.prT > 0 && o.sp < 1) || o.ghT > 0) continue;
    const D = Math.hypot(o.x - p.x, o.z - p.z),
      a = Math.abs(wrap(Math.atan2(o.z - p.z, o.x - p.x) - p.yaw)),
      pt = Math.abs(Math.atan2(top(o) * 0.72 - eye(p), D) - p.pitch),
      w = (touch ? 0.085 : 0.04) + 0.5 / D;
    if (a < w && pt < 0.16 + 0.7 / D && a + D * 0.002 < best) {
      const lx = -sy * p.lean * 0.3,
        lz = cy * p.lean * 0.3;
      if (!blocked(p.x + lx, eye(p), p.z + lz, o.x, top(o) - 0.2, o.z)) {
        best = a + D * 0.002;
        tgt = o;
      }
    }
  }
  if (tgt !== assist) lockT = 0;
  assist = tgt;
  let sh = trig;
  if (tgt) {
    const D = Math.hypot(tgt.x - p.x, tgt.z - p.z),
      tt = D / (SPD * 0.86),
      yw = Math.atan2(tgt.z + tgt.vz * tt - p.z, tgt.x + tgt.vx * tt - p.x),
      pt = Math.atan2(top(tgt) * 0.74 - eye(p), D);
    if (OPT.help) {
      if (aPrev && aPrev.o === tgt) {
        p.yaw += clamp(wrap(yw - aPrev.y), -0.06, 0.06) * (OPT.help > 1 ? 0.75 : 0.4);
        p.pitch += clamp(pt - aPrev.p, -0.04, 0.04) * (OPT.help > 1 ? 0.75 : 0.4);
      }
      const free = 1 - clamp(lkS / 420, 0, 1),
        k = OPT.help > 1 ? Math.min(1, dt * 4.2 * free) : 0;
      p.yaw += wrap(yw - p.yaw) * k;
      p.pitch += (pt - p.pitch) * k;
    }
    aPrev = { o: tgt, y: yw, p: pt };
    const on = Math.abs(wrap(yw - p.yaw)) < 0.016 + 0.26 / D && Math.abs(pt - p.pitch) < 0.03 + 0.45 / D;
    lockT = on ? lockT + dt : 0;
    if (OPT.auto && lockT > 0.11) sh = true;
    G.lock = on;
  } else {
    aPrev = null;
    G.lock = false;
  }
  let out;
  if (p.cov) {
    const q = p.cov;
    let tx = q.x,
      tz = q.z,
      go;
    const D0 = Math.hypot(tx - p.x, tz - p.z);
    if (p.cst === 'go') {
      p.ct = D0 < 1.8 ? q.c : 0;
      p.lt = 0;
      go = D0 > 0.15 ? 1 : 0;
      const n = route(p, tx, tz);
      tx = n[0];
      tz = n[1];
      p.last = n[2];
      const fa = Math.atan2(q.fz, q.fx),
        da = wrap(fa - p.yaw);
      if (Math.abs(da) > 0.7 && lkS < 60) p.yaw = wrap(p.yaw + da * Math.min(1, dt * 5));
      if (D0 < 0.28 || (p.stuck > 0.7 && D0 < 1.2)) p.cst = 'in';
    } else {
      // 陰にいる間：左右でのぞく、離すと戻る。前後に倒し続けると出る
      let sd = Math.abs(fx) > 0.3 && Math.abs(fx) >= Math.abs(fy) * 0.8 ? Math.sign(fx) : 0;
      if (Math.abs(fy) > 0.75 && !sd) {
        p.chold += dt;
        if (p.chold > 0.16) {
          setCov(null);
          return human(p, dt);
        }
      } else p.chold = 0;
      const vr = -sy * q.rx + cy * q.rz,
        rz = Math.abs(vr) > 0.25 ? Math.sign(vr) : 1;
      p.last = true;
      if (!sd && trig) {
        if (!p.cs) {
          const g = nearSeen();
          p.cs = g ? (Math.sign((g.x - p.x) * q.rx + (g.z - p.z) * q.rz) || 1) * rz : 1;
        }
        sd = p.cs;
      } else if (!trig) p.cs = 0;
      if (q.over) {
        p.ct = sd || fy > 0.3 ? 0.9 : q.c;
        p.lt = 0;
      } else {
        let k = sd * rz;
        if (k && q.only) k = q.only;
        tx += q.rx * k * (q.side + 0.06);
        tz += q.rz * k * (q.side + 0.06);
        p.ct = q.c;
        p.lt = k * rz;
      }
      const D = Math.hypot(tx - p.x, tz - p.z);
      go = D > 0.05 ? 1 : 0;
      p.pk = sd;
    }
    out = [tx, tz, go, null];
    if (p.cst === 'in' && !p.pk && !q.over) sh = sh && !!tgt;
  } else {
    p.ct = crouch ? 1 : 0;
    p.lt = (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0);
    if (!p.lt && Math.abs(fx) > 0.25 && fy < 0.5 && hitAt(p.x + cy * 0.85, 0.7, p.z + sy * 0.85)) p.lt = Math.sign(fx);
    out = [p.x + (cy * fy - sy * fx) * 2, p.z + (sy * fy + cy * fx) * 2, Math.min(1, l), null];
  }
  if (NJ() && !G.watch) {
    const L = lockOn(),
      idle = lkS < 60;
    if (touch && idle && !p.pc) p.yaw += fx * Math.abs(fx) * 1.5 * dt;
    if (L && trig && idle) {
      p.yaw += wrap(Math.atan2(L.z - p.z, L.x - p.x) - p.yaw) * Math.min(1, dt * 5);
      p.pitch += (clamp(Math.atan2(L.y - (p.y || 0) - 2, L.D + 3), -0.5, 0.6) - p.pitch) * Math.min(1, dt * 4);
    } else if (touch && idle && l > 0.4 && !p.pc) p.pitch += (-0.1 - p.pitch) * Math.min(1, dt * 0.9);
    if (sh && p.wp && p.cool <= 0 && p.ammo > 0) {
      const e = (p.y || 0) + 1.45 * sz(p),
        T0 = L ? null : AIM,
        D1 = L ? L.D : 20,
        tt = D1 / WP[p.wp].spd,
        X = L ? L.x + L.vx * tt : AIM.x,
        Y = L ? L.y : AIM.y,
        Z1 = L ? L.z + L.vz * tt : AIM.z,
        a = Math.atan2(Z1 - p.z, X - p.x),
        ox = p.x + Math.cos(a) * 0.45,
        oz = p.z + Math.sin(a) * 0.45,
        D = Math.max(0.6, Math.hypot(X - ox, Z1 - oz)),
        sp = WP[p.wp].pel ? 0.012 : 0.004;
      fire(p, a + (R() + R() - 1) * sp, Math.atan2(Y - e, D) + lift(D, p) + (R() + R() - 1) * sp, ox, e, oz);
    }
    if (sh && p.wp) return out;
  }
  if (sh && MD() && !p.wp) {
    if (p.m.punch > 0) punchMD(p);
    else if (trig && G.t > (G.nw || 0)) {
      G.nw = G.t + 1.6;
      note(JA('武器がない！光っている物を拾おう', '忍具がない！光っている物を拾おう'));
    }
    sh = false;
  }
  if (sh && p.cool <= 0 && !p.rl) {
    if (p.ammo <= 0) {
      if (!MD()) reload();
    } else {
      const D = assist ? Math.hypot(assist.x - p.x, assist.z - p.z) : 20,
        e = eye(p),
        lx = -sy * p.lean * 0.3,
        lz = cy * p.lean * 0.3,
        ox = p.x + lx + cy * 0.5 - sy * 0.05,
        oz = p.z + lz + sy * 0.5 + cy * 0.05,
        oy = e - 0.07;
      const tx = p.x + lx + cy * Math.cos(p.pitch) * D,
        ty = e + Math.sin(p.pitch) * D,
        tz = p.z + lz + sy * Math.cos(p.pitch) * D,
        s = (MD() ? (WP[p.wp].pel ? 0.012 : WP[p.wp].spr) : 0.0055) + (p.sp > 5 ? 0.012 : 0);
      fire(
        p,
        Math.atan2(tz - oz, tx - ox) + (R() + R() - 1) * s,
        Math.atan2(ty - oy, Math.hypot(tx - ox, tz - oz)) + lift(D, p) + (R() + R() - 1) * s,
        ox,
        oy,
        oz,
      );
    }
  }
  return out;
}
const reveal = (o) => (MD() ? G.radT > 0 : G.quiet > 14) || (!MD() && P.filter((a) => a.s !== 0 && !a.out).length <= (STAGE ? 2 : 0));
const known = (o) =>
  P.some(
    (a) =>
      a.s === 0 &&
      !a.out &&
      (a === me ? Math.hypot(o.x - a.x, o.z - a.z) < 60 && !blocked(a.x, eye(a), a.z, o.x, top(o) - 0.2, o.z) : a.seen[o.id] && G.t - a.seen[o.id].t < 1.6),
  );
const nearSeen = () => {
  let b = null,
    d = 1e9;
  for (const o of P)
    if (o.s !== 0 && !o.out && o.kn) {
      const D = Math.hypot(o.x - me.x, o.z - me.z);
      if (D < d) {
        d = D;
        b = o;
      }
    }
  return b;
};

/* ---------- 練習 ---------- */
const STEPS = touch
  ? [
      '画面の<b>左側</b>をなぞって、走る',
      '画面の<b>右側</b>をなぞって、見回す',
      '<b>「隠れる」</b>を押す',
      '隠れたまま左に倒し続けて、<b>左右にのぞく</b>',
      'のぞいて、照準を赤い相手に<b>近づける</b><br>重なると自動で撃ちます',
    ]
  : [
      '<b>WASD</b>で走る',
      '<b>マウス</b>で見回す',
      '<b>スペース</b>で近くのバルーンに隠れる',
      '隠れたまま<b>AかD</b>を押し続けて、左右にのぞく',
      'のぞいて、相手を狙って<b>クリック</b>',
    ];
if (touch) STEPS[3] = '左の輪を<b>左右に倒し続けて</b>、のぞく<br>指を離すと、また隠れます';
/* 里の練習：本番と同じ場所、同じ操作で、1つずつ */
const TUT = () => [
  ['光っている忍具を<b>拾う</b>', () => me.wp],
  ['的の忍者へ<b>投げる</b>', () => G.phit],
  ['木の前で<b>登る</b>', () => me.y > 2.5],
  ['下の忍者を<b>もう1人</b>', () => G.phit],
  ['<b>術</b>を押す', () => G.tm && me.castT < 13],
];
async function tutor() {
  await loadStage(3);
  G.pend = fit({
    name: '大ガエルの術',
    pet: '🐸',
    parts: [
      ['pet', 1],
      ['petpow', 1.5],
      ['speed', 1.3],
    ],
  });
  begin('easy', false);
  G.pend = null;
  G.tut = 1;
  G.ts = 0;
  G.tw = 0;
  G.phit = G.tm = false;
  document.body.classList.add('tut');
  G.phase = 'play';
  $('rs').textContent = '';
  const t = solids.filter((s) => s.tree && s.r > 0.6).sort((a, b) => Math.hypot(a.x, a.z - 28) - Math.hypot(b.x, b.z - 28))[0];
  Object.assign(me, { x: -1.5, z: 27, y: 0, yaw: -Math.PI / 2, mv: -Math.PI / 2, pitch: 0, wp: null, w2: null });
  G.tt = t;
  loot.length = 0;
  loot.push({ k: 'w', w: 'pistol', am: 99, x: -1.5, z: 22 });
  mons.length = 0;
  P.forEach((p, i) => {
    if (p === me) return;
    p.out = p.gone = i > 3;
    p.dummy = true;
    p.m = me.m;
    if (i < 4) {
      p.x = [0, -7, 0.5, 6][i];
      p.z = [0, 15, 11, 14.5][i];
      p.y = 0;
      p.yaw = p.mv = Math.PI / 2;
      p.hp = 30;
    }
  });
  tstep();
}
function tstep() {
  const L = TUT();
  $('tip').innerHTML = L[G.ts][0];
  G.phit = false;
}
function tutTick(dt) {
  G.clock = 11;
  G.t0;
  Zc.r = 99;
  me.hp = 100;
  if (me.wp) me.ammo = Math.max(me.ammo, 20);
  const L = TUT();
  if (!(G.tw > 0) && L[G.ts][1]()) {
    G.tw = 0.8;
    play('kira', 0.5);
    $('tip').classList.add('ok');
  }
  if (G.tw > 0) {
    G.tw -= dt;
    if (G.tw <= 0) {
      $('tip').classList.remove('ok');
      G.ts++;
      if (G.ts >= L.length) {
        endPrac();
        return;
      }
      tstep();
    }
  }
  for (let i = 1; i < 4; i++) {
    const p = P[i];
    if (p.out && p.ot > 2.4) {
      p.out = p.gone = false;
      p.fly = null;
      p.spin = 0;
      p.y = 0;
      p.x = [0, -7, 0.5, 6][i];
      p.z = [0, 15, 11, 14.5][i];
      p.hp = 30;
      p.rank = 0;
      bodies[i].clean();
    }
  }
}
async function practice() {
  if (OPT.stage === 3) return tutor();
  await loadStage(0);
  G.prac = 1;
  G.watch = false;
  document.body.classList.remove('watch');
  document.body.classList.add('play', 'prac');
  $('menu').className = '';
  point();
  G.phase = 'play';
  G.ps = 0;
  G.pd = 0;
  G.py = 0;
  P.forEach((p) => {
    if (p !== me) {
      p.out = p.gone = true;
    }
  });
  [
    [5, -1, -4],
    [6, 1, 5.6],
    [7, 4, 0],
  ].forEach(([i, x, z]) => Object.assign(P[i], { out: false, gone: false, dummy: true, x, z, yaw: Math.PI, c: 0, sp: 0, vx: 0, vz: 0 }));
  me.x = -19;
  me.z = -1.4;
  pstep();
}
const step5 = () =>
  touch
    ? OPT.auto
      ? 'のぞいて、照準を赤い相手に<b>近づける</b><br>重なると自動で撃ちます'
      : 'のぞいて、右側をなぞって相手を狙い、<br><b>「撃つ」を押し続ける</b>'
    : STEPS[4];
function pstep() {
  STEPS[4] = step5();
  $('tip').innerHTML = `<i>${G.ps + 1} / ${STEPS.length}</i>${STEPS[G.ps]}`;
}
function pracTick(dt) {
  const a = me.x,
    b = me.z;
  G.pd += me.sp * dt;
  const ok = [G.pd > 5, G.py > 1.4, me.cov && me.cst === 'in', me.cov && me.cst === 'in' && Math.abs(me.lean) > 0.7, G.phit][G.ps];
  if (ok && !(G.pw > 0)) {
    G.pw = 0.7;
    play('tick', 0.6);
    $('tip').classList.add('ok');
  }
  if (G.pw > 0) {
    G.pw -= dt;
    if (G.pw <= 0) {
      $('tip').classList.remove('ok');
      G.ps++;
      G.pd = G.py = 0;
      G.phit = false;
      if (G.ps >= STEPS.length) {
        endPrac();
        return;
      }
      pstep();
    }
  }
  for (const p of P)
    if (p.dummy && p.out && p.ot > 1.2) {
      p.out = false;
      bodies[p.id].clean();
    }
}
function endPrac() {
  G.prac = 0;
  G.tut = 0;
  document.body.classList.remove('tut');
  closeMod();
  OPT.done = 1;
  save();
  document.body.classList.remove('prac');
  P.forEach((p) => (p.dummy = false));
  loadStage(OPT.stage).then(() => {
    if (OPT.stage >= 2) {
      document.body.classList.remove('play');
      G.phase = 'menu';
      openMod(true);
    } else begin(OPT.lv, false);
  });
}

/* ジャンプ、駆け登り、落下。nは押している向き、hはぶつかった物 */
const JV = 9.2,
  JG = 21;
function jump(p) {
  if (!NJ() || p.out || G.phase !== 'play') return;
  if (p === me && !G.watch) {
    if (p.pc?.v) return;
    if (p.pc) {
      p.pc = null;
      p.vy = JV * 0.8;
      p.kx = -Math.cos(p.yaw) * 7;
      p.kz = -Math.sin(p.yaw) * 7;
      p.air = 0.2;
      p.jn = 1;
      play('jump', 0.5);
      return;
    }
    const v = p.air < 0.05 ? vaultAt(p, p.yaw, 1.7) : null;
    if (v) {
      vault(p, v);
      return;
    }
    const c = p.air < 0.05 || p.air > 0.1 ? climbable(p) : null;
    if (c) {
      climbMe(c);
      return;
    }
  }
  p.jq = 0.16;
}
function vert(p, dt, dx, dz, go, h) {
  const own = p === me && !G.watch,
    g = ground(p.x, p.z, p.y),
    on = p.vy <= 0 && p.y <= g + (p.air === 0 ? 0.36 : 0.06),
    m = p.m?.jump || 1;
  p.jq = Math.max(0, (p.jq || 0) - dt);
  p.wj = Math.max(0, (p.wj || 0) - dt);
  let nx = 0,
    nz = 0,
    push2 = 0;
  if (h) {
    if (h.k === 'cyl') {
      nx = p.x - h.x;
      nz = p.z - h.z;
    } else {
      const cx = clamp(p.x, h.x0, h.x1),
        cz = clamp(p.z, h.z0, h.z1);
      nx = p.x - cx;
      nz = p.z - cz;
    }
    const l = Math.hypot(nx, nz) || 1;
    nx /= l;
    nz /= l;
    push2 = go ? -(dx * nx + dz * nz) : 0;
  }
  // 木は走ってぶつかるだけ、壁は跳んでから押し続けると、そのまま駆け登る
  const tall = h && h.y1 > p.y + 0.5,
    can = h && !p.bot && !h.tree && push2 > 0.45 && tall && p.wj <= 0 && (h.tree || p.sta > 0) && (p.cl || h.tree || p.air > 0.06);
  if (can) {
    if (!p.cl) {
      p.cl = 1;
      p.step = 0;
      if (own) play('tick', 0.3);
    }
    p.vy = 6.6 * (p.m?.speed || 1) ** 0.5;
    if (!h.tree) p.sta -= dt;
    p.jn = 0;
    p.cn = [nx, nz];
    if (p.jq > 0) {
      p.jq = 0;
      p.cl = 0;
      p.wj = 0.28;
      p.vy = JV * 0.9 * m;
      p.kx = nx * 7;
      p.kz = nz * 7;
      p.jn = 1;
      play('jump', own ? 0.5 : 0.3, own ? null : p);
    }
  } else {
    if (p.cl) {
      p.cl = 0;
      if (h === null || !tall || p.sta <= 0) p.vy = Math.min(p.vy, 5.2);
    }
    if (on) {
      if (p.air > 0.25) {
        play('step', own ? 0.6 : 0.5, own ? null : p);
        if (p.air > 0.8 && own) rec = 0.8;
      }
      p.y += (g - p.y) * Math.min(1, dt * 22);
      if (Math.abs(g - p.y) < 0.02) p.y = g;
      p.vy = 0;
      p.air = 0;
      p.jn = 0;
      p.sta = 1.7;
      if (p.jq > 0) {
        p.jq = 0;
        p.vy = JV * m;
        p.jn = 1;
        p.air = 0.07;
        play('jump', own ? 0.5 : 0.3, own ? null : p);
      }
    } else {
      p.air += dt;
      if (p.jq > 0 && p.jn < 2 && p.air > 0.12) {
        p.jq = 0;
        p.vy = JV * 0.92 * m;
        p.jn = 2;
        p.fl = 1;
        play('jump', own ? 0.55 : 0.3, own ? null : p);
      }
      p.vy -= JG * dt;
    }
  }
  if (!p.mt && go && !p.bot && (p.cl || (p.vy > 0 && p.jn))) {
    const t = roofUp(p.x, p.z, p.y, p.cl ? 1.25 : 0.95);
    if (t) p.mt = t + 0.05;
  }
  if (p.mt) {
    p.cl = 0;
    p.vy = 0;
    p.air = 0.2;
    p.y = Math.min(p.mt, p.y + dt * 7);
    if (p.y >= p.mt) {
      p.mt = 0;
      p.wj = 0.2;
    }
    return;
  }
  const y0 = p.y;
  p.y += p.vy * dt;
  if (p.vy <= 0) {
    const g2 = ground(p.x, p.z, y0);
    if (p.y < g2) p.y = g2;
  }
  if (p.y < 0) {
    p.y = 0;
    p.vy = 0;
  }
  p.fl = Math.max(0, (p.fl || 0) - dt * 2.4);
  p.x += p.kx * dt;
  p.z += p.kz * dt;
  const f = Math.exp(-dt * 3.2);
  p.kx *= f;
  p.kz *= f;
}
/* 登れる物を探す：木なら次の枝、家なら屋根 */
function climbable(p, run) {
  if (!NJ() || p.pc || p.out) return null;
  const cy = Math.cos(p.yaw),
    sy = Math.sin(p.yaw);
  let b = null,
    bs = 1e9;
  const S0 = new Set();
  for (const a of [-2.6, 0, 2.6]) for (const b of [-2.6, 0, 2.6]) for (const s of nearby(p.x + a, p.z + b)) if (s.tree || s.k === 'roof') S0.add(s);
  for (const s of S0) {
    if (s.tree) {
      const dx = s.x - p.x,
        dz = s.z - p.z,
        D = Math.hypot(dx, dz),
        gap = D - s.r,
        f = (dx * cy + dz * sy) / (D || 1);
      const up = p.y > 2;
      if (gap > (run ? 0.62 : up ? 5 : 2.6) || (!up && gap > 0.8 && f < 0.2) || p.y > s.y1 - 1.6) continue;
      let q = null;
      for (const u of W.perch)
        if (
          u.k === 'tree' &&
          Math.hypot(u.bx - s.x, u.bz - s.z) < s.r + 1.1 &&
          u.py > p.y + 1.2 &&
          (!q || u.py < q.py - 0.3 || (Math.abs(u.py - q.py) < 0.3 && Math.hypot(u.px - p.x, u.pz - p.z) < Math.hypot(q.px - p.x, q.pz - p.z)))
        )
          q = u;
      if (!q) {
        const y = s.y1;
        q = { px: s.x + 0.2, pz: s.z, py: y };
      }
      const sc = gap - f;
      if (sc < bs) {
        bs = sc;
        b = { t: s, px: q.px, pz: q.pz, py: q.py, k: 'tree' };
      }
    } else if (!run && s.k === 'roof' && p.x > s.x0 - 1.1 && p.x < s.x1 + 1.1 && p.z > s.z0 - 1.1 && p.z < s.z1 + 1.1) {
      const px = clamp(p.x, s.x0 + 0.9, s.x1 - 0.9),
        pz = clamp(p.z, s.z0 + 0.9, s.z1 - 0.9),
        t = surf(s, px, pz);
      if (t < p.y + 1.2) continue;
      const sc = 1 + t * 0.1;
      if (sc < bs) {
        bs = sc;
        b = { px, pz, py: t, k: 'roof' };
      }
    }
  }
  return b;
}
function climbMe(c) {
  const p = me;
  p.pc = { o: c, t: 0, ph: 0, x: p.x, z: p.z, me: 1 };
  p.jq = 0;
  setCov(null);
  play('jump', 0.5);
}
/* 相手の忍者が、木の枝や屋根へ登る */
function climbBot(p, dt) {
  const c = p.pc,
    t = c.o;
  c.t += dt;
  p.vx = p.vz = 0;
  p.cl = 1;
  p.air = 0;
  p.vy = 0;
  p.c *= 0.8;
  p.sp = 6;
  if (c.me) {
    // 自分：幹を回りこみながら登り、枝の上に出る
    if (t.k === 'tree') {
      const S = t.t,
        a = Math.atan2(p.z - S.z, p.x - S.x),
        b = Math.atan2(t.pz - S.z, t.px - S.x);
      if (c.ph === 0) {
        const n = a + wrap(b - a) * Math.min(1, dt * 2.6),
          k = S.r + 0.52;
        p.x += (S.x + Math.cos(n) * k - p.x) * Math.min(1, dt * 12);
        p.z += (S.z + Math.sin(n) * k - p.z) * Math.min(1, dt * 12);
        p.y += 7.4 * dt;
        p.mv = n + Math.PI;
        p.yaw += wrap(n + Math.PI - p.yaw) * Math.min(1, dt * 7);
        p.pitch += (0.55 - p.pitch) * Math.min(1, dt * 6);
      }
    } else if (c.ph === 0) {
      p.y += 7 * dt;
      p.pitch += (0.35 - p.pitch) * Math.min(1, dt * 6);
    }
    p.step += dt * 7;
    if (p.step > 1) {
      p.step = 0;
      play('step', 0.5);
    }
    if (c.ph === 0 && p.y >= t.py + 0.1) {
      c.ph = 1;
      c.t = 0;
      c.sx = p.x;
      c.sz = p.z;
    } else if (c.ph === 1) {
      const k = Math.min(1, c.t / 0.32);
      p.cl = 0;
      p.x = c.sx + (t.px - c.sx) * k;
      p.z = c.sz + (t.pz - c.sz) * k;
      p.y = t.py + 0.1 + Math.sin(k * 3.14) * 0.5;
      if (t.k === 'tree') p.yaw += wrap(Math.atan2(t.pz - t.t.z, t.px - t.t.x) - p.yaw) * Math.min(1, dt * 9);
      p.pitch += (-0.12 - p.pitch) * Math.min(1, dt * 9);
      if (k >= 1) {
        p.y = t.py;
        p.pc = null;
        p.air = 0;
        p.sta = 1.7;
        p.sp = 0;
        play('step', 0.7);
      }
    }
    return;
  }
  if (c.ph === 0) {
    p.x += (c.x - p.x) * Math.min(1, dt * 10);
    p.z += (c.z - p.z) * Math.min(1, dt * 10);
    p.y += 6.4 * dt;
    p.mv = p.yaw = Math.atan2(t.pz - c.z, t.px - c.x);
    if (p.y >= t.py + 0.15) {
      c.ph = 1;
      c.t = 0;
      c.sx = p.x;
      c.sz = p.z;
    }
  } else {
    const k = Math.min(1, c.t / 0.38);
    p.cl = 0;
    p.air = 1;
    p.x = c.sx + (t.px - c.sx) * k;
    p.z = c.sz + (t.pz - c.sz) * k;
    p.y = t.py + 0.15 + Math.sin(k * 3.14) * 0.6;
    if (k >= 1) {
      p.y = t.py;
      p.pc = null;
      p.st = 'perch';
      p.tm = R(5, 11);
      p.air = 0;
      p.spot = null;
    }
  }
}
function leap(p) {
  if (p.st !== 'perch') return;
  p.st = 'run';
  p.spot = null;
  p.vy = 5;
  p.air = 0.1;
  const a = p.yaw + R(-0.8, 0.8);
  p.kx = Math.cos(a) * 5;
  p.kz = Math.sin(a) * 5;
}
function stepP(p, dt) {
  if (p.dummy || p.gone) {
    p.ot = (p.ot || 0) + dt;
    p.sp = 0;
    return;
  }
  if (MD()) tickP(p, dt);
  p.cool -= dt;
  if (p.rl) {
    p.rl -= dt;
    if (p.rl <= 0) {
      p.rl = 0;
      p.ammo = 180;
    }
  }
  if (p.out) {
    p.ot += dt;
    p.ct = 0;
    p.lt = 0;
    if (p.gone) return;
    if (MD()) {
      p.sp = 0;
      const f = p.fly;
      if (f) {
        p.x += f.vx * dt;
        p.z += f.vz * dt;
        p.y += f.vy * dt;
        f.vy -= dt * 4;
        p.spin = (p.spin || 0) + f.sp * dt;
        if (p.ot > 2.1 && !f.st) {
          f.st = 1;
          G.star = { x: p.x, y: p.y, z: p.z, t: 0 };
          play('kira', 0.5, p);
        }
        p.gone = p.ot > 2.15;
      } else p.gone = p.ot > 3.2;
      return;
    }
    const s = Math.sign(p.z) || 1,
      ex = p.x,
      ez = s * (FZ + 0.2);
    let vx = 0,
      vz = 0;
    if (p.ot > 0.5) {
      vz = s * 3;
      vx = 0;
    }
    const ox = p.x,
      oz = p.z;
    p.x += vx * dt;
    p.z += vz * dt;
    const h = pushOut(p, 0.38);
    if (h) p.x += (p.x >= h.x ? 1 : -1) * 1.4 * dt;
    p.sp = Math.hypot(vx, vz);
    if (p.sp) p.mv = Math.atan2(p.z - oz, p.x - ox);
    p.yaw = p.mv || p.yaw;
    p.c *= 0.9;
    if (Math.abs(p.z) > FZ + 0.6) {
      p.sp = 0;
    }
    return;
  }
  if (p.pc && !p.out) {
    p.pc.v ? vaultStep(p, dt) : climbBot(p, dt);
    return;
  }
  if (NJ() && !p.out && !p.cov && G.phase === 'play' && p.go > 0.55 && p.air < 0.12) {
    const q = vaultAt(p, p.gd, 0.62);
    if (q && (!p.bot || p.rt?.[p.ri]?.v || p.stuck > 0.12)) {
      vault(p, q);
      return;
    }
  }
  if (p === me && !G.watch && NJ() && !p.out && !p.cov && G.phase === 'play' && p.go > 0.55 && p.sp > 1) {
    const c = climbable(p, true);
    if (c && Math.cos(Math.atan2(c.t.z - p.z, c.t.x - p.x) - p.gd) > 0.2) {
      climbMe(c);
      return;
    }
  }
  const frozen = G.phase !== 'play';
  const [tx, tz, go] = frozen ? [p.x, p.z, 0] : p.bot ? bot(p, dt) : human(p, dt);
  p.go = go;
  p.gd = Math.atan2(tz - p.z, tx - p.x);
  p.c += (p.ct - p.c) * Math.min(1, dt * 14);
  p.lean += (p.lt - p.lean) * Math.min(1, dt * 14);
  const dx = tx - p.x,
    dz = tz - p.z,
    D = Math.hypot(dx, dz) || 1,
    mxs = ((p.bot ? 8.2 : 9) - Math.min(1, p.c) * 3.8) * go * (MD() ? p.m.speed * (p.wkT > 0 ? p.wk.speed || 1 : 1) * (p.wp ? 1 : 1.08) : 1),
    k = Math.min(1, dt * 15),
    near1 = (p.bot && p.st !== 'run') || ((p.bot || p.cov) && p.last) ? Math.min(1, D / 0.3 + 0.12) : 1;
  let wx = (dx / D) * mxs * near1,
    wz = (dz / D) * mxs * near1;
  p.vx += (wx - p.vx) * k;
  p.vz += (wz - p.vz) * k;
  const ox = p.x,
    oz = p.z;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  if (p.psT > 0) {
    p.x = clamp(p.x, -FX, FX);
    p.z = clamp(p.z, -FZ + 0.6, FZ - 0.6);
    if (NJ()) vert(p, dt, 0, 0, 0, null);
  } else if (NJ()) {
    const h = push(p, 0.34 * Math.min(1, sz(p)));
    vert(p, dt, dx / D, dz / D, go, h);
  } else push(p, 0.34 * Math.min(1, sz(p)));
  for (const o of P)
    if (o !== p && !o.out && Math.abs((o.y || 0) - (p.y || 0)) < 1.4) {
      const ax = p.x - o.x,
        az = p.z - o.z,
        d = Math.hypot(ax, az);
      if (d < 0.55 && d > 0) {
        p.x += (ax / d) * (0.55 - d) * 0.5;
        p.z += (az / d) * (0.55 - d) * 0.5;
      }
    }
  const rx = (p.x - ox) / dt,
    rz = (p.z - oz) / dt,
    rs = Math.hypot(rx, rz);
  p.sp += (rs - p.sp) * Math.min(1, dt * 12);
  if (rs > 0.4) p.mv = Math.atan2(rz, rx);
  if (go && rs < 0.6) p.stuck += dt;
  else p.stuck = Math.max(0, p.stuck - dt);
  p.step += (p.air > 0.1 ? 0 : rs + (p.cl ? 6 : 0)) * dt;
  if (p.step > 1.05) {
    p.step = 0;
    if (rs > 2.2) W.scuff(p.x + R(-0.15, 0.15), p.z + R(-0.15, 0.15));
    play('step', p === me && !G.watch ? 0.35 : 0.3, p === me && !G.watch ? null : p);
  }
}
const pushOut = (p, r) => {
  const z = p.z,
    x = p.x,
    h = push(p, r);
  if (Math.abs(z) > FZ - 0.5) {
    p.z = z;
    p.x = x;
  }
  return h;
};

/* ---------- 進行 ---------- */
function begin(lv, watch, mine) {
  G.tut = 0;
  document.body.classList.remove('tut');
  G.mine = !!mine;
  document.body.classList.toggle('mine', !!mine);
  G.lv = lv;
  G.watch = watch;
  G.score = [0, 0];
  G.round = 0;
  P.forEach((p) => (p.k = 0));
  P[0].name = mine ? 'あなたのAI' : watch ? 'リク' : 'あなた';
  document.body.classList.toggle('watch', watch);
  $('menu').className = '';
  document.body.classList.add('play');
  point();
}
function point() {
  setCov(null);
  G.phase = 'count';
  G.pt = 0;
  G.clock = 0;
  G.quiet = 0;
  G.LIMIT = STAGE >= 2 ? 999 : STAGE ? 180 : 100;
  document.body.classList.toggle('md', STAGE >= 2);
  document.body.classList.toggle('nj', STAGE === 3);
  REF[0].z = STAGE ? -13 : -16.1;
  REF[1].z = STAGE ? 12.6 : 16.2;
  G.last = 9;
  P.forEach((p) => (p.dummy = false));
  G.round++;
  G.spirit = 0;
  if (STAGE < 2) teams();
  P.forEach(place);
  if (STAGE >= 2) startMD();
  bodies.forEach((b) => b?.clean());
  balls.forEach((b) => (b.on = false));
  setCr(false);
  trig = false;
  $('big').className = '';
  document.body.classList.toggle('spec', G.watch);
  view = null;
  if (G.watch) nextView();
  pips();
  $('x').style.display = G.watch ? 'none' : '';
}
function sim(dt) {
  if (G.hold) return; // dt=1/60
  G.t += dt;
  G.pt = (G.pt || 0) + dt;
  if (G.phase === 'count') {
    const s = Math.ceil(3.2 - G.pt * 1.6);
    if (s !== G.last && s > 0) {
      G.last = s;
      $('big').textContent = s;
      $('big').className = 'on num';
      play('beep', 0.5);
    }
    if (G.pt > 2) {
      G.phase = 'play';
      G.clock = 0;
      $('big').textContent = '行け！';
      play('horn', 0.8);
      G.cheer = 1;
      setTimeout(() => {
        if (G.phase === 'play' && $('big').textContent === '行け！') $('big').className = '';
      }, 700);
    }
  }
  if (G.prac) {
    for (const p of P) stepP(p, dt);
    stepBalls(dt / 2);
    stepBalls(dt / 2);
    pracTick(dt);
    return;
  }
  if (G.phase === 'play' && MD()) {
    G.clock += dt;
    G.quiet += dt;
    simMD(dt);
  } else if (G.phase === 'play') {
    G.clock += dt;
    G.quiet += dt;
    if (G.clock >= G.LIMIT) {
      const a = [0, 1].map((s) => P.filter((p) => p.s === s && !p.out).length);
      endPoint(a[0] === a[1] ? -1 : a[0] > a[1] ? 0 : 1, '時間切れ');
    }
    for (const p of P)
      if (!p.out && prog(p.s, p.x) > FX - 1.2 && Math.abs(p.z) < 2.6) {
        endPoint(p.s, `${p.name}が敵陣に到達`);
        break;
      }
  }
  if (G.phase === 'point' && G.pt > 2.3) {
    if (G.fin) result();
    else point();
  }
  if (G.phase !== 'menu' && G.phase !== 'load') {
    const sl = MD() && G.slT > 0;
    for (const p of P) stepP(p, sl && p !== G.slO ? dt * 0.35 : dt);
    stepBalls(dt / 2);
    stepBalls(dt / 2);
  }
  G.cheer = Math.max(0, G.cheer - dt * 0.42);
  G.spirit = Math.max(0, G.spirit - dt * 0.1);
}
function result() {
  if (STAGE >= 2) {
    resultMD();
    return;
  }
  $('go').textContent = 'もう一回';
  G.phase = 'menu';
  setCov(null);
  document.exitPointerLock?.();
  document.body.classList.remove('play', 'spec');
  $('big').className = '';
  const w = G.score[0] > G.score[1];
  $('ttl').innerHTML = w ? '<span class="t0">藍</span>、勝った！' : '<span class="t1">緋</span>に負けた';
  const b = P.filter((p) => p.k)
    .sort((a, b) => b.k - a.k)
    .slice(0, 3);
  $('sub').innerHTML = `${G.score[0]} − ${G.score[1]}<br>` + b.map((p) => `<b class="t${p.s}">${p.name}</b> ${p.k}人アウトにした`).join('<br>');
  $('menu').className = 'on';
  $('shr').hidden = false;
  mkShare();
}

/* ---------- 改造バトル ---------- */
const loot = [],
  mons = [],
  BASE = { jump: 1, hp: 1, speed: 1, size: 1, rate: 1, multi: 0, homing: 0, bounce: 0, big: 0, punch: 0, pet: 0, petpow: 0, regen: 0, bullet: '' },
  ACT = Object.keys(PARTS).filter((k) => PARTS[k][5] === 'a');
let mdG = null,
  Zc = { x: 0, z: 0, r: 999 };
const emoT = {},
  emoTex = (e) =>
    (emoT[e] ??= (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      g.font = '200px "Apple Color Emoji","Noto Color Emoji",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(e, 128, 140);
      return tex(c);
    })());
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// 本体の改造と、拾った改造を合わせて今の強さを出す
function calc(p) {
  const m = { ...BASE };
  const add = (k, v) => {
    const d = PARTS[k];
    if (!d || d[5] !== 'p') return;
    if (k === 'jump' || k === 'hp' || k === 'speed' || k === 'size' || k === 'rate') m[k] *= v;
    else m[k] += v;
  };
  const mine = NJ() && p === me && !G.watch,
    on = !mine || p.castT > 0;
  if (on) for (const k in p.mod?.parts || {}) add(k, p.mod.parts[k]);
  if (mine) m.punch = Math.max(m.punch, 1.9);
  else if (NJ()) m.punch = Math.max(m.punch, 1.7);
  for (const c of p.chips || []) for (const k in c.parts) add(k, c.parts[k]);
  m.hp = clamp(m.hp, 0.5, 2.5);
  m.jump = clamp(m.jump, 0.7, 1.7);
  m.speed = clamp(m.speed, 0.45, 2);
  m.size = clamp(m.size, 0.35, 2);
  m.rate = clamp(m.rate, 0.4, 3);
  m.multi = Math.min(5, m.multi);
  m.homing = Math.min(1, m.homing);
  m.bullet = p.mod?.bullet || '';
  p.m = m;
  p.act = ACT.filter((k) => p.mod?.parts[k]).map((k) => [k, p.mod.parts[k]]);
}
function cut(t, e) {
  const c = $('cut');
  c.innerHTML = '';
  const a = document.createElement('span'),
    b = document.createElement('b');
  b.textContent = t + '！';
  c.append(b);
  c.className = '';
  void c.offsetWidth;
  c.className = 'on';
  play('don', 0.8);
  G.shk = 0.5;
  clearTimeout(c.tm);
  c.tm = setTimeout(() => (c.className = ''), 1500);
}
const modIcon = (m) =>
  m.parts.pet
    ? m.pet
    : m.bullet ||
      {
        shield: '🛡️',
        ghost: '👻',
        slow: '⏳',
        size: m.parts.size < 1 ? '🐜' : '🗿',
        punch: '👊',
        speed: '💨',
        prop: '🥫',
        fake: '😵',
        multi: '🎆',
        hp: '🪨',
        jump: '🐇',
      }[Object.keys(m.parts)[0]] ||
      '✨';
const HOW = {
  pet: (v) => `${v}匹が敵を追う`,
  speed: (v) => (v > 1 ? '足が速い' : '足が遅い'),
  size: (v) => (v < 1 ? '小さくて当たりにくい' : '体が大きい'),
  rate: (v) => (v > 1 ? '連続で投げる' : '投げるのが遅い'),
  multi: (v) => `${v + 1}個ずつ投げる`,
  homing: () => '投げた物が追いかける',
  bounce: () => '投げた物が跳ねる',
  big: () => '投げる物が大きい',
  punch: () => 'げんこつが強い',
  shield: () => '攻撃をはじく',
  ghost: () => '敵から見えない',
  pass: () => '壁を通り抜ける',
  slow: () => '敵がのろくなる',
  radar: () => '敵の場所が見える',
  fake: () => '死んだふり',
  prop: () => '物に化ける',
  cool: () => '霧でも平気',
  blink: () => '瞬間移動',
  hp: (v) => (v > 1 ? '頑丈になる' : 'もろくなる'),
  jump: () => '高く跳ぶ',
  regen: () => '忍具が増える',
};
const how = (m) =>
  Object.entries(m?.parts || {})
    .filter(([k]) => HOW[k])
    .map(([k, v]) => HOW[k](v));
const CAST = 15,
  CD = 9;
function castMe() {
  const p = me;
  if (p.out || G.watch || G.phase !== 'play') return;
  if (G.modBusy) {
    note('印を結んでいます。できたらすぐ出ます');
    return;
  }
  if (!how(p.mod).length) {
    openMod();
    return;
  }
  if (p.castT > 0) return;
  if (p.cd > 0) {
    p.cq = !p.cq;
    note(p.cq ? `あと${Math.ceil(p.cd)}秒で出ます` : '取り消した');
    play('tick', 0.4);
    return;
  }
  p.cq = false;
  if (['multi', 'homing', 'bounce', 'big', 'rate', 'regen'].some((k) => p.mod.parts[k]) && !p.wp && !p.mod.parts.punch) {
    if (p.w2) {
      p.wp = p.w2;
      p.ammo = p.am2;
      p.w2 = null;
    } else {
      p.wp = 'pistol';
      p.ammo = 20;
    }
  }
  const f = p.hp / maxHp(p);
  p.castT = p.castM = Object.keys(p.mod.parts).every((k) => k === 'blink')
    ? 2
    : Object.keys(p.mod.parts).every((k) => PARTS[k][5] === 'a' && k !== 'radar')
      ? 9
      : CAST;
  calc(p);
  p.hp = f * maxHp(p);
  G.slO = p;
  p.cd = 0;
  if (p.act.length) useMD(p);
  else cut(p.mod.name);
  p.cd = 0;
  for (const k of ['shT', 'ghT', 'psT', 'fkT', 'prT', 'lvT']) if (p[k] > 0) p[k] = Math.max(p[k], 9);
  if (p.mod.parts.slow) G.slT = 9;
  if (p.mod.parts.radar) G.radT = CAST;
  for (let i = 0; i < p.m.pet; i++) {
    spawnMon(p, i);
    puff(V.set(mons.at(-1).x, 1.2, mons.at(-1).z).clone(), PC[6], 22, 2);
  }
  if (p.mod.parts.punch && p.wp) {
    p.kw = p.wp;
    p.ka = p.ammo;
    p.wp = null;
  }
  $('jz').innerHTML = '';
  for (const t of how(p.mod).slice(0, 3)) {
    const d = document.createElement('span');
    d.textContent = t;
    $('jz').append(d);
  }
  G.shk = 0.5;
  if (G.tut) G.tm = true;
}
function castEnd() {
  const p = me,
    f = p.hp / maxHp(p);
  p.castT = 0;
  calc(p);
  p.hp = f * maxHp(p);
  p.cd = G.tut ? 2 : CD;
  for (let i = mons.length; i--;)
    if (mons[i].o === p) {
      puff(V.set(mons[i].x, 1, mons[i].z).clone(), PC[6], 20, 1.8);
      mons.splice(i, 1);
    }
  if (p.kw && !p.wp) {
    p.wp = p.kw;
    p.ammo = p.ka;
  }
  p.kw = null;
  $('jz').innerHTML = '';
}
function setMod(p, mod) {
  const f = (p.hp ?? 100) / maxHp(p);
  p.mod = mod;
  p.cd = 0;
  calc(p);
  p.hp = f * maxHp(p);
  for (let i = mons.length; i--;) if (mons[i].o === p) mons.splice(i, 1);
  if (NJ() && p === me && !G.watch) {
    p.castT = 0;
    p.kw = null;
    $('jz').innerHTML = '';
    p.cq = false;
    if (G.phase === 'play') {
      const b = G.modBusy;
      G.modBusy = false;
      castMe();
      G.modBusy = b;
    }
  } else for (let i = 0; i < p.m.pet; i++) spawnMon(p, i);
}
function spawnMon(p, i) {
  const w = p.m.petpow,
    a = i * 2.1 + 1;
  const q0 = { x: p.x + Math.cos(a) * 1.4, z: p.z + Math.sin(a) * 1.4, y: 0 };
  push(q0, 0.45);
  if (!free(q0.x, q0.z, 0.3)) {
    q0.x = p.x;
    q0.z = p.z;
  }
  mons.push({
    o: p,
    s: p.s,
    x: q0.x,
    z: q0.z,
    h: NJ() ? 2.2 + w * 0.9 : 1.1 + w * 0.55,
    spd: (NJ() ? 4.6 : 5.4) + w * 0.6,
    hp: NJ() ? 3 + Math.round(w) : 2 + Math.round(w * 2),
    em: p.mod.pet || '👾',
    lk: p.mod.look || lookOf(p.mod.pet || '👾'),
    t: R(0.5),
    ph: R(6),
    stuck: 0,
  });
}
function clearMD() {
  loot.length = 0;
  mons.length = 0;
  if (mdG) {
    mdG.root.removeFromParent();
    mdG = null;
  }
  falls.length = 0;
  G.gave = 0;
  G.pm = 100;
  G.bang = null;
  G.rev = 0;
  G.hold = false;
  G.pw = 40;
  G.pin = false;
  G.gagT = 0;
  G.star = null;
  G.slT = G.radT = 0;
  P.forEach((p) => {
    p.m = null;
    p.mod = null;
    p.chips = [];
    p.shT = p.ghT = p.psT = p.fkT = p.prT = p.lvT = p.wkT = 0;
  });
}
function teams() {
  bodies.forEach((b) => (b.nj = false));
  clearMD();
  P.forEach((p) => {
    p.y = 0;
    p.vy = 0;
    p.pc = null;
    p.cl = 0;
    p.air = 0;
  });
  P.forEach((p, i) => {
    p.s = i < 5 ? 0 : 1;
    p.wp = 'std';
    if (p.al) p.al.visible = true;
    bodies[i].root.scale.setScalar(1);
    if (bodies[i].gun) bodies[i].gun.visible = true;
  });
}
function startMD() {
  clearMD();
  G.modBusy = false;
  me.cq = false;
  snap2 = true;
  tpD = 1;
  G.ff = [];
  me.castT = 0;
  $('jz').innerHTML = '';
  G.md0 = G.pend || null;
  Zc = NJ() ? { x: R(-10, 10), z: R(-8, 10), r: 66 } : { x: R(-22, 22), z: R(-14, 14), r: 150 };
  const pt = (n, min, ok) => {
    const L = [];
    let g = 0;
    while (L.length < n && g++ < n * 90) {
      const q = pick(SP);
      if (ok && !ok(q)) continue;
      if (L.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < min)) continue;
      L.push(q);
    }
    while (L.length < n)
      L.push(
        [...Array(60)]
          .map(() => pick(SP))
          .filter((q) => !ok || ok(q))
          .map((q) => [Math.min(...L.map((o) => Math.hypot(o.x - q.x, o.z - q.z))), q])
          .sort((a, b) => b[0] - a[0])[0]?.[1] || pick(SP),
      );
    return L;
  };
  const st = NJ()
    ? pt(10, 20, (q) => {
        const d = Math.hypot(q.x - Zc.x, q.z - Zc.z);
        return d > 18 && d < 52;
      })
    : pt(10, 38, (q) => Math.abs(q.x) < 100 && Math.abs(q.z) < 72);
  const sty = [...(NJ() ? NSTYLE : STYLE)].sort(() => Math.random() - 0.5);
  P.forEach((p, i) => {
    p.hp = 100;
    p.hurtT = -9;
    p.up = null;
    p.y = 0;
    p.vy = 0;
    p.gave = 0;
    p.s = i;
    p.x = st[i].x;
    p.z = st[i].z;
    p.yaw = p.mv = Math.atan2(Zc.z - p.z, Zc.x - p.x);
    p.wp = null;
    p.ammo = 0;
    p.w2 = null;
    p.am2 = 0;
    p.prey = null;
    p.dv = 0;
    p.kw = null;
    p.chips = [];
    p.mod = null;
    p.wk = {};
    p.rank = 0;
    p.goal = null;
    p.hot = 0;
    setMod(
      p,
      p === me && (!G.watch || G.mine)
        ? G.md0 || fit({ name: JA('改造なし', '術なし'), parts: [] })
        : fit(sty[(i - 1 + sty.length) % sty.length], G.lv === 'easy' ? 45 : G.lv === 'mid' ? 75 : 100),
    );
    if (p.al) p.al.visible = false;
  });
  // 武器は離れた所にしかない。ただし、走れば数秒から10秒ほどの所に、自分がいちばん近い1つがある
  const put = (q, w) => loot.push({ k: 'w', w, am: WP[w].ammo, x: q.x - q.fx * 0.3, z: q.z - q.fz * 0.3 }),
    W0 = ['pistol', 'auto', 'pistol', 'shot', 'pistol', 'auto', 'pistol', 'shot', 'pistol', 'snipe'];
  if (NJ())
    P.forEach((p, i) => {
      const L = SP.filter((q) => {
          const d = Math.hypot(q.x - p.x, q.z - p.z);
          return d > 6 && d < 13 && !blocked(p.x, 1.5, p.z, q.x, 1, q.z);
        }),
        M = L.length
          ? L
          : SP.filter((q) => {
              const d = Math.hypot(q.x - p.x, q.z - p.z);
              return d > 5 && d < 17;
            });
      if (M.length) put(pick(M), W0[i]);
    });
  else
    P.forEach((p, i) => {
      const L = SP.filter((q) => {
          const d = Math.hypot(q.x - p.x, q.z - p.z);
          return d > 36 && d < 62 && P.every((o) => o === p || Math.hypot(o.x - q.x, o.z - q.z) > d + 9);
        }),
        M = L.length
          ? L
          : SP.filter((q) => {
              const d = Math.hypot(q.x - p.x, q.z - p.z);
              return d > 28 && d < 48;
            });
      if (M.length) put(pick(M), W0[i]);
    });
  pt(
    NJ() ? 18 : 9,
    NJ() ? 11 : 24,
    (q) => P.every((p) => Math.hypot(p.x - q.x, p.z - q.z) > (NJ() ? 12 : 34)) && (!NJ() || Math.hypot(q.x - Zc.x, q.z - Zc.z) < 48),
  ).forEach((q, i) => put(q, (NJ() ? ['auto', 'shot', 'pistol', 'snipe', 'auto', 'shot'] : ['auto', 'shot', 'snipe'])[i % (NJ() ? 6 : 3)]));
  pt(NJ() ? 7 : 30, 9, (q) => !NJ() || Math.hypot(q.x - Zc.x, q.z - Zc.z) < 42).forEach((q) =>
    loot.push({ k: 'c', c: NJ() ? NCHIP(chip()) : chip(), x: q.x, z: q.z }),
  );
  if (NJ())
    for (let i = 6; i < 10; i++) {
      const p = P[i];
      p.out = p.gone = true;
      for (let k = mons.length; k--;) if (mons[k].o === p) mons.splice(k, 1);
    }
  G.foeT = 0;
  pips();
  if (NJ()) {
    pt(9, 13, (q) => Math.hypot(q.x - Zc.x, q.z - Zc.z) < 56).forEach((q) => loot.push({ k: 'f', x: q.x, z: q.z }));
    for (const b of W.barrels) {
      b.gone = false;
      b.y0 = 0;
      b.y1 = b.h0;
      b.g.visible = true;
    }
  }
  buildMD();
  hudMod();
  if (!NJ() && me.mod && Object.keys(me.mod.parts).length)
    setTimeout(() => {
      if (MD() && !me.out) cut(me.mod.name);
    }, 900);
  $('card').className = '';
  G.modCd = 0;
  $('mt').value = $('mt').value;
}
function buildMD() {
  const root = new T.Group();
  scene.add(root);
  const beam = (c) => {
    const m = new T.InstancedMesh(
      new T.CylinderGeometry(0.16, 0.3, 5, 10, 1, true).translate(0, 2.5, 0),
      new T.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: STAGE === 3 ? 0.16 : 0.2,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        fog: false,
      }),
      60,
    );
    m.frustumCulled = false;
    root.add(m);
    return m;
  };
  const cc = document.createElement('canvas');
  cc.width = 128;
  cc.height = 128;
  const g = cc.getContext('2d');
  g.fillStyle = '#16242a';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#3df0ff';
  g.fillRect(12, 12, 104, 58);
  g.fillStyle = '#0c1518';
  g.font = '400 40px "Dela Gothic One"';
  g.textAlign = 'center';
  g.fillText('改造', 64, 56);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = '#d8b04a';
    g.fillRect(16 + i * 14, 96, 8, 32);
  }
  const cart = new T.InstancedMesh(
    new T.BoxGeometry(0.42, 0.5, 0.1),
    new T.MeshStandardMaterial({ map: tex(cc), emissiveMap: tex(cc), emissive: 0xffffff, emissiveIntensity: 0.5 }),
    60,
  );
  cart.frustumCulled = false;
  root.add(cart);
  const guns = loot.length
    ? Array.from({ length: 44 }, () => {
        const q = new T.Group(),
          a = makeGun(gunGeo, 0);
        q.add(a);
        a.scale.setScalar(1.5);
        const t = ninjaTool();
        q.add(t);
        q.t = t;
        q.a = a;
        q.e = new T.Mesh(propGeo('senbei'), propMat);
        q.e.castShadow = true;
        q.e.scale.setScalar(0.95);
        q.e.rotation.x = 0.9;
        q.e.position.y = 0.25;
        q.add(q.e);
        q.visible = false;
        root.add(q);
        return q;
      })
    : [];
  const sh = P.map(() => {
    const m = new T.Mesh(
      new T.SphereGeometry(1.15, 20, 14),
      new T.MeshBasicMaterial({ color: 0x5fe0ff, transparent: true, opacity: 0.24, depthWrite: false, blending: T.AdditiveBlending }),
    );
    m.visible = false;
    root.add(m);
    return m;
  });
  const spr = Array.from({ length: 70 }, () => {
    const q = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false }));
    q.visible = false;
    root.add(q);
    return q;
  });
  const mon = new Map();
  const vc = new T.Mesh(new T.BoxGeometry(1, 1.85, 0.72).translate(0, 0.925, 0), new T.MeshStandardMaterial({ color: 0xa01818, roughness: 0.5 }));
  vc.visible = false;
  root.add(vc);
  mdG = {
    root,
    bw: beam(0xffd060),
    bc: beam(0x3df0ff),
    cart,
    guns,
    sh,
    spr,
    mon,
    vc,
    pj: {},
    fl: Array.from({ length: 6 }, () => {
      const q = new T.Mesh(propGeo('box'), propMat);
      q.castShadow = true;
      q.visible = false;
      root.add(q);
      return q;
    }),
  };
}
const bubC = {},
  bubTex = (t) =>
    (bubC[t] ??= (() => {
      const c = document.createElement('canvas'),
        g = c.getContext('2d'),
        F = '900 44px "Zen Kaku Gothic New",sans-serif';
      g.font = F;
      const w = Math.ceil(g.measureText(t).width) + 52;
      c.width = w;
      c.height = 92;
      g.font = F;
      g.fillStyle = '#fff';
      g.strokeStyle = '#111';
      g.lineWidth = 5;
      g.beginPath();
      g.roundRect(4, 4, w - 8, 66, 26);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(w / 2 - 13, 68);
      g.lineTo(w / 2, 90);
      g.lineTo(w / 2 + 13, 68);
      g.fill();
      g.stroke();
      g.fillRect(w / 2 - 13, 60, 26, 9);
      g.fillStyle = '#111';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, w / 2, 38);
      return { t: tex(c), w: w / 92 };
    })());
function drawMD(dt, playing) {
  if (!mdG) return;
  mdG.root.visible = playing;
  if (W.lava) {
    const u = W.lava.material.uniforms;
    u.t.value = G.t0;
    u.c.value.set(Zc.x, Zc.z);
    u.r.value = playing ? Zc.r : 999;
    u.n.value = playing ? zN(G.clock).r || 0.1 : 999;
    if (W.mist) {
      W.mist.visible = playing && Zc.r < 120;
      W.mist.position.set(Zc.x, 0, Zc.z);
      W.mist.scale.set(Math.max(0.1, Zc.r), 17, Math.max(0.1, Zc.r));
    }
  }
  if (!playing) return;
  let a = 0,
    b = 0,
    g = 0,
    f0 = 0;
  const t = G.t0;
  for (const l of loot) {
    const far = Math.hypot(l.x - cam.position.x, l.z - cam.position.z);
    M.makeTranslation(l.x, far < 5 ? -50 : l.y || 0, l.z);
    if (l.k === 'w') {
      mdG.bw.setMatrixAt(a++, M);
      if (far < 46 && g < mdG.guns.length) {
        const q = mdG.guns[g++];
        q.visible = true;
        q.position.set(l.x, (l.y || 0) + 0.75 + Math.sin(t * 2 + l.x) * 0.08, l.z);
        q.rotation.y = t * 1.2 + l.z;
        q.a.visible = !NJ();
        q.t.visible = NJ();
        if (NJ()) {
          q.t.visible = false;
          q.e.visible = true;
          q.e.geometry = propGeo(propKind(NICO[l.w]));
        } else q.e.visible = false;
        q.scale.z = NJ() ? 1 : WP[l.w].len;
      }
    } else if (l.k === 'f') {
      if (!mdG.fd) {
        mdG.fd = new T.InstancedMesh(propGeo('onigiri'), propMat, 60);
        mdG.fd.frustumCulled = false;
        mdG.root.add(mdG.fd);
      }
      if (f0 < 60) {
        M.compose(V.set(l.x, 0.75 + Math.sin(t * 2.4 + l.x) * 0.1, l.z), Q.setFromEuler(new T.Euler(0, t * 1.6 + l.x, 0)), V2.setScalar(0.85));
        mdG.fd.setMatrixAt(f0++, M);
      }
    } else {
      mdG.bc.setMatrixAt(b, M);
      M.compose(V.set(l.x, (l.y || 0) + 0.85 + Math.sin(t * 2.2 + l.z) * 0.08, l.z), Q.setFromEuler(new T.Euler(0, t * 1.4 + l.x, 0)), ONE);
      mdG.cart.setMatrixAt(b++, M);
    }
  }
  for (; g < mdG.guns.length; g++) mdG.guns[g].visible = false;
  if (mdG.fd) {
    mdG.fd.count = f0;
    mdG.fd.instanceMatrix.needsUpdate = true;
  }
  mdG.bw.count = a;
  mdG.bc.count = mdG.cart.count = b;
  for (const m of [mdG.bw, mdG.bc, mdG.cart]) m.instanceMatrix.needsUpdate = true;
  P.forEach((p, i) => {
    const m = mdG.sh[i],
      fp = p === me && !me.out && !G.watch && !NJ();
    m.visible = p.shT > 0 && !p.out && !fp;
    if (m.visible) {
      m.position.set(p.x, (p.y || 0) + 0.88 * sz(p), p.z);
      m.scale.setScalar(sz(p) * (1 + Math.sin(t * 12) * 0.03));
    }
    const bd = bodies[i];
    bd.root.scale.setScalar(sz(p));
    if (p === me && !G.watch && NJ()) {
      if (p.ghT > 0) bd.root.visible = bd.root.visible && Math.floor(G.t0 * 14) % 2 === 0;
    } else if (p.ghT > 0 || (p.prT > 0 && p.sp < 1 && p !== me)) bd.root.visible = false;
    bd.nj = NJ();
    if (bd.gun) bd.gun.visible = !!p.wp && !bd.nj;
  });
  for (const k in mdG.pj) mdG.pj[k].count = 0;
  for (const q of balls)
    if (q.on && q.em) {
      const k = propKind(q.em),
        I = (mdG.pj[k] ??= (() => {
          const m = new T.InstancedMesh(propGeo(k), propMat, NB);
          m.frustumCulled = false;
          m.count = 0;
          mdG.root.add(m);
          return m;
        })());
      if (I.count >= NB) continue;
      const dir = k === 'fish' || k === 'bird';
      if (dir) Q.setFromUnitVectors(Z, V.copy(q.v).normalize());
      else Q.setFromEuler(new T.Euler(q.l * (k === 'senbei' ? 2 : 13), q.l * (k === 'senbei' ? 30 : 9), 0));
      M.compose(q.p, Q, V2.setScalar(0.34 + q.rad * 1.6 + q.p.distanceTo(cam.position) * 0.012));
      I.setMatrixAt(I.count++, M);
    }
  for (const k in mdG.pj) mdG.pj[k].instanceMatrix.needsUpdate = true;
  G.ff = (G.ff || []).filter((f) => {
    const c = mdG.mon.get(f.n);
    if (!c) return false;
    f.t += dt;
    c.position.x += f.vx * dt;
    c.position.z += f.vz * dt;
    c.position.y += f.vy * dt;
    f.vy -= dt * 4;
    c.rotation.x += dt * 8;
    c.rotation.z += dt * 5;
    if (f.t > 1.9) {
      G.star = { x: c.position.x, y: c.position.y, z: c.position.z, t: 0 };
      play('kira', 0.4);
      return false;
    }
    return true;
  });
  for (const [q, c] of mdG.mon)
    if (!mons.includes(q) && !G.ff.some((f) => f.n === q)) {
      c.removeFromParent();
      mdG.mon.delete(q);
    }
  mdG.hb ??= Array.from({ length: 14 }, () => {
    const g = new T.Group(),
      a = new T.Mesh(new T.PlaneGeometry(1.5, 0.2), new T.MeshBasicMaterial({ color: 0x120d10, depthTest: false, fog: false, transparent: true })),
      b = new T.Mesh(
        new T.PlaneGeometry(1.42, 0.13).translate(0.71, 0, 0),
        new T.MeshBasicMaterial({ color: 0xff4a3a, depthTest: false, fog: false, transparent: true }),
      );
    a.renderOrder = 8;
    b.renderOrder = 9;
    b.position.set(-0.71, 0, 0.01);
    g.add(a, b);
    g.b = b;
    mdG.root.add(g);
    return g;
  });
  mdG.hb.forEach((g, i) => {
    const q = mons[i];
    g.visible = !!q && q.o !== me && Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < 26;
    if (!g.visible) return;
    q.mx ??= q.hp;
    g.position.set(q.x, q.h * 1.12 + 0.25, q.z);
    g.quaternion.copy(cam.quaternion);
    g.b.scale.x = Math.max(0.01, q.hp / q.mx);
  });
  for (const q of mons) {
    let c = mdG.mon.get(q);
    if (!c) {
      c = creature(q.lk || lookOf(q.em));
      mdG.root.add(c);
      mdG.mon.set(q, c);
    }
    const mvd = Math.hypot(q.x - (q.lx ?? q.x), q.z - (q.lz ?? q.z)) / Math.max(dt, 0.001);
    q.vs = (q.vs || 0) + (mvd - (q.vs || 0)) * Math.min(1, dt * 8);
    if (mvd > 0.4) {
      const y = Math.atan2(q.x - q.lx, q.z - q.lz);
      q.fy = (q.fy ?? y) + wrap(y - (q.fy ?? y)) * Math.min(1, dt * 7);
    }
    q.lx = q.x;
    q.lz = q.z;
    q.wt = (q.wt || q.ph) + dt * (1.5 + (q.vs * 2.6) / Math.max(1, q.h * 0.7));
    const s1 = Math.sin(q.wt);
    if (NJ() && q.h > 2 && (q.s0 || 0) * s1 < 0 && q.vs > 1) {
      const D = Math.hypot(q.x - cam.position.x, q.z - cam.position.z);
      if (D < 20) {
        G.shk = Math.max(G.shk || 0, 0.18 * (1 - D / 20));
        play('don', 0.4 * (1 - D / 20), q);
      }
    }
    q.s0 = s1;
    c.position.set(q.x, 0, q.z);
    c.scale.setScalar(q.h);
    c.rotation.y = q.fy || 0;
    c.step(q.wt, q.hit);
  }
  if (!mdG.bang) {
    mdG.bang = new T.Mesh(
      new T.SphereGeometry(1, 24, 16),
      new T.MeshBasicMaterial({ color: 0xffb050, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }),
    );
    mdG.root.add(mdG.bang);
  }
  {
    const b = G.bang,
      m = mdG.bang;
    m.visible = !!b;
    if (b) {
      b.t += dt;
      const k = Math.min(1, b.t / 1.15);
      m.position.set(b.x, b.y, b.z);
      m.scale.setScalar(0.5 + 8 * (1 - Math.pow(1 - k, 3)));
      m.material.opacity = (1 - k) * (1 - k) * 0.8;
      if (k >= 1) G.bang = null;
    }
  }
  way();
  if (NJ() && !G.watch) {
    const v = !me.pc && me.air < 0.05 ? vaultAt(me, me.yaw, 1.7) : null,
      c = v || (!me.pc && me.y >= 0 ? climbable(me) : null),
      b = $('jp');
    b.classList.toggle('up', !!c);
    b.firstChild.textContent = v ? '越える' : c ? '登る' : '跳ぶ';
    bag();
  }
  if (!G.watch) $('bm').classList.toggle('arm', G.t < bmT);
  $('bm').style.visibility = me.out || G.gave || safe() ? 'hidden' : '';
  if (!mdG.bb) {
    mdG.bb = P.map(() => {
      const q = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }));
      q.renderOrder = 9;
      q.center.set(0.5, 0);
      mdG.root.add(q);
      return q;
    });
    mdG.st = new T.Sprite(new T.SpriteMaterial({ map: emoTex('✨'), transparent: true, depthWrite: false, fog: false }));
    mdG.root.add(mdG.st);
  }
  P.forEach((p, i) => {
    const q = mdG.bb[i];
    p.bT = (p.bT || 0) - dt;
    const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z);
    q.visible = p.bT > 0 && !p.gone && d < 34 && d > 1.2 && !(p === me && !G.watch) && p.ghT <= 0;
    if (!q.visible) return;
    const t = bubTex(p.bt);
    if (q.material.map !== t.t) {
      q.material.map = t.t;
      q.material.needsUpdate = true;
    }
    q.position.set(p.x, top(p) + 0.35, p.z);
    const k = 0.052;
    q.scale.set(k * t.w, k, 1);
  });
  if (NJ()) {
    if (!mdG.au) {
      mdG.au = new T.Mesh(
        new T.RingGeometry(0.75, 1.15, 40).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({
          color: 0xffd60a,
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
          blending: T.AdditiveBlending,
          side: T.DoubleSide,
          fog: false,
        }),
      );
      mdG.root.add(mdG.au);
    }
    const w = me.castT > 0 && !me.out && !G.watch;
    mdG.au.visible = w;
    if (w) {
      mdG.au.position.set(me.x, (me.y || 0) + 0.07, me.z);
      mdG.au.scale.setScalar(1 + Math.sin(t * 8) * 0.12);
      if (R() < dt * 26)
        puffs.push({
          p: new T.Vector3(me.x + R(-0.5, 0.5), (me.y || 0) + R(0.1, 0.6), me.z + R(-0.5, 0.5)),
          v: new T.Vector3(R(-0.4, 0.4), R(3, 5.5), R(-0.4, 0.4)),
          l: 0.6,
          r: R(0.03, 0.07),
          c: PC[1],
        });
    }
    if (G.bang2) {
      const q = G.bang2;
      q.t += dt;
      mdG.b2 ??= (() => {
        const m = mdG.bang.clone();
        m.material = m.material.clone();
        mdG.root.add(m);
        return m;
      })();
      const k = Math.min(1, q.t / 0.6);
      mdG.b2.visible = k < 1;
      mdG.b2.position.set(q.x, q.y, q.z);
      mdG.b2.scale.setScalar(0.4 + 5 * (1 - (1 - k) ** 3));
      mdG.b2.material.opacity = (1 - k) * 0.8;
      if (k >= 1) G.bang2 = null;
    }
  }
  {
    const b = G.star,
      m = mdG.st;
    m.visible = !!b;
    if (b) {
      b.t += dt;
      m.position.set(b.x, b.y, b.z);
      m.scale.setScalar(Math.sin(Math.min(1, b.t / 0.7) * 3.14) * 9 + 0.01);
      if (b.t > 0.7) G.star = null;
    }
  }
  mdG.fl.forEach((q, i) => {
    const f = falls[i];
    q.visible = !!f;
    if (!f) return;
    q.geometry = propGeo(propKind(f.i));
    q.rotation.set(f.t * 3, f.t * 4, 0);
    const k = f.t / f.T;
    q.position.set(f.x, (f.o.y || 0) + 1 + (1 - k * k) * 9, f.z);
    q.scale.setScalar(f.dm ? 2.6 : 2);
  });
  if (G.mine) {
    $('hb').textContent = G.modBusy ? JA('作っています…', '印を結ぶ…') : VO.on ? '聞いています' : JA('お助け', '助太刀');
    $('hb').classList.toggle('pin', !!G.pin);
    $('hb').classList.toggle('wait', G.pw < 15);
    if (view === me && !me.out) $('who').textContent = G.pin ? 'ピンチ！ 助けて！' : `あなたのAI（${me.mod.name}）`;
  }
  const pv = P.find((p) => p.prT > 0 && p.sp < 1 && !p.out && p !== me);
  mdG.vc.visible = !!pv;
  if (pv) mdG.vc.position.set(pv.x, pv.y || 0, pv.z);
  const nx = zN(G.clock);
  $('ck').textContent = G.tut
    ? '練習'
    : safe()
      ? `${JA('武器さがし', '準備')} ${Math.ceil(SF() - G.clock)}`
      : Zc.r <= 0
        ? JA('マグマ', '呪いの霧')
        : nx.wait > 0
          ? `${JA('マグマまで', '霧')} ${Math.ceil(nx.wait)}`
          : JA('マグマ接近中', '霧が迫る');
  $('ck').classList.toggle('hot', !safe() && !(nx.wait > 0));
  KZ();
  const hp = G.watch ? view : me;
  if (hp) {
    const f = clamp(hp.hp / maxHp(hp), 0, 1);
    $('hpb').style.width = f * 100 + '%';
    $('hpb').className = f < 0.35 ? 'lo' : '';
    $('hpn').textContent = Math.ceil(hp.hp);
  }
  if (G.foeT > 0 && G.foe) {
    G.foeT -= dt;
    $('foe').style.opacity = clamp(G.foeT * 3, 0, 1);
    $('foeb').style.width = clamp(G.foe.hp / maxHp(G.foe), 0, 1) * 100 + '%';
    $('foen').textContent = G.foe.name;
  } else $('foe').style.opacity = 0;
  G.red = Math.max(0, (G.red || 0) - dt * 1.6);
  $('red').style.opacity = me.out || G.watch ? 0 : Math.max(G.red, me.hp < 35 ? 0.3 + Math.sin(G.t * 6) * 0.1 : 0);
  if (G.watch) return;
  $('am').textContent = me.wp ? me.ammo : '';
  $('wn').textContent = me.wp ? wn(me.wp) : me.m.punch > 0 ? '素手（殴れる）' : JA('武器なし', '忍具なし');
  if (NJ()) {
    const b = $('ab2'),
      w = me.castT > 0,
      has = how(me.mod).length > 0;
    b.style.display = me.out ? 'none' : '';
    b.className = 'tc ' + (w ? 'run' : G.modBusy ? 'mk' : me.cd > 0 ? 'wait' + (me.cq ? ' q' : '') : 'rdy');
    b.style.setProperty('--k', w ? me.castT / (me.castM || CAST) : me.cd > 0 ? 1 - me.cd / CD : 1);
    $('abt').textContent = w ? Math.ceil(me.castT) : G.modBusy ? '印' : me.cd > 0 ? Math.ceil(me.cd) : '術';
    $('jz').style.setProperty('--k', w ? me.castT / CAST : 0);
  } else {
  }
  const c = NJ() ? null : me.act?.[0];
  if (!NJ()) $('ab2').style.display = c && !me.out ? '' : 'none';
  if (c) ($('ab2').classList.toggle('wait', me.cd > 0), ($('abt').textContent = me.cd > 0 ? Math.ceil(me.cd) : label(c[0], c[1]).split(' ')[0]));
  $('fi').textContent = !me.wp && me.m.punch > 0 ? '殴る' : JA('撃つ', '投げる');
  const d = lavaD(me);
  $('burn').style.opacity = me.out ? 0 : d > 0 && !(me.lvT > 0) ? 0.7 : 0;
}
/* 忍具がない間は、一番近い物の向きと距離を画面に出す */
const wayV = new T.Vector3();
function way() {
  const e = $('way');
  if (G.watch || me.out || me.pc || G.phase !== 'play') {
    e.style.display = 'none';
    return;
  }
  if (NJ() && me.hp < 45) {
    let b = null,
      bd = 1e9;
    for (const l of [...loot.filter((l) => l.k === 'f'), W.spa]) {
      const D = Math.hypot(l.x - me.x, l.z - me.z);
      if (D < bd) {
        bd = D;
        b = l;
      }
    }
    if (b) {
      const a = wrap(Math.atan2(b.z - me.z, b.x - me.x) - me.yaw);
      e.className = 'heal';
      e.style.display = 'block';
      e.style.left = (Math.abs(a) < 0.4 ? 50 : a > 0 ? 68 : 26) + '%';
      e.style.top = '40%';
      e.textContent = (a < -0.4 ? '← ' : '') + '回復 ' + Math.round(bd) + 'm' + (a > 0.4 ? ' →' : '');
      return;
    }
  }
  if (me.wp) {
    const v = P.some((o) => o !== me && !o.out && o.kn);
    if (v || safe()) G.lost = G.t;
    if (!NJ() || !(G.t - (G.lost || 0) > 5)) {
      e.style.display = 'none';
      return;
    }
    let b = null,
      bd = 1e9;
    for (const o of P)
      if (o !== me && !o.out && !hiddenP(o)) {
        const D = Math.hypot(o.x - me.x, o.z - me.z);
        if (D < bd) {
          bd = D;
          b = o;
        }
      }
    if (!b) {
      e.style.display = 'none';
      return;
    }
    const a = wrap(Math.atan2(b.z - me.z, b.x - me.x) - me.yaw);
    e.className = 'foe';
    e.style.display = 'block';
    e.style.left = (Math.abs(a) < 0.4 ? 50 : a > 0 ? 70 : 22) + '%';
    e.style.top = '42%';
    e.textContent = Math.abs(a) < 0.4 ? '↑' : a > 0 ? '→' : '←';
    return;
  }
  e.className = '';
  let b = null,
    bd = 1e9;
  for (const l of loot)
    if (l.k === 'w') {
      const D = Math.hypot(l.x - me.x, l.z - me.z);
      if (D < bd) {
        bd = D;
        b = l;
      }
    }
  if (!b) {
    e.style.display = 'none';
    return;
  }
  const a = wrap(Math.atan2(b.z - me.z, b.x - me.x) - me.yaw);
  wayV.set(b.x, 1.5, b.z).project(cam);
  let x = 0.5,
    y = 0.4,
    t = '';
  if (Math.abs(a) < 1.2 && wayV.z < 1) {
    x = clamp(wayV.x * 0.5 + 0.5, 0.12, 0.88);
    y = clamp(0.5 - wayV.y * 0.5, 0.24, 0.6);
  }
  if (Math.abs(a) > 0.45) {
    x = a > 0 ? (NJ() ? 0.68 : 0.86) : NJ() ? 0.26 : 0.14;
    y = 0.42;
    t = a > 0 ? ' →' : '← ';
  }
  e.style.display = 'block';
  e.style.left = x * 100 + '%';
  e.style.top = y * 100 + '%';
  const n = `${Math.round(bd)}m`;
  e.textContent = a > 0 ? n + t : t + n;
}
const ZN = [
  [0, 78],
  [45, 78],
  [70, 46],
  [95, 46],
  [118, 28],
  [140, 28],
  [158, 14],
  [178, 14],
  [194, 0],
];
const zR = (t) => {
    if (!NJ()) return zoneR(t);
    for (let i = 1; i < ZN.length; i++)
      if (t < ZN[i][0]) {
        const [a, b] = ZN[i - 1],
          [c, d] = ZN[i];
        return b + ((d - b) * (t - a)) / (c - a);
      }
    return 0;
  },
  zN = (t) => {
    if (!NJ()) return zoneNext(t);
    for (let i = 1; i < ZN.length; i++) if (t < ZN[i][0] && ZN[i][1] < ZN[i - 1][1]) return { wait: Math.max(0, ZN[i - 1][0] - t), r: ZN[i][1] };
    return { wait: 0, r: 0 };
  };
const maxHp = (p) => 100 * (p.m ? p.m.hp : 1);
const SF = () => (NJ() ? 10 : 20),
  safe = () => MD() && G.clock < SF();
const KZ = () => {
  $('kz').classList.toggle('wait', G.modCd > 0);
  $('kz').textContent = VO.on
    ? '聞いています'
    : G.modBusy
      ? JA('改造中…', '印を結ぶ…')
      : G.modCd > 0
        ? `${JA('改造', '変える')} ${Math.ceil(G.modCd)}`
        : JA('改造', '術を変える');
};
const lavaD = (p) => Math.hypot(p.x - Zc.x, p.z - Zc.z) - Zc.r;
function mapMD(g) {
  const k = mapB.X(1) - mapB.X(0);
  g.save();
  g.fillStyle = NJ() ? 'rgba(150,50,210,.5)' : 'rgba(255,70,10,.5)';
  g.beginPath();
  g.rect(0, 0, mc.width, mc.height);
  if (Zc.r > 0) {
    g.moveTo(mapB.X(Zc.x) + Zc.r * k, mapB.Y(Zc.z));
    g.arc(mapB.X(Zc.x), mapB.Y(Zc.z), Zc.r * k, 0, Math.PI * 2);
  }
  g.fill('evenodd');
  const n = zN(G.clock);
  g.strokeStyle = '#fff';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(mapB.X(Zc.x), mapB.Y(Zc.z), Math.max(1, n.r * k), 0, 7);
  g.stroke();
  g.restore();
}
/* 1人ぶんの時間の進み */
function tickP(p, dt) {
  if (NJ() && p === me && p.castT > 0 && !G.watch) {
    p.castT -= dt;
    if (p.castT <= 0 || p.out) castEnd();
  }
  if (!p.out && p.hp < maxHp(p) && G.t - p.hurtT > (NJ() ? 4 : 6)) p.hp = Math.min(maxHp(p), p.hp + dt * (NJ() ? (p.bot ? 6 : 18) : 14));
  if (NJ() && !p.out && G.phase === 'play') {
    const S = W.spa;
    if (S && p.y < 1 && Math.hypot(p.x - S.x, p.z - S.z) < S.r - 0.2) {
      if (p.hp < maxHp(p)) {
        p.hp = Math.min(maxHp(p), p.hp + dt * 28);
        if (p === me && !G.watch && G.t > (G.spT || 0)) {
          G.spT = G.t + 1.2;
          play('tick', 0.3);
        }
      }
    }
    for (const d of W.drums)
      if ((p.y || 0) < 0.7 && p.vy <= 0 && Math.hypot(p.x - d.x, p.z - d.z) < 1.15 && (!p.bot || R() < 0.04)) {
        p.vy = 16.5;
        p.air = 0.2;
        p.jn = 1;
        p.y = Math.max(p.y, 0.36);
        play('don', 0.9, p === me ? null : p);
        puff(V.set(d.x, 0.5, d.z).clone(), PC[1], 10, 1.4);
      }
  }
  for (const k of ['shT', 'ghT', 'psT', 'fkT', 'prT', 'lvT', 'wkT']) if (p[k] > 0) p[k] -= dt;
  if (p.out || G.phase !== 'play') return;
  if (p.cd > 0) p.cd -= dt;
  if (p === me && p.cq && !(p.cd > 0) && !G.watch && NJ() && !(p.castT > 0)) castMe();
  if (p.m.regen && p.wp) {
    p.rg = (p.rg || 0) + dt * p.m.regen;
    if (p.rg > 1) {
      p.rg--;
      p.ammo = Math.min(WP[p.wp].ammo * 2, p.ammo + 1);
    }
  }
  if (p.wkT <= 0 && p.wk && p.wk.on) {
    p.wk = {};
    calc(p);
  }
  if (lavaD(p) > 0 && !(p.lvT > 0)) {
    p.hot += dt;
    if (p === me && !G.watch && G.t > (G.hw || 0)) {
      G.hw = G.t + 0.5;
      play('hit', 0.35);
      navigator.vibrate?.(20);
    }
    if (p.hot > 0.5) {
      p.hot = 0;
      hurt(p, null, 14);
      if (p.out) return;
    }
  } else p.hot = Math.max(0, p.hot - dt * 0.5);
  if (NJ() && p === me && !G.watch && p.wp && p.ammo <= 0 && p.w2) {
    p.wp = p.w2;
    p.ammo = p.am2;
    p.w2 = null;
    p.am2 = 0;
    play('reload', 0.5);
    note(`${wn(p.wp)}に持ち替えた`);
  }
  if (NJ() && p === me && !G.watch && !p.pc)
    for (const l of loot) {
      const D = Math.hypot(l.x - p.x, l.z - p.z);
      if (D > 3.6 || D < 0.2 || Math.abs((l.y || 0) - (p.y || 0)) > 2.4) continue;
      if (
        !(l.k === 'w' ? !p.wp || !p.w2 || p.wp === l.w || p.w2 === l.w : l.k === 'f' && p.hp < maxHp(p) - 1) ||
        blocked(p.x, (p.y || 0) + 1, p.z, l.x, (l.y || 0) + 0.9, l.z)
      )
        continue;
      const k = Math.min(1, (dt * 11) / D);
      l.x += (p.x - l.x) * k;
      l.z += (p.z - l.z) * k;
      l.y = (l.y || 0) + ((p.y || 0) - (l.y || 0)) * k;
    }
  if (p.wp && p.ammo <= 0) {
    if (p === me && !G.watch) note(JA('弾切れ。次の武器を探そう', '使い切った。次の忍具を探そう'));
    p.wp = null;
  }
  p.pk2 = (p.pk2 || 0) - dt;
  if (p.pk2 > 0) return;
  p.pk2 = 0.1;
  let near = null;
  for (let i = loot.length; i--;) {
    const l = loot[i];
    if (Math.hypot(l.x - p.x, l.z - p.z) > 1.35 || Math.abs((l.y || 0) - (p.y || 0)) > 1.9) continue;
    const mine = p === me && !G.watch;
    if (l.k === 'w') {
      if (NJ() && mine && p.wp && p.wp !== l.w && (!p.w2 || p.w2 === l.w)) {
        const same = p.w2 === l.w;
        p.w2 = l.w;
        p.am2 = same ? Math.min(WP[l.w].ammo * 2, p.am2 + l.am) : l.am;
        loot.splice(i, 1);
        play('reload', 0.5);
        note(same ? `${wn(l.w)}を足した` : `${wn(l.w)}も持った。${TR[l.w]}`);
      } else if (!p.wp || p.wp === l.w) {
        const same = p.wp === l.w;
        p.wp = l.w;
        p.ammo = same ? Math.min(WP[l.w].ammo * 2, p.ammo + l.am) : l.am;
        loot.splice(i, 1);
        if (mine) {
          play('reload', 0.5);
          note(same ? `${wn(l.w)}${JA('の弾を足した', 'を足した')}` : NJ() ? `${wn(l.w)}。${TR[l.w]}` : `${wn(l.w)}を拾った！`);
        }
      } else if (mine) near = l;
    } else if (l.k === 'f') {
      if (p.hp >= maxHp(p) - 1) continue;
      loot.splice(i, 1);
      p.hp = Math.min(maxHp(p), p.hp + 50);
      if (mine) {
        play('kira', 0.6);
        note('回復した');
        puff(V.set(p.x, (p.y || 0) + 1, p.z).clone(), PC[3], 16, 1.4);
      }
    } else if (p.bot) {
      loot.splice(i, 1);
      if (l.c.bad) {
        p.wk = { ...l.c.parts, on: 1 };
        p.wkT = 22;
      } else {
        p.chips.push(l.c);
        calc(p);
      }
    } else if (mine && G.card !== l) {
      G.card = l;
      G.cardT = 0;
      showCard();
    }
  }
  if (p === me && !G.watch) {
    G.swap = near;
    $('sw').style.display = near && !NJ() ? '' : 'none';
    if (near) $('sw').textContent = `${wn(near.w)}に持ち替え`;
    if (G.card && !G.cardT && Math.hypot(G.card.x - p.x, G.card.z - p.z) > 3) closeCard();
  }
}
const TR = { pistol: 'まっすぐ飛ぶ', auto: '連続で投げる', shot: '近くで強い', snipe: '一発が重い' };
/* 腰の忍具。押すと持ち替え、足元に別の忍具があれば拾って入れ替える */
function bag() {
  const b = $('w2'),
    n = G.swap && loot.includes(G.swap) ? G.swap : null,
    on = !me.out && !G.watch && (n || me.w2);
  b.style.display = on ? '' : 'none';
  if (!on) return;
  b.classList.toggle('get', !!n);
  b.innerHTML = n ? `<span><i>拾う</i>${wn(n.w)}</span>` : `<span><i>持ち替え</i>${wn(me.w2)}</span>`;
}
function useBag() {
  if (me.out || G.watch || G.phase !== 'play' || !NJ()) return;
  if (G.swap && loot.includes(G.swap)) {
    swapMD();
    return;
  }
  if (!me.w2) return;
  const w = me.wp,
    a = me.ammo;
  me.wp = me.w2;
  me.ammo = me.am2;
  me.w2 = w;
  me.am2 = w ? a : 0;
  me.cool = Math.max(me.cool, 0.12);
  play('reload', 0.5);
}
$('w2').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  useBag();
});
function swapMD() {
  const l = G.swap;
  if (!l || me.out || !loot.includes(l)) return;
  const o = { k: 'w', w: me.wp, am: me.ammo, x: l.x, z: l.z };
  me.wp = l.w;
  me.ammo = l.am;
  loot.splice(loot.indexOf(l), 1);
  if (o.w && o.am > 0) {
    o.x += 1.6 * Math.cos(me.yaw + Math.PI);
    o.z += 1.6 * Math.sin(me.yaw + Math.PI);
    if (!hitAt(o.x, 0.5, o.z)) loot.push(o);
  }
  play('reload', 0.5);
  G.swap = null;
  $('sw').style.display = 'none';
}
function dropMD(o) {
  const q0 = { x: o.x, z: o.z, y: 0 };
  push(q0, 0.45);
  if (NJ()) loot.push({ k: 'f', x: q0.x + 0.9, z: q0.z + 0.5 });
  if (o.wp && o.ammo > 0) loot.push({ k: 'w', w: o.wp, am: o.ammo, x: q0.x, z: q0.z });
  if (o.w2) {
    loot.push({ k: 'w', w: o.w2, am: o.am2, x: q0.x - 0.9, z: q0.z });
    o.w2 = null;
  }
  for (let i = mons.length; i--;) if (mons[i].o === o) mons.splice(i, 1);
  if (o === me && !G.watch) {
    closeCard();
    closeMod();
    $('burn').style.opacity = 0;
  }
}
/* 能力ボタン：持っている能力をまとめて使う */
function useMD(p) {
  if (p.out || !p.act?.length || p.cd > 0 || G.phase !== 'play') return false;
  let L = 0;
  for (const [k, v] of p.act) {
    L = Math.max(L, k === 'blink' ? 1 : v);
    if (k === 'shield') p.shT = v;
    else if (k === 'ghost') p.ghT = v;
    else if (k === 'pass') p.psT = v;
    else if (k === 'fake') p.fkT = v;
    else if (k === 'prop') p.prT = v;
    else if (k === 'cool') p.lvT = v;
    else if (k === 'slow') {
      G.slT = v;
      G.slO = p;
    } else if (k === 'radar') {
      if (p === me) G.radT = v;
    } else if (k === 'blink') {
      bl: for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 3.1])
        for (let d = v; d > 2; d -= 0.5) {
          const x = p.x + Math.cos(p.yaw + a) * d,
            z = p.z + Math.sin(p.yaw + a) * d;
          if (Math.abs(x) < FX && Math.abs(z) < FZ - 0.6 && !hitAt(x, 0.6, z) && !hitAt(x, 1.4, z)) {
            puff(V.set(p.x, 1, p.z).clone(), PC[2], 14, 1.4);
            p.x = x;
            p.z = z;
            p.rk = null;
            break bl;
          }
        }
    }
  }
  p.cd = 13 + L * 2;
  if (p === me && !G.watch) {
    setCov(null);
    cut(p.mod.name);
  } else play('tick', 0.5, p);
  return true;
}
function punchMD(p) {
  if (p.cool > 0 || safe()) return;
  if (NJ() && p === me && LCK && LCK.D < 4.5) p.yaw = Math.atan2(LCK.z - p.z, LCK.x - p.x);
  p.cool = 0.75;
  play('step', 0.8, p === me ? null : p);
  if (p === me) rec = 1;
  const bdy = bodies[p.id];
  if (bdy) bdy.rec = 1;
  let t = null,
    bd = p.m.punch + 0.4;
  for (const o of P) {
    if (o === p || o.out || o.shT > 0 || Math.abs((o.y || 0) - (p.y || 0)) > 1.8) continue;
    const D = Math.hypot(o.x - p.x, o.z - p.z);
    if (D < bd && Math.abs(wrap(Math.atan2(o.z - p.z, o.x - p.x) - p.yaw)) < 0.7 && !blocked(p.x, 1, p.z, o.x, 1, o.z)) {
      bd = D;
      t = o;
    }
  }
  if (t) hurt(t, p, 45, { punch: 1 });
  for (const n of mons)
    if (n.o !== p && Math.hypot(n.x - p.x, n.z - p.z) < p.m.punch + 0.6) {
      hitMon(n, 2.5, p);
    }
}
/* 相手の考え：武器がなければ探す、マグマから逃げる、近づいて殴る */
function chooseMD(p) {
  const foe = P.filter((o) => o !== p && !o.out && !hiddenP(o));
  let E = null,
    bt = G.t - 10;
  for (const o of foe) {
    const k = p.seen[o.id];
    if (k && k.t > bt) {
      bt = k.t;
      E = k;
    }
  }
  const rs = Math.max(4, zR(G.clock + 16) - 2);
  if (!E)
    E =
      foe.length && R() < (G.clock > 120 ? 0.6 : 0.2)
        ? foe.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b))
        : G.clock < 70
          ? pick(SP)
          : Zc;
  const L = [],
    dE = Math.hypot(E.x - p.x, E.z - p.z),
    out = Math.hypot(p.x - Zc.x, p.z - Zc.z) - rs;
  for (const q of SP) {
    const D = Math.hypot(q.x - p.x, q.z - p.z);
    if (D > 38 || D < 1) continue;
    const zq = Math.hypot(q.x - Zc.x, q.z - Zc.z);
    if (zq > rs && (out <= 0 || zq > rs + out - 6)) continue;
    const ex = E.x - q.x,
      ez = E.z - q.z,
      d = Math.hypot(ex, ez) || 1;
    if (d < 4 || (q.fx * ex + q.fz * ez) / d < 0.5) continue;
    L.push([(dE - d) * 0.5 - D * 0.14 - Math.max(0, zq - rs) * 1.5 + R(5), q]);
  }
  L.sort((a, b) => b[0] - a[0]);
  return L.length ? L[(Math.random() * Math.min(3, L.length)) | 0][1] : null;
}
// 高い所にいる相手は、まず近い端から降りる
function down(p) {
  if (!NJ() || !(p.y > 1.3)) return null;
  if (!p.dn || p.dnT < G.t) {
    let h = null;
    for (const s of nearby(p.x, p.z)) {
      if (!(p.x > s.x0 - 0.4 && p.x < s.x1 + 0.4 && p.z > s.z0 - 0.4 && p.z < s.z1 + 0.4) || s.y0 > p.y + 0.2 || s.tree) continue;
      if ((s.k === 'roof' || s.y1 < p.y + 0.6) && (!h || s.y1 > h.y1)) h = s;
    }
    if (!h) {
      p.dn = [Math.cos(p.yaw), Math.sin(p.yaw)];
    } else {
      const cx = (h.x0 + h.x1) / 2,
        cz = (h.z0 + h.z1) / 2,
        L = [
          [p.x - h.x0, -1, 0],
          [h.x1 - p.x, 1, 0],
          [p.z - h.z0, 0, -1],
          [h.z1 - p.z, 0, 1],
        ].sort((a, b) => a[0] - b[0]);
      const q =
        L.find(
          ([d, a, b]) => !hitAt(p.x + a * (d + 0.6), p.y + 1, p.z + b * (d + 0.6)) && Math.abs(p.x + a * (d + 1)) < FX && Math.abs(p.z + b * (d + 1)) < FZ - 1,
        ) || L[0];
      p.dn = [q[1], q[2]];
    }
    p.dnT = G.t + 1.6;
  }
  p.ct = 0;
  p.lt = 0;
  p.last = false;
  return [p.x + p.dn[0] * 3, p.z + p.dn[1] * 3, 1, null];
}
function goalMD(p, dt) {
  if (p.st === 'perch') {
    if (p.act?.length && p.cd <= 0 && p.tgt && p.see > 0.3 && R() < dt * 1.2) useMD(p);
    if (!p.wp || Math.hypot(p.x - Zc.x, p.z - Zc.z) > Math.max(2, zR(G.clock + 7) - 1)) leap(p);
    else return null;
  }
  if (NJ() && p.air === 0 && p.sp > 3 && R() < dt * (p.tgt ? 0.7 : 0.16)) p.jq = 0.1;
  if (p.up) {
    const u = p.up;
    if (p.stuck > 1.2 || p.upT < G.t || !p.wp) p.up = null;
    else if (Math.hypot(u.bx - p.x, u.bz - p.z) < 0.75 && p.y < 1) {
      p.up = null;
      p.pc = { o: u, t: 0, ph: 0, x: u.bx, z: u.bz };
    }
  }
  if (p.stuck > 1.6) {
    p.stuck = 0;
    if (p.goal) {
      p.goal.no = (p.goal.no || 0) | (1 << p.id);
      p.goal = null;
    }
    p.spot = null;
    p.st = 'run';
    p.esc = null;
    p.dg =
      pick(
        SP.filter((q) => {
          const d = Math.hypot(q.x - p.x, q.z - p.z);
          return d < 12 && d > 2;
        }),
      ) || null;
    p.dgT = G.t + 1.6;
    p.gt = 0;
  }
  const go = (x, z) => () => {
    const d = down(p);
    if (d) return d;
    const n = route(p, x, z);
    p.last = n[2];
    p.ct = 0;
    p.lt = 0;
    if (!p.tgt || !p.wp) p.yaw += wrap(Math.atan2(n[1] - p.z, n[0] - p.x) - p.yaw) * Math.min(1, dt * 9);
    return [n[0], n[1], 1, null];
  };
  if (p.dg && p.dgT > G.t) return go(p.dg.x, p.dg.z);
  if (p.act?.length && p.cd <= 0 && (p.sup > 0.4 || (p.tgt && p.see > 0.3 && R() < dt * 1.2))) useMD(p);
  const rs = zR(G.clock + 9);
  if (Math.hypot(p.x - Zc.x, p.z - Zc.z) > Math.max(2, rs - 1)) {
    if (!p.esc || p.escT < G.t) {
      p.escT = G.t + 3;
      const L = SP.filter((q) => {
        const d = Math.hypot(q.x - Zc.x, q.z - Zc.z);
        return d < Math.max(5, rs - 5);
      });
      p.esc = L.length ? L.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b)) : Zc;
      p.spot = null;
      p.st = 'run';
    }
    return go(p.esc.x, p.esc.z);
  }
  p.esc = null;
  if (p.tgt && p.m.punch > 0) {
    const D = Math.hypot(p.tgt.x - p.x, p.tgt.z - p.z);
    if (D < (p.wp ? (NJ() && !p.mod?.parts.punch ? 0 : 6) : 13)) {
      p.yaw += wrap(Math.atan2(p.tgt.z - p.z, p.tgt.x - p.x) - p.yaw) * Math.min(1, dt * 10);
      if (D < p.m.punch + 0.3 && p.see > 0.6) punchMD(p);
      p.spot = null;
      p.st = 'run';
      return go(p.tgt.x, p.tgt.z);
    }
  }
  if (!p.wp) {
    if (!p.goal || !loot.includes(p.goal) || p.gt < G.t) {
      p.gt = G.t + 9;
      let b = null,
        bd = 1e9;
      for (const l of loot) {
        if (l.k !== 'w' || (l.no >> p.id) & 1 || Math.hypot(l.x - Zc.x, l.z - Zc.z) > rs) continue;
        const D = Math.hypot(l.x - p.x, l.z - p.z) + (P.some((o) => o !== p && !o.out && o.goal === l) ? 70 : 0);
        if (D < bd) {
          bd = D;
          b = l;
        }
      }
      p.goal = b;
    }
    p.spot = null;
    p.st = 'run';
    if (p.goal) return go(p.goal.x, p.goal.z);
  }
  if (NJ() && p.wp && !p.up && R() < dt * (p.tgt ? 0.05 : 0.06)) {
    const L = W.perch.filter(
      (u) =>
        Math.hypot(u.bx - p.x, u.bz - p.z) < 17 &&
        Math.hypot(u.px - Zc.x, u.pz - Zc.z) < rs - 3 &&
        !P.some((o) => o !== p && !o.out && Math.hypot(o.x - u.px, o.z - u.pz) < 3),
    );
    if (L.length) {
      p.up = pick(L);
      p.upT = G.t + 5;
    }
  }
  if (p.up) {
    p.spot = null;
    p.st = 'run';
    return go(p.up.bx, p.up.bz);
  }
  if (p.wp && !p.tgt && p.sup < 0.2) {
    if (p.goal?.k !== 'c' || !loot.includes(p.goal)) {
      p.goal = null;
      if (R() < dt * (G.clock < 60 ? 1.2 : 0.25))
        p.goal =
          loot.find(
            (l) =>
              l.k === 'c' && !((l.no >> p.id) & 1) && Math.hypot(l.x - p.x, l.z - p.z) < (G.clock < 60 ? 34 : 20) && Math.hypot(l.x - Zc.x, l.z - Zc.z) < rs,
          ) || null;
    }
    if (p.goal) {
      p.spot = null;
      p.st = 'run';
      return go(p.goal.x, p.goal.z);
    }
  }
  return null;
}
function simMD(dt) {
  if (G.tut) {
    tutTick(dt);
    if (!G.tut || G.phase !== 'play') return;
  }
  if (G.t > (G.gagT || 0) && G.clock > 2) {
    G.gagT = G.t + R(8, 13);
    const L = P.filter((p) => !p.out && p !== me);
    if (L.length && !NJ()) jik(pick(GAG)(`<b>${esc(pick(L).name)}</b>`));
  }
  if (R() < dt * 0.12) {
    const p = pick(P);
    if (!p.out && p !== me && (p.bT || 0) <= 0) bub(p, pick(p.tgt ? BUB.fight : BUB.idle));
  }
  simHelp(dt);
  if (G.clock >= SF() && G.clock - dt < SF() && !G.watch) {
    play('beep', 0.6);
    note('ここからアウトあり！');
  }
  Zc.r = zR(G.clock);
  if (G.slT > 0) G.slT -= dt;
  if (G.radT > 0) G.radT -= dt;
  if (G.modCd > 0) G.modCd -= dt;
  if (G.cardT) {
    G.cardT -= dt;
    if (G.cardT <= 0) {
      G.cardT = 0;
      checked();
    }
  }
  for (let i = mons.length; i--;) {
    const n = mons[i];
    if (!n) continue;
    if (n.dead) {
      mons.splice(i, 1);
      continue;
    }
    n.st = Math.max(0, (n.st || 0) - dt);
    n.see = (n.see || 0) - dt;
    const sl = (n.st > 0 ? 0.05 : 1) * (G.slT > 0 && n.o !== G.slO ? 0.35 : 1);
    n.hit = Math.max(0, (n.hit || 0) - dt);
    if (n.hp <= 0 || Math.hypot(n.x - Zc.x, n.z - Zc.z) > Zc.r + 3) {
      puff(V.set(n.x, 0.8, n.z).clone(), PC[4], 18, 1.6);
      play('hit', 0.5, n);
      mons.splice(i, 1);
      if (n.o === me && !G.watch) 0;
      continue;
    }
    n.t -= dt;
    if (n.t <= 0) {
      n.t = 0.7 + R(0.3);
      let b = null,
        bd = NJ() ? 46 : 26;
      for (const o of P) {
        if (o === n.o || o.out || hiddenP(o)) continue;
        const D = Math.hypot(o.x - n.x, o.z - n.z) - (NJ() && o === (n.o === me && !G.watch ? LCK?.o : n.o.tgt) ? 12 : 0);
        if (D < bd && (NJ() || D < 9 || !blocked(n.x, 1.2, n.z, o.x, 1.2, o.z))) {
          bd = D;
          b = o;
        }
      }
      if (G.clock < SF()) b = null;
      n.tg = b;
      const q = b || n.o,
        far = Math.hypot(q.x - n.x, q.z - n.z);
      n.rt = b || far > 3 ? path(n.x, n.z, q.x, q.z) : null;
      n.ri = 0;
      if (!b && far > 34) {
        n.x = n.o.x;
        n.z = n.o.z;
      }
    }
    if (n.rt) {
      let w = n.rt[n.ri];
      if (n.tg && n.ri === n.rt.length - 1) w = n.tg;
      const dx = w.x - n.x,
        dz = w.z - n.z,
        D = Math.hypot(dx, dz);
      if (D < 0.5 && n.ri < n.rt.length - 1) n.ri++;
      else if (D > 0.3) {
        n.x += (dx / D) * n.spd * sl * (n.tg === me && !G.watch && G.lv !== 'hard' ? 0.8 : 1) * dt;
        n.z += (dz / D) * n.spd * sl * dt;
        push(n, 0.35);
      }
    }
    for (const m of mons)
      if (m !== n) {
        const a = n.x - m.x,
          b = n.z - m.z,
          d = Math.hypot(a, b);
        if (d < 0.9 && d > 0.01) {
          n.x += (a / d) * 0.03;
          n.z += (b / d) * 0.03;
          if (m.o !== n.o && R() < dt * 3) m.hp--;
        }
      }
    if (NJ() && n.tg && !n.tg.out && !n.tg.pc && (n.tg.y || 0) >= n.h * 0.9 && Math.hypot(n.tg.x - n.x, n.tg.z - n.z) < 3.6) {
      n.shk = (n.shk || 0) + dt;
      if (n.shk > 1.5) {
        n.shk = 0;
        n.hit = 0.2;
        const q = n.tg;
        play('don', 0.7, q === me ? null : q);
        puff(V.set(q.x, q.y + 0.6, q.z).clone(), PC[3], 18, 1.8);
        if (q.st === 'perch') leap(q);
        const a = R(6.28);
        q.kx = Math.cos(a) * 7;
        q.kz = Math.sin(a) * 7;
        q.vy = 4;
        q.air = 0.2;
        if (q === me && !G.watch) {
          note('揺さぶられて落ちた！');
          G.shk = 0.5;
        }
      }
    } else n.shk = 0;
    if (n.tg && !n.tg.out && (n.tg.y || 0) < n.h * 0.9 && Math.hypot(n.tg.x - n.x, n.tg.z - n.z) < 0.55 + Math.min(1.1, n.h * 0.22)) {
      if (n.tg.shT > 0) {
        n.hp--;
        n.t = 0.2;
        n.rt = null;
      } else if (!(n.bite > G.t)) {
        n.bite = G.t + (NJ() ? 1.4 : 0.9);
        hurt(n.tg, n.o, (NJ() ? 16 : 20) + (NJ() ? (n.h - 2.2) * 3 : (n.h - 1.1) * 9), { mon: n.em });
      }
    }
    if (!me.out && !G.watch && n.tg === me && R() < dt * 2.4) play('step', 1, n);
  }
}
function endMD(w) {
  if (G.phase !== 'play') return;
  w.rank = 1;
  G.phase = 'point';
  G.pt = 0;
  G.fin = true;
  G.win = w;
  play('horn', 0.7);
  G.cheer = 1.2;
  closeCard();
  closeMod();
  $('burn').style.opacity = 0;
  $('red').style.opacity = 0;
  $('big').innerHTML = `${esc(w.name)}${w === me && !G.watch ? '、' : ' '}優勝！<small>${esc(w.mod.name)}</small>`;
  $('big').className = 'on';
}
const whose = () => (G.watch && !G.mine ? `${JA('優勝の改造', '優勝の術')}「${G.win.mod.name}」` : `${JA('私の改造', '私の術')}「${me.mod.name}」`);
const team = () => STAGE < 2;
const mkShare = sharer({
  path: 'ittamon',
  title: '言ったもん勝ち',
  font: '"Dela Gothic One"',
  col: '#e4572e',
  on: () => G.phase === 'menu',
  bg: () => {
    draw(1 / 60);
    return crop([rd.domElement], 0.5);
  },
  card: () => ({
    head: $('ttl').textContent,
    sub: team() ? `藍 ${G.score[0]} − ${G.score[1]} 緋` : whose(),
    st: team()
      ? P.filter((p) => p.k)
          .sort((a, b) => b.k - a.k)
          .slice(0, 3)
          .map((p) => [p.name, p.k + '人アウト'])
      : [[G.watch && !G.mine ? '優勝者がアウトにした' : 'アウトにした', (G.watch && !G.mine ? G.win : me).k + '人']],
  }),
  text: () =>
    `言ったもん勝ち\n${$('ttl').textContent}${team() ? `（${G.score[0]} − ${G.score[1]}）` : `\n${whose()}${G.watch && !G.mine ? '' : `で、${me.k}人アウトにした`}`}`,
});
function resultMD() {
  $('go').textContent = '自分で戦う';
  G.phase = 'menu';
  setCov(null);
  document.exitPointerLock?.();
  document.body.classList.remove('play', 'spec', 'md');
  $('big').className = '';
  const w = G.win;
  $('ttl').textContent = w === me && (!G.watch || G.mine) ? '優勝！' : G.watch && !G.mine ? `${w.name}の優勝` : `${me.rank}位`;
  $('sub').innerHTML = `優勝：<b>${esc(w.name)}</b>（${esc(w.mod.name)}）<br>${JA('あなたの改造', 'あなたの術')}：${esc(me.mod.name)}　${me.k}人アウトにした`;
  $('menu').className = 'on';
  $('shr').hidden = false;
  mkShare();
}
/* 拾った改造データ */
function showCard(st) {
  const l = G.card;
  if (!l) return;
  const c = l.c;
  $('card').className = 'on' + (st === 'bad' ? ' bad' : st === 'ok' ? ' ok' : '');
  $('ct').textContent = c.title;
  $('cx').innerHTML = `${esc(c.text)} <span class="${st === 'bad' ? 'e' : ''}">${esc(c.tail)}</span>`;
  $('cr1').textContent = st === 'bad' ? JA('罠だ！ 送り返す', '幻術だ！ 返す') : JA('入れる', '読む');
  $('cr2').style.display = st ? 'none' : '';
  $('cr2').textContent = '調べる（3秒）';
}
function closeCard() {
  G.card = null;
  G.cardT = 0;
  $('card').className = '';
}
function checked() {
  const l = G.card;
  if (!l || !loot.includes(l)) {
    closeCard();
    return;
  }
  showCard(l.c.bad ? 'bad' : 'ok');
  G.cardS = l.c.bad ? 'bad' : 'ok';
  play('beep', 0.3);
}
function takeCard() {
  const l = G.card;
  if (!l || me.out || !loot.includes(l)) return;
  loot.splice(loot.indexOf(l), 1);
  const c = l.c;
  if (G.cardS === 'bad') {
    const L = P.filter((o) => o !== me && !o.out),
      t = L.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    if (t) {
      t.wk = { ...c.parts, on: 1 };
      t.wkT = 25;
      G.radT = Math.max(G.radT || 0, 4);
      feed(`${JA('罠', '幻術')}を <b>${esc(t.name)}</b> に<em>送り返した！</em>`);
    }
    play('horn', 0.3);
  } else if (c.bad) {
    me.chips.push(c);
    calc(me);
    feed(`<em>罠だった！</em> ${esc(c.eff)}`);
    play('hit', 0.7);
    navigator.vibrate?.(80);
  } else {
    me.chips.push(c);
    calc(me);
    note(`${c.eff}！`);
    play('reload', 0.5);
  }
  G.cardS = '';
  closeCard();
  hudMod();
}
$('cr1').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  takeCard();
});
$('cr2').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!G.card || G.cardT) return;
  G.cardT = 3;
  $('cr2').textContent = '相棒が調べています…';
});
$('ab2').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  NJ() ? castMe() : useMD(me);
});
$('sw').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  swapMD();
});
$('kz').addEventListener('click', () => {
  if (VO.on || (OPT.voice && VO.ok() && !(G.modCd > 0) && !G.modBusy)) {
    G.mf = false;
    VO.start();
  } else openMod();
});
function hudMod() {
  if (NJ()) {
    $('ml').innerHTML = '';
    return;
  }
  const L = [...Object.entries(me.mod?.parts || {}).map(([k, v]) => label(k, v)), ...(me.chips || []).map((c) => (c.bad ? '⚠ ' : '') + c.eff)];
  $('ml').innerHTML = me.mod ? `<b>${esc(me.mod.name)}</b>${L.length ? '<br>' + L.map(esc).join('<br>') : ''}` : '';
}
/* 言葉で改造する。試合中に開いても、時間は止まらない */
let sample = null;
(async () => {
  try {
    sample = (await window.claude?.use?.('sample')) ?? null;
  } catch (_) {}
})();
const EX = [
  'ドラゴンを2匹連れて歩く',
  '弾がツバメになって追いかける',
  '小さくなって、すばしっこく殴る',
  '自販機に化けて待ち伏せ',
  '撃たれそうになったら死んだふり',
  '時間を止めて、壁をすり抜ける',
];
function openMod(first) {
  if (!first && (!MD() || me.out || (G.watch && !G.mine) || G.phase !== 'play')) return;
  $('mh').textContent = first
    ? JA(G.wa ? 'あなたのAIをどう改造する？' : 'どう改造する？', G.wa ? 'あなたのAI忍者に、どんな術を授ける？' : 'どんな術を使う？')
    : G.mine
      ? JA('どう助ける？', 'どんな助太刀をする？')
      : JA('どう改造する？', 'どんな術を使う？');
  $('mt').placeholder = !first && G.mine ? '出してほしい物を言葉で書く' : JA('なりたい強さを言葉で書く', '使いたい術を言葉で書く');
  if (!first && G.mine) {
    openHelp();
    return;
  }
  if (G.modCd > 0 && !first) {
    note(`次の改造まで ${Math.ceil(G.modCd)}秒`);
    return;
  }
  G.mf = !!first;
  $('mod').className = 'on' + (first ? ' first' : '');
  $('ms').textContent = first ? '' : '試合は止まりません。隠れてから書こう';
  $('ex').innerHTML = '';
  if (!first) $('mt').value = '';
  for (const o of BOX.slice(0, first ? 2 : 3)) {
    const b = document.createElement('button');
    b.className = 'my';
    b.textContent = '★ ' + o.name;
    b.onclick = () => useMod(o);
    $('ex').append(b);
  }
  for (const e of JA(EX, NEX)
    .slice()
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)) {
    const b = document.createElement('button');
    b.textContent = e;
    b.onclick = () => {
      $('mt').value = e;
      if (!G.mf) doMod();
    };
    $('ex').append(b);
  }
  $('vo').style.display = VO.ok() ? '' : 'none';
  $('vh').style.display = VO.ok() ? 'none' : '';
  $('mk').textContent = first ? JA('改造して始める', 'この術で始める') : JA('改造する', '術を使う');
  $('mc').textContent = first ? JA('改造なし', '術なし') : 'やめる';
  document.exitPointerLock?.();
  for (const k in K) K[k] = 0;
}
function closeMod() {
  $('mod').className = '';
  $('mt').blur();
}
async function askMod(w) {
  if (sample) {
    try {
      const r = await Promise.race([
        sample(NJ() || (OPT.stage === 3 && G.phase === 'menu') ? nprompt(w, modPrompt) : modPrompt(w), { cache: false, modelTier: 'default' }),
        new Promise((_, j) => setTimeout(() => j(0), 25000)),
      ]);
      return full(modParse(r.text), w);
    } catch (e) {
      if (e?.code === 'not_granted') sample = null;
    }
  }
  return full(guess(w), w);
}
/* 観戦中のお助け：言葉で頼んだ物が、その場に降ってくる */
let HB = [];
const falls = [];
function openHelp() {
  G.mf = false;
  $('mod').className = 'on help';
  $('ms').textContent = '試合は止まりません';
  $('mt').value = '';
  $('ex').innerHTML = '';
  for (const o of HB.slice(0, 2)) {
    const b = document.createElement('button');
    b.className = 'my';
    b.textContent = `★ ${o.icon}${o.name}`;
    b.onclick = () => giveHelp(o);
    $('ex').append(b);
  }
  for (const e of JA(HEX, NHEX)
    .slice()
    .sort(() => Math.random() - 0.5)
    .slice(0, HB.length > 1 ? 3 : 4)) {
    const b = document.createElement('button');
    b.textContent = e;
    b.onclick = () => giveHelp(helpGuess(e));
    $('ex').append(b);
  }
  $('vo').style.display = VO.ok() ? '' : 'none';
  $('vh').style.display = VO.ok() ? 'none' : '';
  $('mk').textContent = '出す！';
  $('mc').textContent = 'やめる';
}
async function doHelp(w) {
  w = w.trim();
  if (!w || G.modBusy) return;
  G.modBusy = true;
  const id = G.round;
  VO.stop();
  closeMod();
  let raw = null;
  if (sample) {
    const foe = P.filter((o) => o !== me && !o.out).length;
    try {
      const q = await Promise.race([
        sample(
          helpPrompt(
            w,
            `体力${Math.round(me.hp)}、武器は${me.wp ? WP[me.wp].n : 'なし'}、残りの敵${foe}人、${me.tgt ? '敵と撃ち合っている' : '敵は見えていない'}`,
          ),
          { cache: false, modelTier: 'default' },
        ),
        new Promise((_, j) => setTimeout(() => j(0), 8000)),
      ]);
      raw = modParse(q.text);
    } catch (e) {
      if (e?.code === 'not_granted') sample = null;
    }
  }
  if (G.round !== id) return;
  G.modBusy = false;
  if (!raw || !Object.keys(helpFit(raw, 100).parts).length) raw = helpGuess(w);
  HB = [
    { look: raw.look, name: String(raw.name || w).slice(0, 12), icon: raw.icon, say: raw.say, parts: raw.parts },
    ...HB.filter((o) => o.name !== raw.name),
  ].slice(0, 4);
  giveHelp(raw);
}
function giveHelp(raw) {
  if (!G.mine || me.out || G.phase !== 'play') return;
  closeMod();
  if (G.pw < 15) {
    note('お助けの力が足りない。応援でためよう');
    return;
  }
  const h = helpFit(raw, G.pw);
  G.pw -= h.cost;
  cut(h.name, h.icon);
  G.cheer = 1;
  feed(`${h.icon} <em>${esc(h.name)}</em> ${esc(helpLabel(h))}${h.cut ? '（力の分だけ）' : ''}`);
  if (h.say) feed('AI「' + esc(h.say) + '」');
  const { drop, ...own } = h.parts;
  if (drop) {
    const t = P.filter((o) => o !== me && !o.out).sort(
      (a, b) => (a === me.tgt ? -99 : 0) + Math.hypot(a.x - me.x, a.z - me.z) - (b === me.tgt ? -99 : 0) - Math.hypot(b.x - me.x, b.z - me.z),
    )[0];
    if (t) falls.push({ lk: h.look, i: h.icon, nm: h.name, t: 0, T: 1, o: t, x: t.x, z: t.z, dm: drop });
  }
  if (Object.keys(own).length) falls.push({ lk: h.look, i: h.icon, t: 0, T: 0.7, o: me, x: me.x, z: me.z, own });
}
function land(f) {
  puff(V.set(f.x, 0.6, f.z).clone(), PC[1], 26, 2.2);
  play('hit', 0.8, { x: f.x, z: f.z });
  if (f.dm) {
    for (const o of P)
      if (o !== me && !o.out && Math.hypot(o.x - f.x, o.z - f.z) < 2.3) {
        if (o.shT > 0 || safe()) continue;
        hurt(o, me, f.dm, { drop: f.i + esc(f.nm || '') });
      }
    for (const n of mons) if (n.o !== me && Math.hypot(n.x - f.x, n.z - f.z) < 2.6) hitMon(n, 4, me);
    return;
  }
  if (me.out) return;
  const h = f.own;
  if (h.heal) me.hp = Math.min(maxHp(me), me.hp + h.heal);
  if (h.guard) me.shT = h.guard;
  if (h.slow) {
    G.slT = h.slow;
    G.slO = me;
  }
  if (h.fast) {
    me.wk = { speed: 1.6, on: 1 };
    me.wkT = h.fast;
  }
  if (h.hide) me.ghT = h.hide;
  if (h.cool) {
    me.lvT = h.cool;
    me.hot = 0;
  }
  if (h.arm) {
    me.wp = 'auto';
    me.ammo = 80;
  }
  if (h.pals)
    for (let i = 0; i < h.pals; i++) {
      const w = h.palpow || 0,
        a = i * 2.1;
      mons.push({
        o: me,
        s: me.s,
        x: me.x + Math.cos(a) * 1.4,
        z: me.z + Math.sin(a) * 1.4,
        h: NJ() ? 2.6 + w * 1.1 : 1.2 + w * 0.55,
        spd: 5.4 + w * 0.7,
        hp: 2 + Math.round(w * 2),
        em: f.i,
        lk: f.lk || lookOf(f.i === '🎁' ? '🐕' : f.i),
        t: R(0.4),
        ph: R(6),
        stuck: 0,
      });
    }
  if (h.warp) {
    const r = Math.max(5, zR(G.clock + 20) - 4),
      E = P.filter((o) => o !== me && !o.out),
      L = [...Array(80)]
        .map(() => pick(SP))
        .filter((q) => Math.hypot(q.x - Zc.x, q.z - Zc.z) < r)
        .map((q) => [Math.min(...E.map((o) => Math.hypot(o.x - q.x, o.z - q.z))), q])
        .sort((a, b) => b[0] - a[0])[0];
    if (L) {
      me.x = L[1].x;
      me.z = L[1].z;
      me.y = 0;
      me.pc = null;
      me.rk = null;
      me.spot = null;
      me.goal = null;
      me.st = 'run';
      me.tgt = null;
    }
  }
}
function simHelp(dt) {
  if (G.mine && !me.out) G.pw = Math.min(G.pm || 100, G.pw + dt * 2.4);
  for (let i = falls.length; i--;) {
    const f = falls[i];
    f.t += dt;
    if (f.t < f.T * 0.7 || f.own) {
      f.x = f.o.x;
      f.z = f.o.z;
    }
    if (f.t >= f.T) {
      falls.splice(i, 1);
      land(f);
    }
  }
  const pin = G.mine && !me.out && me.hp < 45;
  if (pin && !G.pin) {
    play('beep', 0.7);
    navigator.vibrate?.(60);
  }
  G.pin = pin;
}
/* 自爆：自分は消え、周りを巻きこむ。残りの体力と巻きこんだ人数だけ、後をつぐAIの力が増す */
let bmT = 0;
function blast() {
  if (!MD() || G.watch || me.out || G.hold || G.phase !== 'play' || G.gave) return;
  if (safe()) {
    note('今はまだ自爆できない');
    return;
  }
  if (G.t > bmT) {
    bmT = G.t + 2;
    note('もう一度押すと自爆。力をAIに託す');
    play('beep', 0.5);
    return;
  }
  G.gave = 1;
  const hp = clamp(me.hp / maxHp(me), 0, 1),
    n0 = me.k,
    C = V.set(me.x, (me.y || 0) + 1, me.z).clone();
  closeCard();
  closeMod();
  VO.stop();
  setCov(null);
  trig = false;
  for (const k in K) K[k] = 0;
  document.exitPointerLock?.();
  play('boom', 1);
  navigator.vibrate?.([80, 40, 160]);
  G.cheer = 1.3;
  puff(C, PC[4], 70, 3.6);
  puff(C, PC[1], 50, 2.6);
  puff(C, INK, 40, 3);
  G.bang = { x: C.x, y: C.y, z: C.z, t: 0 };
  for (const o of P)
    if (o !== me && !o.out) {
      const D = Math.hypot(o.x - C.x, (o.y || 0) + 1 - C.y, o.z - C.z);
      if (D < 8 && !(o.shT > 0)) hurt(o, me, D < 4.5 ? 130 : 75, { bang: 1 });
    }
  for (const n of mons) if (n.o !== me && Math.hypot(n.x - C.x, n.z - C.z) < 8) hitMon(n, 8, me);
  if (G.phase !== 'play') return;
  const kills = me.k - n0,
    add = Math.round(30 + hp * 50 + kills * 25),
    cap = CAP + add;
  const r = Math.max(6, zR(G.clock + 25) - 5),
    E = P.filter((o) => o !== me && !o.out),
    L = [...Array(90)]
      .map(() => pick(SP))
      .map((q) => [Math.min(...E.map((o) => Math.hypot(o.x - q.x, o.z - q.z))) - Math.max(0, Math.hypot(q.x - Zc.x, q.z - Zc.z) - r) * 4, q])
      .sort((a, b) => b[0] - a[0])[0][1];
  Object.assign(me, {
    x: L.x,
    z: L.z,
    y: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    kx: 0,
    kz: 0,
    cl: 0,
    mt: 0,
    pc: null,
    up: null,
    rk: null,
    rt: null,
    spot: null,
    goal: null,
    st: 'run',
    tgt: null,
    seen: {},
    bot: true,
    hot: 0,
    name: 'あなたのAI',
  });
  if (!me.wp) {
    me.wp = 'auto';
    me.ammo = 80;
  } else me.ammo = Math.max(me.ammo, WP[me.wp].ammo);
  G.watch = G.mine = true;
  me.castT = 0;
  setMod(me, boost(me.mod, cap));
  me.hp = maxHp(me);
  me.shT = 4;
  G.watch = G.mine = true;
  G.pw = 100;
  G.pm = 100 + add;
  G.radT = 0;
  view = me;
  const B = document.body.classList;
  B.add('watch', 'mine', 'spec');
  $('x').style.display = 'none';
  $('red').style.opacity = $('burn').style.opacity = 0;
  nextView();
  view = me;
  snap = true;
  $('big').innerHTML = `AIに託した！<small>AIの力 +${add}%${kills ? `　${kills}人を巻きこんだ` : ''}</small>`;
  $('big').className = 'on';
  setTimeout(() => {
    if (G.phase === 'play') $('big').className = '';
  }, 2000);
  $('nt').textContent = '';
  $('feed').innerHTML = '';
  G.foeT = 0;
  hudMod();
}
$('bm').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  blast();
});
/* 一発逆転：1試合に1回、体力が0になった瞬間に時間が止まる */
function openRev(by) {
  G.rev = 1;
  G.hold = true;
  G.revBy = by;
  VO.stop();
  closeCard();
  trig = false;
  setCov(null);
  for (const k in K) K[k] = 0;
  document.exitPointerLock?.();
  G.mf = false;
  play('beep', 0.9);
  navigator.vibrate?.(150);
  $('mod').className = 'on first rev';
  $('mh').textContent = JA('アウト寸前！ 一発逆転', 'アウト寸前！ 最後の術');
  $('ms').textContent = '頼んだゲームに勝てば復活。負けたらアウト';
  $('mt').value = '';
  $('mt').placeholder = 'どんなゲームで逆転する？';
  $('ex').innerHTML = '';
  for (const e of REX) {
    const b = document.createElement('button');
    b.textContent = e;
    b.onclick = () => doRev(e, true);
    $('ex').append(b);
  }
  $('vo').style.display = VO.ok() ? '' : 'none';
  $('vh').style.display = VO.ok() ? 'none' : '';
  $('mk').textContent = 'このゲームで勝負';
  $('mc').textContent = 'おまかせ';
}
async function doRev(w, quick) {
  if (!G.hold || G.modBusy) return;
  w = w.trim() || pick(REX);
  const id = G.round;
  G.modBusy = true;
  VO.stop();
  $('mt').blur();
  $('mk').textContent = 'ゲームを作っています…';
  let raw = null;
  if (sample && (!quick || /クイズ/.test(w))) {
    try {
      const q = await Promise.race([sample(revPrompt(w), { cache: false, modelTier: 'default' }), new Promise((_, j) => setTimeout(() => j(0), 20000))]);
      raw = modParse(q.text);
    } catch (e) {
      if (e?.code === 'not_granted') sample = null;
    }
  }
  G.modBusy = false;
  if (!G.hold || G.round !== id) return;
  closeMod();
  const win = await revPlay(revFit(raw || revGuess(w)), $('rev'), (k) => play(k, 0.6));
  if (!G.hold || G.round !== id) return;
  G.hold = false;
  acc = 0;
  if (win) {
    me.hp = maxHp(me);
    me.shT = 5;
    me.hurtT = G.t;
    me.hot = 0;
    if (lavaD(me) > -2) me.lvT = 8;
    G.cheer = 1.3;
    G.pw = 100;
    feed('<em>一発逆転！</em> 体力が全部戻った');
    const L = P.filter((o) => o !== me && !o.out).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    for (const t of L.slice(0, 2)) if (Math.hypot(t.x - me.x, t.z - me.z) < 40) falls.push({ i: '⚡', t: 0, T: 0.9, o: t, x: t.x, z: t.z, dm: 80 });
  } else {
    me.hp = 0;
    outP(me, G.revBy);
  }
}
// 作った改造は箱に残り、次からは1回押すだけで使える
let BOX = [];
try {
  BOX = (JSON.parse(localStorage.getItem('ippatsu-box')) || []).slice(0, 6).map((o) => fit({ ...o, parts: Object.entries(o.parts || {}) }));
} catch (_) {
  BOX = [];
}
function useMod(m) {
  const first = G.mf;
  if (first) {
    G.pend = m;
    closeMod();
    begin(OPT.lv, !!G.wa, !!G.wa);
  } else {
    if (!MD() || G.phase !== 'play' || me.out || G.modCd > 0) return;
    closeMod();
    setMod(me, m);
    G.modCd = NJ() ? 8 : 40;
    hudMod();
    if (!NJ()) cut(m.name);
  }
  G.wa = false;
}
const keep = (m) => {
  BOX = [m, ...BOX.filter((o) => o.name !== m.name)].slice(0, 6);
  try {
    localStorage.setItem('ippatsu-box', JSON.stringify(BOX));
  } catch (_) {}
};
/* 試合中の術：AIの返事が7秒で来なければ、言葉から近い術をすぐ出す。後から届いた物は次に使える */
async function castNew(w) {
  G.modBusy = true;
  const id = G.round;
  VO.stop();
  closeMod();
  play('tick', 0.5);
  let done = false;
  const real = askMod(w),
    fast = sample ? new Promise((k) => setTimeout(() => k(null), 7000)) : real;
  const m = await Promise.race([real, fast]);
  if (G.round !== id) {
    return;
  }
  G.modBusy = false;
  if (me.out || G.phase !== 'play') {
    if (m) keep(m);
    return;
  }
  const u = m || full(guess(w), w);
  if (m) keep(m);
  else
    real.then((n) => {
      keep(n);
      if (G.round !== id || me.out || me.mod !== u) return;
      const go = () => {
        if (G.round !== id || me.out || me.mod !== u) return;
        if (me.castT > 0) {
          setTimeout(go, 400);
          return;
        }
        me.mod = n;
        calc(me);
        note(`「${n.name}」が仕上がった`);
      };
      go();
    });
  G.modCd = 0;
  G.mf = false;
  useMod(u);
  if (m?.say && !/相棒と話せない/.test(m.say)) feed('巻物「' + esc(m.say) + '」');
}
// 使える効果が1つも残らなかった術には、言葉から近い効果を足す
const full = (raw, w) => {
  let m = fit(raw);
  if (m.parts.petpow && !m.parts.pet)
    m = fit({ ...raw, parts: [['pet', 1], ['petpow', m.parts.petpow], ...Object.entries(m.parts).filter(([k]) => k !== 'petpow')] });
  if (!how(m).length) {
    const q = guess(w);
    m = fit({ ...raw, name: raw?.name || q.name, pet: raw?.pet || q.pet, bullet: raw?.bullet || q.bullet, parts: q.parts });
  }
  return m;
};
async function doMod(said) {
  if (G.hold) {
    doRev(typeof said === 'string' ? said : $('mt').value);
    return;
  }
  if (G.mine && G.phase === 'play') {
    doHelp(typeof said === 'string' ? said : $('mt').value);
    return;
  }
  const w = (typeof said === 'string' ? said : $('mt').value).trim() || (NJ() && G.phase === 'play' ? pick(NEX) : '');
  if (!w || G.modBusy) return;
  if (NJ() && G.phase === 'play' && !G.mf) {
    castNew(w);
    return;
  }
  G.modBusy = true;
  const first = (G.mf && typeof said !== 'string') || G.phase === 'menu',
    id = G.round;
  VO.stop();
  $('mk').textContent = JA('相棒が改造中…', '印を結んでいます…');
  if (!first) closeMod();
  const m = await askMod(w);
  G.modBusy = false;
  $('mk').textContent = '改造して始める';
  BOX = [m, ...BOX.filter((o) => o.name !== m.name)].slice(0, 6);
  try {
    localStorage.setItem('ippatsu-box', JSON.stringify(BOX));
  } catch (_) {}
  if ((first && !$('mod').classList.contains('on')) || (!first && G.round !== id)) return;
  G.mf = first;
  useMod(m);
  if (m.cut && !NJ()) feed('強すぎたので枠に収めた');
  if (m.say && !(NJ() && /相棒と話せない/.test(m.say))) feed(JA('相棒', '巻物') + '「' + esc(m.say) + '」');
}
/* 声で改造する。話している間も走って撃てる */
const VO = {
  d: null,
  sr: window.SpeechRecognition || window.webkitSpeechRecognition,
  on: false,
  txt: '',
  part: '',
  r: null,
  bad: false,
  ok() {
    return !this.bad && !!(this.d || (this.sr && !/Claude/i.test(navigator.userAgent)));
  },
  show() {
    const t = (this.txt + this.part).trim();
    if ($('mod').classList.contains('on')) $('mt').value = t;
    $('hear').textContent = this.on
      ? '🎤 ' +
        (t ||
          (G.hold
            ? 'どんなゲーム？ 話してください'
            : G.mine && G.phase === 'play'
              ? '何を出す？ 話してください'
              : JA('どう改造する？ 話してください', 'どんな術？ 話してください')))
      : '';
    $('vo').textContent = this.on ? '話し終わったら押す' : '声で言う';
    clearTimeout(this.tm);
    if (this.on && t) this.tm = setTimeout(() => this.done(), 1500);
  },
  done() {
    const t = (this.txt + this.part).trim();
    this.stop();
    if (!t) return;
    if ($('mod').classList.contains('on') && G.mf) {
      $('mt').value = t;
      return;
    }
    doMod(t);
  },
  stop() {
    if (!this.on) return;
    this.on = false;
    try {
      this.d ? this.d.stop().catch(() => {}) : this.r?.stop();
    } catch (_) {}
    this.show();
  },
  fail(c) {
    this.on = false;
    this.show();
    if (c === 'dismissed' || c === 'stopped' || c === 'no-speech' || c === 'aborted') return;
    this.bad = true;
    OPT.voice = 0;
    save();
    if ($('mod').classList.contains('on')) {
      $('vo').style.display = 'none';
      $('vh').style.display = '';
    } else openMod();
  },
  start() {
    if (this.on) {
      this.done();
      return;
    }
    this.txt = this.part = '';
    this.on = true;
    if (this.d) {
      this.d.start({ language: 'ja' }).then(
        () => {
          OPT.voice = 1;
          save();
        },
        (e) => this.fail(e?.code),
      );
    } else {
      const r = (this.r = new this.sr());
      r.lang = 'ja-JP';
      r.interimResults = true;
      r.continuous = true;
      r.onstart = () => {
        OPT.voice = 1;
        save();
      };
      r.onresult = (e) => {
        if (!this.on) return;
        let a = '',
          b = '';
        for (const x of e.results) x.isFinal ? (a += x[0].transcript) : (b += x[0].transcript);
        this.txt = a;
        this.part = b;
        this.show();
      };
      r.onerror = (e) => this.fail(e.error);
      r.onend = () => {
        if (this.on) this.done();
        this.on = false;
        this.show();
      };
      try {
        r.start();
      } catch (_) {
        this.fail('x');
      }
    }
    this.show();
  },
};
(async () => {
  try {
    const d = await window.claude?.use?.('dictation');
    if (!d) return;
    VO.d = d;
    d.onPartial((e) => {
      if (VO.on) {
        VO.part = e.text;
        VO.show();
      }
    });
    d.onFinal((e) => {
      if (VO.on) {
        VO.txt += e.text;
        VO.part = '';
        VO.show();
      }
    });
    d.onState((e) => {
      if (e.state === 'idle' && VO.on) {
        VO.reason = e.reason;
        VO.done();
        VO.on = false;
        VO.show();
      }
    });
    if ($('mod').classList.contains('on')) {
      $('vo').style.display = '';
      $('vh').style.display = 'none';
    }
  } catch (_) {}
})();
$('vo').onclick = () => VO.start();
const helpGo = () => {
  if (VO.on || (OPT.voice && VO.ok() && !G.modBusy)) {
    G.mf = false;
    VO.start();
  } else openMod();
};
$('hb').addEventListener('click', helpGo);
$('mk').onclick = doMod;
$('mc').onclick = () => {
  if (G.hold) {
    doRev('', true);
    return;
  }
  const f = G.mf;
  VO.stop();
  const wa = !!G.wa;
  G.wa = false;
  closeMod();
  if (f) {
    G.pend = null;
    begin(OPT.lv, wa, wa);
  }
};

/* ---------- 毎フレーム ---------- */
let kn = 0,
  hid = 0;
const cp = new T.Vector3(),
  cl = new T.Vector3();
let snap = true;
/* 後ろから見る視点。壁に当たったら近づく */
const tp = new T.Vector3(),
  AIM = new T.Vector3();
let tpD = 4,
  tpY = 0;
function tpsCam(dt) {
  const p = me,
    cy = Math.cos(p.yaw),
    sy = Math.sin(p.yaw),
    pt = clamp(p.fly ? -1 : p.pitch, -1.1, 0.9),
    cp2 = Math.cos(pt),
    sp2 = Math.sin(pt),
    far = document.body.classList.contains('tall') ? 5.2 : 4.3,
    s0 = Math.max(0.75, sz(p));
  const hy = (p.pc?.v ? p.pc.sy + (p.y - p.pc.sy) * 0.12 : p.y || 0) + 1.62 * s0;
  tpY = snap2 ? hy : tpY + (hy - tpY) * Math.min(1, dt * 13);
  snap2 = false;
  const hx = p.x,
    hz = p.z,
    L = far * Math.min(1.5, s0),
    dx = -cy * cp2 * L - sy * 0.62,
    dy = -sp2 * L + 0.42,
    dz = -sy * cp2 * L + cy * 0.62;
  let f = 1;
  for (let i = 2; i <= 16; i++) {
    const k = i / 16,
      x = hx + dx * k,
      y = tpY + dy * k,
      z = hz + dz * k;
    if (y < 0.18 || hitAt(x, y, z)) {
      f = Math.max(0.12, (i - 1.6) / 16);
      break;
    }
  }
  tpD += (f - tpD) * (f < tpD ? 1 : Math.min(1, dt * 4));
  if (tpD > 1) tpD = 1;
  cam.position.set(hx + dx * tpD, Math.max(0.2, tpY + dy * tpD), hz + dz * tpD);
  cam.rotation.order = 'YXZ';
  cam.rotation.set(pt - 0.03, -p.yaw - Math.PI / 2, 0);
  G.near = tpD < 0.3;
  vm.visible = false;
  W.focus(p.x + cy * 8, p.z + sy * 8);
  const e = 22;
  AIM.set(0, 0, -1).applyQuaternion(cam.quaternion);
  const n0 = L + 1;
  let D = 60;
  for (let d = n0; d < 60; d += 0.9)
    if (cam.position.y + AIM.y * d < 0 || hitAt(cam.position.x + AIM.x * d, cam.position.y + AIM.y * d, cam.position.z + AIM.z * d)) {
      D = d;
      break;
    }
  AIM.multiplyScalar(D).add(cam.position);
  if (G.shk > 0) {
    G.shk -= dt * 1.6;
    cam.position.y += Math.sin(G.t0 * 60) * 0.07 * G.shk;
    cam.rotation.z += Math.sin(G.t0 * 47) * 0.02 * G.shk;
  }
  ear.x = p.x;
  ear.z = p.z;
  ear.yaw = p.yaw;
}
let snap2 = true,
  LCK = null;
/* 近くて正面に近い相手に、狙いを合わせる。人も生き物も同じ */
function lockOn() {
  const p = me;
  let b = null,
    bs = 1e9;
  const ex = p.x,
    ey = (p.y || 0) + 1.5,
    ez = p.z,
    t = (o, x, y, z, vx, vz, r) => {
      const D = Math.hypot(x - ex, z - ez);
      if (D > 36 || D < 0.3) return;
      const a = Math.abs(wrap(Math.atan2(z - ez, x - ex) - p.yaw));
      if (a > 0.75) return;
      const sc = a * 22 + D * 0.55 - (LCK && LCK.o === o ? 5 : 0);
      if (sc < bs && !blocked(ex, ey, ez, x, y, z)) {
        bs = sc;
        b = { o, x, y, z, vx, vz, D, r };
      }
    };
  for (const o of P) if (o !== p && !o.out && !o.gone && !hiddenP(o)) t(o, o.x, top(o) - 0.55 * sz(o), o.z, o.vx || 0, o.vz || 0, 0.9);
  for (const n of mons) if (n.o !== p && !n.dead) t(n, n.x, n.h * 0.55, n.z, 0, 0, n.h * 0.55);
  LCK = b;
  return b;
}
const lkV = new T.Vector3();
function lockUI() {
  const e = $('lk');
  if (!NJ() || G.watch || me.out || !LCK || G.phase !== 'play') {
    e.style.display = 'none';
    return;
  }
  lkV.set(LCK.o.x, LCK.y, LCK.o.z).project(cam);
  if (lkV.z > 1) {
    e.style.display = 'none';
    return;
  }
  e.style.display = 'block';
  e.style.left = (lkV.x * 0.5 + 0.5) * 100 + '%';
  e.style.top = (0.5 - lkV.y * 0.5) * 100 + '%';
  const s = clamp(520 / Math.max(3, LCK.D), 26, 92);
  e.style.width = e.style.height = s + 'px';
}
const run0 = (p) => clamp((p.sp - 5) / 3, 0, 1);
function frameCam(dt) {
  if (nvm) nvm.visible = false;
  if (G.bang && G.phase === 'play') {
    const b = G.bang;
    let k = 9;
    for (let i = 2; i <= 9; i++)
      if (hitAt(b.x - i * 0.62, b.y + i * 0.42, b.z + i * 0.66)) {
        k = Math.max(2, i - 1);
        break;
      }
    cam.position.set(b.x - k * 0.62 + R(-0.12, 0.12) * (1 - b.t), b.y + k * 0.42 + R(-0.12, 0.12) * (1 - b.t), b.z + k * 0.66);
    cam.lookAt(b.x, b.y, b.z);
    vm.visible = false;
    W.focus(b.x, b.z);
    snap = true;
    return;
  }
  const spec = document.body.classList.contains('spec') && view;
  if (G.phase === 'menu' || G.phase === 'load') {
    const a = G.t0 * 0.05;
    if (STAGE === 3) {
      cam.position.set(-9 + Math.sin(a) * 3, 2.2, 29 + Math.cos(a) * 1.5);
      cam.lookAt(6, 6.6, -8);
      W.focus(0, 10);
    } else if (STAGE) {
      cam.position.set(-25 + Math.sin(a) * 3, 1.8, -27.2 + Math.cos(a) * 1.2);
      cam.lookAt(6, 2.3, -27.5 + Math.sin(a * 0.7) * 2);
      W.focus(-8, -28);
    } else {
      cam.position.set(-15 + Math.sin(a) * 3, 1.75, -3 + Math.cos(a) * 2);
      cam.lookAt(4, 1.5, 3 + Math.sin(a * 0.7) * 3);
    }
    vm.visible = false;
    ear.x = 0;
    ear.z = 0;
    snap = true;
    return;
  }
  if (spec) {
    const p = view,
      cy = Math.cos(p.yaw),
      sy = Math.sin(p.yaw);
    V.set(p.x - cy * 3.5 - sy * 0.8, eye(p) + 0.95, p.z - sy * 3.5 + cy * 0.8);
    V2.set(p.x + cy * 7 - sy * 0.3, (p.y || 0) + 0.1 + Math.sin(p.pitch) * 4, p.z + sy * 7 + cy * 0.3);
    W.focus(p.x + cy * 8, p.z + sy * 8);
    for (let i = 1; i <= 12; i++) {
      const f = i / 12,
        ex = eye(p);
      if (hitAt(p.x + (V.x - p.x) * f, ex + (V.y - ex) * f, p.z + (V.z - p.z) * f)) {
        const g = Math.max(0.12, f - 0.12);
        V.set(p.x + (V.x - p.x) * g, ex + (V.y - ex) * g, p.z + (V.z - p.z) * g);
        break;
      }
    }
    if (snap) {
      cp.copy(V);
      cl.copy(V2);
      snap = false;
    }
    const k = Math.min(1, dt * 4);
    cp.lerp(V, k);
    cl.lerp(V2, k);
    cam.position.copy(cp);
    cam.lookAt(cl);
    vm.visible = false;
    ear.x = cp.x;
    ear.z = cp.z;
    ear.yaw = p.yaw;
    return;
  }
  if (NJ()) {
    snap = true;
    rec = Math.max(0, rec - dt * 13);
    tpsCam(dt);
    lockUI();
    return;
  }
  snap = true;
  const p = me,
    cy = Math.cos(p.yaw),
    sy = Math.sin(p.yaw);
  W.focus(p.x + cy * 12, p.z + sy * 12);
  bob += (p.air > 0.1 ? 0 : p.sp + (p.cl ? 7 : 0)) * dt * 1.3;
  const ba = Math.min(1, p.sp / 8) * (touch ? 0.45 : 0.8),
    by = Math.sin(bob * 2) * 0.028 * ba,
    bx = Math.cos(bob) * 0.022 * ba;
  cam.position.set(p.x - sy * (p.lean * 0.32 + bx), eye(p) + by - Math.abs(p.lean) * 0.05 - (p.out ? 0.0 : 0), p.z + cy * (p.lean * 0.32 + bx));
  cam.rotation.set(0, 0, 0, 'YXZ');
  cam.rotation.order = 'YXZ';
  cam.rotation.y = -p.yaw - Math.PI / 2;
  cam.rotation.x = p.fly ? -1.05 : p.pitch + (p.out ? -0.3 : 0);
  if (p.fly) cam.rotation.y += (p.spin || 0) * 0.35;
  p.rl2 = (p.rl2 || 0) + ((p.cl ? 1 : 0) - (p.rl2 || 0)) * Math.min(1, dt * 9);
  cam.rotation.z = -p.lean * 0.13 + bx * 0.25 + p.rl2 * Math.sin(bob * 1.4) * 0.035;
  cam.rotation.x += p.rl2 * 0.12 - (p.fl || 0) * 0;
  hid += ((p.cov && p.cst === 'in' && !p.pk ? 1 : 0) - hid) * Math.min(1, dt * 12);
  rec = Math.max(0, rec - dt * 13);
  vm.visible = (!p.out || p.ot < 0.4) && (!MD() || !!p.wp) && STAGE !== 3;
  if (nvm) {
    nvm.visible = STAGE === 3 && !p.out && !!p.wp;
    if (nvm.visible) nvm.set(p.wp, rec, run0(p), bx, by, lkx, lky, p);
  }
  if (MD() && p.wp) vm.scale.z = WP[p.wp].len;
  else vm.scale.z = 1;
  const sw = 0.0011;
  lkx *= 0.8;
  lky *= 0.8;
  const rl = Math.max(p.rl ? Math.sin(clamp(1 - p.rl / 1.6, 0, 1) * Math.PI) : 0, hid),
    run = clamp((p.sp - 5) / 3, 0, 1);
  vm.position.set(gunHome.x - lkx * sw + bx * 0.5, gunHome.y + lky * sw + by * 0.6 - rl * 0.1 - run * 0.03, gunHome.z + rec * 0.014);
  vm.rotation.set(rec * 0.01 + rl * 0.45 - run * 0.12, 0.045 + rl * 0.5 + run * 0.35 - lkx * 0.002, rl * 0.5 + run * 0.12);
  if (G.shk > 0) {
    G.shk -= dt * 1.6;
    cam.position.y += Math.sin(G.t0 * 60) * 0.05 * G.shk;
    cam.rotation.z += Math.sin(G.t0 * 47) * 0.03 * G.shk;
  }
  ear.x = p.x;
  ear.z = p.z;
  ear.yaw = p.yaw;
}
/* 手裏剣とクナイ */
let star = null;
function drawStars() {
  if (!star) {
    const s = new T.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283,
        r = i % 2 ? 0.028 : 0.1;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new T.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }).translate(0, 0, -0.004).rotateX(Math.PI / 2);
    star = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xaab0bc, metalness: 0.85, roughness: 0.28, emissive: 0x30343c }), NB);
    star.frustumCulled = false;
    star.name = 'star';
  }
  if (star.parent !== W.root) W.root.add(star);
  let n = 0;
  for (const b of balls)
    if (b.on && !b.em && n < NB) {
      const d = b.p.distanceTo(cam.position),
        w = 1 + d * 0.045 + (b.rad || 0) * 9;
      Q.setFromEuler(new T.Euler(0, b.l * 44, 0));
      M.compose(b.p, Q, V2.setScalar(w));
      star.setMatrixAt(n++, M);
    }
  star.count = n;
  star.instanceMatrix.needsUpdate = true;
}
function drawBalls() {
  let n = 0;
  if (STAGE === 3) drawStars();
  else
    for (const b of balls)
      if (b.on && n < NB && !b.em) {
        V.copy(b.v).normalize();
        Q.setFromUnitVectors(Z, V);
        const d = b.p.distanceTo(cam.position),
          w = 0.0098 + d * 0.00055 + (b.rad || 0) * 0.7;
        M.compose(b.p, Q, V2.set(w, w, w * 2.4 + 0.05));
        bMesh.setMatrixAt(n, M);
        bMesh.setColorAt(n++, pc(b.s));
      }
  bMesh.count = n;
  bMesh.instanceMatrix.needsUpdate = true;
  if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
  n = 0;
  for (const q of puffs) {
    M.compose(q.p, Q.identity(), V2.setScalar(q.r * Math.min(1, q.l * 5)));
    puffM.setMatrixAt(n, M);
    puffM.setColorAt(n++, q.c);
    if (n >= 240) break;
  }
  puffM.count = n;
  puffM.instanceMatrix.needsUpdate = true;
  if (puffM.instanceColor) puffM.instanceColor.needsUpdate = true;
}
/* 地図：会場の形を先に1枚描いておき、人の位置だけ重ねる */
let mapB = null,
  mT = 0,
  aName = '';
const mc = $('mp'),
  mg = mc.getContext('2d');
function makeMap() {
  const w = 300,
    k = w / (FX * 2 + 2),
    h = Math.round((FZ * 2 + 2) * k);
  mapB = document.createElement('canvas');
  mapB.width = mc.width = w;
  mapB.height = mc.height = h;
  mc.style.aspectRatio = w + '/' + h;
  const g = mapB.getContext('2d'),
    X = (x) => (x + FX + 1) * k,
    Y = (z) => (z + FZ + 1) * k;
  g.fillStyle = 'rgba(40,48,26,.82)';
  g.fillRect(0, 0, w, h);
  if (STAGE === 2) {
    g.fillStyle = '#77756d';
    for (const [a, b, c, d] of [
      [-110, -31.4, 220, 6.8],
      [-65.5, -80, 4, 160],
      [61.5, -80, 4, 160],
      [-61.5, -47.6, 123, 3.8],
      [-61.5, 43.8, 123, 3.8],
    ])
      g.fillRect(X(a), Y(b), c * k, d * k);
  }
  if (STAGE === 3) {
    g.fillStyle = '#8a6a48';
    for (const [a, b, c, d] of [
      [-88, 13.4, 176, 4.4],
      [-2, -62, 4, 78],
      [-35.4, -60, 2.8, 120],
      [31.6, -46, 2.8, 106],
      [-63.4, -32, 2.8, 46],
      [-88, -32.2, 118, 2.4],
      [46, -22, 42, 2.4],
    ])
      g.fillRect(X(a), Y(b), c * k, d * k);
    g.strokeStyle = '#5f9ac0';
    g.lineWidth = 6.5 * k;
    g.beginPath();
    for (let z = -62; z <= 66; z += 2) g.lineTo(X(42 + Math.sin(z * 0.06) * 3.4), Y(z));
    g.stroke();
    g.fillStyle = '#3f6a35';
    g.fillRect(X(-88), Y(33), 46 * k, 31 * k);
  } else if (STAGE) {
    g.fillStyle = '#6b5940';
    g.fillRect(X(-33), Y(-13), 66 * k, 25 * k);
    g.fillStyle = '#77756d';
    g.fillRect(0, Y(-31.4), w, 6.8 * k);
    for (const s of [-1, 1]) g.fillRect(X(29.8 * s) - 1.8 * k, Y(-24.6), 3.6 * k, 48.6 * k);
    g.fillStyle = '#57503f';
    g.fillRect(0, Y(23.6), w, 4.8 * k);
  }
  for (const s of solids) {
    if (s.y1 < (STAGE >= 2 ? 1.3 : 0.75) || (STAGE === 3 && s.k !== 'roof' && (s.pl || (s.k === 'box' && s.y1 < 4)))) continue;
    if (s.k === 'roof') {
      g.fillStyle = '#d8cdb8';
      g.fillRect(X(s.x0), Y(s.z0), (s.x1 - s.x0) * k, (s.z1 - s.z0) * k);
      continue;
    }
    g.fillStyle = s.k === 'bal' ? '#3fc1bf' : s.k === 'cyl' ? '#6f8f4a' : s.y0 > 2 ? 'rgba(228,214,186,.55)' : '#efe6d2';
    if (s.k === 'cyl') {
      g.beginPath();
      g.arc(X(s.x), Y(s.z), s.r > 0.25 ? 4 : 2, 0, 7);
      g.fill();
    } else g.fillRect(X(s.x0), Y(s.z0), Math.max(2, (s.x1 - s.x0) * k), Math.max(2, (s.z1 - s.z0) * k));
  }
  mapB.X = X;
  mapB.Y = Y;
}
function drawMap() {
  mg.clearRect(0, 0, mc.width, mc.height);
  mg.drawImage(mapB, 0, 0);
  const dot = (p, c, r) => {
    mg.fillStyle = c;
    mg.beginPath();
    mg.arc(mapB.X(p.x), mapB.Y(p.z), r, 0, 7);
    mg.fill();
  };
  for (const p of P)
    if (!p.out && !p.gone && p !== me) {
      if (p.s === 0 && !MD()) dot(p, '#6cc6ff', 6);
      else if (p.sh) dot(p, '#ff4a3a', 7);
    }
  if (MD()) mapMD(mg);
  if (MD() && !G.watch && !me.out && !me.wp) for (const l of loot) if (l.k === 'w' && Math.hypot(l.x - me.x, l.z - me.z) < 45) dot(l, '#ffd60a', 5);
  const q = G.watch || me.out ? view : me;
  if (q) {
    mg.save();
    mg.translate(mapB.X(q.x), mapB.Y(q.z));
    mg.rotate(q.yaw);
    mg.fillStyle = '#ffd60a';
    mg.beginPath();
    mg.moveTo(12, 0);
    mg.lineTo(-8, 8);
    mg.lineTo(-4, 0);
    mg.lineTo(-8, -8);
    mg.fill();
    mg.restore();
    const n = !STAGE
      ? '競技場'
      : STAGE === 3
        ? (q.y || 0) > 2.4
          ? Math.hypot(q.x, q.z + 8) < 9
            ? '五重の塔'
            : '高い所'
          : q.x < -40 && q.z > 31
            ? '竹林'
            : Math.abs(q.x) < 24 && q.z > 33
              ? '修行場'
              : Math.hypot(q.x, q.z + 8) < 14
                ? '塔の広場'
                : q.x < -50 && q.z < -30
                  ? '言霊の社'
                  : Math.abs(q.x - 42) < 8
                    ? q.z < -48
                      ? '滝'
                      : '川'
                    : Math.abs(q.z - 15.6) < 9
                      ? '大通り'
                      : q.x > 48
                        ? '東の森'
                        : q.x < -66
                          ? '西の森'
                          : '里'
        : STAGE === 2 && (Math.abs(q.x) > 61 || Math.abs(q.z) > 43)
          ? q.z < -43
            ? q.x < 14
              ? '団地'
              : '公園'
            : q.z > 43 && Math.abs(q.x) < 62
              ? q.x > 0
                ? '倉庫'
                : 'コンテナ置き場'
              : q.x > 61
                ? q.z > 32
                  ? '林'
                  : '学校'
                : q.z > 44
                  ? '林'
                  : '集落'
          : q.z < -14.6
            ? '商店街'
            : q.z > 29 && Math.abs(q.x) > 16
              ? '杉林'
              : q.z > 32.4
                ? '神社'
                : q.z > 23
                  ? Math.abs(q.x) < 17
                    ? '無人駅'
                    : '線路'
                  : q.z > 13
                    ? '田んぼ'
                    : Math.abs(q.x) < 34
                      ? '校庭'
                      : '集落';
    if (n !== aName) {
      aName = n;
      $('an').textContent = n;
    }
  }
}
const REF = [
  { x: -6, z: -16.1 },
  { x: 7, z: 16.2 },
];
function draw(dt) {
  G.t0 = (G.t0 || 0) + dt;
  for (let i = puffs.length; i--;) {
    const q = puffs[i];
    q.l -= dt;
    q.v.y -= 9 * dt;
    q.p.addScaledVector(q.v, dt);
    if (q.l < 0 || q.p.y < 0) puffs.splice(i, 1);
  }
  frameCam(dt);
  const playing = G.phase !== 'menu' && G.phase !== 'load';
  bodies.forEach((b, i) => {
    const p = P[i],
      own = p === me && !G.watch && !document.body.classList.contains('spec');
    b.root.visible = (playing || i > 0) && (!own || (NJ() && !G.near)) && !p.gone;
    if (b.root.visible && STAGE && playing) {
      const dx = p.x - cam.position.x,
        dz = p.z - cam.position.z,
        d = Math.hypot(dx, dz);
      cam.getWorldDirection(V);
      b.sk = (b.sk || 0) + 1;
      if ((d > 9 && dx * V.x + dz * V.z < -2) || (d > 45 && b.sk % 2)) return;
    }
    if (!b.root.visible) return;
    b.update(p, dt, G.t0);
    W.aoM.setMatrixAt(
      bunkers.length + i,
      M.compose(V.set(p.x, 0.014 + (STAGE === 3 && playing ? ground(p.x, p.z, p.y) : 0), p.z), Q.identity(), V2.set(1.3, 1, 1.3)),
    );
  });
  refs.forEach((b, i) => {
    b.root.visible = STAGE < 2;
    if (!b.root.visible) return;
    const r = REF[i],
      f = P.reduce((s, p) => s + (p.out ? 0 : p.x), 0) / 8;
    const tx = clamp(f + (i ? 5 : -5), -18, 18),
      d = tx - r.x;
    r.sp = Math.abs(d) > 1 ? 1.4 : 0;
    if (r.sp) {
      r.x += Math.sign(d) * 1.4 * dt;
      r.mv = d > 0 ? 0 : Math.PI;
    }
    r.yaw = i ? -Math.PI / 2 : Math.PI / 2;
    b.update(Object.assign(r, { out: true, c: 0, ref: true }), dt, G.t0);
  });
  W.aoM.instanceMatrix.needsUpdate = true;
  if (STAGE >= 2) drawMD(dt, playing);
  drawBalls();
  W.cheer(Math.min(1, G.cheer));
  crowd(Math.min(1, G.cheer));
  W.tick(G.t0, dt);
  const left = Math.max(0, G.LIMIT - G.clock),
    c = ((left / 60) | 0) + ':' + String((left % 60) | 0).padStart(2, '0');
  if (STAGE < 2) W.board(G.score[0], G.score[1], c);
  if (playing) {
    if (!MD()) {
      $('ck').textContent = c;
      $('am').textContent = me.rl ? '補給中' : me.ammo;
    }
    const xh = OPT.help > 0 || OPT.auto;
    $('x').classList.toggle('on', xh && !!assist && !me.out);
    $('x').classList.toggle('lk', xh && !!G.lock && !me.out);
    thT = Math.max(0, thT - dt);
    $('th').style.opacity = me.out ? 0 : Math.min(1, thT * 2);
    if (thO && thT > 0) $('th').style.transform = `rotate(${wrap(Math.atan2(thO.z - me.z, thO.x - me.x) - me.yaw)}rad)`;
    kn -= dt;
    if (kn <= 0) {
      kn = 0.15;
      for (const o of P)
        if (o.s !== 0) {
          o.kn = !o.out && (!!G.prac || known(o));
          const w = G.watch || me.out;
          o.sh = !o.out && (G.prac || ((OPT.mark || w) && (o.kn || reveal(o))) || (NJ() && !G.watch && !me.out && o.kn && !hiddenP(o)) || (MD() && G.radT > 0));
          o.mk.visible = !!o.sh;
        }
    }
    $('sp').style.width = (G.mine ? (G.pw / (G.pm || 100)) * 100 : G.spirit * 100) + '%';
    mT -= dt;
    if (mT <= 0) {
      mT = 0.1;
      drawMap();
    }
  }
  if (!hi) rd.shadowMap.needsUpdate = fr++ % 3 === 0;
  rd.render(scene, cam);
}
let last = 0,
  acc = 0,
  slow = 0,
  cnt = 0;
function loop(t) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.25, (t - last) / 1000 || 0.016);
  last = t;
  acc += dt;
  let n = 0;
  while (acc >= 1 / 60 && n++ < 16) {
    if (!G.pause) {
      sim(1 / 60);
      if (G.mine && me.out && G.phase === 'play') {
        sim(1 / 60);
        sim(1 / 60);
        sim(1 / 60);
      }
    }
    acc -= 1 / 60;
  }
  if (n >= 16) acc = 0;
  draw(G.pause ? 0 : dt);
  if (G.pause || dt > 0.2 || ad.lock) return;
  if (ad.skip > 0) {
    ad.skip--;
    return;
  }
  slow += dt;
  if (++cnt === 45) {
    const f = slow / 45;
    cnt = slow = 0;
    if (ad.prev && f > ad.prev * 0.9) {
      qual = ad.q;
      ad.lock = true;
      size();
      return;
    } // 下げても効かなかったので戻す
    if (f > 0.024 && qual > 0.62) {
      ad.prev = f;
      ad.q = qual;
      qual = Math.max(0.62, qual * 0.8);
      ad.skip = 8;
      size();
    } else ad.prev = 0;
  }
}

const note = (t) => {
  $('nt').textContent = t;
  $('nt').className = 'on';
  clearTimeout(note.t);
  note.t = setTimeout(() => ($('nt').className = ''), 1400);
};
/* ---------- 起動 ---------- */
Body.prototype.mark = function (c) {
  if (!this.sm) {
    this.sm = [];
    for (let i = 0; i < 3; i++) {
      const s = new T.Mesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ roughness: 0.25 }));
      s.visible = false;
      this.sm.push(s);
    }
    this.b.Spine2.add(this.sm[0]);
    this.b.Head.add(this.sm[1]);
    this.b.Spine1.add(this.sm[2]);
  }
  this.sm.forEach((s, i) => {
    s.material.color.copy(c);
    s.visible = true;
    s.position.set(R(-7, 7), i === 1 ? R(8, 14) : R(0, 12), i === 1 ? R(8, 10) : 13);
    s.scale.set(R(4, 8), R(4, 8), 2.4);
  });
};
Body.prototype.clean = function () {
  this.sm?.forEach((s) => (s.visible = false));
  this.by = null;
};
/* 選手の体。player.json の1行目が目次、2行目からが数字の表。目次どおりに並べて読み込む */
async function loadPlayer() {
  const res = await fetch('player.json');
  if (!res.ok) throw new Error('player.json');
  const [head, ...rows] = await res.json(),
    kind = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array },
    width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const bin = new ArrayBuffer(head.buffers[0].byteLength);
  head.accessors.forEach((a, i) => {
    const v = head.bufferViews[a.bufferView],
      A = kind[a.componentType],
      w = width[a.type],
      step = (v.byteStride || w * A.BYTES_PER_ELEMENT) / A.BYTES_PER_ELEMENT,
      out = new A(bin, v.byteOffset, Math.floor(v.byteLength / A.BYTES_PER_ELEMENT));
    for (let n = 0; n < a.count; n++) for (let k = 0; k < w; k++) out[n * step + k] = rows[i][n * w + k];
  });
  let text = JSON.stringify(head);
  while (new TextEncoder().encode(text).length % 4) text += ' ';
  const js = new TextEncoder().encode(text),
    glb = new ArrayBuffer(28 + js.length + bin.byteLength),
    d = new DataView(glb);
  [0x46546c67, 2, glb.byteLength, js.length, 0x4e4f534a].forEach((v, i) => d.setUint32(i * 4, v, true));
  new Uint8Array(glb, 20, js.length).set(js);
  d.setUint32(20 + js.length, bin.byteLength, true);
  d.setUint32(24 + js.length, 0x004e4942, true);
  new Uint8Array(glb, 28 + js.length).set(new Uint8Array(bin));
  return new GLTFLoader().parseAsync(glb, '');
}
let refTex = null,
  loadW = null,
  gunGeo = null,
  nvm = null;
function ready() {
  SP = findSpots(FX, FZ);
  if (STAGE >= 2) SP = reach(SP);
  G.lk = links();
  makeMap();
}
function scatter() {
  clearMD();
  P.forEach((p, i) => {
    p.out = p.gone = p.dummy = false;
    p.m = null;
    const L = SP.filter(
        (q) => q.fx === (i < 5 ? 1 : -1) && (STAGE ? Math.abs(q.x) < 18 && Math.abs(q.z + 27) < 9 : true) && !P.some((o) => o !== p && o.spot === q),
      ),
      q = pick(L.length ? L : SP);
    p.spot = q;
    p.x = q.x;
    p.z = q.z;
    p.c = q.c;
    p.yaw = Math.atan2(q.fz, q.fx);
    p.sp = 0;
  });
}
async function loadStage(n) {
  if (n === STAGE) return;
  clearMD();
  $('wait').className = 'on';
  await new Promise((r) => setTimeout(r, 60));
  W.dispose();
  if (n < 2 && refTex) await refTex();
  W = await buildWorld(rd, scene, { hi }, loadW, n);
  ready();
  if (G.phase === 'menu') scatter();
  $('wait').className = '';
  acc = 0;
}
(async () => {
  const bar = $('bar');
  let got = 0;
  const tick = () => {
    got++;
    bar.style.animation = 'none';
bar.style.width = Math.min(100, 30 + (got / (OPT.stage === 3 ? 6 : OPT.stage === 2 ? 7 : 8)) * 70) + '%';
  };
  const tl = new T.TextureLoader(),
    load = (u) =>
      new Promise((r, j) =>
        tl.load(
          u,
          (t) => {
            tick();
            r(t);
          },
          undefined,
          () => j(new Error(u)),
        ),
      );
  await Promise.race([
    Promise.all([
      document.fonts.load(
        '900 40px "Dela Gothic One"',
        '一発アウト言もん勝ち助け藍対緋当たったら、負け。IPPATSU0123456789:喫茶もや理容カミシモ電器のミライ堂酒たぬきやナオル薬局駄菓子ひとつぶ豆腐しろ写真ハイ文具けごむ金物トンカ手芸いとそば一枚米ふくら時計チクタ花さくや本よみちあさつめた〜い',
      ),
    ]),
    new Promise((r) => setTimeout(r, 1200)),
  ]).catch(() => {});
  size();
  loadW = load;
  const [w, gl, ai, hi_, rf, bn] = await Promise.all([
    buildWorld(rd, scene, { hi }, load, OPT.stage),
    loadPlayer().then((g) => (tick(), g)),
    load('ai.jpg'),
    load('hi.jpg'),
    OPT.stage < 2 ? load('ref.jpg') : null,
    load('body_n.jpg'),
  ]);
  W = w;
  ready();
  const cloth = (t) => {
    t.colorSpace = T.SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = 4;
    return t;
  };
  for (const t of [ai, hi_, rf]) if (t) cloth(t);
  bn.flipY = false;
  const mk = (t) => new T.MeshStandardMaterial({ map: t, normalMap: bn, roughness: 0.72, metalness: 0.05, envMapIntensity: 1.1 });
  const mats = [mk(ai), mk(hi_), mk(rf || hi_)];
  if (!rf)
    refTex = async () => {
      refTex = null;
      mats[2].map = cloth(await load('ref.jpg'));
      mats[2].needsUpdate = true;
    };
  mats.visor = new T.MeshStandardMaterial({ color: 0x16110c, metalness: 0.95, roughness: 0.08, envMapIntensity: 2 });
  const geo = (gunGeo = gunGeos());
  P.forEach((p) => {
    place(p);
    const b = new Body(gl, mats, geo, p.s);
    scene.add(b.root);
    bodies.push(b);
  });
  for (let i = 0; i < 2; i++) {
    const b = new Body(gl, mats, geo, 2);
    scene.add(b.root);
    refs.push(b);
  }
  vm = makeGun(geo, 0, true);
  cam.add(vm);
  placeGun();
  nvm = ninjaHand((w) => NICO[w]);
  cam.add(nvm);
  bodies.forEach((b, i) => {
    if (i < 10) b.dress(i ? PC[i] : new T.Color('#c9281e'));
  });
  bMesh = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial(), NB);
  puffM = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshStandardMaterial({ roughness: 0.3 }), 240);
  for (const m of [bMesh, puffM]) {
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
  }
  // 味方の目印
  const [c, g] = [document.createElement('canvas')].map((c) => {
    c.width = c.height = 64;
    return [c, c.getContext('2d')];
  })[0];
  g.fillStyle = '#5cc4ff';
  g.strokeStyle = '#07203a';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(10, 16);
  g.lineTo(54, 16);
  g.lineTo(32, 48);
  g.closePath();
  g.stroke();
  g.fill();
  const sm = new T.SpriteMaterial({ map: tex(c), depthTest: false, sizeAttenuation: false });
  for (let i = 0; i < 5; i++) {
    const s = new T.Sprite(sm);
    s.scale.setScalar(0.022);
    s.position.y = 2.05;
    bodies[i].root.add(s);
    P[i].al = s;
  }
  {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#ff4a3a';
    g.strokeStyle = '#3a0805';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(10, 16);
    g.lineTo(54, 16);
    g.lineTo(32, 48);
    g.closePath();
    g.stroke();
    g.fill();
    const m = new T.SpriteMaterial({ map: tex(c), depthTest: false, sizeAttenuation: false });
    for (let i = 1; i < 10; i++) {
      const k = new T.Sprite(m);
      k.scale.setScalar(0.03);
      k.position.y = 2.05;
      k.visible = false;
      bodies[i].root.add(k);
      P[i].mk = k;
    }
  }
  scatter();
  await Promise.race([rd.compileAsync(scene, cam), new Promise((r) => setTimeout(r, 3500))]).catch(() => {});
  clearTimeout(window.__slow);
  G.phase = 'menu';
  $('ld').remove();
  $('menu').className = 'on';
  document.body.classList.add('ready');
  addEventListener('resize', () => {
    if (document.activeElement?.tagName === 'TEXTAREA') return;
    home();
    LK.id = null;
    size();
  });
  if (test)
    window.__k = {
      solids,
      free,
      vaultAt,
      vault,
      useBag,
      castNew,
      full,
      how,
      setSample(f) {
        sample = f;
      },
      low,
      over,
      lockOn,
      castMe,
      hitMon,
      boom,
      get LK() {
        return LCK;
      },
      climbable,
      bub,
      cut,
      push,
      NJ,
      blast,
      jump,
      vert,
      ground,
      get nvm() {
        return nvm;
      },
      hurt,
      falls,
      giveHelp,
      helpGuess,
      G,
      P,
      sim,
      draw,
      begin,
      point,
      rd,
      scene,
      cam,
      me,
      balls,
      bodies,
      get W() {
        return W;
      },
      MD,
      loot,
      mons,
      useMD,
      openMod,
      doMod,
      setMod,
      startMD,
      zoneR,
      fit,
      get SP() {
        return SP;
      },
      blocked,
      hitAt,
      path,
      loadStage,
      size,
      q: () => [pr, qual, UI, VW, VH],
      setCr,
      K,
      fireKey(v) {
        trig = v;
      },
      J,
      practice,
      cover,
      OPT,
      setCov,
      pause,
      resume,
      quit,
    };
  else
    requestAnimationFrame((t) => {
      last = t;
      loop(t);
    });
})().catch((e) => {
  $('ld').innerHTML = '<p>読み込めませんでした。通信状態を確かめて、開き直してください。</p>';
  console.error(e);
});
const shut = () => $('opt').classList.remove('on', 'mo'),
  start = async (w) => {
    G.wa = false;
    audioOn();
    shut();
    await loadStage(OPT.stage);
    if (OPT.stage >= 2 && !w) {
      $('menu').className = '';
      openMod(true);
    } else begin(OPT.lv, w);
  };
$('go').onclick = () => {
  if (OPT.done) start(false);
  else {
    audioOn();
    practice();
  }
};
$('gw').onclick = async () => {
  audioOn();
  shut();
  await loadStage(OPT.stage);
  $('menu').className = '';
  G.wa = true;
  openMod(true);
};
$('see').onclick = () => start(true);
$('pr').onclick = () => {
  audioOn();
  shut();
  practice();
};
$('sk').onclick = endPrac;
