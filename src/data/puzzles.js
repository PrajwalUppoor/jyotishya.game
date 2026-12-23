// Rated chart puzzles. Every puzzle builds a possible chart and works its answer out from the rules below.
// Rules: ICAS Predictive Astrology notes, chapters on yogas and functional nature, except where src says otherwise.
import { RASHIS, GRAHAS, SEVEN, BHAVAS, mod12, countFrom, signAt, dignity, ord } from './jyotish.js';
import { nature, looks, houseOf, lordOf, G, S, list } from './concepts.js';
import { MIXED } from './mixed.js';
export { nature, looks, houseOf };

export const THEMES = { yogas: 'Sun and Moon yogas', great: 'Mahapurusha yogas', cancel: 'Cancellations', lords: 'Lords and Lagnas', detective: 'Detective work', place: 'Place the graha', chains: 'Follow the chain', truth: 'True or false', houses: 'Bhavas and signs', stars: 'Nakshatras and avasthas' };
const NODES = ['rahu', 'ketu'], ALL = [...SEVEN, ...NODES], KENDRA = [1, 4, 7, 10], SIGNS = [...Array(12).keys()];
export const BENEFIC = ['jupiter', 'moon', 'venus', 'mercury'], MALEFIC = ['sun', 'mars', 'saturn', 'rahu', 'ketu'];
const pick = (r, a) => a[Math.floor(r() * a.length)];
const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** A possible chart. `force` limits a graha (or lagna) to some signs. Null if Budha or Shukra cannot reach theirs. */
export function chartWith(r, force = {}) {
  const lon = {}, at = (g) => (force[g] ? pick(r, force[g]) * 30 + r() * 30 : r() * 360); lon.sun = at('sun');
  lon.mercury = lon.sun + (r() * 2 - 1) * 27; lon.venus = lon.sun + (r() * 2 - 1) * 46; for (const g of ['moon', 'mars', 'jupiter', 'saturn', 'rahu']) lon[g] = at(g); lon.ketu = lon.rahu + 180;
  const pos = {}; for (const g of ALL) pos[g] = mod12(Math.floor(lon[g] / 30));
  for (const g of ['mercury', 'venus', 'ketu']) if (force[g] && !force[g].includes(pos[g])) return null;
  return { lagna: force.lagna ? pick(r, force.lagna) : Math.floor(r() * 12), pos };
}
const join = (c, a, b) => c.pos[a] === c.pos[b], sixEight = (c, a, b) => [6, 8].includes(countFrom(c.pos[a], c.pos[b]));
const inSign = (c, s, set) => set.filter((g) => c.pos[g] === s);
const hemmed = (c, s, set) => inSign(c, mod12(s - 1), set).length > 0 && inSign(c, mod12(s + 1), set).length > 0;
const near = (r, h) => shuffle(r, [h, ...shuffle(r, [-2, -1, 1, 2, 3].map((d) => mod12(h - 1 + d) + 1)).slice(0, 3)]).map(ord);

// ---------- Moon and Sun ----------
export const moonSides = (c) => { const five = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'], a = inSign(c, mod12(c.pos.moon + 1), five), b = inSign(c, mod12(c.pos.moon - 1), five); return { after: a, before: b, name: a.length && b.length ? 'Durdhara' : a.length ? 'Sunapha' : b.length ? 'Anapha' : 'Kemadruma' }; };
const sidesHave = (c, g, set) => set.some((x) => [1, 11].includes(mod12(c.pos[x] - c.pos[g])));
function moonNeighbours(r) {
  const want = pick(r, ['Sunapha', 'Anapha', 'Durdhara', 'Kemadruma']), c = chartWith(r), m = c.pos.moon, y = moonSides(c); if (y.name !== want || sidesHave(c, 'moon', NODES) || (want === 'Kemadruma' && sidesHave(c, 'moon', ['sun']))) return null;
  const sun = sidesHave(c, 'moon', ['sun']);
  return { chart: c, steps: [{ ask: 'Look at the signs on either side of Chandra. Which yoga is formed?', o: shuffle(r, ['Sunapha', 'Anapha', 'Durdhara', 'Kemadruma']), a: want, hint: 'A graha in the 2nd from Chandra gives one yoga, the 12th another, both sides a third. Surya does not count.' }],
    why: `Chandra is in ${S(m)}. The 2nd from it, ${S(mod12(m + 1))}, holds ${list(y.after.map(G)) || 'no graha that counts'}. The 12th, ${S(mod12(m - 1))}, holds ${list(y.before.map(G)) || 'no graha that counts'}. That is ${want}.${sun ? ' Surya is next door too, but he never counts for this.' : ''}` };
}
const SOLAR = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];
export const sunSides = (c) => { const a = inSign(c, mod12(c.pos.sun + 1), SOLAR), b = inSign(c, mod12(c.pos.sun - 1), SOLAR); return { after: a, before: b, name: a.length && b.length ? 'Ubhayachari' : a.length ? 'Vesi' : b.length ? 'Vosi' : 'None of these' }; };
function sunNeighbours(r) {
  const want = pick(r, ['Vesi', 'Vosi', 'Ubhayachari', 'None of these']), c = chartWith(r), y = sunSides(c); if (y.name !== want || y.before.some((g) => !BENEFIC.includes(g))) return null; const decoy = sidesHave(c, 'sun', ['moon', ...NODES]);
  return { chart: c, steps: [{ ask: 'Look at the signs on either side of Surya. Which yoga is formed?', o: ['Vesi', 'Vosi', 'Ubhayachari', 'None of these'], a: want, hint: 'Vesi needs a graha in the 2nd from Surya, Vosi in the 12th, Ubhayachari both. Chandra, Rahu and Ketu do not count.' }],
    why: `Surya is in ${S(c.pos.sun)}. The 2nd from him holds ${list(y.after.map(G)) || 'no graha that counts'}, and the 12th holds ${list(y.before.map(G)) || 'no graha that counts'}.${decoy ? ' Chandra, Rahu and Ketu were a distraction. They never count here.' : ''}` };
}
function moonGuru(r) {
  const want = pick(r, ['Gajakesari', 'Sakata', 'Neither one']), c = chartWith(r), n = countFrom(c.pos.jupiter, c.pos.moon), is = KENDRA.includes(n) ? 'Gajakesari' : [2, 6, 8, 12].includes(n) ? 'Sakata' : 'Neither one'; if (is !== want) return null; const back = countFrom(c.pos.moon, c.pos.jupiter);
  return { chart: c, steps: [{ ask: 'Judge only by position. What do Guru and Chandra form together?', o: ['Gajakesari', 'Sakata', 'Neither one'], a: want, hint: 'Count from Guru to Chandra, then back again. Kendras make one yoga. A 6th, 8th or 12th either way makes the other.' }],
    why: `Chandra is the ${ord(n)} from Guru, and Guru is the ${ord(back)} from Chandra. ${want === 'Gajakesari' ? 'They are in kendra from each other: Gajakesari, the elephant and the lion.' : want === 'Sakata' ? 'A 6th, 8th or 12th between them makes Sakata, the cart wheel that goes up and down.' : 'That is neither a kendra nor a 6th, 8th or 12th.'}` };
}

// ---------- Mahapurusha ----------
export const GREAT = { mars: 'Ruchaka', mercury: 'Bhadra', jupiter: 'Hamsa', venus: 'Malavya', saturn: 'Sasa' };
const strong = (g, s) => GRAHAS[g].own.includes(s) || GRAHAS[g].exalt === s;
export const isGreat = (c, g) => strong(g, c.pos[g]) && KENDRA.includes(houseOf(c, g));
const seats = (g) => [...new Set([...GRAHAS[g].own, GRAHAS[g].exalt])];
function findGreat(r, decoys) {
  const five = Object.keys(GREAT), g = pick(r, five), c = chartWith(r, { [g]: seats(g) }); if (!c) return null; const f = five.filter((x) => isGreat(c, x)), d = five.filter((x) => strong(x, c.pos[x]) && !f.includes(x)); if (f.length !== 1 || (decoys ? d.length < 1 : d.length > 0)) return null; const w = f[0];
  return { chart: c, steps: [{ ask: 'One graha here forms a Mahapurusha yoga. Touch it.', ok: [c.pos[w]], hint: 'It must be in its own or exaltation sign, and that sign must be a kendra from the Lagna. Surya and Chandra cannot form one.' }, { ask: `What is ${G(w)}'s Mahapurusha yoga called?`, o: shuffle(r, [GREAT[w], ...shuffle(r, five.filter((x) => x !== w)).slice(0, 3).map((x) => GREAT[x])]), a: GREAT[w], hint: 'Ruchaka, Bhadra, Hamsa, Malavya, Sasa follow the weekdays: Tuesday to Saturday.' }],
    why: `${G(w)} is in ${S(c.pos[w])}, ${dignity(w, c.pos[w]) === 'exalted' ? 'where it is exalted' : 'its own sign'}, and that is the ${ord(houseOf(c, w))} bhava, a kendra. This is ${GREAT[w]}.${d.length ? ` ${list(d.map(G))} ${d.length > 1 ? 'are' : 'is'} strong too, but not in a kendra.` : ''}` };
}
const FLAWS = {
  mars: [['Mangala joins Shani or aspects him', (c) => join(c, 'mars', 'saturn') || looks(c, 'mars', c.pos.saturn)], ['Chandra and Mangala are 6th and 8th from each other', (c) => sixEight(c, 'moon', 'mars')], ['Budha and Mangala are 6th and 8th from each other', (c) => sixEight(c, 'mercury', 'mars')], ['Rahu or Ketu sits with Mangala', (c) => NODES.some((n) => join(c, n, 'mars'))]],
  mercury: [['Guru joins Budha or aspects him', (c) => join(c, 'jupiter', 'mercury') || looks(c, 'jupiter', c.pos.mercury)], ['Chandra and Budha are 6th and 8th from each other', (c) => sixEight(c, 'moon', 'mercury')], ['Rahu or Ketu sits with Budha', (c) => NODES.some((n) => join(c, n, 'mercury'))]],
  jupiter: [['Mangala joins Chandra or aspects her', (c) => join(c, 'mars', 'moon') || looks(c, 'mars', c.pos.moon)], ['Chandra and Guru are 6th and 8th from each other', (c) => sixEight(c, 'moon', 'jupiter')], ['Mangala, Budha, Shukra or a node sits with Guru', (c) => ['mars', 'mercury', 'venus', ...NODES].some((x) => join(c, x, 'jupiter'))]],
  venus: [['Shani aspects Guru', (c) => looks(c, 'saturn', c.pos.jupiter)], ['Mangala, Rahu or Ketu sits with Shukra', (c) => ['mars', ...NODES].some((x) => join(c, x, 'venus'))], ['Mangala, forming Ruchaka, aspects Shukra', (c) => isGreat(c, 'mars') && looks(c, 'mars', c.pos.venus)], ['Shani, forming Sasa, sits with Shukra', (c) => isGreat(c, 'saturn') && join(c, 'saturn', 'venus')]],
  saturn: [['Shani is with Surya or directly opposite him', (c) => join(c, 'saturn', 'sun') || looks(c, 'saturn', c.pos.sun) && looks(c, 'sun', c.pos.saturn)], ['The lord of the 5th sits with Shani', (c) => join(c, lordOf(signAt(c.lagna, 5)), 'saturn')], ['Rahu or Ketu sits with Shani', (c) => NODES.some((n) => join(c, n, 'saturn')), 1]],
};
const HEM = (g) => [`Malefics hem ${G(g)} on both sides (papa kartari)`, (c) => hemmed(c, c.pos[g], MALEFIC)];
/** What weakens this graha's yoga. The third entry marks a decoy that must always be false. */
export const flawsOf = (g) => [...FLAWS[g], ...(['mars', 'mercury', 'jupiter'].includes(g) ? [HEM(g)] : [[...HEM(g), 1]])];
const murky = (c, g) => (g !== 'saturn' && join(c, 'sun', g)) || (g === 'mars' && looks(c, 'saturn', c.pos.mars)) || (g === 'venus' && join(c, 'saturn', 'jupiter')) || (g === 'saturn' && (lordOf(signAt(c.lagna, 5)) === 'saturn' || join(c, 'moon', 'saturn') || (c.pos.saturn === 6 && c.pos.venus === 11) || (looks(c, 'saturn', c.pos.sun) && !looks(c, 'sun', c.pos.saturn))));
const CLEAN = 'Nothing. It stands clean.', CARE = 'Use full drishti only. Take every graha as direct and not combust.';
function brokenGreat(r) {
  const g = pick(r, Object.keys(GREAT)), s = pick(r, seats(g)), c = chartWith(r, { [g]: [s], lagna: KENDRA.map((k) => mod12(s - k + 1)) }); if (!c || murky(c, g)) return null; const all = flawsOf(g), hit = all.filter(([, f]) => f(c)); if (hit.length > 1 || hit[0]?.[2]) return null; if (!hit.length && r() > 0.2) return null;
  const a = hit.length ? hit[0][0] : CLEAN, o = shuffle(r, all.filter((x) => x !== hit[0]).map((x) => x[0])).slice(0, hit.length ? 2 : 3);
  return { chart: c, note: CARE, steps: [{ ask: `${G(g)} forms ${GREAT[g]} yoga here. What weakens or cancels it?`, o: [...shuffle(r, hit.length ? [a, ...o] : o), CLEAN], a, hint: 'Check each statement against the chart. At most one of them is true.' }],
    why: hit.length ? `${a}. Here ${list((a.startsWith('Malefics') ? MALEFIC.filter((x) => [1, 11].includes(mod12(c.pos[x] - c.pos[g]))) : [...ALL.filter((x) => a.includes(G(x))), ...(a.startsWith('The lord') ? [lordOf(signAt(c.lagna, 5))] : [])]).map((x) => `${G(x)} is in ${S(c.pos[x])}`))}. ${GREAT[g]} loses much of its strength when that happens. The other statements are not true in this chart.` : `None of the listed faults is present, so ${GREAT[g]} keeps its full strength.` };
}

// ---------- cancellations ----------
export function kemadruma(c) { // which signs hold something that cancels it
  const ok = new Set(); for (const g of ALL) if (g !== 'moon' && (KENDRA.includes(houseOf(c, g)) || KENDRA.includes(countFrom(c.pos.moon, c.pos[g])))) ok.add(c.pos[g]); if (looks(c, 'jupiter', c.lagna)) ok.add(c.pos.jupiter); return [...ok];
}
function kemadrumaCancel(r) {
  const yes = r() < 0.3, m = Math.floor(r() * 12), sides = [mod12(m - 1), mod12(m + 1)]; let force = { moon: [m] };
  if (!yes) { const l = pick(r, SIGNS.filter((s) => !KENDRA.includes(countFrom(m, s)))), free = SIGNS.filter((s) => !sides.includes(s) && !KENDRA.includes(countFrom(m, s)) && !KENDRA.includes(countFrom(l, s))); force = { moon: [m], lagna: [l], ...Object.fromEntries(ALL.filter((g) => g !== 'moon').map((g) => [g, free])) }; }
  const c = chartWith(r, force); if (!c || ALL.some((g) => sides.includes(c.pos[g]))) return null; const ok = kemadruma(c);
  if (yes ? !SEVEN.some((g) => !['moon', 'sun'].includes(g) && (KENDRA.includes(houseOf(c, g)) || KENDRA.includes(countFrom(m, c.pos[g])))) || ok.length > 4 : ok.length) return null;
  const Y = 'Cancelled', N = 'It stands';
  return { chart: c, steps: [{ ask: 'Both sides of Chandra are empty: Kemadruma, a favourite of people who sell fear. Does it stand, or is it cancelled?', o: [N, Y], a: yes ? Y : N, hint: 'A graha in a kendra from the Lagna or from Chandra cancels it. So does a strong Guru aspecting the Lagna.' }, ...(yes ? [{ ask: 'Touch a graha that cancels it.', ok, hint: 'Count 1, 4, 7 and 10 from the Lagna, then again from Chandra.' }] : [])],
    why: yes ? `${list(ALL.filter((g) => g !== 'moon' && ok.includes(c.pos[g])).map((g) => `${G(g)} in ${S(c.pos[g])}`))} ${ok.length > 1 ? 'help' : 'helps'} to cancel it. Most Kemadruma charts are rescued this way.` : 'No graha is in a kendra from the Lagna or from Chandra, and Guru does not aspect the Lagna. This is rare. It describes a lonely stretch to be cared for, not a doom.' };
}
export function neecha(c, g) {
  const s = c.pos[g], D = lordOf(s), E = lordOf(GRAHAS[g].exalt), X = SEVEN.find((x) => GRAHAS[x].exalt === s), kl = (p) => KENDRA.includes(houseOf(c, p)), k = (p) => kl(p) || (p !== 'moon' && KENDRA.includes(countFrom(c.pos.moon, c.pos[p])));
  return { D, main: k(D), other: k(E) || (X && k(X)) || k(g) || [D, E, X].some((p) => p && p !== g && (join(c, p, g) || looks(c, p, s))) || KENDRA.includes(countFrom(c.pos[D], c.pos[E])) || GRAHAS[g].own.includes(c.pos[D]) };
}
function neechaBhanga(r) {
  const g = pick(r, SEVEN), c = chartWith(r, { [g]: [GRAHAS[g].debil] }); if (!c || SEVEN.filter((x) => GRAHAS[x].debil === c.pos[x]).length !== 1) return null; const yes = r() < 0.006, n = neecha(c, g); if (yes ? !n.main : n.main || n.other || n.D === 'moon') return null;
  return { chart: c, src: 'A widely taught classical rule. It is not in the ICAS notes, and teachers differ on the full list of conditions, so this chart was chosen so that the usual versions agree.', steps: [{ ask: 'One of the seven grahas is debilitated. Touch it.', ok: [c.pos[g]], hint: 'Debilitation is always the 7th sign from exaltation.' }, { ask: `${G(g)} has fallen in ${S(c.pos[g])}. Is the fall cancelled (neecha bhanga)?`, o: ['Yes, cancelled', 'No, it stands'], a: yes ? 'Yes, cancelled' : 'No, it stands', hint: 'Find the lord of the sign it fell in. Is that lord in a kendra from the Lagna or from Chandra?' }, ...(yes ? [{ ask: 'Touch the sign lord who comes to the rescue.', ok: [c.pos[n.D]], hint: `Who rules ${S(c.pos[g])}?` }] : [])],
    why: `${S(c.pos[g])} belongs to ${G(n.D)}, who sits in ${S(c.pos[n.D])}: the ${ord(houseOf(c, n.D))} from the Lagna${n.D === 'moon' ? '' : ` and the ${ord(countFrom(c.pos.moon, c.pos[n.D]))} from Chandra`}. ${yes ? 'That is a kendra, so the host lifts up the fallen guest.' : 'Neither is a kendra, and no other usual rescue applies.'}` };
}
function gajaFault(r) {
  const j = Math.floor(r() * 12), c = chartWith(r, { jupiter: [j], moon: KENDRA.map((k) => signAt(j, k)) }), p = (g) => join(c, g, 'jupiter'); if (MALEFIC.some(p) || !['moon', 'venus', 'mercury'].some((g) => p(g) || looks(c, g, j))) return null;
  const eyes = MALEFIC.filter((g) => looks(c, g, j)), f = [[`Guru is debilitated`, j === GRAHAS.jupiter.debil], ['Guru sits in the 6th bhava', houseOf(c, 'jupiter') === 6], ['A malefic aspects Guru', eyes.length > 0]], hit = f.filter((x) => x[1]); if (hit.length > 1 || (hit[0] === f[2] && r() > 0.25)) return null; const a = hit[0]?.[0] || CLEAN;
  return { chart: c, note: CARE, steps: [{ ask: 'Guru and Chandra are in kendra from each other: Gajakesari. What spoils it?', o: [...f.map((x) => x[0]), CLEAN], a, hint: 'Check where Guru is weakest, which bhava he is in, and whether Surya, Mangala, Shani, Rahu or Ketu can see him.' }],
    why: a === CLEAN ? 'Guru is not debilitated, not in the 6th, and no malefic sees him. A clean Gajakesari.' : hit[0] === f[2] ? `${list(eyes.map((g) => `${G(g)} from ${S(c.pos[g])}`))} ${eyes.length > 1 ? 'aspect' : 'aspects'} Guru in ${S(j)}.` : hit[0] === f[0] ? 'Guru is in Makara, his sign of debilitation.' : `Counting from ${S(c.lagna)}, ${S(j)} is the 6th bhava.` };
}

// ---------- lords ----------
const lordsAt = (c, hs) => [...new Set(hs.map((h) => lordOf(signAt(c.lagna, h))))], owns = (c, g) => GRAHAS[g].own.map((s) => countFrom(c.lagna, s)).sort((a, b) => a - b);
const VIP = { 6: 'Harsha', 8: 'Sarala', 12: 'Vimala' };
function vipreet(r) {
  const c = chartWith(r), v = lordsAt(c, [6, 8, 12]).filter((g) => VIP[houseOf(c, g)]); if (v.length !== 1) return null; const g = v[0], h = houseOf(c, g);
  return { chart: c, steps: [{ ask: 'A lord of the 6th, 8th or 12th sits in one of those same bhavas: Vipreet Raja yoga. Touch that lord.', ok: [c.pos[g]], hint: 'Find the 6th, 8th and 12th signs from the Lagna. Who rules them, and who has stayed inside them?' }, { ask: 'Which of the three is it?', o: ['Harsha', 'Sarala', 'Vimala'], a: VIP[h], hint: 'It is named by the bhava the lord sits in: 6th, 8th, 12th in that order.' }],
    why: `${G(g)} rules the ${list(owns(c, g).filter((x) => VIP[x]).map(ord))} and sits in the ${ord(h)}. Trouble turned against itself: ${VIP[h]} yoga.` };
}
const NATURES = ['Functional benefic', 'Functional malefic', 'Functional neutral', 'Yogakaraka'];
function functional(r) { const want = pick(r, NATURES), c = chartWith(r), g = pick(r, SEVEN), [a, why] = nature(c.lagna, g); return a !== want ? null : { chart: c, steps: [{ ask: `For ${S(c.lagna)} Lagna, how does ${G(g)} behave?`, o: NATURES, a, hint: `Find which bhavas ${G(g)} rules. Trikonas help, the 3rd, 6th and 11th harm, and kendras neutralise.` }], why }; }
function yogakaraka(r) { const l = pick(r, SIGNS.filter((s) => SEVEN.some((g) => nature(s, g)[0] === 'Yogakaraka'))), c = chartWith(r, { lagna: [l] }), g = SEVEN.find((x) => nature(l, x)[0] === 'Yogakaraka'); return { chart: c, steps: [{ ask: 'This Lagna has a yogakaraka. Touch the sign that graha is sitting in.', ok: [c.pos[g]], hint: 'One graha rules both a trikona (5 or 9) and a kendra (4, 7 or 10).' }], why: `${nature(l, g)[1]} It sits in ${S(c.pos[g])}.` }; }
function together(r) {
  const raja = r() < 0.6, [A, B] = raja ? [[5, 9], [1, 4, 7, 10]] : [[5, 9], [2, 11]], c = chartWith(r), a = lordsAt(c, A), b = lordsAt(c, B), ok = SIGNS.filter((s) => { const x = inSign(c, s, a), y = inSign(c, s, b); return x.some((p) => y.some((q) => p !== q)); }); if (ok.length !== 1) return null; const s = ok[0], who = SEVEN.filter((g) => c.pos[g] === s && (a.includes(g) || b.includes(g)));
  return { chart: c, steps: [{ ask: raja ? 'A trikona lord (5th or 9th) sits together with a kendra lord. Touch the sign where this raja yoga forms.' : 'A lord of the 2nd or 11th sits together with a lord of the 5th or 9th. Touch the sign where this dhana yoga forms.', ok, hint: 'Work out those lords first. Then look for two of them sharing a sign.' }], why: `In ${S(s)}: ${list(who.map((g) => `${G(g)} (lord of the ${list(owns(c, g).map(ord))})`))} sit together.` };
}
function exchange(r) {
  const c = chartWith(r), P = []; SEVEN.forEach((a, i) => SEVEN.slice(i + 1).forEach((b) => lordOf(c.pos[a]) === b && lordOf(c.pos[b]) === a && P.push([a, b]))); if (P.length !== 1) return null; const [a, b] = P[0];
  return { chart: c, steps: [{ ask: 'Two grahas have swapped homes, each sitting in a sign the other rules. Touch either one.', ok: [c.pos[a], c.pos[b]], hint: 'Take each graha in turn. Who owns the sign it is in, and where is that owner?' }], why: `${G(a)} is in ${S(c.pos[a])}, which ${G(b)} rules. ${G(b)} is in ${S(c.pos[b])}, which ${G(a)} rules. This is an exchange, or parivartana.` };
}

// ---------- detective ----------
function kartari(r) {
  const papa = r() < 0.5, set = papa ? MALEFIC : BENEFIC, anti = papa ? BENEFIC : MALEFIC, c = chartWith(r), all = SIGNS.filter((s) => hemmed(c, s, set)); if (all.length !== 1) return null; const s = all[0], a = mod12(s - 1), b = mod12(s + 1); if (inSign(c, a, anti).length || inSign(c, b, anti).length) return null; const h = countFrom(c.lagna, s);
  return { chart: c, steps: [{ ask: papa ? 'One sign is caught in the scissors, with malefics on both sides: papa kartari. Touch it.' : 'One sign is sheltered, with benefics on both sides: shubha kartari. Touch it.', ok: [s], hint: papa ? 'The malefics are Surya, Mangala, Shani, Rahu and Ketu.' : 'The benefics here are Guru, Chandra, Shukra and Budha.' }, { ask: 'Which bhava is it?', o: near(r, h), a: ord(h), hint: 'Count from the Lagna as 1, clockwise.' }],
    why: `${S(s)} has ${list(inSign(c, a, set).map(G))} behind it and ${list(inSign(c, b, set).map(G))} ahead. It is the ${ord(h)} bhava: ${BHAVAS[h - 1][1]}.` };
}
function lostLagna(r) { const c = chartWith(r), g = pick(r, ALL), h = 2 + Math.floor(r() * 11), l = mod12(c.pos[g] - h + 1); return { chart: { ...c, lagna: -1 }, steps: [{ ask: `The Lagna mark has been wiped away. One clue is left: ${G(g)} is in the ${ord(h)} bhava. Touch the Lagna.`, ok: [l], hint: 'Count backwards, anticlockwise. The sign the graha is in counts as the bhava number.' }], why: `From ${S(l)}, ${S(c.pos[g])} is the ${ord(h)}. So ${S(l)} was rising.` }; }
export const lagnasFor = (c, k, h) => SIGNS.filter((l) => countFrom(l, c.pos[lordOf(signAt(l, k))]) === h);
function lostLord(r, k) { const c = chartWith(r), h = 1 + Math.floor(r() * 12), n = k || 2 + Math.floor(r() * 11), ok = lagnasFor(c, n, h); if (ok.length !== 1) return null; const l = ok[0], g = lordOf(signAt(l, n)); return { chart: { ...c, lagna: -1 }, steps: [{ ask: `The Lagna mark is gone. All we know is that the lord of the ${ord(n)} bhava sits in the ${ord(h)}. Only one Lagna fits. Touch it.`, ok, hint: 'Try each sign as the Lagna, find that lord, and count. Eleven of them fail.' }], why: `With ${S(l)} rising, the ${ord(n)} is ${S(signAt(l, n))}, ruled by ${G(g)}, who sits in ${S(c.pos[g])}: the ${ord(h)}. No other Lagna works.` }; }

export const PUZZLES = [
  { id: 'moonGuru', theme: 'yogas', name: 'Gajakesari or Sakata', base: 700, make: moonGuru }, { id: 'moonSides', theme: 'yogas', name: "Chandra's neighbours", base: 800, make: moonNeighbours }, { id: 'sunSides', theme: 'yogas', name: "Surya's neighbours", base: 950, make: sunNeighbours },
  { id: 'great', theme: 'great', name: 'Mahapurusha yoga', base: 850, make: (r) => findGreat(r, false) }, { id: 'greatDecoy', theme: 'great', name: 'Mahapurusha with a decoy', base: 1150, make: (r) => findGreat(r, true) }, { id: 'broken', theme: 'cancel', name: 'Broken Mahapurusha', base: 1650, make: brokenGreat },
  { id: 'kemadruma', theme: 'cancel', name: 'Kemadruma bhanga', base: 1200, make: kemadrumaCancel }, { id: 'neecha', theme: 'cancel', name: 'Neecha bhanga', base: 1450, make: neechaBhanga }, { id: 'gaja', theme: 'cancel', name: 'Flawed Gajakesari', base: 1350, make: gajaFault },
  { id: 'exchange', theme: 'lords', name: 'Parivartana', base: 1050, make: exchange }, { id: 'yogakaraka', theme: 'lords', name: 'The yogakaraka', base: 1250, make: yogakaraka }, { id: 'vipreet', theme: 'lords', name: 'Vipreet Raja yoga', base: 1300, make: vipreet }, { id: 'together', theme: 'lords', name: 'Raja and dhana yogas', base: 1500, make: together }, { id: 'nature', theme: 'lords', name: 'Friend or foe by Lagna', base: 1550, make: functional },
  { id: 'lost', theme: 'detective', name: 'The missing Lagna', base: 750, make: lostLagna }, { id: 'kartari', theme: 'detective', name: 'Kartari yoga', base: 1100, make: kartari }, { id: 'lostLord', theme: 'detective', name: 'The missing Lagna, by its lord', base: 1750, make: (r) => lostLord(r, 1) }, { id: 'lostAny', theme: 'detective', name: 'Only one Lagna fits', base: 1950, make: (r) => lostLord(r, 0) }, ...MIXED,
];
export function buildPuzzle(id, r = Math.random, want = 1200) { const t = PUZZLES.find((p) => p.id === id); for (;;) { const p = t.make(r, want, chartWith); if (p) { const z = { id, theme: t.theme, name: t.name, rating: t.base, src: 'Rule from the ICAS notes.', ...p }; z.rating += Math.floor(r() * 80) - 40; return z; } } }
const gap = (p, want) => (p.span ? Math.max(p.span[0] - want, want - p.span[1], 0) : Math.abs(p.base - want));
/** Picks near the player's rating, but keeps things fresh: combined puzzles come up most, recent kinds and the last two themes sit out. Remembers what it gave. */
export function nextPuzzle(score, theme, r = Math.random) {
  const seen = (score.recent ??= []), want = Math.min(1850, Math.max(720, score.r - 150 + r() * 380)), all = PUZZLES.filter((p) => !theme || p.theme === theme), rest = Math.min(theme ? all.length - 1 : 9, seen.length), old = rest ? seen.slice(-rest) : [], themes = theme ? [] : seen.slice(-2).map((id) => PUZZLES.find((p) => p.id === id)?.theme);
  const pool = all.filter((p) => !old.includes(p.id) && !themes.includes(p.theme)), w = pool.map((p) => (p.span ? 1 : 0.4) * Math.exp(-((gap(p, want) / 330) ** 2)) + 1e-6); let x = r() * w.reduce((a, b) => a + b, 0), i = 0; while (i < pool.length - 1 && (x -= w[i]) > 0) i++;
  seen.push(pool[i].id); if (seen.length > 12) seen.splice(0, seen.length - 12); return buildPuzzle(pool[i].id, r, want);
}
export const START = { easy: 600, medium: 800, hard: 1100, expert: 1400 };
export const freshScore = (level) => ({ r: START[level] || 800, best: START[level] || 800, tried: 0, solved: 0, run: 0, bestRun: 0, th: {} });
/** Elo, like a chess puzzle rating. A hint halves the gain. Returns the change. */
export function scorePuzzle(p, puzzle, won, hinted) {
  const exp = 1 / (1 + 10 ** ((puzzle.rating - p.r) / 400)), K = p.tried < 15 ? 48 : 28; let d = Math.round(K * ((won ? 1 : 0) - exp)); if (won) d = Math.max(1, hinted ? Math.round(d / 2) : d); else d = Math.min(-1, d);
  const was = p.r; p.r = Math.max(100, p.r + d); p.best = Math.max(p.best, p.r); p.tried++; if (won) p.solved++; p.run = won ? p.run + 1 : 0; p.bestRun = Math.max(p.bestRun, p.run); const t = (p.th[puzzle.theme] ??= [0, 0]); t[1]++; if (won) t[0]++; return p.r - was;
}
