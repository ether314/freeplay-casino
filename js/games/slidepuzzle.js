// Slide Puzzle: five numbered tiles and a blank on a two by three board. The game deals a random solvable arrangement (all 360 equally likely) and solves it the shortest way,
// sliding one tile into the blank at a time. The fewest moves (0 to 21) pay by band: a nearly solved board and a very hard one are rarest and pay most. Return 96.0000%, exact over
// all 360 arrangements (tools/simulate-slidepuzzle.mjs). Shared with the player-favored Boost (js/games/slidepuzzle-boost.js). The player picks Calm or Wild: two pay tables with
// the same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { POSITIONS, BAND_LABELS, COUNTS, PAYS, WILD_PAYS, allStates, slide, movesFor, solve, bandOf, returnFor } from './slidepuzzle-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const SIZE = 78, GAP = 6;
const TX = (i) => 45 + (i % 3) * (SIZE + GAP);
const TY = (i) => 10 + Math.floor(i / 3) * (SIZE + GAP);
const COLORS = ['', '#ffd777', '#7fe0a8', '#86bdff', '#ff8b95', '#c9a3ff'];
const MOVE_LABEL = (n) => (n === 1 ? '1 move' : n + ' moves');

export function mount(root, ctx) {
  return mountSlide(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Slide Puzzle', pct: 96 });
}

/** Shared by Slide Puzzle (96%) and its Boost (102%): the same board and rule, bigger pays at the two ends. */
export function mountSlide(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.slidepuzzle.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'sp-svg', viewBox: '0 0 336 178', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'sp-count', 'aria-hidden': 'true', text: 'Moves: 0' });
  const board = h('div', { class: 'sp-board', role: 'img', 'aria-label': 'Sliding puzzle, not dealt yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal the puzzle. The game solves it in the fewest moves.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'sp-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'sp-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the board (six squares, 0 for the blank); `hot` is the square of the tile just moved. */
  function draw(cells, hot = -1) {
    svg.replaceChildren();
    cells.forEach((tile, i) => {
      if (!tile) { svg.append(svgEl('rect', { class: 'sp-blank', 'data-pos': String(i), x: TX(i), y: TY(i), width: SIZE, height: SIZE, rx: 14 })); return; }
      const g = svgEl('g', { class: 'sp-tile' + (i === hot ? ' hot' : ''), 'data-tile': String(tile), 'data-pos': String(i) });
      g.append(svgEl('rect', { x: TX(i), y: TY(i), width: SIZE, height: SIZE, rx: 14, fill: COLORS[tile] }), svgEl('text', { x: TX(i) + SIZE / 2, y: TY(i) + SIZE / 2 + 12, 'text-anchor': 'middle' }, String(tile)));
      svg.append(g);
    });
  }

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
    board.classList.remove('done', 'idle');
    ['moves', 'start'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Moves: 0';
    const states = allStates();
    const start = states[randInt(POSITIONS)];
    const pays = tables();
    const ret = returnFor(stake, start, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    draw([0, 0, 0, 0, 0, 0]);
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 260, () => !dead);
    if (dead) return;
    draw(start);
    sfx('card');
    const need = movesFor(start);
    board.dataset.start = start.join('');
    message.textContent = need === 0 ? 'Already solved!' : `Solving in ${MOVE_LABEL(need)}…`;
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 220 : 600, () => !dead);
    if (dead) return;
    let cur = start.slice();
    let made = 0;
    for (const j of solve(start)) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 70 : 150, () => !dead);
      if (dead) return;
      const prevBlank = cur.indexOf(0);
      cur = slide(cur, j);
      made++;
      counter.textContent = `Moves: ${made}`;
      draw(cur, prevBlank); // the tile that just slid now stands where the blank was
      sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 260, () => !dead);
    if (dead) return;
    draw(cur);
    const band = bandOf(need);
    owed.pay();
    board.classList.add('done');
    board.dataset.moves = String(made);
    board.setAttribute('aria-label', `Puzzle dealt ${start.map((t) => t || 'blank').join(', ')}. Solved in ${MOVE_LABEL(made)}.`);
    const pay = pays[band];
    const line = need === 0 ? 'Already solved' : `Solved in ${MOVE_LABEL(need)}`;
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const top = band === 5 || band === 0;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 5) winBanner('HARDEST PUZZLE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BAND_LABELS.map((label, b) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[b]) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b]} of ${POSITIONS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five numbered tiles and a blank sit on a board of two rows and three columns. A move slides a tile next to the blank into it. Half of the 720 ways to place the six pieces can be solved; the game deals one of those 360 at random, all equally likely, and solves it the shortest way until the tiles read 1 2 3 over 4 5 and the blank. The fewest moves, 0 to 21, decide the pay, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Fewest moves' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Arrangements' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'The hardest arrangements need 21 moves: 1 in 360. Calm and Wild have the same return; Wild pays nothing for 8 to 15 moves.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 360 equally likely arrangements. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A two by three sliding puzzle, solved the shortest way. ${risk === 'wild' ? 'Wild: 8 to 15 moves pay nothing, 20 or 21 moves pay ' + fmtX(tables()[5]) + '.' : 'Calm: 0 to 3 moves pay ' + fmtX(tables()[0]) + ', 20 or 21 moves ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  // before the first deal: a sample sliding board with its blank, dimmed and not dealt
  draw([4, 2, 5, 1, 3, 0]);
  paint();
  board.classList.add('idle');
  root.append(
    h('section', { class: 'game slidepuzzle' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
