// Jyotish facts and rules. Pure data and functions, no graphics, so it can be tested in Node.
// Source: ICAS "Predictive Astrology Notes" (rashi classes, dignities, natural friendship, drishti).

const R = (n, en, dev, sym, lord, el, mod, gloss, trait) => ({ name: n, en, dev, sym, lord, el, mod, gloss, trait });
export const RASHIS = [
  R('Mesha', 'Aries', 'मेष', '♈', 'mars', 'fire', 'chara', 'the ram', 'Starts things. Charges first and asks later.'),
  R('Vrishabha', 'Taurus', 'वृषभ', '♉', 'venus', 'earth', 'sthira', 'the bull', 'Steady and fond of comfort. Very hard to push.'),
  R('Mithuna', 'Gemini', 'मिथुन', '♊', 'mercury', 'air', 'dvi', 'the twins', 'Curious and talkative. Always sees two sides.'),
  R('Karka', 'Cancer', 'कर्क', '♋', 'moon', 'water', 'chara', 'the crab', 'Protects its home. Soft inside a hard shell.'),
  R('Simha', 'Leo', 'सिंह', '♌', 'sun', 'fire', 'sthira', 'the lion', 'Warm and proud. Wants to be seen doing well.'),
  R('Kanya', 'Virgo', 'कन्या', '♍', 'mercury', 'earth', 'dvi', 'the maiden', 'Notices small things and quietly fixes them.'),
  R('Tula', 'Libra', 'तुला', '♎', 'venus', 'air', 'chara', 'the balance', 'Weighs everything. Longs for fairness.'),
  R('Vrishchika', 'Scorpio', 'वृश्चिक', '♏', 'mars', 'water', 'sthira', 'the scorpion', 'Feels deeply and keeps secrets.'),
  R('Dhanus', 'Sagittarius', 'धनुस्', '♐', 'jupiter', 'fire', 'dvi', 'the archer', 'Aims far. Loves truth and long roads.'),
  R('Makara', 'Capricorn', 'मकर', '♑', 'saturn', 'earth', 'chara', 'the sea-creature', 'Climbs slowly and does not stop.'),
  R('Kumbha', 'Aquarius', 'कुम्भ', '♒', 'saturn', 'air', 'sthira', 'the water-pot', 'Carries water for everyone. A little odd.'),
  R('Meena', 'Pisces', 'मीन', '♓', 'jupiter', 'water', 'dvi', 'the two fish', 'Dreams, forgives, and swims both ways.'),
];

export const ELEMENTS = {
  fire: { name: 'Fire', dev: 'अग्नि', color: 0xff6a2b, css: '#d8481a', beats: 'air' },
  earth: { name: 'Earth', dev: 'पृथ्वी', color: 0x8fbf3f, css: '#5d7f1e', beats: 'water' },
  air: { name: 'Air', dev: 'वायु', color: 0x8fd8e8, css: '#2f8799', beats: 'earth' },
  water: { name: 'Water', dev: 'जल', color: 0x3f8cff, css: '#2560b8', beats: 'fire' },
};
export const MODES = {
  chara: { name: 'Chara', en: 'movable', note: 'Chara (movable) spirits are quick.' },
  sthira: { name: 'Sthira', en: 'fixed', note: 'Sthira (fixed) spirits are sturdy.' },
  dvi: { name: 'Dvisvabhava', en: 'dual', note: 'Dvisvabhava (dual) spirits sometimes strike twice.' },
};

export const GRAHAS = {
  sun: { name: 'Surya', en: 'Sun', ab: 'Su', dev: 'सूर्य', color: 0xffb02e, css: '#d97c06', exalt: 0, debil: 6, own: [4], friends: ['moon', 'mars', 'jupiter'], enemies: ['venus', 'saturn'], aspects: [7], karaka: 'the self, father, authority',
    exWhy: "A king draws power from his army, and Mesha belongs to Mangala the commander.", deWhy: "Kings fall to luxury, and Tula belongs to Shukra." },
  moon: { name: 'Chandra', en: 'Moon', ab: 'Mo', dev: 'चन्द्र', color: 0xdfe9ff, css: '#5b6fa8', exalt: 1, debil: 7, own: [3], friends: ['sun', 'mercury'], enemies: [], aspects: [7], karaka: 'the mind, mother, feelings',
    exWhy: "A mind rests when its needs are met, and Vrishabha gives Shukra's comforts.", deWhy: "War ruins peace of mind, and Vrishchika belongs to Mangala." },
  mars: { name: 'Mangala', en: 'Mars', ab: 'Ma', dev: 'मङ्गल', color: 0xf0442c, css: '#b3261e', exalt: 9, debil: 3, own: [0, 7], friends: ['sun', 'moon', 'jupiter'], enemies: ['mercury'], aspects: [4, 7, 8], karaka: 'courage, energy, siblings',
    exWhy: "A commander needs troops, and they come from the common people of Shani's Makara.", deWhy: "Where minds are peaceful, as in Chandra's Karka, a commander has no work." },
  mercury: { name: 'Budha', en: 'Mercury', ab: 'Me', dev: 'बुध', color: 0x4fc26b, css: '#2b7d3f', exalt: 5, debil: 11, own: [2, 5], friends: ['sun', 'venus'], enemies: ['moon'], aspects: [7], karaka: 'speech, learning, trade',
    exWhy: "Intellect comes from within, so Budha is exalted in a sign of its own.", deWhy: "Only wisdom outshines intellect, and Meena belongs to Guru." },
  jupiter: { name: 'Guru', en: 'Jupiter', ab: 'Ju', dev: 'गुरु', color: 0xffd35c, css: '#a87400', exalt: 3, debil: 9, own: [8, 11], friends: ['sun', 'moon', 'mars'], enemies: ['mercury', 'venus'], aspects: [5, 7, 9], karaka: 'wisdom, teachers, children',
    exWhy: "Wisdom needs an accepting mind, and Karka belongs to Chandra.", deWhy: "Wisdom struggles in a crowd that all thinks alike, in Shani's Makara." },
  venus: { name: 'Shukra', en: 'Venus', ab: 'Ve', dev: 'शुक्र', color: 0xff8fc4, css: '#b03a78', exalt: 11, debil: 5, own: [1, 6], friends: ['mercury', 'saturn'], enemies: ['sun', 'moon'], aspects: [7], karaka: 'love, art, comfort',
    exWhy: "Partnership blossoms into family, and children are Guru's gift in Meena.", deWhy: "A marriage here is meant to bring children, and Kanya belongs to Budha, the most neuter of the grahas." },
  saturn: { name: 'Shani', en: 'Saturn', ab: 'Sa', dev: 'शनि', color: 0x6f86d6, css: '#3b4a94', exalt: 6, debil: 0, own: [9, 10], friends: ['mercury', 'venus'], enemies: ['sun', 'moon', 'mars'], aspects: [3, 7, 10], karaka: 'time, patience, work',
    exWhy: "The people are happy when life is prosperous and fair, as in Shukra's Tula.", deWhy: "War ruins the people, and Mesha belongs to Mangala." },
  rahu: { name: 'Rahu', en: 'north node', ab: 'Ra', dev: 'राहु', color: 0x8a5cc9, css: '#5b3a8c', exalt: -1, debil: -1, own: [], friends: [], enemies: [], aspects: [5, 7, 9], karaka: 'hunger, the unfamiliar', exWhy: '', deWhy: '' },
  ketu: { name: 'Ketu', en: 'south node', ab: 'Ke', dev: 'केतु', color: 0xa08a78, css: '#6e5644', exalt: -1, debil: -1, own: [], friends: [], enemies: [], aspects: [5, 7, 9], karaka: 'letting go, insight', exWhy: '', deWhy: '' },
};
export const SEVEN = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
export const NINE = [...SEVEN, 'rahu', 'ketu'];

export const BHAVAS = [
  ['Tanu', 'the body and self'], ['Dhana', 'wealth and speech'], ['Bhratru', 'siblings and courage'], ['Sukha', 'mother, home and contentment'],
  ['Putra', 'children and learning'], ['Ripu', 'enemies, illness and debts'], ['Kalatra', 'marriage and partners'], ['Ayushya', 'longevity and secrets'],
  ['Bhagya', 'fortune, dharma and teachers'], ['Karma', 'work and actions'], ['Labha', 'gains and friends'], ['Vyaya', 'expenses and letting go'],
];

const N = (name, meaning, symbol, lord) => ({ name, meaning, symbol, lord });
export const NAKSHATRAS = [
  N('Ashwini', 'The Horsemen', "a horse's head", 'ketu'), N('Bharani', 'The Bearer', 'the womb', 'venus'), N('Krittika', 'To Cut', 'a knife or spear', 'sun'),
  N('Rohini', 'The Radiant Maiden', 'a cart', 'moon'), N('Mrigashira', "The Deer's Head", "a deer's head", 'mars'), N('Ardra', 'The Moist One', 'a teardrop', 'rahu'),
  N('Punarvasu', 'Return of the Light', 'a bow and quiver', 'jupiter'), N('Pushya', 'The Nourisher', "a cow's udder", 'saturn'), N('Ashlesha', 'The Embrace', 'a serpent', 'mercury'),
  N('Magha', 'The Mighty', 'a throne', 'ketu'), N('Purva Phalguni', 'The First Reddish One', 'front legs of a bed', 'venus'), N('Uttara Phalguni', 'The Latter Reddish One', 'four legs of a bed', 'sun'),
  N('Hasta', 'The Hand', 'a hand', 'moon'), N('Chitra', 'The Bright One', 'a bright jewel', 'mars'), N('Swati', 'The Independent One', 'a young shoot', 'rahu'),
  N('Vishakha', 'Branching Out', 'a triumphal arch', 'jupiter'), N('Anuradha', 'Following Radha', 'a lotus', 'saturn'), N('Jyeshtha', 'The Eldest', 'an umbrella', 'mercury'),
  N('Moola', 'The Root', 'a bunch of roots', 'ketu'), N('Purva Ashadha', 'The First Unconquered', 'a fan', 'venus'), N('Uttara Ashadha', 'The Latter Unconquered', "an elephant's tusk", 'sun'),
  N('Shravana', 'To Hear', 'an ear', 'moon'), N('Dhanishtha', 'Wealthiest', 'a drum', 'mars'), N('Shatabhisha', 'A Hundred Physicians', 'an empty circle', 'rahu'),
  N('Purva Bhadrapada', 'The First Blessed Feet', 'a sword', 'jupiter'), N('Uttara Bhadrapada', 'The Latter Blessed Feet', 'a snake in the water', 'saturn'), N('Revati', 'Prosperous', 'a pair of fish', 'mercury'),
];

export const mod12 = (n) => ((n % 12) + 12) % 12;
/** Inclusive count, the way a Jyotishi counts: the sign itself is 1. */
export const countFrom = (from, to) => mod12(to - from) + 1;
export const signAt = (from, count) => mod12(from + count - 1);

export const DIGNITY = {
  exalted: { mult: 1.6, label: 'Exalted', sk: 'Uchcha' }, own: { mult: 1.35, label: 'Own sign', sk: 'Swakshetra' }, friend: { mult: 1.15, label: "Friend's sign", sk: 'Mitra' },
  neutral: { mult: 1, label: 'Neutral sign', sk: 'Sama' }, enemy: { mult: 0.85, label: "Enemy's sign", sk: 'Shatru' }, debilitated: { mult: 0.55, label: 'Debilitated', sk: 'Neecha' },
};
export function dignity(g, sign) {
  const G = GRAHAS[g];
  if (!SEVEN.includes(g)) return 'neutral';
  if (G.exalt === sign) return 'exalted';
  if (G.debil === sign) return 'debilitated';
  if (G.own.includes(sign)) return 'own';
  const lord = RASHIS[sign].lord;
  if (G.friends.includes(lord)) return 'friend';
  return G.enemies.includes(lord) ? 'enemy' : 'neutral';
}
export const aspectsOf = (g, sign) => GRAHAS[g].aspects.map((a) => signAt(sign, a));
/** Game rule, not shastra: which element wins a clash. */
export const elementMult = (a, d) => (ELEMENTS[a].beats === d ? 1.5 : ELEMENTS[d].beats === a ? 0.7 : 1);

// ---------- charts ----------
/** A random but astronomically possible chart: Budha within 28° of Surya, Shukra within 47°, Ketu opposite Rahu. */
export function randomChart(rnd = Math.random) {
  const lon = { sun: rnd() * 360 };
  lon.mercury = lon.sun + (rnd() * 2 - 1) * 27;
  lon.venus = lon.sun + (rnd() * 2 - 1) * 46;
  for (const g of ['moon', 'mars', 'jupiter', 'saturn', 'rahu']) lon[g] = rnd() * 360;
  lon.ketu = lon.rahu + 180;
  const pos = {};
  for (const g of NINE) pos[g] = Math.floor((((lon[g] % 360) + 360) % 360) / 30);
  return { lagna: Math.floor(rnd() * 12), pos };
}

/** The player's own birth chart (planets). The lagna is the sign of the first spirit they choose. */
export const MY_CHART = { sun: 1, moon: 7, mars: 9, mercury: 1, jupiter: 3, venus: 2, saturn: 0, rahu: 10, ketu: 4 };

const ord = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
export { ord };

/** Chart questions. Each is answered by touching a sign on the chart. */
export const READINGS = {
  lagna: (c) => ({ ask: 'Touch the Lagna, the sign that was rising in the east.', ok: [c.lagna], why: `The Lagna is marked with a slash. Here it is ${RASHIS[c.lagna].name}, and it becomes the 1st bhava.` }),
  find: (c, r) => { const g = SEVEN[Math.floor(r() * 7)]; return { ask: `Which sign is ${GRAHAS[g].name} (${GRAHAS[g].en}) sitting in? Touch it.`, ok: [c.pos[g]], why: `${GRAHAS[g].name} is written "${GRAHAS[g].ab}". It sits in ${RASHIS[c.pos[g]].name}.` }; },
  house: (c, r) => { const h = 2 + Math.floor(r() * 11); const s = signAt(c.lagna, h); return { ask: `Count from the Lagna as 1. Touch the ${ord(h)} bhava: ${BHAVAS[h - 1][1]}.`, from: c.lagna, ok: [s], why: `Counting ${RASHIS[c.lagna].name} as 1, the ${ord(h)} is ${RASHIS[s].name}. This chart runs clockwise.` }; },
  lord: (c, r) => { const g = SEVEN[Math.floor(r() * 7)]; const G = GRAHAS[g]; return { ask: `Touch a sign that ${G.name} rules.`, ok: G.own, why: `${G.name} rules ${G.own.map((s) => RASHIS[s].name).join(' and ')}.` }; },
  exalt: (c, r) => { const g = SEVEN[Math.floor(r() * 7)]; const G = GRAHAS[g]; return { ask: `Where would ${G.name} be exalted? Touch that sign.`, ok: [G.exalt], why: `${G.name} is exalted in ${RASHIS[G.exalt].name}. ${G.exWhy}` }; },
  aspect: (c, r) => { const g = SEVEN[Math.floor(r() * 7)]; const a = GRAHAS[g].aspects; const n = a[Math.floor(r() * a.length)]; const s = signAt(c.pos[g], n); return { ask: `${GRAHAS[g].name} is in ${RASHIS[c.pos[g]].name}. Touch the sign its ${ord(n)} drishti falls on.`, from: c.pos[g], ok: [s], why: `Count ${RASHIS[c.pos[g]].name} itself as 1. The ${ord(n)} sign is ${RASHIS[s].name}.` }; },
  sade: (c) => ({ ask: 'Sade Sati is when Shani crosses three signs around Chandra. Touch any one of the three.', from: c.pos.moon, ok: [mod12(c.pos.moon - 1), c.pos.moon, mod12(c.pos.moon + 1)], why: `Chandra is in ${RASHIS[c.pos.moon].name}, so Sade Sati covers ${RASHIS[mod12(c.pos.moon - 1)].name}, ${RASHIS[c.pos.moon].name} and ${RASHIS[mod12(c.pos.moon + 1)].name}.` }),
  kendra: (c, r) => ({ ask: 'Touch any kendra from the Lagna. These are the four pillars: 1, 4, 7 and 10.', from: c.lagna, ok: [1, 4, 7, 10].map((h) => signAt(c.lagna, h)), why: `The kendras here are ${[1, 4, 7, 10].map((h) => RASHIS[signAt(c.lagna, h)].name).join(', ')}.` }),
  // Trickier readings for Hard and Expert. A reading returns null when this chart cannot ask it.
  fromMoon: (c, r) => { const h = 2 + Math.floor(r() * 11), s = signAt(c.pos.moon, h); return { ask: `Count from Chandra, not from the Lagna. Touch the ${ord(h)} sign.`, ok: [s], why: `Counting Chandra's sign, ${RASHIS[c.pos.moon].name}, as 1, the ${ord(h)} is ${RASHIS[s].name}.` }; },
  lordHouse: (c, r) => { const h = 1 + Math.floor(r() * 12), s = signAt(c.lagna, h), g = RASHIS[s].lord; return { ask: `Find the lord of the ${ord(h)} bhava. Touch the sign that lord is sitting in.`, ok: [c.pos[g]], why: `The ${ord(h)} bhava is ${RASHIS[s].name}, ruled by ${GRAHAS[g].name}. ${GRAHAS[g].name} sits in ${RASHIS[c.pos[g]].name}.` }; },
  dispositor: (c, r) => { const g = SEVEN[Math.floor(r() * 7)], s = c.pos[g], l = RASHIS[s].lord; return l === g ? null : { ask: `${GRAHAS[g].name} is a guest in someone's sign. Touch the sign where that host, the sign's lord, is sitting.`, ok: [c.pos[l]], why: `${GRAHAS[g].name} is in ${RASHIS[s].name}, ruled by ${GRAHAS[l].name}. ${GRAHAS[l].name} sits in ${RASHIS[c.pos[l]].name}.` }; },
  lookers: (c, r) => { const h = 1 + Math.floor(r() * 12), s = signAt(c.lagna, h), gs = SEVEN.filter((g) => aspectsOf(g, c.pos[g]).includes(s)), ok = [...new Set(gs.map((g) => c.pos[g]))]; return ok.length < 1 || ok.length > 2 ? null : { ask: `Leave out Rahu and Ketu. Touch a sign whose graha casts its full drishti on the ${ord(h)} bhava.`, ok, why: `The ${ord(h)} bhava is ${RASHIS[s].name}. ${gs.map((g) => `${GRAHAS[g].name} sees it from ${RASHIS[c.pos[g]].name} (${ord(countFrom(c.pos[g], s))})`).join(', ')}.` }; },
  lordAspect: (c, r) => { const h = 1 + Math.floor(r() * 12), s = signAt(c.lagna, h), g = RASHIS[s].lord, a = GRAHAS[g].aspects, n = a[Math.floor(r() * a.length)], t = signAt(c.pos[g], n); return { ask: `Find the lord of the ${ord(h)} bhava. Touch the sign its ${ord(n)} drishti falls on.`, ok: [t], why: `The ${ord(h)} bhava is ${RASHIS[s].name}, ruled by ${GRAHAS[g].name}, who sits in ${RASHIS[c.pos[g]].name}. The ${ord(n)} from there is ${RASHIS[t].name}.` }; },
  exaltedHere: (c) => { const gs = SEVEN.filter((g) => GRAHAS[g].exalt === c.pos[g]); return gs.length !== 1 ? null : { ask: 'Exactly one graha in this chart is exalted. Touch its sign.', ok: [c.pos[gs[0]]], why: `${GRAHAS[gs[0]].name} is exalted in ${RASHIS[c.pos[gs[0]]].name}. ${GRAHAS[gs[0]].exWhy}` }; },
  fallenHere: (c) => { const gs = SEVEN.filter((g) => GRAHAS[g].debil === c.pos[g]); return gs.length !== 1 ? null : { ask: 'Exactly one graha in this chart is debilitated. Touch its sign.', ok: [c.pos[gs[0]]], why: `${GRAHAS[gs[0]].name} is debilitated in ${RASHIS[c.pos[gs[0]]].name}. ${GRAHAS[gs[0]].deWhy}` }; },
  sadeStart: (c) => { const s = mod12(c.pos.moon - 1); return { ask: 'Touch the sign where Sade Sati would begin for this person.', ok: [s], why: `It begins in the 12th from Chandra. Chandra is in ${RASHIS[c.pos.moon].name}, so it starts when Shani enters ${RASHIS[s].name}.` }; },
};
export function makeReading(kind, rnd = Math.random) {
  for (;;) { const chart = randomChart(rnd), q = READINGS[kind](chart, rnd); if (q) return { kind, chart, ...q }; }
}

// ---------- spirit riddles ----------
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const opts = (right, pool, r, n = 4) => shuffle([right, ...shuffle(pool.filter((x) => x !== right), r).slice(0, n - 1)], r);
export const RIDDLES = {
  element: (s, r, n = 4) => ({ q: 'What is my element?', a: ELEMENTS[RASHIS[s].el].name, o: opts(ELEMENTS[RASHIS[s].el].name, Object.values(ELEMENTS).map((e) => e.name), r, n), why: `${RASHIS[s].name} is ${ELEMENTS[RASHIS[s].el].name.toLowerCase()}. The elements repeat in order: fire, earth, air, water.` }),
  shape: (s, r, n = 4) => ({ q: 'What shape do my stars make?', a: RASHIS[s].gloss, o: opts(RASHIS[s].gloss, RASHIS.map((x) => x.gloss), r, n), why: `${RASHIS[s].name} is ${RASHIS[s].gloss}.` }),
  western: (s, r, n = 4) => ({ q: 'What do people call me in English?', a: RASHIS[s].en, o: opts(RASHIS[s].en, RASHIS.map((x) => x.en), r, n), why: `${RASHIS[s].name} is ${RASHIS[s].en}.` }),
  lord: (s, r, n = 4) => ({ q: 'Which graha rules me?', a: GRAHAS[RASHIS[s].lord].name, o: opts(GRAHAS[RASHIS[s].lord].name, SEVEN.map((g) => GRAHAS[g].name), r, n), why: `${RASHIS[s].name} belongs to ${GRAHAS[RASHIS[s].lord].name}.` }),
  mode: (s, r, n = 4) => ({ q: 'Am I movable, fixed or dual?', a: MODES[RASHIS[s].mod].en, o: ['movable', 'fixed', 'dual'], why: `${RASHIS[s].name} is ${MODES[RASHIS[s].mod].en}. Those repeat in order from Mesha: movable, fixed, dual.` }),
  number: (s, r, n = 4) => ({ q: 'Counting Mesha as 1, what number am I?', a: String(s + 1), o: opts(String(s + 1), [s, s + 2, s + 3, s - 1, s + 5].map((x) => String(mod12(x) + 1)).filter((v, i, a) => a.indexOf(v) === i), r, n), why: `${RASHIS[s].name} is number ${s + 1} of 12.` }),
  exalts: (s, r, n = 4) => { const g = SEVEN.find((k) => GRAHAS[k].exalt === s); return g ? { q: 'Which graha is exalted in me?', a: GRAHAS[g].name, o: opts(GRAHAS[g].name, SEVEN.map((k) => GRAHAS[k].name), r, n), why: GRAHAS[g].exWhy } : null; },
  // Two-step riddles for Hard and Expert.
  opposite: (s, r, n = 4) => ({ q: 'Who sits exactly opposite me, the 7th from my own sign?', a: RASHIS[mod12(s + 6)].name, o: opts(RASHIS[mod12(s + 6)].name, near(s + 6, s), r, n), why: `Counting ${RASHIS[s].name} as 1, the 7th is ${RASHIS[mod12(s + 6)].name}.` }),
  nth: (s, r, n = 4) => { const k = [3, 4, 5, 6, 8, 9, 10, 11][Math.floor(r() * 8)], t = signAt(s, k); return { q: `Count me as 1. Which rashi is the ${ord(k)} from me?`, a: RASHIS[t].name, o: opts(RASHIS[t].name, near(t, s), r, n), why: `From ${RASHIS[s].name}, the ${ord(k)} is ${RASHIS[t].name}. The sign itself is always number 1.` }; },
  lordOther: (s, r, n = 4) => { const g = RASHIS[s].lord, t = GRAHAS[g].own.find((x) => x !== s); return t === undefined ? null : { q: 'My lord has a second home. Which rashi is it?', a: RASHIS[t].name, o: opts(RASHIS[t].name, RASHIS.filter((_, i) => i !== s).map((x) => x.name), r, n), why: `${GRAHAS[g].name} rules both ${RASHIS[s].name} and ${RASHIS[t].name}.` }; },
  lordExalt: (s, r, n = 4) => { const g = RASHIS[s].lord, t = GRAHAS[g].exalt; return { q: 'Where is my lord exalted?', a: RASHIS[t].name, o: opts(RASHIS[t].name, RASHIS.map((x) => x.name), r, n), why: `${RASHIS[s].name} belongs to ${GRAHAS[g].name}, who is exalted in ${RASHIS[t].name}. ${GRAHAS[g].exWhy}` }; },
  debil: (s, r, n = 4) => { const g = SEVEN.find((k) => GRAHAS[k].debil === s); return g ? { q: 'Which graha is debilitated in me?', a: GRAHAS[g].name, o: opts(GRAHAS[g].name, SEVEN.map((k) => GRAHAS[k].name), r, n), why: GRAHAS[g].deWhy } : null; },
  feel: (s, r, n = 4) => { const all = SEVEN.filter((k) => !(k === 'mercury' && s === 5)), g = all[Math.floor(r() * all.length)], a = DIGNITY[dignity(g, s)].label, l = RASHIS[s].lord; return { q: `${GRAHAS[g].name} comes to stay with me. What is its dignity here?`, a, o: opts(a, Object.values(DIGNITY).map((d) => d.label), r, n), why: `${GRAHAS[g].name} in ${RASHIS[s].name}: ${a.toLowerCase()}.${l === g ? '' : ` ${RASHIS[s].name} belongs to ${GRAHAS[l].name}.`}` }; },
  gaze: (s, r, n = 4) => { const [g, k] = [['mars', 4], ['mars', 8], ['jupiter', 5], ['jupiter', 9], ['saturn', 3], ['saturn', 10]][Math.floor(r() * 6)], t = mod12(s - k + 1); return { q: `${GRAHAS[g].name}'s ${ord(k)} drishti falls on me. Where is ${GRAHAS[g].name} standing?`, a: RASHIS[t].name, o: opts(RASHIS[t].name, [...new Set([RASHIS[signAt(s, k)].name, ...near(t, s)])], r, n), why: `Count backwards. From ${RASHIS[t].name}, ${RASHIS[s].name} is the ${ord(k)}.` }; },
  // A sign holds 9 quarters and a nakshatra 4, so whole numbers show which lie fully inside.
  star: (s, r, n = 4) => { const inside = NAKSHATRAS.filter((_, i) => i * 4 >= s * 9 && i * 4 + 4 <= s * 9 + 9), out = NAKSHATRAS.filter((_, i) => i * 4 + 4 <= s * 9 || i * 4 >= s * 9 + 9), a = inside[Math.floor(r() * inside.length)].name; return { q: 'Which nakshatra lies entirely inside me?', a, o: opts(a, out.map((x) => x.name), r, n), why: `${a} is within ${RASHIS[s].name}. Two and a quarter nakshatras fit in each rashi.` }; },
};
/** Wrong answers one or two signs away, so a miscount always looks believable. */
const near = (t, self) => [1, -1, 2, -2, 3, -3].map((d) => mod12(t + d)).filter((x) => x !== self).map((x) => RASHIS[x].name);
/** Riddles get harder as chapters pass, and with the difficulty level. */
export function riddleKinds(chapter, level = 'medium') {
  if (level === 'expert') return ['feel', 'gaze', 'star', 'lordExalt', 'nth', 'debil', 'exalts', 'lordOther'];
  if (level === 'hard') return ['mode', 'lord', 'opposite', 'nth', 'lordOther', ...(chapter >= 2 ? ['lordExalt', 'exalts', 'debil'] : []), ...(chapter >= 3 ? ['feel'] : [])];
  const c = level === 'easy' ? chapter - 2 : chapter;
  return ['element', 'shape', 'western', ...(c >= 1 ? ['mode', 'number'] : []), ...(c >= 2 ? ['lord', 'lord'] : []), ...(c >= 3 ? ['exalts', 'exalts'] : [])];
}
export function makeRiddles(sign, chapter, n, rnd = Math.random, level = 'medium') {
  const kinds = riddleKinds(chapter, level), size = { easy: 3, expert: 6 }[level] || 4;
  const out = [], used = new Set();
  for (const k of shuffle(kinds, rnd)) {
    if (used.has(k) || out.length >= n) continue;
    const q = RIDDLES[k](sign, rnd, size); if (!q) continue;
    used.add(k); out.push({ kind: k, ...q });
  }
  return out;
}
