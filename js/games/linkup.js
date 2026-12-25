// Link Up: eight points on a ring and seven links drawn at random among the 28 possible pairs. Points joined by links form groups; the size of the biggest
// group (3 to 8) pays, and a scattered picture, with the biggest group only 3 or 4 points, is rare and pays most. Return 96.0000%, exact over all 1,184,040
// sets of links (tools/simulate-linkup.mjs). Shared with the player-favored Boost (js/games/linkup-boost.js). The player picks Calm or Wild: two pay tables
// with the same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { POINTS, LINKS, SETS, PAIRS, COUNTS, SIZES, PAYS, WILD_PAYS, groupsOf, returnFor } from './linkup-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/linkup.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const CX = 168, CY = 112, R = 84;
const PX = (p) => CX + R * Math.sin((p * 2 * Math.PI) / POINTS);
const PY = (p) => CY - R * Math.cos((p * 2 * Math.PI) / POINTS);
const SHADES = ['#ff8b95', '#86bdff', '#7fe0a8', '#c9a3ff', '#ffb98a'];
const name = ([a, b]) => `${a + 1}-${b + 1}`;

export function mount(root, ctx) {
  return mountLink(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Link Up', pct: 96 });
}

/** Shared by Link Up (96%) and its Boost (102%): the same points and links, bigger pays at the two ends. */
export function mountLink(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.linkup.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'lu-svg', viewBox: '0 0 336 224', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'lu-count', 'aria-hidden': 'true', text: 'Links: 0 of ' + LINKS });
  const board = h('div', { class: 'lu-board', role: 'img', 'aria-label': 'Eight points, no links yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw seven links. A scattered picture pays most.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'lu-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'lu-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the points and the links drawn so far (indexes into PAIRS); with `groups`, shade each group and light the biggest. */
  function draw(links, groups) {
    svg.replaceChildren();
    const shade = new Map();
    if (groups) groups.forEach((g, gi) => g.forEach((p) => shade.set(p, gi)));
    for (const i of links) {
      const [a, b] = PAIRS[i];
      const on = groups && shade.get(a) === 0;
      svg.append(svgEl('line', { class: 'lu-link' + (on ? ' on' : ''), 'data-pair': name(PAIRS[i]), x1: PX(a), y1: PY(a), x2: PX(b), y2: PY(b) }));
    }
    for (let p = 0; p < POINTS; p++) {
      const gi = shade.get(p);
      const g = svgEl('g', { class: 'lu-pt' + (gi === 0 ? ' big' : ''), 'data-p': String(p + 1), 'data-g': gi === undefined ? '' : String(gi), transform: `translate(${PX(p)} ${PY(p)})` });
      g.append(svgEl('circle', { r: 15, fill: gi === undefined ? '#fffdf6' : gi === 0 ? '#f2c75c' : SHADES[(gi - 1) % SHADES.length] }), svgEl('text', { y: 5, 'text-anchor': 'middle' }, String(p + 1)));
      svg.append(g);
    }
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
    message.textContent = 'Drawing links…';
    board.classList.remove('done');
    ['biggest', 'links'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Links: 0 of ' + LINKS;
    draw([]);
    const links = shuffle(PAIRS.map((_, i) => i)).slice(0, LINKS).sort((a, b) => a - b);
    const pays = tables();
    const ret = returnFor(stake, links, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const shown = [];
    for (let i = 0; i < LINKS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 90 : 230);
      if (dead) return;
      shown.push(links[i]);
      counter.textContent = `Links: ${shown.length} of ${LINKS}`;
      draw(shown);
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 280);
    if (dead) return;
    const groups = groupsOf(links);
    const size = groups[0].length;
    owed.pay();
    draw(links, groups);
    board.classList.add('done');
    board.dataset.biggest = String(size);
    board.dataset.links = links.map((i) => name(PAIRS[i])).join(',');
    board.setAttribute('aria-label', `Links ${board.dataset.links}. The biggest group has ${size} points.`);
    counter.textContent = `Biggest group: ${size} of ${POINTS}`;
    const pay = pays[size];
    const line = `Biggest group ${size} of ${POINTS}`;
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
      const top = size <= 4;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (top) winBanner('SCATTERED', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = SIZES.map((s) => h('tr', {}, h('td', { text: `${s} points${s === 8 ? ' (all connected)' : ''}` }), h('td', { text: fmtX(calmPays[s]) }), h('td', { text: wildPays[s] === 0 ? 'Nothing' : fmtX(wildPays[s]) }), h('td', { text: `${COUNTS[s].toLocaleString('en-US')} of ${SETS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Eight points stand on a ring. Seven links are drawn at random among the 28 possible pairs of points (all 1,184,040 sets of seven equally likely). Points joined by links, directly or through other points, form a group. The size of the biggest group, 3 to 8, pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Biggest group' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Sets' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'With seven links and eight points, all connected means the links form a tree: 8 to the power 6, 262,144 sets. Calm and Wild have the same return; Wild pays nothing when the biggest group is 7.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 1,184,040 equally likely sets. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Seven links among eight points; the biggest connected group pays. ${risk === 'wild' ? 'Wild: a biggest group of 7 pays nothing, 3 points pays ' + fmtX(tables()[3]) + '.' : 'Calm: 3 points pays ' + fmtX(tables()[3]) + ', all 8 connected ' + fmtX(tables()[8]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw([]);
  paint();
  root.append(
    h('section', { class: 'game linkup' },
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
