// Twin Reels: two reels on one payline. Two matching symbols pay by symbol: sevens 36:1, bars 16:1, bells 5:1, cherries 1:1.
// Return 96%, exact over all 100 reel stops (tools/simulate-tworeel.mjs). Strips and paytable are in tworeel-math.js.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { STRIP, STOPS, PAY, returnFor } from './tworeel-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const SPIN_TICKS = 12;
const TICK_MS = 60;
const REEL = 'width:96px;height:96px;display:grid;place-items:center;border-radius:18px;background:radial-gradient(circle at 30% 24%,#fffdf6 0%,#f6ecd2 42%,#cfa868 100%);box-shadow:inset 0 3px 5px rgba(255,255,255,.85),inset 0 -8px 14px rgba(90,55,12,.38),0 14px 24px rgba(0,0,0,.55),0 0 0 3px #7a5a22;';
// Before the first spin the reels show a fixed sample row (seven, bar): a mixed row that pays nothing. The reels box says it is not spun yet; the alt stays the
// symbol name, because js/sym-skin.js picks each world's art by it.
const IDLE_STOPS = [0, 1];
const symImg = (name) => (name ? h('img', { src: `assets/symbols/${name}.svg`, alt: name, draggable: 'false', style: 'width:72%;height:72%;filter:drop-shadow(0 6px 6px rgba(0,0,0,.45))' }) : h('span', { class: 'muted', text: '—' }));

/** Shared by Twin Reels (96%) and Twin Reels Boost (102%): same reels, different paytable and labels. */
export function mountTwoReel(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => spin());

  const reelCells = [0, 1].map((_, i) => h('div', { class: 'tw-reel', style: REEL }, symImg(STRIP[IDLE_STOPS[i]])));
  const reels = h('div', { class: 'tw-reels', style: 'display:flex;gap:14px;justify-content:center;margin:18px 0', role: 'group', 'aria-label': 'Sample reels, not spun yet' }, reelCells);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then spin. Two matching symbols win.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const spinBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => spin() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payRows = [`Two sevens\u00a0· ${pay.seven}:1`, `Two bars\u00a0· ${pay.bar}:1`, `Two bells\u00a0· ${pay.bell}:1`, `Two cherries\u00a0· ${pay.cherry}:1`].map((text) => h('span', { class: 'ck-pay', text }));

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
    const row = [randInt(STOPS), randInt(STOPS)].map((s) => STRIP[s]);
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
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No pair. Not this time.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `A pair. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `A pair! You win ${fmt(ret - stake)}.`;
      if (ret >= stake * 20) {
        coinShower(70);
        if (ret >= 10 * stake) winBanner('TWIN REELS', ret - stake);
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
      { class: 'game tworeel' },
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

export function mount(root, ctx) {
  return mountTwoReel(root, ctx, {
    pay: PAY,
    title: 'Twin Reels',
    subtitle: 'Two reels · one line · 96% return',
    note: 'Two reels, one payline. Two matching symbols win: sevens 36 to 1, bars 16 to 1, bells 5 to 1, cherries 1\u00a0to\u00a01. The return is 96% on average.',
  });
}
