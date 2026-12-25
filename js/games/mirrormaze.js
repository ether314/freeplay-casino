// Mirror Maze: a 3x3 grid with "/" and "\" mirrors in some cells. A beam of light enters the left edge of the middle row and bounces off every mirror in its way. The
// number of bounces decides the pay: a straight shot (none) pays 5x, one to three bounces pay least, a long winding path pays most (up to 13.2x for eight or more).
// Return 96.0000%, exact over all 19,683 layouts (tools/simulate-mirrormaze.mjs). Shared with the player-favored Boost (mirrormaze-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { CELLS, SIZE, OUTCOMES, SLASH, BACKSLASH, BAND_LABELS, PAYS, WILD_PAYS, trace, bandOf, returnFor } from './mirrormaze-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/mirrormaze.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [729, 6318, 6372, 3636, 950, 714, 762, 202]; // layouts by band, counted in tools/simulate-mirrormaze.mjs
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
const CELL = 100, OUT = 24; // a cell is 100 units wide; the beam starts and ends OUT units outside the grid

/** The corner points of the beam: where it comes in, the centre of every mirror it hits, and where it goes out. */
function beamPoints(t) {
  const pts = [[-OUT, CELL * 1 + CELL / 2]];
  for (const v of t.visits) if (v.mirror) pts.push([CELL * v.col + CELL / 2, CELL * v.row + CELL / 2]);
  const e = t.exit;
  pts.push([e.col < 0 ? -OUT : e.col >= SIZE ? SIZE * CELL + OUT : CELL * e.col + CELL / 2, e.row < 0 ? -OUT : e.row >= SIZE ? SIZE * CELL + OUT : CELL * e.row + CELL / 2]);
  return pts;
}

export function mount(root, ctx) {
  return mountMaze(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Mirror Maze', pct: 96 });
}

/** Shared by Mirror Maze (96%) and its Boost (102%): the same grid and beam, bigger pays for 6 to 7 and 8 or more bounces. */
export function mountMaze(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.mirrormaze.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const size = SIZE * CELL;
  const stage = svg('svg', { class: 'mm-svg', viewBox: `${-OUT - 8} ${-OUT - 8} ${size + 2 * OUT + 16} ${size + 2 * OUT + 16}`, 'aria-hidden': 'true' });
  const cellEls = Array.from({ length: CELLS }, (_, i) => {
    const r = Math.floor(i / SIZE), c = i % SIZE;
    const g = svg('g', { class: 'mm-cell', 'data-i': String(i), transform: `translate(${c * CELL} ${r * CELL})` });
    g.append(svg('rect', { x: '3', y: '3', width: String(CELL - 6), height: String(CELL - 6), rx: '10', class: 'mm-tile' }));
    stage.append(g);
    return g;
  });
  const entryMark = svg('text', { x: String(-OUT - 2), y: String(CELL * 1.5 - 14), class: 'mm-io', 'text-anchor': 'middle' });
  entryMark.textContent = 'IN';
  stage.append(entryMark);
  const beam = svg('polyline', { class: 'mm-beam', points: '', fill: 'none' });
  stage.append(beam);
  const totalEl = h('div', { class: 'mm-total', 'aria-hidden': 'true', text: '' });
  const bandsRow = h('div', { class: 'mm-bands', 'aria-hidden': 'true' }, BAND_LABELS.map((t, i) => h('span', { class: 'mm-band', 'data-b': String(i), text: t })));
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'mm-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'mm-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const board = h('div', { class: 'mm-board', role: 'img', 'aria-label': 'A 3 by 3 grid of mirrors, not dealt yet' }, stage, totalEl, bandsRow);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal the mirrors. A straight shot pays, and so does a long winding path.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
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

  function drawMirror(i, m) {
    const g = cellEls[i];
    g.querySelectorAll('.mm-mirror, .mm-glass').forEach((e) => e.remove());
    g.dataset.v = String(m);
    g.classList.toggle('has', m !== 0);
    if (m === SLASH) g.append(svg('line', { x1: '20', y1: String(CELL - 20), x2: String(CELL - 20), y2: '20', class: 'mm-mirror' }));
    if (m === BACKSLASH) g.append(svg('line', { x1: '20', y1: '20', x2: String(CELL - 20), y2: String(CELL - 20), class: 'mm-mirror' }));
    // the rendered mirror over the stroke (art lane, tools/assets/maze-mirrors.py); css/mirrorskin.css hides the stroke once it is there
    if (m) g.append(svg('image', { href: `assets/pieces/mirror-${m === SLASH ? 'slash' : 'back'}.webp`, width: String(CELL), height: String(CELL), class: 'mm-glass' }));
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
    message.textContent = 'Dealing the mirrors…';
    board.classList.remove('done');
    totalEl.textContent = '';
    beam.setAttribute('points', '');
    bandsRow.querySelectorAll('.mm-band').forEach((b) => b.classList.remove('on'));
    cellEls.forEach((g) => { g.querySelectorAll('.mm-mirror, .mm-glass').forEach((e) => e.remove()); g.classList.remove('has', 'hit'); g.dataset.v = ''; g.classList.add('blank'); });
    const grid = Array.from({ length: CELLS }, () => randInt(3));
    const ret = returnFor(stake, grid, tables());
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < CELLS; i++) {
      cellEls[i].classList.remove('blank');
      drawMirror(i, grid[i]);
      if (!reducedMotion()) { sfx('card'); await sleep(store.turboOn() ? 25 : 70); if (dead) return; }
    }
    const t = trace(grid);
    const pts = beamPoints(t);
    const bandIdx = bandOf(t.bounces);
    board.setAttribute('aria-label', `Mirrors, row by row: ${[0, 3, 6].map((r) => grid.slice(r, r + 3).map((v) => ['empty', 'slash', 'backslash'][v]).join(' ')).join('; ')}.`);
    // the beam is drawn one straight piece at a time; each mirror it hits lights up and adds one to the count
    if (reducedMotion()) {
      beam.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
      t.visits.forEach((v) => { if (v.mirror) cellEls[v.row * SIZE + v.col].classList.add('hit'); });
    } else {
      const bouncePts = [];
      let k = 0;
      beam.setAttribute('points', `${pts[0][0]},${pts[0][1]} ${pts[0][0]},${pts[0][1]}`);
      const mirrorVisits = t.visits.filter((v) => v.mirror);
      for (let seg = 1; seg < pts.length; seg++) {
        bouncePts.push(pts[seg]);
        beam.setAttribute('points', pts.slice(0, seg + 1).map((p) => p.join(',')).join(' '));
        await sleep(store.turboOn() ? 90 : 240);
        if (dead) return;
        if (seg <= mirrorVisits.length) {
          k = seg;
          const v = mirrorVisits[seg - 1];
          cellEls[v.row * SIZE + v.col].classList.add('hit');
          totalEl.textContent = `Bounces: ${k}`;
          sfx('click');
        }
      }
    }
    owed.pay();
    totalEl.textContent = t.bounces === 0 ? 'A straight shot: 0 bounces' : `Bounces: ${t.bounces}`;
    bandsRow.querySelectorAll('.mm-band').forEach((b) => b.classList.toggle('on', Number(b.dataset.b) === bandIdx));
    board.classList.add('done');
    board.dataset.bounces = String(t.bounces);
    board.dataset.rank = String(bandIdx);
    board.setAttribute('aria-label', `${board.getAttribute('aria-label')} The beam bounced ${t.bounces} time${t.bounces === 1 ? '' : 's'}.`);
    const pay = tables()[bandIdx];
    const line = t.bounces === 0 ? 'A straight shot' : `${t.bounces} bounce${t.bounces === 1 ? '' : 's'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(bandIdx >= 6 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(bandIdx >= 6 ? 90 : 40);
      if (bandIdx >= 6) winBanner('LONG BEAM', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, b) => h('tr', {}, h('td', { text: BAND_LABELS[b] }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b].toLocaleString('en-US')} of ${OUTCOMES.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A 3 by 3 grid holds nine cells, each empty, a "/" mirror or a "\\" mirror, drawn on its own (all 19,683 layouts equally likely). A beam of light enters the left edge of the middle row heading right and turns a quarter turn at every mirror until it leaves the grid. The number of mirrors it bounces off, counted each time it hits one, decides the pay.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Bounces' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }), h('th', { text: 'Layouts' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'You choose Calm or Wild before each deal. Both pay back exactly the same on average; Wild pays nothing for 1 or 2 bounces (about 2 deals in 3) and moves that money to the long beams: 6 to 7 bounces pay 5.56× and 8 or more 21.98×.' }),
        h('p', { class: 'muted small', text: 'A straight shot needs the middle row to be empty: 1 layout in 27. A beam can hit the same mirror twice, so the longest paths bounce 11 times.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES.toLocaleString('en-US')} equally likely layouts. Most deals pay well under the stake. Any single deal swings far from the average, and each layout is drawn on its own.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A beam enters the middle row and bounces off the mirrors. ${risk === 'wild' ? 'Wild: 1 or 2 bounces pay nothing, a straight shot pays ' + fmtX(tables()[0]) + ', a long path up to ' + fmtX(tables()[7]) + '.' : 'Calm: no bounce pays ' + fmtX(tables()[0]) + ', one to three pay least, a long path pays up to ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game mirrormaze' },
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
