// All on-screen interface: dialogue, questions, the kundali chart, HUD, portraits.
import * as THREE from 'three';
import { audio } from '../audio.js';
import { RASHIS, GRAHAS, NINE, ELEMENTS, MODES } from '../data/jyotish.js';
import { LEVELS } from '../data/difficulty.js';
import { LOOKS } from '../data/story.js';
import { makeSpiritModel, makeWisp, animateSpirit, animateWisp } from '../gfx/models.js';
import { makePerson } from '../gfx/people.js';
import { animatePerson, speak, pause, hush } from '../gfx/moves.js';
import { dispose } from '../gfx/kit.js';
import { stats, displayName } from '../logic/battle.js';

const root = document.getElementById('ui');
export const h = (html, parent = root) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstElementChild; parent?.append(e); return e; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const css = (n) => '#' + n.toString(16).padStart(6, '0');
export const wait = (ms) => new Promise((r) => setTimeout(r, ms / (window.__speed || 1))); // __speed is set only by tests
const T = (s) => s + '\uFE0E';

// ---------- input: one handler at a time owns the keyboard ----------
const stack = [];
export const keyLayer = (fn) => { stack.push(fn); return () => { const i = stack.indexOf(fn); if (i >= 0) stack.splice(i, 1); }; };
export const modal = () => stack.length > 0;
const OK = ['Enter', 'Space', 'KeyE', 'NumpadEnter'];
export const isOk = (c) => OK.includes(c);
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' && !['Enter', 'Escape'].includes(e.code)) return; const f = stack.at(-1); if (!f) return; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab', 'Enter'].includes(e.code)) e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) f(e.code, e); }, true);

// ---------- portraits: rendered once from the 3D models ----------
let pr; const shots = {};
const studio = () => pr ??= (() => { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(256, 256, false); r.toneMapping = THREE.NeutralToneMapping; const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0xc09060, 2.4)); const d = new THREE.DirectionalLight(0xfff0d0, 2.8); d.position.set(2, 3, 4); s.add(d); return { r, s, c: new THREE.PerspectiveCamera(26, 1, 0.1, 50) }; })();
const LENS = { x: 0.35, y: 1.4, z: 3 };
/** Sits someone down for a picture, head and shoulders. */
function pose(who) { const L = LOOKS[who], m = makePerson(L.custom || L); m.scale.setScalar(1 / (L.scale || 1)); m.rotation.y = -0.2; m.userData.shade.visible = false; for (let t = 0; t < 1.2; t += 0.05) animatePerson(m, t, 0, false, { look: LENS }); return m; }
const frame = (who) => { const L = LOOKS[who], hat = L.style === 'top' || L.crook || (L.extra || []).some((x) => ['turban', 'crown', 'mask'].includes(x)); pr.c.position.set(0, 1.27, hat ? 2.3 : 2.08); pr.c.lookAt(0, hat ? 1.29 : 1.24, 0); };
const snap = (m) => { pr.s.add(m); pr.r.render(pr.s, pr.c); pr.s.remove(m); };
export function portrait(key) {
  if (shots[key]) return shots[key];
  studio(); const [kind, a, b] = key.split(':'); let m;
  if (kind === 'p') { m = pose(a); frame(a); } else if (kind === 'w') { m = makeWisp(); pr.c.position.set(0, 1, 5); pr.c.lookAt(0, 0.8, 0); } else { m = makeSpiritModel(+a, b === '1'); animateSpirit(m, 1.3 - m.userData.seed, 0); m.rotation.y = -0.42; const big = b === '1' ? 1.45 : 1; pr.c.position.set(0, 1.25 * big, 5.1 * big); pr.c.lookAt(0, 0.86 * big, 0); }
  snap(m); shots[key] = pr.r.domElement.toDataURL(); if (kind === 'p') dispose(m); return shots[key];
}
/** The speaker's portrait, alive: they blink, look at you, and talk with their hands and face. */
function livePortrait(el) {
  studio(); const cast = {}, c = pr.r.domElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let who = null, t = 2, last = performance.now(), id = 0; c.className = 'face'; el.replaceWith(c);
  const draw = () => { const m = cast[who]; if (!m) return; if (who === 'rahu') { pr.c.position.set(0, 1, 5); pr.c.lookAt(0, 0.8, 0); animateWisp(m, t); } else { frame(who); animatePerson(m, t, 0, false, { look: LENS }); } snap(m); };
  const tick = () => { id = requestAnimationFrame(tick); const now = performance.now(); if (now - last < 30) return; t += Math.min(0.05, (now - last) / 1000); last = now; draw(); };
  if (!still) id = requestAnimationFrame(tick);
  return { show(w, text) { who = w; cast[w] ??= w === 'rahu' ? makeWisp() : pose(w); if (w !== 'rahu') { t = Math.max(t, cast[w].userData.s.t); speak(cast[w], text); if (still) { for (let i = 0; i < 16; i++) animatePerson(cast[w], (t += 0.05), 0, false, { look: LENS }); hush(cast[w]); } } draw(); }, said() { if (who && who !== 'rahu') pause(cast[who]); }, end() { cancelAnimationFrame(id); c.remove(); for (const k in cast) if (k !== 'rahu') dispose(cast[k]); } };
}
export const spiritPic = (m) => (m.boss ? portrait('w') : portrait(`s:${m.sign}:${displayName(m) !== undefined && m.level >= 14 ? 1 : 0}`));
export const forget = (k) => delete shots[k];

// ---------- dialogue ----------
export const names = { me: 'Tara', first: 'your spirit' };
const fill = (s) => s.replaceAll('{me}', names.me).replaceAll('{first}', names.first);
export async function say(lines, { onSpeak, onSaid } = {}) {
  const box = h('<div class="talk leaf hole" role="dialog"><span class="who cover"></span><img class="face" alt=""><p></p><span class="more">▼</span></div>'); const p = box.querySelector('p'), pic = livePortrait(box.querySelector('img')), who = box.querySelector('.who'), more = box.querySelector('.more');
  let go; const press = () => go?.(); const off = keyLayer((c) => (isOk(c) || c === 'Escape') && press()); box.onclick = press;
  for (const [w, raw] of lines) {
    const L = LOOKS[w], text = fill(raw); who.textContent = w === 'me' ? names.me : fill(L.name); pic.show(w, text); onSpeak?.(w, text); more.style.visibility = 'hidden'; let skip = false; go = () => (skip = true);
    for (let i = 0; i <= text.length && !skip; i += 2) { p.textContent = text.slice(0, i); if (i % 6 === 0) audio.fx('blip'); await wait(17); }
    p.textContent = text; more.style.visibility = ''; pic.said(); onSaid?.(); await new Promise((r) => (go = r)); audio.fx('move');
  }
  off(); pic.end(); box.remove(); onSpeak?.(null);
}
export async function narrate(lines) { const box = h('<div class="narr"><p></p></div>'); let go; const off = keyLayer((c) => isOk(c) && go?.()); box.onclick = () => go?.(); for (const l of lines) { const p = box.firstChild.cloneNode(); p.textContent = fill(l); box.replaceChildren(p); await new Promise((r) => { const t = setTimeout(r, 1800 + l.length * 55); go = () => { clearTimeout(t); r(); }; }); } off(); box.remove(); }

/** Multiple choice with keyboard (arrows, numbers), mouse and touch. Resolves to the index. */
export function choose(title, text, options, { right, why, pic, cancel } = {}) {
  return new Promise((done) => {
    const s = h(`<div class="scrim"><div class="panel leaf">${pic ? `<img src="${pic}" alt="" style="float:right;width:150px;height:150px;margin:-14px -30px 0 8px">` : ''}<h2>${esc(title)}</h2><p>${esc(fill(text))}</p><div class="opts" style="clear:both"></div></div></div>`); const g = s.querySelector('.opts'); let sel = 0, over = false; window.__q = right;
    const bs = options.map((o, i) => { const b = h(`<button class="opt"><kbd>${i + 1}</kbd>${esc(o)}</button>`, g); b.onclick = () => pick(i); return b; }); const mark = () => bs.forEach((b, i) => b.classList.toggle('sel', i === sel)); mark(); const close = (i) => { off(); s.remove(); done(i); };
    const pick = (i) => { if (over) return; if (right === undefined) { audio.fx('click'); return close(i); } over = true; const ok = i === right; audio.fx(ok ? 'good' : 'bad'); bs[right].classList.add('right'); if (!ok) bs[i].classList.add('wrong'); bs.forEach((b) => (b.disabled = true)); h(`<p class="why"><b>${ok ? 'Yes!' : 'Not quite.'}</b> ${esc(why || '')}</p>`, s.querySelector('.panel')); const r = h('<div class="row"><button class="btn">Continue</button></div>', s.querySelector('.panel')); r.firstChild.onclick = () => close(i); };
    const off = keyLayer((c) => { if (over) { if (isOk(c)) s.querySelector('.btn')?.click(); return; } const n = +c.replace(/Digit|Numpad/, ''); if (n >= 1 && n <= options.length) return pick(n - 1); if (isOk(c)) return pick(sel); if (c === 'Escape' && cancel) return close(-1); const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowDown: 2, KeyS: 2, ArrowUp: -2, KeyW: -2 }[c]; if (d) { sel = (sel + d + options.length) % options.length; audio.fx('move'); mark(); } });
  });
}

// ---------- the South Indian chart: signs stay put, Mesha second in the top row, clockwise ----------
const CELL = [[1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [3, 1], [2, 1], [1, 1]];
export function kundali({ lagna, pos }, { tag = 'div', mid = 'Rashi chakra', fresh, plain, count } = {}) {
  const k = h('<div class="kundali"></div>', null); RASHIS.forEach((r, i) => { const inside = NINE.filter((g) => pos[g] === i).map((g) => `<span style="color:${GRAHAS[g].css}" title="${GRAHAS[g].name}">${GRAHAS[g].ab}</span>`).join(''); const e = h(`<${tag} class="sq${i === lagna ? ' lag' : ''}${fresh !== undefined && [].concat(fresh).some((g) => pos[g] === i) ? ' new' : ''}" style="grid-area:${CELL[i][0]}/${CELL[i][1]}"><em>${plain ? '' : r.name}${count !== undefined ? ` <b>${((i - count + 12) % 12) + 1}</b>` : ''}</em>${inside}</${tag}>`, k); e.dataset.i = i; }); h(`<div class="mid">${mid}</div>`, k); return k;
}
/** A round cross in the corner of a panel. */
export const closeButton = (s, fn) => { const b = h('<button class="xbtn" aria-label="Close" title="Close (Esc)">&#10005;</button>', s.querySelector('.panel')); b.onclick = fn; return b; };
export function askChart(q, title, note = '', L = LEVELS.medium, canLeave = false) { // resolves to null if the player leaves
  return new Promise((done) => {
    const s = h(`<div class="scrim"><div class="panel leaf reading"><div class="slot"></div><div><h2>${esc(title)}</h2><p style="font-size:20px;font-weight:600">${esc(q.ask)}</p><p class="tip" style="margin-top:9px;color:var(--soft)">${esc(note)}</p><div class="res"></div></div></div></div>`); const k = kundali(q.chart, { tag: 'button', mid: 'Touch<br>a sign', plain: !L.names, count: L.numbers ? q.from : undefined }); s.querySelector('.slot').replaceWith(k); window.__q = q.ok; let over = false, tries = 0, first = false; const res = s.querySelector('.res'); let off;
    const fin = () => { off(); s.remove(); done(tries === 1 && first); }, leave = () => { off(); s.remove(); audio.fx('click'); done(over || !tries ? null : false); }; if (canLeave) closeButton(s, leave);
    k.querySelectorAll('button').forEach((b) => (b.onclick = () => { if (over) return; tries++; const ok = q.ok.includes(+b.dataset.i); if (tries === 1) first = ok; audio.fx(ok ? 'good' : 'bad'); b.classList.add(ok ? 'right' : 'wrong'); if (ok || tries >= L.tries) { over = true; q.ok.forEach((i) => k.querySelector(`[data-i="${i}"]`).classList.add('right')); res.innerHTML = `<p class="why"><b>${ok ? 'Yes!' : 'Here it is.'}</b> ${esc(q.why)}</p><div class="row"><button class="btn">Continue</button></div>`; res.querySelector('.btn').onclick = fin; } else res.innerHTML = `<p class="why"><b>Not that one.</b> ${L.tries - tries > 1 ? 'Take your time and look again.' : 'Look again, then try once more.'}</p>`; }));
    off = keyLayer((c) => { if (c === 'Escape' && canLeave) return leave(); if (over && isOk(c)) fin(); });
  });
}

// ---------- HUD ----------
export const hud = {
  make() { this.el = h('<div class="hud"><div class="goal leaf"><i></i><span></span><small></small></div><div class="party"></div></div>'); this.sky = h('<div class="sky"><div class="nine"></div><button class="iconb cover">Book<span class="kb"> (Tab)</span></button></div>'); this.prompt = h('<div class="prompt leaf hide"><span class="key">E</span><span></span></div>'); this.el.querySelector('i').innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 1 21 22 12 17 3 22Z" fill="#b3261e"/></svg>'; },
  show(v) { for (const e of [this.el, this.sky]) e.classList.toggle('hide', !v); if (!v) this.ask(null); document.querySelectorAll('.stick,.pads').forEach((e) => e.classList.toggle('hide', !v)); },
  goal(t, dist, ang) { const [, s, d] = this.el.firstChild.children; if (s.textContent !== t) s.textContent = t; d.textContent = dist === undefined ? '' : dist < 3 ? 'here' : Math.round(dist) + ' m'; this.el.querySelector('i').style.transform = `rotate(${ang || 0}rad)`; this.el.querySelector('i').style.visibility = dist === undefined ? 'hidden' : ''; },
  party(list) { this.el.querySelector('.party').innerHTML = list.slice(0, 4).map((m) => `<div class="pm${m.hp <= 0 ? ' out' : ''}"><img src="${spiritPic(m)}" alt="${displayName(m)}"><span>${m.level}</span><b><u style="width:${(m.hp / stats(m.sign, m.level).hp) * 100}%"></u></b></div>`).join(''); },
  lights(have) { this.sky.querySelector('.nine').innerHTML = NINE.map((g) => `<i class="${have.includes(g) ? 'on' : ''}" style="--c:${css(GRAHAS[g].color)}" title="${GRAHAS[g].name}"></i>`).join(''); },
  ask(t) { const p = this.prompt; if (!t) return p.classList.add('hide'); p.classList.remove('hide'); if (p.lastChild.textContent !== t) p.lastChild.textContent = t; },
  ring(t, sub = '') { this.r ??= h('<div class="ringask leaf hole hide"><span></span><small></small></div>'); this.r.classList.toggle('hide', !t); if (t) { this.r.firstChild.textContent = t; this.r.lastChild.textContent = sub; } },
};
export function toast(title, text = '', ms = 3000) { document.querySelectorAll('.toast').forEach((e) => e.remove()); const t = h(`<div class="toast leaf hole">${title ? `<h3>${esc(title)}</h3>` : ''}${esc(text)}</div>`); setTimeout(() => t.remove(), ms); }
export function place(name, dev) { document.querySelectorAll('.place').forEach((e) => e.remove()); const e = h(`<div class="place"><h2>${name}</h2><p>${dev}</p></div>`); setTimeout(() => e.remove(), 3000); }
export const chip = (sign) => `<span class="chip" style="--c:${ELEMENTS[RASHIS[sign].el].css}">${ELEMENTS[RASHIS[sign].el].name}</span> <span class="chip" style="--c:var(--soft)">${MODES[RASHIS[sign].mod].en}</span>`;
export const glyph = (i) => T(RASHIS[i].sym);
export function pickStarter(signs, about) { return new Promise((done) => { const s = h('<div class="scrim"><div class="panel leaf" style="width:min(860px,96vw)"><h2>Who do you kneel down beside?</h2><p>Their sign becomes your Lagna, the 1st house of your chart.</p><div class="starters"></div></div></div>'); let sel = 0; const bs = signs.map((g, i) => { const b = h(`<button class="starter"><img src="${portrait(`s:${g}:0`)}" alt=""><h3>${about[i][0]}</h3><p>${RASHIS[g].name}, ${RASHIS[g].gloss}</p>${chip(g)}<p>${about[i][1]}</p></button>`, s.querySelector('.starters')); b.onclick = () => { audio.fx('fanfare'); off(); s.remove(); done(g); }; return b; }); const mark = () => bs.forEach((b, i) => b.classList.toggle('sel', i === sel)); mark(); const off = keyLayer((c) => { if (isOk(c)) return bs[sel].click(); if (/Digit[1-3]/.test(c)) return bs[+c.at(-1) - 1].click(); const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[c]; if (d) { sel = (sel + d + 3) % 3; mark(); audio.fx('move'); } }); }); }
/** Easy, Medium, Hard or Expert. Resolves to the level's key, or null if cancelled. */
export function pickLevel(now = 'medium', cancel = false) {
  return new Promise((done) => {
    const keys = Object.keys(LEVELS), s = h(`<div class="scrim"><div class="panel leaf" style="width:min(700px,96vw)"><h2>How hard should the puzzles be?</h2><p>You can change this at any time in the Book, under Settings.</p><div class="levels"></div></div></div>`); let sel = Math.max(0, keys.indexOf(now)); const end = (v) => { off(); s.remove(); done(v); };
    const bs = keys.map((k, i) => { const b = h(`<button class="level"><kbd>${i + 1}</kbd><span><b>${LEVELS[k].name}</b>${LEVELS[k].blurb}</span></button>`, s.querySelector('.levels')); b.onclick = () => { audio.fx('light'); end(k); }; b.onmouseenter = () => { sel = i; mark(); }; return b; }); const mark = () => bs.forEach((b, i) => b.classList.toggle('sel', i === sel)); mark(); if (cancel) s.onpointerdown = (e) => e.target === s && end(null);
    const off = keyLayer((c) => { if (isOk(c)) return bs[sel].click(); if (c === 'Escape' && cancel) return end(null); if (/^(Digit|Numpad)[1-4]$/.test(c)) return bs[+c.at(-1) - 1].click(); const d = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowDown: 2, KeyS: 2, ArrowUp: -2, KeyW: -2 }[c]; if (d) { sel = (sel + d + 4) % 4; mark(); audio.fx('move'); } });
  });
}
