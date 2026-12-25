// Tide Pools: six columns of 0 to 3 blocks stand side by side. Rain fills every dip between taller columns, one unit of water at a time, and the total water pays: a dry row
// pays nothing, one unit 0.2x, up to 11.84x for eight or more units. Return 96.0000%, exact over all 4,096 column sets (tools/simulate-tidepools.mjs). Shared with the
// player-favored Boost (tidepools-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { COLUMNS, LEVELS, MAX_HEIGHT, OUTCOMES, BAND_LABELS, PAYS, WILD_PAYS, waterPerColumn, totalWater, bandOf, returnFor } from './tidepools-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/tidepools.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [610, 788, 851, 674, 481, 306, 193, 98, 95]; // column sets by band, counted in tools/simulate-tidepools.mjs
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
const CELL = 44;

export function mount(root, ctx) {
  return mountPools(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tide Pools', pct: 96 });
}

/** Shared by Tide Pools (96%) and its Boost (102%): the same columns and rain, bigger pays for 7 and for 8 or more units of water. */
export function mountPools(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.tidepools.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const w = COLUMNS * CELL, hgt = MAX_HEIGHT * CELL;
  const stage = svg('svg', { class: 'tp-svg', viewBox: `-4 -4 ${w + 8} ${hgt + 12}`, 'aria-hidden': 'true' });
  // every slot (column c, level r counted from the bottom) has a faint outline, a block and a water square that are shown as the row is dealt and the rain falls
  const slots = [];
  for (let c = 0; c < COLUMNS; c++) {
    const col = [];
    for (let r = 0; r < MAX_HEIGHT; r++) {
      const x = c * CELL, y = (MAX_HEIGHT - 1 - r) * CELL;
      const g = svg('g', { class: 'tp-slot', transform: `translate(${x} ${y})` });
      g.append(svg('rect', { x: '2', y: '2', width: String(CELL - 4), height: String(CELL - 4), rx: '6', class: 'tp-bg' }));
      stage.append(g);
      col.push(g);
    }
    slots.push(col);
  }
  stage.append(svg('line', { x1: '-4', y1: String(hgt + 3), x2: String(w + 4), y2: String(hgt + 3), class: 'tp-ground' }));
  const totalEl = h('div', { class: 'tp-total', 'aria-hidden': 'true', text: '' });
  const bandsRow = h('div', { class: 'tp-bands', 'aria-hidden': 'true' }, BAND_LABELS.map((t, i) => h('span', { class: 'tp-band', 'data-b': String(i), text: t })));
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'tp-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'tp-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const board = h('div', { class: 'tp-board', role: 'img', 'aria-label': 'Six columns, not dealt yet' }, stage, totalEl, bandsRow);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal six columns. The rain fills every dip, and more water pays more.' });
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

  const clearSlot = (g) => { g.querySelector('.tp-block, .tp-water')?.remove(); g.classList.remove('block', 'water'); };
  const addBlock = (g) => { clearSlot(g); g.classList.add('block'); g.append(svg('rect', { x: '2', y: '2', width: String(CELL - 4), height: String(CELL - 4), rx: '6', class: 'tp-block' })); };
  const addWater = (g) => { clearSlot(g); g.classList.add('water'); g.append(svg('rect', { x: '2', y: '2', width: String(CELL - 4), height: String(CELL - 4), rx: '6', class: 'tp-water' })); };

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing the columns…';
    board.classList.remove('done');
    totalEl.textContent = '';
    bandsRow.querySelectorAll('.tp-band').forEach((b) => b.classList.remove('on'));
    slots.flat().forEach(clearSlot);
    const heights = Array.from({ length: COLUMNS }, () => randInt(LEVELS));
    const ret = returnFor(stake, heights, tables());
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let c = 0; c < COLUMNS; c++) {
      for (let r = 0; r < heights[c]; r++) addBlock(slots[c][r]);
      if (!reducedMotion()) { sfx('card'); await sleep(store.turboOn() ? 30 : 90); if (dead) return; }
    }
    stage.dataset.heights = heights.join(',');
    board.setAttribute('aria-label', `Columns, left to right, ${heights.join(', ')} blocks tall.`);
    const per = waterPerColumn(heights);
    const water = totalWater(heights);
    const bandIdx = bandOf(water);
    // the rain fills the dips one unit at a time, the lowest level first, left to right
    let k = 0;
    for (let r = 0; r < MAX_HEIGHT; r++) {
      for (let c = 0; c < COLUMNS; c++) {
        if (r >= heights[c] && r < heights[c] + per[c]) {
          addWater(slots[c][r]);
          k++;
          totalEl.textContent = `Water: ${k}`;
          if (!reducedMotion()) { sfx('click'); await sleep(store.turboOn() ? 40 : 110); if (dead) return; }
        }
      }
    }
    owed.pay();
    totalEl.textContent = water === 0 ? 'Dry row: no water' : `Water: ${water}`;
    bandsRow.querySelectorAll('.tp-band').forEach((b) => b.classList.toggle('on', Number(b.dataset.b) === bandIdx));
    board.classList.add('done');
    board.dataset.water = String(water);
    board.dataset.rank = String(bandIdx);
    board.setAttribute('aria-label', `${board.getAttribute('aria-label')} The pools hold ${water} unit${water === 1 ? '' : 's'} of water.`);
    const pay = tables()[bandIdx];
    const line = water === 0 ? 'A dry row' : `${water} unit${water === 1 ? '' : 's'} of water`;
    if (ret < stake) {
      sfx(ret === 0 ? 'lose' : 'click');
      message.className = 'dice-message lose';
      message.textContent = ret === 0 ? `${line}. Pays nothing.` : `${line}. Pays ${fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. Pays ${fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(bandIdx >= 7 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(bandIdx >= 7 ? 90 : 40);
      if (bandIdx >= 7) winBanner('FLOOD', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, b) => h('tr', {}, h('td', { text: b === 8 ? '8 or more' : BAND_LABELS[b] }), h('td', { text: p === 0 ? 'Nothing' : fmtX(p) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b].toLocaleString('en-US')} of ${OUTCOMES.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Six columns stand side by side, each 0, 1, 2 or 3 blocks tall, drawn on its own (all 4,096 sets equally likely). Rain falls and fills every dip between taller columns: a column holds water up to the lower of the tallest column on its left and the tallest on its right (counting itself), minus its own height. The units of water in all the pools decide the pay.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Water' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }), h('th', { text: 'Column sets' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'You choose Calm or Wild before each deal. Both pay back exactly the same on average; Wild pays nothing for 0, 1 or 2 units of water (more than half of the deals) and moves that money to the big rows.' }),
        h('p', { class: 'muted small', text: 'The most a row can hold is 12 units, when two 3-block columns stand at the ends and the four between them are empty: 1 set in 4,096.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES.toLocaleString('en-US')} equally likely column sets. A dry row (1 in 7 deals) pays nothing. Any single deal swings far from the average, and each set is drawn on its own.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six columns of 0 to 3 blocks. The rain fills every dip between taller columns, and the water pays: ${tables()[0] === 0 ? 'none pays nothing' : 'none pays ' + fmtX(tables()[0])}, 8 or more pays up to ${fmtX(tables()[8])}. ${risk === 'wild' ? 'Wild: the big rows pay more.' : 'Calm: pays are spread out.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game tidepools' },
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
