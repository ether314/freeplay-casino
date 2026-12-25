// Lattice Walk: a walker crosses a 6 by 6 grid from the top-left cell, stepping right or down on each of ten coin flips, and stops at the bottom row or the last column. How far the exit is along its edge pays.
// The exit cell is lit gold. Return 96.0000%, exact over all 1,024 flip strings (tools/simulate-latticewalk.mjs). Shared with the player-favored Boost
// (js/games/latticewalk-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { N, ROLLS, FLIPS, HANDS, COUNTS, PAYS, WILD_PAYS, handOf, scoringAt, walkOf, returnFor } from './latticewalk-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountWalk(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Lattice Walk', pct: 96 });
}

/** Shared by Lattice Walk (96%) and its Boost (102%): the same walk, bigger pays for the exits along the edge. */
export function mountWalk(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.latticewalk.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const tiles = Array.from({ length: N * N }, (_, i) => h('div', { class: 'lwk-cell' + (i === 0 ? ' start' : ''), 'data-i': String(i), 'aria-hidden': 'true' }, h('b', { text: i === 0 ? 'S' : '' })));
  const handEl = h('div', { class: 'lwk-hand', 'aria-hidden': 'true', text: 'Exit: –' });
  const board = h('div', { class: 'lwk-board', role: 'img', 'aria-label': 'A six by six grid, no walk yet' }, h('div', { class: 'lwk-grid' }, tiles), handEl);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then start the walk. How far the exit is along its edge pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'lwk-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'lwk-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const clearGrid = () => { tiles.forEach((t, i) => { t.className = 'lwk-cell' + (i === 0 ? ' start' : ''); t.querySelector('b').textContent = i === 0 ? 'S' : ''; }); handEl.textContent = 'Exit: –'; };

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
    message.textContent = 'Walking…';
    board.classList.remove('done');
    ['roll', 'path', 'hand', 'lit'].forEach((k) => delete board.dataset[k]);
    clearGrid();
    const id = Array.from({ length: FLIPS }, () => randInt(2)).reduce((acc, d, i) => acc + d * 2 ** i, 0);
    const path = walkOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let s = 1; s < path.length; s++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 40 : 260);
      if (dead) return;
      const [pr, pc] = path[s - 1];
      const [r, c] = path[s];
      const prev = tiles[pr * N + pc];
      prev.classList.add('seen');
      prev.querySelector('b').textContent = pr === r ? '→' : '↓';
      tiles[r * N + c].classList.add('here');
      if (s > 1) tiles[pr * N + pc].classList.remove('here');
      if (!reducedMotion() && !store.turboOn()) sfx('coin'); // one per landing; in a blur the result's effect plays alone
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 320);
    if (dead) return;
    const hand = handOf(id);
    const lit = scoringAt(id);
    for (const i of lit) { tiles[i].classList.add('scoring'); tiles[i].querySelector('b').textContent = '★'; }
    handEl.textContent = `Exit: ${HANDS[hand]}`;
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.roll = String(id);
    board.dataset.path = path.map(([r, c]) => r * N + c).join(',');
    board.dataset.hand = String(hand);
    board.dataset.lit = lit.join(',');
    board.setAttribute('aria-label', `The walk left the grid ${HANDS[hand].toLowerCase()}, after ${path.length - 1} steps.`);
    const band = hand;
    const pay = pays[band];
    const line = HANDS[hand];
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
      const top = hand === 0;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (hand === 0) winBanner('STRAIGHT ALONG THE EDGE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = HANDS.map((lbl, i) => h('tr', {}, h('td', { text: lbl }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${ROLLS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A walker starts in the top-left cell of a 6 by 6 grid. Ten coin flips decide its steps, right or down, and it stops as soon as it reaches the bottom row or the last column: all 1,024 flip strings are equally likely. The exit cell pays by its distance along its edge, as a multiple of your stake with the stake back inside it: right along the edge pays most, and an exit beside the far corner pays least. The exit is lit.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Exit' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Walks' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for an exit beside the corner.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 1,024 equally likely rolls. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A walk across a grid, and the exit pays. ${risk === 'wild' ? 'Wild: beside the corner pays nothing, along the edge pays ' + fmtX(tables()[0]) + '.' : 'Calm: two in pays ' + fmtX(tables()[2]) + ', along the edge pays ' + fmtX(tables()[0]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game latticewalk' + (pct > 96 ? ' is-boost' : '') },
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
