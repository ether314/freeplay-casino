// Pick a Color: choose red or black, then draw two cards from a fresh deck. Both cards your color pays 2.92:1; anything else loses.
// Return 96.08%, exact over both colors and every pair of cards (tools/simulate-pickcolor.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RANKS, SUITS, rankOf, suitOf } from './cardrun-math.js';
import { PAY, bothColor, returnFor } from './pickcolor-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const DRAW_MS = 700;
const CHOICES = ['Black ♠♣', 'Red ♥♦'];
const COLOR_NAMES = ['black', 'red'];
// Card faces are sized inline, because the card styles in css/ belong to the other lanes.
const FACE = 'width:76px;height:108px;display:grid;place-items:center;border-radius:12px;background:#fffdf6;box-shadow:inset 0 0 0 2px #cdbb8a,0 10px 20px rgba(0,0,0,.4);font-family:var(--display);font-size:28px;line-height:1;';
const BACK = 'width:76px;height:108px;display:grid;place-items:center;border-radius:12px;background:repeating-linear-gradient(45deg,#2b2a6e 0 8px,#3f3e8f 8px 16px);box-shadow:0 10px 20px rgba(0,0,0,.4);';

/** The base game: both cards your color pays 2.92:1, a 96% return. */
export function mount(root, ctx) {
  return mountPickColor(root, ctx, {
    pay: PAY,
    title: 'Pick a Color',
    subtitle: 'Two cards · 96% return',
    note: 'Choose red or black. Two cards are drawn from a fresh deck: if both are your color (half the deck, 650 of the 2,652 ordered pairs, about 1 in 4) it pays 2.92 to 1 on your stake, with the stake back. Anything else loses. The return is 96.08% on average.',
  });
}

/** Shared by Pick a Color (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountPickColor(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let chosen = -1; // color index 0 black, 1 red; -1 = none yet
  const offSpace = onSpace(() => deal());

  const backEl = () => h('div', { class: 'pr-back', style: BACK });
  const slots = [0, 1].map(() => h('div', { class: 'pr-slot' }, backEl()));
  const colorBtns = CHOICES.map((label, r) => h('button', { class: 'pr-rank', 'aria-label': `Color ${COLOR_NAMES[r]}`, 'aria-pressed': 'false', text: label, onclick: () => choose(r) }));
  const message = h('div', { class: 'dice-message', text: 'Choose a color, set your stake, then deal.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', disabled: true, onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** A face-up card: rank and suit, red for hearts and diamonds. */
  const faceEl = (card) => {
    const red = suitOf(card) === 1 || suitOf(card) === 2;
    return h('div', { class: 'pr-card', style: FACE + (red ? 'color:#b3261e;' : 'color:#1a1a1a;'), text: RANKS[rankOf(card)] + SUITS[suitOf(card)] });
  };

  function choose(r) {
    if (busy) return;
    chosen = r;
    colorBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === r)));
    message.className = 'dice-message';
    message.textContent = `${COLOR_NAMES[r]} chosen. Set your stake, then deal.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    dealBtn.disabled = busy || bet < MIN_BET || chosen < 0;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    colorBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  /** Two different cards from a fresh 52-card deck. */
  function drawTwo() {
    const a = randInt(52);
    let b = randInt(52);
    while (b === a) b = randInt(52);
    return [a, b];
  }

  async function deal() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (chosen < 0) return toast('Choose a color first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const color = chosen;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    slots.forEach((s) => s.replaceChildren(backEl()));
    const cards = drawTwo();
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = bothColor(color, cards[0], cards[1]);
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < 2; i++) {
      if (!reducedMotion()) await sleepHere(DRAW_MS / 2, () => !dead);
      slots[i].replaceChildren(faceEl(cards[i]));
      sfx('flip');
    }
    owed.pay();
    const label = cards.map((c) => RANKS[rankOf(c)] + SUITS[suitOf(c)]).join(' · ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Not both ${COLOR_NAMES[color]}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. Both ${COLOR_NAMES[color]}! You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('PICK A COLOR', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game pickcolor' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'pr-ranks', style: 'display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:12px 0' }, colorBtns),
      h('div', { class: 'pr-table', style: 'display:flex;gap:12px;justify-content:center;margin:14px 0' }, slots),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Both cards your color · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Anything else · lose' })),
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
