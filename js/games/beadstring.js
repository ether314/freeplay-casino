// Bead String: twelve beads, each one of two colors, are threaded onto a necklace one at a time. The game finds how symmetric the necklace is: its period (the smallest turn that leaves the
// pattern unchanged) and whether it also has a mirror axis. The pair pays; a necklace that is all one color is a 1-in-2,048 result. Return 96.0000%, exact over all 4,096 strings
// (tools/simulate-beadstring.mjs). Shared with the player-favored Boost (js/games/beadstring-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { BEADS, STRINGS, BANDS, COUNTS, PAYS, WILD_PAYS, bandLabel, outcomeOf, returnFor } from './beadstring-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/beadstring.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountBeads(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Bead String', pct: 96 });
}

/** Shared by Bead String (96%) and its Boost (102%): the same necklace, bigger pays for the most symmetric patterns. */
export function mountBeads(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.beadstring.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; };
  const svg = svgEl('svg', { class: 'bds-svg', viewBox: '0 0 220 220', 'aria-hidden': 'true' });
  const info = h('div', { class: 'bds-info', 'aria-hidden': 'true', text: 'Symmetry: –' });
  const board = h('div', { class: 'bds-board', role: 'img', 'aria-label': 'A necklace with twelve empty beads' }, svg, info);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then thread the beads. How symmetric the necklace is pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'bds-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'bds-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const CX = 110, CY = 110, R = 82;
  const pos = (i) => [CX + R * Math.sin((i * 2 * Math.PI) / BEADS), CY - R * Math.cos((i * 2 * Math.PI) / BEADS)];
  /** Draw the necklace: `beads` (0, 1 or null for not yet threaded), the mirror axes (list of r) to draw as lines. */
  function draw(beads, axes = []) {
    svg.replaceChildren();
    svg.append(svgEl('circle', { class: 'bds-ring', cx: CX, cy: CY, r: R }));
    for (const r of axes) {
      // bead i maps to bead r - i: the axis points at angle (r / 2) * 30 degrees
      const a = (r * Math.PI) / BEADS;
      const dx = Math.sin(a) * (R + 16), dy = -Math.cos(a) * (R + 16);
      svg.append(svgEl('line', { class: 'bds-axis', 'data-axis': String(r), x1: CX - dx, y1: CY - dy, x2: CX + dx, y2: CY + dy }));
    }
    beads.forEach((v, i) => {
      const [x, y] = pos(i);
      svg.append(svgEl('circle', { class: 'bds-bead' + (v === null ? ' empty' : v ? ' b1' : ' b0'), 'data-i': String(i), 'data-c': v === null ? '' : v ? 'B' : 'A', cx: x, cy: y, r: 13 }));
      if (v !== null) svg.append(svgEl('text', { class: 'bds-mark', x, y: y + 5, 'text-anchor': 'middle' }, v ? '■' : '●'));
    });
  }
  const clearBeads = () => { draw(new Array(BEADS).fill(null)); info.textContent = 'Symmetry: –'; };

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
    message.textContent = 'Threading beads…';
    board.classList.remove('done');
    ['string', 'period', 'mirrors'].forEach((k) => delete board.dataset[k]);
    clearBeads();
    const id = Array.from({ length: BEADS }, () => randInt(2)).reduce((acc, bit, i) => acc | (bit << i), 0);
    const o = outcomeOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const shown = new Array(BEADS).fill(null);
    for (let i = 0; i < BEADS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 25 : 150);
      if (dead) return;
      shown[i] = o.beads[i];
      draw(shown);
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 320);
    if (dead) return;
    draw(o.beads, o.mirrors);
    info.textContent = `Period ${o.period}${o.mirror ? ' · mirror' : ' · no mirror'}`;
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 280);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.string = String(id);
    board.dataset.period = String(o.period);
    board.dataset.mirrors = o.mirrors.join(',');
    board.setAttribute('aria-label', `Necklace ${o.beads.map((v) => (v ? 'square' : 'round')).join(', ')}. Repeats every ${o.period} bead${o.period === 1 ? '' : 's'}; ${o.mirror ? `it has ${o.mirrors.length} mirror axes` : 'it has no mirror axis'}.`);
    const band = o.band;
    const pay = pays[band];
    const line = o.period === 1 ? 'Every bead the same color' : `Repeats every ${o.period} beads, ${o.mirror ? 'with a mirror' : 'no mirror'}`;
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
      const top = band >= 2;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band >= 6) winBanner('PERFECT PATTERN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map((bd, i) => h('tr', {}, h('td', { text: bd[0] === 1 ? 'One color' : bd[0] === 12 ? (bd[1] ? 'No repeat, mirror' : 'No repeat, no mirror') : `Repeats every ${bd[0]}, ${bd[1] ? 'mirror' : 'no mirror'}` }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${STRINGS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Twelve beads are threaded onto a necklace, each one of two colors (round or square) with equal chance: all 4,096 strings are equally likely. The game finds the necklace\'s period, the smallest turn, in beads, that leaves the pattern looking the same (1, 2, 3, 4, 6 or 12), and whether the necklace can also be flipped over onto itself (a mirror axis). The pair pays, as a multiple of your stake with the stake back inside it. All one color is the rarest result.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Necklace' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Strings' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the necklace has no repeat and no mirror.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 4,096 equally likely strings. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Twelve two-color beads on a necklace; its period and mirror symmetry pay. ${risk === 'wild' ? 'Wild: a plain necklace (no repeat, no mirror) pays nothing, all one color pays ' + fmtX(tables()[7]) + '.' : 'Calm: a plain necklace pays ' + fmtX(tables()[0]) + ', all one color pays ' + fmtX(tables()[7]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  clearBeads(); // the empty necklace is there before the first deal, as the board's label says
  root.append(
    h('section', { class: 'game beadstring' },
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
