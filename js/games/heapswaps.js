// Heap Swaps: seven keys 1 to 7 are dealt in a random order and each is added to a binary min-heap: it goes in the next free place of the tree, then swaps with
// its parent while the parent is bigger. The total number of swaps (0 to 10) pays by band; no swaps and nine or ten swaps are rare and pay most. Return
// 96.0000%, exact over all 5,040 orders (tools/simulate-heapswaps.mjs). Shared with the player-favored Boost (js/games/heapswaps-boost.js). The player
// picks Calm or Wild: two pay tables with the same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { KEYS, ORDERS, BAND_LABELS, COUNTS, PAYS, WILD_PAYS, build, bandOf, returnFor } from './heapswaps-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/heapswaps.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
// the complete binary tree of seven places: slot 0 is the root, slots 1 and 2 its children, 3 to 6 the leaves
const depthOf = (i) => Math.floor(Math.log2(i + 1));
const X = (i) => ((i + 1 - 2 ** depthOf(i) + 0.5) * 336) / 2 ** depthOf(i);
const Y = (i) => 24 + depthOf(i) * 50;

export function mount(root, ctx) {
  return mountHeap(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Heap Swaps', pct: 96 });
}

/** Shared by Heap Swaps (96%) and its Boost (102%): the same keys and rule, bigger pays at the two ends. */
export function mountHeap(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.heapswaps.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const keyChips = Array.from({ length: KEYS }, () => h('span', { class: 'hp-key empty', 'aria-hidden': 'true' }));
  const counter = h('div', { class: 'hp-count', 'aria-hidden': 'true', text: 'Swaps: 0' });
  const svg = svgEl('svg', { class: 'hp-svg', viewBox: '0 0 336 138', 'aria-hidden': 'true' });
  const board = h('div', { class: 'hp-board', role: 'img', 'aria-label': 'Seven keys, not dealt yet' }, h('div', { class: 'hp-keys' }, keyChips), svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal seven keys into a heap. No swaps, or very many, pays most.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'hp-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'hp-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Before the first deal: the empty tree of seven places, blank and unlit (no key, no swap), so the board is not bare. */
  function drawIdle() {
    svg.replaceChildren();
    for (let i = 1; i < KEYS; i++) svg.append(svgEl('line', { class: 'hp-edge', x1: X((i - 1) >> 1), y1: Y((i - 1) >> 1), x2: X(i), y2: Y(i) }));
    for (let i = 0; i < KEYS; i++) {
      const g = svgEl('g', { class: 'hp-node blank', transform: `translate(${X(i)} ${Y(i)})` });
      g.append(svgEl('circle', { r: 14 }));
      svg.append(g);
    }
  }
  /** Draw the heap (an array of keys by slot); `hot` are the slots just changed. */
  function draw(heap, hot = []) {
    svg.replaceChildren();
    for (let i = 1; i < heap.length; i++) svg.append(svgEl('line', { class: 'hp-edge' + (hot.includes(i) && hot.includes((i - 1) >> 1) ? ' on' : ''), x1: X((i - 1) >> 1), y1: Y((i - 1) >> 1), x2: X(i), y2: Y(i) }));
    heap.forEach((k, i) => {
      const g = svgEl('g', { class: 'hp-node' + (hot.includes(i) ? ' hot' : ''), 'data-slot': String(i), 'data-k': String(k), transform: `translate(${X(i)} ${Y(i)})` });
      g.append(svgEl('circle', { r: 14 }), svgEl('text', { y: 5, 'text-anchor': 'middle' }, String(k)));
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
    ['swaps', 'order', 'heap'].forEach((k) => delete board.dataset[k]);
    keyChips.forEach((c) => { c.className = 'hp-key empty'; c.textContent = ''; });
    counter.textContent = 'Swaps: 0';
    draw([]);
    const order = shuffle([1, 2, 3, 4, 5, 6, 7]);
    const { heap: finalHeap, steps } = build(order);
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const fast = reducedMotion() ? 0 : store.turboOn() ? 0.5 : 1;
    const heap = [];
    let swaps = 0;
    for (let i = 0; i < KEYS; i++) {
      await sleepHere(180 * fast, () => !dead);
      if (dead) return;
      keyChips[i].className = 'hp-key';
      keyChips[i].textContent = String(order[i]);
      heap.push(order[i]);
      draw(heap, [heap.length - 1]);
      sfx('card');
      for (const [c, p] of steps[i].swaps) {
        await sleepHere(150 * fast, () => !dead);
        if (dead) return;
        [heap[c], heap[p]] = [heap[p], heap[c]];
        swaps++;
        counter.textContent = `Swaps: ${swaps}`;
        draw(heap, [c, p]);
        sfx('click');
      }
    }
    await sleepHere(240 * fast, () => !dead);
    if (dead) return;
    draw(heap);
    const band = bandOf(swaps);
    owed.pay();
    board.classList.add('done');
    board.dataset.swaps = String(swaps);
    board.dataset.order = order.join(',');
    board.dataset.heap = finalHeap.join(',');
    board.setAttribute('aria-label', `Keys dealt ${order.join(', ')}. ${swaps} swap${swaps === 1 ? '' : 's'}. The heap reads ${finalHeap.join(', ')}.`);
    const pay = pays[band];
    const line = `${order.join(' ')}: ${swaps} swap${swaps === 1 ? '' : 's'}`;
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
      const top = band === 0 || band === 5;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (top) winBanner(band === 0 ? 'NO SWAPS' : 'SWAP STORM', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BAND_LABELS.map((label, b) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[b]) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b].toLocaleString('en-US')} of ${ORDERS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Seven keys numbered 1 to 7 are dealt in a random order (all 5,040 orders equally likely). Each key is added to a heap, a tree filled level by level from the left in which every parent is smaller than its children: the new key takes the next free place, then swaps with its parent for as long as the parent is bigger. The swaps over all seven keys, 0 to 10, decide the pay, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Swaps' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Orders' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Orders by exact swaps 0 to 10: 80, 360, 780, 1,109, 1,133, 849, 472, 192, 54, 10, 1. Calm and Wild have the same return; Wild pays nothing for 1 to 4 swaps.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 5,040 equally likely orders. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Seven keys added to a min-heap, swapping up past bigger parents. ${risk === 'wild' ? 'Wild: 1 to 4 swaps pay nothing, 9 or 10 swaps pay ' + fmtX(tables()[5]) + '.' : 'Calm: no swaps pays ' + fmtX(tables()[0]) + ', 9 or 10 swaps ' + fmtX(tables()[5]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  // before the first deal: the blank tree and the blank keys, dimmed (idle), labelled not dealt yet
  drawIdle();
  board.classList.add('idle');
  paint();
  root.append(
    h('section', { class: 'game heapswaps' },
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
