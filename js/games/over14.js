// Over Fourteen: two cards dealt face up. Values (ace 1, king 13) that add to 15 or more pay 1.08:1; otherwise the stake is lost.
// Return 96.00%, exact over all 2,652 ordered pairs (tools/simulate-over14.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, isOver14, returnFor } from './over14-math.js';
import { valueOf } from './thirteen-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SYMS = ['♠', '♥', '♦', '♣'];
const SIZE = 'width:96px;height:140px;padding:8px 10px;';

const cardEl = (c) => h('div', { class: 'hl-card flip-in' + (Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2 ? ' red' : ''), style: SIZE, 'aria-label': `${RANK[c % 13]} of ${['spades', 'hearts', 'diamonds', 'clubs'][Math.floor(c / 13)]}` }, h('span', { class: 'hl-r', style: 'font-size:30px', text: RANK[c % 13] }), h('span', { class: 'hl-s', style: 'font-size:26px', text: SYMS[Math.floor(c / 13)] }));
const ghost = () => h('div', { class: 'hl-slot', style: 'width:96px;height:140px' }, h('div', { class: 'hl-card ghost', style: SIZE }));

/** The base game: a total of 15 or more pays 1.08\u00a0to\u00a01, a 96% return. */
export function mount(root, ctx) {
  return mountOver14(root, ctx, {
    pay: PAY,
    title: 'Over Fourteen',
    subtitle: 'Two cards · 96% return',
    note: 'Two cards. Ace is 1, two to ten are face value, jack 11, queen 12, king 13. A total of 15 or more pays 1.08\u00a0to\u00a01 on your stake, with the stake back. Under 15 loses. The return is 96.00% on average.',
  });
}

/** Shared by Over Fourteen (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountOver14(root, ctx, { pay, title, subtitle, note, hitLabel = `Values total 15 or more · ${pay}:1`, missLabel = 'Otherwise · lose' }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => deal());

  let slots = [ghost(), ghost()];
  const rowEl = h('div', { class: 'hl-row', style: 'flex-wrap:nowrap;gap:14px' }, slots);
  const show = () => rowEl.replaceChildren(...slots);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal two cards. Reach 15.' });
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
    const won = isOver14(c1, c2);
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
    const total = valueOf(c1) + valueOf(c2);
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `Total ${total}. Under 15. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Total ${total}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Total ${total}! You win ${fmt(ret - stake)}.`;
      if (total >= 25) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('OVER FOURTEEN', ret - stake);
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
      { class: 'game over14' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      rowEl,
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: hitLabel }), h('span', { class: 'ck-pay', text: missLabel })),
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
