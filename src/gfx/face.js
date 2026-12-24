// A drawn face laid over the head: eyes that look around and blink, brows, and a mouth that talks. Redrawn only when something changes.
import * as THREE from 'three';
import { canvasTex, lerp, clamp } from './kit.js';

const SIZE = 256, SPAN = 0.4, PX = SIZE / SPAN, INK = '#1d1118';
/** How each mood sits on the face: eye opening, lower lid, brow height, brow slant (+ is angry), smile. */
export const MOODS = {
  calm: { open: 1, squint: 0.1, up: 0, slant: 0, smile: 0.45 }, happy: { open: 0.95, squint: 0.42, up: 0.5, slant: -0.1, smile: 1 }, worried: { open: 1, squint: 0, up: 0.35, slant: -0.85, smile: -0.5 },
  angry: { open: 0.84, squint: 0.3, up: -0.45, slant: 1, smile: -0.55 }, stern: { open: 0.84, squint: 0.12, up: -0.15, slant: 0.55, smile: -0.12 }, curious: { open: 1.06, squint: 0, up: 0.8, slant: -0.15, smile: 0.2 }, joy: { open: 0.1, squint: 0.2, up: 0.7, slant: -0.1, smile: 1.15 },
};
const css = (c, k = 1) => { const q = new THREE.Color(c); return `rgb(${[q.r, q.g, q.b].map((v) => Math.round(clamp(Math.pow(v, 1 / 2.2) * k) * 255)).join()})`; };

export function makeFace(o, K, onHead, HEAD) {
  const NU = 18, NV = 16, pos = [], uv = [], nor = [], idx = []; // a patch of the head's own surface, a hair in front of it
  for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) { const a = lerp(-0.98, 0.98, j / NU), h = lerp(0.66, -0.8, i / NV), p = onHead(a, h, 0.0022), q = onHead(a, h, 0.03).sub(p).normalize(); pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); uv.push((p.x - HEAD[0]) / SPAN + 0.5, (p.y - HEAD[1]) / SPAN + 0.5); }
  for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const k = i * (NU + 1) + j; idx.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  let ctx; const map = canvasTex(SIZE, SIZE, (c) => (ctx = c)); const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.receiveShadow = true;
  const F = { mesh, was: '', open: 1, squint: 0.1, up: 0, slant: 0, smile: 0.4, talk: 0, gx: 0, gy: 0, blink: 0 }, mood = o.stern ? 'stern' : 'calm'; F.rest = mood; Object.assign(F, MOODS[mood]);
  F.draw = () => { const v = [F.open * 12, F.squint * 8, F.up * 8, F.slant * 8, F.smile * 8, F.talk * 6, F.gx * 7, F.gy * 6, F.blink * 5].map(Math.round).join(); if (v === F.was) return false; F.was = v; paint(ctx, F, o, K); map.needsUpdate = true; return true; }; F.draw(); return F;
}

function paint(c, F, o, K) {
  c.clearRect(0, 0, SIZE, SIZE); c.lineCap = c.lineJoin = 'round'; const old = o.old ? 1 : 0, brow = css(o.brow ?? K.hair), iris = o.iris ?? 0x5a3018, open = clamp(F.open * (1 - F.blink), 0, 1.1), M = SIZE / 2;
  for (const s of [-1, 1]) {
    const cx = M + s * 0.094 * PX, cy = M + 0.014 * PX, W = 25, H = 32 * (o.kid ? 1.08 : 1);
    const b = c.createRadialGradient(cx + s * 17, cy + 47, 2, cx + s * 17, cy + 47, 27); b.addColorStop(0, `rgba(226,84,70,${0.34 + Math.max(0, F.smile) * 0.14})`); b.addColorStop(1, 'rgba(226,84,70,0)'); c.fillStyle = b; c.fillRect(cx + s * 17 - 28, cy + 19, 56, 56);
    const tilt = F.slant * 9, inn = cx - s * W, out = cx + s * W, topIn = cy - H * 1.32 * open + Math.max(0, tilt) * 1.3, topOut = cy - H * 1.32 * open - Math.min(0, tilt) * 1.1 , low = cy + H * 1.2 * (1 - F.squint * 0.62);
    if (open < 0.2) { const d = F.open < 0.3 ? -13 : 9; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(inn, cy + 9 - d * 0.3); c.quadraticCurveTo(cx, cy + 9 + d * 1.2, out, cy + 9 - d * 0.3); c.stroke(); if (o.lash) { c.lineWidth = 4; c.beginPath(); c.moveTo(out, cy + 9 - d * 0.3); c.lineTo(out + s * 7, cy + 5 - d * 0.3); c.stroke(); } }
    else {
      const eye = new Path2D(); eye.moveTo(inn, cy + 3); eye.bezierCurveTo(inn, topIn, out, topOut, out, cy); eye.bezierCurveTo(out, low, inn, low, inn, cy + 3); c.save(); c.clip(eye); c.fillStyle = '#fffaf2'; c.fillRect(cx - 40, cy - 50, 80, 100);
      const ix = cx + F.gx * 9 - s * 1.5, iy = cy - 1 - F.gy * 8; const q = c.createLinearGradient(0, iy - 24, 0, iy + 24); q.addColorStop(0, css(iris, 0.35)); q.addColorStop(0.55, css(iris, 0.85)); q.addColorStop(1, css(iris, 1.7)); c.fillStyle = q; c.beginPath(); c.ellipse(ix, iy, 20, 26, 0, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = '#140a10'; c.beginPath(); c.ellipse(ix, iy + 1, 10, 13.5, 0, 0, 7); c.fill();
      const sh = c.createLinearGradient(0, topIn * 0.4 + cy * 0.6 - 8, 0, cy + 4); sh.addColorStop(0, 'rgba(40,16,30,.42)'); sh.addColorStop(1, 'rgba(40,16,30,0)'); c.fillStyle = sh; c.fillRect(cx - 40, cy - 50, 80, 60); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ix - 6, iy - 9, 6.5, 7.5, 0, 0, 7); c.fill(); c.globalAlpha = 0.75; c.beginPath(); c.arc(ix + 7, iy + 10, 3.4, 0, 7); c.fill(); c.globalAlpha = 1; c.restore();
      c.strokeStyle = INK; c.lineWidth = o.lash ? 7 : 6; c.beginPath(); c.moveTo(inn, cy + 3); c.bezierCurveTo(inn, topIn, out, topOut, out, cy); c.stroke(); c.globalAlpha = 0.35; c.lineWidth = 2.5; c.beginPath(); c.moveTo(out, cy); c.bezierCurveTo(out, low, inn, low, inn, cy + 3); c.stroke(); c.globalAlpha = 1;
      if (o.lash) { c.lineWidth = 4.5; for (const [x, y, dx, dy] of [[1, 0, 9, -7], [0.86, -0.42, 8, -9]]) { c.beginPath(); c.moveTo(cx + s * W * x, cy + H * open * y); c.lineTo(cx + s * (W * x + dx), cy + H * open * y + dy); c.stroke(); } }
    }
    const by = cy - 47 - F.up * 7 - (s > 0 && F.up > 0.6 && F.smile < 0.5 ? 5 : 0), th = (o.lash ? 6 : 9) + old * 3; c.strokeStyle = brow; c.fillStyle = brow; const x0 = cx - s * 21, y0 = by + tilt * 0.95 + 3, x1 = cx + s * 29, y1 = by - tilt * 0.55 + 7, mx = cx + s * 4, my = by - 8; c.beginPath(); c.moveTo(x0, y0 - th / 2); c.quadraticCurveTo(mx, my - th / 2, x1, y1); c.quadraticCurveTo(mx, my + th / 1.6, x0, y0 + th / 2); c.closePath(); c.fill(); c.lineWidth = 2.5; c.stroke();
    if (old) { c.strokeStyle = css(K.skin, 0.72); c.lineWidth = 2.5; c.globalAlpha = 0.7; for (const d of [0, 8]) { c.beginPath(); c.moveTo(out + s * 7, cy + 6 + d); c.lineTo(out + s * 17, cy + 3 + d * 1.6); c.stroke(); } c.beginPath(); c.arc(cx - s * 3, cy + 22, 22, 0.6, 2.5); c.stroke(); c.globalAlpha = 1; }
  }
  // mouth
  const my = M + 0.112 * PX, sm = F.smile, w = 19 + Math.max(0, sm) * 7, t = F.talk; c.strokeStyle = '#5a1f22'; c.lineWidth = 4.5; const cor = my - sm * 6;
  if (t < 0.12) { c.beginPath(); c.moveTo(M - w, cor); c.quadraticCurveTo(M, my + sm * 11, M + w, cor); c.stroke(); if (sm > 0.8) { c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.arc(M + s * (w + 1), cor, 4, s > 0 ? -1 : 2.4, s > 0 ? 0.9 : 4.2); c.stroke(); } } }
  else { const ww = w * (1.02 - t * 0.28), d = 7 + t * 21; c.save(); c.beginPath(); c.moveTo(M - ww, cor); c.quadraticCurveTo(M, cor + sm * 5, M + ww, cor); c.bezierCurveTo(M + ww * 0.9, cor + d, M - ww * 0.9, cor + d, M - ww, cor); c.closePath(); c.fillStyle = '#4a1218'; c.fill(); c.clip(); c.fillStyle = '#e0626a'; c.beginPath(); c.ellipse(M, cor + d * 0.88, ww * 0.6, d * 0.36, 0, 0, 7); c.fill(); if (sm > -0.2) { c.fillStyle = '#fffaf2'; c.beginPath(); c.roundRect(M - ww * 0.72, cor - 5, ww * 1.44, 9.5 + sm * 2, 4); c.fill(); } c.restore(); c.beginPath(); c.moveTo(M - ww, cor); c.quadraticCurveTo(M, cor + sm * 5, M + ww, cor); c.bezierCurveTo(M + ww * 0.9, cor + d, M - ww * 0.9, cor + d, M - ww, cor); c.closePath(); c.stroke(); }
  if (o.lash) { c.globalAlpha = 0.3; c.fillStyle = '#c23b48'; c.beginPath(); c.ellipse(M, my + 9 + Math.max(0, sm) * 3 + t * 19, 10, 3.6, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  const ex = o.extra || [], ty = M - 0.083 * PX; if (ex.includes('bindi')) { c.fillStyle = '#d8262a'; c.beginPath(); c.arc(M, ty + 6, 6, 0, 7); c.fill(); } if (ex.includes('tilak')) { c.strokeStyle = '#fff3d8'; c.lineWidth = 5; c.beginPath(); c.moveTo(M - 9, ty - 24); c.quadraticCurveTo(M - 9, ty + 12, M, ty + 12); c.quadraticCurveTo(M + 9, ty + 12, M + 9, ty - 24); c.stroke(); c.strokeStyle = '#d8262a'; c.lineWidth = 6; c.beginPath(); c.moveTo(M, ty - 24); c.lineTo(M, ty + 4); c.stroke(); }
}
