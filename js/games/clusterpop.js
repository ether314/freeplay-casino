// Cluster Pop: a 3 by 3 grid of gems in four colours. Groups of two or more same-colour gems that touch along a side are clusters, and
// each cluster pays by its size (2 pays 0.1x up to the whole grid at 4,302.06x); all clusters add up. Return 96.0000%, exact over all
// 262,144 grids (tools/simulate-clusterpop.mjs). The shapes differ as well as the colours, so colour is never the only cue.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAYS, CELLS, COLORS, GRIDS, GRIDS_WITH_AT_LEAST, clusters, multipleFor, returnFor } from './clusterpop-math.js';

const BASE = { pays: PAYS, title: 'Cluster Pop', pct: 96, allText: '4,302.06' };

const CHIPS = [100, 500, 1000, 5000];
const GLYPH = ['●', '▲', '■', '◆'];
const NAME = ['red', 'blue', 'green', 'gold'];
const mult = (n) => String(n);
const oddsText = (p) => (p >= 0.01 ? (p * 100).toFixed(2) + '%' : '1 in ' + Math.round(1 / p).toLocaleString('en-US'));

export function mount(root, ctx) {
  return mountCluster(root, ctx, BASE);
}

/** Shared by Cluster Pop (96%) and its player-favored Boost (102%): the same grid and rules, a different whole-grid pay. */
export function mountCluster(root, ctx, { pays, title, pct, allText }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const cells = Array.from({ length: CELLS }, () => h('div', { class: 'cp-cell empty', 'aria-hidden': 'true' }));
  const board = h('div', { class: 'cp-board', role: 'img', 'aria-label': 'Gem grid, not dealt yet' }, cells);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. Same-colour gems that touch pay.' });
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
    const grid = Array.from({ length: CELLS }, () => randInt(COLORS));
    cells.forEach((c) => { c.className = 'cp-cell empty'; c.textContent = ''; });
    board.setAttribute('aria-label', 'Dealing');
    for (let i = 0; i < CELLS; i++) {
      cells[i].className = 'cp-cell c' + grid[i];
      cells[i].dataset.c = String(grid[i]);
      cells[i].textContent = GLYPH[grid[i]];
      sfx('card');
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 50 : 110);
      if (dead) return;
    }
    const found = clusters(grid);
    const ret = returnFor(stake, grid, pays);
    if (ret > 0) store.payout(ret);
    store.finishRound();
    found.forEach((cl) => cl.cells.forEach((i) => cells[i].classList.add('hit')));
    cells.forEach((c) => { if (!c.classList.contains('hit')) c.classList.add('lone'); }); // lone gems pay nothing, so they step back
    board.setAttribute('aria-label', 'Gem grid: ' + grid.map((c, i) => `${i + 1} ${NAME[c]}`).join(', '));
    const total = multipleFor(grid, pays);
    const best = found.reduce((m, c) => Math.max(m, c.size), 0);
    if (!found.length) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No two gems touch. Not this time.';
    } else if (isQuietWin(ret, stake) || ret < stake) {
      sfx('click');
      message.className = 'dice-message' + (ret < stake ? ' lose' : '');
      message.textContent = `${found.length === 1 ? 'A cluster' : found.length + ' clusters'} of ${found.map((c) => c.size).join(' and ')}. Pays ×${total.toFixed(2)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(best >= 6 ? 'tier' : 'cashout', 2);
      message.className = 'dice-message win';
      message.textContent = `Cluster of ${found.map((c) => c.size).join(' and ')}! Pays ×${total.toFixed(2)}. You win ${fmt(ret - stake)}.`;
      coinShower(best >= 6 ? 90 : 50);
      if (best >= 6 || ret >= 10 * stake) winBanner('CLUSTER', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = Object.keys(pays).map((k) => h('tr', {}, h('td', { text: k === '9' ? '9 (the whole grid)' : k }), h('td', { text: `×${mult(pays[k])}` }), h('td', { text: oddsText(GRIDS_WITH_AT_LEAST[k] / GRIDS) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A cluster is two or more gems of one colour touching along a side (corners do not count). Every cluster on the grid pays by its size, as a multiple of your stake with the stake back inside it, and the clusters add up. A lone gem pays nothing.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Cluster size' }), h('th', { text: 'Pays' }), h('th', { text: 'Grids with one' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Each of the nine gems is one of four colours, drawn on its own. The whole grid in one colour is 1 grid in 65,536.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 262,144 grids. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  paint();
  root.append(
    h('section', { class: 'game clusterpop' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: '2 touching · 0.1×' }), h('span', { class: 'ck-pay', text: `all 9 · ${allText}×` })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      h('p', { class: 'hint', text: 'Nine gems in four colours. Touching same-colour gems form clusters, and every cluster pays by its size. A ' + pct + '% return on average; Space deals.' }),
    ),
  );
  return { unmount() { dead = true; offSpace(); } };
}
