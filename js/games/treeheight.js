// Tree Height: seven keys 1 to 7 are dealt in a random order and each is dropped into a binary search tree (smaller goes left, bigger goes right). The pay
// depends on the height of the finished tree, the number of nodes on its longest path (3 to 7): a perfectly balanced tree (height 3) and a bare chain
// (height 7) are rare and pay most. Return 96.0000%, exact over all 5,040 orders (tools/simulate-treeheight.mjs). Shared with the player-favored Boost
// (js/games/treeheight-boost.js). The player picks Calm or Wild: two pay tables with the same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { KEYS, ORDERS, PAYS, WILD_PAYS, COUNTS, grow, height, longestPath, returnFor } from './treeheight-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/treeheight.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const X = (key) => 24 + (key - 1) * 48; // a key's place left to right is its number
const Y = (depth) => 18 + depth * 28;
const BANDS = [[3, 'Height 3 (balanced)'], [4, 'Height 4'], [5, 'Height 5'], [6, 'Height 6'], [7, 'Height 7 (a bare chain)']];

export function mount(root, ctx) {
  return mountTree(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tree Height', pct: 96 });
}

/** Shared by Tree Height (96%) and its Boost (102%): the same keys and rule, bigger pays at heights 3 and 7. */
export function mountTree(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.treeheight.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const chips7 = Array.from({ length: KEYS }, () => h('span', { class: 'th-key empty', 'aria-hidden': 'true' }));
  const svg = svgEl('svg', { class: 'th-svg', viewBox: '0 0 336 196', 'aria-hidden': 'true' });
  const board = h('div', { class: 'th-board', role: 'img', 'aria-label': 'Seven keys, not dealt yet' }, h('div', { class: 'th-keys' }, chips7), svg);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal seven keys into a tree. A balanced or a bare-chain tree pays most.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'th-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'th-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the tree grown by these keys; `fresh` is the key just added and `path` the keys of the longest path, if any. */
  function draw(keys, fresh, path = []) {
    svg.replaceChildren();
    if (!keys.length) return;
    const { depth, parent } = grow(keys);
    for (const k of keys) if (parent[k]) svg.append(svgEl('line', { class: 'th-edge' + (path.includes(k) && path.includes(parent[k]) ? ' on' : ''), x1: X(parent[k]), y1: Y(depth[parent[k]]), x2: X(k), y2: Y(depth[k]) }));
    for (const k of keys) {
      const g = svgEl('g', { class: 'th-node' + (k === fresh ? ' new' : '') + (path.includes(k) ? ' on' : ''), 'data-k': String(k), 'data-d': String(depth[k]), transform: `translate(${X(k)} ${Y(depth[k])})` });
      g.append(svgEl('circle', { r: 13 }), svgEl('text', { y: 5, 'text-anchor': 'middle' }, String(k)));
      svg.append(g);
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
    delete board.dataset.height;
    delete board.dataset.order;
    chips7.forEach((c) => { c.className = 'th-key empty'; c.textContent = ''; });
    draw([]);
    const order = shuffle([1, 2, 3, 4, 5, 6, 7]);
    const pays = tables();
    const ret = returnFor(stake, order, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < KEYS; i++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 90 : 240, () => !dead);
      if (dead) return;
      chips7[i].className = 'th-key';
      chips7[i].textContent = String(order[i]);
      draw(order.slice(0, i + 1), order[i]);
      sfx('card');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 260, () => !dead);
    if (dead) return;
    const ht = height(order);
    owed.pay();
    draw(order, null, longestPath(order));
    board.classList.add('done');
    board.dataset.height = String(ht);
    board.dataset.order = order.join(',');
    board.setAttribute('aria-label', `Keys dealt ${order.join(', ')}. The tree is ${ht} nodes tall.`);
    const pay = pays[ht];
    const line = `${order.join(' ')}: a tree ${ht} tall`;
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
      const top = ht === 3 || ht === 7;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (top) winBanner(ht === 3 ? 'BALANCED TREE' : 'BARE CHAIN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map(([ht, label]) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[ht]) }), h('td', { text: wildPays[ht] === 0 ? 'Nothing' : fmtX(wildPays[ht]) }), h('td', { text: `${COUNTS[ht].toLocaleString('en-US')} of ${ORDERS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Seven keys numbered 1 to 7 are dealt in a random order (all 5,040 orders equally likely). Each key is dropped into a binary search tree: the first is the root, and every later key goes left of a node if it is smaller and right if it is bigger, down to a free place. The height is the number of nodes on the longest path from the root, 3 to 7. The pay depends on the height, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Tree' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Orders' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'A bare chain needs every key to land on the same side of the one before: 64 orders in 5,040. Calm and Wild have the same return; Wild pays nothing for height 4.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 5,040 equally likely orders. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Seven keys dropped into a search tree, smaller left, bigger right. ${risk === 'wild' ? 'Wild: height 4 pays nothing, a bare chain pays ' + fmtX(tables()[7]) + '.' : 'Calm: a balanced tree pays ' + fmtX(tables()[3]) + ', a bare chain ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  // before the first deal: a sample tree of the seven keys, dimmed, with no longest path marked (not dealt)
  draw([4, 2, 6, 1, 3, 5, 7]);
  board.classList.add('idle');
  root.append(
    h('section', { class: 'game treeheight' },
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
