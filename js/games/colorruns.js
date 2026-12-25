// Color Runs: seven gems in a row, three colors. The fewer separate runs (blocks of neighboring gems of one color), the more it pays: one run
// (the whole row one color) pays 180.64x, two runs 10x, three 3x, four 0.8x, five 0.3x, six 0.1x, seven nothing. Return 96.0000%, exact over all
// 2,187 rows (tools/simulate-colorruns.mjs). Shared with the player-favored Boost (js/games/colorruns-boost.js). The shapes differ as well as the
// colors, so color is never the only cue.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { COLORS, LENGTH, ROWS, PAYS, WILD_PAYS, runs, runSpans, returnFor } from './colorruns-math.js';

const CHIPS = [100, 500, 1000, 5000];
const GLYPH = ['●', '▲', '■'];
const NAME = ['red', 'blue', 'green'];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
// exact rows with each number of runs, counted in tools/simulate-colorruns.mjs
const COUNTS = [0, 3, 36, 180, 480, 720, 576, 192];

export function mount(root, ctx) {
  return mountRuns(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Color Runs', pct: 96 });
}

/** Shared by Color Runs (96%) and its Boost (102%): the same rows and rule, a bigger one-run pay. */
export function mountRuns(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.colorruns.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const gems = Array.from({ length: LENGTH }, () => h('div', { class: 'cr-gem empty', 'aria-hidden': 'true' }));
  const bars = h('div', { class: 'cr-bars', 'aria-hidden': 'true' }, Array.from({ length: LENGTH }, () => h('span', { class: 'cr-b' })));
  const board = h('div', { class: 'cr-board', role: 'img', 'aria-label': 'Row of seven gems, not dealt yet' }, h('div', { class: 'cr-row' }, gems), bars);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. Fewer runs of one color pay more.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'cr-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'cr-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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
    board.classList.remove('done');
    bars.querySelectorAll('.cr-b').forEach((b) => (b.className = 'cr-b'));
    gems.forEach((g) => { g.className = 'cr-gem empty'; g.textContent = ''; delete g.dataset.c; });
    const row = Array.from({ length: LENGTH }, () => randInt(COLORS));
    const pays = tables();
    const ret = returnFor(stake, row, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    for (let i = 0; i < LENGTH; i++) {
      gems[i].className = 'cr-gem c' + row[i];
      gems[i].dataset.c = String(row[i]);
      gems[i].textContent = GLYPH[row[i]];
      sfx('card');
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 50 : 120);
      if (dead) return;
    }
    const n = runs(row);
    owed.pay();
    // draw each run as a bar under its gems, alternating two shades so neighboring runs read as separate
    runSpans(row).forEach(([a, b], k) => { for (let i = a; i <= b; i++) bars.children[i].className = `cr-b on k${k % 2}` + (i === a ? ' first' : '') + (i === b ? ' last' : ''); });
    board.classList.add('done');
    board.dataset.runs = String(n);
    board.setAttribute('aria-label', 'Row of seven gems: ' + row.map((c) => NAME[c]).join(', ') + `. ${n} run${n === 1 ? '' : 's'}.`);
    const pay = pays[n];
    const line = n === 1 ? 'One run: the whole row is one color' : `${n} runs`;
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. Not this time.`;
    } else if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(n <= 2 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(n <= 2 ? 90 : 50);
      if (n <= 2) winBanner(n === 1 ? 'ONE RUN' : 'TWO RUNS', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = [1, 2, 3, 4, 5, 6, 7].map((r) => h('tr', {}, h('td', { text: String(r) }), h('td', { text: calmPays[r] ? fmtX(calmPays[r]) : 'loses' }), h('td', { text: wildPays[r] ? fmtX(wildPays[r]) : 'loses' }), h('td', { text: COUNTS[r] / ROWS >= 0.01 ? ((COUNTS[r] / ROWS) * 100).toFixed(2) + '%' : '1 in ' + Math.round(ROWS / COUNTS[r]).toLocaleString('en-US') })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Seven gems in a row, each one of three colors (red circle, blue triangle, green square), drawn on its own. A run is a block of neighboring gems of one color, so the number of runs is one more than the number of color changes along the row. The pay is a multiple of your stake with the stake back inside it, and fewer runs pay more.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Runs' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Chance' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'The chances are exact, counted over all 2,187 possible rows.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 2,187 equally likely rows. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Seven gems, three colors. Fewer runs of one color pay more. ${risk === 'wild' ? 'Wild: five or more runs pay nothing, one run pays ' + fmtX(tables()[1]) + '.' : 'Calm: one run pays ' + fmtX(tables()[1]) + ', two ' + fmtX(tables()[2]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game colorruns' },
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
