// Plinko: drop a ball through eight rows of pegs into one of nine bins. Each peg sends it left or right at random,
// so the bin follows a binomial distribution: bin k has C(8,k)/256 chance. The bin is drawn when you drop, and the
// ball's path is built to land there, so the animation only shows a result that was already decided.
// Multipliers (on the stake): edges 6.08×, then 2.0×, 1.1×, 1.0×, 0.4× in the center. Return = 96% exactly.
import { h, s, fmt, sleep, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { ROWS, MULTS } from './plinko-math.js';

const CHIPS = [100, 500, 1000, 5000];
const DROP_MS = 2600;


/** The left/right decisions for one drop that lands in bin k (k of the 8 pegs send the ball right). */
export function pathFor(k) {
  const bits = [];
  for (let i = 0; i < ROWS; i++) bits.push(i < k ? 1 : 0);
  // shuffle so the path looks random, keeping the count of right turns equal to k
  for (let i = bits.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [bits[i], bits[j]] = [bits[j], bits[i]];
  }
  return bits;
}

/** Bin for a draw of 0..255 (8 random bits): the number of set bits. */
export const binFor = (draw) => {
  let n = 0;
  for (let b = draw; b; b &= b - 1) n++;
  return n;
};

const COLS = 9;
const PEG_GAP = 40; // peg spacing equals bin width, so the ball's column matches its bin
function buildBoard(mults) {
  const W = 360;
  const H = 300;
  const svg = s('svg', { class: 'pl-board', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
  const pegs = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= r; c++) {
      const x = W / 2 + (c - r / 2) * PEG_GAP;
      const y = 26 + r * 28;
      pegs.push(s('circle', { cx: x, cy: y, r: 4, fill: 'url(#pl-peg-grad) #d9b25a' })); // a lit stud (art lane); the flat gold is the fallback
    }
  }
  svg.append(...pegs);
  const binW = W / COLS;
  const bins = mults.map((m, k) => {
    const hue = m >= 5 ? '#ff4fa3' : m >= 2 ? '#f0a516' : m >= 1 ? '#1fa874' : '#2a1648';
    const g = s('g', {});
    g.append(s('rect', { x: k * binW + 2, y: H - 34, width: binW - 4, height: 30, rx: 6, fill: hue, stroke: '#d9b25a', 'stroke-width': 1 }));
    const t = s('text', { x: k * binW + binW / 2, y: H - 15, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 800, fill: hue === '#2a1648' ? '#fff' : '#1b1230', 'font-family': 'system-ui, sans-serif' });
    t.textContent = m.toFixed(m % 1 ? 2 : 1) + '×';
    g.append(t);
    svg.append(g);
    return g;
  });
  // a lit-sphere gradient for the ball (art lane); scene.css points .pl-ball at it, with the old flat gold as the fallback
  svg.append(s('defs', {}, [
    s('radialGradient', { id: 'pl-peg-grad', cx: '35%', cy: '30%', r: '70%' }, [
      s('stop', { offset: '0', 'stop-color': '#fff6cc' }), s('stop', { offset: '0.5', 'stop-color': '#e8c25a' }), s('stop', { offset: '1', 'stop-color': '#9a6a1a' }),
    ]),
    s('radialGradient', { id: 'pl-ball-grad', cx: '35%', cy: '30%', r: '70%' }, [
    s('stop', { offset: '0', 'stop-color': '#fffbe6' }), s('stop', { offset: '0.45', 'stop-color': '#ffe28a' }), s('stop', { offset: '1', 'stop-color': '#c8902a' }),
    ]),
  ]));
  const ball = s('circle', { class: 'pl-ball', cx: W / 2, cy: 2, r: 8, fill: '#ffe28a' });
  svg.append(ball);
  const ballX = (row, rights) => W / 2 + (rights - row / 2) * PEG_GAP;
  return { svg, ball, binW, bins, ballX, W, H };
}

/** The base game: the edge bins pay 6.08×, the center 0.4×, a 96% return. */
export function mount(root, ctx) {
  return mountPlinko(root, ctx, {
    mults: MULTS,
    title: 'Plinko',
    subtitle: '9 bins · 96% return',
    note: 'Each peg sends the ball left or right at random, so the middle bins are the most likely. The edge bins pay 6.08× and the center pays 0.4×. The return is 96% on average.',
  });
}

/** Shared by Plinko (96%) and its player-favored variant: same pegs and bins, different multipliers and labels. */
export function mountPlinko(root, ctx, { mults, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const board = buildBoard(mults);
  const offSpace = onSpace(() => drop());
  const message = h('div', { class: 'dice-message', text: 'Pick a stake and drop a ball.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dropBtn = h('button', { class: 'btn btn-primary big', text: 'Drop', onclick: () => drop() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const lastRow = h('div', { class: 'pl-last' });
  const history = [];

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    dropBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function drop() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    const bin = binFor(randInt(256));
    const path = pathFor(bin);
    message.className = 'dice-message';
    message.textContent = 'Dropping…';

    // animate the ball peg by peg
    const { ball, ballX, W, H } = board;
    let rights = 0;
    ball.setAttribute('cx', W / 2);
    ball.setAttribute('cy', 2);
    if (!reducedMotion()) {
      const step = DROP_MS / (ROWS + 1);
      for (let r = 0; r < ROWS; r++) {
        rights += path[r];
        const x = ballX(r + 1, rights);
        ball.setAttribute('cx', x);
        ball.setAttribute('cy', 26 + r * 28 - 14);
        sfx('tick');
        await sleep(step);
      }
    }
    ball.setAttribute('cx', ballX(ROWS, bin));
    ball.setAttribute('cy', H - 46);
    board.bins.forEach((g, k) => g.classList.toggle('hit', k === bin));

    const m = mults[bin];
    const ret = Math.round(stake * m); // exact whole cents by design; round removes float noise
    if (ret > 0) store.payout(ret);
    store.finishRound();
    resultGlow(root, ret, stake);
    history.unshift(m);
    history.length = Math.min(history.length, 10);
    lastRow.replaceChildren(...history.map((x) => h('span', { class: 'pl-chip' + (x >= 2 ? ' hi' : x < 1 ? ' lo' : ''), text: x.toFixed(x % 1 ? 2 : 1) + '×' })));

    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${m.toFixed(m % 1 ? 2 : 1)}×. You get back ${fmt(ret)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${m.toFixed(m % 1 ? 2 : 1)}×. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${m.toFixed(m % 1 ? 2 : 1)}×! You win ${fmt(ret - stake)}.`;
      if (ret >= stake * 5) {
        coinShower(70);
        if (ret >= 10 * stake) winBanner('PLINKO', ret - stake);
      }
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game plinko' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'pl-screen' }, board.svg, message, lastRow),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dropBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      offSpace();
    },
  };
}
