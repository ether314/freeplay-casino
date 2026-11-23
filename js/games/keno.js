// Keno: pick exactly 10 of the 80 numbers, then 20 numbers are drawn. Pay depends on how many of your picks come up.
// The odds are hypergeometric (see tools/keno-odds.mjs). The pay table gives a 96% return, with the 10-match jackpot solved to hit it.
import { h, s, fmt, sleep, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';

export const RTP = 0.96;
export const SPOTS = 10;
export const DRAWS = 20;
export const NUMBERS = 80;
// Pay in multiples of the stake, by how many of the 10 picks match. The 10-match jackpot is solved from the rest.
export const PAY = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 1, 5: 3, 6: 15, 7: 100, 8: 1000, 9: 10000 };
export const JACKPOT = 1144860.51;
const CHIPS = [100, 500, 1000, 5000];
const DRAW_MS = 110;

export const payMultiple = (matches) => (matches === SPOTS ? JACKPOT : PAY[matches] ?? 0);

/** Draws DRAWS distinct numbers from 1..NUMBERS. */
export function drawNumbers() {
  const pool = Array.from({ length: NUMBERS }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, DRAWS);
}

export function mount(root, ctx) {
  const { store } = ctx;
  let bet = 500;
  let picks = new Set();
  let busy = false;
  const offSpace = onSpace(() => play());

  const board = h('div', { class: 'kn-board', role: 'group', 'aria-label': 'Numbers 1 to 80' });
  const cells = [];
  for (let n = 1; n <= NUMBERS; n++) {
    const c = h('button', { class: 'kn-cell', 'aria-pressed': 'false', text: String(n), onclick: () => toggle(n) });
    cells[n] = c;
    board.append(c);
  }
  const countEl = h('strong', { class: 'kn-count', text: `0 of ${SPOTS} picked` });
  const message = h('div', { class: 'dice-message', text: `Pick ${SPOTS} numbers, then play.` });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const playBtn = h('button', { class: 'btn btn-primary big', text: 'Play', onclick: () => play() });
  const quickBtn = h('button', { class: 'btn btn-ghost', text: 'Quick pick', onclick: () => quickPick() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => clearPicks() });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payRow = h('div', { class: 'kn-pays' }, [[10, payMultiple(10)], [9, PAY[9]], [8, PAY[8]], [7, PAY[7]], [6, PAY[6]], [5, PAY[5]], [4, PAY[4]]].map(([m, p]) => h('span', { class: 'kn-pay', text: `${m} hit${m === 1 ? '' : 's'} · ${p >= 1000 ? p.toLocaleString('en-US') : p}×` })));
  const drawn = h('div', { class: 'kn-drawn' });

  function toggle(n) {
    if (busy) return;
    if (picks.has(n)) picks.delete(n);
    else if (picks.size < SPOTS) picks.add(n);
    else return toast(`You can pick ${SPOTS} numbers.`);
    sfx('click');
    paint();
  }

  function clearPicks() {
    if (busy) return;
    picks = new Set();
    paint();
  }

  function quickPick() {
    if (busy) return;
    picks = new Set(drawNumbers().slice(0, SPOTS));
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    for (let n = 1; n <= NUMBERS; n++) {
      const on = picks.has(n);
      cells[n].classList.toggle('pick', on);
      cells[n].setAttribute('aria-pressed', String(on));
      cells[n].disabled = busy;
    }
    countEl.textContent = `${picks.size} of ${SPOTS} picked`;
    playBtn.disabled = busy || bet < MIN_BET || picks.size !== SPOTS;
    quickBtn.disabled = busy;
    clearBtn.disabled = busy || picks.size === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function play() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (picks.size !== SPOTS) return toast(`Pick ${SPOTS} numbers first.`);
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    drawn.replaceChildren();
    cells.forEach((c) => c && c.classList.remove('hit', 'miss', 'drawn'));
    message.className = 'dice-message';
    message.textContent = 'Drawing…';

    const numbers = drawNumbers();
    const hits = new Set();
    for (let i = 0; i < numbers.length; i++) {
      const n = numbers[i];
      const isHit = picks.has(n);
      if (isHit) hits.add(n);
      cells[n].classList.add('drawn', isHit ? 'hit' : 'miss');
      drawn.append(h('span', { class: 'kn-ball' + (isHit ? ' hit' : ''), text: String(n) }));
      sfx('tick');
      if (!reducedMotion()) await sleep(DRAW_MS);
    }

    const matches = hits.size;
    const mult = payMultiple(matches);
    const ret = Math.round(stake * mult);
    if (ret > 0) store.payout(ret);
    store.finishRound();
    resultGlow(root, ret, stake);
    if (matches === SPOTS) {
      sfx('big');
      coinShower(120);
      if (ret >= 10 * stake) winBanner('KENO JACKPOT', ret - stake);
    }
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${matches} of ${SPOTS} matched. No prize this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${matches} of ${SPOTS} matched. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${matches} of ${SPOTS} matched! You win ${fmt(ret - stake)}.`;
      if (matches < SPOTS && ret >= stake * 10) {
        coinShower(70);
        if (ret >= 10 * stake) winBanner('KENO', ret - stake);
      }
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game keno' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Keno' }), h('span', { class: 'muted small', text: 'Pick 10 of 80 · 96% return' })),
      h('div', { class: 'kn-screen' }, h('div', { class: 'kn-top' }, countEl, quickBtn, clearBtn), board, drawn, message),
      h('div', { class: 'bj-panel' }, payRow, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn), playBtn)),
      h('p', { class: 'hint', text: 'Pick exactly 10 numbers. Twenty numbers are drawn from 80. Pay depends on how many of yours come up. The pay table gives a 96% return on average. The top prize is very rare: about one round in nine million.' }),
    ),
  );
  return {
    unmount() {
      offSpace();
    },
  };
}
