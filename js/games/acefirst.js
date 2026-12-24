// Ace First: turn cards over until the first ace. None or one card before it pays 3:1, two cards before it pays 4.33:1;
// three cards with no ace lose. Return 96.00%, exact over all C(52,4) placements (tools/simulate-acefirst.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, returnFor, isAce } from './acefirst-math.js';
import { RANKS, SUITS, rankOf, suitOf } from './cardrun-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FLIP_MS = 600;
const SHOW = 3; // cards turned at most: an ace among the first three, or none (three or more before it lose)
// Card faces are sized inline, because the card styles in css/ belong to the other lanes.
const FACE = 'width:84px;height:120px;display:grid;place-items:center;border-radius:12px;background:#fffdf6;box-shadow:inset 0 0 0 2px #cdbb8a,0 10px 20px rgba(0,0,0,.4);font-family:var(--display);font-size:30px;line-height:1;';
const BACK = 'width:84px;height:120px;display:grid;place-items:center;border-radius:12px;background:repeating-linear-gradient(45deg,#2b2a6e 0 8px,#3f3e8f 8px 16px);box-shadow:0 10px 20px rgba(0,0,0,.4);';

const backEl = () => h('div', { class: 'af-back', style: BACK });

/** A face-up card: rank and suit, red for hearts and diamonds. */
const faceEl = (card) => {
  const red = suitOf(card) === 1 || suitOf(card) === 2;
  return h('div', { class: 'af-card', style: FACE + (red ? 'color:#b3261e;' : 'color:#1a1a1a;'), text: RANKS[rankOf(card)] + SUITS[suitOf(card)] });
};

/** The base game: 3:1 and 4.33:1 profits, a 96% return. */
export function mount(root, ctx) {
  return mountAceFirst(root, ctx, {
    pay: PAY,
    title: 'Ace First',
    subtitle: 'Turn cards · 96% return',
    note: 'Cards are turned one at a time until the first ace. An ace first pays 3\u00a0to\u00a01, an ace after one card pays 3\u00a0to\u00a01, an ace after two cards pays 4.33\u00a0to\u00a01, all on your stake, with the stake back. Three cards with no ace lose. The return is 96.00% on average.',
  });
}

/** Shared by Ace First (96%) and Ace First Boost (about 102%): same cards and rule, different payouts and labels. */
export function mountAceFirst(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false; // set by unmount: a deal still turning cards must not play its effects on a later screen
  const offSpace = onSpace(() => deal());

  const slots = [0, 1, 2].map(() => h('div', { class: 'af-slot' }, backEl()));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. Turn cards until the first ace.' });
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

  /** The first three cards of a shuffled 52-card deck, drawn one at a time without replacement. */
  function drawCards(count) {
    const remaining = Array.from({ length: 52 }, (_, i) => i);
    const drawn = [];
    for (let i = 0; i < count; i++) drawn.push(remaining.splice(randInt(remaining.length), 1)[0]);
    return drawn;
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
    message.textContent = 'Turning cards…';
    slots.forEach((s) => s.replaceChildren(backEl()));
    const cards = drawCards(SHOW);
    const first = cards.findIndex(isAce); // where the first ace falls decides the round: -1 when there is none
    const ret = returnFor(stake, first, pay);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // Turn cards one at a time and stop at the first ace.
    let turned = 0;
    for (let i = 0; i < SHOW; i++) {
      if (!reducedMotion()) await sleepHere(FLIP_MS, () => !dead);
      slots[i].replaceChildren(faceEl(cards[i]));
      sfx('flip');
      turned = i + 1;
      if (isAce(cards[i])) break;
    }
    const countBefore = first;
    owed.pay();
    const label = cards.slice(0, turned).map((c) => RANKS[rankOf(c)] + SUITS[suitOf(c)]).join(' · ');
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. No ace in the first three cards. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      const when = ['The first card is an ace', 'Ace after one card', 'Ace after two cards'][countBefore];
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. ${when}! You win ${fmt(ret - stake)}.`;
      coinShower(40);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game acefirst' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'af-table', style: 'display:flex;gap:12px;justify-content:center;margin:18px 0' }, slots),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Ace first · ${pay[0]}:1` }), h('span', { class: 'ck-pay', text: `One card, then an ace · ${pay[1]}:1` }), h('span', { class: 'ck-pay', text: `Two cards, then an ace · ${pay[2]}:1` })),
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
