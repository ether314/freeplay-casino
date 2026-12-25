// Switch Grid: a 4 by 4 grid of lights is scrambled (a random set of presses on a dark grid) and the game plays the shortest way to clear it, press by press. The
// fewest presses, 0 to 7, decides the pay: 4 presses 0.3x, 5 presses 0.25x, 3 or 6 presses 1x, 2 presses 5x, 7 presses 20x, 1 press 40x, none (already dark) 176.06x.
// Return 96.0000%, exact over all 65,536 press sets (tools/simulate-switchgrid.mjs). Shared with the player-favored Boost (js/games/switchgrid-boost.js). The round is paid
// when the solution finishes, or when you leave. With reduced motion the board shows already cleared.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { CELLS, PRESS_SETS, BOARDS, PAYS, WILD_PAYS, EFFECT, boardAfter, solve, returnFor } from './switchgrid-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [1, 16, 120, 560, 1387, 1440, 540, 32]; // boards by fewest presses, counted in tools/simulate-switchgrid.mjs

export function mount(root, ctx) {
  return mountGrid(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Switch Grid', pct: 96 });
}

/** Shared by Switch Grid (96%) and its Boost (102%): the same grid and rule, a bigger dark-board pay. */
export function mountGrid(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.switchgrid.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let round = null; // { stake, ret, count, settled }
  const offSpace = onSpace(() => deal());

  const cells = Array.from({ length: CELLS }, (_, i) => h('div', { class: 'sg-cell', 'data-i': String(i), 'aria-hidden': 'true' }));
  const grid = h('div', { class: 'sg-grid' }, cells);
  const counter = h('div', { class: 'sg-count', 'aria-hidden': 'true', text: '' });
  const board = h('div', { class: 'sg-board', role: 'img', 'aria-label': 'A four by four grid of lights, not dealt yet' }, grid, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. The game plays the fewest presses that clear the grid.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'sg-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'sg-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    sfx('chip');
    hintEl.textContent = hintText();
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
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    riskBtns.forEach((b) => (b.disabled = busy));
  }
  const showBoard = (b) => cells.forEach((c, i) => c.classList.toggle('on', !!(b >> i & 1)));

  /** Pay the round once (when the solution ends, or when the player leaves mid-way). */
  function settle() {
    if (!round || round.settled) return;
    owed.clear();
    round.settled = true;
    const { stake, ret } = round;
    if (ret > 0) store.payout(ret);
    store.finishRound();
  }

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    board.classList.remove('done');
    counter.textContent = '';
    cells.forEach((c) => c.classList.remove('on', 'press'));
    const presses = randInt(PRESS_SETS);
    const start = boardAfter(presses);
    const sol = solve(start);
    const pays = tables();
    const ret = returnFor(stake, presses, pays);
    round = { stake, ret, count: sol.count, settled: false };
    owed.set(() => settle()); // leaving, or closing the tab, pays it
    board.dataset.start = String(start);
    board.dataset.presses = String(sol.count);
    showBoard(start);
    sfx('card');
    board.setAttribute('aria-label', `Grid dealt with ${cells.filter((c) => c.classList.contains('on')).length} lights on. The shortest solution takes ${sol.count} press${sol.count === 1 ? '' : 'es'}.`);
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 400 : 900);
    if (dead) return;
    // play the shortest solution: press each cell in turn, toggling it and its neighbors
    let state = start;
    let n = 0;
    for (const cell of sol.cells) {
      cells[cell].classList.add('press');
      sfx('click');
      state ^= EFFECT[cell];
      n++;
      if (!reducedMotion()) await sleep(store.turboOn() ? 120 : 280);
      showBoard(state);
      counter.textContent = `Presses: ${n}`;
      if (!reducedMotion()) await sleep(store.turboOn() ? 120 : 320);
      cells[cell].classList.remove('press');
      if (dead) return;
    }
    counter.textContent = sol.count === 0 ? 'Already dark' : `Cleared in ${sol.count} press${sol.count === 1 ? '' : 'es'}`;
    settle();
    board.classList.add('done');
    const pay = pays[sol.count];
    const line = sol.count === 0 ? 'The grid was already dark' : `Cleared in ${sol.count} press${sol.count === 1 ? '' : 'es'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(sol.count <= 1 || sol.count === 7 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(sol.count <= 1 || sol.count === 7 ? 90 : 50);
      if (sol.count <= 1 || sol.count === 7) winBanner(sol.count === 7 ? 'LONG SOLVE' : 'QUICK CLEAR', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => h('tr', {}, h('td', { text: String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${BOARDS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A four by four grid of lights starts dark and is scrambled by a random set of presses. Pressing a light toggles it and the lights above, below, left and right of it. That makes 4,096 different boards, all equally likely, and each can be cleared again. The game plays the shortest way and counts the presses, 0 to 7. The pay depends on that count, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Fewest presses' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Boards' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Both quick clears and long solves are rare and pay the most; 4 and 5 presses are the common ones.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 65,536 equally likely scrambles (4,096 boards, each reached 16 ways). Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A scrambled grid of lights, cleared by the fewest presses. ${risk === 'wild' ? 'Wild: 4 or 5 presses pay nothing, 1 press pays ' + fmtX(tables()[1]) + '.' : 'Calm: 1 press pays ' + fmtX(tables()[1]) + ', 7 presses ' + fmtX(tables()[7]) + ', 4 or 5 presses little.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game switchgrid' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      owed.close(); // leaving mid-solution never loses the round
    },
  };
}
