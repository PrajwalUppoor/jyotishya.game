// Plays a battle on a small stage: camera moves, elemental effects, timing rings, and the command strip.
import * as THREE from 'three';
import { makeSky, makeLights, plantGeo, scatter, temple, LEAFY, landMat, makeDais, grassGeo } from './gfx/world.js';
import { toy, mesh, G, glowSprite, paintMat, rng, sculpt, dispose, U, fbm } from './gfx/kit.js';
import { Fx } from './gfx/fx.js';
import { makeSpiritModel, animateSpirit, makeWisp, animateWisp } from './gfx/models.js';
import { Battle, SIGNATURES, CHANNELS, SPIRITS, displayName, AWAKEN_LEVEL, xpFrom, gainXp, makeSpirit } from './logic/battle.js';
import { RASHIS, GRAHAS, ELEMENTS, DIGNITY, dignity, elementMult, makeRiddles, SEVEN } from './data/jyotish.js';
import { levelOf } from './data/difficulty.js';
import { h, css, wait, keyLayer, isOk, choose, spiritPic, toast, esc } from './ui/ui.js';
import { audio } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z); const SPOT = { ally: V(-2.5, 0, 1.5), foe: V(2.6, 0, -1.9) };
const fxCol = { fire: [0xff5a1f, 0xffb02e, 0xffe08a], earth: [0x8a6a3a, 0xa8c04a, 0xd9b27c], air: [0x9fe8f0, 0xffffff, 0x7fd0dc], water: [0x3f8cff, 0x7fd0ff, 0xe0f8ff] };

export class BattleScene {
  constructor(game, zone, foes, o = {}) {
    this.game = game; this.o = o; this.zone = zone; const save = game.save; this.party = save.party.slice(0, 4); this.foeMons = foes; this.b = new Battle(this.party, foes, { foeGrahas: o.grahas || [], skill: Math.max(0.05, Math.min(0.95, (o.skill ?? 0.3) + levelOf(save).skill)), foeScale: levelOf(save).foe, riddles: levelOf(save).riddles });
    const s = (this.scene = new THREE.Scene()); s.add(makeSky(zone.sky)); this.lights = makeLights(s, zone.sky, game.stage); this.lights.follow(V(0, 0, 0)); const r = rng(zone.seed + 5);
    const g2 = new THREE.PlaneGeometry(130, 130, 70, 70); g2.rotateX(-Math.PI / 2); const p = g2.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(zone.ground[0]), b = new THREE.Color(zone.ground[1]), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); p.setY(i, d > 11 ? (fbm(x * 0.06 + zone.seed, z * 0.06) - 0.3) * Math.min(1, (d - 11) / 14) * 7 : 0); q.lerpColors(a, b, fbm(x * 0.3, z * 0.3)); c.set([q.r, q.g, q.b], i * 3); } g2.setAttribute('color', new THREE.BufferAttribute(c, 3)); g2.setAttribute('road', new THREE.BufferAttribute(new Float32Array(p.count).fill(9), 1)); g2.computeVertexNormals(); const gr = new THREE.Mesh(g2, landMat(new THREE.Color(zone.ground[2]), { snow: zone.plants.some((q) => q[0] === 'pine') })); gr.receiveShadow = true; gr.renderOrder = 1; s.add(gr);
    const y = (x, z) => { const d = Math.hypot(x, z); return d > 11 ? (fbm(x * 0.06 + zone.seed, z * 0.06) - 0.3) * Math.min(1, (d - 11) / 14) * 7 - 0.1 : 0; };
    for (const [k, n] of zone.plants) { if (k === 'lotus') continue; const small = ['marigold', 'lily', 'bush', 'rock'].includes(k), it = []; for (let i = 0; i < Math.min(n, small ? 50 : 34); i++) { const an = r() * 6.28, d = (small ? 6.2 : 12.5) + r() * 26, x = Math.cos(an) * d, z = Math.sin(an) * d; if (x < -1 && z > 3 && d < 24) continue; if (z > 5 && d < 22) continue; it.push({ x, z, y: y(x, z), s: 0.8 + r() * 0.6, r: r() * 6 }); } if (it.length) s.add(scatter(plantGeo(k), paintMat({ sway: 0.02, leafy: LEAFY.includes(k) }), it)); }
    { const rg = rng(zone.seed + 77), gc = new THREE.Color(zone.grass?.color ?? zone.ground[0]), tuft = []; for (let i = 0; i < (game.stage.quality === 'low' ? 900 : 2600) * Math.min(1, (zone.grass?.n ?? 7000) / 7000); i++) { const an = rg() * 6.28, d = Math.sqrt(rg()) * 21, x = Math.cos(an) * d, z = Math.sin(an) * d - 2; if (Object.values(SPOT).some((q) => Math.hypot(x - q.x, z - q.z) < 2.2) || fbm(x * 0.3 + 9, z * 0.3) < 0.36) continue; tuft.push({ x, z, y: y(x, z), s: 0.24 + rg() * 0.24, r: rg() * 6 }); } if (tuft.length) s.add(scatter(grassGeo(), paintMat({ sway: 0.2, push: true, side: THREE.DoubleSide }), tuft, { shadow: false, tint: (it, k) => k.copy(gc).multiplyScalar(0.8 + fbm(it.x, it.z) * 0.5) })); }
    if (o.keeper && zone.temple !== false) s.add(mesh(sculpt(temple(zone.accent)), paintMat(), [3, 0, -17], 1.1));
    for (const k of ['ally', 'foe']) { const m = makeDais(k === 'ally' ? 0xf0a51f : zone.accent); m.position.set(SPOT[k].x, 0, SPOT[k].z); s.add(m); const t = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.045, 6, 48), toy(k === 'ally' ? 0xf0a51f : zone.accent, { glow: 0.6 })); t.rotation.x = Math.PI / 2; t.position.set(SPOT[k].x, 0.09, SPOT[k].z); s.add(t); }
    this.fx = new Fx(s); this.cam = new THREE.PerspectiveCamera(33, innerWidth / innerHeight, 0.1, 700); this.cp = V(-6.4, 3.5, 9.6); this.cl = V(0.45, -0.05, -0.3); this.cam.position.set(9, 6, 10); this.look = V(0, 1, 0); this.tp = this.cp.clone(); this.tl = this.cl.clone(); this.shake = 0; this.t = 0; this.models = {}; this.slow = 0; this.tweens = [];
    this.put('ally'); this.put('foe'); this.ui();
  }
  put(side) {
    const old = this.models[side]; if (old) this.scene.remove(old); const f = this.b.active(side), m = f.ref.boss ? makeWisp(true) : makeSpiritModel(f.sign, f.level >= AWAKEN_LEVEL); m.position.copy(SPOT[side]); m.position.y = 0.08; const d = V(0, 0, 0).subVectors(SPOT[side === 'ally' ? 'foe' : 'ally'], SPOT[side]); m.rotation.y = Math.atan2(d.x, d.z) + (side === 'foe' ? -0.32 : 0.12); this.scene.add(m); this.models[side] = m; m.scale.setScalar(0.01); this.tween(0.45, (k) => m.scale.setScalar(Math.min(1, k * 1.15) * (1 + Math.sin(k * 3.14) * 0.2)));
    this.fx.burst(V(SPOT[side].x, 0.8, SPOT[side].z), { color: [0xfff0b0, ELEMENTS[f.el].color], n: 26, speed: 2.5 });
  }
  tween(d, f) { return new Promise((r) => this.tweens.push({ t: 0, d, f, r })); }
  nameOf(f) { return f.ref.name || displayName(f.ref); }
  ui() { this.cards = { foe: h('<div class="bcard foe leaf"></div>'), ally: h('<div class="bcard ally leaf"></div>') }; this.line = h('<div class="act-line leaf hole hide"></div>'); this.cards.ally.classList.add('hide'); this.cards.foe.classList.add('hide'); }
  draw() {
    this.was ??= {};
    for (const s of ['ally', 'foe']) { const f = this.b.active(s), n = this.b.sides[s], pct = (f.cur / f.max) * 100, was = this.was[s]?.f === f ? this.was[s].pct : pct; this.was[s] = { f, pct }; this.cards[s].classList.remove('hide'); this.cards[s].innerHTML = `<h3><span>${esc(this.nameOf(f))}</span><span>Lv ${f.level}</span></h3><div class="hp"><u style="width:${(f.cur / f.max) * 100}%;${f.cur / f.max < 0.3 ? 'background:linear-gradient(#ff9a6a,#d8452c)' : ''}"></u></div><div class="sub"><span>${s === 'ally' || f.shield ? `${f.cur} / ${f.max}${f.shield ? ` +${f.shield}` : ''}` : ''} <span class="chip" style="--c:${ELEMENTS[f.el].css}">${RASHIS[f.sign].name}, ${ELEMENTS[f.el].name.toLowerCase()}</span></span><span class="tj" title="Tejas">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < f.tejas ? 'on' : ''}"></i>`).join('')}</span></div>${n.length > 1 ? `<div class="dots">${n.map((x) => (x.cur > 0 ? '●' : '○')).join('')}</div>` : ''}`;
      if (Math.abs(was - pct) > 0.5) { // the bar drains, with a pale trail that shows how much was lost
        const bar = this.cards[s].querySelector('.hp'), u = bar.firstChild, ms = 420 / (window.__speed || 1); u.animate([{ width: was + '%' }, { width: pct + '%' }], { duration: ms, easing: 'ease-out' });
        if (was > pct) { const g = document.createElement('i'); g.style.width = pct + '%'; bar.prepend(g); g.animate([{ width: was + '%' }, { width: was + '%', offset: 0.45 }, { width: pct + '%' }], { duration: ms * 2.4, easing: 'ease-in' }); }
      } }
  }
  say(t, ms = 900) { this.line.textContent = t; this.line.classList.toggle('hide', !t); return wait(ms); }
  pop(side, text, cls = '', up = 1.5) { const v = V(SPOT[side].x + (Math.random() - 0.5) * 0.6, up, SPOT[side].z).project(this.cam); const e = h(`<div class="dmg ${cls}">${esc(text)}</div>`); e.style.left = (v.x * 0.5 + 0.5) * innerWidth + 'px'; e.style.top = (-v.y * 0.5 + 0.5) * innerHeight + 'px'; setTimeout(() => e.remove(), 940); }

  /** The closing ring. Returns 0 miss, 1 good, 2 perfect. */
  timing(side, text, ms = 820) {
    return new Promise((done) => {
      const v = V(SPOT[side].x, 0.95, SPOT[side].z).project(this.cam), e = h(`<div class="tap"><i></i><i></i><b>${text}</b></div>`); e.style.left = (v.x * 0.5 + 0.5) * innerWidth + 'px'; e.style.top = (-v.y * 0.5 + 0.5) * innerHeight + 'px'; const ring = e.children[1], t0 = performance.now(); let over = false; const slack = this.game.save.settings.easyTiming ? 1.7 : levelOf(this.game.save).slack;
      const end = (q) => { if (over) return; over = true; off(); removeEventListener('pointerdown', tap, true); e.remove(); if (q) { audio.fx(q === 2 ? 'perfect' : 'guard'); this.pop(side, q === 2 ? 'Perfect!' : 'Good', 'gold', 2.3); } done(q); };
      const judge = () => { const d = Math.abs(performance.now() - t0 - ms); end(d < 70 * slack ? 2 : d < 165 * slack ? 1 : 0); }; const tap = (ev) => { ev.preventDefault(); judge(); }; const off = keyLayer((c) => isOk(c) && judge()); addEventListener('pointerdown', tap, true);
      const tick = () => { if (over) return; const k = (performance.now() - t0) / ms; ring.style.transform = `scale(${Math.max(0.2, 2.9 - 1.9 * k)})`; if (k > 1.25) return end(0); requestAnimationFrame(tick); }; tick(); if (window.__autoTime !== undefined) setTimeout(() => end(window.__autoTime), 60);
    });
  }

  // ---------- choosing ----------
  command() {
    return new Promise((done) => {
      const b = this.b, f = b.ally, foe = b.foe, save = this.game.save, el = ELEMENTS[f.el], sg = SIGNATURES[f.el], known = save.known; const bar = h(`<div class="cmd leaf hole"><div class="info"></div><div class="acts"></div></div>`), info = bar.firstChild, acts = bar.lastChild; const list = []; let sel = 0;
      const em = elementMult(f.el, foe.el), hint = em > 1 ? ' Strong here!' : em < 1 ? ' Weak here.' : '';
      const addB = (html, cls, act, text, on = true, style = '') => { const e = h(`<button class="act ${cls}" style="${style}">${html}</button>`, acts); e.disabled = !on; const i = list.length; list.push({ e, act, text, on }); e.onmouseenter = () => { sel = i; mark(); }; e.onclick = () => { sel = i; mark(); if (on) go(); }; };
      addB(`${el.name} Strike<small>gives 1 tejas</small>`, 'main', { type: 'strike' }, `<b>${el.name} Strike.</b> A free attack that gathers tejas.${hint}`, true, `--c:${el.css}`); addB(`${sg.name}<small>2 tejas</small>`, 'main', { type: 'signature' }, `<b>${sg.name}.</b> ${sg.note}.${hint}`, f.tejas >= 2, `--c:${el.css}`); addB('Breathe<small>gives 2 tejas</small>', '', { type: 'guard' }, '<b>Steady Breath.</b> Halves the next hit and gathers 2 tejas.');
      for (const g of SEVEN.filter((x) => save.grahas.includes(x))) { const ch = CHANNELS[g], dg = dignity(g, f.sign), k = known[`${g}:${f.sign}`]; const nm = `${GRAHAS[g].name} in ${RASHIS[f.sign].name}`; addB(`${GRAHAS[g].ab}<small>${ch.cost}</small>`, `coin ${k ? (DIGNITY[dg].mult > 1.2 ? 'best' : DIGNITY[dg].mult < 1 ? 'weak' : '') : ''}`, { type: 'channel', graha: g }, `<b>${ch.name}, ${ch.cost} tejas.</b> ${ch.note}. ${k ? `${nm}: ${DIGNITY[dg].label.toLowerCase()}, x${DIGNITY[dg].mult}.` : `${nm}: not tried yet. ${RASHIS[f.sign].name} belongs to ${GRAHAS[RASHIS[f.sign].lord].name}.`}`, f.tejas >= ch.cost, `--c:${css(GRAHAS[g].color)}`); }
      h('<span class="gap"></span>', acts); if (b.sides.ally.filter((x) => x.cur > 0).length > 1) addB('Swap', '', { type: 'swap' }, '<b>Swap.</b> Send in another spirit. Uses your turn.'); if (this.o.wild) addB('Befriend', '', { type: 'befriend' }, `<b>Befriend.</b> Answer ${b.riddlesNeeded()} ${b.riddlesNeeded() === 1 ? 'riddle' : 'riddles'} about ${RASHIS[foe.sign].name}. Fewer when it is tired.`); addB(`Modak<small>${save.modak} left</small>`, '', { type: 'item' }, '<b>Modak.</b> A sweet dumpling. Restores 60% health.', save.modak > 0 && f.cur < f.max); if (this.o.wild) addB('Leave', '', { type: 'run' }, '<b>Leave.</b> Back away politely.');
      const mark = () => { list.forEach((x, i) => x.e.classList.toggle('sel', i === sel)); info.innerHTML = list[sel].text; }; mark(); window.__cmd = (a) => { off(); bar.remove(); done(a); };
      const go = async () => { const a = { ...list[sel].act }; audio.fx('click'); if (a.type === 'swap') { bar.classList.add('hide'); const to = await this.pickSpirit(true); if (to < 0) return bar.classList.remove('hide'); a.to = to; } off(); bar.remove(); done(a); };
      const off = keyLayer((c) => { if (isOk(c)) return list[sel].on && go(); const d = { ArrowRight: 1, KeyD: 1, ArrowDown: 1, ArrowLeft: -1, KeyA: -1, ArrowUp: -1 }[c]; if (d) { do sel = (sel + d + list.length) % list.length; while (!list[sel].on); audio.fx('move'); mark(); } const n = /Digit(\d)/.exec(c); if (n && list[n[1] - 1]?.on) { sel = n[1] - 1; mark(); go(); } });
    });
  }
  async pickSpirit(cancel) { const c = this.b.sides.ally.map((f, i) => [f, i]).filter(([f, i]) => f.cur > 0 && i !== this.b.idx.ally); if (window.__autoTime !== undefined) return c[0][1]; const i = await choose('Who steps in?', `Facing ${this.nameOf(this.b.foe)}, a ${ELEMENTS[this.b.foe.el].name.toLowerCase()} spirit.`, c.map(([f]) => `${this.nameOf(f)}, Lv ${f.level}, ${ELEMENTS[f.el].name.toLowerCase()}, ${f.cur}/${f.max}`), { cancel }); return i < 0 ? -1 : c[i][1]; }

  // ---------- playing events ----------
  focus(side, k = 0.35) { const s = SPOT[side]; this.tp.copy(this.cp).lerp(V(s.x, 2, s.z), k * 0.55); this.tl.copy(this.cl).lerp(V(s.x, 0.85, s.z), k); }
  async use(e) {
    const m = this.models[e.side], to = e.side === 'ally' ? 'foe' : 'ally', A = SPOT[e.side], B = SPOT[to], head = V(A.x, 1.1, A.z), tgt = V(B.x, 0.9, B.z); this.focus(e.side); const name = this.nameOf(this.b.active(e.side));
    if (e.kind === 'channel') {
      const G2 = GRAHAS[e.graha], key = `${e.graha}:${this.b.active(e.side).sign}`; const lum = SEVEN.includes(e.graha); this.say(lum ? `${name} channels ${G2.name}: ${e.name}!` : `${name} uses ${e.name}!`, 0); audio.fx('graha'); const orb = mesh(G.ball(24, 16), toy(G2.color, { glow: 1.1 }), [A.x, 3.1, A.z], 0.01), gl = glowSprite(G2.color, 4.4, 0.7); orb.castShadow = false; gl.position.copy(orb.position); this.scene.add(orb, gl); this.fx.pillar(A, G2.color, 1.1); this.fx.rise(A, { color: G2.color, n: 40, r: 1.2, speed: 2.4 }); await this.tween(0.6, (k) => orb.scale.setScalar(0.55 * k));
      if (lum && !e.quiet) { const d = DIGNITY[e.dignity], news = e.side === 'ally' && !this.game.save.known[key]; if (e.side === 'ally' || this.o.keeper) this.game.save.known[key] = 1; this.pop(e.side, d.mult > 1.5 ? 'EXALTED!' : d.label, d.mult > 1.2 ? 'gold' : 'txt', 3.7); if (d.mult > 1.5) { this.shake = 0.25; audio.fx('fanfare'); this.fx.shock(A, G2.color, 4); } if (news) { const s = this.b.active(e.side).sign; const why = e.dignity === 'exalted' ? G2.exWhy : e.dignity === 'debilitated' ? G2.deWhy : e.dignity === 'own' ? `${G2.name} rules ${RASHIS[s].name}. This is home.` : `${RASHIS[s].name} belongs to ${GRAHAS[RASHIS[s].lord].name}.`; toast(`${G2.name} in ${RASHIS[s].name}: ${d.label.toLowerCase()}`, why, 3400); await wait(d.mult > 1.5 || d.mult < 0.6 ? 1500 : 800); } }
      this.focus(to); if (!['moon', 'jupiter'].includes(e.graha)) { this.fx.stream(V(A.x, 3.1, A.z), tgt, { color: [G2.color, 0xffffff, G2.color], n: 44, arc: 0.3, size: 0.55 }); audio.fx('whoosh'); await wait(430); } this.tween(0.3, (k) => { orb.scale.setScalar(0.55 * (1 - k) + 0.001); gl.material.opacity = 0.7 * (1 - k); }).then(() => { this.scene.remove(orb, gl); gl.material.dispose(); });
    } else if (e.kind === 'signature') { this.say(`${name} uses ${e.name}!`, 0); audio.fx(e.el); this.fx.rise(A, { color: fxCol[e.el], n: 24 }); this.tween(0.4, (k) => (m.position.y = 0.08 + Math.sin(k * 3.14) * 0.7)); await wait(330); this.focus(to); this.fx.stream(head, tgt, { color: fxCol[e.el], n: 58, arc: e.el === 'air' ? 0.1 : 0.9, spread: e.el === 'air' ? 1 : 0.5, size: 0.62 }); if (e.el === 'earth') this.fx.shock(B, 0xa8c04a, 4); await wait(430); } else if (e.kind === 'strike') { this.say(`${name} uses ${e.name}!`, 0); audio.fx('whoosh'); await this.tween(0.24, (k) => { m.position.lerpVectors(A, B, k * k * 0.72); m.position.y = 0.08 + Math.sin(k * 3.14) * 0.6; }); this.focus(to); this.tween(0.36, (k) => { m.position.lerpVectors(A, B, 0.72 * (1 - k)); m.position.y = 0.08; }); } else if (e.kind === 'guard') { this.say(`${name} takes a steady breath.`, 0); audio.fx('heal'); this.fx.rise(A, { color: 0xfff0b0, n: 26 }); await wait(420); } else { this.say(`${name} eats a modak. Sweet!`, 0); audio.fx('heal'); this.fx.rise(A, { color: 0xffd35c, n: 24 }); await wait(420); }
  }
  async play(ev) {
    for (const e of ev) {
      const at = e.side && V(SPOT[e.side].x, 0.9, SPOT[e.side].z), m = e.side && this.models[e.side];
      if (e.t === 'use') await this.use(e);
      else if (e.t === 'hit') { const big = e.crit || e.em > 1 || e.n > this.b.active(e.side).max * 0.3; audio.fx(big ? 'big' : 'hit'); this.shake = big ? 0.42 : 0.2; this.slow = big ? 0.11 : 0.05; this.fx.burst(at, { color: e.el ? fxCol[e.el] : [0xffffff, 0xffe08a, 0xc9a4ff], n: big ? 58 : 30, speed: big ? 5.5 : 3.6, size: 0.36 }); this.fx.shock(V(at.x, 0.14, at.z), e.el ? fxCol[e.el][1] : 0xffffff, big ? 3.6 : 2.2, 0.4); this.pop(e.side, e.n || 'Blocked'); if (e.crit) this.pop(e.side, 'Critical!', 'gold', 2.5); else if (e.em > 1) this.pop(e.side, 'Strong element!', 'txt', 2.5); else if (e.em < 1) this.pop(e.side, 'Resisted', 'txt', 2.4); const dir = e.side === 'foe' ? 1 : -1; this.draw(); await this.tween(0.34, (k) => { m.position.x = SPOT[e.side].x + Math.sin(k * 3.14) * 0.35 * dir; m.rotation.z = Math.sin(k * 18) * 0.14 * (1 - k); }); m.rotation.z = 0; }
      else if (e.t === 'heal') { if (e.n > 0) { audio.fx('heal'); this.fx.rise(SPOT[e.side], { color: 0x8ff08a, n: 34 }); this.pop(e.side, '+' + e.n, 'heal'); this.draw(); await wait(420); } }
      else if (e.t === 'shield') { if (e.n) { this.fx.shock(SPOT[e.side], 0xffd35c, 2.6, 0.8); this.fx.rise(SPOT[e.side], { color: 0xffd35c, r: 1.3 }); this.pop(e.side, 'Shield ' + e.n, 'gold'); await wait(380); } this.draw(); }
      else if (e.t === 'buff') { this.pop(e.side, e.text, 'txt', 2.1); await wait(260); } else if (e.t === 'note') { await this.say(e.text, 480); } else if (e.t === 'tejas') this.draw();
      else if (e.t === 'swap') { audio.fx('whoosh'); this.put(e.side); this.draw(); this.say(e.side === 'ally' ? `Go, ${this.nameOf(this.b.ally)}!` : `${this.nameOf(this.b.foe)} steps in!`, 0); await wait(650); }
      else if (e.t === 'down') { audio.fx('down'); this.say(`${this.nameOf(this.b.active(e.side))} ${this.o.boss && e.side === 'foe' ? 'grows quiet.' : 'needs a rest.'}`, 0); this.fx.burst(at, { color: [0xffffff, 0xfff0b0], n: 40, speed: 2, grav: -1.5, life: 1.3 }); await this.tween(0.6, (k) => { m.scale.setScalar(Math.max(0.001, 1 - k)); m.rotation.y += 0.22; }); await wait(250); }
    }
  }
  async befriend() {
    const f = this.b.foe, n = this.b.riddlesNeeded(); const qs = makeRiddles(f.sign, this.game.chapter, n, Math.random, this.game.save.level);
    for (const [i, q] of qs.entries()) { const a = await choose(`${this.nameOf(f)} asks${n > 1 ? `, ${i + 1} of ${n}` : ''}:`, q.q, q.o, { right: q.o.indexOf(q.a), why: q.why, pic: spiritPic(f.ref) }); if (q.o[a] !== q.a) { await this.say(`${this.nameOf(f)} huffs. "You do not know me yet."`, 1300); return false; } }
    audio.fx('light'); this.say(`${this.nameOf(f)} leans against you. It feels known.`, 0); const m = this.models.foe; this.fx.rise(SPOT.foe, { color: [0xffb0d0], n: 60, r: 1.4, life: 1.6 }); this.fx.pillar(SPOT.foe, 0xffd35c, 1.4, 1.1); await this.tween(1.1, (k) => { m.position.y = 0.08 + Math.abs(Math.sin(k * 9.4)) * 0.6; }); await this.tween(0.6, (k) => { m.position.lerpVectors(SPOT.foe, SPOT.ally, k * 0.8); m.scale.setScalar(1 - k * 0.95); }); audio.fx('fanfare'); return true;
  }
  async run() {
    const b = this.b; await wait(250); this.focus('foe', 0.5); await this.say(this.o.boss ? 'The shadow opens its eyes.' : this.o.wild ? `A wild ${this.nameOf(b.foe)} appears!` : `${this.o.who} sends out ${this.nameOf(b.foe)}!`, 1250); this.draw(); let result = null; let first = true;
    while (!result) {
      this.tp.copy(this.cp); this.tl.copy(this.cl); this.say('', 0); this.draw(); if (first && this.o.tutorial) { await this.o.tutorial(); first = false; } const a = await this.command();
      if (a.type === 'run') { audio.fx('whoosh'); await this.say('You step back quietly.', 700); result = 'flee'; break; }
      if (a.type === 'befriend') { if (await this.befriend()) { result = 'friend'; break; } }
      if (a.type === 'item') this.game.save.modak--;
      const order = a.type === 'befriend' ? ['foe'] : b.allyFirst(a) ? ['ally', 'foe'] : ['foe', 'ally']; const who = { ally: b.ally, foe: b.foe };
      for (const s of order) {
        if (b.over || (a.type !== 'swap' && b.active(s) !== who[s]) || b.active(s).cur <= 0) continue; this.say('', 0); this.tp.copy(this.cp); this.tl.copy(this.cl);
        if (s === 'ally') { const atk = ['strike', 'signature', 'channel'].includes(a.type); const q = atk ? await this.timing('foe', 'Press when the rings meet') : 0; await this.play(b.act('ally', a, q)); }
        else { const act = b.foeChoose(), harm = act.type !== 'guard' && !['moon', 'jupiter'].includes(act.graha); let q = 0; if (harm) { const f = b.foe; this.say(act.type === 'channel' ? `${this.nameOf(f)} reaches for ${GRAHAS[act.graha].name}...` : `${this.nameOf(f)} attacks!`, 0); const m = this.models.foe; this.tween(0.5, (k) => (m.position.y = 0.08 + Math.sin(k * 3.14) * 0.3)); q = await this.timing('ally', 'Press to brace', 760 + Math.random() * 280); } await this.play(b.act('foe', act, 0, q)); }
        for (const side of ['foe', 'ally']) if (b.active(side).cur <= 0 && !b.over) { if (side === 'foe') { await this.reward(b.foe); await this.play([b.nextFoe()]); } else { const to = await this.pickSpirit(false); b.idx.ally = to; await this.play([{ t: 'swap', side: 'ally', to }]); } }
      }
      result = b.over;
    }
    if (result === 'win' || result === 'friend') { await this.reward(b.foe); if (result === 'win') { audio.fx('fanfare'); this.fx.burst(V(SPOT.ally.x, 1.4, SPOT.ally.z), { color: [0xffd35c, 0xff8fc4, 0x9fe8f0], n: 90, speed: 5, up: 4, life: 1.6 }); const m = this.models.ally; this.tween(1.1, (k) => (m.position.y = 0.08 + Math.abs(Math.sin(k * 9.4)) * 0.7)); } }
    if (result === 'win') { this.focus('ally', 0.5); await this.say(this.o.boss ? 'The shadow is calm.' : 'You won!', 1300); } if (result === 'lose') await this.say('Your spirits are worn out. You carry them back to the lamp.', 2000); return result;
  }
  async reward(f) {
    for (const m of this.party) { const act = m === this.b.ally.ref; if (m.hp <= 0) continue; const xp = Math.round(xpFrom(f.ref.boss ? { level: f.level + 6 } : f.ref, m.level, !this.o.wild) * (act ? 1 : 0.75)); const ups = gainXp(m, xp); if (!ups.length) continue; const ff = this.b.sides.ally.find((x) => x.ref === m); const old = displayName({ ...m, level: ups[0].level - 1 }); const fresh = new Battle([m], [makeSpirit(0, 1)]).ally; Object.assign(ff, { level: m.level, max: fresh.max, cur: m.hp, atk: fresh.atk, def: fresh.def, spd: fresh.spd, hp: fresh.hp }); audio.fx('level'); this.draw(); if (act) this.fx.pillar(SPOT.ally, 0xfff0b0, 0.9); await this.say(`${old} grew to level ${m.level}!`, 950);
      if (ups.some((u) => u.awakened)) { if (act) { this.focus('ally', 0.8); this.fx.pillar(SPOT.ally, 0xffffff, 2, 1.8); audio.fx('gate'); await wait(700); this.put('ally'); this.shake = 0.4; } audio.fx('fanfare'); toast('Awakened!', `${SPIRITS[m.sign][0]} has become ${SPIRITS[m.sign][1]}.`, 3200); await wait(2400); } }
  }
  update(dt) {
    if (this.slow > 0) { this.slow -= dt; dt *= 0.08; } this.t += dt; U.time.value += dt; U.player.value.set(0, -99, 0); this.tweens = this.tweens.filter((w) => { w.t += dt; const k = Math.min(1, w.t / w.d); w.f(k); if (k < 1) return true; w.r(); return false; });
    for (const s of ['ally', 'foe']) { const m = this.models[s], y = m.position.y; if (m.userData.body && m.userData.sign === undefined) animateWisp(m, this.t); else animateSpirit(m, this.t, 0.12); m.position.y = y; } this.fx.update(dt);
    const wide = innerWidth / innerHeight, back = wide < 1 ? 1.75 : wide < 1.4 ? 1.2 : 1; const sway = V(Math.sin(this.t * 0.25) * 0.35, Math.sin(this.t * 0.33) * 0.12, 0); const k = 1 - Math.exp(-dt * 4.2); this.cam.position.lerp(this.tp.clone().multiplyScalar(back).add(sway), k); this.look.lerp(this.tl, k); this.shake = Math.max(0, this.shake - dt * 1.1); const j = this.game.save.settings.shake ? this.shake * this.shake * 1.6 : 0; const keep = this.cam.position.clone(); this.cam.position.x += Math.sin(this.t * 71) * j; this.cam.position.y += Math.sin(this.t * 93) * j; this.cam.lookAt(this.look); this.game.stage.finish.uniforms.uAberr.value = j * 4; this.game.stage.render(this.scene, this.cam, dt); this.cam.position.copy(keep);
  }
  close() { this.line.remove(); this.cards.ally.remove(); this.cards.foe.remove(); this.game.stage.finish.uniforms.uAberr.value = 0; dispose(this.scene); }
}
