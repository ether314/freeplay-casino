// "Vault Rush" in 3D: the 3D drum reels from gem3d.js with the Hold & Win math (holdwin-math.js).
// When 6+ bonus coins land, the reels swap for the Hold & Win board, exactly as in the flat version.
import { h, fmt, modal, countUp, sleep } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { PAYTABLE, LINES, BOOST_PAYTABLE, BOOST_SCATTER_PAY } from './slots-math.js';
import { STRIP_LENGTH, gridAt, evaluate, coinCells, pickCoin, runBonus, TRIGGER, CELLS, START_RESPINS, GRAND, COIN_TABLE, BOOST_SCALE } from './holdwin-math.js';
import * as gem from './gem3d.js';
import * as flat from './vaultrush.js';

const SYMBOLS = ['cherry', 'lemon', 'grape', 'bell', 'bar', 'seven', 'diamond', 'crown', 'coin'];
// Blender-rendered sprites in assets/symbols-3d/, so the reels show the same gold and glass as the lobby tiles.
const SPRITES = { cherry: 'ruby', lemon: 'topaz', grape: 'amethyst', bell: 'emerald', bar: 'bars', seven: 'seven', diamond: 'diamond', crown: 'crown', coin: 'coin' };
const LABEL = { cherry: 'Ruby', lemon: 'Topaz', grape: 'Amethyst', bell: 'Emerald', bar: 'Gold bars', seven: 'Lucky 7', diamond: 'Diamond', crown: 'Crown', coin: 'Bonus coin' };
const img = (name) => gem.spriteIcon(`assets/symbols-3d/webp/${SPRITES[name]}`, LABEL[name] || name);

function paytable(pay = PAYTABLE, name = 'Vault Rush 3D', scale = 1) {
  const rows = ['crown', 'diamond', 'seven', 'bar', 'bell', 'grape', 'lemon', 'cherry'].map((n) =>
    h('tr', {}, h('td', {}, img(n)), h('td', { text: LABEL[n] + (n === 'crown' ? ' (wild)' : '') }), ...[3, 4, 5].map((k) => h('td', { text: '×' + pay[n][k] }))),
  );
  // The boosted variant pays its coins, jackpots and GRAND on the coin scale (holdwin-math.js), so the text states those figures.
  const x = (m) => String(Number((m * scale).toFixed(2)));
  const jackpots = COIN_TABLE.filter((c) => c.jackpot).map((c) => `${c.jackpot} ×${x(c.mult)}`).join(', ');
  modal({
    title: `${name} paytable`,
    className: 'wide',
    body: h(
      'div',
      { class: 'paytable' },
      h('table', {}, h('thead', {}, h('tr', {}, h('th'), h('th', { text: 'Symbol' }), h('th', { text: '3' }), h('th', { text: '4' }), h('th', { text: '5' }))), h('tbody', {}, rows)),
      h('p', { class: 'muted', text: `Line values multiply the line bet (your bet ÷ ${LINES}). Lines pay from the left. The Crown is wild.` }),
      h('p', { class: 'muted', text: `Hold & Win: ${TRIGGER} or more bonus coins anywhere lock in place and start the feature with ${START_RESPINS} respins. Each new coin resets the respins to ${START_RESPINS}. It ends when you run out of respins or all ${CELLS} cells are full. Coins pay between ${x(0.5)}× and ${x(10)}× your bet, plus ${jackpots}. Filling every cell adds the GRAND, ×${x(GRAND)} your bet.` }),
      h('p', { class: 'honest', text: pay === BOOST_PAYTABLE
        ? 'Same machine as the flat Vault Rush, on the boosted table: long-run return is about 102%, so on average the game pays back about ₿102 for every ₿100 wagered. About a third of the return comes from Hold & Win, which lands roughly once in 120 spins.'
        : 'Same math as the flat Vault Rush: long-run return is about 99%, so on average the game keeps about ₿1 of every ₿100 wagered. About a third of the return comes from Hold & Win, which lands roughly once in 120 spins.' }),
    ),
    actions: [{ label: 'Close', value: true, primary: true }],
  });
}

/** Builds the Hold & Win board and plays a drawn feature (cfg.drawBonus). Returns { total, grand }, or null if the player left. */
async function playBoard({ start, result }, bet, swapIn, swapOut, scale = 1) {
  const cellEls = Array.from({ length: CELLS }, () => h('div', { class: 'hw-cell' }));
  const dots = [0, 1, 2].map(() => h('span', { class: 'dot' }));
  const hwTotal = h('span', { class: 'hw-total', text: fmt(0) });
  const jackpotEls = {};
  const jackpotRow = h(
    'div',
    { class: 'hw-jackpots' },
    [...COIN_TABLE.filter((c) => c.jackpot).map((c) => [c.jackpot, c.mult * scale]), ['GRAND', GRAND * scale]].map(([name, mult]) => {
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

  // false once the player has left: the show and its sounds stop (the feature is paid already, js/games/owed.js)
  const wait = (ms) => sleep(ms).then(() => board.isConnected);
  let running = 0;
  setDots(START_RESPINS);
  swapIn(board);
  if (!(await wait(500))) return null;
  start.forEach((c, i) => {
    if (c) {
      setCoin(i, c);
      running += c.mult * bet;
    }
  });
  hwTotal.textContent = fmt(running);
  if (!(await wait(900))) return null;
  for (const step of result.steps) {
    const empties = cellEls.filter((c) => !c.classList.contains('filled'));
    empties.forEach((c) => c.classList.add('spinning'));
    sfx('respin');
    if (!(await wait(700))) return null;
    empties.forEach((c) => c.classList.remove('spinning'));
    for (const idx of step.landed) {
      setCoin(idx, result.cells[idx]);
      running += result.cells[idx].mult * bet;
    }
    hwTotal.textContent = fmt(running);
    setDots(step.respins);
    if (!(await wait(step.landed.length ? 700 : 350))) return null;
  }
  if (result.grand) {
    running += GRAND * scale * bet;
    hwTotal.textContent = fmt(running);
    jackpotEls.GRAND.classList.add('hit');
    coinShower(180);
    winBanner('GRAND JACKPOT', GRAND * scale * bet);
    if (!(await wait(1800))) return null;
  }
  if (!(await wait(600))) return null;
  swapOut(board);
  return { total: result.totalMult * bet, grand: result.grand };
}

const cfg = {
  title: 'VAULT RUSH 3D',
  paytableName: 'Vault Rush 3D',
  tagline: `Real 3D drum reels. ${TRIGGER} or more bonus coins start Hold & Win.`,
  theme: 'vault',
  SYMBOLS,
  sprites: SPRITES,
  STRIP_LENGTH,
  gridAt,
  evaluate,
  LABEL,
  fallback: flat,
  pay: PAYTABLE,
  scale: 1,
  paytable() {
    return paytable(this.pay, this.paytableName, this.scale ?? 1);
  },
  /** The Hold & Win feature, drawn with the reels so leaving mid-feature still pays it. null when the grid does not trigger it. */
  drawBonus(grid, bet) {
    const cells = coinCells(grid);
    if (cells.length < TRIGGER) return null;
    const scale = this.scale ?? 1;
    const start = new Array(CELLS).fill(null);
    for (const idx of cells) start[idx] = pickCoin(randInt, scale);
    const result = runBonus(start, randInt, scale);
    return { start, result, total: result.totalMult * bet };
  },
  async bonus({ grid, bet, drawn, S, kit, sceneEl, spinBtn, winEl, total }) {
    const cells = coinCells(grid);
    S.showWins3d([{ type: 'bonus', count: cells.length, cells: cells.map((i) => [i % 5, Math.floor(i / 5)]) }]);
    kit.winLines.textContent = `${cells.length} bonus coins! Hold & Win starts…`;
    spinBtn.textContent = 'BONUS';
    sfx('bonus');
    await sleep(1600);
    if (!sceneEl.isConnected) return null;
    S.clearWins3d();
    kit.cabinet.classList.add('bonus');
    const out = await playBoard(
      drawn,
      bet,
      (board) => sceneEl.replaceWith(board),
      (board) => board.replaceWith(sceneEl),
      this.scale ?? 1,
    );
    if (!out) return null;
    kit.cabinet.classList.remove('bonus');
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

// Vault Rush Boost 3D: the same drum reels on the boosted paytable and coin scale (about 102% return).
export const boostCfg = { ...cfg, title: 'VAULT RUSH BOOST 3D', paytableName: 'Vault Rush Boost 3D', machineClass: 'machine-vault-rush-boost', returnPct: 102, pay: BOOST_PAYTABLE, scatterPay: BOOST_SCATTER_PAY, scale: BOOST_SCALE, fallbackCtx: { pay: BOOST_PAYTABLE, scale: BOOST_SCALE, title: 'VAULT RUSH BOOST' } };
export function mountBoost(root, ctx) {
  return gem.mount(root, ctx, boostCfg);
}
