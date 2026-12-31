// Mines: a 5×5 grid hides a set number of mines. Reveal safe cells to raise the multiplier, then cash out, or hit a mine and lose the stake.
// After k safe reveals with M mines among N cells, the multiplier is 0.96 ÷ P(k safe picks) = 0.96 × C(N,k) / C(N−M,k),
// so cashing out at any point returns 96% on average.
import { h, s, fmt, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow, spinning } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RTP, CELLS, MINE_CHOICES, multAfter } from './mines-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
// rounded down, so the multiple on screen is never more than what is paid
const times = (m) => (Math.floor(m * 100 + 1e-9) / 100).toFixed(2) + '×';

/** Places `mines` mines at random: returns a Set of cell indices. */
export function placeMines(mines) {
  const cells = Array.from({ length: CELLS }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return new Set(cells.slice(0, mines));
}

/** The base game: every cash-out point returns 96%. */
export function mount(root, ctx) {
  return mountMines(root, ctx, {
    rtp: RTP,
    title: 'Mines',
    subtitle: 'Reveal safe cells · 96% return',
    note: 'Every safe cell raises the multiplier, and every mine ends the round. Cash out whenever you like. Each cash-out point returns 96% of the stake on average.',
  });
}

/** Shared by Mines (96%) and its player-favored variant: same grid and rule, different return target and labels. */
export function mountMines(root, ctx, { rtp, title, subtitle, note }) {
  const { store } = ctx;
  const owed = owedRound(); // what a live round still owes (js/games/owed.js)
  let bet = 500;
  let mines = 3;
  let game = null; // { stake, mines: Set, picked: Set, over: bool, busted: bool }
  const offSpace = onSpace(() => (game && !game.over ? cashOut() : start()));

  const tiles = [];
  const grid = h('div', { class: 'mn-grid' });
  for (let i = 0; i < CELLS; i++) {
    const btn = h('button', { class: 'mn-cell', 'aria-label': `Cell ${i + 1}`, onclick: () => pick(i) });
    tiles.push(btn);
    grid.append(btn);
  }
  const multEl = h('strong', { class: 'mn-mult', text: '1.00×' });
  const profitEl = h('strong', { class: 'mn-profit', text: fmt(0) });
  const message = h('div', { class: 'dice-message', text: 'Pick a mine count, a stake, then start.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const startBtn = h('button', { class: 'btn btn-primary big', text: 'Start', onclick: () => start() });
  const cashBtn = h('button', { class: 'btn btn-primary big', text: 'Cash out', onclick: () => cashOut() });
  const mineBtns = MINE_CHOICES.map((m) => h('button', { class: 'dice-mode', text: m + ' mines', 'aria-pressed': String(m === mines), onclick: () => setMines(m) }));
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setMines(m) {
    if (game && !game.over) return;
    mines = m;
    mineBtns.forEach((b, i) => {
      const on = MINE_CHOICES[i] === m;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('on', on);
    });
  }

  function setBet(v) {
    if (game && !game.over) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    const live = !!game && !game.over;
    startBtn.hidden = live;
    cashBtn.hidden = !live;
    cashBtn.disabled = !live || game.picked.size === 0;
    startBtn.disabled = live || bet < MIN_BET;
    clearBtn.disabled = live || bet === 0;
    halfBtn.disabled = live || bet < MIN_BET * 2;
    dblBtn.disabled = live || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = live));
    mineBtns.forEach((b) => (b.disabled = live));
    grid.classList.toggle('live', live);
    const k = game ? game.picked.size : 0;
    const m = game ? multAfter(k, mines, rtp) : 1;
    multEl.textContent = times(m);
    // a round that ended on a mine shows the stake lost (until the next round starts), not the pre-mine profit
    const lost = !!game && game.busted === true;
    const stake = game ? game.stake : bet;
    const net = lost ? -stake : Math.round(stake * m) - stake;
    profitEl.textContent = (net < 0 ? '−' : '+') + fmt(Math.abs(net));
    profitEl.classList.toggle('lose', lost); // test hook; the colour is set below, not in css/mines.css or css/dice.css
    // dark red, 6.4:1 on the light page (WCAG AA); the pink used for dice messages is 1.9:1 here
    profitEl.style.color = lost ? '#b3261e' : '';
    tiles.forEach((t, i) => {
      t.disabled = !live || (game && game.picked.has(i));
    });
  }

  // Owed while a round is on: the stake until the first safe cell, then what cashing out now pays. Paying ends the round, so a page
  // brought back from the browser's cache cannot play a paid round on.
  function owe(ret) {
    owed.set(() => {
      game.over = true;
      if (ret > 0) store.payout(ret);
      store.finishRound();
      paint();
    });
  }

  function start() {
    if (game && !game.over) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    game = { stake: bet, mines: placeMines(mines), picked: new Set(), over: false, busted: false, mineCount: mines };
    owe(bet);
    tiles.forEach((t) => {
      t.className = 'mn-cell';
      t.replaceChildren();
    });
    message.className = 'dice-message';
    message.textContent = `Find safe cells. ${mines} mines hidden.`;
    paint();
  }

  function pick(i) {
    if (!game || game.over || game.picked.has(i)) return;
    if (game.mines.has(i)) {
      game.over = true;
      game.busted = true;
      sfx('bust');
      tiles[i].classList.add('boom');
      tiles[i].setAttribute('aria-label', (tiles[i].getAttribute('aria-label') || 'Cell ' + (i + 1)) + ', mine'); // UI-V116-1 (cross-lane change for the games lane): the bust tile says it is a mine
      reveal(true);
      message.className = 'dice-message lose';
      message.textContent = `A mine! You lose ${fmt(game.stake)}.`;
      owe(0); // nothing comes back: this only counts the round
      owed.pay();
      resultGlow(root, 0, game.stake);
      paint();
      setBet(Math.min(game.stake, Math.floor(store.getState().balance / 100) * 100));
      return;
    }
    game.picked.add(i);
    tiles[i].classList.add('safe');
    tiles[i].setAttribute('aria-label', (tiles[i].getAttribute('aria-label') || 'Cell ' + (i + 1)) + ', safe'); // UI-V113-1 (cross-lane change for the games lane): a revealed safe cell says so
    tiles[i].replaceChildren(h('span', { class: 'mn-gem', text: '◆' }));
    sfx('tick');
    owe(Math.round(game.stake * multAfter(game.picked.size, game.mineCount, rtp))); // leaving now cashes out
    if (game.picked.size === CELLS - game.mineCount) {
      cashOut(); // every safe cell found: cash out automatically
      return;
    }
    paint();
  }

  function reveal(showMines) {
    if (!showMines) return;
    tiles.forEach((t, i) => {
      if (game.mines.has(i) && !game.picked.has(i)) {
        t.classList.add('mine');
        t.replaceChildren(h('span', { class: 'mn-bomb', text: '✸' }));
      }
    });
  }

  function cashOut() {
    if (!game || game.over || game.picked.size === 0) return;
    game.over = true;
    const k = game.picked.size;
    const m = multAfter(k, game.mineCount, rtp);
    const ret = Math.round(game.stake * m);
    owed.pay(); // the cash-out owed since the last safe cell
    resultGlow(root, ret, game.stake);
    reveal(true);
    const stake = game.stake;
    if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${times(m)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Cashed out at ${times(m)}. You win ${fmt(ret - stake)}!`;
      if (ret >= stake * 10) {
        coinShower(80);
        if (ret >= 10 * stake) winBanner('MINES', ret - stake);
      }
    }
    paint();
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game mines' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'mn-screen' }, h('div', { class: 'mn-readout' }, h('div', { class: 'dice-stat' }, h('span', { class: 'label', text: 'MULTIPLIER' }), multEl), h('div', { class: 'dice-stat' }, h('span', { class: 'label', text: 'PROFIT' }), profitEl)), grid, message),
      h('div', { class: 'dice-modes' }, mineBtns),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), startBtn, cashBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      offSpace();
      owed.close(); // a live round is cashed out (no safe cell yet: the stake comes back)
    },
  };
}
