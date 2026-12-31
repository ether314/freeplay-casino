// Pancake Sort: six pancakes of different sizes are stacked in a random order, then the game sorts them the shortest way, flip by flip: a spatula slides under the top
// k pancakes and turns them over. The fewest flips (0 to 7) pay: an already sorted stack and the two hardest stacks are rarest and pay most. Return 96.0000%, exact
// over all 720 orders (tools/simulate-pancakesort.mjs). Shared with the player-favored Boost (js/games/pancakesort-boost.js). The player picks Calm or Wild: two pay
// tables with the same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { PANCAKES, ORDERS, COUNTS, PAYS, WILD_PAYS, flip, flipsFor, solve, returnFor } from './pancakesort-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const CX = 168, TOP_Y = 14, CAKE_H = 26;
const WIDTH = (size) => 50 + size * 28; // 78 to 218 wide
const COLORS = ['#ffd777', '#e8a86a', '#d98a4e', '#c26d3a', '#a65a30', '#8a4a28'];
const FLIP_LABEL = (n) => (n === 1 ? '1 flip' : n + ' flips');
const BANDS = [0, 1, 2, 3, 4, 5, 6, 7];

export function mount(root, ctx) {
  return mountPancakes(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Pancake Sort', pct: 96 });
}

/** Shared by Pancake Sort (96%) and its Boost (102%): the same stacks and rule, a bigger pay for the hardest stacks. */
export function mountPancakes(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.pancakesort.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'pk-svg', viewBox: '0 0 336 186', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'pk-count', 'aria-hidden': 'true', text: 'Flips: 0' });
  const board = h('div', { class: 'pk-board', role: 'img', 'aria-label': 'Six pancakes, not stacked yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then stack six pancakes. The game sorts them in the fewest flips.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'pk-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'pk-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the stack (top pancake first; a shorter array is a stack still being built from the bottom); `spatula` is how many top pancakes the spatula is under. */
  function draw(stack, spatula = 0) {
    svg.replaceChildren();
    svg.append(svgEl('rect', { x: 40, y: TOP_Y + PANCAKES * CAKE_H + 2, width: 256, height: 6, rx: 3, fill: '#8a6a3a' }));
    const missing = PANCAKES - stack.length;
    stack.forEach((size, i) => {
      const y = TOP_Y + (missing + i) * CAKE_H;
      const g = svgEl('g', { class: 'pk-cake' + (i < spatula ? ' lift' : ''), 'data-size': String(size), 'data-pos': String(i) });
      g.append(svgEl('rect', { x: CX - WIDTH(size) / 2, y: y + 1, width: WIDTH(size), height: CAKE_H - 3, rx: 11, fill: COLORS[size - 1] }), svgEl('text', { x: CX, y: y + 18, 'text-anchor': 'middle' }, String(size)));
      svg.append(g);
    });
    if (spatula > 0) {
      const y = TOP_Y + (missing + spatula) * CAKE_H;
      svg.append(svgEl('rect', { class: 'pk-spatula', x: 22, y: y - 2, width: 292, height: 5, rx: 2.5 }));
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
    message.textContent = 'Stacking pancakes…';
    board.classList.remove('done', 'idle');
    ['flips', 'start'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Flips: 0';
    const order = shuffle([1, 2, 3, 4, 5, 6]);
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    draw([]);
    for (let i = PANCAKES - 1; i >= 0; i--) { // the bottom pancake first, so the stack builds upwards
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 210, () => !dead);
      if (dead) return;
      draw(order.slice(i));
      sfx('card');
    }
    const need = flipsFor(order);
    board.dataset.start = order.join('');
    message.textContent = need === 0 ? 'Already sorted!' : `Sorting in ${need} flip${need === 1 ? '' : 's'}…`;
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 200 : 520, () => !dead);
    if (dead) return;
    let cur = order.slice();
    let made = 0;
    for (const k of solve(order)) {
      draw(cur, k);
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 110 : 300, () => !dead);
      if (dead) return;
      cur = flip(cur, k);
      made++;
      counter.textContent = `Flips: ${made}`;
      draw(cur);
      sfx('click');
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 70 : 180, () => !dead);
      if (dead) return;
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 240, () => !dead);
    if (dead) return;
    draw(cur);
    owed.pay();
    board.classList.add('done');
    board.dataset.flips = String(made);
    board.setAttribute('aria-label', `Stack dealt top to bottom ${order.join(', ')}. Sorted in ${FLIP_LABEL(made)}.`);
    const pay = pays[need];
    const line = need === 0 ? 'Already sorted' : `Sorted in ${FLIP_LABEL(need)}`;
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
      const top = need === 0 || need === 7;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (top) winBanner(need === 0 ? 'ALREADY SORTED' : 'SEVEN FLIPS', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map((f) => h('tr', {}, h('td', { text: f === 0 ? '0 (already sorted)' : String(f) }), h('td', { text: fmtX(calmPays[f]) }), h('td', { text: wildPays[f] === 0 ? 'Nothing' : fmtX(wildPays[f]) }), h('td', { text: `${COUNTS[f]} of ${ORDERS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Six pancakes of sizes 1 (smallest) to 6 are stacked in a random order, all 720 orders equally likely. A flip slides a spatula under the top k pancakes and turns that part of the stack upside down. The game sorts the stack in the fewest flips, until the smallest pancake is on top and the sizes grow downwards. The fewest flips, 0 to 7, decide the pay, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Fewest flips' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Orders' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'No stack needs more than 7 flips (the pancake number of 6); two stacks do. Calm and Wild have the same return; Wild pays nothing for 3 or 4 flips.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 720 equally likely orders. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six pancakes sorted by flipping the top of the stack. ${risk === 'wild' ? 'Wild: 3 or 4 flips pay nothing, 7 flips pay ' + fmtX(tables()[7]) + '.' : 'Calm: already sorted pays ' + fmtX(tables()[0]) + ', 7 flips ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw([]);
  paint();
  // before the first deal: a sample stack of six pancakes, dimmed and not dealt
  draw([4, 1, 6, 2, 5, 3]);
  board.classList.add('idle');
  root.append(
    h('section', { class: 'game pancakesort' },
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
