// The four difficulty levels, and how each one reshapes the puzzles. Pure data and functions.
import { RASHIS, GRAHAS, signAt, mod12, ord } from './jyotish.js';

export const LEVELS = {
  easy: { name: 'Easy', blurb: 'New to Jyotish. Fewer riddles, numbered houses, three tries at each chart and gentle battles.',
    riddles: -1, tries: 3, numbers: true, names: true, help: true, spare: 99, wisps: -1, hintAt: 1, count: true, back: false, extra: 0, foe: 0.7, skill: -0.15, slack: 1.35 },
  medium: { name: 'Medium', blurb: 'The journey as it was written. You learn each idea just before you need it.',
    riddles: 0, tries: 2, numbers: false, names: true, help: true, spare: 99, wisps: 0, hintAt: 2, count: true, back: false, extra: 0, foe: 0.85, skill: 0, slack: 1 },
  hard: { name: 'Hard', blurb: 'You know the signs and their lords. Riddles and charts take two steps, and rings hold an extra question.',
    riddles: 0, tries: 2, numbers: false, names: true, help: false, spare: 1, wisps: 1, hintAt: 3, count: false, back: false, extra: 1, foe: 1, skill: 0.1, slack: 0.85 },
  expert: { name: 'Expert', blurb: 'For real students. One try at each chart, with no sign names on it. A slip in a ring sends you back a question.',
    riddles: 1, tries: 1, numbers: false, names: false, help: false, spare: 0, wisps: 2, hintAt: 4, count: false, back: true, extra: 2, foe: 1.06, skill: 0.2, slack: 0.7 },
};
export const levelOf = (save) => LEVELS[save.level] || LEVELS.medium;

// ---------- chart readings: each story question has a trickier cousin ----------
const HARD = { lagna: 'house', find: 'fromMoon', house: 'lordHouse', aspect: 'lookers', lord: 'dispositor', exalt: 'exaltedHere', kendra: 'lookers', sade: 'sadeStart' };
const EXPERT = { lagna: 'fromMoon', find: 'dispositor', house: 'lordHouse', aspect: 'lordAspect', lord: 'dispositor', exalt: 'fallenHere', kendra: 'lookers', sade: 'sadeStart' };
/** On Hard the first question stays as written, as a warm-up. */
export const readingKinds = (kinds, level) => kinds.map((k, i) => (level === 'expert' ? EXPERT[k] : level === 'hard' && i > 0 ? HARD[k] : k));
export const practiceKinds = (c, level) => {
  const base = ['lagna', 'find', ...(c >= 3 ? ['house', 'aspect'] : []), ...(c >= 4 ? ['lord', 'exalt'] : []), ...(c >= 5 ? ['kendra'] : []), ...(c >= 7 ? ['sade'] : [])];
  return [...new Set(level === 'expert' ? base.map((k) => EXPERT[k]) : level === 'hard' ? base.map((k) => HARD[k]) : base)];
};

// ---------- shrine rings: extra questions, first for Hard, both for Expert ----------
const n = (i) => RASHIS[i].name, where = (f) => RASHIS.map((_, i) => i).filter(f);
const seesFrom = (g, to, count) => mod12(to - (count - 1)); // where g stands if its count-th drishti lands on `to`
export const RING_EXTRA = {
  surya: [
    { ask: 'Light the sign where Surya is weakest, his debilitation.', ok: [GRAHAS.sun.debil], why: `Tula, exactly opposite his throne. ${GRAHAS.sun.deWhy}` },
    { ask: 'Light all four fixed signs.', ok: where((i) => RASHIS[i].mod === 'sthira'), all: true, why: 'Movable, fixed, dual repeat from Mesha. The fixed ones are Vrishabha, Simha, Vrishchika and Kumbha.' }],
  chandra: [
    { ask: 'A month passes and Surya enters Mithuna. Make Purnima again.', ok: [signAt(2, 7)], from: 2, graha: 'sun', why: 'The 7th from Mithuna is Dhanus. When the Sun moves one sign, the full moon moves too.' },
    { ask: 'Surya is back in Vrishabha. The Moon is shrinking and exactly half lit. Where is it?', ok: [signAt(1, 10)], why: 'Shrinking means past full. Three quarters of the circle ahead of the Sun is the 10th: Kumbha.' }],
  mangala: [
    { ask: 'Mangala is hidden. His 8th drishti lands on Tula. Where does he stand?', ok: [seesFrom('mars', 6, 8)], why: 'Count back. From Meena, Tula is the 8th.' },
    { ask: 'Light every sign from which Mangala could cast his full drishti on Mesha.', ok: GRAHAS.mars.aspects.map((a) => seesFrom('mars', 0, a)), all: true, why: 'Mesha is the 4th from Makara, the 7th from Tula and the 8th from Kanya.' }],
  budha: [
    { ask: 'Where is Budha weakest?', ok: [GRAHAS.mercury.debil], why: `Meena. ${GRAHAS.mercury.deWhy}` },
    { ask: 'Budha counts one graha as an enemy. Light the home of that graha.', ok: GRAHAS[GRAHAS.mercury.enemies[0]].own, why: 'Budha sees Chandra as an enemy, and Chandra lives in Karka.' }],
  guru: [
    { ask: 'Karka is still the Lagna. Light the three trikonas: the 1st, 5th and 9th bhava.', ok: [1, 5, 9].map((h) => signAt(3, h)), all: true, from: 3, graha: 'jupiter', why: 'Karka, Vrishchika and Meena. Trikonas always share one element.' },
    { ask: 'Take the lord of the 5th bhava from Karka. Light the sign where that graha is exalted.', ok: [GRAHAS[RASHIS[signAt(3, 5)].lord].exalt], from: 3, graha: 'jupiter', why: 'The 5th is Vrishchika. Its lord is Mangala, who is exalted in Makara.' }],
  shukra: [
    { ask: 'Chandra again, but in despair: "There is no peace for me here."', ok: [GRAHAS.moon.debil], why: `Vrishchika. ${GRAHAS.moon.deWhy}` },
    { ask: 'Shani falls on the very throne of another graha. Light that sign.', ok: [GRAHAS.saturn.debil], why: 'Mesha. Shani is debilitated where Surya is exalted, and Surya falls in Tula where Shani is exalted.' }],
  shani: [
    { ask: 'For another traveller, the Moon is in Meena. Where does Sade Sati begin?', ok: [signAt(11, 12)], from: 11, graha: 'moon', why: 'The 12th from the Moon is the sign just before it: Kumbha.' },
    { ask: 'Shani is hidden in the snow. His 10th drishti lands on Karka. Where does he stand?', ok: [seesFrom('saturn', 3, 10)], why: 'Count back. From Tula, Karka is the 10th.' }],
  observatory: [
    { ask: 'Years pass, and Ketu moves to Mithuna. Light the sign where Rahu must be.', ok: [signAt(2, 7)], from: 2, graha: 'ketu', why: 'Always opposite: Dhanus.' },
    { ask: 'Now the Sun joins Ketu in Mithuna. For a SOLAR eclipse, where must the Moon stand?', ok: [2], from: 2, graha: 'sun', why: 'Either node will do. A solar eclipse is a new moon near a node, so the Moon joins the Sun in Mithuna.' }],
};
/** Extra questions slot in before the last one, so each Keeper still has the final word. */
export const ringSteps = (zone, steps, L) => [...steps.slice(0, -1), ...(RING_EXTRA[zone] || []).slice(0, L.extra), steps.at(-1)];
