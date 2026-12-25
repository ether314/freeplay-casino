// Dragon Tiger: one card goes to the Dragon and one to the Tiger. Bet on the higher card. A tie returns half the stake.
// Odds and return are checked in tools/simulate-dragon.mjs: 96.1538% on either side.
import { h, s, fmt, sleepHere, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY } from './dragontiger-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];
const REVEAL_MS = 700;

function cardEl(rank, suit, cls = '') {
  const red = suit === '♥' || suit === '♦';
  return h('div', { class: 'dt-card ' + cls + (red ? ' red' : '') }, h('span', { class: 'dt-r', text: RANKS[rank - 1] }), h('span', { class: 'dt-s', text: suit }));
}

/** The base game: the higher card pays 1 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountDragonTiger(root, ctx, {
    pay: PAY,
    title: 'Dragon Tiger',
    subtitle: 'Higher card wins · 96% return',
    note: 'One card to each side; the higher card wins and pays 1 to 1. Equal ranks are a tie: half your stake comes back. The return is 96.15% on average.',
  });
}

/** Shared by Dragon Tiger (96%) and its player-favored variant: same cards and rule, different win pay and labels. */
export function mountDragonTiger(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let side = 'dragon';
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => play());

  const dragonSlot = h('div', { class: 'dt-slot' }, h('div', { class: 'dt-label', text: 'DRAGON' }), h('div', { class: 'dt-card ghost' }));
  const tigerSlot = h('div', { class: 'dt-slot' }, h('div', { class: 'dt-label', text: 'TIGER' }), h('div', { class: 'dt-card ghost' }));
  const message = h('div', { class: 'dice-message', text: 'Pick a side and a stake, then deal.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const sideBtns = [['dragon', 'Dragon'], ['tiger', 'Tiger']].map(([id, label]) =>
    h('button', { class: 'dice-mode' + (id === side ? ' on' : ''), 'aria-pressed': String(id === side), text: label, onclick: () => setSide(id) }),
  );
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => play() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setSide(next) {
    if (busy) return;
    side = next;
    sideBtns.forEach((b, i) => {
      const on = (i === 0 ? 'dragon' : 'tiger') === side;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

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
    sideBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function play() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    const d = randInt(13) + 1;
    const t = randInt(13) + 1;
    const ds = SUITS[randInt(4)];
    const ts = SUITS[randInt(4)];
    const ret = d === t ? Math.round(stake / 2) : (d > t ? 'dragon' : 'tiger') === side ? Math.round(stake * (1 + pay)) : 0; // a tie returns half the stake on either bet
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    dragonSlot.replaceChildren(h('div', { class: 'dt-label', text: 'DRAGON' }), cardEl(d, ds, 'flip-in'));
    sfx('card');
    if (!reducedMotion()) await sleepHere(REVEAL_MS, () => !dead);
    tigerSlot.replaceChildren(h('div', { class: 'dt-label', text: 'TIGER' }), cardEl(t, ts, 'flip-in'));
    sfx('card');
    if (!reducedMotion()) await sleepHere(REVEAL_MS / 2, () => !dead);

    let text;
    let kind;
    if (d === t) {
      kind = 'push';
      text = `A tie. Half your ${fmt(stake)} comes back.`;
    } else {
      const winner = d > t ? 'dragon' : 'tiger';
      if (winner === side) {
        kind = 'win';
        text = `${winner === 'dragon' ? 'Dragon' : 'Tiger'} wins! You win ${fmt(ret - stake)}.`;
      } else {
        kind = 'lose';
        text = `${winner === 'dragon' ? 'Dragon' : 'Tiger'} wins. Not this time.`;
      }
    }
    if (dead) return;
    owed.pay();
    resultGlow(root, ret, stake);
    if (kind === 'lose') sfx('lose');
    else if (kind === 'push' || isQuietWin(ret, stake)) sfx('click');
    else {
      sfx('cashout');
      if (ret >= stake * 10) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('DRAGON TIGER', ret - stake);
      }
    }
    message.className = 'dice-message ' + (kind === 'win' ? 'win' : kind === 'lose' ? 'lose' : '');
    message.textContent = kind === 'win' && isQuietWin(ret, stake) ? quietLine(ret, stake) : text;
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game dragontiger' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'felt dt-felt' }, h('div', { class: 'dt-row' }, dragonSlot, h('div', { class: 'dt-vs', text: 'VS' }), tigerSlot), message),
      h('div', { class: 'dice-modes' }, sideBtns),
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
