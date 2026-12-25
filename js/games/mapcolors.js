// Map Colors: six regions drawn as dots, with a line between every pair of regions that touch (each of the 15 pairs touches or not, on its own). The game colors the map
// so that no two touching regions share a color, using as few colors as it can; that number, 1 to 6, pays: most maps need 3 and pay 0.4x, 4 colors pay 2x, 5 colors 30x, and the
// one map where nothing touches and the one where everything touches share a 1,058.24x top pay. Return 96.0000%, exact over all 32,768 maps (tools/simulate-mapcolors.mjs).
// Shared with the player-favored Boost (mapcolors-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { REGIONS, OUTCOMES, PAIRS, BAND_LABELS, PAYS, WILD_PAYS, colorMap, bandOf, returnFor } from './mapcolors-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/mapcolors.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [2, 5176, 22377, 5042, 171]; // maps by band, counted in tools/simulate-mapcolors.mjs
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
const LETTERS = 'ABCDEF';
const R = 92; // radius of the ring the regions sit on

export function mount(root, ctx) {
  return mountMap(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Map Colors', pct: 96 });
}

/** Shared by Map Colors (96%) and its Boost (102%): the same maps and colors, bigger pays for 1 or 6 colors and for 5 colors. */
export function mountMap(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.mapcolors.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const pos = Array.from({ length: REGIONS }, (_, i) => { const a = (-90 + i * 60) * (Math.PI / 180); return [R * Math.cos(a), R * Math.sin(a)]; });
  const stage = svg('svg', { class: 'mc-svg', viewBox: '-120 -112 240 224', 'aria-hidden': 'true' });
  const edgeEls = PAIRS.map(([a, b], k) => {
    const l = svg('line', { class: 'mc-edge', x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1], 'data-k': String(k) });
    stage.append(l);
    return l;
  });
  const nodeEls = pos.map(([x, y], i) => {
    const g = svg('g', { class: 'mc-node', 'data-i': String(i), transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
    g.append(svg('circle', { r: '19' }));
    const t = svg('text', { 'text-anchor': 'middle', y: '6' });
    t.textContent = LETTERS[i];
    g.append(t);
    stage.append(g);
    return g;
  });
  const totalEl = h('div', { class: 'mc-total', 'aria-hidden': 'true', text: '' });
  const bandsRow = h('div', { class: 'mc-bands', 'aria-hidden': 'true' }, BAND_LABELS.map((t, i) => h('span', { class: 'mc-band', 'data-b': String(i), text: t })));
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'mc-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'mc-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const board = h('div', { class: 'mc-board', role: 'img', 'aria-label': 'Six regions on a map, not dealt yet' }, stage, totalEl, bandsRow);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw a map. The fewest colors that keep touching regions apart pays.' });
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

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Drawing the map…';
    board.classList.remove('done');
    totalEl.textContent = '';
    bandsRow.querySelectorAll('.mc-band').forEach((b) => b.classList.remove('on'));
    edgeEls.forEach((e) => e.classList.remove('on'));
    nodeEls.forEach((g) => { g.setAttribute('class', 'mc-node'); delete g.dataset.color; });
    const map = randInt(OUTCOMES);
    const ret = returnFor(stake, map, tables());
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let k = 0; k < PAIRS.length; k++) {
      if ((map >> k) & 1) {
        edgeEls[k].classList.add('on');
        if (!reducedMotion()) { sfx('card'); await sleep(store.turboOn() ? 30 : 80); if (dead) return; }
      }
    }
    const { colors, coloring } = colorMap(map);
    const touching = PAIRS.filter((_, k) => (map >> k) & 1).length;
    board.setAttribute('aria-label', `A map of six regions A to F with ${touching} touching pair${touching === 1 ? '' : 's'}${touching ? ': ' + PAIRS.filter((_, k) => (map >> k) & 1).map(([a, b]) => LETTERS[a] + LETTERS[b]).join(', ') : ''}.`);
    // the game tries 1 color, then 2, until one works
    if (!reducedMotion()) {
      for (let k = 1; k < colors; k++) {
        totalEl.textContent = `${k} color${k === 1 ? '' : 's'}: not enough`;
        sfx('click');
        await sleep(store.turboOn() ? 120 : 420);
        if (dead) return;
      }
    }
    nodeEls.forEach((g, i) => { g.classList.add('c' + coloring[i]); g.dataset.color = String(coloring[i]); });
    if (!reducedMotion()) { sfx('chime'); await sleep(store.turboOn() ? 80 : 240); if (dead) return; }
    owed.pay();
    const bandIdx = bandOf(colors);
    totalEl.textContent = `${colors} color${colors === 1 ? '' : 's'} needed`;
    bandsRow.querySelectorAll('.mc-band').forEach((b) => b.classList.toggle('on', Number(b.dataset.b) === bandIdx));
    board.classList.add('done');
    board.dataset.colors = String(colors);
    board.dataset.map = String(map);
    board.setAttribute('aria-label', `${board.getAttribute('aria-label')} It needs ${colors} color${colors === 1 ? '' : 's'}.`);
    const pay = tables()[bandIdx];
    const line = `${colors} color${colors === 1 ? '' : 's'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(bandIdx === 0 || bandIdx === 4 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(bandIdx === 0 || bandIdx === 4 ? 90 : 40);
      if (bandIdx === 0 || bandIdx === 4) winBanner('RARE MAP', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, b) => h('tr', {}, h('td', { text: b === 0 ? '1 or 6 colors' : `${BAND_LABELS[b]} colors` }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b].toLocaleString('en-US')} of ${OUTCOMES.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A map has six regions, A to F. Each of the 15 pairs of regions either touches or does not, drawn on its own (all 32,768 maps equally likely). The game colors the map so that no two touching regions share a color, using as few colors as it can, and that number decides the pay.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Colors needed' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }), h('th', { text: 'Maps' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'You choose Calm or Wild before each deal. Both pay back exactly the same on average; Wild pays nothing for 3 colors (more than two maps in three) and 0.5× for 2, and moves that money to the rare rows: 4 colors pay 4×, 5 colors 40× and the two extreme maps 930.64×.' }),
        h('p', { class: 'muted small', text: 'One color is the one map where nothing touches. Six colors is the one map where every region touches every other. Together they are 2 maps in 32,768 and share the top pay.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES.toLocaleString('en-US')} equally likely maps. Most deals need 3 colors and pay well under the stake. Any single deal swings far from the average, and each map is drawn on its own.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Six regions; a line joins two that touch. The fewest colors that keep touching regions apart pays: ${risk === 'wild' ? 'Wild: 3 colors pay nothing, 4 colors ' + fmtX(tables()[3]) + ', 5 colors ' + fmtX(tables()[4]) + '.' : 'Calm: 3 colors ' + fmtX(tables()[2]) + ', 4 colors ' + fmtX(tables()[3]) + ', 5 colors ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game mapcolors' },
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
