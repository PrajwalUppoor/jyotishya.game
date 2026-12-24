// Builds one region of the world from its description: terrain, sky, water, plants, buildings, shrine ring.
import * as THREE from 'three';
import { U, CLOUDS, rng, fbm, noise, smooth, clamp, lerp, toy, sculpt, paintMat, G, mesh, canvasTex, label, glowSprite } from './kit.js';
import { RASHIS, ELEMENTS, GRAHAS } from '../data/jyotish.js';
import { addDetails } from './details.js';

export const HALF = { x: 30, z: 42 };
const segDist = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
const curve = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getPoints(pts.length * 9).map((v) => [v.x, v.z]);

// ---------- sky ----------
export function makeSky(s) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: U.time, top: { value: new THREE.Color(s.top) }, mid: { value: new THREE.Color(s.mid) }, hor: { value: new THREE.Color(s.hor) }, sunC: { value: new THREE.Color(s.sun) }, sunD: { value: new THREE.Vector3(...s.dir).normalize() }, stars: { value: s.stars || 0 }, clouds: { value: s.clouds ?? 0.5 }, cloudC: { value: new THREE.Color(s.cloud || 0xffffff) }, disc: { value: s.disc ?? 0.03 }, ecl: { value: s.eclipse ? 1 : 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,sunC,sunD,cloudC; uniform float uTime,stars,clouds,disc,ecl;
    float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ return n(p)*.5+n(p*2.03)*.27+n(p*4.1)*.15+n(p*8.3)*.08; }
    void main(){ vec3 v=normalize(d); vec4 hill=vec4(0.0); float y=max(v.y,0.0); vec3 c=mix(hor,mid,smoothstep(0.0,0.22,y)); c=mix(c,top,smoothstep(0.18,0.75,y));
      if(stars>0.0){ for(int k=0;k<2;k++){ float sc=k==0?70.0:130.0; vec3 g=v*sc; vec3 id=floor(g); float r=h(id); if(r>0.975){ float dd=length(fract(g)-0.5); float tw=0.6+0.4*sin(uTime*(1.0+r*3.0)+r*400.0); c+=vec3(1.0,0.95,0.85)*smoothstep(0.28,0.0,dd)*tw*stars*(k==0?1.5:0.7)*smoothstep(0.02,0.2,v.y); } }
        float band=exp(-pow(dot(v,normalize(vec3(0.5,0.35,-0.6))),2.0)*14.0); c+=vec3(0.32,0.28,0.55)*band*fb(v.xz*5.0+v.y*3.0)*0.55*stars; }
      float sd=dot(v,sunD); float a=acos(clamp(sd,-1.0,1.0)); 
      if(ecl>0.5){ float ang=atan(v.y-sunD.y,v.x-sunD.x); float ray=0.7+0.3*sin(ang*9.0+uTime*0.3)*sin(ang*5.0-uTime*0.2); c+=sunC*exp(-max(a-disc,0.0)*9.0)*ray*1.6; c=mix(vec3(0.004,0.002,0.012),c,smoothstep(disc-0.004,disc+0.003,a)); }
      else { c+=sunC*(exp(-a*7.0)*0.35+exp(-a*2.2)*0.12); c=mix(c,sunC*1.9,smoothstep(disc,disc*0.8,a)); }
      vec2 az=normalize(v.xz+1e-5); for(int k=0;k<2;k++){ float K=float(k); float rh=(k==0?0.052:0.022)+(k==0?0.085:0.06)*fb(az*(k==0?3.1:5.3)+K*9.0+20.0); vec3 hc=mix(hor,mix(mid,top,0.35),k==0?0.32:0.17); hc=mix(hc,hor,smoothstep(rh,-0.01,v.y)*0.6); hill=mix(hill,vec4(hc,1.0),smoothstep(rh+0.002,rh-0.002,v.y)); }
      if(clouds>0.0&&v.y>0.01){ vec2 p=v.xz/(v.y+0.18)*1.1+uTime*0.006; float f=fb(p*1.4); float m=smoothstep(0.62-clouds*0.22,0.82,f)*smoothstep(0.01,0.16,v.y); float lit=smoothstep(0.0,0.35,fb(p*1.4+sunD.xz*0.16)-0.35); c=mix(c,mix(cloudC,mix(hor,mid,0.5)*0.85,lit*0.55),m*0.9); }
      c=mix(c,hill.rgb,hill.a); gl_FragColor=vec4(c,1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), mat); m.name = 'sky'; m.renderOrder = 10; m.frustumCulled = false; return m; // drawn last, so only the visible part is worked out
}
export function makeLights(scene, s, stage) {
  scene.environment = stage.env; scene.environmentIntensity = s.env ?? 0.35; scene.fog = new THREE.Fog(s.hor, s.fog?.[0] ?? 38, s.fog?.[1] ?? 120);
  const hemi = new THREE.HemisphereLight(s.mid, s.bounce || 0x8a7a50, s.hemi ?? 1.1); const sun = new THREE.DirectionalLight(s.sun, s.power ?? 3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  const dir = new THREE.Vector3(...s.dir).normalize(); if (dir.y < 0.42) { dir.y = 0.42; dir.normalize(); }
  scene.add(hemi, sun, sun.target); U.rim.value.set(s.rim || s.sun); U.drift.value = s.stars > 0.5 ? 0.12 : 0.1 + 0.28 * (s.clouds ?? 0.5);
  return { sun, follow(p) { const sx = Math.round(p.x * 2) / 2, sz = Math.round(p.z * 2) / 2; sun.target.position.set(sx, 0, sz); sun.position.copy(sun.target.position).addScaledVector(dir, 55); } };
}

// ---------- ground ----------
/** Earth with crisp path edges, pebbles, wheel ruts and mown-looking tufts, all worked out per pixel. */
export function landMat(path, { map = null, snow = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: U.time, uDrift: U.drift, uSpeck: U.speck, uPath: { value: path } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float road; varying float vRoad, vBig, vCloud; varying vec3 vW;\n' + CLOUDS).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = road; vW = (modelMatrix * vec4(position, 1.0)).xyz; vBig = cn(vW.xz * 0.31 + 3.0); vCloud = cloudShade(vW.xz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPath; varying float vRoad, vBig, vCloud; varying vec3 vW;\n' + CLOUDS).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 w = vW.xz; float big = vBig; vec4 m4 = cn4(w * 1.7); float mid = m4.g, fine = cn(w * 6.3 + 11.0);
      float road = vRoad + (mid - 0.5) * 0.75 + (fine - 0.5) * 0.2, on = 1.0 - smoothstep(1.62, 1.82, road);
      float lawn = cn(vec2(w.x * 9.0 + mid * 3.0, w.y * 3.2)); diffuseColor.rgb *= ${snow ? '0.95 + 0.07 * big + 0.05 * lawn' : '0.84 + 0.2 * big + 0.16 * lawn'};
      diffuseColor.rgb *= 1.0 - ${snow ? '0.12' : '0.3'} * (1.0 - smoothstep(1.7, 2.35, road));
      vec3 dirt = uPath * (0.86 + 0.14 * mid + 0.12 * fine); dirt *= 1.0 - 0.13 * smoothstep(0.62, 0.0, abs(abs(vRoad) - 0.72) * 2.4 + fine * 0.35); dirt *= 0.9 + 0.1 * smoothstep(1.75, 1.2, road);
      vec2 cell = floor(w * 2.6), f = fract(w * 2.6) - 0.5; vec4 pk = texture2D(uSpeck, (cell + 0.5) / 64.0); float id = pk.r; vec2 off = (pk.gb - 0.5) * 0.5; float rad = 0.09 + 0.17 * pk.a; vec2 q = (f - off) * vec2(1.0, 1.25); float d = length(q);
      if (id > 0.7) { float st = smoothstep(rad, rad - 0.05, d); dirt = mix(dirt * (1.0 - 0.28 * smoothstep(rad + 0.09, rad, d)), mix(uPath, vec3(0.62, 0.58, 0.54), 0.55) * (0.95 + 0.35 * dot(q / rad, vec2(-0.5, -0.6))), st); }
      diffuseColor.rgb = mix(diffuseColor.rgb, dirt, on * step(-0.3, vW.y));
      ${snow ? 'diffuseColor.rgb += (1.0 - on) * step(0.988, ch(floor(w * 16.0))) * (0.5 + 0.5 * sin(uTime * 2.0 + ch(floor(w * 16.0)) * 900.0)) * 0.5;' : ''}`).replace('#include <opaque_fragment>', 'outgoingLight *= vCloud;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'land' + snow; return m;
}

// ---------- plants ----------
const puff = (trunk, leaves, n = 5, spread = 1, y = 2.6) => { const r = rng(n * 7 + 3); const p = [[G.cyl(0.13, 0.24, 7), trunk, [0, y * 0.4, 0], [1, y * 0.85, 1]]]; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; const k = i === 0 ? 0 : 1; p.push([G.leaves(i), leaves[i % leaves.length], [Math.cos(a) * 0.75 * spread * k, y + (i === 0 ? 0.65 : r() * 0.5), Math.sin(a) * 0.75 * spread * k], [0.85 + r() * 0.35, 0.7 + r() * 0.25, 0.85 + r() * 0.35], [0, 0, 0], 0.5]); } return p; };
const PLANTS = {
  mango: () => puff(0x7a4a2a, [0x5fa23a, 0x74b544, 0x4d9037]), neem: () => puff(0x6b4a30, [0x8cc152, 0x7ab648, 0xa3cf62], 6, 1.15, 3),
  gulmohar: () => puff(0x6b4630, [0xf0532d, 0xff7a3c, 0xd93a24, 0x6ea33c], 6, 1.4, 2.7), jacaranda: () => puff(0x6b5040, [0xb08be8, 0xc9a6f5, 0x9672d6], 6, 1.2, 2.8), blossom: () => puff(0x70463a, [0xffa9c9, 0xffc4d8, 0xf787b0], 6, 1.15, 2.4), autumn: () => puff(0x5f3c26, [0xf2a33a, 0xe57f2a, 0xf6c452], 5, 1.1, 2.6),
  palm: () => { const p = []; for (let i = 0; i < 6; i++) p.push([G.cyl(0.13 - i * 0.008, 0.16 - i * 0.008, 7), i % 2 ? 0x9a7048 : 0x865d3a, [Math.sin(i * 0.22) * 0.5, 0.35 + i * 0.68, 0], [1, 0.72, 1], [0, 0, -0.12]]); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.28 * 2 + 0.2, up = i > 8; p.push([G.frond(), i % 2 ? 0x6ab54a : 0x57a340, [0.62, 4.32 + (up ? 0.08 : 0), 0], up ? [0.72, 0.6, 0.8] : [1, 1, 1], [0, -a, up ? 0.5 : 0.04 * (i % 3)], 0.8]); } for (let i = 0; i < 3; i++) p.push([G.ball(8, 6), 0x9b6a2f, [0.5 + Math.cos(i * 2) * 0.2, 4.1, Math.sin(i * 2) * 0.2], 0.15]); return p; },
  pine: () => { const p = [[G.cyl(0.13, 0.2, 7), 0x5b4030, [0, 0.5, 0]]]; for (let i = 0; i < 4; i++) { p.push([G.cone(9), 0x3f7f6a, [0, 1.2 + i * 0.68, 0], [1.15 - i * 0.24, 1.1, 1.15 - i * 0.24], [0, i, 0], 0.55]); p.push([G.cone(9), 0xf2f7ff, [0, 1.42 + i * 0.68, 0], [0.82 - i * 0.18, 0.72, 0.82 - i * 0.18], [0, i, 0], 0.85]); } return p; },
  banyan: () => { const p = [[G.cyl(0.6, 1, 9), 0x7b5a3e, [0, 1.6, 0], [1, 3.4, 1]]]; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1.4 + (i % 3) * 0.75; p.push([G.cyl(0.06, 0.09, 5), 0x8a6a4a, [Math.cos(a) * d, 1.7, Math.sin(a) * d], [1, 3.4, 1]]); p.push([G.leaves(i), [0x4e8a35, 0x659f3d, 0x3f7a30][i % 3], [Math.cos(a) * d, 3.9 + (i % 2) * 0.5, Math.sin(a) * d], [1.5, 0.95, 1.5], [0, 0, 0], 0.45]); } p.push([G.leaves(1), 0x74ad45, [0, 4.7, 0], [1.9, 1, 1.9], [0, 0, 0], 0.5]); return p; },
  cactus: () => [[G.cyl(0.3, 0.33, 9), 0x6c9a4a, [0, 0.9, 0], [1, 1.8, 1]], [G.ball(9, 6), 0x7bad55, [0, 1.8, 0], 0.3], [G.cyl(0.17, 0.17, 8), 0x6c9a4a, [0.5, 1.15, 0], [1, 0.8, 1]], [G.cyl(0.15, 0.15, 7), 0x6c9a4a, [0.3, 0.85, 0], [1, 0.45, 1], [0, 0, 1.57]], [G.ball(7, 5), 0xff6e8c, [0, 2.1, 0], 0.13]],
  rock: () => [[G.crag(1), 0x9a948c, [0, 0.35, 0], [0.9, 0.65, 0.75], [0.2, 0.5, 0], 0.6], [G.crag(2), 0xaaa49a, [0.6, 0.2, 0.3], [0.45, 0.35, 0.4], [0, 1, 0.3], 0.6]],
  redrock: () => [[G.crag(2), 0xc4603a, [0, 0.8, 0], [1.1, 1.5, 0.95], [0.1, 0.5, 0.1], 0.55], [G.crag(3), 0xda7a48, [0.8, 0.35, 0.3], [0.65, 0.6, 0.55], [0, 1, 0.3], 0.55]],
  icerock: () => [[G.crag(4), 0x9fb6d8, [0, 0.55, 0], [0.9, 1, 0.75], [0.2, 0.5, 0], 0.6], [G.crag(5), 0xf4f8ff, [0, 1.05, 0], [0.72, 0.5, 0.62], [0.2, 0.3, 0], 0.85]],
  bush: () => [0, 1, 2].map((i) => [G.leaves(i), [0x6fae42, 0x5c9c3a, 0x84bd50][i], [Math.cos(i * 2.1) * 0.4, 0.3, Math.sin(i * 2.1) * 0.4], [0.5, 0.42, 0.5], [0, 0, 0], 0.5]),
  marigold: () => { const p = []; for (let i = 0; i < 5; i++) { const x = Math.cos(i * 1.3) * 0.28, z = Math.sin(i * 1.3) * 0.28, y = 0.35 + (i % 3) * 0.08; p.push([G.cyl(0.02, 0.02, 4), 0x4f8a35, [x, y / 2, z], [1, y, 1]], [G.ico(1), i % 2 ? 0xffa21f : 0xffc933, [x, y, z], [0.12, 0.09, 0.12]]); } return p; },
  lily: () => { const p = []; for (let i = 0; i < 5; i++) { const x = Math.cos(i * 1.3) * 0.28, z = Math.sin(i * 1.3) * 0.28, y = 0.32 + (i % 3) * 0.08; p.push([G.cyl(0.02, 0.02, 4), 0x4f8a35, [x, y / 2, z], [1, y, 1]], [G.ico(1), i % 2 ? 0xffffff : 0xf9b3dc, [x, y, z], [0.11, 0.09, 0.11]]); } return p; },
  lotus: () => { const p = [[G.cyl(1, 1, 14), 0x4f9a56, [0.3, 0.02, 0.1], [0.55, 0.03, 0.55]], [G.cyl(1, 1, 12), 0x63ad60, [-0.5, 0.02, 0.4], [0.4, 0.03, 0.4]]]; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; p.push([G.ball(7, 5), i % 2 ? 0xff9cc6 : 0xffc3dd, [0.3 + Math.cos(a) * 0.15, 0.2, 0.1 + Math.sin(a) * 0.15], [0.08, 0.17, 0.08], [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]]); } p.push([G.ball(7, 5), 0xffd84a, [0.3, 0.16, 0.1], 0.09]); return p; },
};
export const LEAFY = ['mango', 'neem', 'gulmohar', 'jacaranda', 'blossom', 'autumn', 'banyan', 'bush', 'palm'];
const geoCache = {};
export const plantGeo = (k) => { if (!geoCache[k]) { geoCache[k] = sculpt(PLANTS[k]()); geoCache[k].userData.shared = true; } return geoCache[k]; };
const blade = () => { if (geoCache.blade) return geoCache.blade; const v = [], c = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, x = Math.cos(a), z = Math.sin(a), l = 0.6 + (i % 3) * 0.2, q = 0.08 + (i % 4) * 0.09; v.push(x * q - z * 0.065, 0, z * q + x * 0.065, x * q + z * 0.065, 0, z * q - x * 0.065, x * (q + 0.24), l, z * (q + 0.24)); c.push(0.6, 0.66, 0.6, 0.6, 0.66, 0.6, 1.3, 1.28, 1.02); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.userData.shared = true; return (geoCache.blade = g); };
export const grassGeo = () => blade();
export function scatter(geo, mat, items, { shadow = true, tint } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, items.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  items.forEach((it, i) => { M.compose(new THREE.Vector3(it.x, it.y, it.z), q.setFromAxisAngle(up, it.r || 0), new THREE.Vector3(it.s, it.sy || it.s, it.s)); m.setMatrixAt(i, M); if (tint) m.setColorAt(i, tint(it, c)); });
  m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); return m;
}

// ---------- buildings ----------
function house(wall, roof, r) {
  const p = [[G.box(), wall, [0, 1.1, 0], [3.4, 2.2, 2.8], [0, 0, 0], 0.85], [G.box(), 0x9c5a3a, [0, 0.12, 0], [3.8, 0.24, 3.9]], [G.box(), 0x6b3b22, [0, 0.85, 1.42], [0.8, 1.5, 0.08]], [G.box(), 0xe8b23a, [0, 1.66, 1.44], [1, 0.12, 0.1]]];
  for (const s of [-1, 1]) p.push([G.box(), 0x3f7f9c, [s * 1.1, 1.2, 1.42], [0.55, 0.6, 0.06]], [G.box(), 0xfff1d0, [s * 1.1, 1.2, 1.4], [0.7, 0.75, 0.05]], [G.cyl(0.09, 0.11, 8), 0x8a4b2a, [s * 1.6, 1.05, 1.85], [1, 1.9, 1]]);
  for (let i = 0; i < 5; i++) p.push([G.box(), i % 2 ? roof : new THREE.Color(roof).multiplyScalar(0.86).getHex(), [0, 2.2 + i * 0.24, 0.12], [4.3 - i * 0.62, 0.26, 4.2 - i * 0.78], [0, 0, 0], 0.8]);
  for (const s of [-1, 1]) p.push([G.box(), 0xfff1d0, [s * 1.1, 1.2, 1.455], [0.05, 0.6, 0.03]], [G.box(), 0xfff1d0, [s * 1.1, 1.2, 1.455], [0.55, 0.05, 0.03]], [G.box(), 0x8a4b2a, [s * 1.1, 0.8, 1.5], [0.8, 0.07, 0.2]], [G.box(), 0xf2c14a, [s * 1.6, 1.93, 1.85], [0.3, 0.12, 0.3]], [G.box(), 0xc9a06a, [s * 1.6, 0.3, 1.85], [0.32, 0.16, 0.32]]);
  for (const x of [-0.2, 0.2]) p.push([G.box(), 0x7d4829, [x, 0.85, 1.47], [0.34, 1.38, 0.03]], [G.ball(6, 4), 0xf2c14a, [x * 0.35, 0.85, 1.5], 0.035]);
  for (let i = 0; i < 7; i++) p.push([G.cone(4), i % 2 ? 0x5fa23a : 0xffa21f, [-0.48 + i * 0.16, 1.56, 1.5], [0.05, 0.17, 0.03], [Math.PI, 0, 0]]);
  p.push([G.box(), 0xb98a5a, [0, 0.06, 2.25], [1.5, 0.12, 0.6]]);
  for (let i = 0; i < 5; i++) { const w = 4.3 - i * 0.62, dz = 0.12 + (4.2 - i * 0.78) / 2, n = 11 - i * 2; for (let k = 0; k < n; k++) p.push([G.cyl(1, 1, 6), new THREE.Color(roof).multiplyScalar(k % 2 ? 0.98 : 0.8).getHex(), [((k + 0.5) / n - 0.5) * w, 2.13 + i * 0.24, dz], [w / n / 2.1, 0.12, 0.07]]); }
  p.push([G.cyl(1, 1, 7), new THREE.Color(roof).multiplyScalar(0.7).getHex(), [0, 3.34, 0.12], [0.09, 1.9, 0.09], [0, 0, 1.571]], [G.ball(7, 5), 0xf2c14a, [0.95, 3.36, 0.12], 0.13], [G.ball(7, 5), 0xf2c14a, [-0.95, 3.36, 0.12], 0.13]);
  p.push([G.box(), wall, [0, 0.45, 1.44], [3.42, 0.18, 0.04]]); if (r > 0.5) p.push([G.cyl(0.24, 0.3, 9), 0xb5653a, [1.35, 0.5, 2.3], [1, 0.5, 1]], [G.ico(1), 0x5fa23a, [1.35, 0.95, 2.3], 0.36]);
  return p;
}
export function temple(color) {
  const c = new THREE.Color(color), dk = c.clone().multiplyScalar(0.72).getHex(), st = 0xe9d3a6, p = [];
  for (let i = 0; i < 3; i++) p.push([G.box(), i % 2 ? 0xc79a63 : 0xd9b27c, [0, 0.15 + i * 0.3, 0.2 * -i], [8 - i * 0.7, 0.3, 6 - i * 0.7]]);
  for (const x of [-2.4, -0.9, 0.9, 2.4]) for (const z of [1.5]) p.push([G.cyl(0.22, 0.26, 8), st, [x, 2, z], [1, 2.2, 1]], [G.box(), c.getHex(), [x, 1.05, z], [0.66, 0.22, 0.66]], [G.box(), c.getHex(), [x, 3.1, z], [0.7, 0.24, 0.7]]);
  p.push([G.box(), st, [0, 2.05, -0.8], [5, 2.3, 3], [0, 0, 0], 0.8], [G.box(), 0x3a1f16, [0, 1.85, 0.72], [1.3, 1.9, 0.06]], [G.box(), 0xf2c14a, [0, 2.9, 0.76], [1.7, 0.2, 0.1]], [G.box(), dk, [0, 3.36, 0.1], [6.4, 0.3, 4.6]]);
  for (let i = 0; i < 6; i++) { const w = 4.6 - i * 0.62, y = 3.75 + i * 0.62; p.push([G.box(), i % 2 ? st : c.getHex(), [0, y, -0.7], [w, 0.5, w * 0.68], [0, 0, 0], 0.8], [G.box(), i % 2 ? c.getHex() : 0xf2c14a, [0, y + 0.28, -0.7], [w + 0.22, 0.12, w * 0.68 + 0.2]]); const n = Math.max(1, 5 - i); for (let k = 0; k < n; k++) p.push([G.ball(7, 5), i % 2 ? 0xd8452c : 0x2f8f8a, [(k - (n - 1) / 2) * (w / n), y + 0.02, -0.7 + w * 0.34], [0.2, 0.24, 0.12]]); }
  p.push([G.cyl(0.55, 0.8, 12), c.getHex(), [0, 7.6, -0.7], [1, 0.6, 1]]); for (const x of [-0.45, 0, 0.45]) p.push([G.ball(8, 6), 0xffcf4a, [x, 8.1, -0.7], 0.2], [G.cone(6), 0xffcf4a, [x, 8.45, -0.7], [0.09, 0.45, 0.09]]);
  return p;
}
const lampPost = () => [[G.cyl(0.5, 0.6, 8), 0xc9a06a, [0, 0.15, 0], [1, 0.3, 1]], [G.cyl(0.12, 0.18, 8), 0xd9b27c, [0, 1.1, 0], [1, 1.8, 1]], [G.cyl(0.42, 0.2, 10), 0xd9b27c, [0, 2.05, 0], [1, 0.16, 1]], [G.cyl(0.3, 0.14, 10), 0xd9b27c, [0, 1.35, 0], [1, 0.12, 1]]];
const signPost = () => [[G.cyl(0.07, 0.09, 6), 0x7a4a2a, [0, 0.6, 0], [1, 1.2, 1]], [G.box(), 0xb57b42, [0, 1.25, 0], [1.3, 0.6, 0.09]], [G.box(), 0x8a5a30, [0, 1.25, -0.01], [1.42, 0.72, 0.07]]];
export function gate(color) { const p = []; for (const s of [-1, 1]) { p.push([G.box(), 0xd9b27c, [s * 2.3, 1.7, 0], [0.7, 3.4, 0.7], [0, 0, 0], 0.8], [G.box(), color, [s * 2.3, 0.3, 0], [1, 0.6, 1]], [G.box(), color, [s * 2.3, 3.4, 0], [0.95, 0.22, 0.95]]); } p.push([G.box(), 0xe9d3a6, [0, 3.8, 0], [6.2, 0.5, 0.8]], [G.box(), color, [0, 4.12, 0], [5.2, 0.24, 0.7]], [G.box(), 0xe9d3a6, [0, 4.4, 0], [3.8, 0.4, 0.6]]); for (let i = -1; i <= 1; i++) p.push([G.ball(8, 6), 0xffcf4a, [i * 1.2, 4.8, 0], 0.22]); for (let i = 0; i < 9; i++) p.push([G.ico(1), i % 2 ? 0xff9d1f : 0xffd23e, [-1.8 + i * 0.45, 3.45 - Math.sin((i / 8) * Math.PI) * 0.55, 0.1], 0.14]); return p; }
function rangoli(color) { return canvasTex(256, 256, (c) => { c.translate(128, 128); c.lineCap = 'round'; const css = '#' + new THREE.Color(color).getHexString(); for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { c.save(); c.rotate((i / 12) * 6.283 + k * 0.26); c.strokeStyle = [css, '#ffffff', '#ffd34d'][k]; c.lineWidth = 5; c.beginPath(); const r = 36 + k * 32; c.ellipse(0, -r, 9 + k * 4, 18, 0, 0, 6.3); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -r - 24, 3.4, 0, 6.3); c.fill(); c.restore(); } }); }

/** A raised lotus platform for battles. */
export function makeDais(color) {
  const top = canvasTex(512, 512, (c) => { const hex = '#' + new THREE.Color(color).getHexString(); c.translate(256, 256); c.fillStyle = '#d8bb8c'; c.beginPath(); c.arc(0, 0, 256, 0, 6.3); c.fill(); const q = rng(9); for (let i = 0; i < 420; i++) { const a = q() * 6.3, r = q() * 250; c.fillStyle = q() < 0.5 ? 'rgba(90,60,30,.09)' : 'rgba(255,240,210,.12)'; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 2 + q() * 9, 0, 6.3); c.fill(); }
    const petals = (n, r, w, l, fill, line) => { for (let i = 0; i < n; i++) { c.save(); c.rotate((i / n) * 6.2832); c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(w, -r - l * 0.3, w * 0.8, -r - l * 0.75, 0, -r - l); c.bezierCurveTo(-w * 0.8, -r - l * 0.75, -w, -r - l * 0.3, 0, -r); c.globalAlpha = 0.62; c.fillStyle = fill; c.fill(); c.globalAlpha = 0.8; c.strokeStyle = line; c.lineWidth = 3; c.stroke(); c.restore(); } };
    petals(16, 118, 30, 78, '#f4dfb4', '#8a5a34'); petals(12, 62, 22, 62, hex, '#6b3a20'); petals(8, 18, 14, 42, '#fff0cc', '#8a5a34'); c.strokeStyle = '#7d5533'; for (const [r, w] of [[210, 4], [250, 7], [16, 4]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.stroke(); } for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.2832; c.fillStyle = i % 3 ? '#8a5a34' : hex; c.beginPath(); c.arc(Math.cos(a) * 230, Math.sin(a) * 230, i % 3 ? 3.5 : 6, 0, 6.3); c.fill(); } });
  const g = new THREE.Group(), side = toy(0xb08a5c); g.add(mesh(new THREE.CylinderGeometry(1.75, 1.83, 0.12, 48), [side, new THREE.MeshStandardMaterial({ map: top, roughness: 0.8 }), side], [0, 0.01, 0]), mesh(new THREE.CylinderGeometry(1.95, 2.02, 0.06, 48), toy(0x8f6c46), [0, -0.01, 0])); return g;
}

// ---------- the zodiac ring ----------
export function makeRing(color) {
  const g = new THREE.Group(); const floor = canvasTex(1024, 1024, (c) => {
    c.translate(512, 512); c.fillStyle = '#cbb08a'; c.beginPath(); c.arc(0, 0, 508, 0, 6.3); c.fill();
    for (let i = 0; i < 900; i++) { const a = Math.random() * 6.3, r = Math.random() * 500; c.fillStyle = `rgba(${Math.random() < 0.5 ? '90,60,30' : '255,240,210'},.10)`; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 3 + Math.random() * 14, 0, 6.3); c.fill(); }
    c.strokeStyle = '#7d5533'; for (const [r, w] of [[500, 12], [360, 6], [345, 3], [150, 6]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.stroke(); }
    for (let i = 0; i < 12; i++) { c.save(); c.rotate((i / 12) * 6.2832 + Math.PI / 12); c.lineWidth = 4; c.beginPath(); c.moveTo(0, -150); c.lineTo(0, -500); c.stroke(); c.restore(); c.save(); c.rotate((i / 12) * 6.2832); c.fillStyle = '#6b4226'; c.font = '700 76px "Yatra One"'; c.textAlign = 'center'; c.fillText(RASHIS[i].dev.slice(0, 2), 0, -232); c.restore(); }
    c.fillStyle = '#' + new THREE.Color(color).getHexString(); for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * 6.2832); c.globalAlpha = 0.75; c.beginPath(); c.ellipse(0, -78, 26, 58, 0, 0, 6.3); c.fill(); c.restore(); }
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(10.6, 10.9, 0.3, 48), [toy(0xa98a62), new THREE.MeshStandardMaterial({ map: floor, roughness: 0.85 }), toy(0xa98a62)]); disc.position.y = 0.0; disc.rotation.y = Math.PI / 2; disc.receiveShadow = true; g.add(disc);
  const plinths = RASHIS.map((r, i) => {
    const a = (i / 12) * Math.PI * 2, x = Math.sin(a) * 8.6, z = -Math.cos(a) * 8.6, col = ELEMENTS[r.el].color; const q = new THREE.Group(); q.position.set(x, 0.15, z);
    const top = new THREE.MeshStandardMaterial({ color: 0xb79a72, emissive: col, emissiveIntensity: 0, roughness: 0.4 });
    q.add(mesh(G.cyl(0.62, 0.78, 8), toy(0xa07c55), [0, 0.22, 0], [1, 0.44, 1]), mesh(G.cyl(0.55, 0.6, 8), top, [0, 0.5, 0], [1, 0.14, 1]));
    const gem = mesh(new THREE.OctahedronGeometry(0.26), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.25 }), [0, 1.05, 0]); q.add(gem);
    const glow = glowSprite(col, 2.6, 0); glow.position.y = 1; q.add(glow); const tag = label(`${r.sym}\uFE0E ${r.name}`, { size: 0.5 }); tag.position.y = 1.85; q.add(tag); g.add(q);
    return { i, group: q, gem, glow, top, tag, x, z, lit: 0, set(v) { this.lit = v; } };
  });
  const orb = mesh(G.ball(28, 20), new THREE.MeshStandardMaterial({ color: 0x55504c, emissive: color, emissiveIntensity: 0, roughness: 0.35 }), [0, 1.9, 0], 0.55); const halo = glowSprite(color, 5, 0); halo.position.y = 1.9; g.add(mesh(sculpt([[G.cyl(0.7, 0.95, 10), 0xc9a06a, [0, 0.3, 0], [1, 0.4, 1]], [G.cyl(0.32, 0.5, 10), 0xd9b27c, [0, 0.8, 0], [1, 0.7, 1]], [G.cyl(0.62, 0.3, 10), color, [0, 1.2, 0], [1, 0.2, 1]]]), paintMat()), orb, halo);
  const beams = new THREE.Group(); g.add(beams);
  return { group: g, plinths, orb, halo, beams, power: 0,
    beam(from, to, col) { const a = plinths[from], b = plinths[to]; const len = Math.hypot(a.x - b.x, a.z - b.z); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.6), transparent: true, opacity: 0.85 })); m.position.set((a.x + b.x) / 2, 1.2, (a.z + b.z) / 2); m.rotation.set(Math.PI / 2, 0, -Math.atan2(b.x - a.x, b.z - a.z), 'YXZ'); m.rotation.set(0, 0, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize()); beams.add(m); },
    clear() { beams.clear(); plinths.forEach((p) => p.set(0)); },
    update(t, dt) { for (const p of plinths) { const cur = p.gem.material.emissiveIntensity; p.gem.material.emissiveIntensity = lerp(cur, p.lit ? 2.2 : 0.25, dt * 6); p.top.emissiveIntensity = lerp(p.top.emissiveIntensity, p.lit ? 0.8 : 0, dt * 6); p.glow.material.opacity = lerp(p.glow.material.opacity, p.lit ? 0.75 : 0, dt * 6); p.gem.rotation.y = t * 0.8 + p.i; p.gem.position.y = 1.05 + Math.sin(t * 2 + p.i) * 0.06; p.gem.scale.setScalar(p.lit ? 1.35 : 1); } orb.material.emissiveIntensity = lerp(orb.material.emissiveIntensity, this.power * 1.5, dt * 2); halo.material.opacity = lerp(halo.material.opacity, this.power * 0.7, dt * 2); orb.position.y = 1.9 + Math.sin(t * 1.3) * 0.08; } };
}

// ---------- region ----------
export function buildZone(z, stage) {
  const scene = new THREE.Scene(), r = rng(z.seed || 7), ups = []; scene.add(makeSky(z.sky)); const lights = makeLights(scene, z.sky, stage);
  const paths = z.paths.map(curve), ring = z.ring, lakes = z.lakes || [];
  const pd = (x, y) => { let m = 1e9; for (const p of paths) for (let i = 1; i < p.length; i++) { const d = segDist(x, y, p[i - 1], p[i]); if (d < m) m = d; } return m; };
  const flats = [...(ring ? [[ring[0], ring[1], 12.5]] : []), ...(ring && z.temple !== false ? [[ring[0], ring[1] - 15, 6]] : []), ...z.houses.map((h) => [h[0], h[1], 3.6])];
  const height = (x, y) => {
    let h = (fbm(x * 0.055 + z.seed, y * 0.055) - 0.42) * z.amp; h *= 0.25 + 0.75 * smooth(1.5, 9, pd(x, y));
    for (const [fx, fz, fr] of flats) h *= smooth(fr, fr + 6, Math.hypot(x - fx, y - fz));
    if (h < 0) h = -0.28 * (1 - Math.exp(h / 0.28)); // hollows stay above the waterline; only lakes may block the way
    const e = Math.max((Math.abs(x) - HALF.x) / 16, (Math.abs(y) - HALF.z) / 16, 0); const pass = 1 - 0.85 * (1 - smooth(3, 9, Math.abs(x - (y < 0 ? z.exit[0] : z.entry[0])))) ; if (e > 0) h += smooth(0, 1.2, e) * (z.rim ?? 7) * (0.5 + noise(x * 0.12, y * 0.12)) * (Math.abs(y) > HALF.z && Math.abs(x) < HALF.x ? pass : 1);
    for (const [lx, lz, lr] of lakes) { const w = Math.hypot(x - lx, y - lz) + (noise(x * 0.3, y * 0.3) - 0.5) * 2.4; h = lerp(h, -1.7, 1 - smooth(lr * 0.72, lr * 1.12, w)); }
    return h;
  };
  // terrain
  const W = 116, D = 140, geo = new THREE.PlaneGeometry(W, D, 116, 140); geo.rotateX(-Math.PI / 2); const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), road = new Float32Array(pos.count); const cA = new THREE.Color(z.ground[0]), cB = new THREE.Color(z.ground[1]), cP = new THREE.Color(z.ground[2]), cS = new THREE.Color(z.ground[3] || 0xe2c98f), cc = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getZ(i), h = height(x, y); pos.setY(i, h); cc.lerpColors(cA, cB, clamp(fbm(x * 0.13, y * 0.13 + 9) * 1.5 - 0.3)); road[i] = Math.min(9, pd(x, y));  if (h < 0) cc.lerp(cS, smooth(-0.1, -0.75, h)); if (h < -1) cc.multiplyScalar(0.75); const v = 0.93 + noise(x * 2.3, y * 2.3) * 0.12; col.set([cc.r * v, cc.g * v, cc.b * v], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('road', new THREE.BufferAttribute(road, 1)); geo.computeVertexNormals(); const grain = canvasTex(256, 256, (c) => { c.fillStyle = '#e9e9e9'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 205 + Math.random() * 50; c.fillStyle = `rgba(${v},${v},${v},.55)`; c.beginPath(); c.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 0, 6.3); c.fill(); } }); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(28, 34);
  const ground = new THREE.Mesh(geo, landMat(cP, { map: grain, snow: z.plants.some((q) => q[0] === 'pine') })); ground.receiveShadow = true; ground.renderOrder = 1; scene.add(ground); // after the things that stand on it: hidden ground costs nothing
  // water
  for (const [lx, lz, lr] of lakes) {
    const wg = new THREE.PlaneGeometry(lr * 2.8, lr * 2.8, 44, 44); wg.rotateX(-Math.PI / 2); const dep = new Float32Array(wg.attributes.position.count); for (let i = 0; i < dep.length; i++) dep[i] = -0.42 - height(wg.attributes.position.getX(i) + lx, wg.attributes.position.getZ(i) + lz); wg.setAttribute('dep', new THREE.BufferAttribute(dep, 1));
    const wm = new THREE.ShaderMaterial({ transparent: true, uniforms: { uTime: U.time, a: { value: new THREE.Color(z.water?.[0] ?? 0x2f9fc4) }, b: { value: new THREE.Color(z.water?.[1] ?? 0x155a8c) }, sky: { value: new THREE.Color(z.sky.mid) }, sunC: { value: new THREE.Color(z.sky.sun) }, sunD: { value: new THREE.Vector3(...z.sky.dir).normalize() } },
      vertexShader: 'attribute float dep; varying float vD; varying vec3 w; void main(){ vD=dep; vec4 p=modelMatrix*vec4(position,1.0); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying float vD; varying vec3 w; uniform float uTime; uniform vec3 a,b,sky,sunC,sunD; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float s(vec2 p){return n(p*1.3+uTime*.35)+n(p*2.7-uTime*.5)*.5;}
      void main(){ if(vD<0.0) discard; vec2 e=vec2(.08,0.); float c0=s(w.xz); vec3 N=normalize(vec3((c0-s(w.xz+e.xy))*1.1,1.0,(c0-s(w.xz+e.yx))*1.1)); vec3 V=normalize(cameraPosition-w); float fr=pow(1.0-max(dot(N,V),0.0),3.0); vec3 c=mix(a,b,smoothstep(0.0,1.2,vD)); c=mix(c,sky,0.2+0.6*fr); vec3 H=normalize(V+sunD); c+=sunC*pow(max(dot(N,H),0.0),160.0)*1.6; float gl=n(w.xz*6.+uTime*.7)*n(w.xz*8.3-uTime*.6); c+=sunC*smoothstep(.62,.8,gl)*.55; float cr=smoothstep(.96,1.05,c0+ .12*sin(uTime)); c+=cr*.12; float foam=smoothstep(.2,.02,vD+ (n(w.xz*2.5+uTime*.4)-.5)*.16); c=mix(c,vec3(1.0),foam*.75); gl_FragColor=vec4(c,mix(.72,.95,smoothstep(0.,.8,vD))); }` });
    const wm2 = new THREE.Mesh(wg, wm); wm2.position.set(lx, -0.42, lz); wm2.renderOrder = 1; scene.add(wm2);
  }
  // colliders
  const cols = []; const block = (x, y, rad) => cols.push([x, y, rad]);
  const keep = [...z.keep.map((k) => [k[0], k[1], k[2] ?? 3.2]), ...flats.map((f) => [f[0], f[1], f[2] + 0.6])]; const free = (x, y, m = 0) => keep.every(([kx, ky, kr]) => Math.hypot(x - kx, y - ky) > kr + m) && !(z.patches || []).some(([px, pz, pr]) => Math.hypot(x - px, y - pz) < pr + m);
  // plants
  const trees = [];
  for (const [kind, n, inside = 0.5] of z.plants) {
    const small = ['bush', 'marigold', 'lily', 'rock', 'icerock', 'cactus'].includes(kind), items = [];
    if (kind === 'lotus') { for (const [lx, lz, lr] of lakes) for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * lr * 0.8; items.push({ x: lx + Math.cos(a) * d, z: lz + Math.sin(a) * d, y: -0.42, s: 0.7 + r() * 0.6, r: r() * 6 }); } }
    else for (let i = 0, t = 0; i < n && t < n * 30; t++) {
      const outer = r() > inside; let x, y; if (outer) { const side = r(); x = (r() * 2 - 1) * 46; y = (r() * 2 - 1) * 58; if (side < 0.62) x = (r() < 0.5 ? -1 : 1) * (HALF.x - 1 + r() * 15); else y = (r() < 0.5 ? -1 : 1) * (HALF.z + 1 + r() * 14); } else { x = (r() * 2 - 1) * HALF.x; y = (r() * 2 - 1) * HALF.z; }
      if (pd(x, y) < (small ? 2.1 : 3.4) || !free(x, y, small ? 0 : 1)) continue; const h = height(x, y); if (h < -0.25) continue; const s = (kind === 'banyan' ? 1.1 : small ? 0.8 : 1) * (0.8 + r() * 0.55);
      items.push({ x, z: y, y: h - 0.06, s, r: r() * 6.28 }); i++; trees.push({ x, z: y, s, kind }); if (!['marigold', 'lily'].includes(kind)) block(x, y, (kind === 'banyan' ? 1.3 : kind === 'redrock' ? 1.3 : small ? 0.55 : 0.5) * s);
    }
    if (items.length) scene.add(scatter(plantGeo(kind), paintMat({ sway: ['rock', 'redrock', 'icerock', 'cactus', 'lotus'].includes(kind) ? 0 : 0.022, leafy: LEAFY.includes(kind) }), items, { shadow: !['marigold', 'lily'].includes(kind), tint: (it, c) => c.setHSL(0, 0, 0.88 + ((it.x * 7.3) % 1 + 1) % 1 * 0.14) }));
  }
  // short grass
  const gcol = new THREE.Color(z.grass?.color ?? z.ground[0]), tuft = []; for (let i = 0; i < (stage.quality === 'low' ? 0.35 : 1) * (z.grass?.n ?? 7000) * 2.1; i++) { const x = (r() * 2 - 1) * 40, y = (r() * 2 - 1) * 50; if (pd(x, y) < 1.9 || noise(x * 0.14 + 4, y * 0.14) < 0.33) continue; if (ring && Math.hypot(x - ring[0], y - ring[1]) < 11.3) continue; const h = height(x, y); if (h < -0.2) continue; tuft.push({ x, z: y, y: h, s: 0.35 + r() * 0.3, r: r() * 6 }); }
  if (tuft.length) scene.add(scatter(blade(), paintMat({ sway: 0.2, push: true, side: THREE.DoubleSide }), tuft, { shadow: false, tint: (it, c) => c.copy(gcol).multiplyScalar(0.86 + noise(it.x * 0.5, it.z * 0.5) * 0.5) }));
  // starlit grass, where spirits live
  const tall = []; for (const [px, pz, pr] of z.patches || []) for (let i = 0; i < pr * pr * 17; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * pr; const x = px + Math.cos(a) * d, y = pz + Math.sin(a) * d, h = height(x, y); if (h > -0.3) tall.push({ x, z: y, y: h, s: 0.8 + r() * 0.4, sy: (0.75 + r() * 0.5) * (1.1 - (d / pr) * 0.35), r: r() * 6 }); }
  if (tall.length) { const tc = new THREE.Color(z.tall ?? 0x3fa08a); scene.add(scatter(blade(), paintMat({ sway: 0.16, push: true, side: THREE.DoubleSide, glow: 0.18 }), tall, { shadow: false, tint: (it, c) => c.copy(tc).multiplyScalar(0.85 + noise(it.x * 2, it.z * 2) * 0.5) })); }
  // houses, lamp, gates, signs
  const pm = paintMat({}); const put = (parts, x, y, rot = 0, s = 1, rad = 0) => { const m = mesh(sculpt(parts), pm, [x, height(x, y), y], s, [0, rot, 0]); scene.add(m); if (rad) block(x, y, rad); return m; };
  z.houses.forEach((h, i) => { put(house(h[3], h[4], i % 2), h[0], h[1], h[2], 1.12, 2.7); const d = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshStandardMaterial({ map: rangoli(h[4]), transparent: true, depthWrite: false, roughness: 1 })); d.rotation.set(-Math.PI / 2, 0, 0); const fx = h[0] + Math.sin(h[2]) * 3.7, fz = h[1] + Math.cos(h[2]) * 3.7; d.position.set(fx, height(fx, fz) + 0.05, fz); scene.add(d); });
  const [lx, lz] = z.lamp; put(lampPost(), lx, lz, 0, 1.1, 0.8); const flames = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; for (const [rad, hy] of [[0.36, 2.42], [0.26, 1.64]]) { const f = mesh(G.ball(8, 6), toy(0xffa62e, { glow: 2.4 }), [lx + Math.cos(a) * rad, height(lx, lz) + hy, lz + Math.sin(a) * rad], [0.055, 0.12, 0.055]); f.castShadow = false; scene.add(f); flames.push(f); } } const lg = glowSprite(0xffa040, 4, 0.5); lg.position.set(lx, height(lx, lz) + 2.1, lz); scene.add(lg); ups.push((t) => { flames.forEach((f, i) => (f.scale.y = 0.12 + Math.sin(t * 11 + i * 2) * 0.025)); lg.material.opacity = 0.42 + Math.sin(t * 7) * 0.06; });
  const barrier = {}; for (const [key, [gx, gz]] of [['exit', z.exit], ['entry', z.entry]]) { if ((key === 'entry' && z.first) || (key === 'exit' && z.last)) continue; const gm = put(gate(z.accent), gx, gz, 0, 1); if (key === 'entry') barrier.back = gm; block(gx - 2.4, gz, 0.7); block(gx + 2.4, gz, 0.7); if (key === 'exit') { const v = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.3), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uTime: U.time, k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec2 u; uniform float uTime,k; void main(){ float s=sin(u.x*14.+sin(u.y*9.+uTime*1.4)*2.+uTime)*.5+.5; vec3 c=mix(vec3(.12,.05,.25),vec3(.45,.25,.8),s*.6); gl_FragColor=vec4(c,(.55+.3*s)*k*smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x)); }' })); v.position.set(gx, height(gx, gz) + 1.65, gz); scene.add(v); barrier.mesh = v; } }
  for (const s of z.signs || []) { put(signPost(), s[0], s[1], s[3] || 0, 1, 0.4); }
  // shrine
  let ringObj = null; if (ring) { ringObj = makeRing(z.accent); ringObj.group.position.set(ring[0], 0, ring[1]); scene.add(ringObj.group); block(ring[0], ring[1], 1.1); ringObj.plinths.forEach((p) => block(ring[0] + p.x, ring[1] + p.z, 0.75)); ups.push((t, dt) => ringObj.update(t, dt)); if (z.temple !== false) { put(temple(z.accent), ring[0], ring[1] - 15, 0, 1); for (const x of [-3, -1, 1, 3]) for (const y of [-2, 0, 1.6]) block(ring[0] + x, ring[1] - 15 + y, 1.5); } }
  addDetails({ scene, z, height, pd, trees, ups, low: stage.quality === 'low', ring, lakes });
  // drifting particles
  const pt = z.motes || { color: 0xfff2b0, n: 120, fall: -0.1 }; const pg = new THREE.BufferGeometry(), pa = new Float32Array(pt.n * 3); for (let i = 0; i < pt.n; i++) pa.set([(r() - 0.5) * 44, r() * 12, (r() - 0.5) * 44], i * 3); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3)); const motes = new THREE.Points(pg, new THREE.PointsMaterial({ size: pt.size ?? 0.14, map: glowSprite(0, 1).material.map, color: pt.color, transparent: true, opacity: 0.85, depthWrite: false, blending: pt.solid ? THREE.NormalBlending : THREE.AdditiveBlending })); motes.frustumCulled = false; scene.add(motes);
  ups.push((t, dt, p) => { for (let i = 0; i < pt.n; i++) { pa[i * 3 + 1] -= pt.fall * dt * (1 + (i % 5) * 0.2); pa[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.35; if (pa[i * 3 + 1] < 0) pa[i * 3 + 1] += 12; if (pa[i * 3 + 1] > 12) pa[i * 3 + 1] -= 12; } motes.position.set(p.x, 0, p.z); pg.attributes.position.needsUpdate = true; });
  // restored grahas glow in the sky
  const orbs = {}; const setSky = (list) => list.forEach((g, i) => { if (orbs[g]) return; const a = -0.95 + i * 0.32, q = new THREE.Group(); q.position.set(Math.sin(a) * 120, 44 + Math.sin(i * 1.7) * 9, -Math.cos(a) * 120); const b = new THREE.Mesh(G.ball(14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(GRAHAS[g].color).multiplyScalar(1.25), fog: false })); b.scale.setScalar(g === 'sun' ? 3 : 2); const gl = glowSprite(GRAHAS[g].color, 15, 0.55); q.add(b, gl); if (g === 'saturn') { const rr = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.35, 6, 32), b.material); rr.scale.z = 0.3; rr.rotation.x = 1.2; q.add(rr); } scene.add(q); orbs[g] = q; });
  const canStand = (x, y) => { if (Math.abs(x) > HALF.x || y > HALF.z + 1 || y < -HALF.z - 1) return false; return height(x, y) > -0.5; };
  const slide = (p, rad = 0.4) => { for (const [cx, cz, cr] of cols) { const dx = p.x - cx, dz = p.z - cz, m = cr + rad; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz); if (d < m && d > 0.001) { p.x = cx + (dx / d) * m; p.z = cz + (dz / d) * m; } } };
  return { scene, height, lights, ring: ringObj, ringAt: ring, block, cols, canStand, slide, setSky, barrier, open(v) { if (barrier.mesh) barrier.mesh.visible = !v; this.isOpen = v; }, update(t, dt, p) { ups.forEach((f) => f(t, dt, p)); lights.follow(p); } };
}
