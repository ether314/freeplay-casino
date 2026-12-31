// Dart Aim: a dartboard of three rings cut into 12 wedges. Press Deal, then choose where to aim: the Center, the Middle or the Edge. The dart lands in a random wedge; how many wedges count as the bull, the middle ring and the outer
// ring depends on the aim (an aim at the center keeps the dart near it). Each ring pays 3.84 / its wedges, so every aim returns exactly 96.0000% (tools/simulate-dartaim.mjs). Shared with the player-favored Boost
// (js/games/dartaim-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { WEDGES, AIMS, RINGS, COUNTS, PAYS, ringOf, returnFor } from './dartaim-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const R = [[0, 30], [30, 58], [58, 86]]; // inner and outer radius of the bull, the middle ring and the outer ring
const wedgePath = (r0, r1, n) => {
  const a0 = (n / WEDGES) * Math.PI * 2 - Math.PI / 2, a1 = ((n + 1) / WEDGES) * Math.PI * 2 - Math.PI / 2;
  const p = (r, a) => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
  return r0 === 0 ? `M100 100 L${p(r1, a0)} A${r1} ${r1} 0 0 1 ${p(r1, a1)} Z` : `M${p(r0, a0)} L${p(r1, a0)} A${r1} ${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
};

export function mount(root, ctx) {
  return mountDarts(root, ctx, { pays: PAYS, title: 'Dart Aim', pct: 96 });
}

/** Shared by Dart Aim (96%) and its Boost (102%): the same board, bigger pays for each ring. */
export function mountDarts(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | pick | wait
  let round = null; // { stake, n }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const board = h('div', { class: 'dta-board', role: 'group', 'aria-label': 'A dartboard with three rings and twelve wedges, and three aims' });
  const dartSvg = svg('svg', { viewBox: '0 0 200 200', class: 'dta-svg', 'aria-hidden': 'true' });
  const cells = [];
  // The board and the dart are Blender renders (art lane, tools/assets/game-pieces.py). The drawn wedges stay on top of the picture as the hit lights; if the picture fails, they are the board.
  const boardArt = svg('image', { href: 'assets/pieces/dartboard.webp', x: '0', y: '0', width: '200', height: '200' });
  boardArt.addEventListener('load', () => dartSvg.classList.add('has-art'));
  dartSvg.append(boardArt);
  for (let ring = 0; ring < 3; ring++) for (let n = 0; n < WEDGES; n++) {
    const c = svg('path', { d: wedgePath(R[ring][0], R[ring][1], n), class: 'dta-cell dta-r' + ring + (n % 2 ? ' odd' : ''), 'data-ring': String(ring), 'data-n': String(n) });
    cells.push(c); dartSvg.append(c);
  }
  const dart = svg('circle', { class: 'dta-dart', r: '6', cx: '100', cy: '100', opacity: '0' });
  dartSvg.append(dart);
  const dartArt = svg('image', { class: 'dta-dart-art', href: 'assets/pieces/dart.webp', x: '50', y: '50', width: '100', height: '100', opacity: '0' }); // its point is the middle of the picture
  dartSvg.append(dartArt);
  const aimBtns = AIMS.map((name, a) => h('button', { class: 'dta-aim', 'data-aim': String(a), disabled: true, 'aria-label': `Aim at the ${name.toLowerCase()}: bull ${COUNTS[a][0]} in 12 pays ${fmtX(pays[a][0])}, middle ring ${COUNTS[a][1]} in 12 pays ${fmtX(pays[a][1])}, outer ring ${COUNTS[a][2]} in 12 pays ${fmtX(pays[a][2])}`, onclick: () => pick(a) },
    h('span', { class: 'dta-name', text: name }), h('small', { text: pays[a].map(fmtX).join(' · ') })));
  board.append(dartSvg, h('div', { class: 'dta-aims' }, aimBtns));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose where to aim.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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
    aimBtns.forEach((c) => (c.disabled = phase !== 'pick'));
  }
  const reset = () => { cells.forEach((c) => c.classList.remove('hit', 'ringhit')); dart.setAttribute('opacity', '0'); dartArt.setAttribute('opacity', '0'); aimBtns.forEach((c) => c.classList.remove('picked', 'won', 'lost')); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['outcome', 'aim', 'ring', 'wedge', 'win'].forEach((k) => delete board.dataset[k]);
    reset();
    round = { stake: bet, n: randInt(WEDGES) };
    owe(bet); // nothing is shown yet: leaving gives the stake back
    board.dataset.outcome = String(round.n);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'The dart is in your hand. Choose where to aim.';
    sfx('click');
    paint();
  }

  async function pick(a) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    paint();
    const { stake, n } = round;
    const ring = ringOf(a, n);
    aimBtns[a].classList.add('picked');
    board.dataset.aim = String(a);
    const ret = returnFor(stake, a, n, pays);
    owe(ret);
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 450, () => !dead);
    if (dead) return;
    const mid = (R[ring][0] + R[ring][1]) / 2;
    const ang = ((n + 0.5) / WEDGES) * Math.PI * 2 - Math.PI / 2;
    dart.setAttribute('cx', (100 + mid * Math.cos(ang)).toFixed(2));
    dart.setAttribute('cy', (100 + mid * Math.sin(ang)).toFixed(2));
    dart.setAttribute('opacity', '1');
    dartArt.setAttribute('x', (100 + mid * Math.cos(ang) - 50).toFixed(2));
    dartArt.setAttribute('y', (100 + mid * Math.sin(ang) - 50).toFixed(2));
    dartArt.setAttribute('opacity', '1');
    cells.filter((c) => Number(c.dataset.ring) === ring).forEach((c) => c.classList.add('ringhit'));
    cells.find((c) => Number(c.dataset.ring) === ring && Number(c.dataset.n) === n).classList.add('hit');
    sfx('click');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 400, () => !dead);
    if (dead) return;
    const pay = pays[a][ring];
    owed.pay();
    board.classList.add('done');
    board.dataset.ring = String(ring);
    board.dataset.wedge = String(n);
    board.dataset.win = ret >= stake ? '1' : '0';
    aimBtns[a].classList.add(ret >= stake ? 'won' : 'lost');
    board.setAttribute('aria-label', `The dart hit the ${RINGS[ring].toLowerCase()}. You aimed at the ${AIMS[a].toLowerCase()}: pays ${fmtX(pay)}.`);
    const line = `The dart hit the ${RINGS[ring].toLowerCase()}`;
    const payText = 'Pays ' + fmtX(pay);
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const big = pay >= 3;
      sfx(big ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(big ? 90 : 50);
      if (big) winBanner('A BULLSEYE', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = AIMS.map((name, a) => h('tr', {}, h('td', { text: name }), ...[0, 1, 2].map((r) => h('td', { text: `${fmtX(pays[a][r])} (${COUNTS[a][r]} of 12)` }))));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The dartboard has a bull, a middle ring and an outer ring, cut into 12 wedges. After Deal you choose where to aim. The dart lands in a wedge, all 12 equally likely, and the ring it lands in pays as a multiple of your stake, with the stake back inside it. Aiming at the center puts more wedges in the bull (and pays less for it); aiming at the edge puts most wedges in the outer ring and pays most for the rare bull. A pay under ×1 returns part of the stake.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You aim at' }), h('th', { text: 'Bull' }), h('th', { text: 'Middle ring' }), h('th', { text: 'Outer ring' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every aim has exactly the same return: each ring is worth 3.84 divided by its wedges, a third of 0.96 per wedge count.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever aim you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over all 12 equally likely wedges. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Aim at the center for steady pays, at the edge for a ${fmtX(pays[2][0])} bull. A ${pct}% return whichever you aim. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game dartaim' + (pct > 96 ? ' is-boost' : '') },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      // leaving mid-round: the stake back before the aim, the dart's pay once it is thrown
      owed.close();
      round = null;
    },
  };
}
