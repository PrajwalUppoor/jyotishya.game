// The twelve rashi spirits and the shadow beings, sculpted from simple shapes. Everything faces +Z. People are in people.js and moves.js.
import * as THREE from 'three';
import { toy, mesh, G, glowSprite, clamp, compact, footShade } from './kit.js';
import { RASHIS, ELEMENTS } from '../data/jyotish.js';

const ball = G.ball(20, 14), ico = G.ico(3), cone = G.cone(12), cyl = G.cyl(1, 1, 12), box = G.box(), horn = new THREE.TorusGeometry(1, 0.28, 9, 22, 4.6), ringG = new THREE.TorusGeometry(1, 0.07, 8, 40), arc = new THREE.TorusGeometry(1, 0.1, 7, 18, 2.2), oct = new THREE.OctahedronGeometry(1);
const cap = new THREE.CapsuleGeometry(1, 1.2, 6, 12);
for (const g of [ball, ico, cone, cyl, box, horn, ringG, arc, oct, cap]) g.userData.shared = true;
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
// Small parts use simpler versions of the same shape; at that size nobody can tell.
const ballM = G.ball(14, 10), ballS = G.ball(9, 7), icoM = G.ico(2), icoS = G.ico(1), cylS = G.cyl(1, 1, 7); const fit = (g, s) => { const k = Array.isArray(s) ? Math.max(...s) : s ?? 1; if (g === ball) return k < 0.075 ? ballS : k < 0.2 ? ballM : ball; if (g === ico) return k < 0.07 ? icoS : k < 0.3 ? icoM : ico; if (g === cyl) return Array.isArray(s) && Math.max(s[0], s[2]) < 0.06 ? cylS : cyl; return g; };
const add = (p, geo, color, pos, s, rot, o) => { const m = mesh(fit(geo, s), toy(color, o), pos, s, rot); p.add(m); return m; };
const INK = 0x1d1420;

function face(h, { x = 0.2, y = 0.05, z = 0.4, s = 0.1, blush = 0xff8a7a, mouth = true, lash = false } = {}) {
  const eyes = grp(h);
  for (const k of [-1, 1]) {
    add(eyes, ball, INK, [k * x, y, z], [s * 0.82, s * 1.15, s * 0.5], null, { rough: 0.35, rim: 0 });
    add(eyes, ball, 0xffffff, [k * x + s * 0.28, y + s * 0.42, z + s * 0.4], s * 0.3, null, { glow: 0.6, rim: 0 });
    if (blush) add(h, ball, blush, [k * (x + s * 1.35), y - s * 1.35, z - s * 0.35], [s * 0.72, s * 0.42, s * 0.3], null, { rim: 0 });
    if (lash) add(eyes, box, INK, [k * (x + s * 0.75), y + s * 0.85, z], [s * 0.7, s * 0.2, s * 0.2], [0, 0, k * 0.6]);
  }
  if (mouth) add(h, arc, INK, [0, y - s * 1.15, z + s * 0.22], [s * 0.5, s * 0.42, s * 0.5], [0, 0, Math.PI + 0.47], { rim: 0 });
  h.userData.eyes = eyes; return eyes;
}
const legs = (p, color, foot, xs, zs, len = 0.4, r = 0.13) => xs.flatMap((x) => zs.map((z, i) => { const g = grp(p, x, len, z); g.userData.ph = (x > 0 ? 0 : Math.PI) + i * Math.PI; add(g, cyl, color, [0, -len / 2, 0], [r, len, r]); add(g, ball, foot, [0, -len + 0.05, 0.03], [r * 1.2, 0.08, r * 1.35]); return g; }));
const stars = (p, pts, color) => pts.forEach(([x, y, z], i) => add(p, oct, color, [x, y, z], i % 2 ? 0.045 : 0.065, null, { glow: 2.2 }));

const BUILD = [
  // Mesha: a woolly ram with ember horns
  (b, P) => {
    P.legs = legs(b, 0x8a3a22, 0x3a1a14, [-0.24, 0.24], [-0.28, 0.28], 0.38);
    add(b, ball, 0xfff0d8, [0, 0.72, 0], [0.5, 0.44, 0.58]); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 1 - (i / 21) * 1.55, q = Math.sqrt(Math.max(0, 1 - y * y)); add(b, ico, i % 3 ? 0xfff4e2 : 0xffe2bd, [Math.cos(a) * q * 0.46, 0.74 + y * 0.38, Math.sin(a) * q * 0.52], 0.19); }
    const h = (P.head = grp(b, 0, 1.08, 0.52)); add(h, ball, 0xd9683a, [0, 0, 0.05], [0.3, 0.32, 0.32]); add(h, ball, 0xf08a55, [0, -0.13, 0.27], [0.18, 0.14, 0.14]); for (let i = 0; i < 5; i++) add(h, ico, 0xfff4e2, [Math.cos(i * 1.26) * 0.15, 0.27, Math.sin(i * 1.26) * 0.13], 0.15);
    for (const k of [-1, 1]) { add(h, horn, 0xb8321c, [k * 0.36, 0.06, -0.05], [0.21, 0.21, 0.3], [0.1, k * 1.35, k > 0 ? 0.4 : 0.4], { rough: 0.35 }); add(h, ball, 0xffb347, [k * 0.44, -0.11, 0.1], 0.07, null, { glow: 1 }); }
    face(h, { x: 0.14, y: 0.05, z: 0.32, s: 0.08 }); const t = (P.tail = grp(b, 0, 0.9, -0.6)); add(t, cone, 0xff7a1f, [0, 0.12, -0.05], [0.13, 0.4, 0.13], [-0.5, 0, 0], { glow: 1.4 }); add(t, cone, 0xffd35c, [0, 0.1, -0.03], [0.07, 0.26, 0.07], [-0.5, 0, 0], { glow: 2 }); stars(b, [[0.5, 0.95, 0.1], [0.53, 0.8, -0.15], [0.42, 1.05, 0.28]], 0xffd35c);
  },
  // Vrishabha: a humped bull calf with painted horns and a marigold garland
  (b, P) => {
    P.legs = legs(b, 0xb98252, 0x3b2418, [-0.28, 0.28], [-0.32, 0.32], 0.42, 0.15); add(b, cap, 0xe3b27c, [0, 0.8, -0.02], [0.42, 0.42, 0.42], [1.57, 0, 0]); add(b, ball, 0xd29a62, [0, 1.17, 0.12], [0.24, 0.26, 0.27]); add(b, ball, 0xf6dcb4, [0, 0.62, 0.05], [0.34, 0.28, 0.5]);
    const h = (P.head = grp(b, 0, 1.08, 0.66)); add(h, ball, 0xe3b27c, [0, 0, 0], [0.33, 0.33, 0.32]); add(h, ball, 0xf6dcb4, [0, -0.15, 0.24], [0.23, 0.17, 0.17]); for (const k of [-1, 1]) { add(h, ball, 0x6b3b22, [k * 0.08, -0.12, 0.41], [0.03, 0.04, 0.02]); const e = add(h, ball, 0xd29a62, [k * 0.4, 0.05, -0.06], [0.17, 0.08, 0.11], [0, 0, k * -0.35]); (P.ears ??= []).push(e); add(h, cyl, 0xf5e9d0, [k * 0.25, 0.36, -0.02], [0.065, 0.24, 0.065], [0, 0, k * -0.45]); add(h, cyl, 0x2f8f8a, [k * 0.31, 0.5, -0.02], [0.06, 0.12, 0.06], [0, 0, k * -0.2]); add(h, cone, 0xe0402a, [k * 0.325, 0.63, -0.02], [0.055, 0.17, 0.055]); }
    face(h, { x: 0.16, y: 0.06, z: 0.27, s: 0.085, mouth: false }); add(h, oct, 0xff8fc4, [0, 0.2, 0.29], [0.06, 0.09, 0.03], null, { glow: 1.2 }); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.28; add(b, ico, i % 2 ? 0xff9d1f : 0xffd23e, [Math.cos(a) * 0.38, 0.9 + Math.sin(a) * 0.3 - 0.02, 0.43 + (1 - Math.sin(a)) * 0.05], 0.085); } add(b, ball, 0xf2c14a, [0, 0.52, 0.55], [0.1, 0.11, 0.1], null, { metal: 0.7, rough: 0.3 });
    const t = (P.tail = grp(b, 0, 0.95, -0.72)); add(t, cyl, 0xd29a62, [0, -0.2, 0], [0.035, 0.45, 0.035]); add(t, ico, 0x4a2c1c, [0, -0.45, 0], [0.09, 0.13, 0.09]); stars(b, [[0.43, 0.95, 0], [0.44, 0.8, 0.2], [0.43, 0.85, -0.25]], 0xbfe86a);
  },
  // Mithuna: twin mynah chicks sharing one long scarf
  (b, P) => {
    P.pair = [-1, 1].map((k) => { const g = grp(b, k * 0.38, 0.72, 0); g.userData.k = k; const c = k < 0 ? 0x3fb6b0 : 0xffc23e, d = k < 0 ? 0x23807f : 0xe0932a; add(g, ball, c, [0, 0, 0], [0.34, 0.36, 0.33]); add(g, ball, 0xfff6e2, [0, -0.09, 0.09], [0.25, 0.24, 0.26]); add(g, cone, 0xff7a3c, [0, 0, 0.38], [0.07, 0.16, 0.055], [1.57, 0, 0]); face(g, { x: 0.13, y: 0.08, z: 0.28, s: 0.085, mouth: false }); g.userData.wings = [-1, 1].map((s) => { const w = grp(g, s * 0.31, 0.04, -0.02); add(w, ball, d, [s * 0.09, -0.04, -0.02], [0.13, 0.21, 0.19]); w.userData.s = s; return w; }); for (let i = 0; i < 3; i++) add(g, cone, i === 1 ? c : d, [(i - 1) * 0.08, 0.4, -0.04], [0.05, 0.2, 0.05], [-0.3, 0, (1 - i) * 0.4]); add(g, cone, d, [0, -0.06, -0.38], [0.12, 0.34, 0.05], [-1.9, 0, 0]); for (const s of [-1, 1]) add(g, cyl, 0xff7a3c, [s * 0.1, -0.4, 0.03], [0.025, 0.14, 0.025]); add(g, ringG, 0xe0402a, [0, -0.2, 0], [0.29, 0.29, 0.75], [1.57, 0, 0]); stars(g, [[0, 0.24, 0.27]], 0xd6fbff); return g; }); add(b, cyl, 0xe0402a, [0, 0.55, -0.12], [0.05, 0.42, 0.1], [0, 0, 1.57]); P.float = 0.12;
  },
  // Karka: a crab carrying the moon on its shell
  (b, P) => {
    add(b, ball, 0x5a9be0, [0, 0.5, 0], [0.62, 0.36, 0.5]); add(b, ball, 0xbfe0ff, [0, 0.6, -0.03], [0.56, 0.4, 0.44]); add(b, ball, 0xfff3df, [0, 0.4, 0.2], [0.44, 0.2, 0.33]); for (let i = 0; i < 6; i++) add(b, ball, 0x86bdf2, [Math.cos(i * 1.05) * 0.33, 0.86 - (i % 2) * 0.03, Math.sin(i * 1.05) * 0.25 - 0.05], [0.09, 0.05, 0.09]); add(b, arc, 0xfff7cf, [0, 1.13, -0.05], 0.19, [0, 0, 2.04], { glow: 1.6 });
    P.legs = [-1, 1].flatMap((k) => [0, 1, 2].map((i) => { const g = grp(b, k * 0.5, 0.4, -0.25 + i * 0.2); g.userData.ph = i * 2 + (k > 0 ? 3 : 0); g.userData.crab = k; add(g, cyl, 0x4584c9, [k * 0.13, 0, 0], [0.05, 0.3, 0.05], [0, 0, k * 1.1]); add(g, cone, 0x2f629c, [k * 0.3, -0.19, 0], [0.05, 0.32, 0.05], [0, 0, k * 2.8]); return g; }));
    const h = (P.head = grp(b, 0, 0.62, 0.36)); for (const k of [-1, 1]) add(h, cyl, 0x5a9be0, [k * 0.17, 0.16, 0], [0.04, 0.24, 0.04]); for (const k of [-1, 1]) add(h, ball, 0xffffff, [k * 0.17, 0.33, 0], 0.125); face(h, { x: 0.17, y: 0.33, z: 0.1, s: 0.085, blush: 0, mouth: false }); add(h, arc, INK, [0, -0.05, 0.12], [0.07, 0.06, 0.07], [0, 0, 3.6], { rim: 0 });
    P.arms = [-1, 1].map((k) => { const g = grp(b, k * 0.55, 0.5, 0.28); g.userData.k = k; add(g, cyl, 0x4584c9, [k * 0.12, 0.06, 0.08], [0.07, 0.28, 0.07], [0.6, 0, k * -1]); add(g, ball, 0xff9a86, [k * 0.28, 0.24, 0.2], [0.21, 0.25, 0.15], [0, 0, k * -0.3]); add(g, cone, 0xff9a86, [k * 0.19, 0.5, 0.2], [0.09, 0.27, 0.09], [0, 0, k * -0.1]); add(g, cone, 0xffb9a8, [k * 0.39, 0.46, 0.2], [0.07, 0.22, 0.07], [0, 0, k * -0.35]); return g; }); stars(b, [[0.3, 0.93, 0.1], [-0.3, 0.92, 0.12], [0.05, 1.0, 0.18]], 0xbfe0ff);
  },
  // Simha: a lion cub whose mane is a small sunrise
  (b, P) => {
    P.legs = legs(b, 0xf0ad3e, 0xfff0cf, [-0.23, 0.23], [-0.3, 0.28], 0.4, 0.14); add(b, cap, 0xf6b94a, [0, 0.72, -0.05], [0.33, 0.33, 0.33], [1.57, 0, 0]); add(b, ball, 0xfff0cf, [0, 0.62, 0.22], [0.25, 0.27, 0.25]);
    const h = (P.head = grp(b, 0, 1.12, 0.38)); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; add(h, cone, i % 2 ? 0xf0532d : 0xff8a2b, [Math.cos(a) * 0.42, Math.sin(a) * 0.42, -0.06], [0.16, 0.42, 0.13], [0, 0, a - 1.57], { glow: 0.25 }); } add(h, ball, 0xd9431f, [0, 0, -0.12], [0.45, 0.45, 0.22]); add(h, ball, 0xf9c45c, [0, 0, 0.07], [0.35, 0.33, 0.31]); for (const k of [-1, 1]) { add(h, ball, 0xf6b94a, [k * 0.26, 0.31, 0.05], [0.11, 0.12, 0.06]); add(h, ball, 0xfff0cf, [k * 0.085, -0.13, 0.34], [0.115, 0.09, 0.09]); } add(h, ball, 0x8a3a22, [0, -0.055, 0.42], [0.065, 0.045, 0.04]); face(h, { x: 0.15, y: 0.06, z: 0.34, s: 0.088, mouth: false }); add(h, oct, 0xffd35c, [0, 0.24, 0.32], [0.05, 0.08, 0.03], null, { glow: 2 });
    const t = (P.tail = grp(b, 0, 0.82, -0.6)); add(t, cyl, 0xf0ad3e, [0, 0.18, -0.12], [0.04, 0.48, 0.04], [-0.6, 0, 0]); add(t, ico, 0xff6a2b, [0, 0.42, -0.27], [0.12, 0.17, 0.12], null, { glow: 0.7 }); stars(b, [[0.34, 0.85, -0.05], [0.34, 0.75, -0.3], [0.31, 0.92, 0.14]], 0xffe08a);
  },
  // Kanya: a harvest sprite in a leaf skirt, lamp in one hand, grain in the other
  (b, P) => {
    P.float = 0.14; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; add(b, cone, i % 2 ? 0x5fa23a : 0x86c24f, [Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2], [0.17, 0.62, 0.1], [Math.sin(a) * -0.42, -a, Math.cos(a) * 0.42]); } add(b, ball, 0x86c24f, [0, 0.72, 0], [0.24, 0.24, 0.21]); add(b, ringG, 0xf2c14a, [0, 0.66, 0], [0.24, 0.24, 0.5], [1.57, 0, 0], { metal: 0.6, rough: 0.3 });
    const h = (P.head = grp(b, 0, 1.14, 0)); add(h, ball, 0x3a2418, [0, 0.04, -0.05], [0.39, 0.38, 0.36]); add(h, ball, 0xc98a5a, [0, -0.02, 0.07], [0.32, 0.3, 0.3]); add(h, ball, 0x3a2418, [0, 0.24, 0.14], [0.3, 0.12, 0.2]); for (const k of [-1, 1]) add(h, cap, 0x3a2418, [k * 0.36, -0.22, -0.04], [0.09, 0.17, 0.09]); for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; add(h, ball, 0xf2c94a, [Math.sin(a) * 0.36, 0.3 + Math.cos(a) * 0.09, 0.06], [0.055, 0.12, 0.055], [0, 0, -a]); } face(h, { x: 0.14, y: -0.02, z: 0.33, s: 0.082, lash: true }); add(h, oct, 0x8ff08a, [0, 0.14, 0.355], [0.03, 0.045, 0.02], null, { glow: 2 });
    P.arms = [-1, 1].map((k) => { const g = grp(b, k * 0.24, 0.8, 0.04); g.userData.k = k; add(g, cap, 0xc98a5a, [k * 0.12, -0.03, 0.09], [0.055, 0.1, 0.055], [0.7, 0, k * 1.1]); if (k < 0) { add(g, cyl, 0xb5653a, [k * 0.25, 0, 0.2], [0.11, 0.06, 0.11]); add(g, cone, 0xffb52e, [k * 0.25, 0.12, 0.2], [0.055, 0.17, 0.055], null, { glow: 2.4 }); } else for (let i = 0; i < 5; i++) { add(g, cyl, 0xd9a93a, [k * 0.25 + (i - 2) * 0.035, 0.12, 0.2], [0.012, 0.42, 0.012], [0, 0, (2 - i) * 0.13]); add(g, ball, 0xf2c94a, [k * 0.25 + (i - 2) * 0.075, 0.35, 0.2], [0.04, 0.1, 0.04]); } return g; });
  },
  // Tula: a floating temple scale with a kind face
  (b, P) => {
    P.float = 0.16; add(b, ico, 0x7fd0dc, [0, 0.72, 0], [0.36, 0.4, 0.33]); add(b, ball, 0xeafcff, [0, 0.64, 0.07], [0.28, 0.27, 0.27]); add(b, cone, 0x4aa3b8, [0, 0.28, 0], [0.2, 0.4, 0.2], [Math.PI, 0, 0]); const h = (P.head = grp(b, 0, 0.72, 0)); face(h, { x: 0.14, y: 0.06, z: 0.3, s: 0.085 }); add(b, cyl, 0xf2c14a, [0, 1.2, 0], [0.035, 0.28, 0.035], null, { metal: 0.7, rough: 0.3 }); add(b, oct, 0xff8fc4, [0, 1.42, 0], [0.1, 0.13, 0.1], null, { glow: 1.6 });
    const beam = (P.beam = grp(b, 0, 1.22, 0)); add(beam, cyl, 0xf2c14a, [0, 0, 0], [0.04, 1.5, 0.04], [0, 0, 1.57], { metal: 0.7, rough: 0.3 }); P.pans = [-1, 1].map((k) => { const g = grp(beam, k * 0.72, 0, 0); for (let i = 0; i < 3; i++) add(g, cyl, 0xc9962e, [Math.cos(i * 2.1) * 0.1, -0.24, Math.sin(i * 2.1) * 0.1], [0.01, 0.48, 0.01], [Math.sin(i * 2.1) * -0.35, 0, Math.cos(i * 2.1) * 0.35]); add(g, cyl, 0xf2c14a, [0, -0.49, 0], [0.24, 0.05, 0.24], null, { metal: 0.7, rough: 0.3 }); add(g, k < 0 ? ico : oct, k < 0 ? 0xffe9a8 : 0x9b8cff, [0, -0.37, 0], 0.12, null, { glow: 0.9 }); return g; }); for (const k of [-1, 1]) add(b, ball, 0x5fb9ca, [k * 0.37, 0.6, 0.05], [0.09, 0.15, 0.09], [0, 0, k * 0.5]); stars(b, [[0, 0.98, 0.27], [0.18, 0.94, 0.24]], 0xffffff);
  },
  // Vrishchika: a jewel-dark scorpion, more shy than fierce
  (b, P) => {
    for (let i = 0; i < 4; i++) add(b, ball, i % 2 ? 0x6b3fa0 : 0x7d4fb5, [0, 0.42, 0.25 - i * 0.24], [0.4 - i * 0.055, 0.27 - i * 0.025, 0.24]); add(b, ball, 0xb58ae0, [0, 0.36, 0.3], [0.3, 0.17, 0.22]); P.legs = [-1, 1].flatMap((k) => [0, 1, 2].map((i) => { const g = grp(b, k * 0.32, 0.35, 0.16 - i * 0.22); g.userData.ph = i * 2 + (k > 0 ? 3 : 0); g.userData.crab = k; add(g, cyl, 0x53308a, [k * 0.13, 0.03, 0], [0.04, 0.32, 0.04], [0, 0, k * 1.2]); add(g, cone, 0x3d2168, [k * 0.31, -0.15, 0], [0.045, 0.32, 0.045], [0, 0, k * 2.85]); return g; }));
    const t = (P.tail = grp(b, 0, 0.42, -0.52)); [[0.05, -0.12, 0.17], [0.25, -0.24, 0.155], [0.48, -0.26, 0.14], [0.7, -0.17, 0.125], [0.86, 0.02, 0.11]].forEach(([y, z, s], i) => add(t, ball, i % 2 ? 0x6b3fa0 : 0x8a5cc9, [0, y, z], s)); add(t, ball, 0xff4f7a, [0, 0.93, 0.2], [0.12, 0.13, 0.14], null, { glow: 0.9 }); add(t, cone, 0xff9ab5, [0, 0.86, 0.36], [0.05, 0.22, 0.05], [2.1, 0, 0], { glow: 1.4 });
    P.arms = [-1, 1].map((k) => { const g = grp(b, k * 0.32, 0.42, 0.4); g.userData.k = k; add(g, cyl, 0x6b3fa0, [k * 0.13, 0.02, 0.09], [0.06, 0.3, 0.06], [0.9, 0, k * -0.9]); add(g, ball, 0x8a5cc9, [k * 0.27, 0.06, 0.27], [0.15, 0.12, 0.19]); add(g, cone, 0xb58ae0, [k * 0.2, 0.07, 0.49], [0.06, 0.24, 0.06], [1.57, 0, k * 0.15]); add(g, cone, 0xb58ae0, [k * 0.34, 0.07, 0.47], [0.05, 0.2, 0.05], [1.57, 0, k * -0.2]); return g; });
    const h = (P.head = grp(b, 0, 0.55, 0.36)); add(h, ball, 0x8a5cc9, [0, 0, 0], [0.29, 0.23, 0.22]); face(h, { x: 0.13, y: 0.03, z: 0.18, s: 0.09, blush: 0xff7a9c }); stars(b, [[0, 0.7, 0.02], [0.1, 0.66, -0.2], [-0.05, 0.6, -0.42]], 0xffb0d0);
  },
  // Dhanus: a centaur foal with a rainbow bow
  (b, P) => {
    P.legs = legs(b, 0xc06a35, 0x4a2415, [-0.2, 0.2], [-0.4, 0.16], 0.5, 0.1); add(b, cap, 0xd9823f, [0, 0.76, -0.12], [0.27, 0.27, 0.27], [1.57, 0, 0]); add(b, cap, 0xf0b183, [0, 1.13, 0.2], [0.2, 0.17, 0.17]); add(b, box, 0xb3261e, [0, 1.12, 0.2], [0.12, 0.52, 0.38], [0, 0, 0.55]); add(b, ringG, 0xf2c14a, [0, 0.92, 0.2], [0.23, 0.2, 0.7], [1.57, 0, 0], { metal: 0.6, rough: 0.3 });
    const h = (P.head = grp(b, 0, 1.6, 0.22)); add(h, ball, 0xf0b183, [0, 0, 0.02], [0.3, 0.29, 0.28]); for (let i = 0; i < 7; i++) add(h, ico, i % 2 ? 0xff8a2b : 0xf0532d, [Math.cos(i * 0.9) * 0.2, 0.22 + (i % 2) * 0.05, Math.sin(i * 0.9) * 0.18 - 0.05], 0.14, null, { glow: 0.3 }); for (const k of [-1, 1]) add(h, cone, 0xd9823f, [k * 0.25, 0.25, 0], [0.07, 0.22, 0.05], [0, 0, k * -0.5]); face(h, { x: 0.12, y: 0, z: 0.26, s: 0.08 });
    P.arms = [-1, 1].map((k) => { const g = grp(b, k * 0.2, 1.24, 0.22); g.userData.k = k; add(g, cap, 0xf0b183, [k * 0.09, -0.06, 0.12], [0.055, 0.12, 0.055], [1, 0, k * 0.7]); if (k > 0) { add(g, arc, 0xffd35c, [0.2, 0, 0.12], [0.42, 0.42, 0.42], [0, -0.4, -1.1], { glow: 0.6 }); add(g, cyl, 0xffffff, [0.38, 0, 0.2], [0.008, 0.74, 0.008], null, { glow: 1 }); } return g; }); const t = (P.tail = grp(b, 0, 0.85, -0.62)); for (let i = 0; i < 3; i++) add(t, cone, i % 2 ? 0xff8a2b : 0xf0532d, [(i - 1) * 0.06, -0.15, -0.08], [0.08, 0.46, 0.08], [2.8, 0, 0], { glow: 0.5 }); stars(b, [[0.27, 0.86, -0.1], [0.27, 0.78, -0.35]], 0xffe08a);
  },
  // Makara: half crocodile, half fish, with a curled snout
  (b, P) => {
    add(b, cap, 0x3f8a72, [0, 0.55, 0], [0.36, 0.38, 0.33], [1.57, 0, 0]); add(b, ball, 0xe9dfae, [0, 0.45, 0.1], [0.29, 0.25, 0.5]); for (let i = 0; i < 5; i++) add(b, cone, 0xf2c14a, [0, 0.93 - i * 0.035, 0.3 - i * 0.2], [0.07, 0.19, 0.11], [-0.3, 0, 0]); P.legs = legs(b, 0x357863, 0xe9dfae, [-0.33, 0.33], [0.26], 0.32, 0.13);
    const t = (P.tail = grp(b, 0, 0.55, -0.6)); add(t, cone, 0x3f8a72, [0, 0.07, -0.18], [0.27, 0.62, 0.25], [-1.85, 0, 0]); for (const k of [-1, 1]) add(t, ball, 0x5fc0a0, [k * 0.17, 0.33, -0.5], [0.09, 0.27, 0.05], [-0.5, 0, k * -0.7]); add(t, ball, 0x8fe0c0, [0, 0.36, -0.52], [0.06, 0.22, 0.05], [-0.5, 0, 0]);
    const h = (P.head = grp(b, 0, 0.86, 0.56)); add(h, ball, 0x4a9a80, [0, 0, 0], [0.32, 0.29, 0.3]); add(h, ball, 0x4a9a80, [0, -0.07, 0.3], [0.2, 0.12, 0.3]); add(h, ball, 0xe9dfae, [0, -0.15, 0.24], [0.18, 0.08, 0.3]); add(h, horn, 0x4a9a80, [0, 0.07, 0.56], [0.13, 0.13, 0.2], [0, 1.57, -0.6]); for (const k of [-1, 1]) { add(h, cone, 0xffffff, [k * 0.14, -0.02, 0.45], [0.028, 0.13, 0.028], [0.3, 0, k * -0.3]); add(h, cone, 0xc9a06a, [k * 0.17, 0.33, -0.1], [0.065, 0.34, 0.065], [-0.5, 0, k * -0.25]); add(h, ball, 0x5fc0a0, [k * 0.34, 0.02, -0.1], [0.05, 0.16, 0.13], [0, 0, k * -0.5]); } face(h, { x: 0.18, y: 0.1, z: 0.22, s: 0.09, mouth: false }); stars(b, [[0.35, 0.7, 0.1], [0.35, 0.62, -0.15], [0.28, 0.75, -0.35]], 0xc8ffd8);
  },
  // Kumbha: a clay pot that never runs dry
  (b, P) => {
    add(b, ball, 0xc8643a, [0, 0.62, 0], [0.5, 0.46, 0.5]); add(b, cyl, 0xb5532c, [0, 1.04, 0], [0.27, 0.14, 0.27]); add(b, ringG, 0xe08a55, [0, 1.13, 0], [0.32, 0.32, 1], [1.57, 0, 0]); add(b, ringG, 0xfff0cf, [0, 0.83, 0], [0.445, 0.445, 0.6], [1.57, 0, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; add(b, cone, 0xfff0cf, [Math.cos(a) * 0.47, 0.73, Math.sin(a) * 0.47], [0.045, 0.1, 0.02], [Math.PI, -a + 1.57, 0]); }
    const w = (P.water = grp(b, 0, 1.2, 0)); add(w, ball, 0x5fc8f0, [0, 0, 0], [0.27, 0.17, 0.27], null, { rough: 0.1, glow: 0.25 }); for (let i = 0; i < 4; i++) add(w, ball, 0x9fe6ff, [Math.cos(i * 1.57) * 0.17, 0.17 + (i % 2) * 0.13, Math.sin(i * 1.57) * 0.17], 0.065, null, { rough: 0.1, glow: 0.5 }); const h = (P.head = grp(b, 0, 0.6, 0)); face(h, { x: 0.17, y: 0.02, z: 0.47, s: 0.095 }); P.legs = legs(b, 0xa84f2a, 0x7d3a20, [-0.2, 0.2], [0.02], 0.24, 0.1); P.arms = [-1, 1].map((k) => { const g = grp(b, k * 0.47, 0.62, 0.05); g.userData.k = k; add(g, cap, 0xa84f2a, [k * 0.1, 0.02, 0.05], [0.06, 0.1, 0.06], [0.4, 0, k * 0.9]); return g; }); stars(b, [[0.12, 0.95, 0.37], [-0.12, 0.95, 0.37]], 0xaef0ff);
  },
  // Meena: two fish that circle each other forever
  (b, P) => {
    P.float = 0.14; P.fish = [0, 1].map((i) => { const g = grp(b, 0, 0.78, 0); const f = grp(g, 0, 0, 0.44); const c = i ? 0xff8fb0 : 0x4f9df0, d = i ? 0xffc6d6 : 0xa9d4ff; add(f, ball, c, [0, 0, 0], [0.38, 0.24, 0.19]); add(f, ball, 0xfffaf0, [0.03, -0.08, 0.01], [0.3, 0.16, 0.175]); const t = grp(f, -0.34, 0, 0); for (const k of [-1, 1]) add(t, ball, d, [-0.16, k * 0.12, 0], [0.2, 0.09, 0.035], [0, 0, k * -0.65]); add(f, ball, d, [-0.02, 0.24, 0], [0.18, 0.13, 0.03], [0, 0, -0.3]); add(f, ball, d, [0, -0.05, 0.19], [0.13, 0.08, 0.03], [0.5, 0, -0.5]); add(f, ball, INK, [0.21, 0.05, 0.145], [0.055, 0.075, 0.04], null, { rough: 0.15 }); add(f, ball, 0xffffff, [0.23, 0.085, 0.175], 0.022, null, { glow: 0.6 }); add(f, ball, 0xff8a7a, [0.26, -0.04, 0.14], [0.05, 0.03, 0.03]); stars(f, [[-0.05, 0.1, 0.17], [-0.18, 0.06, 0.13]], 0xffffff); g.userData = { i, tail: t }; return g; }); add(b, ball, 0x9fe6ff, [0, 0.78, 0], 0.15, null, { rough: 0.05, glow: 0.8 });
  },
];
export function makeSpiritModel(sign, awake = false) {
  const root = new THREE.Group(), b = grp(root), P = { body: b, sign }; BUILD[sign](b, P);
  if (awake) {
    b.scale.setScalar(1.28); const y = [1.35, 1.65, 1.35, 1.2, 1.55, 1.6, 1.75, 1.35, 2, 1.3, 1.55, 1.4][sign], c = ELEMENTS[RASHIS[sign].el].color;
    const hal = (P.halo = grp(b, 0, y * 0.62, -0.45)); add(hal, ringG, 0xffcf4a, [0, 0, 0], 0.85, null, { glow: 0.45, metal: 0.5 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; add(hal, cone, i % 3 ? 0xffcf4a : c, [Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0], [0.07, 0.24, 0.05], [0, 0, a - 1.57], { glow: 0.4 }); }
    for (const k of [-1, 1]) add(b, oct, c, [k * 0.78, y * 0.75, 0], [0.09, 0.15, 0.09], null, { glow: 2 }); const g = glowSprite(c, 3.2, 0.13); g.position.y = 0.8; b.add(g);
  }
  root.userData = P; P.seed = Math.random() * 9; compact(root, `s${sign}${awake ? 'a' : ''}`, P.ears); root.add((P.shade = footShade(awake ? 1.15 : 0.9))); return root;
}
/** pose: walk 0..1, plus one-shot hop/lunge driven by the caller through body.position. */
export function animateSpirit(m, t, walk = 0) {
  const P = m.userData, s = t + P.seed; const bob = P.float ? P.float + Math.sin(s * 2.2) * 0.07 : Math.abs(Math.sin(s * 9)) * 0.08 * walk; P.body.position.y = bob; const br = 1 + Math.sin(s * 2.6) * 0.018; const k = P.halo ? 1.28 : 1; P.body.scale.set(k * (2 - br), k * br, k * (2 - br));
  if (P.head) { P.head.rotation.z = Math.sin(s * 0.9) * 0.07; P.head.rotation.y = Math.sin(s * 0.6) * 0.14 * (1 - walk); const e = P.head.userData.eyes; if (e) e.scale.y = (s % 3.7) < 0.12 ? 0.12 : 1; }
  P.legs?.forEach((l) => { if (l.userData.crab) l.rotation.z = Math.sin(s * 12 + l.userData.ph) * 0.3 * (0.08 + walk); else l.rotation.x = Math.sin(s * 10 + l.userData.ph) * 0.65 * walk; });
  if (P.tail) { P.tail.rotation.y = Math.sin(s * 3) * 0.28; P.tail.rotation.x = Math.sin(s * 1.7) * 0.06; } P.arms?.forEach((a) => (a.rotation.z = Math.sin(s * 2.1 + a.userData.k) * 0.09 * a.userData.k)); P.ears?.forEach((e, i) => (e.rotation.y = Math.sin(s * 2 + i) * 0.25));
  P.pair?.forEach((g) => { g.position.y = 0.72 + Math.sin(s * 3 + g.userData.k * 1.4) * 0.08; g.rotation.y = -g.userData.k * 0.18; g.userData.wings.forEach((w) => (w.rotation.z = w.userData.s * (0.35 + Math.sin(s * 14) * 0.4 * (0.4 + walk)))); g.userData.eyes.scale.y = ((s + g.userData.k) % 3.1) < 0.12 ? 0.12 : 1; });
  P.fish?.forEach((g) => { g.rotation.y = s * 1.1 + g.userData.i * Math.PI; g.position.y = 0.78 + Math.sin(s * 2 + g.userData.i * 3) * 0.12; g.userData.tail.rotation.y = Math.sin(s * 9 + g.userData.i) * 0.5; }); if (P.beam) { P.beam.rotation.z = Math.sin(s * 1.3) * 0.16; P.pans.forEach((p) => (p.rotation.z = -P.beam.rotation.z)); } if (P.water) P.water.scale.y = 1 + Math.sin(s * 4) * 0.12; if (P.halo) P.halo.rotation.z = s * 0.35;
}

/** Shadow beings: Rahu's great head, and the small wisps that patrol shrines. */
export function makeWisp(big = false) {
  const root = new THREE.Group(), b = grp(root); add(b, ico, 0x3a2160, [0, 0.8, 0], [0.42, 0.42, 0.42], null, { glow: 0.25, rim: 1.4 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; add(b, cone, i % 2 ? 0x53308a : 0x3a2160, [Math.cos(a) * 0.22, 1.1, Math.sin(a) * 0.22], [0.13, 0.5, 0.13], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], { glow: 0.3, rim: 1.2 }); } add(b, cone, 0x3a2160, [0, 0.25, 0], [0.25, 0.7, 0.25], [Math.PI, 0, 0], { glow: 0.2, rim: 1.2 }); for (const k of [-1, 1]) add(b, ball, 0xffe08a, [k * 0.15, 0.85, 0.36], [0.08, 0.05, 0.05], [0, 0, k * 0.4], { glow: 2.5 }); const g = glowSprite(0x8a5cc9, 2.6, 0.5); g.position.y = 0.8; b.add(g); if (big) b.scale.setScalar(1.9); root.userData = { body: b, seed: Math.random() * 9 }; return compact(root, 'w');
}
export function animateWisp(m, t) { const b = m.userData.body, s = t + m.userData.seed; b.position.y = 0.1 + Math.sin(s * 3) * 0.14; b.rotation.z = Math.sin(s * 2) * 0.12; }
