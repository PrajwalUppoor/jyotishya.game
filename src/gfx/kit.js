// Shared building blocks: seeded random, noise, toy-like materials, merged geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './rng.js';

export const U = { time: { value: 0 }, player: { value: new THREE.Vector3(0, -99, 0) }, rim: { value: new THREE.Color(0xffffff) }, cut: { value: new THREE.Vector4(0, 0, 0, 0) }, drift: { value: 0 } };
export { rng } from './rng.js';
const h2 = (x, y) => { let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; }
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const lerp = (a, b, t) => a + (b - a) * t;

/** Adds a soft rim light, which is what makes everything read as a lit toy. */
function rimPatch(m, strength) {
  const prev = m.onBeforeCompile, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); s.uniforms.uRim = U.rim; s.uniforms.uRimK = { value: strength };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimK;')
      .replace('#include <opaque_fragment>', `float rimF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);\noutgoingLight += uRim * rimF * uRimK * (0.35 + diffuseColor.rgb * (1.0 - 0.55 * diffuseColor.rgb));\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key + 'rim';
  return m;
}
const cache = new Map();
export function toy(color, { rough = 0.62, metal = 0, glow = 0, rim = 0.4, side } = {}) {
  const k = [color, rough, metal, glow, rim, side].join();
  if (!cache.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: glow ? color : 0, emissiveIntensity: glow, side: side ?? THREE.FrontSide });
    m.userData.shared = true; m.userData.toy = { rough, metal, glow, rim, side }; cache.set(k, rimPatch(m, rim));
  }
  return cache.get(k);
}

// ---------- joining small parts ----------
export const joined = new Map(); const glazes = new Map();
function glaze(t) { // one material for every colour that shares a finish
  const k = Object.values(t).join(); if (glazes.has(k)) return glazes.get(k);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: t.rough, metalness: t.metal, side: t.side ?? THREE.FrontSide }); m.userData.shared = true;
  m.onBeforeCompile = (s) => { s.uniforms.uGlowK = { value: t.glow }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlowK;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlowK;`); };
  m.customProgramCacheKey = () => 'glaze'; glazes.set(k, rimPatch(m, t.rim)); return m;
}
/** Joins the still parts of each moving group into one mesh per finish. Same look, far fewer draw calls. `key` names the model so its geometry is built once. */
export function compact(root, key, keep = []) {
  const groups = []; root.traverse((o) => { if (!o.isMesh && !o.isSprite) groups.push(o); }); let n = 0;
  for (const g of groups) {
    const sets = new Map(); for (const m of g.children) { const t = m.isMesh && !m.children.length && !keep.includes(m) && m.material.userData?.toy; if (t) { const k = Object.values(t).join(); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(m); } }
    for (const parts of sets.values()) {
      const id = `${key}/${n++}`, t = parts[0].material.userData.toy;
      if (!joined.has(id)) joined.set(id, (() => {
        const geo = mergeGeometries(parts.map((m) => {
          const q = m.geometry.clone(); q.userData = {}; q.deleteAttribute('uv'); m.updateMatrix(); q.applyMatrix4(m.matrix); const c = q.attributes.position.count; if (!q.index) q.setIndex([...Array(c).keys()]);
          const { r, g: gg, b } = m.material.color, a = new Float32Array(c * 3); for (let i = 0; i < c; i++) { a[i * 3] = r; a[i * 3 + 1] = gg; a[i * 3 + 2] = b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q;
        })); geo.userData.shared = true; return geo;
      })());
      parts.forEach((m) => g.remove(m)); const m = new THREE.Mesh(joined.get(id), glaze(t)); m.castShadow = t.glow < 1; m.receiveShadow = true; g.add(m);
    }
  }
  return root;
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
/** Builds one vertex-coloured geometry out of simple parts: [geometry, color, [x,y,z], [sx,sy,sz], [rx,ry,rz], shadeBottom] */
export function sculpt(parts) {
  const out = parts.map(([g, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], shade = 0.72]) => {
    g = g.index ? g.toNonIndexed() : g.clone();
    if (typeof s === 'number') s = [s, s, s];
    g.applyMatrix4(M4.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(...s)));
    g.computeBoundingBox(); const { min, max } = g.boundingBox; const n = g.attributes.position.count; const c = new THREE.Color(color), tone = g.attributes.tone; if (tone) g.deleteAttribute('tone'); const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = (shade + (1 - shade) * clamp((g.attributes.position.getY(i) - min.y) / (max.y - min.y || 1))) * (tone ? tone.getX(i) : 1); arr[i * 3] = c.r * t; arr[i * 3 + 1] = c.g * t; arr[i * 3 + 2] = c.b * t; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); g.deleteAttribute('uv'); return g;
  });
  return mergeGeometries(out);
}
/** Soft cloud shadows that drift over the land. Shared by ground, grass and plants so they line up. */
const speck = (() => { const r = rng(4242), d = new Uint8Array(64 * 64 * 4); for (let i = 0; i < d.length; i++) d[i] = r() * 256; const t = new THREE.DataTexture(d, 64, 64); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData = { shared: true }; return t; })();
U.speck = { value: speck };
export const CLOUDS = `uniform float uDrift; uniform float uTime; uniform sampler2D uSpeck;
  float ch(vec2 p){ return texture2D(uSpeck, (floor(p) + 0.5) / 64.0).r; } vec4 cn4(vec2 p){ vec2 i = floor(p), f = fract(p); return texture2D(uSpeck, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 64.0); } float cn(vec2 p){ return cn4(p).r; }
  float cloudShade(vec2 w){ vec2 q = w * 0.05 + vec2(uTime * 0.035, uTime * 0.018); return 1.0 - uDrift * smoothstep(0.46, 0.68, cn(q) * 0.68 + cn4(q * 2.3 + 7.0).g * 0.32); }`;
export function paintMat({ sway = 0, push = false, rough = 0.8, glow = 0, side, leafy = false } = {}) {
  if (leafy) side = THREE.DoubleSide;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: side ?? THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.time; s.uniforms.uPlayer = U.player; s.uniforms.uDrift = U.drift; s.uniforms.uSpeck = U.speck; s.uniforms.uSway = { value: sway };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSway; uniform vec3 uPlayer; varying float vCloud;\n' + CLOUDS).replace('#include <project_vertex>', '#include <project_vertex>\nvec4 lp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nlp = instanceMatrix * lp;\n#endif\nvCloud = cloudShade((modelMatrix * lp).xz);').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; float hy = max(position.y ${push || sway > 0.15 ? '' : '- 0.8'}, 0.0);
        float w = sin(uTime * 1.6 + ip.x * 0.35 + ip.z * 0.28) + 0.5 * sin(uTime * 3.1 + ip.x * 0.9 + position.y);
        transformed.x += w * uSway * hy; transformed.z += w * uSway * 0.5 * hy;
        ${push ? 'vec2 away = ip.xz - uPlayer.xz; float dd = length(away); float pw = (1.0 - smoothstep(0.2, 1.5, dd)) * hy; transformed.xz += normalize(away + 0.001) * pw * 0.9; transformed.y -= pw * 0.45;' : ''}
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCloud;').replace('#include <opaque_fragment>', 'outgoingLight *= vCloud;\n#include <opaque_fragment>');
    if (push || leafy) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    if (!push) { s.uniforms.uCut = U.cut; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uCut.w > 0.0 && vViewPosition.z < uCut.z) { float cd = length(gl_FragCoord.xy - uCut.xy) / uCut.w; vec2 cq = mod(gl_FragCoord.xy, 4.0); float th = fract((floor(cq.x) * 5.0 + floor(cq.y) * 3.0 + 0.5) / 8.0 + floor(cq.y) * 0.06); if (cd < 1.0 && th > smoothstep(0.35, 1.0, cd)) discard; }'); }
    if (glow) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * ${glow.toFixed(2)};\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `paint${push || sway > 0.15}${push}${glow}${leafy}`;
  return rimPatch(m, sway > 0.15 || push ? 0 : 0.3);
}

/** A clump of leaves: a dark heart with leaves laid over it like shingles. Lit as one soft ball. */
const clumps = [];
function clump(k) {
  if (clumps[k]) return clumps[k]; const r = rng(k * 31 + 5), v = [], n = [], c = [], tri = (a, b, d, N, t) => { for (const p of [a, b, d]) v.push(p.x, p.y, p.z); for (const q of N) n.push(q.x, q.y, q.z); c.push(t, t, t * 1.12); };
  const core = new THREE.IcosahedronGeometry(0.86, 1), P = core.attributes.position; for (let i = 0; i < P.count; i += 3) { const q = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(P, i + j)); tri(...q, q.map((x) => x.clone().normalize()), 0.72); }
  const N = 104; for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 1.86, a = i * 2.39996 + r() * 0.5, q = Math.sqrt(Math.max(0, 1 - y * y)), up = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), t = new THREE.Vector3(r() - 0.5, r() - 0.9, r() - 0.5).cross(up).normalize(), b = new THREE.Vector3().crossVectors(up, t);
    const o = up.clone().multiplyScalar(0.84 + r() * 0.08), L = 0.25 + r() * 0.1, W = 0.145 + r() * 0.05, lift = 0.05 + r() * 0.13, tip = o.clone().addScaledVector(b, L).addScaledVector(up, lift), back = o.clone().addScaledVector(b, -L * 0.8), l = o.clone().addScaledVector(t, W).addScaledVector(up, 0.07), m = o.clone().addScaledVector(t, -W).addScaledVector(up, 0.07), tone = 0.9 + r() * 0.24, s = up.clone();
    tri(back, m, tip, [s, s, s], tone); tri(back, tip, l, [s, s, s], tone * 0.93);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(c, 1)); return (clumps[k] = g);
}
/** One arching palm frond, pointing along +x: a rib with a feather of narrow leaflets. */
let frondG;
function frond() {
  if (frondG) return frondG; const v = [], n = [], c = [], at = (t) => new THREE.Vector3(t * 1.95, 0.34 * Math.sin(t * 2.1) - t * t * 0.95, 0), N = 13;
  const tri = (a, b, d, t) => { for (const p of [a, b, d]) { v.push(p.x, p.y, p.z); const q = new THREE.Vector3(p.x * 0.25, 1, p.z * 0.9).normalize(); n.push(q.x, q.y, q.z); c.push(t); } };
  for (let i = 0; i < 5; i++) { const a = at(i / 5), b = at((i + 1) / 5), w = 0.035 * (1 - i / 6), s = new THREE.Vector3(0, 0, w); tri(a.clone().sub(s), a.clone().add(s), b.clone().add(s), 1.25); tri(a.clone().sub(s), b.clone().add(s), b.clone().sub(s), 1.25); }
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const t = 0.14 + (i / N) * 0.88, a = at(t), b = at(Math.min(1.06, t + 0.085)), L = 0.62 * Math.sin(0.5 + t * 2.35), tip = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0.2 + t * 0.18, -0.13 - 0.1 * t, s * L)); if (s > 0) tri(a, tip, b, 0.86 + (i % 3) * 0.12); else tri(a, b, tip, 0.8 + (i % 3) * 0.12); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(c, 1)); return (frondG = g);
}
/** A chipped stone with flat faces. */
const crags = [];
function crag(k) {
  if (crags[k]) return crags[k]; const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, tone = new Float32Array(p.count), r = rng(k + 71);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = 0.84 + noise(x * 1.7 + k * 5 + 9, y * 1.7 + z * 2.3 + 9) * 0.34; p.setXYZ(i, x * d, y * d, z * d); } for (let i = 0; i < p.count; i += 3) tone.fill(0.88 + r() * 0.24, i, i + 3);
  g.computeVertexNormals(); g.setAttribute('tone', new THREE.BufferAttribute(tone, 1)); g.deleteAttribute('uv'); return (crags[k] = g);
}
export const G = {
  leaves: (k = 0) => clump(k % 4), frond, crag: (k = 0) => crag(k % 5),
  ico: (d = 2) => new THREE.IcosahedronGeometry(1, d), ball: (a = 18, b = 14) => new THREE.SphereGeometry(1, a, b), box: () => new THREE.BoxGeometry(1, 1, 1),
  cyl: (t = 1, b = 1, n = 10) => new THREE.CylinderGeometry(t, b, 1, n), cone: (n = 10) => new THREE.ConeGeometry(1, 1, n), torus: (t = 0.2, a = Math.PI * 2) => new THREE.TorusGeometry(1, t, 8, 24, a),
};
export function mesh(geo, mat, p, s = 1, r) {
  const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s); if (r) m.rotation.set(...r);
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function label(text, { size = 0.42, color = '#fff6dc', bg = 'rgba(38,20,12,.82)', font = 'Baloo 2 Variable' } = {}) {
  let aspect = 1;
  const t = canvasTex(512, 96, (c, w, h) => { c.font = `700 52px "${font}", sans-serif`; const tw = Math.min(w - 8, c.measureText(text).width + 56); aspect = w / h; c.fillStyle = bg; c.beginPath(); c.roundRect((w - tw) / 2, 8, tw, h - 16, 20); c.fill(); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 5, w - 40); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(size * aspect, size, 1); return s;
}
export function glowTex() { return glowTex.t ??= canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); }
export function glowSprite(color, size, opacity = 0.8) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; }
/** A soft dark patch under someone's feet, so that they stand on the ground and do not float over it. */
let blobG, blobM; export function footShade(r) { blobG ??= (() => { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); g.userData.shared = true; return g; })(); if (!blobM) { blobM = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x1a0c18, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); blobM.userData.shared = true; } const m = new THREE.Mesh(blobG, blobM); m.scale.setScalar(r); m.position.y = 0.05; m.renderOrder = 1; return m; }
/** Frees GPU memory for everything under a node, except shared cached materials. */
export function dispose(root) { root.traverse((o) => { if (o.isLight) o.dispose?.(); /* frees its shadow map */ if (!o.geometry && !o.material) return; if (!o.isSprite && !o.geometry?.userData.shared) o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!m.userData.shared) { if (m.map && m.map !== glowTex.t && !m.map.userData.shared) m.map.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); o.skeleton?.dispose(); }); }
