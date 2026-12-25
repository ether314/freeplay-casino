// Longest Climb: nine tiles numbered 1 to 9 are shuffled into a row. The game finds the longest climb, the most tiles that can be picked left to right with each bigger than the last, and
// lights it gold. Its length pays; a row that climbs all the way or falls all the way is a 1-in-362,880 jackpot. Return 96.0000%, exact over all 362,880 orders
// (tools/simulate-longestclimb.mjs). Shared with the player-favored Boost (js/games/longestclimb-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { TILES, ORDERS, COUNTS, PAYS, WILD_PAYS, longestClimb, returnFor } from './longestclimb-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/longestclimb.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountClimb(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Longest Climb', pct: 96 });
}

/** Shared by Longest Climb (96%) and its Boost (102%): the same row, bigger pays for the rarest climbs. */
export function mountClimb(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.longestclimb.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const tiles = Array.from({ length: TILES }, (_, i) => h('div', { class: 'lgc-tile empty', 'data-i': String(i), 'aria-hidden': 'true', text: '' }));
  const counter = h('div', { class: 'lgc-count', 'aria-hidden': 'true', text: 'Longest climb: –' });
  const board = h('div', { class: 'lgc-board', role: 'img', 'aria-label': 'Nine tiles, not drawn yet' }, h('div', { class: 'lgc-row' }, tiles), counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then shuffle nine tiles. The longest climb, each tile bigger than the last, is lit gold.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'lgc-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'lgc-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setTile(i, v) {
    const t = tiles[i];
    t.className = 'lgc-tile v' + v;
    t.textContent = String(v);
    t.dataset.v = String(v);
  }
  const clearTiles = () => tiles.forEach((t) => { t.className = 'lgc-tile empty'; t.textContent = ''; delete t.dataset.v; });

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
    message.textContent = 'Drawing symbols…';
    board.classList.remove('done');
    ['row', 'picks', 'length'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Longest climb: –';
    clearTiles();
    const row = Array.from({ length: TILES }, (_, i) => i + 1);
    for (let i = TILES - 1; i > 0; i--) { const j = randInt(i + 1); [row[i], row[j]] = [row[j], row[i]]; }
    const pays = tables();
    const ret = returnFor(stake, row, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < TILES; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 30 : 80);
      if (dead) return;
      setTile(i, row[i]);
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    const { length, picks } = longestClimb(row);
    for (let k = 0; k < picks.length; k++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 60 : 170);
      if (dead) return;
      tiles[picks[k]].classList.add('lit');
      counter.textContent = `Longest climb: ${k + 1}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.row = row.join('');
    board.dataset.picks = picks.join(',');
    board.dataset.length = String(length);
    board.setAttribute('aria-label', `Row ${row.join(' ')}. Longest climb ${length}: ${picks.map((p) => row[p]).join(', ')}.`);
    counter.textContent = `Longest climb: ${length}`;
    const pay = pays[length];
    const line = `Longest climb: ${length}${length === TILES ? ', the whole row' : ''}`;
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
      const top = length >= 7 || length === 1;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (length === TILES || length === 1) winBanner('PERFECT CLIMB', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, len) => (len === 0 ? null : h('tr', {}, h('td', { text: len === 1 ? '1 (falls all the way)' : len === TILES ? '9 (climbs all the way)' : String(len) }), h('td', { text: fmtX(calmPays[len]) }), h('td', { text: wildPays[len] === 0 ? 'Nothing' : fmtX(wildPays[len]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${ORDERS.toLocaleString('en-US')}` })))).filter(Boolean);
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The tiles 1 to 9 are shuffled into a row: all 362,880 orders are equally likely. The game finds the longest climb, the most tiles that can be picked from left to right with each bigger than the one before (not necessarily next to each other), and lights it. Its length pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Longest climb' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Orders' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the longest climb is 3 or 4.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 362,880 equally likely orders. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Nine tiles shuffled; the longest climb, each tile bigger than the last, is lit. ${risk === 'wild' ? 'Wild: a longest climb of 3 or 4 pays nothing, 9 pays ' + fmtX(tables()[9]) + '.' : 'Calm: a longest climb of 4 pays ' + fmtX(tables()[4]) + ', 9 pays ' + fmtX(tables()[9]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game longestclimb' },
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
