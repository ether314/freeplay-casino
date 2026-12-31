// "Vault Rush": 5x3, 10 lines, wild crown, plus bonus coins. 6+ coins start Hold & Win:
// coins lock, 3 respins, every new coin resets the respins, fill all 15 cells for the GRAND.
// Math lives in holdwin-math.js (exact, see tools/simulate-holdwin.mjs).
import { h, fmt, modal, countUp, reducedMotion, isModalOpen, toast, sleepHere } from '../ui.js';
import { coinShower, winBanner, resultGlow, spinning } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { PAYTABLE, LINES } from './slots-math.js';
import { STRIP_LENGTH, gridAt, evaluate, coinCells, pickCoin, runBonus, TRIGGER, CELLS, START_RESPINS, GRAND, COIN_TABLE } from './holdwin-math.js';
import { createReels, buildStage, clearWins, showWins, flashCells } from './slotkit.js';
import { createPlayControls, pace, isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';

const BETS = [100, 200, 500, 1000, 2500, 5000];
const LABEL = { cherry: 'Ruby', lemon: 'Topaz', grape: 'Amethyst', bell: 'Emerald', bar: 'Gold bars', seven: 'Lucky 7', diamond: 'Diamond', crown: 'Crown', coin: 'Bonus coin' };
const FILLER = ['cherry', 'lemon', 'grape', 'bell', 'bar', 'seven', 'diamond', 'crown', 'coin'];

const img = (name) => h('img', { src: `assets/symbols/${name}.svg`, alt: LABEL[name] || name, draggable: 'false' });
const rndSym = () => FILLER[randInt(FILLER.length)];

export function mount(root, ctx) {
  const pay = ctx.pay ?? PAYTABLE; // the boosted variant passes its own paytable and coin scale
  const scale = ctx.scale ?? 1;
  const title = ctx.title ?? 'VAULT RUSH';
  const { store } = ctx;
  const owed = owedRound(); // what a spin in flight still owes (js/games/owed.js)
  let betIdx = 2;
  let busy = false;
  let alive = true;
  let grid = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));

  const rl = createReels({ img, filler: rndSym });
  grid.forEach((col, i) => rl.rest(i, col));

  const betEl = h('span', { class: 'bet-amount', text: fmt(BETS[betIdx]) });
  const winEl = h('span', { class: 'win-amount', text: fmt(0) });
  const spinBtn = h('button', { class: 'btn-spin', text: 'SPIN', onclick: () => controls.press() });

  function setBet(delta) {
    if (busy || controls.isAuto()) return;
    betIdx = Math.max(0, Math.min(BETS.length - 1, betIdx + delta));
    betEl.textContent = fmt(BETS[betIdx]);
  }

  const keepLine = ctx.title ? 'On average the machine pays back about ₿102 for every ₿100 you put through it.' : 'On average the machine keeps about ₿1 of every ₿100 you put through it.'; // the Boost fallback passes its title
  const controls = createPlayControls({ ctx, spin, spinBtn, getBet: () => BETS[betIdx], keepLine });
  const kit = buildStage({ theme: 'vault', title, tagline: `${TRIGGER} or more bonus coins start Hold & Win.`, reelsEl: rl.reelsEl, winEl, betEl, spinBtn, bump: setBet, store, tools: controls.el });
  controls.attach(kit.cabinet);

  // ---- Hold & Win board (swapped in for the reels during the feature) ----
  const cellEls = Array.from({ length: CELLS }, () => h('div', { class: 'hw-cell' }));
  const dots = [0, 1, 2].map(() => h('span', { class: 'dot' }));
  const hwTotal = h('span', { class: 'hw-total', text: fmt(0) });
  const jackpotEls = {};
  const jackpotRow = h(
    'div',
    { class: 'hw-jackpots' },
    [...COIN_TABLE.filter((c) => c.jackpot).map((c) => [c.jackpot, c.mult * scale]), ['GRAND', GRAND * scale]].map(([name, mult]) => {
      const val = h('span', { class: 'jp-val', text: fmt(0) });
      const el = h('div', { class: 'jp-plaque jp-' + name.toLowerCase() }, h('span', { class: 'jp-name', text: name }), val);
      jackpotEls[name] = { el, val, mult };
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
  function setCoin(idx, coin, bet) {
    const el = cellEls[idx];
    el.classList.remove('spinning');
    el.classList.add('filled', 'pop');
    sfx('chime', idx);
    if (coin.jackpot) {
      el.classList.add('jp-' + coin.jackpot.toLowerCase());
      jackpotEls[coin.jackpot]?.el.classList.add('hit');
    }
    el.replaceChildren(h('div', { class: 'hw-coin' }, coin.jackpot ? h('span', { class: 'jp', text: coin.jackpot }) : null, h('span', { class: 'amt', text: fmt(coin.mult * bet) })));
  }

  // The Hold & Win feature, drawn with the reels so leaving mid-feature still pays it.
  function drawBonus(base) {
    const start = new Array(CELLS).fill(null);
    for (const idx of coinCells(base)) start[idx] = pickCoin(randInt, scale);
    return { start, result: runBonus(start, randInt, scale) };
  }

  /** Plays a drawn feature on the board. Returns { total, grand }, or null if the player left (it is paid already). */
  async function playBonus({ start, result }, bet) {
    const wait = (ms) => sleepHere(ms, () => alive).then(() => alive);
    cellEls.forEach((c) => {
      c.className = 'hw-cell';
      c.replaceChildren();
    });
    for (const j of Object.values(jackpotEls)) {
      j.el.classList.remove('hit');
      j.val.textContent = fmt(j.mult * bet);
    }
    let running = 0;
    hwTotal.textContent = fmt(0);
    setDots(START_RESPINS);
    kit.cabinet.classList.add('bonus');
    rl.reelsEl.replaceWith(board);
    if (!(await wait(500))) return null;
    start.forEach((c, i) => {
      if (c) {
        setCoin(i, c, bet);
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
        setCoin(idx, result.cells[idx], bet);
        running += result.cells[idx].mult * bet;
      }
      hwTotal.textContent = fmt(running);
      setDots(step.respins);
      if (!(await wait(step.landed.length ? 700 : 350))) return null;
    }
    if (result.grand) {
      running += GRAND * scale * bet;
      hwTotal.textContent = fmt(running);
      jackpotEls.GRAND.el.classList.add('hit');
      coinShower(180);
      winBanner('GRAND JACKPOT', GRAND * scale * bet);
      if (!(await wait(1800))) return null;
    }
    if (!(await wait(600))) return null;
    board.replaceWith(rl.reelsEl);
    kit.cabinet.classList.remove('bonus');
    return { total: result.totalMult * bet, grand: result.grand };
  }

  /** Plays one round. Resolves { spun, bet, total, feature } so an Auto run can decide whether to keep going. */
  async function spin({ auto = false } = {}) {
    if (busy) return { spun: false };
    if (!ctx.ensurePlayable()) return { spun: false };
    const bet = BETS[betIdx];
    if (!store.placeBet(bet)) {
      toast('Not enough crypto tokens for that bet. Lower it.');
      return { spun: false };
    }
    busy = true;
    controls.busy(true);
    spinning(kit.cabinet, true);
    clearWins(kit, rl);
    kit.winLines.textContent = 'Spinning…';
    countUp(winEl, 0, 200);

    const p = pace();
    const next = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));
    const res = evaluate(next, bet, pay);
    const coins = coinCells(next);
    const feature = coins.length >= TRIGGER;
    const drawn = feature ? drawBonus(next) : null;
    // the round is decided: leaving while it plays pays all of it (js/games/owed.js)
    let linePaid = false;
    const payLine = () => {
      if (!linePaid && res.total > 0) store.payout(res.total);
      linePaid = true;
    };
    owed.set(() => {
      payLine();
      if (drawn) store.payout(drawn.result.totalMult * bet);
      controls.finish({ auto });
    });
    const base = reducedMotion() ? Math.min(120, p.reel) : p.reel;
    await Promise.all(next.map((col, i) => rl.spinReel(i, col, grid[i], base + i * p.stagger)));
    if (!alive) return { spun: false };
    grid = next;

    let total = res.total;
    if (res.total > 0) {
      payLine(); // the line win lands as the reels stop; a feature and the round stay owed
      const quiet = isQuietWin(res.total, bet);
      showWins(kit, rl, res.wins, { quiet });
      countUp(winEl, res.total, Math.min(700, p.count));
      kit.winLines.textContent = quiet ? quietLine(res.total, bet) : res.wins.slice(0, 3).map((w) => `${w.count}× ${LABEL[w.symbol]}`).join(' · ');
    } else {
      kit.winLines.textContent = 'No win this spin.';
      sfx('lose');
    }

    if (feature) {
      flashCells(kit, rl, coins.map((i) => [i % 5, Math.floor(i / 5)]));
      kit.winLines.textContent = `${coins.length} bonus coins! Hold & Win starts…`;
      spinBtn.textContent = 'BONUS';
      sfx('bonus');
      await sleepHere(1500, () => alive);
      if (!alive) return { spun: false };
      const bonus = await playBonus(drawn, bet);
      if (!bonus) return { spun: false };
      total += bonus.total;
      countUp(winEl, total, 900);
      kit.winLines.textContent = `Hold & Win paid ${fmt(bonus.total)}.`;
      kit.cabinet.classList.add('winning');
      if (!bonus.grand && bonus.total >= bet * 10) {
        coinShower(100);
        winBanner('HOLD & WIN', bonus.total);
      }
    } else if (total >= bet * 10) {
      coinShower(100);
      winBanner('BIG WIN', total);
    }

    owed.pay();
    busy = false;
    spinning(kit.cabinet, false);
    resultGlow(kit.cabinet, total, bet);
    controls.busy(false);
    return { spun: true, bet, total, feature };
  }

  function showPaytable() {
    const rows = ['crown', 'diamond', 'seven', 'bar', 'bell', 'grape', 'lemon', 'cherry'].map((n) =>
      h('tr', {}, h('td', {}, img(n)), h('td', { text: LABEL[n] + (n === 'crown' ? ' (wild)' : '') }), ...[3, 4, 5].map((k) => h('td', { text: '×' + pay[n][k] }))),
    );
    // the boosted variant pays its coins, jackpots and GRAND on the coin scale, so the text states those figures
    const x = (m) => String(Number((m * scale).toFixed(2)));
    const jackpots = COIN_TABLE.filter((c) => c.jackpot).map((c) => `${c.jackpot} ×${x(c.mult)}`).join(', ');
    modal({
      title: ctx.title ? 'Vault Rush Boost paytable' : 'Vault Rush paytable',
      className: 'wide',
      body: h(
        'div',
        { class: 'paytable' },
        h('table', {}, h('thead', {}, h('tr', {}, h('th'), h('th', { text: 'Symbol' }), h('th', { text: '3' }), h('th', { text: '4' }), h('th', { text: '5' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted', text: `Line values multiply the line bet (your bet ÷ ${LINES}). Lines pay from the left. The Crown is wild.` }),
        h('p', { class: 'muted', text: `Hold & Win: ${TRIGGER} or more bonus coins anywhere lock in place and start the feature with ${START_RESPINS} respins. Each new coin resets the respins to ${START_RESPINS}. It ends when you run out of respins or all ${CELLS} cells are full. Coins pay between ${x(0.5)}× and ${x(10)}× your bet, plus ${jackpots}. Filling every cell adds the GRAND, ×${x(GRAND)} your bet.` }),
        h('p', { class: 'honest', text: ctx.title
          ? 'Long-run return is about 102%: on average the game pays back about ₿102 for every ₿100 wagered. About a third of the return comes from Hold & Win, which lands roughly once in 120 spins, so most sessions never see it.'
          : 'Long-run return is about 99%: on average the game keeps about ₿1 of every ₿100 wagered. About a third of the return comes from Hold & Win, which lands roughly once in 120 spins, so most sessions never see it.' }),
      ),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const onKey = (e) => {
    if (e.code === 'Space' && e.target === document.body && !isModalOpen()) {
      e.preventDefault();
      if (!e.repeat) controls.press(); // one press, one spin: holding the key does not repeat
    }
  };
  document.addEventListener('keydown', onKey);

  root.append(
    h(
      'section',
      { class: 'game slots' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { class: 'sr', text: ctx.title ? 'Vault Rush Boost' : 'Vault Rush' }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      kit.stage,
      h('p', { class: 'hint', text: 'Space to spin · Turbo and Auto spins are optional and come with limits' }),
    ),
  );

  return {
    unmount() {
      alive = false;
      controls.destroy();
      kit.destroy();
      document.removeEventListener('keydown', onKey);
      owed.close(); // a spin in flight is paid now
    },
  };
}
