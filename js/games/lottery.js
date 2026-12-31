// Lucky Numbers: pick six numbers from 1 to 49, then watch six balls come out one at a time. Free play: no prize money. The
// screen shows the exact odds of each number of matches (rules in lottery-rules.js, checked in tools/check-lottery.mjs).
import { h, onSpace, sleepHere } from '../ui.js';
import { sfx } from '../audio.js';
import { resultGlow, chipBurst } from '../fx.js';
import { randInt } from '../rng.js';
import { POOL, PICKS, drawBalls, matchCount, oddsOfMatches, tierMessage } from './lottery-rules.js';

const BALL_MS = 340;
const random = () => randInt(1_000_000) / 1_000_000;
const fmtOdds = (p) => `1 in ${Math.round(1 / p).toLocaleString('en-US')}`;
const atLeastThree = [3, 4, 5, 6].reduce((sum, k) => sum + oddsOfMatches(k), 0);

export function mount(root, ctx) {
  let picks = new Set();
  let busy = false;
  let alive = true; // false once the player has left this screen: the draw stops, with no later sound or effect
  let draws = 0;
  let best = 0;
  const offSpace = onSpace(() => {
    if (!busy && picks.size === PICKS) draw();
  });

  const cells = Array.from({ length: POOL }, (_, i) => {
    const n = i + 1;
    const btn = h('button', { class: 'lt-num', type: 'button', 'aria-pressed': 'false', 'aria-label': `Number ${n}`, text: String(n), onclick: () => toggle(n) });
    return { n, btn };
  });
  const grid = h('div', { class: 'lt-grid', role: 'group', 'aria-label': 'Choose six numbers' }, cells.map((c) => c.btn));
  const pickRow = h('div', { class: 'lt-picks', 'aria-label': 'Your numbers' });
  const drawRow = h('div', { class: 'lt-draw', 'aria-live': 'polite' });
  const message = h('div', { class: 'dice-message', text: 'Pick six numbers, or let the machine choose.' });
  const countEl = h('span', { class: 'gs-best', text: 'Draws 0' });
  const bestEl = h('span', { class: 'gs-best', text: 'Best match 0' });
  const drawBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Draw', disabled: true, onclick: () => draw() });
  const quickBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Quick pick', onclick: () => quickPick() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => clear() });
  const oddsRows = [3, 4, 5, 6].map((k) => h('tr', {}, h('th', { text: `${k} matches` }), h('td', { text: fmtOdds(oddsOfMatches(k)) })));

  function paint() {
    cells.forEach(({ n, btn }) => {
      const on = picks.has(n);
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.disabled = busy || (!on && picks.size >= PICKS);
    });
    pickRow.replaceChildren(
      ...Array.from({ length: PICKS }, (_, i) => {
        const v = [...picks].sort((a, b) => a - b)[i];
        return h('span', { class: 'lt-pick' + (v ? ' set' : ''), text: v ? String(v) : '·' });
      }),
    );
    drawBtn.disabled = busy || picks.size !== PICKS;
    quickBtn.disabled = busy;
    clearBtn.disabled = busy || picks.size === 0;
  }

  function toggle(n) {
    if (busy) return;
    if (picks.has(n)) picks.delete(n);
    else if (picks.size < PICKS) {
      picks.add(n);
      sfx('click');
    }
    drawRow.replaceChildren();
    cells.forEach((c) => c.btn.classList.remove('drawn', 'hit'));
    message.className = 'dice-message';
    message.textContent = picks.size === PICKS ? 'Ready. Press Draw.' : `Pick ${PICKS - picks.size} more.`;
    paint();
  }

  function quickPick() {
    if (busy) return;
    picks = new Set();
    while (picks.size < PICKS) picks.add(randInt(POOL) + 1);
    cells.forEach((c) => c.btn.classList.remove('drawn', 'hit'));
    drawRow.replaceChildren();
    message.className = 'dice-message';
    message.textContent = 'The machine picked six. Press Draw.';
    sfx('click');
    paint();
  }

  function clear() {
    if (busy) return;
    picks = new Set();
    cells.forEach((c) => c.btn.classList.remove('drawn', 'hit'));
    drawRow.replaceChildren();
    message.className = 'dice-message';
    message.textContent = 'Pick six numbers, or let the machine choose.';
    paint();
  }

  async function draw() {
    if (busy || picks.size !== PICKS || !ctx.ensureNoBreak()) return;
    busy = true;
    paint();
    cells.forEach((c) => c.btn.classList.remove('drawn', 'hit'));
    drawRow.replaceChildren();
    const mine = [...picks];
    const drawn = drawBalls(random);
    const shown = [];
    for (const n of drawn) {
      const ball = h('span', { class: 'lt-ball', text: String(n) });
      drawRow.append(ball);
      sfx('tick');
      await sleepHere(BALL_MS, () => alive); // never resolves after unmount, so the rest of the draw stays silent
      shown.push(n);
      cells.find((c) => c.n === n).btn.classList.add('drawn');
      if (mine.includes(n)) ball.classList.add('hit');
    }
    const k = matchCount(mine, drawn);
    mine.forEach((n) => cells.find((c) => c.n === n).btn.classList.add('hit'));
    draws++;
    best = Math.max(best, k);
    countEl.textContent = `Draws ${draws}`;
    bestEl.textContent = `Best match ${best}`;
    message.className = 'dice-message ' + (k >= 3 ? 'win' : '');
    message.textContent = tierMessage(k);
    sfx(k >= 5 ? 'big' : k >= 3 ? 'chime' : 'lose');
    resultGlow(root, k >= 3 ? 2 : 0, 1); // a free draw moves no tokens: three or more matches glow as a win, a miss as a loss
    if (k >= 3) chipBurst(root); // and a Lucky 3 or better throws the coins (item 182; a win celebration, no money)
    busy = false;
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game lottery' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Lucky Numbers' }), h('span', { class: 'muted small', text: 'Free play · six of forty-nine' })),
      h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'YOUR NUMBERS' }), pickRow), h('div', { class: 'gs-stat gs-stat-right' }, countEl, bestEl)),
      h('div', { class: 'lt-panel' }, grid),
      h('div', { class: 'lt-draw-wrap' }, h('span', { class: 'label', text: 'THE DRAW' }), drawRow),
      message,
      h('div', { class: 'gs-actions' }, quickBtn, clearBtn, drawBtn),
      h('div', { class: 'lt-odds' }, h('span', { class: 'label', text: 'THE ODDS, EXACTLY' }), h('table', {}, h('tbody', {}, oddsRows)), h('p', { class: 'muted small', text: `Chance of at least three matches: about ${(atLeastThree * 100).toFixed(1)} in 100. Six matches: ${fmtOdds(oddsOfMatches(6))}. Free play: nothing is paid out.` })),
    ),
  );
  return {
    unmount() {
      alive = false;
      offSpace();
      busy = true;
    },
  };
}
