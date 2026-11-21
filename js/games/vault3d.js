// "Vault Rush" in 3D: the 3D drum reels from gem3d.js with the Hold & Win math (holdwin-math.js).
// When 6+ bonus coins land, the reels swap for the Hold & Win board, exactly as in the flat version.
import { h, fmt, modal, countUp, sleep } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { PAYTABLE, LINES } from './slots-math.js';
import { STRIP_LENGTH, gridAt, evaluate, coinCells, pickCoin, runBonus, TRIGGER, CELLS, START_RESPINS, GRAND, COIN_TABLE } from './holdwin-math.js';
import * as gem from './gem3d.js';
import * as flat from './vaultrush.js';

const SYMBOLS = ['cherry', 'lemon', 'grape', 'bell', 'bar', 'seven', 'diamond', 'crown', 'coin'];
const LABEL = { cherry: 'Ruby', lemon: 'Topaz', grape: 'Amethyst', bell: 'Emerald', bar: 'Gold bars', seven: 'Lucky 7', diamond: 'Diamond', crown: 'Crown', coin: 'Bonus coin' };
const img = (name) => h('img', { src: `assets/symbols/${name}.svg`, alt: LABEL[name] || name, draggable: 'false' });

function paytable() {
  const rows = ['crown', 'diamond', 'seven', 'bar', 'bell', 'grape', 'lemon', 'cherry'].map((n) =>
    h('tr', {}, h('td', {}, img(n)), h('td', { text: LABEL[n] + (n === 'crown' ? ' (wild)' : '') }), ...[3, 4, 5].map((k) => h('td', { text: '×' + PAYTABLE[n][k] }))),
  );
  const jackpots = COIN_TABLE.filter((c) => c.jackpot).map((c) => `${c.jackpot} ×${c.mult}`).join(', ');
  modal({
    title: 'Vault Rush 3D paytable',
    className: 'wide',
    body: h(
      'div',
      { class: 'paytable' },
      h('table', {}, h('thead', {}, h('tr', {}, h('th'), h('th', { text: 'Symbol' }), h('th', { text: '3' }), h('th', { text: '4' }), h('th', { text: '5' }))), h('tbody', {}, rows)),
      h('p', { class: 'muted', text: `Line values multiply the line bet (your bet ÷ ${LINES}). Lines pay from the left. The Crown is wild.` }),
      h('p', { class: 'muted', text: `Hold & Win: ${TRIGGER} or more bonus coins anywhere lock in place and start the feature with ${START_RESPINS} respins. Each new coin resets the respins to ${START_RESPINS}. It ends when you run out of respins or all ${CELLS} cells are full. Coins pay between 0.5× and 10× your bet, plus ${jackpots}. Filling every cell adds the GRAND, ×${GRAND} your bet.` }),
      h('p', { class: 'honest', text: 'Same math as the flat Vault Rush: long-run return is about 93%, so on average the game keeps about $7 of every $100 wagered. About a third of the return comes from Hold & Win, which lands roughly once in 120 spins.' }),
    ),
    actions: [{ label: 'Close', value: true, primary: true }],
  });
}

/** Plays the Hold & Win feature from a plan drawn before the reels moved. Returns { total, grand }. */
async function playBoard(plan, bet, swapIn, swapOut) {
  const cellEls = Array.from({ length: CELLS }, () => h('div', { class: 'hw-cell' }));
  const dots = [0, 1, 2].map(() => h('span', { class: 'dot' }));
  const hwTotal = h('span', { class: 'hw-total', text: fmt(0) });
  const jackpotEls = {};
  const jackpotRow = h(
    'div',
    { class: 'hw-jackpots' },
    [...COIN_TABLE.filter((c) => c.jackpot).map((c) => [c.jackpot, c.mult]), ['GRAND', GRAND]].map(([name, mult]) => {
      const el = h('div', { class: 'jp-plaque jp-' + name.toLowerCase() }, h('span', { class: 'jp-name', text: name }), h('span', { class: 'jp-val', text: fmt(mult * bet) }));
      jackpotEls[name] = el;
      return el;
    }),
  );
  const board = h(
    'div',
    { class: 'hw-wrap' },
    h('div', { class: 'hw-head' }, h('div', { class: 'hw-title', text: 'HOLD & WIN' }), h('div', { class: 'hw-respins' }, h('span', { class: 'label', text: 'RESPINS' }), h('span', { class: 'dots' }, dots)), h('div', { class: 'hw-totalbox' }, h('span', { class: 'label', text: 'TOTAL' }), hwTotal)),
    jackpotRow,
    h('div', { class: 'hw-board' }, cellEls),
  );
  const setDots = (n) => dots.forEach((d, i) => d.classList.toggle('on', i < n));
  const setCoin = (idx, coin) => {
    const el = cellEls[idx];
    el.classList.remove('spinning');
    el.classList.add('filled', 'pop');
    sfx('chime', idx);
    if (coin.jackpot) {
      el.classList.add('jp-' + coin.jackpot.toLowerCase());
      jackpotEls[coin.jackpot]?.classList.add('hit');
    }
    el.replaceChildren(h('div', { class: 'hw-coin' }, coin.jackpot ? h('span', { class: 'jp', text: coin.jackpot }) : null, h('span', { class: 'amt', text: fmt(coin.mult * bet) })));
  };

  const { start, result } = plan;
  let running = 0;
  setDots(START_RESPINS);
  swapIn(board);
  await sleep(500);
  start.forEach((c, i) => {
    if (c) {
      setCoin(i, c);
      running += c.mult * bet;
    }
  });
  hwTotal.textContent = fmt(running);
  await sleep(900);
  for (const step of result.steps) {
    const empties = cellEls.filter((c) => !c.classList.contains('filled'));
    empties.forEach((c) => c.classList.add('spinning'));
    sfx('respin');
    await sleep(700);
    empties.forEach((c) => c.classList.remove('spinning'));
    for (const idx of step.landed) {
      setCoin(idx, result.cells[idx]);
      running += result.cells[idx].mult * bet;
    }
    hwTotal.textContent = fmt(running);
    setDots(step.respins);
    await sleep(step.landed.length ? 700 : 350);
  }
  if (result.grand) {
    running += GRAND * bet;
    hwTotal.textContent = fmt(running);
    jackpotEls.GRAND.classList.add('hit');
    coinShower(180);
    winBanner('GRAND JACKPOT', GRAND * bet);
    await sleep(1800);
  }
  await sleep(600);
  swapOut(board);
  return { total: result.totalMult * bet, grand: result.grand };
}

const cfg = {
  title: 'VAULT RUSH 3D',
  tagline: `Real 3D drum reels. ${TRIGGER} or more bonus coins start Hold & Win.`,
  theme: 'vault',
  SYMBOLS,
  STRIP_LENGTH,
  gridAt,
  evaluate,
  LABEL,
  fallback: flat,
  paytable,
  // The whole feature is drawn before the reels move; bonus() only replays it.
  plan(grid, bet) {
    const cells = coinCells(grid);
    if (cells.length < TRIGGER) return null;
    const start = new Array(CELLS).fill(null);
    for (const idx of cells) start[idx] = pickCoin(randInt);
    const result = runBonus(start, randInt);
    return { cells, start, result, owed: result.totalMult * bet };
  },
  async bonus({ plan, bet, S, kit, sceneEl, spinBtn, winEl, controls, total }) {
    if (!plan) return null;
    const cells = plan.cells;
    S.showWins3d([{ type: 'bonus', count: cells.length, cells: cells.map((i) => [i % 5, Math.floor(i / 5)]) }]);
    kit.winLines.textContent = `${cells.length} bonus coins! Hold & Win starts…`;
    spinBtn.textContent = 'BONUS';
    sfx('bonus');
    await sleep(1600);
    S.clearWins3d();
    kit.cabinet.classList.add('bonus');
    const out = await playBoard(
      plan,
      bet,
      (board) => sceneEl.replaceWith(board),
      (board) => board.replaceWith(sceneEl),
    );
    kit.cabinet.classList.remove('bonus');
    controls.pay(out.total);
    countUp(winEl, total + out.total, 900);
    kit.winLines.textContent = `Hold & Win paid ${fmt(out.total)}.`;
    kit.cabinet.classList.add('winning');
    if (!out.grand && out.total >= bet * 10) {
      coinShower(100);
      winBanner('HOLD & WIN', out.total);
    }
    return { total: out.total };
  },
};

export function mount(root, ctx) {
  return gem.mount(root, ctx, cfg);
}
