// Card Run: deal three different cards. Three consecutive ranks (ace high, no wrap) pays 29.14:1; anything else loses.
// Return 96.01%, exact over all 22,100 hands (tools/simulate-cardrun.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, RANKS, SUITS, rankOf, suitOf, isRun, returnFor } from './cardrun-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const DEAL_MS = 700;
// Card faces are sized inline, because the card styles in css/ belong to the other lanes.
const FACE = 'width:84px;height:120px;display:grid;place-items:center;border-radius:12px;background:#fffdf6;box-shadow:inset 0 0 0 2px #cdbb8a,0 10px 20px rgba(0,0,0,.4);font-family:var(--display);font-size:30px;line-height:1;';
const BACK = 'width:84px;height:120px;display:grid;place-items:center;border-radius:12px;background:repeating-linear-gradient(45deg,#2b2a6e 0 8px,#3f3e8f 8px 16px);box-shadow:0 10px 20px rgba(0,0,0,.4);';

/** A face-up card: rank and suit, red for hearts and diamonds. */
const faceEl = (card) => {
  const red = suitOf(card) === 1 || suitOf(card) === 2;
  return h('div', { class: 'cr-card', style: FACE + (red ? 'color:#b3261e;' : 'color:#1a1a1a;'), text: RANKS[rankOf(card)] + SUITS[suitOf(card)] });
};

const backEl = () => h('div', { class: 'cr-back', style: BACK });

/** The base game: 29.14:1 on a run, a 96% return. */
export function mount(root, ctx) {
  return mountCardRun(root, ctx, {
    pay: PAY,
    title: 'Card Run',
    subtitle: 'Three cards · 96% return',
    note: 'Three different cards, ace high, no wrap. Three consecutive ranks in any suits (704 of 22,100 hands) pays 29.14 to 1 on your stake, with the stake back. The return is 96.01% on average.',
  });
}

/** Shared by Card Run (96%) and Card Run Boost (102%): same cards and rule, different payout and labels. */
export function mountCardRun(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => roll());

  const slots = [0, 1, 2].map(() => h('div', { class: 'cr-slot' }, backEl()));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. Three cards in a row win.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => roll() });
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
    rollBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  /** Three different cards from a 52-card deck. */
  function dealCards() {
    const cards = [];
    while (cards.length < 3) {
      const c = randInt(52);
      if (!cards.includes(c)) cards.push(c);
    }
    return cards;
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    slots.forEach((s) => s.replaceChildren(backEl()));
    const cards = dealCards();
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = isRun(cards[0], cards[1], cards[2]);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < 3; i++) {
      if (!reducedMotion()) await sleepHere(DEAL_MS / 3, () => !dead);
      slots[i].replaceChildren(faceEl(cards[i]));
      sfx('flip');
    }
    owed.pay();
    const label = cards.map((c) => RANKS[rankOf(c)] + SUITS[suitOf(c)]).join(' · ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Not a run. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. A run! You win ${fmt(ret - stake)}.`;
      coinShower(60);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game cardrun' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'cr-table', style: 'display:flex;gap:12px;justify-content:center;margin:18px 0' }, slots),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Three in a row · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Anything else · lose' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn)),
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
