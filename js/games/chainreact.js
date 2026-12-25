// Chain Reaction: a row of eight cells in three colors (A, B or C, each with its own shape). The game pops the leftmost run of three or more equal cells, the cells either side close up, and it
// repeats until no run of three is left, so one pop can set off the next. The number of cells popped pays; popping nearly everything is rare. Return 96.0000%, exact over all 6,561 rows
// (tools/simulate-chainreact.mjs). Shared with the player-favored Boost (js/games/chainreact-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { CELLS, ROWS, CLEARED, COUNTS, PAYS, WILD_PAYS, collapse, returnFor } from './chainreact-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/chainreact.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NAMES = ['A', 'B', 'C'];
const SHAPES = ['●', '▲', '■'];

export function mount(root, ctx) {
  return mountChain(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Chain Reaction', pct: 96 });
}

/** Shared by Chain Reaction (96%) and its Boost (102%): the same row and pops, bigger pays for the biggest chains. */
export function mountChain(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.chainreact.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const rowEl = h('div', { class: 'crx-row' });
  const counter = h('div', { class: 'crx-count', 'aria-hidden': 'true', text: 'Popped: –' });
  const board = h('div', { class: 'crx-board', role: 'img', 'aria-label': 'Eight cells, not drawn yet' }, rowEl, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw eight cells. Every run of three or more equal cells pops, and the gap closes.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'crx-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'crx-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw a row of cells (a list of colors 0 to 2); `lit` is a set of positions shown popping. An empty row keeps eight blank slots. */
  function drawRow(cells, lit = new Set()) {
    rowEl.replaceChildren();
    if (!cells.length) { for (let i = 0; i < CELLS; i++) rowEl.append(h('div', { class: 'crx-tile empty', 'aria-hidden': 'true' })); return; }
    cells.forEach((c, i) => rowEl.append(h('div', { class: 'crx-tile s' + c + (lit.has(i) ? ' lit' : ''), 'data-sym': NAMES[c], 'aria-hidden': 'true' }, NAMES[c], h('i', { class: 'gs', text: SHAPES[c] })))); // css/shapegemskin.css draws the shape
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
    message.textContent = 'Drawing cells…';
    board.classList.remove('done');
    ['row', 'cleared', 'left', 'pops'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Popped: –';
    const row = Array.from({ length: CELLS }, () => randInt(3));
    const pays = tables();
    const ret = returnFor(stake, row, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    drawRow([]);
    for (let i = 1; i <= CELLS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 30 : 85);
      if (dead) return;
      drawRow(row.slice(0, i));
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 280);
    if (dead) return;
    const { steps, left, cleared } = collapse(row);
    let popped = 0;
    for (const st of steps) {
      drawRow(st.before, new Set(Array.from({ length: st.len }, (_, k) => st.start + k)));
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 90 : 320);
      if (dead) return;
      popped += st.len;
      counter.textContent = `Popped: ${popped}`;
      const after = st.before.slice(0, st.start).concat(st.before.slice(st.start + st.len));
      drawRow(after);
      sfx('click');
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 60 : 200);
      if (dead) return;
    }
    if (!steps.length) drawRow(row);
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 220);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.row = row.map((x) => NAMES[x]).join('');
    board.dataset.cleared = String(cleared);
    board.dataset.left = left.map((x) => NAMES[x]).join('');
    board.dataset.pops = String(steps.length);
    board.setAttribute('aria-label', `Row ${board.dataset.row}. ${steps.length} pop${steps.length === 1 ? '' : 's'}, ${cleared} cell${cleared === 1 ? '' : 's'} popped${left.length ? `, ${board.dataset.left} left` : ', none left'}.`);
    counter.textContent = `Popped: ${cleared}`;
    const pay = pays[cleared];
    const line = cleared === 0 ? 'Nothing popped' : `${cleared} cells popped in ${steps.length} ${steps.length === 1 ? 'pop' : 'pops'}${cleared === CELLS ? ', the whole row' : ''}`;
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
      const top = cleared >= 7;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (cleared === CELLS) winBanner('CLEAN SWEEP', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = CLEARED.map((n) => h('tr', {}, h('td', { text: n === 0 ? 'Nothing' : n === CELLS ? '8 (whole row)' : String(n) }), h('td', { text: fmtX(calmPays[n]) }), h('td', { text: wildPays[n] === 0 ? 'Nothing' : fmtX(wildPays[n]) }), h('td', { text: `${COUNTS[n].toLocaleString('en-US')} of ${ROWS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Eight cells are drawn in a row, each one A, B or C with equal chance: all 6,561 rows are equally likely. Every run of three or more equal cells pops. The game pops the leftmost such run, the cells either side close up, and it repeats until no run of three is left. Popping 1 or 2 cells cannot happen. The number of cells popped pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Cells popped' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Rows' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when no cells pop or just 3 do.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 6,561 equally likely rows. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Eight cells in a row; every run of three or more equal cells pops and the gap closes, which can chain. ${risk === 'wild' ? 'Wild: popping nothing or 3 cells pays nothing, all 8 pay ' + fmtX(tables()[8]) + '.' : 'Calm: popping nothing pays ' + fmtX(tables()[0]) + ', all 8 pay ' + fmtX(tables()[8]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  drawRow([]);
  paint();
  root.append(
    h('section', { class: 'game chainreact' },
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
