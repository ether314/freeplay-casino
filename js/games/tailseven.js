// Tails and Even: flip a coin and roll a die. Tails with an even face pays 2.84:1; anything else loses. Return 96%, exact over all
// twelve combinations (tools/simulate-tailseven.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, tailsAndEven, returnFor } from './tailseven-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** The base game: Tails and Even at 96%. */
export function mount(root, ctx) {
  return mountTailsandEven(root, ctx, {
    pay: PAY,
    hitLabel: `Tails, 2, 4 or 6 · ${PAY}:1`,
    title: 'Tails and Even',
    subtitle: 'Coin and die · 96% return',
    note: 'One coin and one die. Tails with a 2, 4 or 6 (3 of 12 combinations) pays 2.84 to 1 on your stake, with the stake back. Anything else loses. The return is 96% on average.',
  });
}

/** Shared by Tails and Even (96%) and its player-favored variant: same coins and rule, different pay and labels. */
export function mountTailsandEven(root, ctx, { pay, title, subtitle, note, hitLabel = `Tails and a 2, 4 or 6 · ${pay}:1`, missLabel = 'Anything else · lose' }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => play());

  const coinEl = h('div', { class: 'coin3d', style: 'width:96px;height:96px' }, h('div', { class: 'coin-face front', style: 'font-size:40px', text: 'H' }), h('div', { class: 'coin-face back', style: 'font-size:40px', text: 'T' }));
  const dieEl = h('div', { class: 'ck-die', text: FACES[0] });
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then play. Tails with an even face wins.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const playBtn = h('button', { class: 'btn btn-primary big', text: 'Play', onclick: () => play() });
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
    playBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function play() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Flipping and rolling…';
    const heads = randInt(2) === 0;
    const face = randInt(6) + 1;
    coinEl.style.transition = reducedMotion() ? 'none' : 'transform 700ms cubic-bezier(.2,.7,.2,1)';
    coinEl.style.transform = `rotateX(${4 * 360 + (heads ? 0 : 180)}deg)`;
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = tailsAndEven(heads, face);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    if (!reducedMotion()) {
      for (let i = 0; i < 8; i++) {
        dieEl.textContent = FACES[randInt(6)];
        await sleepHere(ROLL_MS / 8, () => !dead);
      }
    }
    dieEl.textContent = FACES[face - 1];
    owed.pay();
    const label = `${heads ? 'Heads' : 'Tails'} · ${face}`;
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Not tails with an even face. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. Tails and even! You win ${fmt(ret - stake)}.`;
      coinShower(40);
      if (ret >= 10 * stake) winBanner('TAILS AND EVEN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game tailseven' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice', style: 'gap:18px' }, coinEl, dieEl), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: hitLabel }), h('span', { class: 'ck-pay', text: missLabel })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), playBtn)),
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
