// Heads and Red: flip a coin and draw a card. Heads with a red card pays 2.84:1; anything else loses. Return 96%, exact over all 104
// combinations (tools/simulate-headsred.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, isRed, headsAndRed, returnFor } from './headsred-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SYMS = ['♠', '♥', '♦', '♣'];

/** The base game: Heads and Red at 96%. */
export function mount(root, ctx) {
  return mountHeadsandRed(root, ctx, {
    pay: PAY,
    title: 'Heads and Red',
    subtitle: 'Coin and card · 96% return',
    note: 'One coin and one card. Heads with a red card (hearts or diamonds, one in four combinations) pays 2.84\u00a0to\u00a01 on your stake, with the stake back. Anything else loses. The return is 96% on average.',
  });
}

/** Shared by Heads and Red (96%) and its player-favored variant: same coins and rule, different pay and labels. */
export function mountHeadsandRed(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => play());

  const coinEl = h('div', { class: 'coin3d', style: 'width:96px;height:96px' }, h('div', { class: 'coin-face front', style: 'font-size:40px', text: 'H' }), h('div', { class: 'coin-face back', style: 'font-size:40px', text: 'T' }));
  const cardSlot = h('div', { class: 'hl-slot', style: 'width:96px;height:140px' }, h('div', { class: 'hl-card ghost', style: 'width:96px;height:140px' }));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then play. Heads with a red card wins.' });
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
    message.textContent = 'Flipping…';
    const heads = randInt(2) === 0;
    const card = randInt(52);
    coinEl.style.transition = reducedMotion() ? 'none' : 'transform 700ms cubic-bezier(.2,.7,.2,1)';
    coinEl.style.transform = `rotateX(${4 * 360 + (heads ? 0 : 180)}deg)`;
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = headsAndRed(heads, card);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) await sleepHere(700, () => !dead);
    const rank = RANK[card % 13];
    const suit = SYMS[Math.floor(card / 13)];
    cardSlot.replaceChildren(h('div', { class: 'hl-card flip-in' + (isRed(card) ? ' red' : ''), style: 'width:96px;height:140px' }, h('span', { class: 'hl-r', text: rank }), h('span', { class: 'hl-s', text: suit })));
    if (dead) return;
    owed.pay();
    const label = `${heads ? 'Heads' : 'Tails'} · ${rank}${suit}`;
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Not heads with red. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. Heads and red! You win ${fmt(ret - stake)}.`;
      coinShower(40);
      if (ret >= 10 * stake) winBanner('HEADS AND RED', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game headsred' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'hl-row', style: 'gap:18px;justify-content:center' }, coinEl, cardSlot), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Heads and a red card · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Anything else · lose' })),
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
