// Face Cards: three cards dealt face up. Two face cards pay 6:1; three pay 11.5:1; anything else loses. Return 96.06%, exact over
// all 22,100 hands (tools/simulate-faces.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, faceCount, returnFor } from './faces-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SYMS = ['♠', '♥', '♦', '♣'];
const DEAL_MS = 380;
const SIZE = 'width:84px;height:124px;padding:6px 8px;';

const cardEl = (c) => h('div', { class: 'hl-card flip-in' + (Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2 ? ' red' : ''), style: SIZE, 'aria-label': `${RANK[c % 13]} of ${['spades', 'hearts', 'diamonds', 'clubs'][Math.floor(c / 13)]}` }, h('span', { class: 'hl-r', style: 'font-size:26px', text: RANK[c % 13] }), h('span', { class: 'hl-s', style: 'font-size:20px', text: SYMS[Math.floor(c / 13)] }));
const ghost = () => h('div', { class: 'hl-slot', style: 'width:84px;height:124px' }, h('div', { class: 'hl-card ghost', style: SIZE }));

/** The base game: two faces pay 6 to 1 and three faces pay 11.5 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountFaceCards(root, ctx, {
    pay: PAY,
    title: 'Face Cards',
    subtitle: 'Three cards · 96% return',
    note: 'Three cards. Jacks, queens and kings are faces. Two faces pay 6 to 1 and three pay 11.5 to 1, with the stake back. Anything else loses. The return is 96.06% on average.',
  });
}

/** Shared by Face Cards (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountFaceCards(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => deal());

  let slots = [ghost(), ghost(), ghost()];
  const rowEl = h('div', { class: 'hl-row', style: 'flex-wrap:nowrap;gap:10px' }, slots);
  const show = () => rowEl.replaceChildren(...slots);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal three cards. Count the faces.' });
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
    const k = faceCount(hand);
    const ret = returnFor(stake, k, pay);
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
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${k} face card${k === 1 ? '' : 's'}. Need two or three. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${k} faces. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${k} faces! You win ${fmt(ret - stake)}.`;
      if (k === 3) {
        coinShower(70);
        if (ret >= 10 * stake) winBanner('ALL FACES', ret - stake);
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
      { class: 'game faces' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      rowEl,
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Two faces\u00a0· ${pay[2]}:1` }), h('span', { class: 'ck-pay', text: `Three faces\u00a0· ${pay[3]}:1` }), h('span', { class: 'ck-pay', text: 'Otherwise\u00a0· lose' })),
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
