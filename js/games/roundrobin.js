// Round Robin: five players meet every other player once, ten matches, each won by either player with equal chance. The table is judged by the best score and how many
// players share it: a lone champion, a lone leader, ties, or everyone level on 2-2. Return 96.0000%, exact over all 1,024 sets of results (tools/simulate-roundrobin.mjs).
// Shared with the player-favored Boost (js/games/roundrobin-boost.js). The player picks Calm or Wild: two pay tables with the same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { PLAYERS, MATCHES, OUTCOMES, NAMES, PAIRS, BAND_LABELS, COUNTS, PAYS, WILD_PAYS, winnersOf, winsOf, leadersOf, bandOf, returnFor } from './roundrobin-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/roundrobin.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const CX = 168, CY = 100, R = 76;
const PX = (p) => CX + R * Math.sin((p * 2 * Math.PI) / PLAYERS);
const PY = (p) => CY - R * Math.cos((p * 2 * Math.PI) / PLAYERS);
// A sits at the top of the ring: a label past it would be above the drawing, so A's goes beside its disc instead
const LX = (p) => (p ? CX + (R + 42) * Math.sin((p * 2 * Math.PI) / PLAYERS) : CX + 48);
const LY = (p) => (p ? CY - (R + 42) * Math.cos((p * 2 * Math.PI) / PLAYERS) : CY - R);
const COLORS = ['#ffd777', '#7fe0a8', '#86bdff', '#ff8b95', '#c9a3ff'];

export function mount(root, ctx) {
  return mountRobin(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Round Robin', pct: 96 });
}

/** Shared by Round Robin (96%) and its Boost (102%): the same players and matches, bigger pays for the ties. */
export function mountRobin(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.roundrobin.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'rr-svg', viewBox: '0 0 336 212', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'rr-count', 'aria-hidden': 'true', text: 'Matches: 0 of ' + MATCHES });
  const board = h('div', { class: 'rr-board', role: 'img', 'aria-label': 'Five players, no matches yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then play the ten matches. A tie at the top pays most.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'rr-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'rr-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the five players and the matches played so far (`winners[i]` is the winner of match i); `leaders` are the players at the top of the table. */
  function draw(winners, leaders = []) {
    svg.replaceChildren();
    const wins = new Array(PLAYERS).fill(0);
    winners.forEach((w, i) => {
      const [a, b] = PAIRS[i];
      const loser = w === a ? b : a;
      wins[w]++;
      const x1 = PX(w), y1 = PY(w), x2 = PX(loser), y2 = PY(loser);
      svg.append(svgEl('line', { class: 'rr-match', 'data-match': `${NAMES[a]}${NAMES[b]}`, 'data-winner': NAMES[w], x1, y1, x2, y2 }));
      // an arrowhead at the middle, pointing from the winner to the loser
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      svg.append(svgEl('polygon', { class: 'rr-arrow', points: `${mx + ux * 7},${my + uy * 7} ${mx - ux * 5 - uy * 6},${my - uy * 5 + ux * 6} ${mx - ux * 5 + uy * 6},${my - uy * 5 - ux * 6}` }));
    });
    for (let p = 0; p < PLAYERS; p++) {
      const g = svgEl('g', { class: 'rr-player' + (leaders.includes(p) ? ' lead' : ''), 'data-player': NAMES[p], 'data-wins': String(wins[p]), transform: `translate(${PX(p)} ${PY(p)})` });
      g.append(svgEl('circle', { r: 16, fill: leaders.includes(p) ? '#f2c75c' : COLORS[p] }), svgEl('text', { y: 6, 'text-anchor': 'middle' }, NAMES[p]));
      svg.append(g);
      svg.append(svgEl('text', { class: 'rr-wins', x: LX(p), y: LY(p) + 5, 'text-anchor': 'middle' }, `${wins[p]} win${wins[p] === 1 ? '' : 's'}`));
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
    message.textContent = 'Playing the matches…';
    board.classList.remove('done');
    ['results', 'wins'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Matches: 0 of ' + MATCHES;
    const bits = Array.from({ length: MATCHES }, () => randInt(2));
    const winners = winnersOf(bits);
    const pays = tables();
    const ret = returnFor(stake, bits, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    draw([]);
    for (let i = 0; i < MATCHES; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 90 : 230);
      if (dead) return;
      counter.textContent = `Matches: ${i + 1} of ${MATCHES}`;
      draw(winners.slice(0, i + 1));
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 280);
    if (dead) return;
    const wins = winsOf(bits);
    const leaders = leadersOf(wins);
    const band = bandOf(wins);
    owed.pay();
    draw(winners, leaders);
    board.classList.add('done');
    board.dataset.results = winners.map((p) => NAMES[p]).join('');
    board.dataset.wins = wins.join(',');
    board.setAttribute('aria-label', `Winners of the ten matches ${board.dataset.results}. Wins ${NAMES.map((n, p) => `${n} ${wins[p]}`).join(', ')}.`);
    const pay = pays[band];
    const line = BAND_LABELS[band] + ': ' + leaders.map((p) => NAMES[p]).join(' and ');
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
      const top = band >= 3;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 4) winBanner('EVERYONE LEVEL', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BAND_LABELS.map((label, b) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[b]) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b]} of ${OUTCOMES.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five players, A to E, each play every other player once: ten matches, each won by either player with equal chance (all 1,024 sets of results equally likely). The arrows on the board point from the winner to the loser. The table is judged by the best score and how many players share it, and the class pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Table' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Sets' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Two players cannot both win 4 matches, since they meet. Everyone level (2-2 for all five) is a circle where each player beats two and loses to two. Calm and Wild have the same return; Wild pays nothing for a lone champion or a lone leader.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 1,024 equally likely sets of results. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five players, ten matches, arrows point at the loser. ${risk === 'wild' ? 'Wild: a lone champion or leader pays nothing, everyone level pays ' + fmtX(tables()[4]) + '.' : 'Calm: a lone champion pays ' + fmtX(tables()[0]) + ', everyone level ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw([]);
  paint();
  root.append(
    h('section', { class: 'game roundrobin' },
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
