// Flush Three: three cards dealt face up. All three the same suit pays 17.55:1; anything else loses. Return 96.02%, exact over all
// 22,100 three-card hands (tools/simulate-flushthree.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, allSameSuit, returnFor, suitOf } from './flushthree-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SYMS = ['♠', '♥', '♦', '♣'];
const DEAL_MS = 380;
const SIZE = 'width:84px;height:124px;padding:6px 8px;';

const cardEl = (c) => h('div', { class: 'hl-card flip-in' + (suitOf(c) === 1 || suitOf(c) === 2 ? ' red' : ''), style: SIZE, 'aria-label': `${RANK[c % 13]} of ${['spades', 'hearts', 'diamonds', 'clubs'][suitOf(c)]}` }, h('span', { class: 'hl-r', style: 'font-size:26px', text: RANK[c % 13] }), h('span', { class: 'hl-s', style: 'font-size:20px', text: SYMS[suitOf(c)] }));
const ghost = () => h('div', { class: 'hl-slot', style: 'width:84px;height:124px' }, h('div', { class: 'hl-card ghost', style: SIZE }));

/** The base game: all one suit pays 17.55 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountFlushThree(root, ctx, {
    pay: PAY,
    title: 'Flush Three',
    subtitle: 'Three cards · 96% return',
    note: 'Three cards. All three the same suit (1,144 of 22,100 hands) pays 17.55 to 1 on your stake, with the stake back. Mixed suits lose. The return is 96.02% on average.',
  });
}

/** Shared by Flush Three (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountFlushThree(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => deal());

  let slots = [ghost(), ghost(), ghost()];
  const rowEl = h('div', { class: 'hl-row', style: 'flex-wrap:nowrap;gap:10px' }, slots);
  const show = () => rowEl.replaceChildren(...slots);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal three cards. Same suit wins.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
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
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function deal() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    slots = [ghost(), ghost(), ghost()];
    show();
    const hand = shuffle(Array.from({ length: 52 }, (_, i) => i)).slice(0, 3);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = allSameSuit(hand[0], hand[1], hand[2]);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < 3; i++) {
      slots[i] = cardEl(hand[i]);
      show();
      sfx('card');
      if (!reducedMotion() && i < 2) await sleepHere(DEAL_MS, () => !dead);
    }
    if (dead) return;
    owed.pay();
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'Mixed suits. Not this time.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `A flush. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `A flush! You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('FLUSH', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game flushthree' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      rowEl,
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `All one suit · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Mixed suits · lose' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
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
