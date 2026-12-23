// Turn-based battle rules. Pure logic: every action returns a list of events for the scene to play back.
import { RASHIS, GRAHAS, ELEMENTS, dignity, DIGNITY, elementMult } from '../data/jyotish.js';

export const SPIRITS = [
  ['Meshu', 'Mesharaj'], ['Nandu', 'Nandivar'], ['Mithi', 'Mithunara'], ['Karkat', 'Karkatesh'], ['Simhu', 'Simharaj'], ['Kanika', 'Kanyashri'],
  ['Tulika', 'Tuladhar'], ['Vrishi', 'Vrishchikan'], ['Dhanu', 'Dhanurveer'], ['Makko', 'Makarendra'], ['Kumbhu', 'Kumbharaj'], ['Meenu', 'Meenaraj'],
];
export const AWAKEN_LEVEL = 14;
export const MAX_TEJAS = 5;
const MODS = { chara: { hp: 0.95, atk: 1.05, def: 0.92, spd: 1.35 }, sthira: { hp: 1.15, atk: 1, def: 1.18, spd: 0.8 }, dvi: { hp: 1, atk: 1, def: 1, spd: 1.05 } };

export const SIGNATURES = {
  fire: { name: 'Tapas Blaze', power: 19, note: 'Big damage' }, earth: { name: 'Banyan Wall', power: 14, note: 'Damage, and raises your defence' },
  air: { name: 'Vayu Gust', power: 14, note: 'Damage, and blows away 1 tejas' }, water: { name: 'Ganga Tide', power: 14, note: 'Damage, and heals you a little' },
};
export const CHANNELS = {
  sun: { name: 'Royal Flare', cost: 3, power: 18, note: 'Damage, and raises your attack' },
  moon: { name: 'Moon Balm', cost: 2, power: 0, note: 'Heals you' },
  mars: { name: "Commander's Strike", cost: 3, power: 21, note: 'Heavy damage, often critical' },
  mercury: { name: 'Quicksilver', cost: 1, power: 6, note: 'Two quick hits' },
  jupiter: { name: "Guru's Grace", cost: 3, power: 0, note: 'A shield, and a little healing' },
  venus: { name: 'Garland', cost: 3, power: 13, note: 'Damage that heals you, and lowers their attack' },
  saturn: { name: 'Slow Return', cost: 2, power: 11, note: 'Stronger the more you were just hurt' },
  rahu: { name: 'Swallow Light', cost: 2, power: 15, note: 'Shadow damage, takes 1 tejas' },
  ketu: { name: 'Let Go', cost: 2, power: 13, note: 'Shadow damage, strips shields' },
};

export const displayName = (m) => SPIRITS[m.sign][m.level >= AWAKEN_LEVEL ? 1 : 0];
export function stats(sign, level) {
  const m = MODS[RASHIS[sign].mod];
  const up = level >= AWAKEN_LEVEL ? 1.08 : 1;
  return { hp: Math.round((22 + level * 4.4) * m.hp * up), atk: (10 + level * 2) * m.atk * up, def: (10 + level * 2) * m.def * up, spd: (10 + level) * m.spd };
}
export function makeSpirit(sign, level, boss = 0) { const m = { sign, level, xp: 0, hp: Math.round(stats(sign, level).hp * (boss || 1)) }; if (boss) m.boss = boss; return m; }
export const xpToNext = (l) => 11 + l * 9;
export const xpFrom = (foe, level, trainer) => Math.max(4, Math.round((8 + foe.level * 7) * (trainer ? 1.4 : 1) * Math.min(2.6, Math.max(0.35, (foe.level / level) ** 1.8))));
/** Adds XP. Returns the level-ups gained. */
export function gainXp(m, amount) {
  const ups = []; m.xp += amount;
  while (m.xp >= xpToNext(m.level) && m.level < 40) {
    m.xp -= xpToNext(m.level); const before = stats(m.sign, m.level).hp; const wasDown = m.hp <= 0;
    m.level++; if (!wasDown) m.hp += stats(m.sign, m.level).hp - before;
    ups.push({ level: m.level, awakened: m.level === AWAKEN_LEVEL });
  }
  return ups;
}

const fighter = (m) => ({ ref: m, sign: m.sign, el: RASHIS[m.sign].el, level: m.level, ...stats(m.sign, m.level), max: Math.round(stats(m.sign, m.level).hp * (m.boss || 1)), cur: m.hp, tejas: 2, atkUp: 1, defUp: 1, shield: 0, hurt: 0, guard: false });

export class Battle {
  /** foeGrahas: grahas the other side can channel. */
  constructor(party, foes, { rnd = Math.random, foeGrahas = [], skill = 0.5, foeScale = 0.85, riddles = 0 } = {}) {
    this.rnd = rnd; this.riddles = riddles; this.foeScale = foeScale; this.skill = skill; this.foeGrahas = foeGrahas;
    this.sides = { ally: party.map(fighter), foe: foes.map(fighter) };
    this.idx = { ally: this.sides.ally.findIndex((f) => f.cur > 0), foe: 0 };
  }
  get ally() { return this.sides.ally[this.idx.ally]; }
  get foe() { return this.sides.foe[this.idx.foe]; }
  active(side) { return this.sides[side][this.idx[side]]; }
  other(side) { return side === 'ally' ? 'foe' : 'ally'; }
  alive(side) { return this.sides[side].filter((f) => f.cur > 0).length; }
  get over() { return this.alive('foe') === 0 ? 'win' : this.alive('ally') === 0 ? 'lose' : null; }
  allyFirst(action) {
    if (action.type === 'swap' || action.type === 'item' || (action.type === 'channel' && action.graha === 'mercury')) return true;
    return this.ally.spd >= this.foe.spd;
  }
  canAct(side, a) {
    const f = this.active(side);
    if (a.type === 'signature') return f.tejas >= 2;
    if (a.type === 'channel') return f.tejas >= CHANNELS[a.graha].cost;
    if (a.type === 'swap') return this.sides[side][a.to]?.cur > 0 && a.to !== this.idx[side];
    return true;
  }

  /** quality: 0 miss, 1 good, 2 perfect timing. guardQ: the defender's timing. */
  act(side, a, quality = 0, guardQ = 0) {
    const me = this.active(side), them = this.active(this.other(side)), ev = [];
    const tejas = (f, s, n) => { const v = Math.max(0, Math.min(MAX_TEJAS, f.tejas + n)); if (v !== f.tejas) { f.tejas = v; ev.push({ t: 'tejas', side: s, v }); } };
    const heal = (n) => { n = Math.min(me.max - me.cur, Math.round(n)); me.cur += n; me.ref.hp = me.cur; ev.push({ t: 'heal', side, n }); };
    const hit = (power, el, { crit = 0.06, mult = 1, tag } = {}) => {
      if (them.cur <= 0) return 0;
      const em = el ? elementMult(el, them.el) : 1; const isCrit = this.rnd() < crit;
      let d = (power / 10) * ((me.atk * me.atkUp) / (them.def * them.defUp)) * (3.6 + me.level * 0.78) * (side === 'foe' ? this.foeScale : 1) * em * mult * (isCrit ? 1.5 : 1) * (0.92 + this.rnd() * 0.16);
      d *= [1, 1.15, 1.32][quality] * [1, 0.82, 0.62][guardQ] * (them.guard ? 0.5 : 1);
      d = Math.max(1, Math.round(d));
      let abs = 0; if (them.shield > 0) { abs = Math.min(them.shield, d); them.shield -= abs; d -= abs; }
      const dealt = Math.min(them.cur, d); them.cur -= dealt; them.ref.hp = them.cur; them.hurt += dealt;
      ev.push({ t: 'hit', side: this.other(side), n: dealt, abs, em, crit: isCrit, tag, el, guardQ });
      return dealt;
    };
    me.guard = false;
    if (!this.canAct(side, a)) a = { type: 'strike' };
    if (a.type === 'strike') {
      ev.push({ t: 'use', side, kind: 'strike', el: me.el, name: `${ELEMENTS[me.el].name} Strike` });
      hit(10, me.el);
      if (RASHIS[me.sign].mod === 'dvi' && them.cur > 0 && this.rnd() < 0.3) { ev.push({ t: 'note', text: 'Dual nature! It strikes again.' }); hit(5, me.el); }
      tejas(me, side, quality === 2 ? 2 : 1);
    } else if (a.type === 'signature') {
      const s = SIGNATURES[me.el]; tejas(me, side, -2); ev.push({ t: 'use', side, kind: 'signature', el: me.el, name: s.name });
      hit(s.power, me.el);
      if (me.el === 'earth') { me.defUp = Math.min(1.6, me.defUp + 0.2); ev.push({ t: 'buff', side, text: 'Defence up' }); }
      if (me.el === 'air') tejas(them, this.other(side), -1);
      if (me.el === 'water') heal(me.max * 0.13);
    } else if (a.type === 'channel') {
      const c = CHANNELS[a.graha], dg = dignity(a.graha, me.sign), m = DIGNITY[dg].mult;
      tejas(me, side, -c.cost); ev.push({ t: 'use', side, kind: 'channel', graha: a.graha, dignity: dg, name: c.name });
      if (a.graha === 'sun') { hit(c.power, null, { mult: m }); me.atkUp = Math.min(1.7, me.atkUp + 0.15 * m); ev.push({ t: 'buff', side, text: 'Attack up' }); }
      else if (a.graha === 'moon') heal(me.max * 0.36 * m);
      else if (a.graha === 'mars') hit(c.power, null, { mult: m, crit: 0.3 });
      else if (a.graha === 'mercury') { hit(c.power, null, { mult: m }); hit(c.power, null, { mult: m }); }
      else if (a.graha === 'jupiter') { me.shield = Math.round(me.max * 0.32 * m); ev.push({ t: 'shield', side, n: me.shield }); heal(me.max * 0.1 * m); }
      else if (a.graha === 'venus') { const d = hit(c.power, null, { mult: m }); heal(d * 0.5); them.atkUp = Math.max(0.6, them.atkUp - 0.12); ev.push({ t: 'buff', side: this.other(side), text: 'Attack down', bad: true }); }
      else if (a.graha === 'saturn') hit(c.power * (1 + Math.min(1.3, (me.hurt / me.max) * 2.4)), null, { mult: m });
      else if (a.graha === 'rahu') { hit(c.power, null); tejas(them, this.other(side), -1); }
      else if (a.graha === 'ketu') { if (them.shield) { them.shield = 0; ev.push({ t: 'shield', side: this.other(side), n: 0 }); } hit(c.power, null); }
      if (a.graha !== 'saturn') me.hurt *= 0.5; else me.hurt = 0;
    } else if (a.type === 'guard') {
      me.guard = true; ev.push({ t: 'use', side, kind: 'guard', name: 'Steady Breath' }); tejas(me, side, 2); heal(me.max * 0.05);
    } else if (a.type === 'item') {
      ev.push({ t: 'use', side, kind: 'item', name: 'Modak' }); heal(me.max * 0.6);
    } else if (a.type === 'swap') {
      this.idx[side] = a.to; ev.push({ t: 'swap', side, to: a.to });
    }
    if (them.cur <= 0) ev.push({ t: 'down', side: this.other(side) });
    return ev;
  }

  foeChoose() {
    const f = this.foe, a = this.ally;
    if (this.rnd() > this.skill) return this.canAct('foe', { type: 'signature' }) && this.rnd() < 0.5 ? { type: 'signature' } : { type: 'strike' };
    const list = this.foeGrahas.map((g) => ({ type: 'channel', graha: g })).filter((x) => this.canAct('foe', x));
    const heals = list.filter((x) => x.graha === 'moon' && f.cur < f.max * 0.5);
    if (heals.length) return heals[0];
    const others = list.filter((x) => x.graha !== 'moon' && !(x.graha === 'jupiter' && f.shield > 0));
    if (others.length && this.rnd() < 0.75) return others[Math.floor(this.rnd() * others.length)];
    if (f.tejas >= 2 && elementMult(f.el, a.el) >= 1 && this.rnd() < 0.7) return { type: 'signature' };
    return f.tejas === 0 && this.rnd() < 0.2 ? { type: 'guard' } : { type: 'strike' };
  }
  /** After one side's active spirit falls: next foe steps in automatically. */
  nextFoe() { const i = this.sides.foe.findIndex((f) => f.cur > 0); if (i < 0) return null; this.idx.foe = i; return { t: 'swap', side: 'foe', to: i }; }
  riddlesNeeded() { const p = this.foe.cur / this.foe.max; return Math.max(1, (p < 0.25 ? 1 : p < 0.6 ? 2 : 3) + this.riddles); }
}
