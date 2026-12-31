// Keno: pick exactly 10 of the 80 numbers, then 20 numbers are drawn. Pay depends on how many of your picks come up.
// The odds are hypergeometric (see tools/keno-odds.mjs). The pay table gives a 96% return, with the 10-match jackpot solved to hit it.
import { h, s, fmt, sleepHere, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, JACKPOT, payMultiple } from './keno-math.js';
import { owedRound } from './owed.js';

export const RTP = 0.96;
export const SPOTS = 10;
export const DRAWS = 20;
export const NUMBERS = 80;
const CHIPS = [100, 500, 1000, 5000];
const DRAW_MS = 110;


/** Draws DRAWS distinct numbers from 1..NUMBERS. */
export function drawNumbers() {
  const pool = Array.from({ length: NUMBERS }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, DRAWS);
}

/** The base game: the prizes solved for a 96% return. */
export function mount(root, ctx) {
  return mountKeno(root, ctx, {
    pay: PAY,
    jackpot: JACKPOT,
    title: 'Keno',
    subtitle: 'Pick 10 of 80 · 96% return',
    note: 'Pick exactly 10 numbers. Twenty numbers are drawn from 80. Pay depends on how many of yours come up. The pay table gives a 96% return on average. The top prize is very rare: about one round in nine million.',
  });
}

/** Shared by Keno (96%) and its player-favored variant: same draw and rule, different prizes and labels. */
export function mountKeno(root, ctx, { pay, jackpot, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let picks = new Set();
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => play());

  const board = h('div', { class: 'kn-board', role: 'group', 'aria-label': 'Numbers 1 to 80' });
  const cells = [];
  for (let n = 1; n <= NUMBERS; n++) {
    const c = h('button', { class: 'kn-cell', 'aria-pressed': 'false', text: String(n), onclick: () => toggle(n) });
    cells[n] = c;
    board.append(c);
  }
  const countEl = h('strong', { class: 'kn-count', text: `0 of ${SPOTS} picked`, 'aria-live': 'polite' }); // UI-V7-1 (cross-lane change for the games lane): the running total is announced once per pick
  const message = h('div', { class: 'dice-message', text: `Pick ${SPOTS} numbers, then play.` });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const playBtn = h('button', { class: 'btn btn-primary big', text: 'Play', onclick: () => play() });
  const quickBtn = h('button', { class: 'btn btn-ghost', text: 'Quick pick', onclick: () => quickPick() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => clearPicks() });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payRow = h('div', { class: 'kn-pays' }, [[10, payMultiple(10, pay, jackpot)], [9, pay[9]], [8, pay[8]], [7, pay[7]], [6, pay[6]], [5, pay[5]], [4, pay[4]]].map(([m, p]) => h('span', { class: 'kn-pay', 'data-m': String(m), text: `${m} hit${m === 1 ? '' : 's'} · ${p >= 1000 ? p.toLocaleString('en-US') : p}×` })));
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
    payRow.querySelectorAll('.kn-pay.paid').forEach((p) => p.classList.remove('paid'));
    message.className = 'dice-message';
    message.textContent = 'Drawing…';

    const numbers = drawNumbers();
    const hits = new Set();
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const matches = numbers.filter((n) => picks.has(n)).length; // counted from the draw: `hits` only fills as the balls show
    const mult = payMultiple(matches, pay, jackpot);
    const ret = Math.round(stake * mult);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < numbers.length; i++) {
      const n = numbers[i];
      const isHit = picks.has(n);
      if (isHit) hits.add(n);
      cells[n].classList.add('drawn', isHit ? 'hit' : 'miss');
      drawn.append(h('span', { class: 'kn-ball' + (isHit ? ' hit' : ''), text: String(n) }, isHit ? h('span', { class: 'sr-only', text: ' (your pick)' }) : null)); // UI-V111-1 (cross-lane change for the games lane): a hit is named in the text, not only by its colour
      sfx('tick');
      if (!reducedMotion()) await sleepHere(DRAW_MS, () => !dead);
    }

    if (dead) return;
    owed.pay();
    payRow.querySelectorAll('.kn-pay').forEach((p) => p.classList.toggle('paid', ret > 0 && Number(p.dataset.m) === matches)); // the row that paid is lit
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
    // UI-V11-1: after a round the result line is scrolled into view, above the sticky bet dock (scroll-padding in css/app.css)
    message.scrollIntoView({ block: 'nearest' });
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game keno' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'kn-screen' }, h('div', { class: 'kn-top' }, countEl, quickBtn, clearBtn), board, drawn, message),
      h('div', { class: 'bj-panel' }, payRow, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn), playBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      owed.close();
      offSpace();
    },
  };
}
