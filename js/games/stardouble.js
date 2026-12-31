// Star Double: three reels on one payline. The star is wild and stands in for any symbol; a winning line with a star pays
// double. Three stars pay the top prize. Return 96.18%, exact over all 8,000 stops (tools/simulate-stardouble.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { STRIP, STOPS, PAY, DOUBLE, returnFor, profitFor } from './stardouble-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const SPIN_TICKS = 14;
const TICK_MS = 70;
const REEL = 'width:96px;height:96px;display:grid;place-items:center;border-radius:18px;background:radial-gradient(circle at 30% 24%,#fffdf6 0%,#f6ecd2 42%,#cfa868 100%);box-shadow:inset 0 3px 5px rgba(255,255,255,.85),inset 0 -8px 14px rgba(90,55,12,.38),0 14px 24px rgba(0,0,0,.55),0 0 0 3px #7a5a22;';
// Before the first spin the reels show a fixed sample row (seven, bar, bell): a mixed row that pays nothing. The reels box says it is not spun yet; the alt stays the
// symbol name, because js/sym-skin.js picks each world's art by it.
const IDLE_STOPS = [1, 2, 4];
const symImg = (name) => (name ? h('img', { src: `assets/symbols/${name}.svg`, alt: name, draggable: 'false', style: 'width:72%;height:72%;filter:drop-shadow(0 6px 6px rgba(0,0,0,.45))' }) : h('span', { class: 'muted', text: '—' }));

/** The base game: Star Double at 96%. */
export function mount(root, ctx) {
  return mountStarDouble(root, ctx, {
    pay: PAY,
    title: 'Star Double',
    subtitle: 'Stars wild and double · 96.18% return',
    note: 'Three reels, one payline. Stars are wild: they stand in for any symbol. A winning line with a star pays double, and three stars pay the top prize. The return is 96.18% on average.',
  });
}

/** Shared by Star Double (96%) and its player-favored variant: same reels and rule, different pays and labels. */
export function mountStarDouble(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => spin());

  const reelCells = [0, 1, 2].map((_, i) => h('div', { class: 'sd-reel', style: REEL }, symImg(STRIP[IDLE_STOPS[i]])));
  const reels = h('div', { class: 'sd-reels', style: 'display:flex;gap:12px;justify-content:center;margin:18px 0', role: 'group', 'aria-label': 'Sample reels, not spun yet' }, reelCells);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then spin. Stars are wild and double a win.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const spinBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => spin() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payRows = [
    `Three stars\u00a0· ${pay.star}:1`,
    `Three sevens\u00a0· ${pay.seven}:1`,
    `Three bars\u00a0· ${pay.bar}:1`,
    `Three bells\u00a0· ${pay.bell}:1`,
    `Three cherries\u00a0· ${pay.cherry}:1`,
    `A win with a star pays ${DOUBLE}×`,
  ].map((text) => h('span', { class: 'ck-pay', text }));

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    spinBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function spin() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    reels.removeAttribute('role');
    reels.removeAttribute('aria-label'); // the reels now show a real spin
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Spinning…';
    const row = [randInt(STOPS), randInt(STOPS), randInt(STOPS)].map((s) => STRIP[s]);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const ret = returnFor(stake, row, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) {
      for (let t = 0; t < SPIN_TICKS; t++) {
        reelCells.forEach((cell) => cell.replaceChildren(symImg(STRIP[randInt(STOPS)])));
        sfx('tick');
        await sleepHere(TICK_MS, () => !dead);
      }
    }
    reelCells.forEach((cell, i) => cell.replaceChildren(symImg(row[i])));
    sfx('spin');
    await sleepHere(reducedMotion() ? 0 : 250, () => !dead);
    owed.pay();
    const profit = profitFor(row, pay);
    const doubled = row.includes('star') && profit > 0 && profit !== pay.star;
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No win on this spin. Not this time.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = quietLine(ret, stake) + '.';
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `Win! You win ${fmt(ret - stake)}.${doubled ? ' Doubled by a star.' : ''}`;
      if (profit >= pay.star || doubled) {
        coinShower(profit >= pay.star ? 120 : 70);
        if (ret >= 10 * stake) winBanner(profit >= pay.star ? 'THREE STARS' : 'STAR DOUBLE', ret - stake);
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
      { class: 'game stardouble' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      reels,
      message,
      h('div', { class: 'ck-pays' }, payRows),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), spinBtn)),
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
