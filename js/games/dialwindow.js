// Dial Window: a pointer will stop on one of twelve sectors of a dial. Press Deal, choose a window width (1, 2, 3, 4 or 6 sectors), then tap the sector the window starts on; the pointer spins and stops. If it stops
// inside your window you win: a window of w sectors pays 11.52 / w (11.52x, 5.76x, 3.84x, 2.88x, 1.92x), so every width returns 96.0000% wherever the window sits, exact over the twelve stops
// (tools/simulate-dialwindow.mjs). Shared with the player-favored Boost (js/games/dialwindow-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SECTORS, WIDTHS, PAYS, inWindow, returnFor } from './dialwindow-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const RADIUS = 88;
const HALF = 125; // half the dial's 250 px

export function mount(root, ctx) {
  return mountDial(root, ctx, { pays: PAYS, title: 'Dial Window', pct: 96 });
}

/** Shared by Dial Window (96%) and its Boost (102%): the same dial, bigger pays for each width. */
export function mountDial(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | width | start | wait
  let round = null; // { stake, stop, width, start }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const sectors = Array.from({ length: SECTORS }, (_, i) => {
    const a = (i / SECTORS) * 2 * Math.PI;
    const el = h('button', { class: 'dwn-sector', 'data-sector': String(i), 'aria-label': `Sector ${i + 1}`, disabled: true, onclick: () => pickStart(i) }, h('b', { text: String(i + 1) }));
    el.style.left = `${HALF + RADIUS * Math.sin(a) - 22}px`;
    el.style.top = `${HALF - RADIUS * Math.cos(a) - 22}px`;
    return el;
  });
  const centre = h('div', { class: 'dwn-centre', 'aria-hidden': 'true', text: '·' });
  const dial = h('div', { class: 'dwn-dial' }, sectors, centre);
  const widths = WIDTHS.map((w, i) => h('button', { class: 'dwn-width', 'data-width': String(i), 'aria-label': `Window of ${w} sector${w === 1 ? '' : 's'}, wins ${w} in 12, pays ${fmtX(pays[i])}`, disabled: true, onclick: () => chooseWidth(i) }, h('b', { text: String(w) }), h('small', { text: fmtX(pays[i]) })));
  const board = h('div', { class: 'dwn-board', role: 'group', 'aria-label': 'A dial of twelve sectors and five window widths' }, dial, h('div', { class: 'dwn-widths' }, widths));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose a window width.' });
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
    widths.forEach((c) => (c.disabled = phase !== 'width' && phase !== 'start'));
    sectors.forEach((c) => (c.disabled = phase !== 'start'));
  }
  const clearMarks = () => sectors.forEach((c) => c.classList.remove('window', 'hot', 'won', 'lost'));
  const markWindow = (start, wi) => { clearMarks(); for (let k = 0; k < WIDTHS[wi]; k++) sectors[(start + k) % SECTORS].classList.add('window'); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['stop', 'width', 'start', 'win'].forEach((k) => delete board.dataset[k]);
    clearMarks();
    widths.forEach((c) => c.classList.remove('picked', 'won', 'lost'));
    round = { stake: bet, stop: randInt(SECTORS), width: -1, start: -1 };
    owe(bet); // nothing is shown yet: leaving gives the stake back
    board.dataset.stop = String(round.stop);
    phase = 'width';
    message.className = 'dice-message';
    message.textContent = 'The pointer will stop on one of 12 sectors. Choose how wide your window is.';
    sfx('click');
    paint();
  }

  function chooseWidth(i) {
    if ((phase !== 'width' && phase !== 'start') || dead) return;
    widths.forEach((c) => c.classList.remove('picked'));
    widths[i].classList.add('picked');
    round.width = i;
    phase = 'start';
    message.textContent = `A window of ${WIDTHS[i]} sector${WIDTHS[i] === 1 ? '' : 's'} pays ${fmtX(pays[i])}. Tap the sector it starts on.`;
    sfx('click');
    paint();
  }

  async function pickStart(s) {
    if (phase !== 'start' || dead) return;
    phase = 'wait';
    round.start = s;
    paint();
    const { stake, stop, width } = round;
    markWindow(s, width);
    board.dataset.width = String(WIDTHS[width]);
    board.dataset.start = String(s);
    sfx('click');
    const ret = returnFor(stake, stop, s, width, pays);
    owe(ret);
    // the pointer runs round the dial and slows to a stop on the stop sector
    const total = SECTORS * 2 + stop;
    for (let n = 0; n <= total; n++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 8 : 22 + 110 * (n / total) ** 3, () => !dead);
      if (dead) return;
      sectors.forEach((c, i) => c.classList.toggle('hot', i === n % SECTORS));
      if (n % 3 === 0) sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 60 : 350, () => !dead);
    if (dead) return;
    const win = inWindow(stop, s, width);
    owed.pay();
    board.classList.add('done');
    board.dataset.win = win ? '1' : '0';
    sectors[stop].classList.add(win ? 'won' : 'lost');
    widths[width].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `The pointer stopped on sector ${stop + 1}. Your window of ${WIDTHS[width]} starting at ${s + 1}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[width]) : 'No prize';
    const line = `The pointer stopped on ${stop + 1}${win ? ', inside your window' : ', outside your window'}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(width <= 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(width <= 1 ? 90 : 50);
      if (width === 0) winBanner('ONE SECTOR, EXACT', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = WIDTHS.map((w, i) => h('tr', {}, h('td', { text: `${w} sector${w === 1 ? '' : 's'}` }), h('td', { text: `${w} in 12` }), h('td', { text: fmtX(pays[i]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A pointer stops on one of twelve sectors of a dial, each equally likely. You choose the width of a window, 1, 2, 3, 4 or 6 sectors in a row, and the sector it starts on (it wraps around the dial). If the pointer stops inside your window you win, as a multiple of your stake with the stake back inside it. A wider window wins more often and pays less.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Window' }), h('th', { text: 'Wins' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every width has exactly the same return, and where the window sits makes no difference: a window of w sectors pays 11.52 divided by w.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever width and place you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over all 12 equally likely stops. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Choose a window of 1, 2, 3, 4 or 6 sectors and where it starts: 1 pays ${fmtX(pays[0])}, 6 pays ${fmtX(pays[4])}. A ${pct}% return whichever you choose. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game dialwindow' + (pct > 96 ? ' is-boost' : '') },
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
      // leaving mid-round: the stake back before the pointer spins, its pay once it does
      owed.close();
      round = null;
    },
  };
}
