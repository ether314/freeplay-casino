// Exactly Two: flip three coins. Exactly two heads pays 1.56:1; any other count loses. Return 96%, exact over all eight outcomes
// (tools/simulate-exactlytwo.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, exactlyTwo, headCount, returnFor } from './exactlytwo-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FLIP_MS = 700;

/** The base game: Exactly Two at 96%. */
/** The base game: Exactly Two at 96%. */
export function mount(root, ctx) {
  return mountExactlyTwo(root, ctx, {
    pay: PAY,
    title: 'Exactly Two',
    subtitle: 'Three coins · 96% return',
    note: 'Three fair coins. Exactly two heads (3 of 8 outcomes) pays 1.56 to 1 on your stake, with the stake back. Zero, one or three heads lose. The return is 96% on average.',
  });
}

/** Shared by Exactly Two (96%) and its player-favored variant: same coins and rule, different pay and labels. */
export function mountExactlyTwo(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => flip());

  const coinEls = [0, 1, 2].map(() => h('div', { class: 'coin3d', style: 'width:96px;height:96px' }, h('div', { class: 'coin-face front', style: 'font-size:40px', text: 'H' }), h('div', { class: 'coin-face back', style: 'font-size:40px', text: 'T' })));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then flip three coins. Exactly two heads wins.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const flipBtn = h('button', { class: 'btn btn-primary big', text: 'Flip', onclick: () => flip() });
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
    flipBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function flip() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Flipping…';
    const results = [randInt(2) === 0, randInt(2) === 0, randInt(2) === 0];
    sfx('flip');
    coinEls.forEach((c, i) => {
      c.style.transition = reducedMotion() ? 'none' : `transform ${FLIP_MS}ms cubic-bezier(.2,.7,.2,1)`;
      c.style.transform = `rotateX(${(4 * 360) + (results[i] ? 0 : 180)}deg)`;
    });
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = exactlyTwo(results[0], results[1], results[2]);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) await sleepHere(FLIP_MS, () => !dead);
    if (dead) return;
    owed.pay();
    const label = results.map((r) => (r ? 'H' : 'T')).join(' ');
    const heads = headCount(results[0], results[1], results[2]);
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. ${heads} heads, not two. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. Exactly two heads! You win ${fmt(ret - stake)}.`;
      coinShower(40);
      if (ret >= 10 * stake) winBanner('TWO HEADS', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game exactlytwo' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice', style: 'gap:18px' }, coinEls), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Exactly two heads · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Any other count · lose' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), flipBtn)),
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
