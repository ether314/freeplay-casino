// Red Dog: two cards are dealt face up. A pair, or two neighbours in rank, pushes (the stake back). Otherwise a third card
// wins if its rank lies strictly between the two, paying by the spread. Return 96.0007%, exact over every deal
// (tools/simulate-reddog.mjs).
import { h, fmt, sleep, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RANKS, SUITS, rankOf, suitOf } from './cardrun-math.js';
import { PAY, pushes, spreadOf, returnFor } from './reddog-math.js';

const CHIPS = [100, 500, 1000, 5000];
const DRAW_MS = 700;
// Card faces are sized inline, because the card styles in css/ belong to the other lanes.
const FACE = 'width:76px;height:108px;display:grid;place-items:center;border-radius:12px;background:#fffdf6;box-shadow:inset 0 0 0 2px #cdbb8a,0 10px 20px rgba(0,0,0,.4);font-family:var(--display);font-size:28px;line-height:1;';
const BACK = 'width:76px;height:108px;display:grid;place-items:center;border-radius:12px;background:repeating-linear-gradient(45deg,#2b2a6e 0 8px,#3f3e8f 8px 16px);box-shadow:0 10px 20px rgba(0,0,0,.4);';

/** The base game: a third card between the first two pays by the spread, a 96% return. */
export function mount(root, ctx) {
  return mountRedDog(root, ctx, {
    table: PAY,
    title: 'Red Dog',
    subtitle: 'Three cards · 96% return',
    note: 'Two cards are dealt face up. A pair, or two cards next to each other in rank, pushes and the stake comes back. Otherwise a third card is drawn: if its rank lies strictly between the two, it pays by the number of ranks between them, from 8.17 to 1 for one down to 0.2 to 1 for eleven. Anything else loses. Ace is high. The return is 96.00% on average. Play money.',
  });
}

/** Shared by Red Dog (96%) and its player-favored variant: same deal and rule, different pays and labels. */
export function mountRedDog(root, ctx, { table, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const offSpace = onSpace(() => deal());

  const backEl = () => h('div', { class: 'pr-back', style: BACK });
  const slots = [0, 1, 2].map(() => h('div', { class: 'pr-slot' }, backEl()));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '$' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** A face-up card: rank and suit, red for hearts and diamonds. */
  const faceEl = (card) => {
    const red = suitOf(card) === 1 || suitOf(card) === 2;
    return h('div', { class: 'pr-card', style: FACE + (red ? 'color:#b3261e;' : 'color:#1a1a1a;'), text: nameOf(card) });
  };
  const nameOf = (card) => RANKS[rankOf(card)] + SUITS[suitOf(card)];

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

  /** Two different cards from a fresh 52-card deck. */
  function drawTwo() {
    const a = randInt(52);
    let b = randInt(52);
    while (b === a) b = randInt(52);
    return [a, b];
  }

  /** A third card, different from the first two. */
  function drawThird(a, b) {
    let c = randInt(52);
    while (c === a || c === b) c = randInt(52);
    return c;
  }

  async function deal() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough dollar tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    slots.forEach((s) => s.replaceChildren(backEl()));
    const [a, b] = drawTwo();
    for (const [i, card] of [[0, a], [1, b]]) {
      if (!reducedMotion()) await sleep(DRAW_MS / 2);
      slots[i].replaceChildren(faceEl(card));
      sfx('flip');
    }
    const pushed = pushes(a, b);
    const c = pushed ? 0 : drawThird(a, b);
    if (!pushed) {
      if (!reducedMotion()) await sleep(DRAW_MS / 2);
      slots[2].replaceChildren(faceEl(c));
      sfx('flip');
    }
    const ret = returnFor(stake, a, b, c, table);
    if (ret > 0) store.payout(ret);
    store.finishRound();
    const label = pushed ? `${nameOf(a)} · ${nameOf(b)}` : `${nameOf(a)} · ${nameOf(b)} · ${nameOf(c)}`;
    const between = spreadOf(a, b);
    if (pushed) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${rankOf(a) === rankOf(b) ? 'A pair' : 'Neighbours'} push. Stake back.`;
    } else if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Outside the two. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. ${between} ${between === 1 ? 'rank' : 'ranks'} between! You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('RED DOG', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  const paying = Object.keys(table).map(Number).sort((x, y) => x - y);
  root.append(
    h(
      'section',
      { class: 'game reddog' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'rd-table', style: 'display:flex;gap:12px;justify-content:center;margin:14px 0' }, slots),
      message,
      h('div', { class: 'ck-pays' }, paying.map((s) => h('span', { class: 'ck-pay', text: `${s} ${s === 1 ? 'rank' : 'ranks'} between · ${table[s]}×` })), h('span', { class: 'ck-pay', text: 'Pair or neighbours · push' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      offSpace();
    },
  };
}
