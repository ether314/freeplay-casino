// Cherry Scatter: a three-reel slot with a two-row window. Cherries pay anywhere in the window: three 1.5×, four 3×, five 12×,
// six 65.5× the stake. Return 96.02%, exact over all 8,000 reel stops (tools/simulate-cherryscatter.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { STOPS, PAY, windowAt, cherriesIn, returnFor } from './cherryscatter-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const SPIN_TICKS = 14;
const TICK_MS = 70;
// Reel cells are sized inline, because the slot styles in css/ belong to the other lanes.
const CELL = 'width:84px;height:84px;display:grid;place-items:center;border-radius:14px;background:#fff8e6;box-shadow:inset 0 0 0 2px #d9b25a,0 8px 16px rgba(0,0,0,.35);';
const symImg = (name) => h('img', { src: `assets/symbols/${name}.svg`, alt: name, draggable: 'false', style: 'width:72%;height:72%' });

/** The base game: three cherries pay 1.5×, up to 65.5× for six, a 96.02% return. */
export function mount(root, ctx) {
  return mountCherryScatter(root, ctx, {
    pay: PAY,
    title: 'Cherry Scatter',
    subtitle: 'Two rows · 96% return',
    note: 'Three reels show two rows each, six cells in all. Cherries pay anywhere in the window: three return 1.5 times the stake, four 3 times, five 12 times and all six 65.5 times. Fewer than three lose. The return is 96.02% on average.',
  });
}

/** Shared by Cherry Scatter (96%) and Cherry Scatter Boost (about 102%): same reels and rule, different pays and labels. */
export function mountCherryScatter(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => spin());

  // Three reels, two cells each: cells[reel][row].
  const cells = [0, 1, 2].map(() => [0, 1].map(() => h('div', { class: 'cs-cell', style: CELL }, symImg('cherry'))));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then spin. Cherries pay anywhere in the window.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const spinBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => spin() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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

  const show = (reel, names) => names.forEach((name, row) => cells[reel][row].replaceChildren(symImg(name)));

  async function spin() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Spinning…';
    const stops = [randInt(STOPS), randInt(STOPS), randInt(STOPS)];
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const cherries = cherriesIn(stops);
    const ret = returnFor(stake, cherries, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) {
      for (let t = 0; t < SPIN_TICKS; t++) {
        for (let r = 0; r < 3; r++) show(r, windowAt(randInt(STOPS)));
        sfx('tick');
        await sleepHere(TICK_MS, () => !dead);
      }
    }
    stops.forEach((s, r) => show(r, windowAt(s)));
    sfx('spin');
    await sleepHere(reducedMotion() ? 0 : 250, () => !dead);

    owed.pay();
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${cherries} ${cherries === 1 ? 'cherry' : 'cherries'}. Three or more pay. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${cherries} cherries. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `${cherries} cherries! You win ${fmt(ret - stake)}.`;
      if (cherries >= 5) {
        coinShower(cherries === 6 ? 120 : 60);
        if (ret >= 10 * stake) winBanner(cherries === 6 ? 'SIX CHERRIES' : 'CHERRY WIN', ret - stake);
      } else {
        coinShower(30);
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
      { class: 'game cherryscatter' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'cs-reels', style: 'display:flex;gap:10px;justify-content:center;margin:18px 0' }, cells.map((col) => h('div', { class: 'cs-reel', style: 'display:flex;flex-direction:column;gap:8px' }, col))),
      message,
      h('div', { class: 'ck-pays' }, Object.entries(pay).map(([k, m]) => h('span', { class: 'ck-pay', text: `${k} cherries\u00a0· ${m}×` }))),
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
