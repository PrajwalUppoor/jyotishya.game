// Shared building blocks: seeded random, noise, toy-like materials, merged geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const U = { time: { value: 0 }, player: { value: new THREE.Vector3(0, -99, 0) }, rim: { value: new THREE.Color(0xffffff) }, cut: { value: new THREE.Vector4(0, 0, 0, 0) } };
export { rng } from './rng.js';
const h2 = (x, y) => { let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; }
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const lerp = (a, b, t) => a + (b - a) * t;

/** Adds a soft rim light, which is what makes everything read as a lit toy. */
function rimPatch(m, strength) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); s.uniforms.uRim = U.rim;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace('#include <opaque_fragment>', `float rimF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);\noutgoingLight += uRim * rimF * ${strength.toFixed(2)} * (0.35 + diffuseColor.rgb);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rim' + strength;
  return m;
}
const cache = new Map();
export function toy(color, { rough = 0.62, metal = 0, glow = 0, rim = 0.4, side } = {}) {
  const k = [color, rough, metal, glow, rim, side].join();
  if (!cache.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: glow ? color : 0, emissiveIntensity: glow, side: side ?? THREE.FrontSide });
    m.userData.shared = true; cache.set(k, rimPatch(m, rim));
  }
  return cache.get(k);
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
/** Builds one vertex-coloured geometry out of simple parts: [geometry, color, [x,y,z], [sx,sy,sz], [rx,ry,rz], shadeBottom] */
export function sculpt(parts) {
  const out = parts.map(([g, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], shade = 0.72]) => {
    g = g.index ? g.toNonIndexed() : g.clone();
    if (typeof s === 'number') s = [s, s, s];
    g.applyMatrix4(M4.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(...s)));
    g.computeBoundingBox(); const { min, max } = g.boundingBox; const n = g.attributes.position.count; const c = new THREE.Color(color); const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = shade + (1 - shade) * clamp((g.attributes.position.getY(i) - min.y) / (max.y - min.y || 1)); arr[i * 3] = c.r * t; arr[i * 3 + 1] = c.g * t; arr[i * 3 + 2] = c.b * t; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); g.deleteAttribute('uv'); return g;
  });
  return mergeGeometries(out);
}
export function paintMat({ sway = 0, push = false, rough = 0.8, glow = 0, side } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: side ?? THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.time; s.uniforms.uPlayer = U.player;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uPlayer;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; float hy = max(position.y ${push || sway > 0.15 ? '' : '- 0.8'}, 0.0);
        float w = sin(uTime * 1.6 + ip.x * 0.35 + ip.z * 0.28) + 0.5 * sin(uTime * 3.1 + ip.x * 0.9 + position.y);
        transformed.x += w * ${sway.toFixed(3)} * hy; transformed.z += w * ${(sway * 0.5).toFixed(3)} * hy;
        ${push ? 'vec2 away = ip.xz - uPlayer.xz; float dd = length(away); float pw = (1.0 - smoothstep(0.2, 1.5, dd)) * hy; transformed.xz += normalize(away + 0.001) * pw * 0.9; transformed.y -= pw * 0.45;' : ''}
      #endif`);
    if (push) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    if (!push) { s.uniforms.uCut = U.cut; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uCut;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uCut.w > 0.0 && vViewPosition.z < uCut.z) { float cd = length(gl_FragCoord.xy - uCut.xy) / uCut.w; vec2 cq = mod(gl_FragCoord.xy, 4.0); float th = fract((floor(cq.x) * 5.0 + floor(cq.y) * 3.0 + 0.5) / 8.0 + floor(cq.y) * 0.06); if (cd < 1.0 && th > smoothstep(0.35, 1.0, cd)) discard; }'); }
    if (glow) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * ${glow.toFixed(2)};\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `paint${sway}${push}${glow}`;
  return rimPatch(m, sway > 0.15 || push ? 0 : 0.3);
}

export const G = {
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
/** Frees GPU memory for everything under a node, except shared cached materials. */
export function dispose(root) { root.traverse((o) => { if (!o.geometry && !o.material) return; if (!o.isSprite && !o.geometry?.userData.shared) o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!m.userData.shared) { if (m.map && m.map !== glowTex.t && !m.map.userData.shared) m.map.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); }); }
