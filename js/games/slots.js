// "Gem Rush": 5 reels x 3 rows, 10 paylines, wild crown, scatter star. Math lives in slots-math.js.
// (Internal symbol keys keep their original names; the art and labels are gems.)
import { h, fmt, modal, countUp, reducedMotion, isModalOpen, toast, sleep } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { randInt } from '../rng.js';
import { SYMBOLS, STRIP_LENGTH, gridAt, evaluate, PAYTABLE, SCATTER_PAY, LINES, WILD, starCount, starCells } from './gem-math.js';
import { runFreeSpins, FS_AWARD, FS_MULT_CAP, FS_RETRIGGER, FS_MAX_SPINS } from './freespins-math.js';
import { playFreeSpins } from './freespins.js';
import { createReels, buildStage, clearWins, showWins, flashCells } from './slotkit.js';
import { createPlayControls, pace, isQuietWin, quietLine } from './playmode.js';

const MATH = { gridAt, STRIP_LENGTH, evaluate, starCount };
const BETS = [100, 200, 500, 1000, 2500, 5000];
const LABEL = { cherry: 'Ruby', lemon: 'Topaz', grape: 'Amethyst', bell: 'Emerald', bar: 'Gold bars', seven: 'Lucky 7', diamond: 'Diamond', star: 'Star', crown: 'Crown' };

const img = (name) => h('img', { src: `assets/symbols/${name}.svg`, alt: LABEL[name] || name, draggable: 'false' });
const rndSym = () => SYMBOLS[randInt(SYMBOLS.length)];

export function mount(root, ctx) {
  const { store } = ctx;
  let betIdx = 2;
  let busy = false;
  let leaving = false;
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

  const controls = createPlayControls({ ctx, spin, spinBtn, getBet: () => BETS[betIdx] });
  const kit = buildStage({ title: 'GEM RUSH', tagline: 'Match 3 or more from the left on any of 10 lines. 3 Stars start Free Spins.', reelsEl: rl.reelsEl, winEl, betEl, spinBtn, bump: setBet, store, tools: controls.el });
  controls.attach(kit.cabinet);

  const describe = (w) => (w.type === 'scatter' ? `${w.count} Stars` : `${w.count}× ${LABEL[w.symbol]}`);

  /** Plays one round. Resolves { spun, bet, total, feature } so an Auto run can decide whether to keep going. */
  async function spin({ auto = false } = {}) {
    if (busy) return { spun: false };
    if (!ctx.ensurePlayable()) return { spun: false };
    const bet = BETS[betIdx];
    if (!store.placeBet(bet)) {
      toast('Not enough dollar tokens for that bet. Lower it.');
      return { spun: false };
    }
    busy = true;
    controls.busy(true);
    clearWins(kit, rl);
    kit.winLines.textContent = 'Spinning…';
    countUp(winEl, 0, 200);

    // The outcome (and any Free Spins) is drawn first; the reels only replay it. Leaving mid-round still pays it.
    const next = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));
    const result = evaluate(next, bet);
    const stars = starCount(next);
    const fs = stars >= 3 ? runFreeSpins(stars, bet, MATH, randInt) : null;
    controls.owe(result.total + (fs ? fs.total : 0));
    const spinTo = async (g) => {
      const q = pace();
      const b = reducedMotion() ? Math.min(120, q.reel) : q.reel;
      await Promise.all(g.map((col, i) => rl.spinReel(i, col, grid[i], b + i * q.stagger)));
      grid = g;
    };
    const p = pace();
    await spinTo(next);

    if (result.total > 0) {
      controls.pay(result.total);
      const quiet = isQuietWin(result.total, bet);
      showWins(kit, rl, result.wins, { quiet });
      countUp(winEl, result.total, p.count);
      if (quiet) {
        kit.winLines.textContent = quietLine(result.total, bet);
      } else {
        const shown = result.wins.slice(0, 3).map(describe).join(' · ');
        kit.winLines.textContent = shown + (result.wins.length > 3 ? ` · +${result.wins.length - 3} more` : '');
        const mult = result.total / bet;
        if (mult >= 10) {
          coinShower(mult >= 30 ? 150 : 90);
          winBanner(mult >= 30 ? 'MEGA WIN' : 'BIG WIN', result.total);
        }
      }
    } else {
      kit.winLines.textContent = 'No win this spin.';
    }

    let total = result.total;
    if (fs) {
      await sleep(p.gap + 500);
      const out = await playFreeSpins({
        fs,
        bet,
        stars,
        base: result.total,
        controls,
        kit,
        winEl,
        starCells,
        alive: () => !leaving,
        spinTo,
        showWins: (wins, o) => showWins(kit, rl, wins, o),
        clear: () => clearWins(kit, rl),
        flash: (cells) => flashCells(kit, rl, cells),
      });
      total += out.total;
    }
    controls.finish({ auto });
    busy = false;
    controls.busy(false);
    return { spun: true, bet, total, feature: !!fs };
  }

  function showPaytable() {
    const rows = ['crown', 'diamond', 'seven', 'bar', 'bell', 'grape', 'lemon', 'cherry'].map((n) =>
      h('tr', {}, h('td', {}, img(n)), h('td', { text: LABEL[n] + (n === WILD ? ' (wild)' : '') }), ...[3, 4, 5].map((k) => h('td', { text: '×' + PAYTABLE[n][k] }))),
    );
    modal({
      title: 'Gem Rush paytable',
      className: 'wide',
      body: h(
        'div',
        { class: 'paytable' },
        h('table', {}, h('thead', {}, h('tr', {}, h('th'), h('th', { text: 'Symbol' }), h('th', { text: '3' }), h('th', { text: '4' }), h('th', { text: '5' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted', text: `Values multiply the line bet (your bet ÷ ${LINES}). Lines pay from the left. The Crown is wild and replaces every symbol except the Star.` }),
        h('p', { class: 'muted', text: `Stars pay anywhere on the reels, as a multiple of your whole bet: 3 → ×${SCATTER_PAY[3]}, 4 → ×${SCATTER_PAY[4]}, 5 → ×${SCATTER_PAY[5]}.` }),
        h('p', { class: 'muted', text: `Free Spins: 3 Stars award ${FS_AWARD[3]} free spins, 4 award ${FS_AWARD[4]}, 5 award ${FS_AWARD[5]}. They cost nothing. The multiplier on line wins starts at ×1 and climbs by 1 on every free spin, up to ×${FS_MULT_CAP}. 3 or more Stars during the feature add ${FS_RETRIGGER} spins (${FS_MAX_SPINS} at most).` }),
        h('p', { class: 'honest', text: 'Long-run return is about 93%: on average the machine keeps about $7 of every $100 wagered. About 30% of that return comes from Free Spins, which start roughly once in 95 spins, so a typical session sees only a few. Any single session swings far from that, and the more you play, the closer you get to it.' }),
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
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { class: 'sr', text: 'Gem Rush' }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      kit.stage,
      h('p', { class: 'hint', text: 'Space to spin · Turbo and Auto spins are optional and come with limits · Dollar tokens are play money' }),
    ),
  );

  return {
    unmount() {
      leaving = true;
      controls.destroy();
      kit.destroy();
      document.removeEventListener('keydown', onKey);
    },
  };
}
