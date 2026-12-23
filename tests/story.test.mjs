import test from 'node:test'; import assert from 'node:assert/strict';
import { ZONES, LOOKS, ENDING, RIVAL_PICK } from '../src/data/story.js'; import { READINGS, aspectsOf, MY_CHART, SEVEN, GRAHAS, elementMult, RASHIS } from '../src/data/jyotish.js'; import { CHANNELS } from '../src/logic/battle.js';
test('story data is complete', () => {
  assert.equal(ZONES.reduce((n, z) => n + z.shards.length, 0), 27); assert.deepEqual(ZONES.map((z) => z.graha).filter(Boolean).sort(), [...SEVEN].sort());
  const lines = (l) => (l || []).forEach(([w, t]) => { assert.ok(w === 'me' || LOOKS[w], 'speaker ' + w); assert.ok(t.length < 215, 'too long: ' + t); assert.ok(!/undefined/.test(t)); }); lines(ENDING);
  for (const z of ZONES) for (const s of z.steps) {
    lines(s.lines); lines(s.before); lines(s.after); if (s.who && !s.at) assert.ok(z.people.some((p) => p.who === s.who), `${z.id}: ${s.who} is placed`); s.kinds?.forEach((k) => assert.ok(READINGS[k])); s.grahas?.forEach((g) => assert.ok(CHANNELS[g]));
    if (s.t === 'ring') for (const q of s.steps) { assert.ok(q.ok.every((i) => i >= 0 && i < 12)); if (/gaze|drishti|looks at|his 4th/.test(q.ask) && q.from !== undefined) assert.deepEqual([...q.ok].sort((a, b) => a - b), aspectsOf(q.graha, q.from).sort((a, b) => a - b), q.ask); }
    if (s.t === 'grant') assert.ok(MY_CHART[s.graha] !== undefined);
  }
  for (const [me, r] of Object.entries(RIVAL_PICK)) assert.equal(elementMult(RASHIS[me].el, RASHIS[r].el), RASHIS[me].el === 'fire' ? 0.7 : RASHIS[me].el === 'water' ? 0.7 : 0.7);
  assert.equal(GRAHAS.sun.exalt, 0);
});
