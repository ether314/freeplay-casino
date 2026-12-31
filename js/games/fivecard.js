// Five Card Deal: five cards are dealt face up from a fresh deck and paid by the best hand they make.
// No draw and no choices. Paytable and hand ranks are in fivecard-math.js; checked in tools/simulate-fivecard.mjs: 96.1768%.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { classify, returnFor, RANK_LABEL, PAY, HAND } from './fivecard-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const SUITS = ['♠', '♥', '♦', '♣'];
const DEAL_MS = 220;

// Five cards must fit one row at 390px, so the hand is sized inline (the card styles in css/hilo.css are for one big card).
const SIZE = 'width:64px;height:92px;padding:6px 7px;';
const cardEl = (c) => h('div', { class: 'hl-card flip-in' + (Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2 ? ' red' : ''), style: SIZE, 'aria-label': `${RANK_LABEL[c % 13]} of ${['spades', 'hearts', 'diamonds', 'clubs'][Math.floor(c / 13)]}` }, h('span', { class: 'hl-r', style: 'font-size:24px', text: RANK_LABEL[c % 13] }), h('span', { class: 'hl-s', style: 'font-size:20px', text: SUITS[Math.floor(c / 13)] }));

/** The base game: a pair of jacks or better pays 2 to 1, and the higher hands pay more, a 96% return. */
export function mount(root, ctx) {
  return mountFiveCardDeal(root, ctx, {
    pay: PAY,
    title: 'Five Card Deal',
    subtitle: 'Best five-card hand · 96.18% return',
    note: 'Five cards, no draw. A pair pays only when it is jacks or better; a pair below jacks loses, like high card. Every deal is random from your browser\u2019s crypto RNG.',
  });
}

/** Shared by Five Card Deal (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountFiveCardDeal(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => deal());

  const slots = [0, 1, 2, 3, 4].map(() => h('div', { class: 'hl-slot', style: 'width:64px;height:92px' }, h('div', { class: 'hl-card ghost', style: SIZE })));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal five cards.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payRows = ['PAIR', 'TWO_PAIR', 'TRIPS', 'STRAIGHT', 'FLUSH', 'FULL', 'QUADS', 'STRAIGHT_FLUSH'].map((k) => h('span', { class: 'ck-pay', text: `${HAND[k]}\u00a0· ${pay[k]}:1` }));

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
    const hand = shuffle(Array.from({ length: 52 }, (_, i) => i)).slice(0, 5);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const { key, name } = classify(hand);
    const ret = returnFor(stake, key, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < 5; i++) {
      slots[i].replaceChildren(cardEl(hand[i]));
      sfx('card');
      await sleepHere(DEAL_MS, () => !dead);
    }
    if (dead) return;
    owed.pay();
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${name}. Not a paying hand this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${name}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `${name}! You win ${fmt(ret - stake)}.`;
      if (pay[key] >= 40) {
        coinShower(90);
        if (ret >= 10 * stake) winBanner(key === 'STRAIGHT_FLUSH' ? 'STRAIGHT FLUSH' : 'BIG HAND', ret - stake);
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
      { class: 'game fivecard' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'hl-row fc-hand', style: 'flex-wrap:nowrap;gap:6px' }, slots),
      message,
      h('div', { class: 'ck-pays fc-pays' }, payRows),
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn),
      ),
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
