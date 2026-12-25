// Water Jugs: a 3-unit jug and a 5-unit jug start empty; six moves are drawn at random (fill a jug, empty a jug, pour one into the other) and the total water left pays. Totals of 1 and 7 are
// very rare; 4 cannot happen in six moves. Return 96.0000%, exact over all 46,656 move lists (tools/simulate-waterjugs.mjs). Shared with the player-favored Boost
// (js/games/waterjugs-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { JUG_A, JUG_B, MOVES, LISTS, ACTIONS, TOTALS, COUNTS, PAYS, WILD_PAYS, run, returnFor } from './waterjugs-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/waterjugs.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const UNIT = 20;
const BASE = 116;
const JUGS = [{ cap: JUG_A, x: 88, w: 64, color: '#86bdff' }, { cap: JUG_B, x: 184, w: 64, color: '#7fe0a8' }];

export function mount(root, ctx) {
  return mountJugs(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Water Jugs', pct: 96 });
}

/** Shared by Water Jugs (96%) and its Boost (102%): the same jugs and moves, bigger pays for the rare totals. */
export function mountJugs(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.waterjugs.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'wjg-svg', viewBox: '0 0 336 140', 'aria-hidden': 'true' });
  const pills = Array.from({ length: MOVES }, (_, i) => h('div', { class: 'wjg-pill', 'data-i': String(i), 'aria-hidden': 'true', text: `${i + 1}` }));
  const counter = h('div', { class: 'wjg-count', 'aria-hidden': 'true', text: 'Water left: –' });
  const board = h('div', { class: 'wjg-board', role: 'img', 'aria-label': 'A 3-unit jug and a 5-unit jug, both empty' }, svg, h('div', { class: 'wjg-moves' }, pills), counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw six moves. The total water left in the two jugs pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'wjg-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'wjg-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  // the glass pitchers (art lane, tools/assets/game-pieces.py): each picture is 96 wide and reaches 13 above its capacity line and 5 below the floor
  const glasses = JUGS.map((j) => svgEl('image', { class: 'wjg-glass', href: `assets/pieces/jug-${j.cap}.webp`, x: j.x + j.w / 2 - 48, y: BASE - j.cap * UNIT - 13, width: 96, height: j.cap * UNIT + 18 }));
  glasses[0].addEventListener('load', () => svg.classList.add('has-art')); // without the pictures, the drawn outline stays

  /** Draw the two jugs holding `levels` ([a, b]). */
  function draw(levels) {
    svg.replaceChildren();
    JUGS.forEach((j, i) => {
      const top = BASE - j.cap * UNIT;
      const lvl = levels[i];
      if (lvl > 0) {
        svg.append(svgEl('rect', { class: 'wjg-water', 'data-jug': String(j.cap), x: j.x + 2, y: BASE - lvl * UNIT, width: j.w - 4, height: lvl * UNIT, fill: j.color }));
        svg.append(svgEl('rect', { class: 'wjg-surface', x: j.x + 2, y: BASE - lvl * UNIT, width: j.w - 4, height: 2.5, fill: '#fff' }));
      }
      svg.append(glasses[i]);
      for (let u = 1; u < j.cap; u++) svg.append(svgEl('line', { class: 'wjg-tick', x1: j.x, y1: BASE - u * UNIT, x2: j.x + 10, y2: BASE - u * UNIT }));
      svg.append(svgEl('path', { class: 'wjg-jug', d: `M${j.x} ${top} V${BASE} H${j.x + j.w} V${top}` }));
      svg.append(svgEl('text', { class: 'wjg-cap', x: j.x + j.w / 2, y: BASE + 20, 'text-anchor': 'middle' }, `${j.cap}-unit jug: ${lvl}`));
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
    ['moves', 'jugs', 'total'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Water left: –';
    pills.forEach((p, i) => { p.className = 'wjg-pill'; p.textContent = String(i + 1); delete p.dataset.move; });
    const moves = Array.from({ length: MOVES }, () => randInt(6));
    const { states, a, b, total } = run(moves);
    const pays = tables();
    const ret = returnFor(stake, moves, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    draw([0, 0]);
    for (let i = 0; i < MOVES; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 70 : 420);
      if (dead) return;
      pills.forEach((p, k) => p.classList.toggle('now', k === i));
      pills[i].classList.add('on');
      pills[i].textContent = `${i + 1}. ${ACTIONS[moves[i]]}`;
      pills[i].dataset.move = String(moves[i]);
      draw(states[i + 1]);
      counter.textContent = `Water left: ${states[i + 1][0] + states[i + 1][1]}`;
      sfx('click');
    }
    pills.forEach((p) => p.classList.remove('now'));
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 260);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.moves = moves.join('');
    board.dataset.jugs = `${a},${b}`;
    board.dataset.total = String(total);
    board.setAttribute('aria-label', `Six moves: ${moves.map((k) => ACTIONS[k]).join(', ')}. The 3-unit jug holds ${a} and the 5-unit jug holds ${b}: ${total} in all.`);
    counter.textContent = `Water left: ${total}`;
    const pay = pays[total];
    const line = `${total} unit${total === 1 ? '' : 's'} of water left (${a} and ${b})`;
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
      const top = total === 1 || total === 7 || total === 2 || total === 6;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (total === 1 || total === 7) winBanner('RARE POUR', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = TOTALS.map((t) => h('tr', {}, h('td', { text: String(t) }), h('td', { text: fmtX(calmPays[t]) }), h('td', { text: wildPays[t] === 0 ? 'Nothing' : fmtX(wildPays[t]) }), h('td', { text: `${COUNTS[t].toLocaleString('en-US')} of ${LISTS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A 3-unit jug and a 5-unit jug start empty. Six moves are drawn, each one of six equally likely actions: fill the 3, fill the 5, empty the 3, empty the 5, pour the 3 into the 5, pour the 5 into the 3 (a pour stops when the target is full or the source is empty). All 46,656 lists of moves are equally likely. The total water left in the two jugs pays, as a multiple of your stake with the stake back inside it. A total of 4 cannot happen in six moves.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Water left' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Lists' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the jugs are empty or hold all 8.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 46,656 equally likely lists of moves. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A 3-unit and a 5-unit jug, six random moves; the total water left pays. ${risk === 'wild' ? 'Wild: empty jugs or 8 pay nothing, a total of 1 or 7 pays ' + fmtX(tables()[1]) + '.' : 'Calm: empty jugs or 8 pay ' + fmtX(tables()[0]) + ', a total of 1 or 7 pays ' + fmtX(tables()[1]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw([0, 0]);
  paint();
  root.append(
    h('section', { class: 'game waterjugs' },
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
