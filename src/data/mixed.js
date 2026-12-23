// Puzzles that combine concepts. Each asks for a harder mix as the wanted rating rises.
import { RASHIS, GRAHAS, SEVEN, NAKSHATRAS, mod12, countFrom, signAt, dignity, ord } from './jyotish.js';
import { lordOf, G, S, houseOf, looks, BHAVA_CLASS, BHAVA_HELP, TRAIT_HELP, signTraits, an, badhaka, natural, tempFriend, COMPOUND, compound, alertness, AGES, age, nakAt, nakName, nature, YOGAS, yogaFacts, list } from './concepts.js';

const pick = (r, a) => a[Math.floor(r() * a.length)], int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), SIGNS = [...Array(12).keys()], NINE = [...SEVEN, 'rahu', 'ketu'];
const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const tier = (want) => (want < 950 ? 0 : want < 1350 ? 1 : want < 1750 ? 2 : 3);
const LIVE = ['kendra', 'panaphara', 'apoklima', 'trikona', 'upachaya', 'dusthana', 'trishadaya'], lordAt = (c, h) => lordOf(signAt(c.lagna, h));
const FULL = 'Drishti means full drishti only.';
const NAT = { 'Functional benefic': 'a functional benefic', 'Functional malefic': 'a functional malefic', 'Functional neutral': 'functionally neutral', Yogakaraka: 'the yogakaraka' };

// ---------- Who am I? ----------
/** Every true thing graha g could say about itself in this chart, as [family, text, test, help]. */
export function selfClues(c, g) {
  const s = c.pos[g], h = houseOf(c, g), out = [], add = (fam, t, f, help) => out.push({ fam, t, f, help });
  for (const k of LIVE) if (BHAVA_CLASS[k].includes(h)) add('bhava', `I sit in ${an(k)} bhava.`, (x) => BHAVA_CLASS[k].includes(houseOf(c, x)), BHAVA_HELP[k]);
  for (const [k, v] of Object.entries(signTraits(s))) add('sign', `I am in ${an(v)} sign.`, (x) => signTraits(c.pos[x])[k] === v, TRAIT_HELP[k]);
  for (const o of SEVEN) if (o !== g) {
    const tf = tempFriend(c, g, o); add('temp', `${G(o)} is my temporary ${tf ? 'friend' : 'enemy'}.`, (x) => x !== o && tempFriend(c, x, o) === tf, 'Temporary friends are in the 2nd, 3rd, 4th, 10th, 11th or 12th from a graha.');
    const n = natural(g, o); if (n) add('natural', `By nature I count ${G(o)} as ${n > 0 ? 'a friend' : 'an enemy'}.`, (x) => x !== o && natural(x, o) === n, 'Use the table of natural friendship.');
    if (looks(c, g, c.pos[o])) add('look', `My drishti falls on ${G(o)}.`, (x) => x !== o && looks(c, x, c.pos[o]), FULL); if (looks(c, o, s)) add('look', `${G(o)}'s drishti falls on me.`, (x) => x !== o && looks(c, o, c.pos[x]), FULL);
  }
  const al = alertness(g, s); add('avastha', `I am in ${al} avastha.`, (x) => alertness(x, c.pos[x]) === al, 'Own or exaltation sign: Jagrit. Friend or neutral: Swapna. Enemy or debilitation: Sushupti.');
  for (const o of GRAHAS[g].own) { const k = countFrom(c.lagna, o); add('lord', `I rule the ${ord(k)} bhava.`, (x) => lordAt(c, k) === x, 'Count the sign from the Lagna, then name its lord.'); }
  const nt = nature(c.lagna, g)[0]; add('nature', `For this Lagna I am ${NAT[nt]}.`, (x) => nature(c.lagna, x)[0] === nt, 'Trikona lords help. Lords of the 3rd, 6th and 11th harm. Kendras neutralise.'); return out;
}
function whoAmI(r, want, chart) {
  const t = tier(want), c = chart(r), g = pick(r, SEVEN), k = [2, 2, 3, 3][t], easy = ['bhava', 'sign', 'natural', 'look'], all = selfClues(c, g).filter((x) => x.fam !== 'lord' && (t > 0 || easy.includes(x.fam))), use = [];
  for (const x of shuffle(r, all)) { if (use.length < k && !use.some((u) => u.fam === x.fam)) use.push(x); } if (use.length < k) return null;
  const fit = (cs) => SEVEN.filter((x) => cs.every((q) => q.f(x))); if (fit(use).length !== 1 || use.some((u) => fit(use.filter((x) => x !== u)).length < 2)) return null;
  return { chart: c, rating: [820, 1150, 1500, 1800][t], note: 'Only the seven grahas, not Rahu or Ketu.', steps: [{ ask: `"${use.map((x) => x.t).join(' ')}" Who am I? Touch my sign.`, ok: [c.pos[g]], hint: [...new Set(use.map((x) => x.help))].join(' ') }], why: `It is ${G(g)}, in ${S(c.pos[g])}, the ${ord(houseOf(c, g))} bhava. No other graha fits every clue.` };
}

// ---------- Place the graha ----------
const MAHA = { mars: 'Ruchaka', jupiter: 'Hamsa', saturn: 'Sasa' };
function goals(c, g, r) {
  const s = (f) => ({ ...f }), o = pick(r, SEVEN.filter((x) => x !== g)), h = int(r, 1, 12), k = pick(r, LIVE), tr = pick(r, Object.entries(signTraits(int(r, 0, 11)))), me = (x) => x.pos[g];
  return [
    { fam: 'maha', t: `forms ${MAHA[g]} yoga`, f: (x) => YOGAS[MAHA[g]].is(x), help: YOGAS[MAHA[g]].how },
    { fam: 'seeG', t: `sees ${G(o)}`, f: (x) => looks(x, g, x.pos[o]), help: `${G(g)} looks at the ${list(GRAHAS[g].aspects.map(ord))}.` }, { fam: 'seeH', t: `sees the ${ord(h)} bhava`, f: (x) => looks(x, g, signAt(x.lagna, h)), help: `${G(g)} looks at the ${list(GRAHAS[g].aspects.map(ord))}.` },
    { fam: 'bhava', t: `sits in ${an(k)} bhava`, f: (x) => BHAVA_CLASS[k].includes(houseOf(x, g)), help: BHAVA_HELP[k] }, { fam: 'sign', t: `sits in ${an(tr[1])} sign`, f: (x) => signTraits(me(x))[tr[0]] === tr[1], help: TRAIT_HELP[tr[0]] },
    { fam: 'temp', t: `becomes a temporary friend of ${G(o)}`, f: (x) => tempFriend(x, g, o), help: 'Temporary friends: 2nd, 3rd, 4th, 10th, 11th and 12th.' }, { fam: 'awake', t: 'is in Jagrit avastha', f: (x) => alertness(g, me(x)) === 'Jagrit', help: 'Jagrit, awake: own or exaltation sign.' },
    ...(g === 'jupiter' ? [{ fam: 'moon', t: 'forms Gajakesari with Chandra', f: (x) => YOGAS.Gajakesari.is(x), help: YOGAS.Gajakesari.how }, { fam: 'moon', t: 'forms Amala yoga from the Lagna', f: (x) => houseOf(x, g) === 10, help: YOGAS.Amala.how }] : []),
    ...(g === 'mars' ? [{ fam: 'moon', t: 'joins Chandra or stands opposite her, forming Chandra Mangala', f: (x) => [1, 7].includes(countFrom(x.pos.moon, me(x))), help: YOGAS['Chandra Mangala'].how }] : []),
    { fam: 'moon', t: 'sits in the 2nd from Chandra', f: (x) => countFrom(x.pos.moon, me(x)) === 2, help: 'Count Chandra as 1.' },
  ].map(s);
}
function place(r, want, chart) {
  const t = tier(want), c = chart(r), g = pick(r, ['mars', 'jupiter', 'saturn']), k = t < 2 ? 2 : 3, use = []; for (const x of shuffle(r, goals(c, g, r))) if (use.length < k && !use.some((u) => u.fam === x.fam)) use.push(x);
  const fit = (cs) => SIGNS.filter((s) => { const x = { lagna: c.lagna, pos: { ...c.pos, [g]: s } }; return cs.every((q) => q.f(x)); }), ok = fit(use); if (!ok.length || ok.length > (t ? 1 : 2) || use.some((u) => fit(use.filter((x) => x !== u)).length <= ok.length)) return null;
  return { chart: { lagna: c.lagna, pos: { ...c.pos, [g]: -1 } }, rating: [880, 1220, 1560, 1860][t], note: FULL, steps: [{ ask: `${G(g)} has been lifted off the chart. Put it back so that it ${list(use.map((x) => x.t))}.`, ok, hint: use.map((x) => x.help).join(' ') }], why: `${list(ok.map((s) => `${S(s)}, the ${ord(countFrom(c.lagna, s))} bhava`))} ${ok.length > 1 ? 'both work' : 'is the only sign that works'}. ${use.map((x) => x.help).filter((x, i, a) => a.indexOf(x) === i).join(' ')}` };
}

// ---------- Follow the chain ----------
function chain(r, want, chart) {
  const t = tier(want), c = chart(r), starts = [[`the lord of the ${ord(int(r, 2, 12))} bhava`], ['the lord of the sign Chandra is in', lordOf(c.pos.moon)], ['the badhakesh, lord of the bhava of obstruction', lordAt(c, badhaka(c.lagna)), 'The badhaka bhava is the 11th for movable Lagnas, the 9th for fixed, the 7th for dual.']];
  const st = pick(r, t ? starts : starts.slice(0, 2)); if (st.length < 2) st.push(lordAt(c, parseInt(st[0].match(/\d+/)[0]))); const a = st[1], b = lordOf(c.pos[a]); if (a === b) return null; const d = lordOf(c.pos[b]);
  const n = pick(r, GRAHAS[b].aspects), ends = [[`its ${ord(n)} drishti falls`, signAt(c.pos[b], n), `Count from ${S(c.pos[b])} as 1.`], ['it is exalted', GRAHAS[b].exalt, 'Exaltation signs.'], ['it is debilitated', GRAHAS[b].debil, 'Debilitation is the 7th from exaltation.']], e = pick(r, ends);
  const why = `Start: ${G(a)}, in ${S(c.pos[a])}. Its host is ${G(b)}, in ${S(c.pos[b])}. `, h0 = st[2] || 'Name the sign first, then its lord, then find that graha in the chart.';
  if (t < 2) return { chart: c, rating: [780, 1080][t], steps: [{ ask: `Find ${st[0]}. Touch the sign that graha sits in.`, ok: [c.pos[a]], hint: h0 }, { ask: `That graha is a guest. Touch the sign where its host, the lord of ${S(c.pos[a])}, is sitting.`, ok: [c.pos[b]], hint: `Who rules ${S(c.pos[a])}?` }, ...(t ? [{ ask: `Last move. Touch the sign where ${e[0].replace('it is', `${G(b)} would be`).replace('its', `${G(b)}'s`)}.`, ok: [e[1]], hint: e[2] }] : [])], why: why + (t ? `The last sign is ${S(e[1])}.` : '') };
  if (t === 3 && d !== b) { const n2 = pick(r, GRAHAS[d].aspects), z = signAt(c.pos[d], n2); return { chart: c, rating: 1920, steps: [{ ask: `In one go: take ${st[0]}. Go to its host, then to the host of that host. Touch the sign where that last graha's ${ord(n2)} drishti falls.`, ok: [z], hint: `${h0} The host is the lord of the sign a graha sits in.` }], why: `${why}The host of that is ${G(d)}, in ${S(c.pos[d])}. Its ${ord(n2)} drishti falls on ${S(z)}.` }; }
  return { chart: c, rating: 1520, steps: [{ ask: `In one go: take ${st[0]}, then go to its host, the lord of the sign it sits in. Touch the sign where ${e[0].replace('its', "that host's").replace('it is', 'that host is')}.`, ok: [e[1]], hint: `${h0} ${e[2]}` }], why: `${why}The answer is ${S(e[1])}.` };
}

// ---------- Only one is true ----------
/** One random claim about the chart: text, whether it is true, and the fact behind it. */
export function claim(c, r, fam) {
  const g = pick(r, SEVEN), o = pick(r, SEVEN.filter((x) => x !== g)), h = int(r, 1, 12), s = c.pos[g], at = `${G(g)} is in the ${ord(houseOf(c, g))}`;
  if (fam === 'bhava') { const k = pick(r, LIVE); return [`${G(g)} sits in ${an(k)} bhava`, BHAVA_CLASS[k].includes(houseOf(c, g)), `${at}. ${BHAVA_HELP[k]}`]; }
  if (fam === 'sign') { const [k, v] = pick(r, Object.entries(signTraits(int(r, 0, 11)))); return [`${G(g)} is in ${an(v)} sign`, signTraits(s)[k] === v, `${S(s)} is ${signTraits(s)[k]}.`]; }
  if (fam === 'temp') { const f = r() < 0.5; return [`${G(o)} is ${G(g)}'s temporary ${f ? 'friend' : 'enemy'}`, tempFriend(c, g, o) === f, `${G(o)} is the ${ord(countFrom(s, c.pos[o]))} from ${G(g)}.`]; }
  if (fam === 'compound') { const w = pick(r, COMPOUND), v = compound(c, g, o); return [`${G(g)} sees ${G(o)} as ${an(w)}, natural and temporary combined`, v === w, `Combined, ${G(o)} is ${an(v)} for ${G(g)}.`]; }
  if (fam === 'look') { const y = looks(c, g, signAt(c.lagna, h)); return [`${G(g)} sees the ${ord(h)} bhava`, y, `From the ${ord(houseOf(c, g))}, ${G(g)} sees the ${list(GRAHAS[g].aspects.map((a) => mod12(houseOf(c, g) + a - 2) + 1).sort((x, y2) => x - y2).map(ord))}.`]; }
  if (fam === 'lord') { const l = lordAt(c, h), k = pick(r, LIVE); return [`The lord of the ${ord(h)} sits in ${an(k)} bhava`, BHAVA_CLASS[k].includes(houseOf(c, l)), `The lord of the ${ord(h)} is ${G(l)}, in the ${ord(houseOf(c, l))}.`]; }
  if (fam === 'avastha') { const w = pick(r, ['Jagrit', 'Swapna', 'Sushupti']), v = alertness(g, s); return [`${G(g)} is in ${w} avastha`, v === w, `In ${S(s)}, ${G(g)} is ${v}.`]; }
  if (fam === 'nature') { const w = pick(r, Object.keys(NAT)), v = nature(c.lagna, g)[0]; return [`${G(g)} is ${NAT[w]} here`, v === w, `For ${S(c.lagna)} Lagna, ${G(g)} is ${NAT[v]}.`]; }
  if (fam === 'badhaka') { const b = lordAt(c, badhaka(c.lagna)); return [`${G(g)} is the badhakesh`, g === b, `The badhaka bhava is the ${ord(badhaka(c.lagna))}, ruled by ${G(b)}.`]; }
  if (fam === 'maraka') { const m = [...new Set([lordAt(c, 2), lordAt(c, 7)])]; return [`${G(g)} rules a maraka bhava`, m.includes(g), `The 2nd and 7th belong to ${list(m.map(G))}.`]; }
  const y = pick(r, Object.keys(YOGAS)), v = YOGAS[y].is(c); return v === null ? null : [`${y} yoga is formed`, v, `${y}: ${YOGAS[y].how} ${yogaFacts(c, y)}`];
}
const FAMS = [['bhava', 'sign', 'look', 'bhava', 'sign'], ['bhava', 'sign', 'look', 'temp', 'lord', 'yoga'], ['temp', 'lord', 'avastha', 'nature', 'yoga', 'look', 'badhaka', 'maraka'], ['compound', 'lord', 'nature', 'yoga', 'badhaka', 'avastha', 'temp', 'maraka']];
function oneTrue(r, want, chart) {
  const t = tier(want), c = chart(r), f = shuffle(r, [...new Set(FAMS[t])]), odd = r() < 0.65, fs = [...f, ...f].slice(0, 4), wants = shuffle(r, [odd, !odd, !odd, !odd]), qs = [];
  for (let i = 0; i < 4; i++) { let q, n = 0; do q = claim(c, r, fs[i]); while ((!q || q[1] !== wants[i] || qs.some((x) => x[0] === q[0])) && n++ < 60); if (!q || q[1] !== wants[i]) return null; qs.push(q); } if (new Set(qs.map((q) => q[0])).size < 4) return null; const a = qs.find((q) => q[1] === odd);
  return { chart: c, rating: [800, 1180, 1580, 1880][t], note: FULL, steps: [{ ask: odd ? 'Only one of these is true. Which?' : 'Three of these are true. Which one is false?', o: qs.map((q) => q[0]), a: a[0], hint: 'Test them one at a time and cross out as you go.' }], why: qs.map((q, i) => `${i + 1}. ${q[1] ? 'True' : 'False'}. ${q[2]}`).join('\n') };
}

// ---------- counting, odd one out ----------
function count(r, want, chart) {
  const t = tier(want), c = chart(r), k = pick(r, LIVE), [f, v] = pick(r, Object.entries(signTraits(int(r, 0, 11)))), two = t > 0, hit = NINE.filter((g) => BHAVA_CLASS[k].includes(houseOf(c, g)) && (!two || signTraits(c.pos[g])[f] === v)), n = hit.length; if (n < 1 || n > 6) return null; const lo = Math.max(0, n - int(r, 0, 3));
  return { chart: c, rating: two ? 1120 : 720, steps: [{ ask: `How many of the nine grahas sit in ${an(k)} bhava${two ? ` that is also ${an(v)} sign` : ''}?`, o: [0, 1, 2, 3].map((i) => String(lo + i)), a: String(n), hint: `${BHAVA_HELP[k]} ${two ? TRAIT_HELP[f] : ''}` }], why: `${BHAVA_HELP[k]} From ${S(c.lagna)}, that gives ${list(hit.map((g) => `${G(g)} (${ord(houseOf(c, g))}, ${S(c.pos[g])})`))}: ${n}.` };
}
function oddOne(r, want, chart) {
  const t = tier(want), c = chart(r), P = pick(r, SEVEN), k = pick(r, LIVE), [f, v] = pick(r, Object.entries(signTraits(int(r, 0, 11)))), nt = pick(r, ['Functional benefic', 'Functional malefic']);
  const [text, test, help] = pick(r, [[`sit in ${an(k)} bhava`, (g) => BHAVA_CLASS[k].includes(houseOf(c, g)), BHAVA_HELP[k]], [`are in ${an(v)} sign`, (g) => signTraits(c.pos[g])[f] === v, TRAIT_HELP[f]], ...(t ? [[`are temporary friends of ${G(P)}`, (g) => g !== P && tempFriend(c, P, g), 'Temporary friends: 2nd, 3rd, 4th, 10th, 11th and 12th.'], [`are ${nt.toLowerCase()}s for this Lagna`, (g) => nature(c.lagna, g)[0] === nt, 'Judge each by the bhavas it rules.'], ['are in the sign of a natural friend, or their own', (g) => c.pos[g] !== undefined && (lordOf(c.pos[g]) === g || natural(g, lordOf(c.pos[g])) > 0), 'Compare each graha with the lord of its sign.']] : [])]);
  const cand = SEVEN.filter((g) => !(text.includes('temporary') && g === P)), y = shuffle(r, cand.filter(test)), no = shuffle(r, cand.filter((g) => !test(g))); if (y.length < 3 || !no.length) return null;
  return { chart: c, rating: [760, 1240, 1400, 1450][t], steps: [{ ask: `Three of these ${text}. Which one does not?`.replace('which one does not', 'which').replace(/are(.*)Which one does not/, 'are$1Which one is not'), o: shuffle(r, [...y.slice(0, 3), no[0]]).map(G), a: G(no[0]), hint: help }], why: `${help} ${G(no[0])} is in ${S(c.pos[no[0]])}, the ${ord(houseOf(c, no[0]))}, and is the odd one out.` };
}

// ---------- which yoga is here ----------
function spotYoga(r, want, chart) {
  const t = tier(want), names = Object.keys(YOGAS), y = pick(r, names), flip = t > 1 && r() < 0.5; let f = {};
  if (y === 'Jaya' && !flip) { const l = int(r, 0, 11), a = lordOf(signAt(l, 6)), b = lordOf(signAt(l, 10)); if (a === b) return null; f = { lagna: [l], [a]: [GRAHAS[a].debil], [b]: [GRAHAS[b].exalt] }; }
  const c = chart(r, f); if (!c || YOGAS[y].is(c) !== !flip) return null; const rest = shuffle(r, names.filter((n) => n !== y && YOGAS[n].is(c) === flip)).slice(0, 3); if (rest.length < 3) return null;
  return { chart: c, rating: [900, 1200, 1480, 1700][t] + (flip ? 60 : 0), note: 'Judge by position only.', steps: [{ ask: flip ? 'Three of these yogas are in this chart. Which one is missing?' : 'Exactly one of these yogas is in this chart. Which?', o: shuffle(r, [y, ...rest]), a: y, hint: `Definitions: ${shuffle(r, [y, ...rest]).slice(0, 2).map((n) => `${n}: ${YOGAS[n].how}`).join(' ')}` }], why: `${y}: ${YOGAS[y].how} ${yogaFacts(c, y)} ${flip ? 'So it is missing, and the others are all formed.' : 'The other three do not form.'}` };
}
function mahabhagya(r, want, chart) {
  const boy = r() < 0.5, day = r() < 0.5, c = chart(r), odd = (s) => s % 2 === 0, bad = [['Lagna', c.lagna], ['Surya', c.pos.sun], ['Chandra', c.pos.moon]].filter(([, s]) => odd(s) !== boy).map((x) => x[0]), late = boy !== day; if (bad.length + (late ? 1 : 0) > 1 || (houseOf(c, 'sun') >= 7) !== day || [1, 7].includes(houseOf(c, 'sun'))) return null; const a = late ? 'No: wrong time of day' : bad.length ? `No: ${bad[0]} spoils it` : 'Yes, it is complete';
  return { chart: c, rating: 1280, steps: [{ ask: `A ${boy ? 'boy' : 'girl'} is born by ${day ? 'day' : 'night'} with this chart. Is Mahabhagya yoga formed?`, o: ['Yes, it is complete', 'No: wrong time of day', 'No: Lagna spoils it', 'No: Surya spoils it', 'No: Chandra spoils it'], a, hint: 'For a boy: day birth, with Lagna, Surya and Chandra all in odd signs. For a girl: night birth, with all three in even signs.' }], why: `The notes ask for ${boy ? 'day birth and odd signs for a boy' : 'night birth and even signs for a girl'}. Lagna ${S(c.lagna)}, Surya ${S(c.pos.sun)}, Chandra ${S(c.pos.moon)}. ${a}.` };
}

// ---------- bhavat bhavam ----------
const KIN = [['mother', 4], ['spouse', 7], ['child', 5], ['younger sibling', 3], ['elder sibling', 11]], THING = [['wealth', 2], ['work', 10], ['illness and debts', 6], ['gains', 11], ['longevity', 8], ['travels and courage', 3]], from = (a, b) => ((a + b - 2) % 12) + 1;
function bhavat(r, want, chart) {
  const t = tier(want), c = chart(r), k = shuffle(r, KIN), th = pick(r, THING), loss = t > 0 && r() < 0.5; let h = k[0][1], txt = k[0][0], steps = [`${k[0][0]}: the ${ord(h)}`]; if (t > 1) { h = from(h, k[1][1]); txt += `'s ${k[1][0]}`; steps.push(`${k[1][0]}: the ${ord(k[1][1])} from there, the ${ord(h)}`); } h = from(h, th[1]); steps.push(`${th[0]}: the ${ord(th[1])} from there, the ${ord(h)}`); if (loss) { h = from(h, 12); steps.push(`loss: the 12th from there, the ${ord(h)}`); }
  const ok = [signAt(c.lagna, h)], l = lordOf(ok[0]), more = t > 0 && r() < 0.6;
  return { chart: c, rating: [840, 1160, 1500, 1720][t] + (more ? 60 : 0), steps: [{ ask: `By bhavat bhavam, which bhava shows ${loss ? 'loss of ' : ''}your ${txt}'s ${th[0]}? Touch it.`, ok, hint: `Start with the bhava of the ${k[0][0]}, then count onwards from it as 1. ${loss ? 'Loss is always the 12th from the matter.' : ''}` }, ...(more ? [{ ask: 'Now touch the sign where the lord of that bhava is sitting.', ok: [c.pos[l]], hint: `Who rules ${S(ok[0])}?` }] : [])], why: `${steps.map((x) => x[0].toUpperCase() + x.slice(1)).join('. ')}. That is ${S(ok[0])}${more ? `, ruled by ${G(l)}, who sits in ${S(c.pos[l])}` : ''}.` };
}

// ---------- signs, friendship, avasthas ----------
function signRiddle(r, want, chart) {
  const t = tier(want), c = chart(r), s = int(r, 0, 11), h = countFrom(c.lagna, s), pool = [...shuffle(r, Object.entries(signTraits(s))).map(([k, v]) => ({ t: v, f: (x) => signTraits(x)[k] === v, help: TRAIT_HELP[k] })), ...(t ? shuffle(r, LIVE.filter((k) => BHAVA_CLASS[k].includes(h))).slice(0, 1).map((k) => ({ t: `${k} bhava`, b: 1, f: (x) => BHAVA_CLASS[k].includes(countFrom(c.lagna, x)), help: BHAVA_HELP[k] })) : [])], n = t < 2 ? 2 : 3, use = t ? [pool.at(-1), ...pool.slice(0, n - 1)] : pool.slice(0, n); if (t && !use[0].b) return null;
  const fit = (cs) => SIGNS.filter((x) => cs.every((q) => q.f(x))); if (fit(use).length !== 1 || use.some((u) => fit(use.filter((x) => x !== u)).length < 2)) return null; const w = use.filter((x) => !x.b).map((x) => x.t);
  return { chart: c, rating: [700, 1020, 1380, 1420][t], steps: [{ ask: `${use[0].b ? `From this Lagna, touch the ${use[0].t} that is` : 'Touch the one sign that is'} ${use[0].b ? list(w) : `both ${list(w)}`}.`, ok: [s], hint: use.map((x) => x.help).join(' ') }], why: `${S(s)}${use[0].b ? ` (the ${ord(h)} bhava)` : ''} is the only one. ${use.map((x) => x.help).join(' ')}` };
}
function friendship(r, want, chart) {
  const c = chart(r), [a, b] = shuffle(r, SEVEN), n = countFrom(c.pos[a], c.pos[b]), tf = tempFriend(c, a, b), nt = ['an enemy', 'neutral', 'a friend'][natural(a, b) + 1], v = compound(c, a, b), one = tier(want) > 2;
  return { chart: c, rating: one ? 1650 : 1260, steps: [...(one ? [] : [{ ask: `In this chart, is ${G(b)} a temporary friend or enemy of ${G(a)}?`, o: ['Temporary friend', 'Temporary enemy'], a: tf ? 'Temporary friend' : 'Temporary enemy', hint: 'Count from the first graha. 2, 3, 4, 10, 11, 12 are friends. The rest are enemies.' }]), { ask: `${one ? '' : 'Now add nature. '}What is ${G(b)} to ${G(a)} in the five-fold (compound) relationship?`, o: ['Intimate friend', 'Friend', 'Neutral', 'Enemy', 'Bitter enemy'], a: v[0].toUpperCase() + v.slice(1), hint: 'Friend twice is intimate. Friend and enemy cancel to neutral. Enemy twice is bitter.' }], why: `${G(b)} is the ${ord(n)} from ${G(a)}: temporary ${tf ? 'friend' : 'enemy'}. By nature ${G(a)} counts ${G(b)} as ${nt}. Together: ${v}.` };
}
function wakeUp(r, want, chart) {
  const c = chart(r), w = pick(r, ['Jagrit', 'Sushupti']), hit = SEVEN.filter((g) => alertness(g, c.pos[g]) === w); if (hit.length !== 1) return null; const g = hit[0], h = houseOf(c, g);
  return { chart: c, rating: w === 'Jagrit' ? 860 : 1140, steps: [{ ask: w === 'Jagrit' ? 'Only one of the seven grahas is wide awake, in Jagrit avastha. Touch it.' : 'Only one of the seven grahas is in deep sleep, Sushupti avastha. Touch it.', ok: [c.pos[g]], hint: w === 'Jagrit' ? 'Jagrit: own or exaltation sign.' : 'Sushupti: enemy sign or debilitation, by natural friendship.' }, { ask: `Which bhavas does ${G(g)} rule here?`, ...(() => { const own = (l) => list(GRAHAS[g].own.map((s) => countFrom(l, s)).sort((a, b) => a - b).map(ord)); return { o: shuffle(r, [...new Set([0, 1, 11, 2, 10].map((d) => own(mod12(c.lagna + d))))].slice(0, 4)), a: own(c.lagna) }; })(), hint: `${G(g)} rules ${list(GRAHAS[g].own.map(S))}. Count from the Lagna.` }], why: `${G(g)} in ${S(c.pos[g])} is ${dignity(g, c.pos[g]) === 'enemy' ? "in an enemy's sign" : dignity(g, c.pos[g]) === 'own' ? 'in its own sign' : dignity(g, c.pos[g])}, so it is ${w}. It sits in the ${ord(h)}.` };
}

// ---------- nakshatras and degrees ----------
const cleanDeg = (r) => { let d; do d = int(r, 1, 29); while (d % 10 === 0 || d % 6 === 0); return d; };
function janma(r, want, chart) {
  const t = tier(want), c = chart(r), d = cleanDeg(r), s = c.pos.moon, n = nakAt(s, d), l = NAKSHATRAS[n.i].lord, near = [n.i, n.i + 1, n.i - 1, n.i + 2].map((i) => (i + 27) % 27), same = [(n.i + 9) % 27, ...shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3).map((x) => (n.i + 9 + x) % 27)], z = pick(r, t < 1 ? ['lord'] : ['lord', 'pada', 'twin']);
  const q = { lord: { ask: `Now touch the sign where the Vimshottari lord of ${nakName(n.i)} is sitting.`, ok: [c.pos[l]], hint: 'From Ashwini the lords run: Ketu, Shukra, Surya, Chandra, Mangala, Rahu, Guru, Shani, Budha. Then again.' }, pada: { ask: 'Which pada is it?', o: ['1st', '2nd', '3rd', '4th'], a: ord(n.pada), hint: 'Each pada is 3 degrees 20 minutes, and a rashi holds nine of them.' }, twin: { ask: `Which nakshatra has the same lord as ${nakName(n.i)}?`, o: shuffle(r, same.map(nakName)), a: nakName(same[0]), hint: 'The nine lords repeat, so twins are nine nakshatras apart.' } }[z];
  return { chart: c, rating: { lord: 1000, pada: 1300, twin: 1360 }[z], steps: [{ ask: `Chandra is at ${d} degrees of ${S(s)}. What is the janma nakshatra?`, o: shuffle(r, near.map(nakName)), a: nakName(n.i), hint: 'Each nakshatra is 13 degrees 20 minutes. Mesha, Simha and Dhanus each begin a fresh one: Ashwini, Magha, Moola.' }, q], why: `${d} degrees of ${S(s)} is ${nakName(n.i)}, pada ${n.pada}. Its lord is ${G(l)}, in ${S(c.pos[l])}.` };
}
function gandanta(r, want, chart) {
  const c = chart(r), who = shuffle(r, ['moon', 'mars', 'jupiter', 'saturn']), wet = who.filter((g) => RASHIS[c.pos[g]].el === 'water'); if (wet.length !== 1 || who.some((x) => c.pos[x] === 8)) return null; const g = wet[0], e = c.pos[g];
  return { chart: c, rating: 1240, steps: [{ ask: `${list(who.map(G))} are each at the very last degree of their signs. Which one stands on a nakshatra gandanta?`, o: who.map(G), a: G(g), hint: 'At these points a rashi and a nakshatra end together, where water meets fire.' }, { ask: 'Which nakshatra ends there?', o: ['Ashlesha', 'Jyeshtha', 'Revati', 'Pushya'], a: { 3: 'Ashlesha', 7: 'Jyeshtha', 11: 'Revati' }[e], hint: 'They are the 9th, 18th and 27th nakshatras.' }], why: `${G(g)} is at the end of ${S(e)}, a watery sign, where a nakshatra ends too. The others are at the end of a sign but in the middle of a nakshatra.` };
}
function ages(r, want, chart) {
  const c = chart(r), g = pick(r, SEVEN), d = cleanDeg(r), s = c.pos[g], a = age(s, d); return { chart: c, rating: 1180, steps: [{ ask: `${G(g)} is at ${d} degrees of its sign. Which Baladi avastha is it in?`, o: AGES, a, hint: 'Six degrees each: Bala, Kumara, Yuva, Vriddha, Mrita in odd signs. In even signs the order is reversed.' }], why: `${S(s)} is an ${s % 2 ? 'even' : 'odd'} sign, so the five ages run ${s % 2 ? 'from Mrita down to Bala' : 'from Bala up to Mrita'}. At ${d} degrees that is ${a}.` };
}

export const MIXED = [
  { id: 'who', theme: 'detective', name: 'Who am I?', span: [800, 2200], make: whoAmI }, { id: 'place', theme: 'place', name: 'Place the graha', span: [850, 2200], make: place }, { id: 'chain', theme: 'chains', name: 'Follow the chain', span: [750, 2200], make: chain }, { id: 'truth', theme: 'truth', name: 'One of four', span: [750, 2200], make: oneTrue },
  { id: 'count', theme: 'houses', name: 'Count the grahas', span: [700, 1200], make: count }, { id: 'odd', theme: 'truth', name: 'Odd one out', span: [720, 1500], make: oddOne }, { id: 'spot', theme: 'yogas', name: 'Spot the yoga', span: [880, 1900], make: spotYoga }, { id: 'mahabhagya', theme: 'yogas', name: 'Mahabhagya', span: [1150, 1450], make: mahabhagya },
  { id: 'bhavat', theme: 'houses', name: 'Bhavat bhavam', span: [800, 1900], make: bhavat }, { id: 'sign', theme: 'houses', name: 'Classes of signs', span: [650, 1500], make: signRiddle }, { id: 'friends', theme: 'lords', name: 'Five-fold friendship', span: [1150, 1800], make: friendship }, { id: 'wake', theme: 'stars', name: 'Awake or asleep', span: [820, 1250], make: wakeUp },
  { id: 'janma', theme: 'stars', name: 'Janma nakshatra', span: [950, 1500], make: janma }, { id: 'gandanta', theme: 'stars', name: 'Gandanta', span: [1100, 1450], make: gandanta }, { id: 'ages', theme: 'stars', name: 'Baladi avastha', span: [1050, 1350], make: ages },
];
