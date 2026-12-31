// Magic Square: the numbers 1 to 9 are dealt at random onto a three by three board. The three rows, three columns and two diagonals are the eight lines; a line is magic when its three
// numbers add to 15, and every magic line is outlined in gold. The number of magic lines (0 to 8) pays; eight is a true magic square, 8 arrangements in 362,880. Return 96.0000%,
// exact over all 362,880 arrangements (tools/simulate-magicsquare.mjs). Shared with the player-favored Boost (js/games/magicsquare-boost.js). The player picks Calm or Wild: two pay tables
// with the same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { CELLS, ARRANGEMENTS, LINES, COUNTS, PAYS, WILD_PAYS, LINE_CELLS, magicLines, returnFor } from './magicsquare-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/magicsquare.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const SIZE = 64, GAP = 8;
const CX = (i) => 64 + (i % 3) * (SIZE + GAP);
const CY = (i) => 10 + Math.floor(i / 3) * (SIZE + GAP);
const MID = (i) => [CX(i) + SIZE / 2, CY(i) + SIZE / 2];
const TONES = ['#ffd777', '#e8a86a', '#7fe0a8', '#86bdff', '#c9a3ff', '#ff8b95', '#ffb98a', '#9ad3d8', '#d7e87a']; // one tone per number, so each number also reads by colour

export function mount(root, ctx) {
  return mountMagic(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Magic Square', pct: 96 });
}

/** Shared by Magic Square (96%) and its Boost (102%): the same board and rule, a bigger pay for a true magic square. */
export function mountMagic(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.magicsquare.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'ms-svg', viewBox: '0 0 336 230', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'ms-count', 'aria-hidden': 'true', text: 'Magic lines: –' });
  const board = h('div', { class: 'ms-board', role: 'img', 'aria-label': 'Three by three board, not dealt yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal 1 to 9. Lines that add to 15 are magic.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'ms-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'ms-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the board (`shown` cells filled, in order) and, when `lines` is given, a gold outline (rows, columns) or bar (diagonals) on each magic line. */
  function draw(grid, shown, lines = []) {
    svg.replaceChildren();
    for (let i = 0; i < CELLS; i++) {
      if (i >= shown) { svg.append(svgEl('rect', { class: 'ms-empty', 'data-pos': String(i), x: CX(i), y: CY(i), width: SIZE, height: SIZE, rx: 12 })); continue; }
      const g = svgEl('g', { class: 'ms-cell', 'data-pos': String(i), 'data-n': String(grid[i]) });
      g.append(svgEl('rect', { x: CX(i), y: CY(i), width: SIZE, height: SIZE, rx: 12, fill: TONES[grid[i] - 1] }), svgEl('text', { class: 'ms-num', x: CX(i) + SIZE / 2, y: CY(i) + SIZE / 2 + 11, 'text-anchor': 'middle' }, String(grid[i])));
      svg.append(g);
    }
    for (const name of lines) {
      const cells = LINE_CELLS[name];
      if (name[0] === 'd') {
        const [x1, y1] = MID(cells[0]), [x2, y2] = MID(cells[2]);
        svg.append(svgEl('line', { class: 'ms-line diag', 'data-line': name, x1, y1, x2, y2 }));
      } else if (name[0] === 'r') {
        svg.append(svgEl('rect', { class: 'ms-line', 'data-line': name, x: CX(cells[0]) - 5, y: CY(cells[0]) - 5, width: 3 * SIZE + 2 * GAP + 10, height: SIZE + 10, rx: 16 }));
      } else {
        svg.append(svgEl('rect', { class: 'ms-line', 'data-line': name, x: CX(cells[0]) - 5, y: CY(cells[0]) - 5, width: SIZE + 10, height: 3 * SIZE + 2 * GAP + 10, rx: 16 }));
      }
    }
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
    ['grid', 'lines'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Magic lines: –';
    const grid = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const pays = tables();
    const ret = returnFor(stake, grid, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    draw(grid, 0);
    for (let i = 0; i < CELLS; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 55 : 140, () => !dead);
      if (dead) return;
      draw(grid, i + 1);
      sfx('card');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 300, () => !dead);
    if (dead) return;
    const lines = magicLines(grid);
    const k = lines.length;
    owed.pay();
    draw(grid, CELLS, lines);
    board.classList.add('done');
    board.dataset.grid = grid.join('');
    board.dataset.lines = lines.join(',');
    board.setAttribute('aria-label', `Board ${grid.join('')}. ${k} magic line${k === 1 ? '' : 's'}.`);
    counter.textContent = `Magic lines: ${k} of ${LINES}`;
    const pay = pays[k];
    const line = `${k} magic line${k === 1 ? '' : 's'}`;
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
      const top = k >= 5;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (k === 8) winBanner('MAGIC SQUARE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => h('tr', {}, h('td', { text: k === 8 ? '8 (a magic square)' : String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${ARRANGEMENTS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The numbers 1 to 9 are dealt at random onto a three by three board, one on each cell: all 362,880 arrangements are equally likely. The board has eight lines of three cells: three rows, three columns and two diagonals. A line is magic when its three numbers add to 15. The number of magic lines pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Magic lines' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Arrangements' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Eight magic lines is a true magic square: only 8 arrangements, the same square turned and flipped, always with 5 in the middle. Calm and Wild have the same return; Wild pays nothing when no line is magic.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 362,880 equally likely arrangements. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `The numbers 1 to 9 on a board; rows, columns and diagonals adding to 15 are magic. ${risk === 'wild' ? 'Wild: no magic line pays nothing, a magic square pays ' + fmtX(tables()[8]) + '.' : 'Calm: none pays ' + fmtX(tables()[0]) + ', a magic square ' + fmtX(tables()[8]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  // before the first deal: a sample board of the numbers 1 to 9, dimmed and with no magic line drawn (not dealt)
  draw([5, 1, 9, 3, 8, 4, 7, 2, 6], CELLS);
  paint();
  board.classList.add('idle');
  root.append(
    h('section', { class: 'game magicsquare' },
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
