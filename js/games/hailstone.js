// Hailstone: a number from 1 to 63 is drawn. The game follows the hailstone rule (halve an even number, triple an odd number and add 1) until it reaches 1, drawing the path as it
// goes, and the number of steps pays: under 11 steps 0.4x, up to 3.86x for 61 or more (27 takes 111). Return 96.0000%, exact over all 63 numbers
// (tools/simulate-hailstone.mjs). Shared with the player-favored Boost (hailstone-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { MAX_START, OUTCOMES, BAND_LABELS, PAYS, WILD_PAYS, path, bandOf, returnFor } from './hailstone-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/hailstone.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [18, 25, 9, 3, 8]; // start numbers by band, counted in tools/simulate-hailstone.mjs
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
const W = 300, H = 120; // the chart: steps across, the height of each number (on a log scale) up

export function mount(root, ctx) {
  return mountHail(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Hailstone', pct: 96 });
}

/** Shared by Hailstone (96%) and its Boost (102%): the same numbers and rule, bigger pays for 31 to 60 and for 61 or more steps. */
export function mountHail(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.hailstone.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const stage = svg('svg', { class: 'hs-svg', viewBox: `-6 -6 ${W + 12} ${H + 14}`, 'aria-hidden': 'true' });
  stage.append(svg('line', { x1: 0, y1: H, x2: W, y2: H, class: 'hs-axis' }));
  const line = svg('polyline', { class: 'hs-line', points: '', fill: 'none' });
  const dot = svg('circle', { class: 'hs-dot', r: 4, cx: 0, cy: H, opacity: 0 });
  stage.append(line, dot);
  const startEl = h('div', { class: 'hs-start', 'aria-hidden': 'true', text: 'Start: ?' });
  const nowEl = h('div', { class: 'hs-now', 'aria-hidden': 'true', text: '' });
  const totalEl = h('div', { class: 'hs-total', 'aria-hidden': 'true', text: '' });
  const bandsRow = h('div', { class: 'hs-bands', 'aria-hidden': 'true' }, BAND_LABELS.map((t, i) => h('span', { class: 'hs-band', 'data-b': String(i), text: t })));
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'hs-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'hs-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const board = h('div', { class: 'hs-board', role: 'img', 'aria-label': 'A number from 1 to 63, not drawn yet' }, startEl, stage, nowEl, totalEl, bandsRow);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw a number. The longer it takes to fall to 1, the more it pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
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

  /** The chart point for step i of a path whose highest number is `top`: steps spread across the width, heights on a log scale. */
  const pointAt = (p, i, top) => [(p.length === 1 ? 0 : (i / (p.length - 1)) * W), H - (Math.log(p[i]) / Math.log(top)) * (H - 8)];

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Drawing a number…';
    board.classList.remove('done');
    totalEl.textContent = '';
    nowEl.textContent = '';
    line.setAttribute('points', '');
    dot.setAttribute('opacity', '0');
    bandsRow.querySelectorAll('.hs-band').forEach((b) => b.classList.remove('on'));
    const start = 1 + randInt(MAX_START);
    const ret = returnFor(stake, start, tables());
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    startEl.textContent = `Start: ${start}`;
    const p = path(start);
    const steps = p.length - 1;
    const top = Math.max(...p, 2);
    board.dataset.start = String(start);
    board.setAttribute('aria-label', `The number ${start}.`);
    if (!reducedMotion()) { sfx('card'); await sleep(store.turboOn() ? 120 : 420); if (dead) return; }
    // the path is drawn one step at a time: fast when it is long, slow when it is short
    const budget = store.turboOn() ? 900 : 2600;
    const per = Math.max(18, Math.min(260, Math.floor(budget / Math.max(steps, 1))));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      pts.push(pointAt(p, i, top));
      if (reducedMotion() && i < steps) continue;
      line.setAttribute('points', pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' '));
      dot.setAttribute('cx', pts[i][0].toFixed(1));
      dot.setAttribute('cy', pts[i][1].toFixed(1));
      dot.setAttribute('opacity', '1');
      nowEl.textContent = String(p[i]);
      totalEl.textContent = `Step ${i}`;
      if (!reducedMotion() && i < steps) { if (per >= 90) sfx('click'); await sleep(per); if (dead) return; }
    }
    owed.pay();
    const bandIdx = bandOf(steps);
    totalEl.textContent = steps === 0 ? 'Already at 1: 0 steps' : `Reached 1 after ${steps} steps`;
    nowEl.textContent = `Highest: ${top}`;
    bandsRow.querySelectorAll('.hs-band').forEach((b) => b.classList.toggle('on', Number(b.dataset.b) === bandIdx));
    board.classList.add('done');
    board.dataset.steps = String(steps);
    board.dataset.tier = String(bandIdx); // not data-band: js/theme.js uses that name
    board.setAttribute('aria-label', `The number ${start} reaches 1 after ${steps} step${steps === 1 ? '' : 's'}, climbing as high as ${top}.`);
    const pay = tables()[bandIdx];
    const lineText = `${start} falls to 1 in ${steps} step${steps === 1 ? '' : 's'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${lineText}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${lineText}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(bandIdx >= 3 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${lineText}! ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(bandIdx >= 3 ? 90 : 40);
      if (bandIdx === 4) winBanner('LONG FALL', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, b) => h('tr', {}, h('td', { text: b === 4 ? '61 or more' : BAND_LABELS[b].replace('–', ' to ') }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b]} of ${OUTCOMES}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A number from 1 to 63 is drawn, all 63 equally likely. The game follows the hailstone rule until it reaches 1: if the number is even, halve it; if it is odd, triple it and add 1. The number of steps that takes decides the pay.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Steps to reach 1' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }), h('th', { text: 'Start numbers' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'You choose Calm or Wild before each deal. Both pay back exactly the same on average; Wild pays nothing for 20 steps or fewer (more than two deals in three) and moves that money to the long falls.' }),
        h('p', { class: 'muted small', text: 'The 8 numbers that take 61 steps or more are 27, 31, 41, 47, 54, 55, 62 and 63. The number 27 climbs to 9,232 before it falls, in 111 steps.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES} equally likely start numbers. Most numbers fall to 1 quickly and pay under the stake. Any single deal swings far from the average, and each number is drawn on its own.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A number from 1 to 63 halves when even and triples plus one when odd until it reaches 1. ${risk === 'wild' ? 'Wild: 20 steps or fewer pay nothing, 61 or more pays ' + fmtX(tables()[4]) + '.' : 'Calm: under 11 steps pays ' + fmtX(tables()[0]) + ', 61 or more pays ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game hailstone' },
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
