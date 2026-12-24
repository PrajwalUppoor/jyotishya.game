// Renderer and post-processing: bloom, tilt-shift (the "miniature" look), colour grade, adaptive resolution.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const Finish = {
  uniforms: { tDiffuse: { value: null }, uTilt: { value: 1 }, uFocus: { value: 0.46 }, uTex: { value: new THREE.Vector2() }, uVig: { value: 0.35 }, uTint: { value: new THREE.Color(1, 1, 1) }, uFade: { value: 0 }, uAberr: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTilt,uFocus,uVig,uFade,uAberr; uniform vec2 uTex; uniform vec3 uTint; varying vec2 vUv;
  void main(){ float d=max(0.0,abs(vUv.y-uFocus)-0.2)/0.55; float r=d*d*13.0*uTilt; vec3 c=texture2D(tDiffuse,vUv).rgb; float n=1.0;
    if(r>0.35){ for(int i=0;i<18;i++){ float f=float(i)+0.5; float a=f*2.39996; vec2 o=vec2(cos(a),sin(a))*sqrt(f/18.0)*r*uTex; c+=min(texture2D(tDiffuse,vUv+o).rgb,vec3(6.0)); n+=1.0; } c/=n; }
    if(uAberr>0.001){ vec2 q=(vUv-0.5)*uAberr*0.03; c.r=texture2D(tDiffuse,vUv+q).r; c.b=texture2D(tDiffuse,vUv-q).b; }
    float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(l),c,1.07)*uTint; c*=mix(vec3(0.95,0.98,1.07),vec3(1.02,1.0,0.97),smoothstep(0.02,0.6,l));
    vec2 v=vUv-0.5; c*=1.0-uVig*smoothstep(0.25,0.95,length(v)*1.25); gl_FragColor=vec4(c*(1.0-uFade),1.0); }`,
};
/** Draws the world into its own smooth-edged target, then hands a plain copy to the effects. The effects never pay for edge smoothing. */
class ScenePass extends Pass {
  constructor() {
    super(); this.needsSwap = false; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples: 4 });
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor=vec4(texture2D(t,u).rgb,1.0); }' }));
  }
  samples(n) { if (this.rt.samples !== n) { this.rt.samples = n; this.rt.dispose(); } }
  setSize(w, h) { this.rt.setSize(w, h); }
  render(r, write, read) { const auto = r.autoClear; r.autoClear = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.camera); if (!this.direct) { r.setRenderTarget(read); this.quad.render(r); } r.autoClear = auto; }
}
export class Stage {
  constructor(el, quality = 'high') {
    this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    const r = this.r; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; el.appendChild(r.domElement);
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.comp = new EffectComposer(r, rt); this.pass = new ScenePass(); Object.assign(this.pass, { scene: new THREE.Scene(), camera: new THREE.Camera() });
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.22, 0.5, 1.15); const full = this.bloom.setSize.bind(this.bloom); this.bloom.setSize = (w, h) => full(w / 2, h / 2); this.finish = new ShaderPass(Finish); const finish = this.finish.render.bind(this.finish); this.finish.render = (r, w, read, ...a) => finish(r, w, this.pass.direct ? this.pass.rt : read, ...a);
    for (const p of [this.pass, this.bloom, this.finish, new OutputPass()]) this.comp.addPass(p);
    this.scale = 1; this.slow = 0; this.avg = 16; this.setQuality(quality); addEventListener('resize', () => this.resize());
  }
  setQuality(q) { this.quality = q; this.pass.samples(q === 'low' ? 0 : 4); this.pass.direct = q === 'low'; // no bloom on low, so no copy is needed
    this.bloom.enabled = q !== 'low'; this.finish.uniforms.uTilt.value = q === 'low' ? 0 : 1; this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight; const pr = Math.min(devicePixelRatio, this.quality === 'high' ? 1.5 : 1) * this.scale;
    this.r.setPixelRatio(pr); this.r.setSize(w, h); this.comp.setPixelRatio(pr); this.comp.setSize(w, h); this.finish.uniforms.uTex.value.set(1 / w, 1 / h); this.onresize?.(w, h);
  }
  render(scene, camera, dt) {
    this.pass.scene = scene; this.pass.camera = camera; const a = innerWidth / innerHeight; if (Math.abs(camera.aspect - a) > 0.001) { camera.aspect = a; camera.updateProjectionMatrix(); }
    if (window.__speed && (this.skip = (this.skip || 0) + 1) % 8) return; // tests only: draw every 8th frame
    this.comp.render(dt);
    // Lower the resolution a step if the machine cannot hold about 40 fps.
    if (dt < 0.2) this.avg = this.avg * 0.97 + dt * 1000 * 0.03;
    if (this.avg > 26 && this.scale > 0.6 && performance.now() > (this.slow || 0)) { this.scale -= 0.13; this.slow = performance.now() + 4000; this.avg = 18; this.resize(); }
  }
  look({ tint = 0xffffff, bloom = 0.22, exposure = 1, vig = 0.35 }) { this.finish.uniforms.uTint.value.set(tint); this.bloom.strength = bloom; this.r.toneMappingExposure = exposure; this.finish.uniforms.uVig.value = vig; }
  fade(to, ms = 350) { ms /= window.__speed || 1; const u = this.finish.uniforms.uFade, from = u.value, t0 = performance.now(); return new Promise((ok) => { const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); u.value = from + (to - from) * k; k < 1 ? setTimeout(step, 14) : ok(); }; step(); }); }
}
