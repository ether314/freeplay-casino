// Symmetry Grid: a 3x3 grid of light and dark cells. The game tests it against six moves of the square (quarter turn, half turn, two straight mirrors, two diagonal
// mirrors) by turning or flipping the grid and seeing whether it looks the same. The set of moves that leave it unchanged decides the pay: no symmetry 0.2x, one mirror
// line 1x, up to 15.24x for a pattern with all eight. Return 96.0000%, exact over all 512 patterns (tools/simulate-symmetrygrid.mjs). Shared with the player-favored Boost
// (symmetrygrid-boost.js).
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { CELLS, OUTCOMES, MOVES, BAND_LABELS, PAYS, WILD_PAYS, symmetries, bandOf, returnFor } from './symmetrygrid-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/symmetrygrid.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [288, 192, 8, 8, 8, 8]; // patterns by band, counted in tools/simulate-symmetrygrid.mjs
const MARK = { turn90: '↻ 90°', turn180: '↻ 180°', mirrorlr: '↔', mirrorud: '↕', diag: '╲', anti: '╱' };
// the CSS that shows each move on the grid (screen y points down); the diagonal on a screen runs top left to bottom right for 'diag'
const SHOW = { turn90: 'rotate(90deg)', turn180: 'rotate(180deg)', mirrorlr: 'scaleX(-1)', mirrorud: 'scaleY(-1)', diag: 'rotate(90deg) scaleY(-1)', anti: 'rotate(90deg) scaleX(-1)' };

export function mount(root, ctx) {
  return mountSymmetry(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Symmetry Grid', pct: 96 });
}

/** Shared by Symmetry Grid (96%) and its Boost (102%): the same grid and rule, a bigger pay for all eight symmetries. */
export function mountSymmetry(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_symmetrygrid = 'freeplay.symmetrygrid.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_symmetrygrid) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const cells = Array.from({ length: CELLS }, (_, i) => h('div', { class: 'sg2-cell empty', 'data-i': String(i), 'aria-hidden': 'true' }));
  const gridEl = h('div', { class: 'sg2-grid' }, cells);
  const moveEls = MOVES.map((m) => h('div', { class: 'sg2-move', 'data-id': m.id, 'aria-hidden': 'true' }, h('b', { text: MARK[m.id] }), h('span', { text: m.label.replace('Mirror ', '').replace('on the ', '') })));
  const movesRow = h('div', { class: 'sg2-moves' }, moveEls);
  const noteEl = h('div', { class: 'sg2-note', 'aria-hidden': 'true', text: '' });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'sg2-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'sg2-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const board = h('div', { class: 'sg2-board', role: 'img', 'aria-label': 'A 3 by 3 grid, not dealt yet' }, gridEl, noteEl, movesRow);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal a pattern. The more it looks the same turned or flipped, the more it pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_symmetrygrid, id); } catch { /* blocked storage: the choice is just not remembered */ }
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
    noteEl.textContent = '';
    gridEl.style.transition = 'none';
    gridEl.style.transform = '';
    moveEls.forEach((m) => m.classList.remove('yes', 'no', 'now'));
    cells.forEach((c) => { c.className = 'sg2-cell empty'; delete c.dataset.v; });
    const grid = Array.from({ length: CELLS }, () => randInt(2));
    const ret = returnFor(stake, grid, tables());
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < CELLS; i++) {
      cells[i].className = 'sg2-cell ' + (grid[i] ? 'dark' : 'light');
      cells[i].dataset.v = String(grid[i]);
      if (!reducedMotion()) { sfx('card'); await sleepHere(store.turboOn() ? 25 : 70, () => !dead); if (dead) return; }
    }
    board.setAttribute('aria-label', `Pattern, row by row: ${[0, 3, 6].map((r) => grid.slice(r, r + 3).map((v) => (v ? 'dark' : 'light')).join(' ')).join('; ')}.`);
    const same = symmetries(grid);
    const band = bandOf(grid);
    // test each move: show it on the grid for a moment, then mark it as a match or not
    for (const m of MOVES) {
      moveEls.find((e) => e.dataset.id === m.id).classList.add('now');
      if (!reducedMotion()) {
        gridEl.style.transition = `transform ${store.turboOn() ? 120 : 320}ms ease`;
        gridEl.style.transform = SHOW[m.id];
        await sleepHere(store.turboOn() ? 160 : 420, () => !dead);
        if (dead) return;
      }
      const yes = same.includes(m.id);
      const el = moveEls.find((e) => e.dataset.id === m.id);
      el.classList.remove('now');
      el.classList.add(yes ? 'yes' : 'no');
      if (!reducedMotion()) {
        gridEl.style.transform = '';
        sfx(yes ? 'chime' : 'click');
        await sleepHere(store.turboOn() ? 120 : 300, () => !dead);
        if (dead) return;
      }
    }
    owed.pay();
    const word = same.length === 0 ? 'No symmetry' : `${same.length} of 6 moves match`;
    noteEl.textContent = word;
    board.classList.add('done');
    board.dataset.rank = String(band);
    board.setAttribute('aria-label', `${board.getAttribute('aria-label')} ${word}: ${BAND_LABELS[band]}.`);
    const pay = tables()[band];
    const line = `${BAND_LABELS[band]}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(band >= 3 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(band >= 3 ? 90 : 40);
      if (band >= 3) winBanner('SYMMETRY', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, b) => h('tr', {}, h('td', { text: BAND_LABELS[b] }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b]} of ${OUTCOMES}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A 3 by 3 grid has nine cells, each light or dark and drawn on its own (all 512 patterns equally likely). The game tests the pattern against six moves: a quarter turn, a half turn, a left-right mirror, an up-down mirror and the two diagonal mirrors. A move matches when the grid looks exactly the same afterwards. The set of moves that match decides the pay.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Matching moves' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }), h('th', { text: 'Patterns' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'You choose Calm or Wild before each deal. Both pay back exactly the same on average; Wild pays nothing for a pattern with no symmetry (more than half of the deals) and moves that money to the symmetric ones: one mirror line pays 0.5×, a half turn 5×, two diagonals or two straight mirrors 12× and all eight 20.44×.' }),
        h('p', { class: 'muted small', text: 'On a 3 by 3 grid a quarter-turn match forces every other move to match too. Those 8 patterns are the all-eight band: the center cell, the four edge cells and the four corner cells are each one color (2 × 2 × 2 = 8).' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES} equally likely patterns. More than half of the deals have no symmetry. Any single deal swings far from the average, and each pattern is drawn on its own.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A 3 by 3 pattern of light and dark cells. Turn it and flip it. ${risk === 'wild' ? 'Wild: no symmetry pays nothing, one mirror line pays ' + fmtX(tables()[1]) + ', all eight pays ' + fmtX(tables()[5]) + '.' : 'Calm: no symmetry pays ' + fmtX(tables()[0]) + ', one mirror line pays ' + fmtX(tables()[1]) + ', all eight pays ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  // before the first deal: a sample pattern of nine cells, dimmed (not dealt)
  [1, 0, 1, 0, 0, 0, 1, 1, 0].forEach((v, i) => { cells[i].className = 'sg2-cell ' + (v ? 'dark' : 'light'); cells[i].dataset.v = String(v); });
  board.classList.add('idle');
  root.append(
    h('section', { class: 'game symmetrygrid' },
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
