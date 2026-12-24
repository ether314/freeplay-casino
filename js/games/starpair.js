// Star Pair: ten face-down tiles hide three stars. Pick two. Both stars return 6× the stake, one star returns 1.2×, none loses.
// Return 96.00%, exact over every layout and pair of picks (tools/simulate-starpair.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { TILES, STARS, RETURN, starsIn, returnFor } from './starpair-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
// Tiles are sized inline, because the tile styles in css/ belong to the other lanes.
const TILE = 'width:64px;height:64px;display:grid;place-items:center;border-radius:12px;font-size:28px;font-weight:700;border:0;';
const HIDDEN = TILE + 'background:linear-gradient(160deg,#4a3fa0,#2b2468);color:#f6e7a6;box-shadow:inset 0 0 0 2px #8d7bd6,0 8px 16px rgba(0,0,0,.35);cursor:pointer;';
const REVEALED = TILE + 'background:#fff8e6;color:#8a6a10;box-shadow:inset 0 0 0 2px #d9b25a;cursor:default;';

/** The base game: both stars return 6×, a 96% return. */
export function mount(root, ctx) {
  return mountStarPair(root, ctx, {
    table: RETURN,
    title: 'Star Pair',
    subtitle: 'Two picks · 96% return',
    note: 'Ten tiles hide three stars. Pick two. Two stars return 6 times the stake, one star returns 1.2 times, and none loses. The return is 96.00% on average.',
  });
}

/** Shared by Star Pair (96%) and Star Pair Boost (102%): same tiles and rule, different returns and labels. */
export function mountStarPair(root, ctx, { table, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let stars = null; // a Set of tile indexes holding stars, while a round is open
  let picks = [];
  let dead = false;
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => deal());

  const tiles = Array.from({ length: TILES }, (_, i) => h('button', { class: 'sp-tile', style: HIDDEN, 'aria-label': `Tile ${i + 1}`, onclick: () => pick(i) }, '?'));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. Pick two tiles; three of the ten hide stars.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy || stars) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    const open = stars !== null;
    dealBtn.disabled = busy || open || bet < MIN_BET;
    clearBtn.disabled = busy || open || bet === 0;
    halfBtn.disabled = busy || open || bet < MIN_BET * 2;
    dblBtn.disabled = busy || open || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy || open));
    tiles.forEach((t, i) => (t.disabled = !open || busy || picks.includes(i)));
  }

  /** Three different tiles, chosen at random, to hold the stars. */
  function layStars() {
    const set = new Set();
    while (set.size < STARS) set.add(randInt(TILES));
    return set;
  }

  function deal() {
    if (busy || stars) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    stars = layStars();
    picks = [];
    owe(bet); // no tile is turned yet: leaving gives the stake back
    tiles.forEach((t, i) => {
      t.replaceChildren();
      t.textContent = '?';
      delete t.dataset.face;
      t.setAttribute('style', HIDDEN);
    });
    message.className = 'dice-message';
    message.textContent = 'Pick two tiles.';
    paint();
  }

  async function pick(i) {
    if (busy || !stars || picks.includes(i)) return;
    busy = true;
    picks.push(i);
    const star = stars.has(i);
    tiles[i].setAttribute('style', REVEALED);
    tiles[i].textContent = star ? '★' : '·';
    tiles[i].dataset.face = star ? 'star' : 'blank'; // css/tileartskin.css draws the star
    sfx('flip');
    if (picks.length < 2) {
      // one tile is seen: leaving now turns the first other tile too, as the player could (a refund would dodge a first miss)
      const other = tiles.findIndex((_, k) => !picks.includes(k));
      owe(returnFor(bet, starsIn([...stars], [...picks, other]), table));
      busy = false;
      message.textContent = 'Pick one more tile.';
      paint();
      return;
    }
    // Two picks made: settle the round.
    const count = starsIn([...stars], picks);
    const ret = returnFor(bet, count, table);
    owe(ret);
    if (!reducedMotion()) await sleepHere(250, () => !dead);
    if (dead) return;
    stars = null;
    const stake = bet;
    owed.pay();
    if (count === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No stars. Not this time.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${count === 2 ? 'Two stars' : 'One star'}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${count === 2 ? 'Two stars!' : 'One star.'} You win ${fmt(ret - stake)}.`;
      if (count === 2) coinShower(50);
    }
    busy = false;
    picks = [];
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game starpair' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'sp-board', style: 'display:grid;grid-template-columns:repeat(5,64px);gap:10px;justify-content:center;margin:18px 0' }, tiles),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Two stars · ${table[2]}×` }), h('span', { class: 'ck-pay', text: `One star · ${table[1]}×` }), h('span', { class: 'ck-pay', text: 'No star · lose' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      owed.close();
    },
  };
}
