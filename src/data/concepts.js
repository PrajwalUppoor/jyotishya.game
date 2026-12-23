// The building blocks that puzzles are combined from. Every rule is from the ICAS Predictive Astrology notes.
import { RASHIS, GRAHAS, SEVEN, NAKSHATRAS, mod12, countFrom, signAt, dignity } from './jyotish.js';

export const lordOf = (s) => RASHIS[s].lord, G = (g) => GRAHAS[g].name, S = (i) => RASHIS[i].name;
export const houseOf = (c, g) => countFrom(c.lagna, c.pos[g]);
/** Full drishti only. */
export const looks = (c, g, sign) => GRAHAS[g].aspects.some((a) => signAt(c.pos[g], a) === sign);

// ---------- classes of bhava and rashi ----------
export const BHAVA_CLASS = { kendra: [1, 4, 7, 10], panaphara: [2, 5, 8, 11], apoklima: [3, 6, 9, 12], trikona: [1, 5, 9], upachaya: [3, 6, 10, 11], dusthana: [6, 8, 12], trishadaya: [3, 6, 11], maraka: [2, 7] };
const EL = { fire: ['fiery', 'Kshatriya', 'eastern'], earth: ['earthy', 'Vaishya', 'southern'], air: ['airy', 'Shudra', 'western'], water: ['watery', 'Brahmin', 'northern'] };
const MO = { chara: ['movable', 'Rajasik'], sthira: ['fixed', 'Tamasik'], dvi: ['dual', 'Satvik'] };
export const RISING = ['Prishtodaya', 'Prishtodaya', 'Shirshodaya', 'Prishtodaya', 'Shirshodaya', 'Shirshodaya', 'Shirshodaya', 'Shirshodaya', 'Prishtodaya', 'Prishtodaya', 'Shirshodaya', 'Ubhayodaya'];
/** The classes a sign belongs to, one per family. */
export const signTraits = (s) => ({ tatwa: EL[RASHIS[s].el][0], varna: EL[RASHIS[s].el][1], direction: EL[RASHIS[s].el][2], mode: MO[RASHIS[s].mod][0], guna: MO[RASHIS[s].mod][1], parity: s % 2 ? 'even' : 'odd', rising: RISING[s] });
export const an = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
export const TRAIT_HELP = { tatwa: 'Fire, earth, air, water repeat from Mesha.', varna: 'Fire is Kshatriya, earth Vaishya, air Shudra, water Brahmin.', direction: 'Fire is east, earth south, air west, water north.', mode: 'Movable, fixed, dual repeat from Mesha.', guna: 'Movable signs are Rajasik, fixed Tamasik, dual Satvik.', parity: 'Mesha is odd, Vrishabha even, and so on.', rising: 'Mesha, Vrishabha, Karka, Dhanus and Makara are Prishtodaya. Meena is Ubhayodaya. The rest are Shirshodaya.' };
export const BHAVA_HELP = { kendra: 'Kendra: 1, 4, 7, 10.', panaphara: 'Panaphara: 2, 5, 8, 11.', apoklima: 'Apoklima: 3, 6, 9, 12.', trikona: 'Trikona: 1, 5, 9.', upachaya: 'Upachaya: 3, 6, 10, 11.', dusthana: 'Dusthana: 6, 8, 12.', trishadaya: 'Trishadaya: 3, 6, 11.', maraka: 'Maraka: 2, 7.' };
/** The bhava of obstruction: 11th for movable Lagnas, 9th for fixed, 7th for dual. */
export const badhaka = (lagna) => ({ chara: 11, sthira: 9, dvi: 7 })[RASHIS[lagna].mod];

// ---------- relationships and states ----------
export const natural = (a, b) => (GRAHAS[a].friends.includes(b) ? 1 : GRAHAS[a].enemies.includes(b) ? -1 : 0);
export const tempFriend = (c, a, b) => [2, 3, 4, 10, 11, 12].includes(countFrom(c.pos[a], c.pos[b]));
export const COMPOUND = ['bitter enemy', 'enemy', 'neutral', 'friend', 'intimate friend'];
export const compound = (c, a, b) => COMPOUND[natural(a, b) + (tempFriend(c, a, b) ? 1 : -1) + 2];
export const alertness = (g, s) => ({ exalted: 'Jagrit', own: 'Jagrit', friend: 'Swapna', neutral: 'Swapna', enemy: 'Sushupti', debilitated: 'Sushupti' })[dignity(g, s)];
export const AGES = ['Bala', 'Kumara', 'Yuva', 'Vriddha', 'Mrita'];
export const age = (sign, deg) => { const i = Math.min(4, Math.floor(deg / 6)); return AGES[sign % 2 ? 4 - i : i]; };
export const nakAt = (sign, deg) => { const q = Math.floor((sign * 30 + deg) / (10 / 3) + 1e-9); return { i: Math.floor(q / 4), pada: (q % 4) + 1 }; };
export const nakName = (i) => NAKSHATRAS[i].name;

// ---------- functional nature ----------
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`), ord = (n) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
export { list };
/** Functional nature from the Lagna. */
export function nature(lagna, g) {
  const MT = { sun: 4, moon: 1, mars: 0, mercury: 5, jupiter: 8, venus: 6, saturn: 10 }, H = GRAHAS[g].own.map((s) => countFrom(lagna, s)).sort((a, b) => a - b), has = (a) => H.some((h) => a.includes(h)), hs = `${G(g)} rules the ${list(H.map(ord))}. `;
  if (has([5, 9]) && has([4, 7, 10])) return ['Yogakaraka', hs + 'A trikona and a kendra together make a yogakaraka, the most helpful graha of all.'];
  if (H.length === 1) return has([1, 5, 9]) ? ['Functional benefic', hs + 'A trikona lord helps.'] : has([3, 6, 11]) ? ['Functional malefic', hs + 'Lords of the 3rd, 6th and 11th turn difficult.'] : ['Functional neutral', hs + 'Surya and Chandra carry no blame for the 2nd, 8th or 12th, and a kendra makes them neutral.'];
  if (has([1, 5, 9])) { if (!has([3, 6, 11])) return ['Functional benefic', hs + (has([2, 8, 12]) ? 'The trikona cancels the blame of the other bhava.' : 'The lord of the Lagna always stays helpful.')]; const mt = countFrom(lagna, MT[g]); return [1, 5, 9].includes(mt) ? ['Functional benefic', hs + `One is a trikona, one is difficult. Its moolatrikona falls in the ${ord(mt)}, the trikona, so good wins.`] : ['Functional malefic', hs + `One is a trikona, one is difficult. Its moolatrikona falls in the ${ord(mt)}, the difficult one, so trouble wins.`]; }
  if (has([3, 6, 11])) return ['Functional malefic', hs + 'Lords of the 3rd, 6th and 11th turn difficult.']; if (has([2, 8, 12])) return ['Functional malefic', hs + 'The 2nd, 8th and 12th bring ashtamadhipatya dosha, and no trikona cancels it.'];
  return ['Functional neutral', hs + 'Only kendras: a benefic loses its kindness here and a malefic loses its bite.'];
}

// ---------- yogas: true, false, or null when a careful student could argue ----------
const KENDRA = BHAVA_CLASS.kendra, at = (c, s, set) => set.filter((g) => c.pos[g] === mod12(s)), FIVE = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];
const GREAT = { mars: 'Ruchaka', mercury: 'Bhadra', jupiter: 'Hamsa', venus: 'Malavya', saturn: 'Sasa' };
const sides = (c, g, set) => [at(c, c.pos[g] + 1, set).length > 0, at(c, c.pos[g] - 1, set).length > 0];
const moonSide = (want) => (c) => { const n = sides(c, 'moon', ['rahu', 'ketu']); if (n[0] || n[1]) return null; const [a, b] = sides(c, 'moon', FIVE); return want[0] === a && want[1] === b; };
const sunSide = (want) => (c) => { if (at(c, c.pos.sun - 1, ['mars', 'saturn']).length) return null; const [a, b] = sides(c, 'sun', FIVE); return want[0] === a && want[1] === b; };
const vip = (h) => (c) => [6, 8, 12].some((x) => houseOf(c, lordOf(signAt(c.lagna, x))) === h);
export const YOGAS = {
  Budhaditya: { is: (c) => c.pos.sun === c.pos.mercury, how: 'Surya and Budha together in one sign.' },
  'Chandra Mangala': { is: (c) => (c.pos.moon === c.pos.mars || countFrom(c.pos.moon, c.pos.mars) === 7 ? true : looks(c, 'mars', c.pos.moon) ? null : false), how: 'Chandra and Mangala together, or looking at each other from opposite signs.' },
  Gajakesari: { is: (c) => KENDRA.includes(countFrom(c.pos.jupiter, c.pos.moon)), how: 'Guru and Chandra in kendra from each other.' },
  Sakata: { is: (c) => [2, 6, 8, 12].includes(countFrom(c.pos.jupiter, c.pos.moon)), how: 'A 6th, 8th or 12th between Guru and Chandra, counted either way.' },
  Sunapha: { is: moonSide([true, false]), how: 'A graha other than Surya in the 2nd from Chandra only.' }, Anapha: { is: moonSide([false, true]), how: 'A graha other than Surya in the 12th from Chandra only.' }, Durdhara: { is: moonSide([true, true]), how: 'Grahas other than Surya on both sides of Chandra.' },
  Vesi: { is: sunSide([true, false]), how: 'A graha other than Chandra and the nodes in the 2nd from Surya only.' }, Vosi: { is: sunSide([false, true]), how: 'A benefic other than Chandra in the 12th from Surya only.' }, Ubhayachari: { is: sunSide([true, true]), how: 'Grahas on both sides of Surya.' },
  Chandradhi: { is: (c) => { const w = (g) => [6, 7, 8].includes(countFrom(c.pos.moon, c.pos[g])); return w('jupiter') && w('venus') ? true : w('jupiter') || w('venus') || w('mercury') ? null : false; }, how: 'Benefics in the 6th, 7th or 8th from Chandra.' },
  Amala: { is: (c) => { const w = (g) => houseOf(c, g) === 10 || countFrom(c.pos.moon, c.pos[g]) === 10; return w('jupiter') || w('venus') ? true : w('mercury') || houseOf(c, 'moon') === 10 ? null : false; }, how: 'A benefic in the 10th from the Lagna or from Chandra.' },
  Harsha: { is: vip(6), how: 'A lord of the 6th, 8th or 12th sitting in the 6th.' }, Sarala: { is: vip(8), how: 'A lord of the 6th, 8th or 12th sitting in the 8th.' }, Vimala: { is: vip(12), how: 'A lord of the 6th, 8th or 12th sitting in the 12th.' },
  Jaya: { is: (c) => { const a = lordOf(signAt(c.lagna, 6)), b = lordOf(signAt(c.lagna, 10)); return GRAHAS[a].debil === c.pos[a] && GRAHAS[b].exalt === c.pos[b]; }, how: 'The lord of the 6th debilitated and the lord of the 10th exalted.' },
  ...Object.fromEntries(Object.entries(GREAT).map(([g, n]) => [n, { is: (c) => (GRAHAS[g].own.includes(c.pos[g]) || GRAHAS[g].exalt === c.pos[g]) && KENDRA.includes(houseOf(c, g)), how: `${G(g)} in its own or exaltation sign, in a kendra from the Lagna.` }])),
};
const MOONY = ['Sunapha', 'Anapha', 'Durdhara'], SUNNY = ['Vesi', 'Vosi', 'Ubhayachari'], PAIR = { Budhaditya: ['sun', 'mercury'], 'Chandra Mangala': ['moon', 'mars'], Gajakesari: ['jupiter', 'moon'], Sakata: ['jupiter', 'moon'], Chandradhi: ['moon', 'jupiter', 'venus', 'mercury'], Amala: ['jupiter', 'venus', 'mercury', 'moon'] };
/** Where the grahas that decide this yoga are sitting. */
export function yogaFacts(c, y) {
  const spot = (g) => `${G(g)} is in ${S(c.pos[g])} (${ord(houseOf(c, g))})`, lords = (hs) => `Here ${list([...new Set(hs.map((h) => lordOf(signAt(c.lagna, h))))].map((g) => `${spot(g)}, ruling the ${list(hs.filter((h) => lordOf(signAt(c.lagna, h)) === g).map(ord))}`))}.`;
  if (['Harsha', 'Sarala', 'Vimala'].includes(y)) return lords([6, 8, 12]); if (y === 'Jaya') return lords([6, 10]);
  const c0 = MOONY.includes(y) ? 'moon' : SUNNY.includes(y) ? 'sun' : null; if (c0) { const n = (d) => list(at(c, c.pos[c0] + d, FIVE).map(G)) || 'no graha that counts'; return `Here the 2nd from ${G(c0)} holds ${n(1)}, and the 12th holds ${n(-1)}.`; }
  return `Here ${list((PAIR[y] || [Object.keys(GREAT).find((g) => GREAT[g] === y)]).map(spot))}.`;
}
