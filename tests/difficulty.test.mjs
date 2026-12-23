import test from 'node:test'; import assert from 'node:assert/strict';
import * as J from '../src/data/jyotish.js'; import { LEVELS, RING_EXTRA, ringSteps, readingKinds, practiceKinds } from '../src/data/difficulty.js'; import { ZONES } from '../src/data/story.js'; import { Battle, makeSpirit } from '../src/logic/battle.js';
import { rng } from '../src/gfx/rng.js';
const { RASHIS: R, GRAHAS: G, SEVEN } = J, idx = (n) => R.findIndex((x) => x.name === n), num = (s, re = /(\d+)(?:st|nd|rd|th)/) => +re.exec(s)[1], gOf = (t) => SEVEN.find((g) => t.includes(G[g].name));
const levels = Object.keys(LEVELS);
test('every riddle is fair at every level', () => {
  const r = rng(3); for (const lv of levels) for (let ch = 0; ch < 9; ch++) for (let s = 0; s < 12; s++) for (let k = 0; k < 12; k++) {
    const want = Math.max(1, 3 + LEVELS[lv].riddles), qs = J.makeRiddles(s, ch, want, r, lv); assert.equal(qs.length, want, `${lv} ${ch} ${s}`);
    for (const q of qs) { assert.ok(q.o.includes(q.a)); assert.equal(new Set(q.o).size, q.o.length); assert.ok(!/undefined|NaN|null/.test(q.q + q.why + q.o)); assert.ok(q.o.length <= (lv === 'expert' ? 6 : lv === 'easy' ? 3 : 4)); assert.ok(q.o.length >= 3);
      if (q.kind === 'nth') assert.equal(J.countFrom(s, idx(q.a)), num(q.q)); if (q.kind === 'gaze') { const t = idx(q.a), g = gOf(q.q); assert.ok(J.aspectsOf(g, t).includes(s)); assert.equal(J.countFrom(t, s), num(q.q)); }
      if (q.kind === 'feel') assert.equal(J.DIGNITY[J.dignity(gOf(q.q), s)].label, q.a); if (q.kind === 'star') { const deg = 40 / 3, i = J.NAKSHATRAS.findIndex((n) => n.name === q.a); assert.ok(i * deg >= s * 30 - 1e-6 && (i + 1) * deg <= s * 30 + 30 + 1e-6); for (const o of q.o) if (o !== q.a) { const j = J.NAKSHATRAS.findIndex((n) => n.name === o); assert.ok((j + 1) * deg <= s * 30 + 1e-6 || j * deg >= s * 30 + 30 - 1e-6, `${o} overlaps ${R[s].name}`); } }
    } }
});
test('tricky chart readings have the right answers', () => {
  const r = rng(8), house = (c, h) => (c.lagna + h - 1) % 12;
  for (let i = 0; i < 1500; i++) for (const k of ['fromMoon', 'lordHouse', 'dispositor', 'lookers', 'lordAspect', 'exaltedHere', 'fallenHere', 'sadeStart']) {
    const q = J.makeReading(k, r), c = q.chart, all = [...Array(12).keys()]; let ok;
    if (k === 'fromMoon') ok = [(c.pos.moon + num(q.ask) - 1) % 12]; if (k === 'lordHouse') ok = [c.pos[SEVEN.find((g) => G[g].own.includes(house(c, num(q.ask))))]];
    if (k === 'dispositor') ok = [c.pos[SEVEN.find((g) => G[g].own.includes(c.pos[gOf(q.ask)]))]]; if (k === 'lookers') ok = all.filter((s) => SEVEN.some((g) => c.pos[g] === s && G[g].aspects.includes(J.countFrom(s, house(c, num(q.ask))))));
    if (k === 'lordAspect') { const [h, a] = [...q.ask.matchAll(/(\d+)(?:st|nd|rd|th)/g)].map((m) => +m[1]); const g = SEVEN.find((x) => G[x].own.includes(house(c, h))); assert.ok(G[g].aspects.includes(a)); ok = [(c.pos[g] + a - 1) % 12]; }
    if (k === 'exaltedHere') ok = all.filter((s) => SEVEN.some((g) => c.pos[g] === s && J.dignity(g, s) === 'exalted')); if (k === 'fallenHere') ok = all.filter((s) => SEVEN.some((g) => c.pos[g] === s && J.dignity(g, s) === 'debilitated')); if (k === 'sadeStart') ok = [(c.pos.moon + 11) % 12];
    assert.deepEqual([...q.ok].sort((a, b) => a - b), ok.sort((a, b) => a - b), `${k}: ${q.ask}`); assert.ok(!/undefined|NaN/.test(q.ask + q.why));
  }
});
test('extra ring questions, checked by hand', () => {
  const by = { surya: [[6], [1, 4, 7, 10]], chandra: [[8], [10]], mangala: [[11], [5, 6, 9]], budha: [[11], [3]], guru: [[3, 7, 11], [9]], shukra: [[7], [0]], shani: [[10], [6]], observatory: [[8], [2]] };
  const rings = ZONES.filter((z) => z.steps.some((s) => s.t === 'ring')); assert.deepEqual(rings.map((z) => z.id).sort(), Object.keys(by).sort());
  for (const z of rings) { const s = z.steps.find((x) => x.t === 'ring'); RING_EXTRA[z.id].forEach((q, i) => { assert.deepEqual([...q.ok].sort((a, b) => a - b), by[z.id][i], q.ask); assert.equal(!!q.all, q.ok.length > 1); assert.ok(q.from === undefined || q.graha); assert.ok(!/undefined/.test(q.ask + q.why)); });
    for (const lv of levels) { const st = ringSteps(z.id, s.steps, LEVELS[lv]); assert.equal(st.length, s.steps.length + LEVELS[lv].extra); assert.equal(st.at(-1), s.steps.at(-1)); } }
});
test('levels cover every story reading, and medium is unchanged', () => {
  for (const z of ZONES) for (const s of z.steps) if (s.t === 'read') for (const lv of levels) { const k = readingKinds(s.kinds, lv); assert.equal(k.length, s.kinds.length); k.forEach((x) => assert.ok(J.READINGS[x], x)); if (lv === 'easy' || lv === 'medium') assert.deepEqual(k, s.kinds); }
  for (const lv of levels) for (let c = 0; c < 9; c++) practiceKinds(c, lv).forEach((x) => assert.ok(J.READINGS[x]));
  const M = LEVELS.medium; assert.deepEqual([M.riddles, M.tries, M.foe, M.skill, M.slack, M.extra, M.wisps], [0, 2, 0.85, 0, 1, 0, 0]);
  const b = (x) => new Battle([makeSpirit(0, 5)], [makeSpirit(1, 5)], { riddles: x }).riddlesNeeded(); assert.deepEqual([b(-1), b(0), b(1)], [2, 3, 4]);
});
