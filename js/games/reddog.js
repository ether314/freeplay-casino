// Red Dog: two cards face up. Same rank pays 5:1, adjacent ranks push, otherwise a third card can land between them
// for a spread that pays by the gap. Rules and spread are in reddog-math.js; tools/simulate-reddog.mjs enumerates every
// three-card draw: 96.0014%.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { resolve, returnFor, SPREAD, SAME_RANK, BOOST_SPREAD, BOOST_SAME_RANK } from './reddog-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const SUITS = ['♠', '♥', '♦', '♣'];
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const CARD_MS = 380;
// Cards are sized inline to fit a phone row (the card styles in css/hilo.css are for one big card).
const SIZE = 'width:78px;height:116px;padding:6px 8px;';

const cardEl = (c) => h('div', { class: 'hl-card flip-in' + (Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2 ? ' red' : ''), style: SIZE, 'aria-label': `${RANK[c % 13]} of ${['spades', 'hearts', 'diamonds', 'clubs'][Math.floor(c / 13)]}` }, h('span', { class: 'hl-r', style: 'font-size:28px', text: RANK[c % 13] }), h('span', { class: 'hl-s', style: 'font-size:22px', text: SUITS[Math.floor(c / 13)] }));
const ghost = () => h('div', { class: 'hl-slot', style: 'width:78px;height:116px' }, h('div', { class: 'hl-card ghost', style: SIZE }));

/** Shared by Red Dog (96%) and Red Dog Boost (102%): same table, different spread, same-rank payout and labels. */
export function mountRedDog(root, ctx, { spread, same, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => deal());

  let slots = [ghost(), ghost(), ghost()];
  const rowEl = h('div', { class: 'hl-row', style: 'flex-wrap:nowrap;gap:10px' }, slots);
  const show = () => rowEl.replaceChildren(...slots);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal two cards.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payRows = [`Same rank · ${same}:1`, 'Adjacent ranks · push', `Gap 1 · ${spread[1]}:1`, `Gap 2 · ${spread[2]}:1`, `Gap 3 · ${spread[3]}:1`, `Gap 4+ · up to ${spread[4]}:1`, 'Outside or on an edge · lose'].map((text) => h('span', { class: 'ck-pay', text }));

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
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i));
    const [c1, c2, c3] = deck;
    const first = resolve(c1, c2, -1, spread, same);
    // A third card is drawn only when the first two can spread (not a same rank, not adjacent).
    const third = first.kind !== 'same' && first.kind !== 'push';
    const res = third ? resolve(c1, c2, c3, spread, same) : first;
    const ret = returnFor(stake, res);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    const reveal = (i, c) => {
      slots[i] = cardEl(c);
      show();
    };
    reveal(0, c1);
    sfx('card');
    await sleepHere(CARD_MS, () => !dead);
    reveal(1, c2);
    sfx('card');
    await sleepHere(CARD_MS, () => !dead);
    if (third) {
      await sleepHere(reducedMotion() ? 0 : 300, () => !dead);
      reveal(2, c3);
      sfx('card');
      await sleepHere(CARD_MS, () => !dead);
    }
    owed.pay();
    const name = { same: 'Same rank', push: 'Adjacent ranks, push', spread: 'Spread', lose: 'Outside the pair' }[res.kind];
    if (res.kind === 'push') {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = 'Adjacent ranks. Your stake comes back.';
    } else if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${name}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${name}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `${name}! You win ${fmt(ret - stake)}.`;
      if (res.mult >= 3) {
        coinShower(70);
        if (ret >= 10 * stake) winBanner(res.kind === 'same' ? 'RED DOG' : 'BIG SPREAD', ret - stake);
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
      { class: 'game reddog' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      rowEl,
      message,
      h('div', { class: 'ck-pays' }, payRows),
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn),
      ),
      // the pills name gaps 1 to 3; the wider ones pay too, each its own rate
      h('p', { class: 'hint', text: `${note} Wider gaps pay less: ${spread.slice(4).map((v, i) => `gap ${i + 4} ${v}:1`).join(', ')}.` }),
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

export function mount(root, ctx) {
  return mountRedDog(root, ctx, {
    spread: SPREAD,
    same: SAME_RANK,
    title: 'Red Dog',
    subtitle: 'Card spread · 96% return',
    note: 'Two cards, then a third if the first two can spread. Your third card has to land strictly between them. The narrower the gap, the bigger the payout. Return is 96% on average.',
  });
}
