// Tile Spiral: the tiles 1 to 9 are dealt onto a 3x3 board one at a time. The game reads the board in a spiral (clockwise from the top left corner and inwards) and marks each step up (an ascent)
// or down. The number of ascents pays; none or eight (the numbers rising or falling all the way) is a 1-in-362,880 jackpot. Return 96.0000%, exact over all 362,880 boards
// (tools/simulate-tilespiral.mjs). Shared with the player-favored Boost (js/games/tilespiral-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { TILES, BOARDS, SPIRAL, COUNTS, PAYS, WILD_PAYS, spiralOf, ascentsAt, returnFor } from './tilespiral-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/tilespiral.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountSpiral(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tile Spiral', pct: 96 });
}

/** Shared by Tile Spiral (96%) and its Boost (102%): the same board, bigger pays for the rarest counts. */
export function mountSpiral(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.tilespiral.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const cells = Array.from({ length: TILES }, (_, i) => h('div', { class: 'spl-cell empty', 'data-cell': String(i), 'aria-hidden': 'true' }, h('small', { text: '' }), h('b', { text: '' })));
  const grid = h('div', { class: 'spl-grid' }, cells);
  const seq = h('div', { class: 'spl-seq', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'spl-count', 'aria-hidden': 'true', text: 'Ascents: –' });
  const board = h('div', { class: 'spl-board', role: 'img', 'aria-label': 'A 3 by 3 board, no tiles yet' }, grid, seq, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal the tiles. The steps up along the spiral pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'spl-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'spl-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const clearBoard = () => {
    cells.forEach((c) => { c.className = 'spl-cell empty'; c.querySelector('b').textContent = ''; c.querySelector('small').textContent = ''; delete c.dataset.v; });
    seq.replaceChildren();
    counter.textContent = 'Ascents: –';
  };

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
    message.textContent = 'Dealing tiles…';
    board.classList.remove('done');
    ['board', 'spiral', 'ascents'].forEach((k) => delete board.dataset[k]);
    clearBoard();
    const tiles = Array.from({ length: TILES }, (_, i) => i + 1);
    for (let i = TILES - 1; i > 0; i--) { const j = randInt(i + 1); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
    const pays = tables();
    const ret = returnFor(stake, tiles, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < TILES; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 25 : 120);
      if (dead) return;
      const c = cells[i];
      c.className = 'spl-cell';
      c.querySelector('b').textContent = String(tiles[i]);
      c.dataset.v = String(tiles[i]);
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    const order = spiralOf(tiles);
    const up = ascentsAt(order);
    SPIRAL.forEach((cell, k) => { cells[cell].querySelector('small').textContent = String(k + 1); });
    for (let k = 0; k < TILES; k++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 40 : 200);
      if (dead) return;
      cells[SPIRAL[k]].classList.add('read');
      if (k > 0) seq.append(h('span', { class: 'spl-step' + (up.includes(k - 1) ? ' up' : ' down'), 'data-step': up.includes(k - 1) ? 'up' : 'down', text: up.includes(k - 1) ? '↑' : '↓' }));
      seq.append(h('span', { class: 'spl-num', text: String(order[k]) }));
      counter.textContent = `Ascents: ${up.filter((i) => i < k).length}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 240);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    const k = up.length;
    board.dataset.board = tiles.join('');
    board.dataset.spiral = order.join('');
    board.dataset.ascents = String(k);
    board.setAttribute('aria-label', `Board ${tiles.join(' ')}. Read in a spiral: ${order.join(', ')}. ${k} step${k === 1 ? '' : 's'} up.`);
    counter.textContent = `Ascents: ${k}`;
    const band = k;
    const pay = pays[band];
    const line = `${k} step${k === 1 ? '' : 's'} up along the spiral`;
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
      const top = k === 0 || k === 8 || k === 1 || k === 7;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (k === 0 || k === 8) winBanner('STRAIGHT LINE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => h('tr', {}, h('td', { text: String(k) }), h('td', { text: fmtX(calmPays[k]) }), h('td', { text: wildPays[k] === 0 ? 'Nothing' : fmtX(wildPays[k]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${BOARDS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The tiles 1 to 9 are shuffled onto a 3 by 3 board: all 362,880 boards are equally likely. The game reads the board in a spiral, clockwise from the top left corner and inwards, which gives a row of nine numbers, and counts the ascents: the steps where the next number is bigger than the one before. The count, 0 to 8, pays as a multiple of your stake with the stake back inside it. Eight ascents means the spiral reads 1 to 9 in order; none means 9 down to 1.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Ascents' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Boards' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for 4 ascents.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 362,880 equally likely boards. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Nine tiles on a 3 by 3 board, read in a spiral; the steps up pay. ${risk === 'wild' ? 'Wild: 4 ascents pay nothing, 0 or 8 pay ' + fmtX(tables()[0]) + '.' : 'Calm: 4 ascents pay ' + fmtX(tables()[4]) + ', 0 or 8 pay ' + fmtX(tables()[0]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game tilespiral' },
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
