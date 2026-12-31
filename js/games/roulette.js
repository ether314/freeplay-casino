// European roulette (single zero). Straight-up pays 35:1, dozens/columns 2:1, even-money 1:1.
import { h, s, fmt, sleepHere, toast, reducedMotion, CURRENCY, isModalOpen } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { createWheel3D } from '../wheel3d.js';
import { webglAvailable } from '../three-kit.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { REDS, colorOf, multipleFor, BASE_TOTALS } from './roulette-math.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';

const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const CHIPS = [100, 500, 1000, 5000];
const STEP = 360 / 37;
const SPIN_MS = 5200;

const polar = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
};

function buildWheel() {
  const svg = s('svg', { class: 'wheel', viewBox: '0 0 200 200', role: 'img', 'aria-label': 'Roulette wheel' });
  svg.append(s('circle', { cx: 100, cy: 100, r: 99, fill: '#3a2410' }), s('circle', { cx: 100, cy: 100, r: 96, fill: '#7a5320' }));
  ORDER.forEach((n, i) => {
    const a0 = i * STEP - STEP / 2;
    const a1 = i * STEP + STEP / 2;
    const [ox0, oy0] = polar(93, a0);
    const [ox1, oy1] = polar(93, a1);
    const [ix1, iy1] = polar(62, a1);
    const [ix0, iy0] = polar(62, a0);
    const fill = n === 0 ? '#0e8a4a' : REDS.has(n) ? '#c1202f' : '#14121c';
    svg.append(s('path', { d: `M${ox0} ${oy0} A93 93 0 0 1 ${ox1} ${oy1} L${ix1} ${iy1} A62 62 0 0 0 ${ix0} ${iy0} Z`, fill, stroke: '#d9b25a', 'stroke-width': 0.6 }));
    const t = s('text', { x: 100, y: 100 - 80, 'text-anchor': 'middle', 'font-size': 9.2, 'font-weight': 700, fill: '#fff', transform: `rotate(${i * STEP} 100 100)`, 'font-family': 'system-ui, sans-serif' });
    t.textContent = String(n);
    svg.append(t);
  });
  svg.append(
    s('circle', { cx: 100, cy: 100, r: 60, fill: '#1b1230', stroke: '#d9b25a', 'stroke-width': 1.5 }),
    s('circle', { cx: 100, cy: 100, r: 46, fill: 'none', stroke: '#6a4fb3', 'stroke-width': 0.8 }),
    s('circle', { cx: 100, cy: 100, r: 14, fill: '#d9b25a' }),
    s('path', { d: 'M100 56V144M56 100H144', stroke: '#d9b25a', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    s('circle', { cx: 100, cy: 100, r: 7, fill: '#7a5320' }),
  );
  return svg;
}

const BASE_NOTE = 'A single number pays 35:1, dozens and columns 2:1, the even bets 1:1 · Zero beats every outside bet · The house edge is 2.7% on every bet, always';

export function mount(root, ctx) {
  return mountRoulette(root, ctx, { totals: BASE_TOTALS, title: 'European Roulette', subtitle: 'Single zero · 35:1', note: BASE_NOTE });
}

/** The wheel, the table and the bets. `totals` sets what a win pays (BASE_TOTALS, or BOOST_TOTALS for the boost). */
export function mountRoulette(root, ctx, { totals, title, subtitle, note, cls = '' }) {
  const { store } = ctx;
  const owed = owedRound(); // what a spin in flight still owes (js/games/owed.js)
  let chip = 500;
  let busy = false;
  let wheelAngle = 0;
  let orbitAngle = 0;
  const bets = new Map();
  const placedLog = [];
  let lastBets = new Map();
  const spots = new Map();
  const historyNums = [];

  const total = () => [...bets.values()].reduce((a, b) => a + b, 0);

  const wheel = buildWheel();
  const ball = h('div', { class: 'ball' });
  const orbit = h('div', { class: 'ball-orbit' }, ball);
  const wheelWrap = h('div', { class: 'wheel-wrap' }, h('div', { class: 'wheel-pointer' }), wheel, orbit);
  let wheel3d = null;
  let alive = true;
  if (webglAvailable()) {
    createWheel3D(wheelWrap, { order: ORDER, reds: REDS })
      .then((w) => {
        if (!alive) return w.dispose();
        wheel3d = w;
        wheelWrap.classList.add('is3d');
      })
      .catch((err) => console.error('3D wheel failed', err));
  }
  const resultEl = h('div', { class: 'rl-result', text: '—' });
  const msgEl = h('div', { class: 'rl-msg', role: 'status', text: 'Place your chips, then spin.' }); // a screen reader hears the number and the result
  const historyEl = h('div', { class: 'rl-history', role: 'group', 'aria-label': 'Recent results' }); // UI-V98-1 (cross-lane change for the games lane): the history strip is named
  const totalEl = h('span', { class: 'bet-amount', text: '0', 'aria-live': 'polite' }); // UI-V418-1 (cross-lane change for the games lane): the total is announced once per change, as dice's bet is (UI-V9-1)
  const spinBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => spin() });
  const undoBtn = h('button', { class: 'btn btn-ghost', text: 'Undo', onclick: () => undo() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => clearBets() });
  // UI-L523-1 (cross-lane change for the games lane): "last" sits in its own span, which CSS hides at 340 px and under, so the bet line fits two rows at 320 px. The button's text still reads "Repeat last".
  const rebetBtn = h('button', { class: 'btn btn-ghost', onclick: () => rebet() }, h('span', { text: 'Repeat' }), h('span', { class: 'rb-last', text: ' last' }));

  function makeSpot(key, label, cls, col, row, name) {
    const stack = h('span', { class: 'stack', hidden: true });
    const btn = h('button', { class: 'spot ' + cls, 'data-key': key, 'aria-label': 'Bet on ' + (name || label) + (cls.includes('outside') ? '' : cls.includes('red') ? ', red' : cls.includes('black') ? ', black' : ''), onclick: () => place(key) }, h('span', { class: 'lbl', text: label }), stack); // UI-V109-1 (cross-lane change for the games lane): the colour is in the name, not only the colour
    btn.style.gridColumn = col;
    btn.style.gridRow = row;
    spots.set(key, { btn, stack });
    return btn;
  }

  const grid = h('div', { class: 'rt-grid' });
  grid.append(makeSpot('n:0', '0', 'green', '1', '1 / span 3'));
  for (let c = 0; c < 12; c++) {
    for (let r = 0; r < 3; r++) {
      const n = c * 3 + (3 - r);
      grid.append(makeSpot('n:' + n, String(n), colorOf(n), String(c + 2), String(r + 1)));
    }
  }
  // The column label follows the table: 2:1 on the base, 2.15:1 on the boost (its total is 3.15, so the profit is 2.15).
  const colPay = `${Number((totals.dozen - 1).toFixed(2))}:1`;
  // UI-L176-1 (cross-lane change for the games lane: the three column bets read the same to a screen reader): each names its column.
  grid.append(makeSpot('c3', colPay, 'outside', '14', '1', 'column 3 at ' + colPay), makeSpot('c2', colPay, 'outside', '14', '2', 'column 2 at ' + colPay), makeSpot('c1', colPay, 'outside', '14', '3', 'column 1 at ' + colPay));
  grid.append(makeSpot('d1', '1st 12', 'outside', '2 / span 4', '4'), makeSpot('d2', '2nd 12', 'outside', '6 / span 4', '4'), makeSpot('d3', '3rd 12', 'outside', '10 / span 4', '4'));
  grid.append(
    makeSpot('low', '1–18', 'outside', '2 / span 2', '5'),
    makeSpot('even', 'Even', 'outside', '4 / span 2', '5'),
    makeSpot('red', 'Red', 'outside red', '6 / span 2', '5'),
    makeSpot('black', 'Black', 'outside black', '8 / span 2', '5'),
    makeSpot('odd', 'Odd', 'outside', '10 / span 2', '5'),
    makeSpot('high', '19–36', 'outside', '12 / span 2', '5'),
  );

  function refresh() {
    for (const [key, { stack }] of spots) {
      const amt = bets.get(key) || 0;
      stack.hidden = !amt;
      stack.textContent = CURRENCY + amt / 100;
      stack.dataset.chip = String(CHIPS.filter((v) => v <= amt).pop() || CHIPS[0]); // the biggest chip the bet covers picks the marker's color (css/roulettestage.css)
      stack.classList.toggle('long', stack.textContent.length > 3);
    }
    totalEl.textContent = fmt(total());
    spinBtn.disabled = busy || total() === 0;
    undoBtn.disabled = busy || placedLog.length === 0;
    clearBtn.disabled = busy || total() === 0;
    rebetBtn.disabled = busy || total() > 0 || lastBets.size === 0;
  }

  function place(key) {
    if (busy) return;
    if (total() + chip > store.getState().balance) return toast('Not enough crypto tokens for that chip.');
    bets.set(key, (bets.get(key) || 0) + chip);
    sfx('chip');
    placedLog.push([key, chip]);
    clearHits();
    refresh();
  }
  function undo() {
    const last = placedLog.pop();
    if (!last) return;
    const [key, amt] = last;
    const left = (bets.get(key) || 0) - amt;
    if (left > 0) bets.set(key, left);
    else bets.delete(key);
    refresh();
  }
  function clearBets() {
    bets.clear();
    placedLog.length = 0;
    refresh();
  }
  function rebet() {
    if (busy || total() > 0) return;
    let sum = 0;
    for (const v of lastBets.values()) sum += v;
    if (sum > store.getState().balance) return toast('Not enough crypto tokens to repeat that.');
    for (const [k, v] of lastBets) {
      bets.set(k, v);
      placedLog.push([k, v]);
    }
    clearHits();
    refresh();
  }
  function clearHits() {
    grid.querySelectorAll('.hit').forEach((n) => n.classList.remove('hit'));
  }

  function addHistory(n) {
    historyNums.unshift(n);
    historyNums.length = Math.min(historyNums.length, 12);
    historyEl.replaceChildren(...historyNums.map((v) => h('span', { class: 'hn ' + colorOf(v), text: v })));
  }

  async function animateSpin(n) {
    const idx = ORDER.indexOf(n);
    const dur = reducedMotion() ? (wheel3d ? 300 : 250) : SPIN_MS;
    // two short effects: the launch, and the ball's drop as the wheel comes to rest (not if the player has left the screen)
    if (!reducedMotion()) sfx('wheel');
    let droppedAt = 0;
    const drop = () => {
      if (droppedAt || !alive) return;
      droppedAt = performance.now();
      sfx('wheeldrop');
    };
    setTimeout(drop, Math.max(0, dur - 350));
    // the result's sound would cut the drop, so it waits for it, on a device too slow to have run the timer in time as well
    const landed = async () => {
      drop();
      // a plain timer, not sleep(): reduced motion shortens that to 60 ms, and the result would cut the drop off
      await new Promise((r) => setTimeout(() => { if (alive) r(); }, Math.max(0, droppedAt + 350 - performance.now())));
    };
    if (wheel3d) {
      await wheel3d.spinTo(idx, SPIN_MS);
      return landed();
    }
    // reset the ball to the outer track without animating
    ball.style.transition = 'none';
    ball.style.top = '0.8%';
    void ball.offsetWidth;
    const target = (((-idx * STEP) % 360) + 360) % 360;
    const cur = ((wheelAngle % 360) + 360) % 360;
    wheelAngle += 360 * 6 + ((target - cur + 360) % 360);
    orbitAngle -= 360 * 8;
    wheel.style.transition = `transform ${dur}ms cubic-bezier(.12,.62,.12,1)`;
    orbit.style.transition = `transform ${dur}ms cubic-bezier(.25,.55,.2,1)`;
    ball.style.transition = `top ${dur}ms cubic-bezier(.5,0,.9,.6)`;
    wheel.style.transform = `rotate(${wheelAngle}deg)`;
    orbit.style.transform = `rotate(${orbitAngle}deg)`;
    ball.style.top = '8.3%';
    await sleepHere(dur + 120, () => alive);
    await landed();
  }

  async function spin() {
    if (busy || total() === 0) return;
    if (!ctx.ensurePlayable()) return;
    const stake = total();
    if (!store.placeBet(stake)) return toast('Not enough crypto tokens for those bets.');
    // UI-L243-1 (cross-lane change for the games lane): Spin is disabled while the wheel turns, so a keyboard player's focus falls to the page top. Remember that focus was in the game, and give it to Repeat last after the round.
    const hadFocus = root.contains(document.activeElement);
    busy = true;
    lastBets = new Map(bets);
    msgEl.textContent = 'No more bets…';
    resultEl.textContent = '…';
    resultEl.className = 'rl-result';
    resultEl.setAttribute('aria-busy', 'true'); // UI-V80-1 (cross-lane change for the games lane): the '…' placeholder is not announced; the number is, once
    refresh();
    clearHits();

    const n = randInt(37);
    let ret = 0;
    const won = [];
    for (const [key, amt] of bets) {
      const m = multipleFor(key, n, totals);
      if (m) {
        ret += amt * m;
        won.push(key);
      }
    }
    // the number is drawn: leaving while the wheel turns pays it (js/games/owed.js)
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    await animateSpin(n);
    if (!alive) return;

    for (const key of won) spots.get(key).btn.classList.add('hit');
    spots.get('n:' + n).btn.classList.add('hit');
    owed.pay();
    resultGlow(root, ret, stake);
    // a return no more than the bet is quiet (README: no win sound), as the Wheel and Keno play it
    sfx(ret === 0 ? 'lose' : isQuietWin(ret, stake) ? 'click' : 'win');
    resultEl.textContent = String(n);
    resultEl.className = 'rl-result ' + colorOf(n);
    resultEl.removeAttribute('aria-busy');
    addHistory(n);
    const profit = ret - stake;
    msgEl.textContent = ret === 0 ? `${n} ${colorOf(n)}. No win this time.` : isQuietWin(ret, stake) ? `${n} ${colorOf(n)}. ${quietLine(ret, stake)}.` : `${n} ${colorOf(n)}. You win ${fmt(profit)}.`;
    if (ret >= stake * 10) {
      coinShower(120);
      winBanner('BIG WIN', profit);
    }
    bets.clear();
    placedLog.length = 0;
    busy = false;
    refresh();
    // UI-L243-1: Repeat last is the next keyboard step after a round; focus it when the spin took focus away
    if (hadFocus && !rebetBtn.disabled && !isModalOpen()) rebetBtn.focus({ preventScroll: true });
  }

  root.append(
    h(
      'section',
      { class: 'game roulette' + (cls ? ' ' + cls : '') },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h(
        'div',
        { class: 'rl-top' },
        wheelWrap,
        h('div', { class: 'rl-side' }, resultEl, msgEl, historyEl),
      ),
      h('div', { class: 'rt-wrap' }, grid),
      h(
        'div',
        { class: 'bj-panel' },
        h(
          'div',
          { class: 'chips', role: 'group', 'aria-label': 'Bet chips' }, // UI-W400-2 (cross-lane, one line): the row is named
          CHIPS.map((v) =>
            h('button', {
              class: 'chip c' + v + (v === chip ? ' sel' : ''),
              'aria-label': 'Chip ' + fmt(v), // UI-W391-2 (cross-lane, one line): the name says the amount, as the visible text does
              'aria-pressed': v === chip ? 'true' : 'false', // UI-W395-5 (cross-lane, one line): the selected chip is announced
              text: CURRENCY + v / 100,
              onclick: (e) => {
                chip = v;
                e.currentTarget.parentElement.querySelectorAll('.chip').forEach((c) => { c.classList.toggle('sel', c === e.currentTarget); c.setAttribute('aria-pressed', c === e.currentTarget ? 'true' : 'false'); });
              },
            }),
          ),
        ),
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'TOTAL BET' }), totalEl, undoBtn, clearBtn, rebetBtn, spinBtn),
      ),
      h('p', { class: 'hint', text: note }),
    ),
  );
  refresh();

  return {
    unmount() {
      alive = false;
      owed.close(); // a spin in flight is paid before the wheel is torn down
      wheel3d?.dispose();
    },
  };
}
