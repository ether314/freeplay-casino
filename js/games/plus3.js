// 21 Plus Three: your two cards and the dealer's up card make a three-card poker hand, which pays. A straight flush pays
// 40 to 1, three of a kind 30 to 1, a straight 9.16 to 1 and a flush 5 to 1; a pair returns the stake. Return 95.9964%,
// exact over every deal (tools/simulate-plus3.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RANKS, SUITS, rankOf, suitOf } from './cardrun-math.js';
import { PAY, NAMES, categoryOf, returnFor } from './plus3-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const DRAW_MS = 700;
// Card faces are sized inline, because the card styles in css/ belong to the other lanes.
const FACE = 'width:76px;height:108px;display:grid;place-items:center;border-radius:12px;background:#fffdf6;box-shadow:inset 0 0 0 2px #cdbb8a,0 10px 20px rgba(0,0,0,.4);font-family:var(--display);font-size:28px;line-height:1;';
const BACK = 'width:76px;height:108px;display:grid;place-items:center;border-radius:12px;background:repeating-linear-gradient(45deg,#2b2a6e 0 8px,#3f3e8f 8px 16px);box-shadow:0 10px 20px rgba(0,0,0,.4);';

/** The base game: a straight pays 9.16 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountPlus3(root, ctx, {
    table: PAY,
    title: '21 Plus Three',
    subtitle: 'Three cards · 96% return',
    note: "Your two cards and the dealer's up card make a three-card poker hand. A straight flush pays 40 to 1, three of a kind 30 to 1, a straight 9.16 to 1 and a flush 5 to 1. A pair returns your stake. Any other hand loses. An ace can be high or low in a straight. The return is 96.00% on average.",
  });
}

/** Shared by 21 Plus Three (96%) and its player-favored variant: same deal and hands, different straight pay and labels. */
export function mountPlus3(root, ctx, { table, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => deal());

  const backEl = () => h('div', { class: 'pr-back', style: BACK });
  const slots = [0, 1, 2].map(() => h('div', { class: 'pr-slot' }, backEl()));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const nameOf = (card) => RANKS[rankOf(card)] + SUITS[suitOf(card)];
  /** A face-up card: rank and suit, red for hearts and diamonds. */
  const faceEl = (card) => {
    const red = suitOf(card) === 1 || suitOf(card) === 2;
    return h('div', { class: 'pr-card', style: FACE + (red ? 'color:#b3261e;' : 'color:#1a1a1a;'), text: nameOf(card) });
  };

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

  /** Three different cards from a fresh 52-card deck: your two, then the dealer's up card. */
  function drawThree() {
    const a = randInt(52);
    let b = randInt(52);
    while (b === a) b = randInt(52);
    let c = randInt(52);
    while (c === a || c === b) c = randInt(52);
    return [a, b, c];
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
    slots.forEach((s) => s.replaceChildren(backEl()));
    const cards = drawThree();
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const [a, b, c] = cards;
    const ret = returnFor(stake, a, b, c, table);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < 3; i++) {
      if (!reducedMotion()) await sleepHere(DRAW_MS / 3, () => !dead);
      slots[i].replaceChildren(faceEl(cards[i]));
      sfx('flip');
    }
    const cat = categoryOf(a, b, c);
    owed.pay();
    const label = cards.map(nameOf).join(' · ');
    if (cat === 'pair') {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. A pair. Stake back.`;
    } else if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. ${NAMES[cat]}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. ${NAMES[cat]}! You win ${fmt(ret - stake)}.`;
      coinShower(cat === 'straightFlush' ? 120 : 60);
      if (ret >= 10 * stake) winBanner('21 PLUS THREE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game plus3' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'plus3-table', style: 'display:flex;gap:12px;justify-content:center;margin:14px 0' }, slots),
      message,
      h(
        'div',
        { class: 'ck-pays' },
        h('span', { class: 'ck-pay', text: `Straight flush · ${table.straightFlush}:1` }),
        h('span', { class: 'ck-pay', text: `Three of a kind · ${table.trips}:1` }),
        h('span', { class: 'ck-pay', text: `Straight · ${table.straight}:1` }),
        h('span', { class: 'ck-pay', text: `Flush · ${table.flush}:1` }),
        h('span', { class: 'ck-pay', text: 'Pair · stake back' }),
        h('span', { class: 'ck-pay', text: 'High card · lose' }),
      ),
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
