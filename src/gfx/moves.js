// How people move. Feet are placed by the distance walked, so they never slide; hands reach for places, and the elbows and knees follow.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './kit.js';
import { SIDE, LEN } from './people.js';
import { MOODS } from './face.js';

const V = THREE.Vector3, Q = THREE.Quaternion, TAU = Math.PI * 2, NONE = {}, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), pick = (a) => a[Math.floor(Math.random() * a.length)];

// ---------- where hands go. Measured from the chest: [out to that hand's own side, up, forward]. 0 is the right hand, 1 the left. ----------
// p place, f where fingers point, n where the palm faces, e where the elbow points, c finger curl, i index finger curl
const H = (p, f, n, c = 0.25, i = c, e = [0.35, -0.6, -0.7]) => ({ p, f, n, c, i, e }), both = (h) => [h, h];
const sin = Math.sin, POSES = {
  open: (t) => [H([0.2, 0.0 + sin(t * 3) * 0.012, 0.24], [0.35, 0.2, 0.9], [-0.1, 1, -0.1], 0.2)],
  offer: (t) => both(H([0.17, -0.02 + sin(t * 2.6) * 0.014, 0.24], [0.4, 0.2, 0.9], [-0.15, 1, 0], 0.2)),
  teach: (t) => [H([0.17, 0.22 + sin(t * 4) * 0.012, 0.17], [-0.05, 1, 0.12], [-0.2, 0, 1], 1.7, 0.05)],
  heart: () => [H([0.0, 0.06, 0.155], [-1, 0.28, 0.05], [0, 0, -1], 0.12)],
  shrug: (t) => both(H([0.27, 0.05 + sin(t * 2) * 0.01, 0.16], [0.85, 0.15, 0.5], [0, 1, 0.1], 0.2)),
  namaste: () => both(H([0.02, 0.08, 0.2], [-0.05, 1, 0.12], [-1, 0, 0], 0.03, 0.03, [0.9, -0.5, -0.1])),
  wave: (t) => [H([0.34 + sin(t * 11) * 0.03, 0.34, 0.1], [sin(t * 11) * 0.4 + 0.1, 1, 0.05], [0, 0, 1], 0.06)],
  cross: () => [H([-0.1, 0.03, 0.18], [-1, 0.2, -0.35], [0, 0, -1], 0.35, 0.35, [0.6, -0.8, 0.1]), H([-0.09, -0.015, 0.15], [-1, 0.1, -0.3], [0, 0, -1], 0.35, 0.35, [0.6, -0.8, 0.1])],
  hips: () => both(H([0.185, -0.17, 0.045], [-0.45, -0.7, 0.35], [-1, 0.1, 0], 0.5, 0.5, [1, 0.1, -0.5])),
  back: () => both(H([0.045, -0.17, -0.165], [-0.8, -0.6, 0], [0, 0, -1], 0.5, 0.5, [1, -0.1, -0.5])),
  clasp: () => [H([0.035, -0.11, 0.195], [-0.85, -0.5, 0.1], [0, 0.1, -1], 0.5), H([0.03, -0.12, 0.17], [-0.85, -0.5, 0.1], [0, 0.1, -1], 0.5)],
  think: () => [H([0.03, 0.14, 0.24], [-0.35, 0.9, -0.05], [-0.4, 0, -1], 1.2, 0.35), H([-0.05, -0.02, 0.17], [-1, 0.1, 0], [0, 0.6, -0.6], 0.4)],
  rub: (t) => both(H([0.03, 0.02 + sin(t * 9) * 0.012, 0.215 + sin(t * 9) * 0.01], [-0.35, 0.5, 0.8], [-1, 0, 0], 0.3, 0.3, [0.9, -0.4, -0.2])),
  point: () => [H([0.05, 0.15, 0.32], [-0.12, 0.05, 1], [-0.7, -0.7, 0], 1.7, 0)],
  fist: (t) => [H([0.19, 0.17 + sin(t * 8) * 0.03, 0.2], [0, 1, 0.15], [-0.5, 0, -0.8], 1.8)],
  cheer: (t) => both(H([0.31, 0.4 + sin(t * 9) * 0.03, 0.08], [0.15, 1, 0], [0, 0, 1], 0.15)),
  brow: (t) => [H([0.25 + sin(t * 4) * 0.02, 0.36, 0.16 + sin(t * 4) * 0.02], [-0.55, 0.75, 0.3], [-0.6, -0.1, -0.7], 0.25, 0.25, [1, -0.3, 0])],
  shade: () => [H([0.255, 0.4, 0.17], [-0.62, 0.35, 0.65], [-0.2, -0.9, 0.2], 0.06, 0.06, [1, -0.25, 0])],
  twirl: (t) => [H([0.1 + sin(t * 5) * 0.012, 0.29, 0.27], [-0.5, 0.8, -0.1], [-0.6, 0, -0.8], 1.3, 0.8)],
  coin: (t) => [H([0.12, 0.02 + Math.max(0, sin(t * 4)) * 0.05, 0.23], [-0.2, 0.2, 1], [0, 1, 0], 0.5)],
  read: (t) => [H([0.05 + 0.02 * sin(t * 0.9), 0.02, 0.245], [-0.5, 0.1, 0.8], [-0.2, -0.9, 0], 0.7, 0.1), H([0.035, -0.02, 0.23], [-0.5, 0.05, 0.85], [0, 0.95, -0.3], 0.25)],
  book: () => [, H([0.1, -0.06, 0.18], [-0.6, -0.3, 0.7], [-0.9, 0.4, -0.2], 0.6)],
  float: (t) => [H([0.2 + sin(t * 1.4) * 0.05, 0.16 + sin(t * 1.4 + 1) * 0.1, 0.2], [0.35, 0.6 + sin(t * 1.4) * 0.5, 0.6], [0.2, 0.3 * sin(t * 1.4), 1], 0.12), H([0.2 - sin(t * 1.4) * 0.05, 0.16 - sin(t * 1.4 + 1) * 0.1, 0.2], [0.35, 0.6 - sin(t * 1.4) * 0.5, 0.6], [0.2, -0.3 * sin(t * 1.4), 1], 0.12)],
  hammer: (t) => { const h = (t * 0.85) % 1, up = h < 0.62 ? smooth(0, 0.55, h) : 1 - smooth(0.62, 0.74, h), a = up * 1.75; return [H([lerp(0.03, 0.12, up), lerp(-0.05, 0.3, up), lerp(0.23, 0.07, up)], [0, -Math.cos(a), sin(a)], [-1, 0, 0], 1.75), H([0.09, -0.1, 0.22], [-0.4, -0.5, 0.8], [-0.7, -0.6, 0], 0.9)]; },
};
const TALK = { calm: ['open', 'heart', 'offer', 'teach'], happy: ['offer', 'fist', 'heart', 'open', 'cheer'], joy: ['cheer', 'offer'], worried: ['clasp', 'heart', 'offer', 'think'], stern: ['point', 'hips', 'open', 'cross'], angry: ['fist', 'point', 'hips'], curious: ['think', 'shrug', 'open'] };
/** The feeling of a line of speech, from its words and the kind of person saying it. */
export function moodOf(text, L = NONE) {
  const s = text.toLowerCase(); if (/\b(sorry|afraid|scared|worried|worry|frightened|lost|alone|cannot|can't|tired|ashamed|cry|crying|sad|please|trembl\w*|terrible|poor)\b/.test(s) && !L.stern) return 'worried'; if (L.stern) return s.includes('!') ? 'angry' : 'stern'; if (/!/.test(s)) return 'happy'; if (/\?/.test(s)) return 'curious'; return 'calm';
}

// ---------- jointed limbs ----------
const a1 = new V(), a2 = new V(), a3 = new V(), a4 = new V(), n1 = new V(), z1 = new V(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q1 = new Q(), q2 = new Q(), hq = new Q(), ROOT = new THREE.Matrix4();
const face = (q, dir, zs) => { z1.crossVectors(n1, dir).multiplyScalar(zs); a4.copy(dir).negate(); a3.crossVectors(a4, z1); return q.setFromRotationMatrix(M.makeBasis(a3, a4, z1)); };
/** Bends a two-part limb so its end lands on `to` (from the joint, in the parent's space), with the middle joint towards `pole`. Leaves the limb's turn in q1 and q2. */
function reach(A, B, la, lb, to, pole, zs) {
  const d = clamp(to.length(), Math.abs(la - lb) + 0.03, la + lb - 0.0015), dir = a1.copy(to).normalize(), c = (la * la + d * d - lb * lb) / (2 * la * d), s = Math.sqrt(Math.max(0, 1 - c * c)); n1.crossVectors(dir, pole); if (n1.lengthSq() < 1e-6) n1.set(-1, 0, 0); n1.normalize(); const perp = a2.crossVectors(n1, dir);
  const up = new V().copy(dir).multiplyScalar(c).addScaledVector(perp, s), lo = new V().copy(dir).multiplyScalar(d).addScaledVector(up, -la).normalize(); face(q1, up, zs); face(q2, lo, zs); A.quaternion.copy(q1); B.quaternion.copy(q1).invert().multiply(q2);
}

const spring = (s, to, dt, k = 95, c = 9) => { s.v += ((to - s.a) * k - s.v * c) * dt; s.a += s.v * dt; return s.a; }, S1 = () => ({ a: 0, v: 0 });
const begin = (P, m, t) => ({ t, yaw: m.rotation.y, turn: 0, v0: 0, acc: 0, ph: Math.random(), steps: 0, side: 0, air: 0, sq: 0, sv: 0, ly: 0, lp: 0, wy: 0, wp: 0, wt: 0, nb: t + 1 + Math.random() * 3, idle: t + 2 + Math.random() * 5, g: null, gt: 0, gEnd: 0, bow: 0, down: 0, h: [0, 1].map(() => ({ w: 0, p: new V(), f: new V(0, -1, 0), n: new V(), e: new V(), c: 0.3, i: 0.3 })), sp: Array.from({ length: 11 }, S1) });
const state = (m, t = 0) => (m.userData.s ??= begin(m.userData, m, t));

/** Starts a person talking. Their face and hands follow the feeling of the words. */
export function speak(m, text) { if (!m.userData.person) return; const s = state(m); s.mood = moodOf(text, m.userData.look); s.saying = s.mouth = true; s.gt = 0; }
/** The words are all on screen: the mouth rests, the hands finish. */
export function pause(m) { const s = m.userData.s; if (s) s.mouth = false; }
export function hush(m) { const s = m.userData.s; if (s && s.saying) { s.saying = s.mouth = false; s.mood = null; s.g = null; } }
export function gesture(m, g, secs = 1.6, mood) { const s = state(m); s.g = g; s.gEnd = s.t + secs; if (mood) { s.mood = mood; s.moodEnd = s.gEnd + 0.8; } }
export const steps = (m) => m.userData.s?.steps ?? 0;

/**
 * Moves one person to where they should be at time t.
 * speed: ground covered per second. air: off the ground. o: { vy, look: point to look at, ground(x, z), busy: at their own work }
 */
export function animatePerson(m, t, speed = 0, air = false, o = NONE) {
  const P = m.userData, B = P.B, L = P.look, S = state(m, t), first = S.t === t, dt = clamp(t - S.t, 0, 0.05), ease = (r) => 1 - Math.exp(-dt * r), size = (L.scale ?? 1) * m.scale.x; S.t = t;
  const tr = dt ? clamp(wrap(m.rotation.y - S.yaw) / dt, -12, 12) : 0; S.yaw = m.rotation.y; S.turn += (tr - S.turn) * ease(10); S.acc += ((dt ? clamp((speed - S.v0) / dt, -40, 40) : 0) - S.acc) * ease(9); S.v0 = speed;
  const v = speed, go = smooth(0.05, 0.9, v), run = smooth(5.6, 8, v), jog = smooth(2, 5, v), shuffle = (1 - go) * smooth(0.45, 1.5, Math.abs(S.turn)) * (air ? 0 : 1), tm = t + P.bob;

  // stride: a foot stays put for `duty` of each cycle while the body travels `span` over it
  const duty = v < 2 ? lerp(0.62, 0.46, v / 2) : v < 5.2 ? lerp(0.46, 0.26, (v - 2) / 3.2) : lerp(0.26, 0.19, clamp((v - 5.2) / 3.4)), span = v < 2 ? lerp(0.3, 0.5, v / 2) : lerp(0.5, 0.6, clamp((v - 2) / 3.2)); const was = S.ph; if (!air) S.ph += (v * dt * duty) / (span * size) + shuffle * dt * 1.9;
  if (go > 0.3 && !air) for (const i of [0, 1]) if (Math.floor(S.ph + i * 0.5) > Math.floor(was + i * 0.5)) { S.steps++; S.side = i; }
  if (S.was && !air) { S.sv = -2.4; S.steps++; } S.was = air; S.air += ((air ? 1 : 0) - S.air) * ease(air ? 22 : 26); S.sv += (-190 * S.sq - 17 * S.sv) * dt; S.sq += S.sv * dt;
  const fall = air ? smooth(3, -4, o.vy ?? 0) : 1, cyc = S.ph * TAU, lead = Math.cos(cyc) * go, mid = Math.cos(2 * (cyc - duty * Math.PI)), lift = lerp(0.05, 0.14, jog) + run * 0.1, w = Math.max(go, shuffle);

  // what the hands and face are up to
  if (S.moodEnd && t > S.moodEnd) S.mood = S.moodEnd = null;
  if (S.saying) { if (S.mouth ? t > S.gt : S.g && t > S.gt + 0.5) { S.g = S.mouth ? pick((L.talk && Math.random() < 0.55 ? L.talk : TALK[S.mood]).filter((x) => x !== S.g && !(L.old && x === 'cheer'))) : null; S.gt = t + 1.4 + Math.random() * 1.3; } }
  else if (S.g && t > S.gEnd) S.g = null; else if (!S.g && L.idles && !go && !o.look && t > S.idle) { S.g = pick(L.idles); S.gEnd = t + 1.8 + Math.random() * 1.4; S.idle = S.gEnd + 3 + Math.random() * 5; }
  const work = !S.saying && !S.g && !go && !o.look ? L.work : null, g = air ? null : S.g || work || (go > 0.4 ? null : L.rest), pose = POSES[g]?.(tm), rest = L.rest && go < 0.4 && !air && g !== L.rest ? POSES[L.rest](tm) : null;
  S.bow += ((S.g === 'namaste' ? 0.24 : work === 'hammer' ? 0.16 + 0.1 * (1 - smooth(0, 0.3, Math.abs(((tm * 0.85) % 1) - 0.74))) : 0) - S.bow) * ease(8);

  // looking about
  let ty, tp; if (o.look) { const dx = o.look.x - m.position.x, dz = o.look.z - m.position.z; ty = clamp(wrap(Math.atan2(dx, dz) - m.rotation.y), -1.25, 1.25); tp = clamp(Math.atan2(m.position.y + 1.36 * size - o.look.y, Math.hypot(dx, dz)), -0.45, 0.5); S.wt = 0; } else { if (t > S.wt) { S.wt = t + 1.6 + Math.random() * 3.2; const c = Math.random(); S.wy = c < 0.4 ? 0 : (Math.random() - 0.5) * 1.1; S.wp = (Math.random() - 0.5) * 0.18; } ty = S.wy * (1 - go); tp = S.wp * (1 - go) + (work === 'read' ? 0.42 : work === 'hammer' ? 0.3 : 0); if (work) ty = 0; if (go) ty += clamp(S.turn * 0.12, -0.5, 0.5); }
  S.ly += (ty - S.ly) * ease(6); S.lp += (tp - S.lp) * ease(7);
  const F = P.face; if (F) {
    const to = MOODS[S.mood || (S.g === 'cheer' ? 'joy' : L.stern ? 'stern' : 'calm')], k = ease(9); for (const n in to) F[n] += (to[n] - F[n]) * k; if (work === 'read') F.open = Math.min(F.open, 0.72); F.gx += (clamp((ty - S.ly * 0.85) * 2.2, -1, 1) - F.gx) * ease(18); F.gy += (clamp(-(tp - S.lp) * 2 - (work ? 0.6 : 0), -1, 1) - F.gy) * ease(18);
    if (t > S.nb + 0.17) S.nb = t + (Math.random() < 0.18 ? 0.12 : 1.6 + Math.random() * 3.4); F.blink = t > S.nb ? 1 - Math.abs((t - S.nb) / 0.085 - 1) : 0; if (S.mouth || work === 'float') { if (t > (S.mt || 0)) { S.mt = t + 0.075 + Math.random() * 0.06; S.mo = work ? 0.35 + 0.35 * Math.random() : Math.random() < 0.22 ? 0.05 : 0.3 + Math.random() * 0.65; } F.talk += (S.mo - F.talk) * ease(30); } else F.talk += (0 - F.talk) * ease(20);
    if (!(t - (S.dr ?? -1) < 0.03) && F.draw()) S.dr = t;
  }

  // trunk
  const sway = work === 'float' ? sin(tm * 1.4) : 0, shift = clamp(sin(tm * 0.42) * 2.2, -1, 1) * (1 - w) * (1 - S.air), breath = sin(tm * 1.9), bounce = work === 'skip' ? Math.abs(sin(tm * 5)) : 0, stoop = L.stoop ?? 0, lean = 0.05 * go + 0.07 * jog + run * 0.16 + clamp(S.acc * 0.009, -0.17, 0.15) + S.air * lerp(0.12, -0.03, fall), roll = -clamp(S.turn * v * 0.011, -0.24, 0.24), emph = S.mouth ? sin(tm * 5.3) * 0.5 + sin(tm * 3.1) * 0.5 : 0;
  const g0 = [0, 0]; if (o.ground && !air) for (const i of [0, 1]) { const k = SIDE[i], c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y), x = k * 0.09 * size, f = (S.ph + i * 0.5) % 1, z = go * size * span * (f < duty ? 0.5 - f / duty : (f - duty) / (1 - duty) - 0.5); g0[i] = clamp((o.ground(m.position.x + x * c + z * s, m.position.z - x * s + z * c) - m.position.y) / size, -0.22, 0.22); }
  B.hips.position.set(shift * 0.016 + sway * 0.035, 0.64 - 0.004 - lerp(0.022, 0.05, jog) * w - mid * go * lerp(-0.011, 0.03, smooth(1.5, 4, v)) + S.sq + Math.min(0, g0[0], g0[1]) * 0.75 - (work === 'hammer' ? 0.03 : 0) + bounce * 0.035, -S.bow * 0.12 - stoop * 0.12);
  B.hips.rotation.set(lean * 0.4 + S.bow * 0.3, lead * 0.17, roll * 0.6 + shift * 0.03 + sway * 0.05); B.spine.rotation.set(lean * 0.45 + stoop * 0.6 + S.bow * 0.7 - (L.proud ? 0.05 : 0) + S.sq * -1.2, -lead * 0.2 + S.ly * 0.07, roll * 0.3 - shift * 0.045 - sway * 0.09); B.chest.rotation.set(lean * 0.15 + stoop * 0.4 + breath * 0.011 + emph * 0.012 - (L.proud ? 0.06 : 0), -lead * 0.18 + S.ly * 0.1 + emph * 0.02, roll * 0.1 + shift * 0.012);
  const bend = B.hips.rotation.x + B.spine.rotation.x + B.chest.rotation.x, still = clamp(bend, -0.5, 0.6); B.neck.rotation.set(-still * 0.35 + S.lp * 0.3, S.ly * 0.25 + lead * 0.1, 0); B.head.rotation.set(-still * 0.55 + S.lp * 0.7 + emph * 0.055 + S.bow * 0.35, S.ly * 0.55 + lead * 0.1, sin(tm * 0.7) * 0.03 - roll * 0.7 + emph * 0.02 + (S.mood === 'curious' ? 0.11 : 0) - S.ly * 0.06);

  // legs
  B.hips.updateMatrix(); M2.copy(B.hips.matrix).invert(); for (const i of [0, 1]) {
    const k = SIDE[i], f = (S.ph + i * 0.5) % 1, push = 0.85 * go; let z = 0, y = 0, a = 0; if (f < duty) { const p = f / duty; z = span * (0.5 - p); a = p < 0.2 ? -0.24 * go * (1 - p / 0.2) : smooth(0.45, 1, p) * push; } else { const q = (f - duty) / (1 - duty); z = span * (smooth(-0.12, 1, q) * 1.04 - 0.54 + 0.026 * (1 - q)) - run * 0.12 * sin(Math.PI * q); y = lift * sin(Math.PI * q ** 0.8); a = lerp(push + run * 0.5 * sin(Math.PI * Math.min(1, q * 1.6)), -0.24 * go, smooth(0.05, 0.85, q)); }
    if (shuffle > go) { z = 0; a *= 0.3; y = f < 0.5 ? 0 : 0.055 * sin((f - 0.5) * TAU); }
    z = lerp(k * 0.018 * (L.kid ? 0.3 : 1), z - 0.03 * run - 0.02 * jog, w); y *= w; a *= w; // toes stay on the ground while the heel rises
    let ay = a > 0 ? LEN.ankle * Math.cos(a) + 0.09 * sin(a) : LEN.ankle - a * 0.045, az = a > 0 ? z + 0.09 - 0.09 * Math.cos(a) + LEN.ankle * sin(a) : z; ay += y + g0[i] + bounce * 0.012; if (bounce) a = bounce * 0.35;
    if (S.air > 0.01) { const H0 = B.hips.position.y - 0.64, up = i ? [0.21, -0.17, 0.75] : [0.32, 0.13, 0.25], dn = i ? [0.1, -0.07, 0.35] : [0.05, 0.08, -0.05]; ay = lerp(ay, H0 + lerp(up[0], dn[0], fall) + 0.02, S.air); az = lerp(az, lerp(up[1], dn[1], fall), S.air); a = lerp(a, lerp(up[2], dn[2], fall), S.air); }
    const L0 = B[`leg${i}`], to = a2.set(k * (0.088 - 0.03 * jog + S.air * 0.01) * (L.wide ?? 1), ay, az).applyMatrix4(M2).sub(L0.position).clone(); reach(L0, B[`shin${i}`], LEN.leg, LEN.shin, to, new V(k * 0.14 * (1 - jog), 0.1, 1), 1); hq.copy(B.hips.quaternion).multiply(q2).invert(); B[`foot${i}`].quaternion.copy(hq).multiply(q1.setFromEuler(E.set(a, k * 0.2 * (1 - go), 0, 'YXZ')));
  }

  // arms
  B.spine.updateMatrix(); B.chest.updateMatrix(); ROOT.copy(B.hips.matrix).multiply(B.spine.matrix).multiply(B.chest.matrix); const inv = M2.copy(ROOT).invert(); for (const i of [0, 1]) {
    const k = SIDE[i], h = S.h[i], amp = (0.42 + 0.2 * jog + 0.25 * run) * go, a = amp * (i ? 1 : -1) * Math.cos(cyc) + 0.02 * breath - 0.1 * jog - 0.05, bendE = lerp(0.2, 0.32, go) + jog * 0.85 + run * 0.45 + Math.max(0, a) * 0.4, out = 0.19 - jog * 0.05, x = 0.15 + out * (LEN.arm * Math.cos(a) + LEN.fore * Math.max(0.1, Math.cos(a + bendE))) - jog * 0.07 * Math.max(0, sin(a + bendE));
    const p = new V(x, 0.155 - LEN.arm * Math.cos(a) - LEN.fore * Math.cos(a + bendE), LEN.arm * sin(a) + LEN.fore * sin(a + bendE)); if (S.air > 0.01) p.lerp(a4.set(lerp(0.27, 0.36, fall), lerp(0.02, 0.22, fall), lerp(0.16, 0.04, fall)), S.air);
    let want = pose?.[i] || rest?.[i], hold = false; if (!i && (L.extra?.includes('staff') || L.extra?.includes('pole'))) { want = H([0, 0, 0], [0, 0.1, 1], [-1, 0, 0], 1.75, 1.75, [0.7, -0.7, -0.3]); a4.set(k * 0.335, L.extra.includes('pole') ? 1.03 : 0.97, 0.095).applyMatrix4(inv); want.p = [a4.x * k, a4.y, a4.z]; hold = true; }
    const r = first || h.w < 0.02 || hold ? 1 : ease(g === 'hammer' || g === 'wave' ? 26 : 10); if (want) { h.p.lerp(a4.set(...want.p), r); h.f.lerp(a4.set(...want.f), r); h.n.lerp(a4.set(...want.n), r); h.e.lerp(a4.set(...want.e), r); h.c += (want.c - h.c) * r; h.i += (want.i - h.i) * r; } h.w += ((want ? 1 : 0) - h.w) * (first ? 1 : ease(8)); const u = smooth(0, 1, h.w);
    p.lerp(h.p, u); p.x *= k; const pole = a4.set(0.22 + S.air * 0.6, -0.3, -1).lerp(h.e, u).clone(); pole.x *= k; const A = B[`arm${i}`], F0 = B[`fore${i}`]; reach(A, F0, LEN.arm, LEN.fore, p.sub(A.position), pole, -1);
    const Hn = B[`hand${i}`]; Hn.quaternion.identity(); if (u > 0.01) { const f = new V(h.f.x * k, h.f.y, h.f.z).normalize(), n = new V(h.n.x * k, h.n.y, h.n.z); n.addScaledVector(f, -n.dot(f)).normalize(); const c = new V().crossVectors(f, n); M.makeBasis(n.multiplyScalar(-k), f.negate(), c.multiplyScalar(-k)); hq.setFromRotationMatrix(M); Hn.quaternion.slerp(q2.invert().multiply(hq), u); }
    const cu = lerp(0.35 + jog * 0.95, h.c, u), ci = lerp(0.25 + jog * 1.0, h.i, u); B[`fing${i}`].rotation.z = -k * cu; B[`idx${i}`].rotation.z = -k * ci;
  }

  // hair and loose cloth trail behind, swing, and settle
  if (dt) {
    const vy = air ? o.vy ?? 0 : 0, sp = S.sp, drag = clamp(v * 0.105 + S.acc * 0.012, -0.12, 1.05) + clamp(-vy * 0.07, -0.15, 0.8), side = clamp(-S.turn * 0.07, -0.5, 0.5) - lead * 0.1, wind = sin(tm * 2.3) * 0.035 + (go ? sin(cyc * 2) * 0.09 * go : 0), pit = bend + B.neck.rotation.x + B.head.rotation.x;
    B.plait1.rotation.x = Math.max(spring(sp[0], drag * 0.6 - pit + wind, dt), -pit * 0.4 - 0.1); B.plait1.rotation.z = spring(sp[1], side - B.head.rotation.z, dt, 60, 6); B.plait2.rotation.x = spring(sp[2], drag * 0.3 + wind * 1.4 - sp[0].v * 0.05, dt, 75, 7); B.plait3.rotation.x = spring(sp[3], -drag * 0.12 + wind * 2 - sp[2].v * 0.05, dt, 70, 6.5); B.plait2.rotation.z = spring(sp[4], side * 0.6 - sp[1].v * 0.05, dt, 60, 6); B.plait3.rotation.z = B.plait2.rotation.z * 0.8;
    B.tail1.rotation.x = Math.max(spring(sp[5], drag * 0.85 - bend + 0.03 + wind, dt), -0.04); B.tail2.rotation.x = Math.max(spring(sp[6], drag * 0.25 + wind * 1.6 - sp[5].v * 0.05, dt, 75, 7), -0.12); B.tail3.rotation.x = spring(sp[7], -drag * 0.1 + wind * 2.2 - sp[6].v * 0.05, dt, 70, 6.5); B.tail1.rotation.z = spring(sp[8], side * 0.8, dt, 60, 6); B.tail2.rotation.z = B.tail3.rotation.z = B.tail1.rotation.z * 0.5;
    B.front1.rotation.x = Math.min(spring(sp[9], -bend * 0.9 - 0.02 - Math.abs(wind) - clamp(-vy * 0.06, 0, 0.7), dt), 0.02); B.front2.rotation.x = -Math.abs(wind) * 2 * go - 0.02; B.front1.rotation.z = B.tail1.rotation.z * 0.5; B.hem.rotation.set(spring(sp[10], clamp(v * 0.03, 0, 0.2) + wind * 0.5 - B.hips.rotation.x, dt, 60, 6), 0, side * 0.35 - sway * 0.12 - B.hips.rotation.z);
  }
}
const E = new THREE.Euler();
