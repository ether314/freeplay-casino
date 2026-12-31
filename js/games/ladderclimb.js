// Ladder Climb: five rails, six levels of rungs (never two side by side). A marker starts on rail 1 and walks down, crossing at every rung it meets; the rail it ends on pays, and the far right
// is rarest. Return 96.0000%, exact over all 262,144 ladders (tools/simulate-ladderclimb.mjs). Shared with the player-favored Boost (js/games/ladderclimb-boost.js). The player picks Calm or
// Wild: two pay tables, same return.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { RAILS, LEVELS, LADDERS, SETS, COUNTS, PAYS, WILD_PAYS, pathOf, returnFor } from './ladderclimb-math.js';
import { needStyle } from '../style-on-demand.js';
import { PIECES } from './board-art.js';

await needStyle('css/ladderclimb.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const RX = (i) => 44 + i * 62;
const LY = (l) => 44 + l * 23;
const TOP = 24, BOTTOM = 178;
const RAIL_COLORS = ['#ffd777', '#7fe0a8', '#86bdff', '#ff8b95', '#d99ad8'];

export function mount(root, ctx) {
  return mountLadder(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Ladder Climb', pct: 96 });
}

/** Shared by Ladder Climb (96%) and its Boost (102%): the same ladder, bigger pays for the far rails. */
export function mountLadder(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.ladderclimb.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'ldc-svg', viewBox: '0 0 336 206', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'ldc-count', 'aria-hidden': 'true', text: 'Ends on rail: –' });
  const board = h('div', { class: 'ldc-board', role: 'img', 'aria-label': 'Five rails, no rungs yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw the ladder. The marker starts on rail 1 and the rail it ends on pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'ldc-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'ldc-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the rails with their pays, the rungs of the first `levels` levels, the path walked so far (`walk`, a list of [x, y] points) and the marker at its end (`at`, a rail 0..4 or -1). */
  function draw(ladder, levels, walk, endRailIdx) {
    svg.replaceChildren();
    for (let i = 0; i < RAILS; i++) {
      svg.append(svgEl('line', { class: 'ldc-rail', x1: RX(i), y1: TOP, x2: RX(i), y2: BOTTOM }));
      const pay = tables()[i];
      svg.append(svgEl('text', { class: 'ldc-pay' + (endRailIdx === i ? ' win' : ''), x: RX(i), y: BOTTOM + 21, 'text-anchor': 'middle' }, pay === 0 ? '0' : fmtX(pay)));
      svg.append(svgEl('text', { class: 'ldc-rn', x: RX(i), y: TOP - 8, 'text-anchor': 'middle' }, String(i + 1)));
    }
    for (let l = 0; l < levels; l++) for (const g of SETS[ladder[l]]) svg.append(svgEl('line', { class: 'ldc-rung', 'data-level': String(l), 'data-gap': String(g), x1: RX(g), y1: LY(l), x2: RX(g + 1), y2: LY(l) }));
    if (walk.length) {
      svg.append(svgEl('polyline', { class: 'ldc-walk', points: walk.map(([x, y]) => `${x},${y}`).join(' ') }));
      const [x, y] = walk[walk.length - 1];
      svg.append(svgEl('circle', { class: 'ldc-marker-base', cx: x, cy: y, r: 9, fill: '#f2c75c' }));
      svg.append(svgEl('image', { class: 'ldc-marker', href: PIECES + 'medal-lead.webp', x: x - 10, y: y - 10, width: 20, height: 20 }));
    }
  }

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    sfx('chip');
    draw(lastLadder, lastLadder.length, [], -1);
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

  let lastLadder = [];
  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Drawing the ladder…';
    board.classList.remove('done');
    ['ladder', 'end', 'path'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Ends on rail: –';
    const ladder = Array.from({ length: LEVELS }, () => randInt(8));
    lastLadder = ladder;
    const pays = tables();
    const ret = returnFor(stake, ladder, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    draw(ladder, 0, [], -1);
    for (let l = 1; l <= LEVELS; l++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 85, () => !dead);
      if (dead) return;
      draw(ladder, l, [], -1);
    }
    sfx('card');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 100 : 280, () => !dead);
    if (dead) return;
    const path = pathOf(ladder);
    const walk = [[RX(0), TOP]];
    draw(ladder, LEVELS, walk, -1);
    for (let l = 0; l < LEVELS; l++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 50 : 140, () => !dead);
      if (dead) return;
      walk.push([RX(path[l]), LY(l)]);
      if (path[l + 1] !== path[l]) { walk.push([RX(path[l + 1]), LY(l)]); sfx('click'); }
      draw(ladder, LEVELS, walk, -1);
    }
    walk.push([RX(path[LEVELS]), BOTTOM]);
    const end = path[LEVELS];
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 80 : 200, () => !dead);
    if (dead) return;
    owed.pay();
    draw(ladder, LEVELS, walk, end);
    board.classList.add('done');
    board.dataset.ladder = ladder.join('');
    board.dataset.end = String(end + 1);
    board.dataset.path = path.map((p) => p + 1).join('');
    board.setAttribute('aria-label', `The marker started on rail 1 and ended on rail ${end + 1}.`);
    counter.textContent = `Ends on rail: ${end + 1}`;
    const pay = pays[end];
    const line = `The marker ends on rail ${end + 1}`;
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
      const top = end >= 3;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (end === 4) winBanner('FAR RAIL', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, i) => h('tr', {}, h('td', { text: 'Rail ' + (i + 1) }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${c.toLocaleString('en-US')} of ${LADDERS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five rails and six levels. At each level the rungs between neighboring rails are drawn at random, never two side by side, which leaves 8 equally likely choices per level: all 262,144 ladders are equally likely. A marker starts on rail 1 and walks down, crossing at every rung it meets. The rail it ends on pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Ends on' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Ladders' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the marker ends on rail 1 or 2.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 262,144 equally likely ladders. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five rails, six levels of rungs; the marker starts on rail 1 and the rail it ends on pays. ${risk === 'wild' ? 'Wild: rails 1 and 2 pay nothing, rail 5 pays ' + fmtX(tables()[4]) + '.' : 'Calm: rail 1 pays ' + fmtX(tables()[0]) + ', rail 5 pays ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw([], 0, [], -1);
  paint();
  root.append(
    h('section', { class: 'game ladderclimb' },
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
