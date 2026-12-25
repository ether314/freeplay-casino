// Five Card Aces: five cards dealt face up. Two aces pay 18:1, three pay 100:1, four pay 1,500:1; anything else loses. Return
// 96.17%, exact over all 2,598,960 hands (tools/simulate-aces5.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, aceCount, returnFor } from './aces5-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SYMS = ['♠', '♥', '♦', '♣'];
const DEAL_MS = 220;
const SIZE = 'width:64px;height:92px;padding:6px 7px;';

const cardEl = (c) => h('div', { class: 'hl-card flip-in' + (Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2 ? ' red' : ''), style: SIZE, 'aria-label': `${RANK[c % 13]} of ${['spades', 'hearts', 'diamonds', 'clubs'][Math.floor(c / 13)]}` }, h('span', { class: 'hl-r', style: 'font-size:24px', text: RANK[c % 13] }), h('span', { class: 'hl-s', style: 'font-size:20px', text: SYMS[Math.floor(c / 13)] }));
const emptySlot = () => h('div', { class: 'hl-slot', style: 'width:64px;height:92px' }, h('div', { class: 'hl-card ghost', style: SIZE }));

/** The base game: two aces pay 18 to 1, three 100 to 1 and four 1,500 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountFiveCardAces(root, ctx, {
    pay: PAY,
    title: 'Five Card Aces',
    subtitle: 'Five cards · 96% return',
    note: 'Five cards from a full deck. Two aces pay 18 to 1, three pay 100 to 1 and four pay 1,500 to 1, with the stake back. Anything else loses. The return is 96.17% on average.',
  });
}

/** Shared by Five Card Aces (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountFiveCardAces(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => deal());

  let slots = [0, 1, 2, 3, 4].map(emptySlot);
  const rowEl = h('div', { class: 'hl-row', style: 'flex-wrap:nowrap;gap:6px' }, slots);
  const show = () => rowEl.replaceChildren(...slots);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal five cards. Hunt for aces.' });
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
    slots = [0, 1, 2, 3, 4].map(emptySlot);
    show();
    const hand = shuffle(Array.from({ length: 52 }, (_, i) => i)).slice(0, 5);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const k = aceCount(hand);
    const ret = returnFor(stake, k, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < 5; i++) {
      slots[i] = h('div', { class: 'hl-slot', style: 'width:64px;height:92px' }, cardEl(hand[i]));
      show();
      sfx('card');
      if (!reducedMotion()) await sleepHere(DEAL_MS, () => !dead);
    }
    owed.pay();
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${k} ace${k === 1 ? '' : 's'}. Need two or more. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${k} aces. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${k} aces! You win ${fmt(ret - stake)}.`;
      if (k >= 3) {
        coinShower(k === 4 ? 150 : 90);
        if (ret >= 10 * stake) winBanner(k === 4 ? 'FOUR ACES' : 'THREE ACES', ret - stake);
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
      { class: 'game aces5' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      rowEl,
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Two aces\u00a0· ${pay[2]}:1` }), h('span', { class: 'ck-pay', text: `Three aces\u00a0· ${pay[3]}:1` }), h('span', { class: 'ck-pay', text: `Four aces\u00a0· ${pay[4].toLocaleString("en-US", { maximumFractionDigits: 2 })}:1` })),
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
