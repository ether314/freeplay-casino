// Treasure Dig: a treasure is buried in one of nine squares. Press Deal, then dig any square: a hit, a near miss (touching) or a far miss pays by the square you dug. Each square has its own pay, set so that
// every square returns 96.0000% (corners pay most for a hit, the center pays least), exact over the nine places (tools/simulate-treasuredig.mjs). Shared with the player-favored Boost
// (js/games/treasuredig-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PLACES, PAYS, DISTANCES, classOf, distanceOf, returnFor } from './treasuredig-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountDig(root, ctx, { pays: PAYS, title: 'Treasure Dig', pct: 96 });
}

/** Shared by Treasure Dig (96%) and its Boost (102%): the same field, bigger pays for a hit. */
export function mountDig(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the reveal)
  let dead = false;
  let phase = 'idle'; // idle | dig | wait
  let round = null; // { stake, treasure }
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const cells = Array.from({ length: PLACES }, (_, i) => h('button', { class: 'tdg-cell ' + classOf(i), 'data-cell': String(i), 'aria-label': `Square ${i + 1}, a hit pays ${fmtX(pays[classOf(i)][0])}`, disabled: true, onclick: () => dig(i) }, h('b', { text: fmtX(pays[classOf(i)][0]) }), h('small', { text: 'hit' })));
  const board = h('div', { class: 'tdg-board', role: 'group', 'aria-label': 'A three by three field, one square hides the treasure' }, h('div', { class: 'tdg-grid' }, cells));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then dig a square.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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
    cells.forEach((c) => (c.disabled = phase !== 'dig'));
  }
  const resetCells = () => cells.forEach((c, i) => { c.className = 'tdg-cell ' + classOf(i); c.querySelector('b').textContent = fmtX(pays[classOf(i)][0]); c.querySelector('small').textContent = 'hit'; });

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['treasure', 'dug', 'distance'].forEach((k) => delete board.dataset[k]);
    resetCells();
    round = { stake: bet, treasure: randInt(PLACES) };
    owe(round.stake); // nothing is shown until a square is dug: leaving gives the stake back
    board.dataset.treasure = String(round.treasure);
    phase = 'dig';
    message.className = 'dice-message';
    message.textContent = 'The treasure is buried. Dig a square: a hit, a near miss or a far miss.';
    sfx('click');
    paint();
  }

  async function dig(i) {
    if (phase !== 'dig' || dead) return;
    phase = 'wait';
    paint();
    const { stake, treasure } = round;
    const d = distanceOf(i, treasure);
    const ret = returnFor(stake, treasure, i, pays);
    owe(ret); // dug: leaving now pays the square
    cells[i].classList.add('dug');
    sfx('click');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 450, () => !dead);
    if (dead) return;
    // show every square's distance to the treasure, and the treasure itself
    cells.forEach((c, k) => {
      const dd = distanceOf(k, treasure);
      c.classList.add(['hit', 'near', 'far'][dd]);
      c.querySelector('b').textContent = k === treasure ? '★' : String(dd);
      c.querySelector('small').textContent = k === treasure ? 'treasure' : dd === 1 ? 'near' : 'far';
    });
    owed.pay();
    board.classList.add('done');
    board.dataset.dug = String(i);
    board.dataset.distance = String(d);
    board.setAttribute('aria-label', `Treasure in square ${treasure + 1}. You dug square ${i + 1}: ${DISTANCES[d].toLowerCase()}.`);
    const pay = pays[classOf(i)][d];
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    const line = d === 0 ? 'You found the treasure' : d === 1 ? 'Near: the treasure is touching your square' : 'Far: the treasure is two squares away';
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(d === 0 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(d === 0 ? 90 : 50);
      if (d === 0) winBanner('TREASURE FOUND', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const places = { corner: ['1', '3', '5'], edge: ['1', '5', '3'], center: ['1', '8', '0'] };
    const names = { corner: 'Corner (4 squares)', edge: 'Edge (4 squares)', center: 'Center (1 square)' };
    const rows = ['corner', 'edge', 'center'].map((c) => h('tr', {}, h('td', { text: names[c] }), ...[0, 1, 2].map((d) => h('td', { text: pays[c][d] === 0 && places[c][d] === '0' ? 'never' : `${fmtX(pays[c][d])} (${places[c][d]} of 9)` }))));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A treasure is buried in one of the nine squares of a 3 by 3 field, each equally likely. You dig any square. Your dig is a hit if you dug the treasure, near if the treasure is in a touching square (diagonals count), and far if it is two squares away. The pay is a multiple of your stake with the stake back inside it, and depends on the square you dug.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Square' }), h('th', { text: 'Hit' }), h('th', { text: 'Near' }), h('th', { text: 'Far' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every square has exactly the same return: a corner pays most for a hit but is often far; the center is rarely far and pays least.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever square you dig: on average ₿${pct} comes back for every ₿100 wagered, exact over all 9 equally likely places. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Dig any square: corners pay ${fmtX(pays.corner[0])} for a hit, edges ${fmtX(pays.edge[0])}, the center ${fmtX(pays.center[0])}. A ${pct}% return whichever you dig. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game treasuredig' + (pct > 96 ? ' is-boost' : '') },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      // the stake back before the choice, the drawn pay once it is made
      owed.close();
      round = null;
    },
  };
}
