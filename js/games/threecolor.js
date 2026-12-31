// Three of a Color: three cards, all one color wins 3.08 to 1 (the stake back too). Return 96.0000%, exact over all 132,600
// deals (tools/simulate-threecolor.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RANKS, SUITS, rankOf, suitOf } from './cardrun-math.js';
import { PAY, colorOf, allSameColor, returnFor } from './threecolor-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const DRAW_MS = 700;
// Card faces are sized inline, because the card styles in css/ belong to the other lanes.
const FACE = 'width:76px;height:108px;display:grid;place-items:center;border-radius:12px;background:#fffdf6;box-shadow:inset 0 0 0 2px #cdbb8a,0 10px 20px rgba(0,0,0,.4);font-family:var(--display);font-size:28px;line-height:1;';
const BACK = 'width:76px;height:108px;display:grid;place-items:center;border-radius:12px;background:repeating-linear-gradient(45deg,#2b2a6e 0 8px,#3f3e8f 8px 16px);box-shadow:0 10px 20px rgba(0,0,0,.4);';
const COLOR_NAMES = ['black', 'red'];

/** The base game: three cards of one color pay 3.08 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountThreeColor(root, ctx, {
    pay: PAY,
    title: 'Three of a Color',
    subtitle: 'Three cards · 96% return',
    note: 'Three cards are dealt from a fresh deck. If all three are the same color (red: hearts or diamonds; black: spades or clubs) it pays 3.08 to 1 on your stake, with the stake back. Anything else loses. The return is 96.00% on average.',
  });
}

/** Shared by Three of a Color (96%) and its player-favored variant: same deal and rule, different pay and labels. */
export function mountThreeColor(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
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
    const red = colorOf(card) === 1;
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

  /** Three different cards from a fresh 52-card deck. */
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
    const ret = returnFor(stake, a, b, c, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < 3; i++) {
      if (!reducedMotion()) await sleepHere(DRAW_MS / 3, () => !dead);
      slots[i].replaceChildren(faceEl(cards[i]));
      sfx('flip');
    }
    const won = allSameColor(a, b, c);
    owed.pay();
    const label = cards.map(nameOf).join(' · ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Not all one color. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. All ${COLOR_NAMES[colorOf(a)]}! You win ${fmt(ret - stake)}.`;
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
      { class: 'game threecolor' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'tc-table', style: 'display:flex;gap:12px;justify-content:center;margin:14px 0' }, slots),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `All one color · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Anything else · lose' })),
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
