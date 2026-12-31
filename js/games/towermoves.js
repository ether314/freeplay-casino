// Tower Moves: four disks of different sizes are dropped on three pegs at random, then the game solves the puzzle the shortest way, one move at a time, until all
// four are stacked on the right-hand peg. The fewest moves (0 to 15) pays by band: an already built tower is rarest and pays most. Return 96.0000%, exact over all 81
// arrangements (tools/simulate-towermoves.mjs). Shared with the player-favored Boost (js/games/towermoves-boost.js). The player picks Calm or Wild: two pay
// tables with the same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { DISKS, STATES, GOAL, BAND_LABELS, COUNTS, PAYS, WILD_PAYS, distance, solve, bandOf, returnFor } from './towermoves-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/towermoves.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const PEG_X = [56, 168, 280];
const BASE_Y = 172, DISK_H = 24;
const WIDTH = [40, 60, 80, 100];
const COLORS = ['#ffd777', '#7fe0a8', '#86bdff', '#ff8b95'];
const GLYPH = ['1', '2', '3', '4']; // a number on every disk, so color is never the only cue

export function mount(root, ctx) {
  return mountTower(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Tower Moves', pct: 96 });
}

/** Shared by Tower Moves (96%) and its Boost (102%): the same disks and rule, a bigger pay for a tower already built. */
export function mountTower(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.towermoves.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'tm-svg', viewBox: '0 0 336 196', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'tm-count', 'aria-hidden': 'true', text: 'Moves: 0' });
  const board = h('div', { class: 'tm-board', role: 'img', 'aria-label': 'Four disks, not placed yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then drop four disks. The game solves the tower; few moves or many pay most.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'tm-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'tm-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the pegs and the disks placed so far (`pegs[i]` is the peg of disk i, or -1 if not yet placed); `hot` is the disk just moved. */
  function draw(pegs, hot = -1) {
    svg.replaceChildren();
    svg.append(svgEl('rect', { x: 8, y: BASE_Y, width: 320, height: 8, rx: 4, fill: '#8a6a3a' }));
    PEG_X.forEach((x, p) => {
      svg.append(svgEl('rect', { x: x - 3, y: 56, width: 6, height: BASE_Y - 56, rx: 3, fill: p === GOAL ? '#e3b45e' : '#8a6a3a' }));
      let level = 0;
      for (let d = DISKS - 1; d >= 0; d--) {
        if (pegs[d] !== p) continue;
        const g = svgEl('g', { class: 'tm-disk' + (d === hot ? ' hot' : ''), 'data-d': String(d), 'data-peg': String(p) });
        const y = BASE_Y - (level + 1) * DISK_H;
        g.append(svgEl('rect', { x: x - WIDTH[d] / 2, y: y + 1, width: WIDTH[d], height: DISK_H - 2, rx: 8, fill: COLORS[d] }), svgEl('text', { x, y: y + 17, 'text-anchor': 'middle' }, GLYPH[d]));
        svg.append(g);
        level++;
      }
    });
    PEG_X.forEach((x, p) => svg.append(svgEl('text', { class: 'tm-peglabel', x, y: 190, 'text-anchor': 'middle' }, p === GOAL ? 'goal' : String.fromCharCode(65 + p))));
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
    message.textContent = 'Dropping disks…';
    board.classList.remove('done', 'idle');
    ['moves', 'start'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Moves: 0';
    const state = [0, 0, 0, 0].map(() => randInt(3));
    const pays = tables();
    const ret = returnFor(stake, state, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const placed = [-1, -1, -1, -1];
    draw(placed);
    for (let d = DISKS - 1; d >= 0; d--) { // the biggest disk first, so the stacks build bottom-up
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 90 : 220, () => !dead);
      if (dead) return;
      placed[d] = state[d];
      draw(placed, d);
      sfx('card');
    }
    const need = distance(state);
    board.dataset.start = state.join('');
    message.textContent = need === 0 ? 'Already built!' : `Solving in ${need} move${need === 1 ? '' : 's'}…`;
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 200 : 520, () => !dead);
    if (dead) return;
    const cur = state.slice();
    let made = 0;
    for (const m of solve(state)) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 170, () => !dead);
      if (dead) return;
      cur[m.disk] = m.to;
      made++;
      counter.textContent = `Moves: ${made}`;
      draw(cur, m.disk);
      sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 260, () => !dead);
    if (dead) return;
    draw(cur);
    const band = bandOf(need);
    owed.pay();
    board.classList.add('done');
    board.dataset.moves = String(made);
    board.setAttribute('aria-label', `Disks on pegs ${state.map((p) => 'ABC'[p]).join(', ')}. Solved in ${made} move${made === 1 ? '' : 's'}.`);
    const pay = pays[band];
    const line = need === 0 ? 'Already built' : `Solved in ${need} move${need === 1 ? '' : 's'}`;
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
      const top = band === 0;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (top) winBanner('TOWER BUILT', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BAND_LABELS.map((label, b) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[b]) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b]} of ${STATES}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Four disks, numbered 1 (smallest) to 4 (biggest), each land on one of three pegs at random: all 81 arrangements are equally likely, and on each peg the biggest disk is at the bottom. The game then builds the tower on the right-hand peg the shortest way, moving one top disk at a time and never putting a bigger disk on a smaller one. The fewest moves, 0 to 15, decide the pay, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Fewest moves' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Arrangements' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Arrangements by exact moves 0 to 15: 1, 2, 2, 4, 2, 4, 4, 8, 2, 4, 4, 8, 4, 8, 8, 16. Calm and Wild have the same return; Wild pays nothing for 1 to 7 moves.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 81 equally likely arrangements. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Four disks on three pegs, solved the shortest way onto the goal peg. ${risk === 'wild' ? 'Wild: 1 to 7 moves pay nothing, an already built tower pays ' + fmtX(tables()[0]) + '.' : 'Calm: an already built tower pays ' + fmtX(tables()[0]) + ', 12 to 15 moves ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  // before the first deal: four sample disks stacked on peg A, dimmed (idle) and labelled not placed yet; the deal's draw replaces them
  draw([0, 0, 0, 0]);
  board.classList.add('idle');
  paint();
  root.append(
    h('section', { class: 'game towermoves' },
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
