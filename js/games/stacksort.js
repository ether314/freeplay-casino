// Stack Sort: six tiles 1 to 6 are dealt in a random order, then sent pass after pass through a stack (smaller tiles on top are popped off before a bigger one
// is pushed) until the row is sorted. The number of passes pays: a row already in order (0) and one that needs all five are rare and pay most. Return
// 96.0000%, exact over all 720 orders (tools/simulate-stacksort.mjs). Shared with the player-favored Boost (js/games/stacksort-boost.js). The player picks
// Calm or Wild: two pay tables with the same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { TILES, ORDERS, PAYS, WILD_PAYS, COUNTS, rowsFor, isSorted, returnFor } from './stacksort-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/stacksort.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const LABELS = ['Passes', 'Pass 1', 'Pass 2', 'Pass 3', 'Pass 4', 'Pass 5'];
const BANDS = [[0, '0 (already in order)'], [1, '1 pass'], [2, '2 passes'], [3, '3 passes'], [4, '4 passes'], [5, '5 passes (the most)']];

export function mount(root, ctx) {
  return mountStack(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Stack Sort', pct: 96 });
}

/** Shared by Stack Sort (96%) and its Boost (102%): the same tiles and rule, bigger pays at 0 and 5 passes. */
export function mountStack(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.stacksort.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const rowsEl = h('div', { class: 'ss-rows', 'aria-hidden': 'true' });
  const board = h('div', { class: 'ss-board', role: 'img', 'aria-label': 'Six tiles, not dealt yet' }, rowsEl);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal six tiles. Few or many passes through the stack pay most.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'ss-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'ss-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** One row of tiles with its label; `filled` is how many tiles are shown so far. */
  const makeRow = (k, row, filled) => h('div', { class: 'ss-row' + (isSorted(row) ? ' sorted' : ''), 'data-k': String(k) }, h('small', { text: k === 0 ? 'Dealt' : LABELS[k] }), h('div', { class: 'ss-tiles' }, row.map((v, i) => h('b', { class: 'ss-tile' + (i < filled ? '' : ' empty'), 'data-v': i < filled ? String(v) : null, text: i < filled ? String(v) : '' }))));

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
    delete board.dataset.passes;
    delete board.dataset.rows;
    const order = shuffle([1, 2, 3, 4, 5, 6]);
    const rows = rowsFor(order);
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    rowsEl.replaceChildren(makeRow(0, order, 0));
    for (let i = 0; i < TILES; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 200, () => !dead);
      if (dead) return;
      rowsEl.replaceChildren(makeRow(0, order, i + 1));
      sfx('card');
    }
    for (let k = 1; k < rows.length; k++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 140 : 380, () => !dead);
      if (dead) return;
      rowsEl.append(makeRow(k, rows[k], TILES));
      sfx('card');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 260, () => !dead);
    if (dead) return;
    const passes = rows.length - 1;
    owed.pay();
    board.classList.add('done');
    board.dataset.passes = String(passes);
    board.dataset.rows = rows.map((r) => r.join('')).join('|');
    board.setAttribute('aria-label', `Tiles dealt ${order.join(', ')}. Sorted after ${passes} pass${passes === 1 ? '' : 'es'}.`);
    const pay = pays[passes];
    const line = `${order.join(' ')}: ${passes === 0 ? 'already in order' : `sorted after ${passes} pass${passes === 1 ? '' : 'es'}`}`;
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
      const top = passes === 0 || passes === 5;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (top) winBanner(passes === 0 ? 'ALREADY SORTED' : 'FIVE PASSES', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map(([k, label]) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${COUNTS[k]} of ${ORDERS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Six tiles numbered 1 to 6 are dealt in a random order (all 720 orders equally likely). One pass through a stack: walk along the row; before each tile goes on the stack, every smaller tile on top of the stack is sent to the output; at the end the whole stack is emptied, top first. The output is the next row. The game repeats passes until the row reads 1 2 3 4 5 6, and the number of passes pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Passes' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Orders' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'No row needs more than five passes. 132 orders are sorted by one pass or none (a Catalan number). Calm and Wild have the same return; Wild pays nothing for one or two passes.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 720 equally likely orders. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six tiles sent through a stack until sorted. ${risk === 'wild' ? 'Wild: one or two passes pay nothing, five passes pay ' + fmtX(tables()[5]) + '.' : 'Calm: already sorted pays ' + fmtX(tables()[0]) + ', five passes ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  // before the first deal: a sample row of six tiles, dimmed and labelled as a sample, not as dealt
  const sampleRow = makeRow(0, [3, 6, 1, 5, 2, 4], TILES);
  sampleRow.querySelector('small').textContent = 'Sample';
  rowsEl.replaceChildren(sampleRow);
  board.classList.add('idle');
  root.append(
    h('section', { class: 'game stacksort' },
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
