// Quad Heads: four coins are flipped. All four heads pays 14.36:1; anything else loses. Return 96%, exact over all sixteen outcomes
// (tools/simulate-quadheads.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, allFourHeads, returnFor } from './quadheads-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FLIP_MS = 700;

/** The base game: four heads pays 14.36:1, a 96% return. */
export function mount(root, ctx) {
  return mountQuadHeads(root, ctx, {
    pay: PAY,
    title: 'Quad Heads',
    subtitle: 'Four coins · 96% return',
    note: 'Four fair coins. All four heads (1 in 16) pays 14.36 to 1 on your stake, with the stake back. Anything else loses. The return is 96% on average.',
  });
}

/** Shared by Quad Heads (96%) and Quad Heads Boost (102%): same coins and rule, different pay and labels. */
export function mountQuadHeads(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => flip());

  const coinEls = [0, 1, 2, 3].map(() => h('div', { class: 'coin3d', style: 'width:72px;height:72px' }, h('div', { class: 'coin-face front', style: 'font-size:30px', text: 'H' }), h('div', { class: 'coin-face back', style: 'font-size:30px', text: 'T' })));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then flip four coins. All four heads wins.' });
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
    const results = [randInt(2) === 0, randInt(2) === 0, randInt(2) === 0, randInt(2) === 0];
    sfx('flip');
    coinEls.forEach((c, i) => {
      c.style.transition = reducedMotion() ? 'none' : `transform ${FLIP_MS}ms cubic-bezier(.2,.7,.2,1)`;
      c.style.transform = `rotateX(${(4 * 360) + (results[i] ? 0 : 180)}deg)`;
    });
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = allFourHeads(results[0], results[1], results[2], results[3]);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) await sleepHere(FLIP_MS, () => !dead);
    owed.pay();
    const label = results.map((r) => (r ? 'H' : 'T')).join(' ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Not four heads. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. Four heads! You win ${fmt(ret - stake)}.`;
      coinShower(100);
      if (ret >= 10 * stake) winBanner('QUAD HEADS', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game quadheads' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice', style: 'gap:12px' }, coinEls), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Four heads · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Anything else · lose' })),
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
