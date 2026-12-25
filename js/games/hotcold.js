// Hot and Cold: a number from 1 to 9 is hidden. Press Deal, then pick any number: exact, hot (one away), warm (two or three away) or cold (four or more) pays by the number you picked. Each number has its own pay,
// set so that every number returns 96.0000% (the edge numbers pay most for an exact pick), exact over the nine hidden numbers (tools/simulate-hotcold.mjs). Shared with the player-favored Boost
// (js/games/hotcold-boost.js). Play money only.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PLACES, PAYS, BANDS, classOf, bandOf, returnFor } from './hotcold-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountDig(root, ctx, { pays: PAYS, title: 'Hot and Cold', pct: 96 });
}

/** Shared by Hot and Cold (96%) and its Boost (102%): the same field, bigger pays for a hit. */
export function mountDig(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the reveal)
  let dead = false;
  let phase = 'idle'; // idle | dig | wait
  let round = null; // { stake, hidden }
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const cells = Array.from({ length: PLACES }, (_, i) => h('button', { class: 'hcl-cell k' + classOf(i), 'data-cell': String(i), 'aria-label': `Number ${i + 1}, an exact pick pays ${fmtX(pays[classOf(i)][0])}`, disabled: true, onclick: () => pick(i) }, h('b', { text: String(i + 1) }), h('small', { text: fmtX(pays[classOf(i)][0]) })));
  const board = h('div', { class: 'hcl-board', role: 'group', 'aria-label': 'Nine numbers, one is hidden' }, h('div', { class: 'hcl-grid' }, cells));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then pick a number.' });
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
    cells.forEach((c) => (c.disabled = phase !== 'pick'));
  }
  const resetCells = () => cells.forEach((c, i) => { c.className = 'hcl-cell k' + classOf(i); c.querySelector('b').textContent = String(i + 1); c.querySelector('small').textContent = fmtX(pays[classOf(i)][0]); });

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['hidden', 'picked', 'rank'].forEach((k) => delete board.dataset[k]);
    resetCells();
    round = { stake: bet, hidden: randInt(PLACES) };
    owe(round.stake); // nothing is shown until a number is picked: leaving gives the stake back
    board.dataset.hidden = String(round.hidden);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'A number from 1 to 9 is hidden. Pick one: exact, hot, warm or cold.';
    sfx('click');
    paint();
  }

  async function pick(i) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    paint();
    const { stake, hidden } = round;
    const d = bandOf(i, hidden);
    const ret = returnFor(stake, hidden, i, pays);
    owe(ret); // picked: leaving now pays the pick
    cells[i].classList.add('picked');
    sfx('click');
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 450);
    if (dead) return;
    // show every number's band against the hidden number, and the hidden number itself
    cells.forEach((c, k) => {
      const dd = bandOf(k, hidden);
      c.classList.add(['exact', 'hot', 'warm', 'cold'][dd]);
      c.querySelector('b').textContent = String(k + 1);
      c.querySelector('small').textContent = k === hidden ? 'hidden' : ['', 'hot', 'warm', 'cold'][dd];
    });
    owed.pay();
    board.classList.add('done');
    board.dataset.picked = String(i);
    board.dataset.rank = String(d);
    board.setAttribute('aria-label', `The hidden number was ${hidden + 1}. You picked ${i + 1}: ${BANDS[d].toLowerCase()}.`);
    const pay = pays[classOf(i)][d];
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    const line = ['Exact', 'Hot, one away', 'Warm', 'Cold'][d] + ': the hidden number was ' + (hidden + 1);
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
      if (d === 0) winBanner('EXACT NUMBER', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const names = ['1 or 9', '2 or 8', '3 or 7', '4 or 6', '5'];
    const places = [['1', '1', '2', '5'], ['1', '2', '2', '4'], ['1', '2', '3', '3'], ['1', '2', '4', '2'], ['1', '2', '4', '2']];
    const rows = names.map((n, c) => h('tr', {}, h('td', { text: n }), ...[0, 1, 2, 3].map((b) => h('td', { text: `${fmtX(pays[c][b])} (${places[c][b]})` }))));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A number from 1 to 9 is hidden, each equally likely. You pick any number. An exact pick matches it; hot is one away; warm is two or three away; cold is four or more away. The pay is a multiple of your stake with the stake back inside it, and depends on the number you picked. The number of hidden places (out of 9) for each is in brackets.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You pick' }), h('th', { text: 'Exact' }), h('th', { text: 'Hot' }), h('th', { text: 'Warm' }), h('th', { text: 'Cold' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every number has exactly the same return: the edges pay most for an exact pick but are often cold; the middle is rarely cold and pays less.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever number you pick: on average ₿${pct} comes back for every ₿100 wagered, exact over all 9 equally likely hidden numbers. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Pick any number from 1 to 9: an exact pick pays ${fmtX(pays[0][0])} on the edge numbers down to ${fmtX(pays[4][0])} on the 5. A ${pct}% return whichever you pick. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game hotcold' + (pct > 96 ? ' is-boost' : '') },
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
