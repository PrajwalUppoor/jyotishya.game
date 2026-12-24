// Small living details: fallen leaves, wildflowers, reeds, butterflies, birds, smoke and flags.
// Decoration only. Nothing here blocks the way, and it draws its own random numbers, so the layout of each region never changes.
import * as THREE from 'three';
import { U, rng, noise, sculpt, paintMat, G, glowTex } from './kit.js';

const FALLEN = { gulmohar: [0xf0532d, 0xff8a4c], jacaranda: [0xb08be8, 0xc9a6f5], blossom: [0xffa9c9, 0xffd6e4], autumn: [0xe57f2a, 0xf6c452], mango: [0x8a9a3a, 0xb59a48], neem: [0xb9c46a, 0x9cae52], banyan: [0x9a8a3a, 0x6f8f3c] };
const tri = (list, colors) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(list.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); return g; };
const leafGeo = () => tri([-0.5, 0, 0, 0, 0.1, 0.24, 0.5, 0.03, 0, -0.5, 0, 0, 0.5, 0.03, 0, 0, 0.12, -0.24], [0.8, 0.8, 0.8, 1, 1, 1, 0.95, 0.95, 0.95, 0.75, 0.75, 0.75, 0.9, 0.9, 0.9, 1.05, 1.05, 1.05]);
function flowerGeo() { const p = [], c = []; for (let i = 0; i < 5; i++) { const a = i * 1.2566, f = (d, q) => [Math.cos(a + q) * d, Math.sin(a + q) * d]; const [x1, z1] = f(0.8, -0.5), [x2, z2] = f(0.8, 0.5), [x3, z3] = f(1.1, 0); p.push(0, 0.5, 0, x2, 0.62, z2, x1, 0.62, z1, x1, 0.62, z1, x2, 0.62, z2, x3, 0.6, z3); for (let k = 0; k < 6; k++) c.push(...(k === 0 ? [1, 0.75, 0.2] : [1, 1, 1])); } return tri(p, c); }
const reedGeo = () => sculpt([0, 1, 2, 3, 4].flatMap((i) => { const a = i * 2.1, x = Math.cos(a) * 0.16, z = Math.sin(a) * 0.16, h = 0.8 + (i % 3) * 0.28, t = [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]; return [[G.cone(3), i % 2 ? 0x7d9a48 : 0x91ab56, [x, h / 2, z], [0.03, h, 0.03], t], ...(i % 2 ? [] : [[G.cyl(1, 1, 5), 0x7a4a2a, [x * 1.4, h * 0.98, z * 1.4], [0.045, 0.24, 0.045], t]])]; }));
const shroomGeo = () => sculpt([[G.cyl(0.7, 1, 6), 0xf4e6cc, [0, 0.35, 0], [0.16, 0.7, 0.16]], [G.ball(8, 5), 0xd8452c, [0, 0.72, 0], [0.42, 0.26, 0.42]], [G.cyl(0.7, 1, 5), 0xf4e6cc, [0.42, 0.2, 0.2], [0.1, 0.4, 0.1]], [G.ball(7, 4), 0xe8703c, [0.42, 0.42, 0.2], [0.25, 0.16, 0.25]]]);
const wing = (() => { let g; return () => g ??= tri([0, 0, -0.32, 0, 0, 0.3, 1, 0, 0.42, 0, 0, -0.32, 1, 0, 0.42, 0.72, 0, -0.5, 0, 0, 0.3, 0, 0, -0.32, -1, 0, 0.42, -1, 0, 0.42, 0, 0, -0.32, -0.72, 0, -0.5], [0.35, 0.35, 0.35, 0.35, 0.35, 0.35, 1, 1, 1, 0.35, 0.35, 0.35, 1, 1, 1, 0.9, 0.9, 0.9, 0.35, 0.35, 0.35, 0.35, 0.35, 0.35, 1, 1, 1, 1, 1, 1, 0.35, 0.35, 0.35, 0.9, 0.9, 0.9]); })();
/** Flapping wings, moved by the shader. */
function flyers(n, speed, lift, unlit) {
  const m = new (unlit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat fl = sin(uTime * ${speed.toFixed(1)} + float(gl_InstanceID) * 1.7); transformed.y += abs(position.x) * (0.25 + fl * ${lift.toFixed(2)}); transformed.x *= 1.0 - 0.35 * abs(fl);`); }; m.customProgramCacheKey = () => 'fly' + speed + unlit;
  const g = wing().clone(), im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; return im;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color();
function lay(scene, geo, mat, items) { // items: x y z s, yaw, tilt, color
  if (!items.length) return; const m = new THREE.InstancedMesh(geo, mat, items.length); items.forEach((it, i) => { M.compose(P.set(it.x, it.y, it.z), Q.setFromEuler(E.set(it.tilt || 0, it.r, 0)), Z.setScalar(it.s)); m.setMatrixAt(i, M); m.setColorAt(i, C.set(it.c ?? 0xffffff)); }); m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
}

export function addDetails({ scene, z, height, pd, trees, ups, low, ring, lakes }) {
  const r = rng((z.seed || 7) * 13 + 101), night = (z.sky.stars || 0) > 0.5, snow = z.plants.some((q) => q[0] === 'pine'), some = low ? 0.4 : 1, dry = z.grass?.n < 4500, open = (x, y) => !(ring && Math.hypot(x - ring[0], y - ring[1]) < 11.4);
  const soft = paintMat({ side: THREE.DoubleSide, rough: 0.9 });
  // leaves and petals under the trees
  const fallen = []; for (const t of trees) { const c = FALLEN[t.kind]; if (!c || Math.abs(t.x) > 38 || Math.abs(t.z) > 50) continue; for (let i = 0; i < 11 * some; i++) { const a = r() * 6.28, d = (0.5 + Math.sqrt(r()) * 2.3) * t.s, x = t.x + Math.cos(a) * d, y = t.z + Math.sin(a) * d, h = height(x, y); if (h < -0.3 || !open(x, y)) continue; fallen.push({ x, z: y, y: h + 0.03, s: 0.16 + r() * 0.13, r: r() * 6.28, tilt: (r() - 0.5) * 0.4, c: c[r() < 0.5 ? 0 : 1] }); } }
  lay(scene, leafGeo(), soft, fallen);
  // tiny wildflowers in drifts, and small stones beside the road
  const wild = snow ? [] : z.last ? [0xc9a4ff, 0xf0b0ff] : dry ? [0xffc46a, 0xff8a5a] : night ? [0xd8e8ff, 0x9fc4ff] : [0xffffff, 0xfff0a8, 0xffc4dc], tiny = [], stones = [];
  for (let i = 0; wild.length && i < 2200 * some; i++) { const x = (r() * 2 - 1) * 36, y = (r() * 2 - 1) * 46, k = noise(x * 0.16 + 40, y * 0.16 + 7); if (k < 0.62 || pd(x, y) < 2.1 || !open(x, y)) continue; const h = height(x, y); if (h < -0.1) continue; tiny.push({ x, z: y, y: h + 0.03, s: 0.1 + r() * 0.07, r: r() * 6, c: wild[Math.floor(noise(x * 0.09, y * 0.09 + 50) * 2.99) % wild.length] }); }
  lay(scene, flowerGeo(), soft, tiny);
  for (let i = 0; i < 2600 * some && stones.length < 170; i++) { const x = (r() * 2 - 1) * 32, y = (r() * 2 - 1) * 46, d = pd(x, y); if (d < 1.65 || d > 2.4 || !open(x, y)) continue; stones.push({ x, z: y, y: height(x, y) + 0.01, s: 0.06 + r() * r() * 0.17, r: r() * 6, c: snow ? 0xc8d6f0 : dry ? 0xd08a62 : 0xb9b1a4 }); }
  lay(scene, sculpt([[G.crag(2), 0xffffff, [0, 0, 0], [1, 0.62, 0.85], [0, 0, 0], 0.7]]), paintMat({}), stones);
  // reeds at the water's edge, mushrooms in the shade
  const reeds = []; for (const [lx, lz, lr] of lakes) for (let i = 0; i < 420 * some && reeds.length < 150; i++) { const a = r() * 6.28, d = lr * (0.75 + r() * 0.5), x = lx + Math.cos(a) * d, y = lz + Math.sin(a) * d, h = height(x, y); if (h > -0.2 || h < -0.62 || pd(x, y) < 2.6 || noise(x * 0.4, y * 0.4 + 20) < 0.45) continue; reeds.push({ x, z: y, y: h, s: 0.75 + r() * 0.5, r: r() * 6 }); }
  if (!snow) lay(scene, reedGeo(), paintMat({ sway: 0.03 }), reeds);
  const caps = []; for (const t of trees) if (['banyan', 'mango', 'neem', 'jacaranda'].includes(t.kind) && r() < 0.3 && Math.abs(t.x) < 34) { const a = r() * 6.28, x = t.x + Math.cos(a) * (0.55 + (t.kind === 'banyan' ? 1.2 : 0)) * t.s, y = t.z + Math.sin(a) * (0.55 + (t.kind === 'banyan' ? 1.2 : 0)) * t.s; caps.push({ x, z: y, y: height(x, y) - 0.02, s: 0.3 + r() * 0.25, r: r() * 6, c: night ? 0xa8c8ff : 0xffffff }); }
  lay(scene, shroomGeo(), paintMat({ glow: night ? 0.5 : 0 }), caps);

  // butterflies by day, over the flowers
  const spots = tiny.filter((_, i) => i % 9 === 0).slice(0, 18); if (spots.length && !night && !low) {
    const b = flyers(spots.length, 17, 0.95, false), cs = [0xffb52e, 0xff7a4c, 0x7fc8ff, 0xfff4c8, 0xff9cc6]; spots.forEach((_, i) => b.setColorAt(i, C.set(cs[i % cs.length]))); scene.add(b);
    ups.push((t) => { spots.forEach((s, i) => { const q = t * 0.5 + i * 7.3, x = s.x + Math.sin(q) * 1.9 + Math.sin(q * 2.7) * 0.5, y = s.z + Math.cos(q * 0.83) * 1.9 + Math.cos(q * 2.1) * 0.5, dx = Math.cos(q) * 1.9 + Math.cos(q * 2.7) * 1.35, dz = -Math.sin(q * 0.83) * 1.58 - Math.sin(q * 2.1) * 1.05; M.compose(P.set(x, Math.max(s.y, height(x, y)) + 0.75 + Math.sin(q * 3.1) * 0.3, y), Q.setFromEuler(E.set(0, Math.atan2(dx, dz), 0)), Z.setScalar(0.15)); b.setMatrixAt(i, M); }); b.instanceMatrix.needsUpdate = true; });
  }
  // a small flock, far up
  const n = 9, birds = flyers(n, 6, 0.55, true); for (let i = 0; i < n; i++) birds.setColorAt(i, C.set(night ? 0x2a3060 : 0x4a3a3a)); scene.add(birds);
  ups.push((t) => { for (let i = 0; i < n; i++) { const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, a = t * 0.09 - row * 0.045, R = 44 + side * row * 1.5; M.compose(P.set(Math.sin(a) * R, 19 + Math.sin(t * 0.4 + i) * 0.5, Math.cos(a) * R - 6), Q.setFromEuler(E.set(0, a + Math.PI / 2, 0.18)), Z.setScalar(0.62)); birds.setMatrixAt(i, M); } birds.instanceMatrix.needsUpdate = true; });

  // cooking smoke from each roof
  z.houses.forEach((h, k) => { const puffs = [0, 1, 2, 3, 4].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: night ? 0x8a94c0 : 0xf4ece0, transparent: true, opacity: 0, depthWrite: false })); scene.add(s); return s; }); const bx = h[0] - Math.sin(h[2]) * 0.9, bz = h[1] - Math.cos(h[2]) * 0.9, by = height(h[0], h[1]) + 3.7; ups.push((t) => puffs.forEach((s, i) => { const q = (t * 0.16 + i / 5 + k * 0.37) % 1; s.position.set(bx + q * 1.1 + Math.sin(t * 0.7 + i * 2) * 0.2 * q, by + q * 3.4, bz + q * 0.3); s.scale.setScalar(0.55 + q * 1.9); s.material.opacity = 0.34 * Math.sin(q * 3.14) * (1 - q * 0.4); })); });
  // warm light pooled under the lamp
  const [lx, lz] = z.lamp, pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xff9a3c, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); pool.rotation.x = -Math.PI / 2; pool.position.set(lx, height(lx, lz) + 0.12, lz); scene.add(pool); const base = night ? 0.4 : 0.15; ups.push((t) => (pool.material.opacity = base + Math.sin(t * 7) * 0.018 + Math.sin(t * 11.3) * 0.012));
  // the temple's flag
  if (ring && z.temple !== false) {
    const x = ring[0], y = ring[1] - 15.7, pole = new THREE.Mesh(sculpt([[G.cyl(1, 1, 6), 0xd9a93a, [0, 0.9, 0], [0.04, 1.9, 0.04]], [G.ball(7, 5), 0xffcf4a, [0, 1.9, 0], 0.09]]), paintMat({})); pole.position.set(x, 8, y); scene.add(pole);
    const fg = new THREE.PlaneGeometry(1.5, 0.7, 10, 3); fg.translate(0.78, 0, 0); const fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) fp.setY(i, fp.getY(i) * (1 - fp.getX(i) / 1.62)); const fm = new THREE.MeshStandardMaterial({ color: 0xf0801f, roughness: 0.8, side: THREE.DoubleSide }); fm.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x * 4.2 - uTime * 5.0) * 0.16 * position.x; transformed.y += sin(position.x * 3.0 - uTime * 3.6) * 0.06 * position.x;'); }; fm.customProgramCacheKey = () => 'flag'; const f = new THREE.Mesh(fg, fm); f.position.set(x, 9.45, y); f.castShadow = true; scene.add(f);
  }
}
