// Nim Heaps: three heaps of 1 to 7 sticks are drawn at random, then the game plays the winning move of the game of Nim for you if there is one (a move that leaves the other
// player a position they cannot win from), taking the fewest sticks it can. The number of sticks that move takes, 1 to 7, pays, and a lost position (no winning move) pays a
// little. Return 96.0000%, exact over all 343 positions (tools/simulate-nimheaps.mjs). Shared with the player-favored Boost (js/games/nimheaps-boost.js). The player picks Calm
// or Wild: two pay tables with the same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { HEAPS, MAX_STICKS, POSITIONS, BAND_LABELS, COUNTS, PAYS, WILD_PAYS, nimSum, bestMove, returnFor } from './nimheaps-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/nimheaps.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const SX = (i) => 44 + i * 40; // the x of the i-th stick in a heap
const ROW_Y = (r) => 14 + r * 56;
const COLORS = ['#ffd777', '#7fe0a8', '#86bdff'];
const HEAP_NAME = ['A', 'B', 'C'];

export function mount(root, ctx) {
  return mountNim(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Nim Heaps', pct: 96 });
}

/** Shared by Nim Heaps (96%) and its Boost (102%): the same heaps and rule, bigger pays for the hardest winning moves. */
export function mountNim(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.nimheaps.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'nh-svg', viewBox: '0 0 336 178', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'nh-count', 'aria-hidden': 'true', text: 'Nim-sum: –' });
  const board = h('div', { class: 'nh-board', role: 'img', 'aria-label': 'Three heaps, not drawn yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw three heaps. The game plays the winning move; a big one pays most.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'nh-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'nh-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the heaps (an array of three sizes); `mark` = { heap, take } lights the top `take` sticks of a heap, `lost` lights every stick red. */
  function draw(heaps, mark, lost = false) {
    svg.replaceChildren();
    heaps.forEach((n, r) => {
      svg.append(svgEl('text', { class: 'nh-name', x: 14, y: ROW_Y(r) + 32, 'text-anchor': 'middle' }, HEAP_NAME[r]));
      for (let i = 0; i < n; i++) {
        const take = mark && mark.heap === r && i >= n - mark.take;
        svg.append(svgEl('rect', { class: 'nh-stick' + (take ? ' take' : '') + (lost ? ' lost' : ''), 'data-heap': String(r), x: SX(i) - 13, y: ROW_Y(r), width: 26, height: 46, rx: 9, fill: take ? '#fff' : COLORS[r] }));
      }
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
    message.textContent = 'Drawing heaps…';
    board.classList.remove('done', 'idle');
    ['heaps', 'move', 'after'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Nim-sum: –';
    const heaps = Array.from({ length: HEAPS }, () => 1 + randInt(MAX_STICKS));
    const pays = tables();
    const ret = returnFor(stake, heaps, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const shown = [0, 0, 0];
    draw(shown);
    for (let r = 0; r < HEAPS; r++) {
      for (let i = 0; i < heaps[r]; i++) {
        await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 75, () => !dead);
        if (dead) return;
        shown[r]++;
        draw(shown);
      }
      sfx('card');
    }
    board.dataset.heaps = heaps.join(',');
    const s = nimSum(heaps);
    counter.textContent = `Nim-sum: ${s}`;
    const move = bestMove(heaps);
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 200 : 520, () => !dead);
    if (dead) return;
    let after = heaps.slice();
    if (move) {
      message.textContent = `Winning move: take ${move.take} from heap ${HEAP_NAME[move.heap]}.`;
      draw(heaps, move);
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 220 : 650, () => !dead);
      if (dead) return;
      after[move.heap] -= move.take;
      draw(after);
      counter.textContent = `Nim-sum after the move: ${nimSum(after)}`;
      sfx('click');
    } else {
      message.textContent = 'Nim-sum 0: no winning move. A lost position.';
      draw(heaps, null, true);
      sfx('lose');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 260, () => !dead);
    if (dead) return;
    const take = move ? move.take : 0;
    owed.pay();
    board.classList.add('done');
    board.dataset.move = move ? `${move.heap}:${move.take}` : 'lost';
    board.dataset.after = after.join(',');
    board.setAttribute('aria-label', `Heaps ${heaps.join(', ')}. ${move ? `The winning move takes ${move.take} from heap ${HEAP_NAME[move.heap]}.` : 'No winning move.'}`);
    const pay = pays[take];
    const line = move ? `Take ${move.take} from heap ${HEAP_NAME[move.heap]}` : 'Lost position';
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    if (ret < stake) {
      if (move) sfx('lose'); // a lost position already played it at the reveal
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const top = take >= 6;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (top) winBanner('BIG NIM MOVE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BAND_LABELS.map((label, b) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[b]) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b]} of ${POSITIONS}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Three heaps of sticks, each with 1 to 7 sticks (all 343 positions equally likely). In the game of Nim two players take turns removing any number of sticks from one heap, and whoever takes the last stick wins. A move wins when it leaves the other player a position they cannot win from; that happens exactly when the heap sizes do not XOR (add in binary without carrying) to 0. If there are winning moves the game plays the one that takes the fewest sticks, and the number of sticks it takes pays; if the heaps XOR to 0 the position is lost and pays a little. Pays are a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Result' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Positions' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for a lost position or a winning move of 1, 2 or 3 sticks.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 343 equally likely positions. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Three heaps of Nim; the game plays the smallest winning move. ${risk === 'wild' ? 'Wild: a lost position or a move of 1 to 3 sticks pays nothing, 7 sticks pays ' + fmtX(tables()[7]) + '.' : 'Calm: a lost position pays ' + fmtX(tables()[0]) + ', a move of 7 sticks ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw([0, 0, 0]);
  paint();
  // before the first deal: three sample heaps, dimmed (not drawn yet)
  draw([3, 5, 2]);
  board.classList.add('idle');
  root.append(
    h('section', { class: 'game nimheaps' },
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
