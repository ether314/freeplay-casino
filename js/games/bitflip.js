// Bit Flip Lights: a 3x3 grid of lights, all off. Four presses are drawn at random; a press flips that light and the lights above, below, left and right of it. The number of lights on
// at the end pays; all dark and one or eight lights on are rare. Return 96.0000%, exact over all 6,561 press lists (tools/simulate-bitflip.mjs). Shared with the player-favored Boost
// (js/games/bitflip-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { CELLS, PRESSES, LISTS, COUNTS, PAYS, WILD_PAYS, run, returnFor } from './bitflip-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/bitflip.css'); // this game's sheet loads with the game, not with every page

const popcountOf = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const CELL_NAMES = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3'];
const LIT_COUNTS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export function mount(root, ctx) {
  return mountFlip(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Bit Flip Lights', pct: 96 });
}

/** Shared by Bit Flip Lights (96%) and its Boost (102%): the same grid and presses, bigger pays for the rarest counts. */
export function mountFlip(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.bitflip.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const cells = Array.from({ length: CELLS }, (_, i) => h('div', { class: 'bf-cell', 'data-cell': CELL_NAMES[i], 'aria-hidden': 'true', text: '○' }));
  const grid = h('div', { class: 'bf-grid' }, cells);
  const pills = Array.from({ length: PRESSES }, (_, i) => h('div', { class: 'bf-pill', 'data-i': String(i), 'aria-hidden': 'true', text: `${i + 1}` }));
  const counter = h('div', { class: 'bf-count', 'aria-hidden': 'true', text: 'Lights on: –' });
  const board = h('div', { class: 'bf-board', role: 'img', 'aria-label': 'A 3 by 3 grid of lights, all off' }, grid, h('div', { class: 'bf-moves' }, pills), counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw four presses. The lights left on pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'bf-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'bf-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Show the lights in `mask` (bit i = cell i on) and, if given, ring the pressed cell. */
  function draw(mask, pressed = -1) {
    cells.forEach((c, i) => {
      const on = (mask >> i & 1) === 1;
      c.className = 'bf-cell' + (on ? ' on' : '') + (i === pressed ? ' hit' : '');
      c.textContent = on ? '●' : '○';
      c.dataset.on = on ? '1' : '0';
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
    message.textContent = 'Drawing moves…';
    board.classList.remove('done');
    ['presses', 'lit', 'mask'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Lights on: –';
    pills.forEach((p, i) => { p.className = 'bf-pill'; p.textContent = String(i + 1); delete p.dataset.cell; });
    const presses = Array.from({ length: PRESSES }, () => randInt(CELLS));
    const { states, mask, lit } = run(presses);
    const pays = tables();
    const ret = returnFor(stake, presses, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    draw(0);
    for (let i = 0; i < PRESSES; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 480);
      if (dead) return;
      pills.forEach((p, k) => p.classList.toggle('now', k === i));
      pills[i].classList.add('on');
      pills[i].textContent = `${i + 1}. Press ${CELL_NAMES[presses[i]]}`;
      pills[i].dataset.cell = String(presses[i]);
      draw(states[i + 1], presses[i]);
      counter.textContent = `Lights on: ${popcountOf(states[i + 1])}`;
      sfx('click');
    }
    pills.forEach((p) => p.classList.remove('now'));
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 260);
    if (dead) return;
    draw(mask);
    owed.pay();
    board.classList.add('done');
    board.dataset.presses = presses.join('');
    board.dataset.lit = String(lit);
    board.dataset.mask = String(mask);
    board.setAttribute('aria-label', `Four presses: ${presses.map((c) => CELL_NAMES[c]).join(', ')}. ${lit} light${lit === 1 ? '' : 's'} on: ${cells.filter((c) => c.dataset.on === '1').map((c) => c.dataset.cell).join(', ') || 'none'}.`);
    counter.textContent = `Lights on: ${lit}`;
    const pay = pays[lit];
    const line = lit === 0 ? 'All dark' : `${lit} light${lit === 1 ? '' : 's'} on`;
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
      const top = lit === 0 || lit === 1 || lit === 2 || lit === 8;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (lit === 0) winBanner('LIGHTS OUT', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = LIT_COUNTS.map((t) => h('tr', {}, h('td', { text: t === 0 ? 'None (all dark)' : String(t) }), h('td', { text: fmtX(calmPays[t]) }), h('td', { text: wildPays[t] === 0 ? 'Nothing' : fmtX(wildPays[t]) }), h('td', { text: `${COUNTS[t].toLocaleString('en-US')} of ${LISTS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A 3 by 3 grid of lights starts dark. Four presses are drawn, each one of the 9 cells with equal chance: all 6,561 lists are equally likely. A press flips that light and the lights directly above, below, left and right of it. Pressing the same cell twice undoes itself. The number of lights on at the end pays, as a multiple of your stake with the stake back inside it. All 9 on cannot happen in four presses.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Lights on' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Lists' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when 4, 5 or 6 lights are on.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 6,561 equally likely press lists. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A 3 by 3 grid of lights and four random presses; a press flips that light and its neighbors, and the lights on at the end pay. ${risk === 'wild' ? 'Wild: 4, 5 or 6 lights on pay nothing, 1 or 8 pay ' + fmtX(tables()[1]) + ' and ' + fmtX(tables()[8]) + '.' : 'Calm: all dark pays ' + fmtX(tables()[0]) + ', 1 light on pays ' + fmtX(tables()[1]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw(0);
  paint();
  root.append(
    h('section', { class: 'game bitflip' },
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
