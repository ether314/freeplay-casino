// Cheapest Route: a 3x3 grid of tolls (each 1, 2 or 3). A traveler goes from the top-left cell to the bottom-right cell, right or down only, and pays every cell on the
// way. The game finds the cheapest of the six routes and walks it; its cost, 5 to 15, decides the pay (a cost of 5 pays 12x; the common middle costs pay least; 12 and
// 13 or more pay again). Return 96.0000%, exact over all 19,683 grids (tools/simulate-cheapestroute.mjs). Shared with the player-favored Boost (cheapestroute-boost.js).
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { CELLS, OUTCOMES, ROUTES, BAND_LABELS, PAYS, WILD_PAYS, cheapestRoute, cheapestCost, bandOf, returnFor } from './cheapestroute-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [331, 1321, 2997, 4386, 4575, 3409, 1825, 664, 175]; // grids by band, counted in tools/simulate-cheapestroute.mjs

export function mount(root, ctx) {
  return mountRoute(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Cheapest Route', pct: 96 });
}

/** Shared by Cheapest Route (96%) and its Boost (102%): the same grid and rule, bigger pays for costs 12 and 13 or more. */
export function mountRoute(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_cheapestroute = 'freeplay.cheapestroute.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_cheapestroute) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const cells = Array.from({ length: CELLS }, (_, i) => h('div', { class: 'cr-cell empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('b', { text: '' }),
    i === 0 ? h('i', { class: 'cr-tag', text: 'START' }) : i === 8 ? h('i', { class: 'cr-tag', text: 'END' }) : null));
  const totalEl = h('div', { class: 'cr-total', 'aria-hidden': 'true', text: '' });
  const bandsRow = h('div', { class: 'cr-bands', 'aria-hidden': 'true' }, BAND_LABELS.map((t, i) => h('span', { class: 'cr-band', 'data-b': String(i), text: t })));
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'cr-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'cr-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const board = h('div', { class: 'cr-board', role: 'img', 'aria-label': 'A grid of nine tolls, not dealt yet' }, h('div', { class: 'cr-grid' }, cells), totalEl, bandsRow);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal the tolls. A cheap route and a costly one both pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_cheapestroute, id); } catch { /* blocked storage: the choice is just not remembered */ }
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
    message.textContent = 'Dealing the tolls…';
    board.classList.remove('done', 'idle');
    totalEl.textContent = '';
    bandsRow.querySelectorAll('.cr-band').forEach((b) => b.classList.remove('on'));
    cells.forEach((c) => { c.className = 'cr-cell empty'; c.querySelector('b').textContent = ''; delete c.dataset.v; });
    const grid = Array.from({ length: CELLS }, () => 1 + randInt(3));
    const ret = returnFor(stake, grid, tables());
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < CELLS; i++) {
      cells[i].className = 'cr-cell t' + grid[i];
      cells[i].dataset.v = String(grid[i]);
      cells[i].querySelector('b').textContent = String(grid[i]);
      if (!reducedMotion()) { sfx('card'); await sleepHere(store.turboOn() ? 25 : 70, () => !dead); if (dead) return; }
    }
    board.setAttribute('aria-label', `Tolls, row by row: ${grid.slice(0, 3).join(' ')}, ${grid.slice(3, 6).join(' ')}, ${grid.slice(6).join(' ')}.`);
    const route = ROUTES[cheapestRoute(grid)];
    const cost = cheapestCost(grid);
    const band = bandOf(cost);
    // the game walks the cheapest route, adding each toll
    let running = 0;
    for (let k = 0; k < route.length; k++) {
      running += grid[route[k]];
      cells[route[k]].classList.add('path');
      totalEl.textContent = `Route cost so far: ${running}`;
      if (!reducedMotion()) { sfx('click'); await sleepHere(store.turboOn() ? 90 : 260, () => !dead); if (dead) return; }
    }
    owed.pay();
    totalEl.textContent = `Cheapest route: ${cost}`;
    bandsRow.querySelectorAll('.cr-band').forEach((b) => b.classList.toggle('on', Number(b.dataset.b) === band));
    board.classList.add('done');
    board.dataset.cost = String(cost);
    board.setAttribute('aria-label', `Tolls, row by row: ${grid.slice(0, 3).join(' ')}, ${grid.slice(3, 6).join(' ')}, ${grid.slice(6).join(' ')}. The cheapest route costs ${cost}.`);
    const pay = tables()[band];
    const line = `Cheapest route ${cost}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(cost === 5 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(cost === 5 ? 90 : 50);
      if (cost === 5) winBanner('BARGAIN ROUTE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, b) => h('tr', {}, h('td', { text: b === 8 ? '13 or more' : BAND_LABELS[b] }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b].toLocaleString('en-US')} of ${OUTCOMES.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A 3 by 3 grid shows a toll of 1, 2 or 3 in every cell, each drawn on its own (all 19,683 grids equally likely). A traveler goes from the top-left cell to the bottom-right cell, moving only right or down, and pays the toll of every cell on the way, both ends included. There are six routes, and the game takes the cheapest. Its cost is 5 to 15 and decides the pay.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Cheapest cost' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }), h('th', { text: 'Grids' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'You choose Calm or Wild before each deal. Both pay back exactly the same on average; Wild pays nothing for costs 8, 9 and 10 (nearly two grids in three) and moves that money to the cheap and the costly routes: a cost of 5 pays 10×, 12 pays 6.02× and 13 or more 41.44×.' }),
        h('p', { class: 'muted small', text: 'A cost of 5 means every toll on the best route is 1, 1 in about 59 grids. The common costs, 8 to 10, pay least.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES.toLocaleString('en-US')} equally likely grids. Any single deal swings far from that, and there is no pattern to follow: each grid is drawn on its own.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A grid of tolls, 1 to 3. The cheapest right-or-down route from corner to corner decides the pay. ${risk === 'wild' ? 'Wild: costs 8 to 10 pay nothing, 5 pays ' + fmtX(tables()[0]) + ', 13 or more pays ' + fmtX(tables()[8]) + '.' : 'Calm: a cost of 5 pays ' + fmtX(tables()[0]) + ', 8 to 10 pay least.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  // before the first deal: nine sample tolls, dimmed and with no route drawn (not dealt)
  [2, 1, 3, 1, 3, 2, 3, 2, 1].forEach((v, i) => { cells[i].className = 'cr-cell t' + v; cells[i].querySelector('b').textContent = String(v); });
  board.classList.add('idle');
  root.append(
    h('section', { class: 'game cheapestroute' },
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
