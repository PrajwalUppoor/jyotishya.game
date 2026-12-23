// The puzzle window: one chart, one or more moves, then the solution and the rating change.
import { nextPuzzle, scorePuzzle, freshScore } from '../data/puzzles.js';
import { levelOf } from '../data/difficulty.js';
import { h, esc, keyLayer, isOk, kundali, closeButton } from './ui.js';
import { audio } from '../audio.js';

export async function playPuzzles(game, theme) { for (;;) { const z = nextPuzzle((game.save.puz ??= freshScore(game.save.level)), theme); if (!(await playOne(game, z))) return; } }

/** Resolves to true for "next puzzle" and false to go back to the book. */
function playOne(game, z) {
  return new Promise((done) => {
    const save = game.save, p = save.puz, s = h('<div class="scrim"><div class="panel leaf reading puz"><div class="slot"></div><div class="side"></div></div></div>'), side = s.querySelector('.side'), k = kundali(z.chart, { tag: 'button', mid: 'Puzzle', plain: !levelOf(save).names }); s.querySelector('.slot').replaceWith(k);
    let at = 0, over = false, hinted = false; const cell = (i) => k.querySelector(`[data-i="${i}"]`), end = (v) => { off(); s.remove(); done(v); }; closeButton(s, () => { audio.fx('click'); end(false); });
    const show = () => {
      const m = z.steps[at]; window.__puz = m; side.innerHTML = `<div class="meta"><span>Puzzle ${z.rating}</span><span>You ${p.r}</span>${z.steps.length > 1 ? `<span>Move ${at + 1} of ${z.steps.length}</span>` : ''}</div><p class="ask">${esc(m.ask)}</p>${z.note ? `<p class="note">${esc(z.note)}</p>` : ''}`;
      if (m.o) { const g = h(`<div class="opts${m.o.every((o) => o.length < 20) ? ' short' : ''}"></div>`, side); m.o.forEach((o, i) => (h(`<button class="opt"><kbd>${i + 1}</kbd>${esc(o)}</button>`, g).onclick = () => answer(o === m.a, i))); } else h('<p class="note">Touch a sign on the chart.</p>', side);
      const row = h('<div class="row"><button class="btn alt">Hint</button></div>', side); row.firstChild.onclick = () => { hinted = true; row.outerHTML = `<p class="why"><b>Hint.</b> ${esc(m.hint)}</p>`; audio.fx('move'); };
    };
    const answer = (ok, i) => {
      if (over) return; const m = z.steps[at]; audio.fx(ok ? 'good' : 'bad'); if (!m.o) cell(i).classList.add(ok ? 'right' : 'wrong'); if (ok && ++at < z.steps.length) return show();
      over = true; if (!ok) at++; z.steps.forEach((x) => x.ok?.forEach((c) => cell(c).classList.add('right'))); const d = scorePuzzle(p, z, ok, hinted); let extra = ''; if (ok && p.run % 5 === 0) { save.modak++; extra = ' You earn a modak for 5 in a row.'; audio.fx('fanfare'); } game.store();
      side.innerHTML = `<div class="meta"><span>${esc(z.name)}</span><span>Puzzle ${z.rating}</span></div><h2 class="${ok ? 'up' : 'down'}">${ok ? 'Solved!' : 'Not this time'}</h2><p class="ask">Rating ${p.r} <span class="${ok ? 'up' : 'down'}">(${d > 0 ? '+' : ''}${d})</span></p>${m.o && !ok ? `<p>The answer: <b>${esc(m.a)}</b></p>` : ''}<p class="why">${esc(z.why)}${extra}</p><p class="note">${esc(z.src)}</p><div class="row"><button class="btn">Next puzzle</button><button class="btn alt">Back to the book</button></div>`; const [n, b] = side.querySelectorAll('.btn'); n.onclick = () => end(true); b.onclick = () => end(false);
    };
    k.querySelectorAll('button').forEach((b) => (b.onclick = () => { const m = z.steps[at]; if (!over && !m.o) answer(m.ok.includes(+b.dataset.i), +b.dataset.i); }));
    const off = keyLayer((c) => { if (c === 'Escape') return end(false); if (over) { if (isOk(c)) (document.activeElement?.closest('.puz .row .btn') || side.querySelector('.btn')).click(); return; } const n = +c.replace(/Digit|Numpad/, ''), m = z.steps[at]; if (m.o && n >= 1 && n <= m.o.length) answer(m.o[n - 1] === m.a, n - 1); if (c === 'KeyH' && !hinted) side.querySelector('.btn.alt')?.click(); });
    show();
  });
}
