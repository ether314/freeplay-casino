// Ace or King: one card from a fresh deck. An ace or a king pays 5.24:1; anything else loses. Return 96%, exact over all 52 cards
// (tools/simulate-aceorking.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, isAceOrKing, returnFor } from './aceorking-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SYMS = ['♠', '♥', '♦', '♣'];
const FLIP_MS = 600;

/** The base game: Ace or King at 96%. */
export function mount(root, ctx) {
  return mountAceorKing(root, ctx, {
    pay: PAY,
    title: 'Ace or King',
    subtitle: 'One card · 96% return',
    note: 'One card from a full deck. Eight of the 52 are aces or kings. Either pays 5.24 to 1 on your stake, with the stake back. Any other card loses. The return is 96% on average.',
  });
}

/** Shared by Ace or King (96%) and its player-favored variant: same coins and rule, different pay and labels. */
export function mountAceorKing(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => draw());

  const slot = h('div', { class: 'hl-slot', style: 'width:110px;height:160px' }, h('div', { class: 'hl-card ghost', style: 'width:110px;height:160px' }));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw. An ace or a king wins.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const drawBtn = h('button', { class: 'btn btn-primary big', text: 'Draw', onclick: () => draw() });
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
    drawBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function draw() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Drawing…';
    const card = randInt(52);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = isAceOrKing(card);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) await sleepHere(FLIP_MS / 2, () => !dead);
    const rank = RANK[card % 13];
    const suit = SYMS[Math.floor(card / 13)];
    const red = Math.floor(card / 13) === 1 || Math.floor(card / 13) === 2;
    slot.replaceChildren(h('div', { class: 'hl-card flip-in' + (red ? ' red' : ''), style: 'width:110px;height:160px' }, h('span', { class: 'hl-r', text: rank }), h('span', { class: 'hl-s', text: suit })));
    if (!reducedMotion()) await sleepHere(FLIP_MS / 2, () => !dead);
    owed.pay();
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${rank}${suit}. Not an ace or king. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${rank}${suit}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${rank}${suit}! You win ${fmt(ret - stake)}.`;
      coinShower(50);
      if (ret >= 10 * stake) winBanner('ACE OR KING', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game aceorking' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'hl-row', style: 'justify-content:center' }, slot),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `An ace or a king · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Any other card · lose' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), drawBtn)),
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
