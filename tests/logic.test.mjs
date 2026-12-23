import test from 'node:test'; import assert from 'node:assert/strict';
import * as J from '../src/data/jyotish.js'; import * as B from '../src/logic/battle.js';
export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('sign order: elements, modes, lords', () => {
  J.RASHIS.forEach((r, i) => { assert.equal(r.el, ['fire', 'earth', 'air', 'water'][i % 4]); assert.equal(r.mod, ['chara', 'sthira', 'dvi'][i % 3]); assert.ok(J.GRAHAS[r.lord].own.includes(i)); });
  for (const g of J.SEVEN) assert.equal(J.countFrom(J.GRAHAS[g].exalt, J.GRAHAS[g].debil), 7);
});
test('dignities and drishti', () => {
  assert.equal(J.dignity('sun', 0), 'exalted'); assert.equal(J.dignity('saturn', 0), 'debilitated'); assert.equal(J.dignity('mercury', 5), 'exalted');
  assert.equal(J.dignity('mars', 7), 'own'); assert.equal(J.dignity('moon', 0), 'neutral'); assert.equal(J.dignity('jupiter', 2), 'enemy'); assert.equal(J.dignity('sun', 8), 'friend');
  assert.deepEqual(J.aspectsOf('jupiter', 0), [4, 6, 8]); assert.deepEqual(J.aspectsOf('mars', 0), [3, 6, 7]); assert.deepEqual(J.aspectsOf('saturn', 0), [2, 6, 9]);
  assert.ok(J.aspectsOf('jupiter', J.MY_CHART.jupiter).includes(J.MY_CHART.moon), 'story: Guru looks at the Moon');
  assert.equal(J.countFrom(J.MY_CHART.sun, J.MY_CHART.moon), 7, 'story: born on a full moon'); assert.equal(J.countFrom(J.MY_CHART.rahu, J.MY_CHART.ketu), 7);
  assert.equal(J.dignity('moon', J.MY_CHART.moon), 'debilitated'); assert.equal(J.dignity('saturn', J.MY_CHART.saturn), 'debilitated');
});
test('random charts are astronomically possible and questions answerable', () => {
  const r = rng(1); const d = (a, b) => Math.min(J.mod12(a - b), J.mod12(b - a));
  for (let i = 0; i < 3000; i++) {
    const c = J.randomChart(r); assert.ok(d(c.pos.sun, c.pos.mercury) <= 1); assert.ok(d(c.pos.sun, c.pos.venus) <= 2); assert.equal(d(c.pos.rahu, c.pos.ketu), 6);
    for (const k of Object.keys(J.READINGS)) { const q = J.makeReading(k, r); assert.ok(q.ok.length && q.ok.every((s) => s >= 0 && s < 12)); assert.ok(!/undefined|NaN/.test(q.ask + q.why)); }
    const s = i % 12; const rid = J.makeRiddles(s, i % 9, 3, r); assert.equal(rid.length, 3);
    for (const q of rid) { assert.ok(q.o.includes(q.a)); assert.equal(new Set(q.o).size, q.o.length); assert.ok(q.o.length >= 3); }
  }
});
test('dignity changes damage', () => {
  const avg = (sign) => { let t = 0; const r = rng(5); for (let i = 0; i < 400; i++) { const b = new B.Battle([B.makeSpirit(sign, 10)], [B.makeSpirit(1, 10)], { rnd: r }); b.ally.tejas = 5; t += b.act('ally', { type: 'channel', graha: 'sun' }).find((e) => e.t === 'hit').n; } return t / 400; };
  assert.ok(avg(0) > avg(6) * 2, `${avg(0)} vs ${avg(6)}`);
});
test('battles always end, 2-12 rounds', () => {
  const r = rng(9); let rounds = 0, wins = 0; const n = 2000;
  for (let i = 0; i < n; i++) {
    const L = 3 + (i % 25); const b = new B.Battle([B.makeSpirit(i % 12, L)], [B.makeSpirit(Math.floor(r() * 12), L)], { rnd: r }); let k = 0;
    while (!b.over && k++ < 60) {
      const a = b.ally.tejas >= 2 ? { type: 'signature' } : { type: 'strike' }; const q = r() < 0.5 ? 1 : 0;
      const turns = b.allyFirst(a) ? ['ally', 'foe'] : ['foe', 'ally'];
      for (const s of turns) if (!b.over) s === 'ally' ? b.act('ally', a, q) : b.act('foe', b.foeChoose(), 0, r() < 0.4 ? 1 : 0);
    }
    assert.ok(b.over, 'ended'); rounds += k; if (b.over === 'win') wins++;
  }
  console.log('avg rounds', rounds / n, 'win rate even fight', wins / n); assert.ok(rounds / n > 2.5 && rounds / n < 9); assert.ok(wins / n > 0.55);
});
test('xp levels and awakening', () => { const m = B.makeSpirit(0, 13); const ups = B.gainXp(m, B.xpToNext(13)); assert.equal(ups[0].awakened, true); assert.equal(B.displayName(m), 'Mesharaj'); });
