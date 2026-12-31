// Pair Parity: two cards dealt face up. Values that are both odd or both even pay 0.95:1; otherwise the stake is lost.
// Return 96.18%, exact over all 2,652 ordered pairs (tools/simulate-pairparity.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, sameParity, returnFor } from './pairparity-math.js';
import { valueOf } from './thirteen-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SYMS = ['♠', '♥', '♦', '♣'];
const SIZE = 'width:96px;height:140px;padding:8px 10px;';

const cardEl = (c) => h('div', { class: 'hl-card flip-in' + (Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2 ? ' red' : ''), style: SIZE, 'aria-label': `${RANK[c % 13]} of ${['spades', 'hearts', 'diamonds', 'clubs'][Math.floor(c / 13)]}` }, h('span', { class: 'hl-r', style: 'font-size:30px', text: RANK[c % 13] }), h('span', { class: 'hl-s', style: 'font-size:26px', text: SYMS[Math.floor(c / 13)] }));
const ghost = () => h('div', { class: 'hl-slot', style: 'width:96px;height:140px' }, h('div', { class: 'hl-card ghost', style: SIZE }));

/** The base game: both odd or both even pays 0.95 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountPairParity(root, ctx, {
    pay: PAY,
    title: 'Pair Parity',
    subtitle: 'Two cards · 96% return',
    note: 'Two cards. Ace is 1, two to ten are face value, jack 11, queen 12, king 13. Both values odd, or both even, pays 0.95 to 1 on your stake, with the stake back. Mixed loses. The return is 96.18% on average.',
  });
}

/** Shared by Pair Parity (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountPairParity(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => deal());

  let slots = [ghost(), ghost()];
  const rowEl = h('div', { class: 'hl-row', style: 'flex-wrap:nowrap;gap:14px' }, slots);
  const show = () => rowEl.replaceChildren(...slots);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal two cards. Match the parity.' });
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
    slots = [ghost(), ghost()];
    show();
    const [c1, c2] = shuffle(Array.from({ length: 52 }, (_, i) => i));
    slots[0] = cardEl(c1);
    show();
    sfx('card');
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = sameParity(c1, c2);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    await sleepHere(reducedMotion() ? 0 : 320, () => !dead);
    slots[1] = cardEl(c2);
    show();
    sfx('card');
    await sleepHere(reducedMotion() ? 0 : 320, () => !dead);
    owed.pay();
    const kind = valueOf(c1) % 2 === 1 ? 'odd' : 'even';
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'Mixed parity. Not this time.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Both ${kind}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Both ${kind}! You win ${fmt(ret - stake)}.`;
      coinShower(40);
      if (ret >= 10 * stake) winBanner('PAIR', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game pairparity' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      rowEl,
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Both odd or both even · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Mixed · lose' })),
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
