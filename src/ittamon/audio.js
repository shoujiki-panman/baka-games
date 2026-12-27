// 音はすべてその場で合成。距離と方向で聞こえ方が変わる
let C, out, noise, crowdG, crowdF;
export const ear = { x: 0, z: 0, yaw: 0 };
export function audioOn() {
  if (C) {
    C.resume();
    return;
  }
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  C = new A();
  const cp = C.createDynamicsCompressor();
  cp.threshold.value = -14;
  cp.ratio.value = 5;
  out = C.createGain();
  out.gain.value = 0.85;
  out.connect(cp).connect(C.destination);
  noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 観客のざわめきと風
  const mk = (f, q, g) => {
    const s = C.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    s.playbackRate.value = 0.6 + Math.random() * 0.3;
    const b = C.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    const G = C.createGain();
    G.gain.value = g;
    s.connect(b).connect(G).connect(out);
    s.start();
    return [G, b];
  };
  mk(180, 0.4, 0.05);
  [crowdG, crowdF] = mk(620, 0.7, 0.035);
  const x = mk(1300, 1.2, 0.012);
}
export const mute = (m) => {
  if (out) out.gain.value = m ? 0 : 0.85;
};
export const crowd = (v) => {
  if (C) crowdG.gain.setTargetAtTime(0.03 + v * 0.3, C.currentTime, v > 0.3 ? 0.12 : 0.8);
};
let live = 0;
function voice(o, dur, pos, vol) {
  // pos:{x,z} なしなら自分の音
  if (live > 22 && vol < 0.5) return null;
  const G = C.createGain();
  let t = C.currentTime + 0.001,
    g = vol,
    n = G;
  if (pos) {
    const dx = pos.x - ear.x,
      dz = pos.z - ear.z,
      D = Math.hypot(dx, dz);
    g *= 1 / (1 + D * 0.13);
    t += D / 343;
    const p = C.createStereoPanner(),
      a = Math.atan2(dz, dx) - ear.yaw;
    p.pan.value = Math.sin(a) * Math.min(0.9, D * 0.4);
    const f = C.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = Math.max(900, 14000 - D * 330) * (Math.cos(a) < -0.2 ? 0.6 : 1);
    G.connect(f).connect(p).connect(out);
  } else G.connect(out);
  live++;
  setTimeout(() => live--, (dur + 0.2) * 1000);
  return [G, t, g];
}
function hiss(G, t, g, f, q, dur, type = 'bandpass', f2) {
  const s = C.createBufferSource();
  s.buffer = noise;
  const b = C.createBiquadFilter();
  b.type = type;
  b.frequency.setValueAtTime(f, t);
  if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  b.Q.value = q;
  const e = C.createGain();
  e.gain.setValueAtTime(g, t);
  e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(b).connect(e).connect(G);
  s.start(t, Math.random() * 1.8, dur + 0.02);
}
function tone(G, t, g, f, f2, dur, type = 'sine') {
  const s = C.createOscillator();
  s.type = type;
  s.frequency.setValueAtTime(f, t);
  s.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const e = C.createGain();
  e.gain.setValueAtTime(g, t);
  e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(e).connect(G);
  s.start(t);
  s.stop(t + dur + 0.02);
}
const S = {
  whee(G, t, g) {
    const s = C.createOscillator(),
      e = C.createGain();
    s.type = 'triangle';
    s.frequency.setValueAtTime(420, t);
    s.frequency.exponentialRampToValueAtTime(1900, t + 1.2);
    e.gain.setValueAtTime(g * 0.35, t);
    e.gain.exponentialRampToValueAtTime(0.001, t + 1.7);
    s.connect(e).connect(G);
    s.start(t);
    s.stop(t + 1.8);
    tone(G, t, g * 1.2, 180, 60, 0.18);
    hiss(G, t, g, 1200, 0.6, 0.12, 'bandpass', 300);
  },
  kira(G, t, g) {
    [1568, 2093, 2637, 3136].forEach((f, i) => tone(G, t + i * 0.06, g * 0.3, f, f, 0.5));
  },
  don(G, t, g) {
    tone(G, t, g * 1.5, 95, 38, 0.32);
    hiss(G, t, g * 0.5, 400, 0.6, 0.1);
  },
  boom(G, t, g) {
    tone(G, t, g * 1.6, 120, 26, 1.1);
    hiss(G, t, g * 1.5, 900, 0.5, 0.9, 'lowpass', 90);
    hiss(G, t + 0.02, g * 0.7, 3000, 0.6, 0.25);
  },
  throw(G, t, g) {
    hiss(G, t, g * 0.55, 2600, 2.2, 0.11, 'bandpass', 900);
    tone(G, t, g * 0.12, 2400, 1500, 0.05, 'triangle');
  },
  jump(G, t, g) {
    hiss(G, t, g * 0.35, 700, 1, 0.14, 'bandpass', 1700);
    tone(G, t, g * 0.4, 260, 720, 0.16, 'sine');
  },
  shot(G, t, g) {
    const r = 0.92 + Math.random() * 0.16;
    hiss(G, t, g * 0.9, 2300 * r, 0.8, 0.045);
    hiss(G, t + 0.004, g * 0.5, 5200 * r, 0.7, 0.07, 'highpass');
    tone(G, t, g * 0.9, 230 * r, 70, 0.06);
    tone(G, t + 0.022, g * 0.16, 900 * r, 500, 0.02, 'square');
  },
  thud(G, t, g) {
    tone(G, t, g * 1.1, 150 + Math.random() * 60, 55, 0.13);
    hiss(G, t, g * 0.6, 900, 0.8, 0.05);
  },
  splat(G, t, g) {
    hiss(G, t, g, 1500, 0.7, 0.09, 'bandpass', 420);
    tone(G, t, g * 0.5, 320, 110, 0.07);
  },
  whiz(G, t, g) {
    hiss(G, t, g * 0.7, 3800, 5, 0.13, 'bandpass', 1500);
  },
  hit(G, t, g) {
    tone(G, t, g * 1.3, 190, 48, 0.2);
    hiss(G, t, g * 1.2, 1100, 0.6, 0.16, 'bandpass', 300);
    hiss(G, t + 0.03, g * 0.5, 4200, 0.6, 0.12);
  },
  step(G, t, g) {
    hiss(G, t, g * 0.5, 520 + Math.random() * 200, 0.8, 0.07);
    hiss(G, t + 0.03, g * 0.18, 2600, 0.8, 0.05);
  },
  beep(G, t, g) {
    tone(G, t, g * 0.4, 880, 880, 0.13, 'square');
  },
  horn(G, t, g) {
    for (const f of [392, 494, 587]) tone(G, t, g * 0.22, f, f * 0.99, 0.95, 'sawtooth');
  },
  reload(G, t, g) {
    for (let i = 0; i < 14; i++) hiss(G, t + i * 0.03 + Math.random() * 0.02, g * 0.35, 2600 + Math.random() * 2200, 3, 0.03);
    tone(G, t + 0.55, g * 0.3, 1200, 600, 0.03, 'square');
  },
  tick(G, t, g) {
    tone(G, t, g * 0.6, 1500, 900, 0.04, 'triangle');
  },
  clap(G, t, g) {
    for (let i = 0; i < 5; i++) hiss(G, t + Math.random() * 0.1, g * 0.35, 1300 + Math.random() * 900, 1.4, 0.05);
  },
};
export function play(k, vol = 0.5, pos) {
  if (!C || C.state !== 'running') return;
  const r = voice(k, k === 'horn' || k === 'whee' ? 1.8 : 0.6, pos, vol);
  if (r) S[k](r[0], r[1], r[2]);
}

export const hush = (h) => {
  if (C) h ? C.suspend() : C.resume();
};
