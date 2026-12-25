// Gumdrop Falls: a 6 by 5 cascade slot. Eight or more of a symbol pay anywhere, paying symbols burst and new ones fall in, four lollipops
// start ten free spins, and in the free spins candy bombs multiply a spin's cascade win. The ante bet (1.25x) doubles the chance of the
// free spins, and the free spins can be bought for 100x the bet. Every round is played by js/games/gumdropfalls-math.js, which the
// simulator also runs (tools/simulate-gumdropfalls.mjs): the return is about 96% on the paid spin, the ante bet and the bought spins.
// Gumdrop Falls Boost (js/games/gumdropfalls-boost.js) is this screen on the richer paytable, BOOST_MODEL: about 102% the same three ways.
//
// This file is the show: the round is decided first (playRound), then acted out. The win is paid once, when the round's show ends, or at
// once if the player leaves the screen before then.
import { h, fmt, modal, countUp, reducedMotion, onSpace, toast } from '../ui.js';
import { sfx, duckMusicFor, setTrack } from '../audio.js';
import { randInt } from '../rng.js';
import { createPlayControls, isTurbo, isQuietWin, quietLine } from './playmode.js';
import * as M from './gumdropfalls-math.js';
import { createFx } from './gumdropfalls-fx.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/gumdropfalls.css'); // the game's sheet loads with the game, not with every page (the lobby tile's rules are css/gumdropfalls-tile.css)

const BETS = [100, 200, 500, 1000, 2500, 5000];
const DIR = 'assets/gumdropfalls';
const WIDTHS = [64, 96, 144, 192, 288, 384];
const srcset = (name) => WIDTHS.map((w) => `${DIR}/sym/${name}-${w}.webp ${w}w`).join(', ');
// a symbol is drawn a little larger than its row is tall: about a seventh of the screen's width on a phone, 104 px on a desktop,
// and up to 190 px in a large window, where the game grows past the site's column (css/gumdropfalls.css)
const SIZES = '(max-width: 600px) 14vw, (max-width: 1100px) 10vw, (min-width: 1600px) and (min-height: 880px) 190px, 104px';
const symImg = (kind, sizes = SIZES) => h('img', { src: `${DIR}/sym/${M.NAMES[kind]}-192.webp`, srcset: srcset(M.NAMES[kind]), sizes, alt: '', draggable: 'false' });

const BIG_WIN = 10; // a spin that pays this many times the bet gets the win screen
const TIERS = [[100, 'SUGAR STORM!'], [50, 'SCRUMPTIOUS!'], [25, 'DELICIOUS!'], [BIG_WIN, 'TASTY!']];
const TIPS = {
  base: ['8 OR MORE OF A KIND PAY ANYWHERE', '4 LOLLIPOPS START 10 FREE SPINS', 'WINS BURST AND NEW SWEETS FALL IN'],
  free: ['BOMBS MULTIPLY THE CASCADE WIN', 'MULTIPLIERS UP TO 1000×', '3 LOLLIPOPS ADD 5 SPINS'],
};

class Gone extends Error {}

export function mount(root, ctx) {
  return mountGumdrop(root, ctx, { boost: false, title: 'Gumdrop Falls', pct: 96 });
}

/** The screen for either version: `boost` picks the paytable (BOOST_MODEL, about 102%), `title` and `pct` are what the screen prints. */
export function mountGumdrop(root, ctx, { boost, title, pct }) {
  const { store } = ctx;
  const model = boost ? M.BOOST_MODEL : M.MODEL;
  // what a hundred tokens put through the game come back as, on average, in the screen's own words
  const average = boost ? `pays back about ₿${pct} of every ₿100` : `keeps about ₿${100 - pct} of every ₿100`;
  let betIdx = 2;
  let ante = false;
  let busy = false;
  let dead = false;
  let owed = 0; // units won in a round whose show is still running; paid at its end, or on leaving
  let open = false; // a round's stake is taken and its close (controls.finish) has not run: leaving closes it, even a losing one
  let inFree = false;
  let skip = null; // set while something on screen can be skipped with a press
  let loaded = false; // the sweets' pictures, the frame and the logo have arrived (see "the loading moment")
  const timers = new Set();
  const cellEls = new Array(M.CELLS).fill(null);

  const bet = () => BETS[betIdx];
  const stake = () => M.costOf(bet(), { ante });
  const units = (hundredths) => M.unitsFor(bet(), hundredths);
  const calm = () => reducedMotion();
  const speed = () => (calm() ? 0.25 : isTurbo() ? 0.55 : 1);

  /** A wait that ends early (by throwing) when the player has left the screen, so a show never runs on a dead screen. */
  const pause = (ms) =>
    new Promise((resolve, reject) => {
      if (dead) return reject(new Gone());
      const t = setTimeout(() => {
        timers.delete(t);
        if (dead) reject(new Gone());
        else resolve();
      }, Math.max(0, ms * speed()));
      timers.add(t);
    });
  /** A wait that a press on the stage cuts short. */
  const skippable = (ms) =>
    new Promise((resolve, reject) => {
      if (dead) return reject(new Gone());
      const done = () => {
        clearTimeout(t);
        timers.delete(t);
        skip = null;
        if (dead) reject(new Gone());
        else resolve();
      };
      const t = setTimeout(done, ms);
      timers.add(t);
      skip = done;
    });

  // ------------------------------------------------------------------------------------------
  // the screen
  // ------------------------------------------------------------------------------------------
  const cellsLayer = h('div', { class: 'gdf-cells' });
  const floatLayer = h('div', { class: 'gdf-floats' });
  const grid = h('div', { class: 'gdf-grid', 'aria-hidden': 'true' }, h('div', { class: 'gdf-lanes' }, [0, 1, 2, 3, 4, 5].map(() => h('i'))), cellsLayer, floatLayer);
  const frame = h('div', { class: 'gdf-frame' }, grid);

  const tipEl = h('span', { class: 'gdf-tip', text: TIPS.base[0] });
  const bannerAmount = h('strong', { class: 'gdf-banner-amount', text: fmt(0) });
  const bannerMult = h('em', { class: 'gdf-banner-mult' });
  const bannerWin = h('div', { class: 'gdf-banner-win' }, h('span', { class: 'gdf-banner-label', text: 'CASCADE WIN' }), bannerAmount, bannerMult);
  const banner = h('div', { class: 'gdf-banner' }, h('div', { class: 'gdf-banner-idle' }, tipEl), bannerWin);

  const line = h('div', { class: 'gdf-line', role: 'status', 'aria-live': 'polite', text: 'Eight or more of a kind pay anywhere on the grid.' });

  const buyPrice = h('strong', { class: 'gdf-buy-price' });
  const buyBtn = h('button', { class: 'gdf-opt gdf-buy', type: 'button', onclick: () => buy() }, h('span', { class: 'gdf-opt-title', text: 'Buy free spins' }), buyPrice);
  const anteState = h('strong', { class: 'gdf-ante-state' });
  const anteBtn = h('button', { class: 'gdf-opt gdf-ante', type: 'button', 'aria-pressed': 'false', onclick: () => toggleAnte() }, h('span', { class: 'gdf-opt-title', text: 'Ante bet' }), anteState, h('span', { class: 'gdf-opt-note', text: 'Double chance of free spins' }));
  const options = h('div', { class: 'gdf-options' }, buyBtn, anteBtn);
  const spinsLeftEl = h('strong', { class: 'gdf-spins-n', text: '10' });
  const spinsBox = h('div', { class: 'gdf-spins', hidden: true }, h('span', { text: 'FREE SPINS LEFT' }), spinsLeftEl);
  const log = h('div', { class: 'gdf-log', 'aria-hidden': 'true' });
  const logoImg = h('img', { class: 'gdf-logo', src: `${DIR}/logo-560.webp`, srcset: `${DIR}/logo-560.webp 560w, ${DIR}/logo-1120.webp 1120w`, sizes: '(max-width: 600px) 32vw, 186px', alt: '', draggable: 'false' });
  // the Boost version wears a gold tag across the foot of the logo
  const logo = h('div', { class: 'gdf-logo-box' }, logoImg, boost ? h('span', { class: 'gdf-boost-tag', 'aria-hidden': 'true', text: `BOOST · ${pct}%` }) : null);

  const balEl = h('span', { class: 'gdf-val' });
  const betEl = h('span', { class: 'gdf-val gdf-bet-val' });
  const winLabel = h('span', { class: 'gdf-label', text: 'WIN' });
  const winEl = h('span', { class: 'gdf-val gdf-win-val', text: fmt(0) });
  const lowerBtn = h('button', { class: 'gdf-step', type: 'button', 'aria-label': 'Lower bet', text: '−', onclick: () => setBet(-1) });
  const raiseBtn = h('button', { class: 'gdf-step', type: 'button', 'aria-label': 'Raise bet', text: '+', onclick: () => setBet(1) });
  const spinBtn = h('button', { class: 'gdf-spin', type: 'button', text: 'SPIN', onclick: () => controls.press() });
  const controls = createPlayControls({ ctx, spin, spinBtn, getBet: stake, ready: () => loaded, keepLine: `On average the machine ${average} put through it.` });
  // the side column: on a phone its parts sit in the stage's own grid (the logo and options above the grid, the tools under the bar)
  const side = h('div', { class: 'gdf-side' }, logo, options, spinsBox, log, h('div', { class: 'gdf-tools' }, controls.el));
  const bar = h(
    'div',
    { class: 'gdf-bar' },
    h('div', { class: 'gdf-cell gdf-cell-bal' }, h('span', { class: 'gdf-label', text: 'BALANCE' }), balEl),
    h('div', { class: 'gdf-cell gdf-cell-bet' }, h('span', { class: 'gdf-label', text: 'BET' }), h('div', { class: 'gdf-stepper' }, lowerBtn, betEl, raiseBtn)),
    h('div', { class: 'gdf-cell gdf-cell-win' }, winLabel, winEl),
    spinBtn,
  );

  // the dim, the effects canvas and the overlay stack in that order, so the coins fly over the dimmed game and under the win plaque
  const dim = h('div', { class: 'gdf-dim', 'aria-hidden': 'true' });
  const overlay = h('div', { class: 'gdf-overlay', hidden: true });
  const fxCanvas = h('canvas', { class: 'gdf-fx', 'aria-hidden': 'true' });
  const stage = h(
    'div',
    { class: 'gdf-stage' + (boost ? ' gdf-boost' : ''), onclick: () => skip?.() },
    // the valley, with three clouds drifting across its sky and a few glints of light (styled still and hidden under reduced motion)
    h('div', { class: 'gdf-backdrop', 'aria-hidden': 'true' }, ['a', 'b', 'c'].map((k) => h('i', { class: 'gdf-cloud ' + k })), [0, 1, 2, 3, 4, 5].map((k) => h('i', { class: 'gdf-glint g' + k }))),
    side,
    h('div', { class: 'gdf-main' }, banner, frame, line),
    bar,
    dim,
    fxCanvas,
    overlay,
  );
  const fx = createFx(fxCanvas, stage);
  controls.attach(stage);
  // The bet, the ante and the buy button are locked during an Auto run. A run ends inside the play controls, which mark the stage
  // (.auto-on) but do not call back, so the stage's class is watched and these controls are repainted when a run starts or ends.
  // Without this they stayed locked after a run until the next spin by hand.
  let wasAuto = false;
  const autoWatch = new MutationObserver(() => {
    const on = controls.isAuto();
    if (on === wasAuto) return;
    wasAuto = on;
    paint();
  });
  autoWatch.observe(stage, { attributes: true, attributeFilter: ['class'] });
  // the win list keeps its pile inside itself when its height changes (function trimLog, below)
  const logWatch = new ResizeObserver(() => trimLog());
  logWatch.observe(log);

  const syncBalance = () => countUp(balEl, store.getState().balance, 400);
  syncBalance();
  const unsubBalance = store.subscribe(syncBalance);

  function paint() {
    betEl.textContent = fmt(stake());
    buyPrice.textContent = fmt(M.costOf(bet(), { buy: true }));
    anteState.textContent = ante ? 'ON' : 'OFF';
    anteBtn.setAttribute('aria-pressed', String(ante));
    anteBtn.classList.toggle('on', ante);
    stage.classList.toggle('ante', ante);
    const locked = busy || controls.isAuto();
    lowerBtn.disabled = locked || betIdx === 0;
    raiseBtn.disabled = locked || betIdx === BETS.length - 1;
    anteBtn.disabled = locked;
    buyBtn.disabled = locked || ante || !loaded;
    buyBtn.title = ante ? 'Switch the ante bet off to buy the free spins' : '';
  }
  function setBet(delta) {
    if (busy || controls.isAuto()) return;
    betIdx = Math.max(0, Math.min(BETS.length - 1, betIdx + delta));
    sfx('click');
    paint();
  }
  function toggleAnte() {
    if (busy || controls.isAuto()) return;
    ante = !ante;
    sfx('chip');
    line.textContent = ante ? `Ante bet on: each spin costs ${fmt(stake())} and the free spins come twice as often. Wins are still counted on ${fmt(bet())}.` : 'Ante bet off.';
    paint();
  }

  // the banner's idle line turns over every few seconds
  let tipIdx = 0;
  const tipTimer = setInterval(() => {
    if (dead || stage.classList.contains('winning')) return;
    const tips = inFree ? TIPS.free : TIPS.base;
    tipIdx = (tipIdx + 1) % tips.length;
    // the old line leaves as the new one comes in, so the banner is never empty between them (the reference's tips cross over)
    if (!calm()) {
      const old = tipEl.cloneNode(true);
      old.className = 'gdf-tip out';
      old.setAttribute('aria-hidden', 'true');
      tipEl.after(old);
      const gone = setTimeout(() => {
        timers.delete(gone);
        old.remove();
      }, 460);
      timers.add(gone);
    }
    tipEl.classList.remove('in');
    void tipEl.offsetWidth;
    tipEl.textContent = tips[tipIdx];
    tipEl.classList.add('in');
  }, 3200);

  // ------------------------------------------------------------------------------------------
  // the grid: one element a cell, moved with the Web Animations API
  // ------------------------------------------------------------------------------------------
  // The pace of a fall, measured on the reference clip a frame at a time (30 fps, one column followed down the screen):
  // a sweet falls at a steady speed, about 17 rows a second, and does not speed up; a fresh column is let go one sweet at a time, the
  // lowest first, about a tenth of a second apart, so the column piles up with a landing every 50 ms or so; columns start about
  // 60 ms apart from the left; a landing dips about an eighth of a row past its place and springs back in about 165 ms.
  const ROW_MS = 58; // one row of falling
  const OUT_ROW_MS = 68; // one row of falling out through the floor (a little slower in the clip)
  const COL_MS = 62; // between one column's start and the next
  const PILE_MS = 108; // between one sweet of a fresh column and the one above it
  const OUT_PILE_MS = 65; // the same, for the old sweets leaving
  const REFILL_COL_MS = 45; // after a burst, between one column that has gaps and the next
  const SETTLE_MS = 165; // the dip and spring of a landing
  const fallMs = (rows) => ROW_MS * Math.max(0.2, rows) * speed();

  function makeSym(kind, mult) {
    const el = h('div', { class: 'gdf-sym gdf-' + M.NAMES[kind] }, symImg(kind));
    el.dataset.kind = String(kind);
    if (kind === M.BOMB) el.append(h('span', { class: 'gdf-mult n' + String(mult).length, text: `${mult}×` }));
    return el;
  }
  function setPos(el, col, row) {
    el.style.left = `${(col * 100) / M.COLS}%`;
    el.style.top = `${(row * 100) / M.ROWS}%`;
  }
  /** Where a cell's middle is, in stage pixels (for the effects layer). */
  function cellCentre(index) {
    const g = grid.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const col = Math.floor(index / M.ROWS);
    const row = index % M.ROWS;
    return { x: g.left - s.left + ((col + 0.5) * g.width) / M.COLS, y: g.top - s.top + ((row + 0.5) * g.height) / M.ROWS, size: g.height / M.ROWS };
  }

  /** Lets an element fall `rows` rows onto its place at a steady speed, with a dip and a spring as it lands. Returns when it lands, in ms from now. */
  function fall(el, rows, delay = 0) {
    if (calm()) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay, fill: 'backwards' });
      return delay + 120;
    }
    const drop = fallMs(rows);
    const settle = SETTLE_MS * speed();
    const a = drop / (drop + settle);
    el.animate(
      [
        { transform: `translateY(${-rows * 100}%) scale(1, 1)`, easing: 'cubic-bezier(0.2, 0, 0.9, 0.9)' },
        { transform: 'translateY(0) scale(1, 1)', offset: a, easing: 'ease-out' },
        { transform: 'translateY(13%) scale(1.05, 0.93)', offset: a + (1 - a) * 0.36, easing: 'ease-in-out' },
        { transform: 'translateY(-2%) scale(0.99, 1.01)', offset: a + (1 - a) * 0.76, easing: 'ease-in-out' },
        { transform: 'translateY(0) scale(1, 1)' },
      ],
      { duration: drop + settle, delay, fill: 'backwards' },
    );
    return delay + drop;
  }

  /**
   * The symbols in view fall out through the floor, a column at a time from the left, the lowest first, each at a steady speed.
   * Returns { first, last }: when the first column is clear (a fresh grid can start to drop in then, a column behind the old one), and when all are.
   */
  function fallOut() {
    let first = 0;
    let last = 0;
    for (let c = 0; c < M.COLS; c++) {
      for (let r = M.ROWS - 1; r >= 0; r--) {
        const i = c * M.ROWS + r;
        const el = cellEls[i];
        if (!el) continue;
        cellEls[i] = null;
        const delay = calm() ? 0 : (c * COL_MS + (M.ROWS - 1 - r) * OUT_PILE_MS) * speed();
        const rows = M.ROWS - r + 0.4;
        const ms = calm() ? 100 : OUT_ROW_MS * rows * speed();
        const anim = el.animate(calm() ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'translateY(0)' }, { transform: `translateY(${rows * 100}%)` }], { duration: ms, delay, easing: calm() ? 'linear' : 'cubic-bezier(0.3, 0, 1, 1)', fill: 'forwards' });
        anim.onfinish = () => el.remove();
        last = Math.max(last, delay + ms);
        if (c === 0) first = Math.max(first, delay + ms);
      }
    }
    if (last) sfx('gfwhoosh');
    return { first: first || last, last };
  }

  /**
   * A fresh grid drops in. Every symbol is let go from just above the frame, a column at a time from the left and, within a column, the
   * lowest first, so the column piles up from the bottom, a landing at a time.
   */
  function dropIn(snap) {
    let last = 0;
    for (let c = 0; c < M.COLS; c++) {
      let colLand = 0;
      for (let r = M.ROWS - 1; r >= 0; r--) {
        const i = c * M.ROWS + r;
        const el = makeSym(snap.cells[i], snap.mult[i]);
        setPos(el, c, r);
        cellsLayer.append(el);
        cellEls[i] = el;
        const below = M.ROWS - 1 - r; // how many symbols of this column are let go before this one
        const land = fall(el, r + 1.2, calm() ? 0 : (c * COL_MS + below * PILE_MS) * speed());
        arrive(land, i, snap.cells[i]);
        colLand = Math.max(colLand, land);
      }
      landSound(colLand, c);
      last = Math.max(last, colLand);
    }
    return last + SETTLE_MS * speed();
  }

  /** The thud of a column that has landed. */
  let lolliesHeard = 0;
  function landSound(at, col) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!dead) sfx('gfdrop', col);
    }, at);
    timers.add(timer);
  }
  /** The chime and the shine of a lollipop or a bomb, at the moment it lands. */
  function arrive(at, index, kind) {
    if (kind !== M.LOLLY && kind !== M.BOMB) return;
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (dead) return;
      if (kind === M.LOLLY) sfx('gflolly', lolliesHeard++);
      else sfx('gfbombland');
      cellEls[index]?.classList.add('landed');
    }, at);
    timers.add(timer);
  }

  /**
   * After a burst: each column that has gaps falls as one, the symbols above the gaps and new ones from above the frame, the columns a
   * moment apart from the left. `after` is the grid that results.
   */
  function refill(after, burst) {
    const gone = new Set(burst);
    let last = 0;
    let n = 0; // columns with gaps so far
    for (let c = 0; c < M.COLS; c++) {
      const base = c * M.ROWS;
      const kept = [];
      for (let r = M.ROWS - 1; r >= 0; r--) if (cellEls[base + r] && !gone.has(base + r)) kept.push({ el: cellEls[base + r], from: r });
      const fresh = M.ROWS - kept.length;
      if (fresh === 0) continue;
      const delay = calm() ? 0 : n++ * REFILL_COL_MS * speed();
      let colLand = 0;
      const next = new Array(M.ROWS).fill(null);
      kept.forEach((k, m) => {
        const to = M.ROWS - 1 - m;
        next[to] = k.el;
        if (to !== k.from) {
          setPos(k.el, c, to);
          colLand = Math.max(colLand, fall(k.el, to - k.from, delay));
        }
      });
      for (let r = 0; r < fresh; r++) {
        const el = makeSym(after.cells[base + r], after.mult[base + r]);
        setPos(el, c, r);
        cellsLayer.append(el);
        next[r] = el;
        const land = fall(el, fresh, delay);
        colLand = Math.max(colLand, land);
      }
      for (let r = 0; r < M.ROWS; r++) cellEls[base + r] = next[r];
      for (let r = 0; r < fresh; r++) arrive(colLand, base + r, after.cells[base + r]);
      landSound(colLand, c);
      last = Math.max(last, colLand);
    }
    return last + SETTLE_MS * speed();
  }

  /** Puts a grid on screen with no motion (the first screen). */
  function showGrid(snap) {
    cellsLayer.replaceChildren();
    for (let i = 0; i < M.CELLS; i++) {
      const el = makeSym(snap.cells[i], snap.mult[i]);
      setPos(el, Math.floor(i / M.ROWS), i % M.ROWS);
      cellsLayer.append(el);
      cellEls[i] = el;
    }
  }

  // ------------------------------------------------------------------------------------------
  // the win line, the log and the banner
  // ------------------------------------------------------------------------------------------
  /**
   * The line under the grid for one cascade step, as in the reference clip: the count, the sweet's own picture and what it pays
   * ("9× [strawberry] pays ₿1.00"). The picture's alt text is the sweet's name, so a screen reader hears the same sentence as before.
   * On a phone the log beside the grid is hidden, so this line is where a win is itemized.
   */
  function winLine(step) {
    itemLine(step.wins, step.wins.length === 1 ? 'pays' : 'pay', units(step.stepWin));
  }
  function itemLine(items, verb, amount) {
    const parts = [];
    items.forEach((w, n) => {
      if (n) parts.push(' and ');
      const img = symImg(w.symbol, '26px');
      img.alt = M.LABELS[w.symbol];
      img.className = 'gdf-line-sym';
      parts.push(`${w.count}× `, img);
    });
    parts.push(` ${verb} ${fmt(amount)}`);
    line.replaceChildren(...parts);
  }
  function addLog(win) {
    const row = h('div', { class: 'gdf-log-row' }, h('b', { text: String(win.count) }), symImg(win.symbol, '34px'), h('span', { text: fmt(units(win.pay)) }));
    // the newest win goes on top of the pile at the foot of the list, and falls to it from the list's top edge
    log.prepend(row);
    trimLog(row);
    row.style.setProperty('--drop', `${-(row.offsetTop + row.offsetHeight + 8)}px`);
  }
  // the pile never stands taller than the list: the oldest win, at the foot, makes room (also when the list gets shorter,
  // as it does when the options come back after the free spins). It drops out through the floor, and the rows above it
  // fall the one place it leaves, so the pile moves like sweets and does not jump. `fresh` is a row just put on top,
  // which is still to fall from the list's top edge and lands in its own place.
  function trimLog(fresh = null) {
    const rows = [...log.children].filter((el) => !el.classList.contains('out'));
    if (rows.length < 2) return;
    const room = log.clientHeight - 12, each = rows[0].offsetHeight + 4;
    if (each <= 4 || room <= 0) return;
    const over = [];
    while (rows.length > 1 && rows.length * each - 4 > room) over.push(rows.pop());
    if (!over.length) return;
    if (calm()) { over.forEach((row) => row.remove()); return; }
    const fall = `${log.clientHeight + 8}px`;
    const feet = over.map((row) => log.clientHeight - row.offsetTop - row.offsetHeight);
    over.forEach((row, i) => {
      row.style.setProperty('--fall', fall);
      row.style.bottom = `${feet[i]}px`;
      row.classList.add('out');
      setTimeout(() => row.remove(), 240);
    });
    const by = over.length * each;
    rows.forEach((row) => {
      if (row === fresh) return;
      // a row that is still falling from an earlier trim carries on from where it is
      const parts = getComputedStyle(row).translate.split(' ');
      const from = (parts.length > 1 ? parseFloat(parts[1]) || 0 : 0) - by;
      row.getAnimations().forEach((an) => { if (an.id === 'gdf-log-fall') an.cancel(); });
      row.animate([{ translate: `0 ${from}px` }, { translate: '0 0' }], { duration: 200, easing: 'cubic-bezier(0.5, 0, 1, 0.75)' }).id = 'gdf-log-fall';
    });
  }
  function clearLog() {
    // the pile drops out through the floor of the list
    // (each row is lifted out of the list's flow where it stands, so a win that comes while they fall lands on the floor, not on them)
    const fall = `${log.clientHeight + 8}px`;
    const rows = [...log.children].filter((el) => !el.classList.contains('out'));
    const feet = rows.map((row) => log.clientHeight - row.offsetTop - row.offsetHeight);
    rows.forEach((row, i) => {
      row.style.setProperty('--fall', fall);
      row.style.bottom = `${feet[i]}px`;
      row.classList.add('out');
      setTimeout(() => row.remove(), 240);
    });
  }
  function floatText(text, x, y, cls = '') {
    const el = h('div', { class: 'gdf-float ' + cls, text });
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    floatLayer.append(el);
    const anim = el.animate(
      calm()
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [
            { transform: 'translate(-50%, -50%) scale(0.5)', opacity: 0, easing: 'ease-out' },
            { transform: 'translate(-50%, -66%) scale(1.1)', opacity: 1, offset: 0.08 },
            { transform: 'translate(-50%, -80%) scale(1)', opacity: 1, offset: 0.15, easing: 'cubic-bezier(0.1, 0.6, 0.3, 1)' },
            { transform: 'translate(-50%, -170%) scale(1)', opacity: 1, offset: 0.72 },
            { transform: 'translate(-50%, -180%) scale(1)', opacity: 0 },
          ],
      // the reference clip: the amount pops in as the winners burst, climbs about half a cell while slowing, and fades about a second later
      { duration: 1050, fill: 'forwards' },
    );
    anim.onfinish = () => el.remove();
  }
  function showBanner(on) {
    stage.classList.toggle('winning', on);
    if (!on) {
      bannerMult.textContent = '';
      bannerWin.classList.remove('multiplied');
    }
  }

  // ------------------------------------------------------------------------------------------
  // one spin's show
  // ------------------------------------------------------------------------------------------
  /** Acts out a spin record from the math. Returns the units it paid. */
  async function showSpin(rec, { first = false } = {}) {
    lolliesHeard = 0;
    clearLog();
    showBanner(false);
    // each fresh column starts as the old one clears, so the fresh grid follows the old one across (as in the reference clip)
    const out = fallOut();
    await pause(calm() ? 60 : out.first / speed() + 20);
    const landed = dropIn(rec.start);
    await pause(landed / speed() + 20);

    let cascade = 0; // hundredths of the bet
    for (let n = 0; n < rec.steps.length; n++) {
      const step = rec.steps[n];
      // with the time a landing takes to settle and the pause after it, a win lights about 0.34 s after the grid lands (the reference
      // clip at 30 fps: 0.33 s after a refill, 0.40 s after a fresh grid; tools/playtest/gumdropfalls.cjs --motion measures it)
      await pause(150);
      cascade += step.stepWin;
      showBanner(true);
      countUp(bannerAmount, units(cascade), 480 * speed());
      sfx('gfwin', n);
      const winners = step.burst.map((i) => cellEls[i]).filter(Boolean);
      for (const el of winners) el.classList.add('win');
      for (const win of step.wins) addLog(win);
      winLine(step);
      await pause(620);
      // the burst, and each win's amount over the middle of that symbol's cells (it stays while the new sweets fall in)
      sfx('gfpop', n);
      for (const win of step.wins) {
        let sx = 0;
        let sy = 0;
        let k = 0;
        for (const i of step.burst) {
          if (rec.gridBefore[n][i] !== win.symbol) continue;
          sx += Math.floor(i / M.ROWS) + 0.5;
          sy += (i % M.ROWS) + 0.5;
          k++;
        }
        floatText(fmt(units(win.pay)), Math.max(12, Math.min(88, (sx / k / M.COLS) * 100)), Math.max(20, (sy / k / M.ROWS) * 100));
      }
      for (const i of step.burst) {
        const el = cellEls[i];
        if (!el) continue;
        const p = cellCentre(i);
        fx.pop(p.x, p.y, p.size);
        const anim = el.animate(calm() ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'scale(1.12)', opacity: 1, filter: 'brightness(1.9) saturate(0.5)' }, { transform: 'scale(1.42)', opacity: 0, filter: 'brightness(2.6) saturate(0.2)' }], { duration: 240 * speed(), easing: 'ease-out', fill: 'forwards' });
        anim.onfinish = () => el.remove();
      }
      await pause(330);
      const filled = refill(step.after, step.burst);
      await pause(filled / speed() + 10);
    }

    // bombs: each bursts in turn and sends its multiplier to the banner, which then multiplies the cascade win. The reference clip,
    // a frame at a time: the bomb goes off and its number grows in place for about 0.25 s, flies to the win bar in about 0.4 s, waits
    // there about 0.5 s, and the amount and the multiplier then slide into each other before the product pops in their place.
    let paid = cascade;
    if (rec.multiplier > 1) {
      await pause(320);
      let sum = 0;
      for (let i = 0; i < M.CELLS; i++) {
        const el = cellEls[i];
        if (!el || Number(el.dataset.kind) !== M.BOMB) continue;
        const value = Number(el.querySelector('.gdf-mult').textContent.replace('×', ''));
        el.classList.add('boom');
        const p = cellCentre(i);
        sfx('gfbomb', Math.min(6, Math.floor(Math.log2(value))));
        fx.boom(p.x, p.y, p.size);
        await flyMultiplier(el, bannerMult);
        sum += value;
        bannerMult.textContent = `× ${sum}`;
        bannerWin.classList.remove('bump');
        void bannerWin.offsetWidth;
        bannerWin.classList.add('bump');
        sfx('gfmult', 0);
        await pause(240);
      }
      await pause(250);
      paid = cascade * rec.multiplier;
      await mergeBanner();
      bannerAmount.dataset.v = String(units(paid));
      bannerAmount.textContent = fmt(units(paid));
      bannerMult.textContent = '';
      bannerWin.classList.add('multiplied');
      sfx('gfmult', 1);
      const b = bannerAmount.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      fx.sparkle(b.left - s.left + b.width / 2, b.top - s.top + b.height / 2, 26, b.width * 0.7);
      line.textContent = `${fmt(units(cascade))} × ${rec.multiplier} = ${fmt(units(paid))}`;
      await pause(560);
    }

    // lollipops: four or more pay, and start the free spins on a paid spin
    if (rec.scatter > 0) {
      await pause(200);
      for (let i = 0; i < M.CELLS; i++) if (cellEls[i] && Number(cellEls[i].dataset.kind) === M.LOLLY) cellEls[i].classList.add('win', 'lolly-win');
      sfx('gfscatter');
      itemLine([{ count: rec.lollies, symbol: M.LOLLY }], 'pay', units(rec.scatter));
      paid += rec.scatter;
      await pause(900);
    }
    return units(paid);
  }

  /**
   * A bomb's multiplier grows in place as the bomb goes off, then flies straight to the banner, where a "×" waits for it. It is
   * drawn on the stage, not in its cell, so a number that has grown past its cell is not cut off at the grid's edge.
   */
  async function flyMultiplier(bombEl, target) {
    const label = bombEl.querySelector('.gdf-mult');
    if (calm() || !label) {
      await pause(260);
      return;
    }
    const from = label.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(label).fontSize);
    const ghost = h('div', { class: 'gdf-fly', text: label.textContent });
    ghost.style.fontSize = `${size}px`;
    ghost.style.left = `${from.left - s.left + from.width / 2}px`;
    ghost.style.top = `${from.top - s.top + from.height / 2}px`;
    stage.append(ghost);
    label.style.visibility = 'hidden';
    // grown, it is about as wide as its cell (the reference clip: 1.7 times its size at rest); a long number grows less
    const GROWN = Math.max(1.25, Math.min(1.7, (1.05 * bombEl.getBoundingClientRect().width) / from.width));
    const grow = ghost.animate([{ transform: 'translate(-50%, -50%) scale(1)' }, { transform: `translate(-50%, -50%) scale(${GROWN})` }], { duration: 205 * speed(), easing: 'cubic-bezier(0.3, 0, 0.6, 1)', fill: 'forwards' });
    await grow.finished.catch(() => {});
    if (dead) {
      ghost.remove();
      throw new Gone();
    }
    // the "×" is in the banner before the number arrives, and marks where the number lands
    if (!target.textContent) target.textContent = '×';
    const to = target.getBoundingClientRect();
    const dx = to.right - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const end = (1.3 * parseFloat(getComputedStyle(target).fontSize)) / size;
    sfx('gffly');
    const anim = ghost.animate(
      [
        { transform: `translate(-50%, -50%) scale(${GROWN})` },
        { transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.6}px)) scale(${GROWN * 0.94})`, offset: 0.6 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${end})` },
      ],
      { duration: 390 * speed(), easing: 'cubic-bezier(0.42, 0, 0.58, 1)', fill: 'forwards' },
    );
    await anim.finished.catch(() => {});
    ghost.remove();
    if (dead) throw new Gone();
  }

  /** The banner's amount and its multiplier slide into each other (the reference clip: about a quarter of a second), before the product takes their place. */
  async function mergeBanner() {
    if (calm()) return;
    const a = bannerAmount.getBoundingClientRect();
    const m = bannerMult.getBoundingClientRect();
    if (!a.width || !m.width) return;
    const mid = (a.left + m.right) / 2;
    const opts = { duration: 250 * speed(), easing: 'cubic-bezier(0.5, 0, 0.9, 0.7)' };
    const one = bannerAmount.animate([{ transform: 'none' }, { transform: `translateX(${mid - (a.left + a.width / 2)}px) scaleX(0.7)` }], opts);
    bannerMult.animate([{ transform: 'none' }, { transform: `translateX(${mid - (m.left + m.width / 2)}px) scaleX(0.7)` }], opts);
    await one.finished.catch(() => {});
    if (dead) throw new Gone();
  }

  // ------------------------------------------------------------------------------------------
  // overlays: the win screen, the start and the end of the free spins, the extra spins
  // ------------------------------------------------------------------------------------------
  function openOverlay(cls, child) {
    overlay.className = 'gdf-overlay ' + cls;
    overlay.replaceChildren(child);
    overlay.hidden = false;
    // the extra-spins card is a quick note over the live game, so the game behind it is only lightly dimmed
    stage.classList.add(cls === 'extra' ? 'soft' : 'dimmed');
  }
  async function closeOverlay() {
    overlay.classList.add('out');
    stage.classList.remove('dimmed', 'soft');
    await pause(calm() ? 10 : 240);
    overlay.hidden = true;
    overlay.classList.remove('out');
    overlay.replaceChildren();
  }
  async function card(kids, { hold = 2600, cls = '' } = {}) {
    openOverlay(cls, h('div', { class: 'gdf-card', role: 'status' }, kids));
    await skippable(hold);
    await closeOverlay();
  }

  /** The win screen: a candy plaque opens with the amount counting up while coins fountain, a word that names its size grows above it and three stars pop in. */
  async function bigWin(amount, { title = null, sub = null, meterFrom = null } = {}) {
    const mult = amount / bet();
    const word = title ?? (TIERS.find(([m]) => mult >= m) ?? TIERS[TIERS.length - 1])[1];
    const value = h('strong', { class: 'gdf-big-amount', text: fmt(0) });
    const stars = [0, 1, 2].map((i) => h('img', { class: 'gdf-big-star s' + i, src: `${DIR}/sym/goldstar-192.webp`, srcset: `${DIR}/sym/goldstar-96.webp 96w, ${DIR}/sym/goldstar-192.webp 192w, ${DIR}/sym/goldstar-288.webp 288w`, sizes: '(max-width: 600px) 15vw, 96px', alt: '' }));
    // the word in candy colors (the letters are decoration: the word itself is the label)
    const plaque = h('div', { class: 'gdf-plaque' }, value);
    const wordEl = h('div', { class: 'gdf-big-word', role: 'img', 'aria-label': word }, [...word].map((ch, i) => (ch === ' ' ? h('span', { class: 'gdf-big-gap', 'aria-hidden': 'true' }) : h('span', { class: 'gdf-big-letter c' + (i % 6), 'aria-hidden': 'true', 'data-ch': ch, style: `--i:${i}`, text: ch }))));
    openOverlay('big', h('div', { class: 'gdf-big', role: 'status' }, h('div', { class: 'gdf-big-glow' }), h('div', { class: 'gdf-big-stars' }, stars), wordEl, plaque, sub ? h('div', { class: 'gdf-big-sub', text: sub }) : null));
    // the plaque opens in the middle of the block and slides down to its place as the word grows above it (the reference clip)
    const big = overlay.firstElementChild;
    plaque.style.setProperty('--lift', `${Math.round(big.offsetHeight / 2 - (plaque.offsetTop + plaque.offsetHeight / 2))}px`);
    // Turbo shortens the win screen with everything else (0.55 of the count, the star beats and the hold); reduced motion keeps its own short count and its full reading time
    const pace = calm() ? 1 : speed();
    duckMusicFor(4200 * pace);
    // the fanfare carries the stars' notes (a note of its own would be dropped while the fanfare plays)
    sfx('gfbig', { tier: mult >= 100 ? 3 : mult >= 50 ? 2 : mult >= 25 ? 1 : 0, pace });
    const ms = calm() ? 200 : Math.min(4200, 1500 + Math.log10(Math.max(10, mult)) * 900) * pace;
    let skipped = false;
    const s = stage.getBoundingClientRect();
    const fountain = calm() ? null : fx.coins(s.width / 2, s.height * 0.96, ms + 900 * pace, mult >= 50 ? 1.6 : 1);
    // the stars follow the word: the middle one, then the left and the right, a tenth of a second apart (the reference clip)
    // (js/audio.js's gfbig times its three notes to the same beats)
    [1, 0, 2].forEach((which, n) => {
      const t = setTimeout(() => {
        timers.delete(t);
        if (dead || overlay.hidden) return;
        stars[which].classList.add('in');
      }, (500 + n * 95) * pace);
      timers.add(t);
    });
    // the count: it can be cut short with a press, which shows the full amount at once
    const t0 = performance.now();
    await new Promise((resolve, reject) => {
      const step = () => {
        if (dead) return reject(new Gone());
        const k = skipped ? 1 : Math.min(1, (performance.now() - t0) / ms);
        const now = Math.round(amount * (1 - (1 - k) ** 2.2));
        value.textContent = fmt(now);
        // the meter under the grid counts in step with the plaque, as the reference's does
        if (meterFrom !== null) winEl.textContent = fmt(meterFrom + now);
        if (k < 1) requestAnimationFrame(step);
        else {
          skip = null;
          resolve();
        }
      };
      skip = () => {
        skipped = true;
      };
      requestAnimationFrame(step);
    });
    value.textContent = fmt(amount);
    if (meterFrom !== null) {
      winEl.textContent = fmt(meterFrom + amount);
      winEl.dataset.v = String(meterFrom + amount);
    }
    stars.forEach((star) => star.classList.add('in'));
    value.classList.add('done');
    sfx('gfmult', 1);
    await skippable(2000 * pace);
    fountain?.stop();
    await closeOverlay();
  }

  /**
   * The balance does not cover the stake. The status line says what the spin costs, what is left and which bet fits, and the minus
   * button is pointed out for a moment. (It used to be a toast that said only "Lower it".)
   */
  function shortOfStake(cost) {
    const have = store.getState().balance;
    let fit = -1;
    for (let i = 0; i < BETS.length; i++) if (M.costOf(BETS[i], { ante }) <= have) fit = i;
    const way = fit >= 0 ? `Lower the bet to ${fmt(M.costOf(BETS[fit], { ante }))}${fit > 0 ? ' or less' : ''}.` : ante && BETS[0] <= have ? `Switch the ante bet off to spin at ${fmt(BETS[0])}.` : 'Add tokens in the lobby to play on.';
    line.textContent = `A spin costs ${fmt(cost)} and you have ${fmt(have)}. ${way}`;
    const hint = fit >= 0 ? lowerBtn : ante && BETS[0] <= have ? anteBtn : null;
    if (!hint) return;
    hint.classList.remove('nudge');
    void hint.offsetWidth; // so a second press starts the nudge again
    hint.classList.add('nudge');
    const t = setTimeout(() => { hint.classList.remove('nudge'); timers.delete(t); }, 1500);
    timers.add(t);
  }

  // ------------------------------------------------------------------------------------------
  // a round
  // ------------------------------------------------------------------------------------------
  /** Plays one round: the paid spin and any free spins. Resolves { spun, bet, total, feature } for the Auto run. */
  async function playRound({ auto = false, buy: bought = false } = {}) {
    if (busy || dead) return { spun: false };
    if (!ctx.ensurePlayable()) return { spun: false };
    const base = bet();
    const cost = M.costOf(base, { ante, buy: bought });
    const before = store.getState().balance;
    if (!store.placeBet(cost)) {
      if (bought) toast(`Buying the free spins costs ${fmt(cost)}. Lower the bet or add tokens.`);
      else shortOfStake(cost);
      return { spun: false };
    }
    open = true;
    busy = true;
    controls.busy(true);
    paint();
    const round = M.playRound(randInt, { ante: ante && !bought, buy: bought }, true, model);
    // the grid before each cascade, so the show can tell which burst cells belong to which symbol
    for (const rec of [round.first, ...round.free]) {
      rec.gridBefore = [];
      let cells = rec.start.cells;
      for (const step of rec.steps) {
        rec.gridBefore.push(cells);
        cells = step.after.cells;
      }
    }
    const total = units(round.win);
    owed = total;
    let shown = 0;
    winLabel.textContent = 'WIN';
    countUp(winEl, 0, 150);
    line.textContent = bought ? 'Four lollipops are on their way…' : 'Good luck!';
    try {
      const firstPaid = await showSpin(round.first, { first: true });
      shown = Math.min(total, firstPaid);
      if (firstPaid >= base * BIG_WIN && !round.triggered) await bigWin(shown, { meterFrom: 0 });
      else countUp(winEl, shown, 500 * speed());

      if (round.triggered) {
        await pause(350);
        sfx('gftrigger');
        duckMusicFor(2600);
        await card([h('div', { class: 'gdf-card-kicker', text: `${round.first.lollies} LOLLIPOPS` }), h('div', { class: 'gdf-card-num', text: String(M.FREE_SPINS) }), h('div', { class: 'gdf-card-title', text: 'FREE SPINS' }), h('div', { class: 'gdf-card-note', text: 'Candy bombs multiply each spin’s cascade win' })], { hold: 3200, cls: 'intro' });
        inFree = true;
        setTrack('candyfree');
        stage.classList.add('free');
        options.hidden = true;
        spinsBox.hidden = false;
        spinsLeftEl.textContent = String(M.FREE_SPINS);
        winLabel.textContent = 'TOTAL WIN';
        tipEl.textContent = TIPS.free[0];
        for (const rec of round.free) {
          spinsLeftEl.textContent = String(rec.left - rec.added);
          spinsLeftEl.classList.remove('tick');
          void spinsLeftEl.offsetWidth;
          spinsLeftEl.classList.add('tick');
          const spinPaid = await showSpin(rec);
          const paidNow = units(rec.total) - shown; // after the 10,000x cap, if it applies
          const before = shown;
          shown = units(rec.total);
          if (paidNow >= base * BIG_WIN) await bigWin(paidNow, { meterFrom: before });
          else {
            countUp(winEl, shown, 500 * speed());
            if (spinPaid > 0) await pause(380);
          }
          if (rec.added) {
            // the reference clip: the grid rests 0.6 s, then the card comes up and the lollipops turn twice on their sticks while it
            // shows; the next grid falls about half a second after the card has gone
            await pause(400);
            for (const el of cellEls) if (el && Number(el.dataset.kind) === M.LOLLY) el.classList.add('lolly-flip');
            sfx('gfretrigger');
            spinsLeftEl.textContent = String(rec.left);
            await card([h('div', { class: 'gdf-card-num', text: `+${rec.added}` }), h('div', { class: 'gdf-card-title', text: 'FREE SPINS' })], { hold: 1680, cls: 'extra' });
          }
          if (rec.capped) break;
          // the rest before the next free spin: the reference clip holds a grid that paid nothing for about 0.86 s after its last landing,
          // and a grid that paid for about 0.82 s after its last refill lands
          await pause(rec.added ? 470 : spinPaid > 0 ? 260 : 670);
        }
        // the end of the free spins: the round's total
        showBanner(false);
        await pause(300);
        sfx('gftotal');
        const capped = round.win >= M.MAX_WIN;
        await bigWin(total, { title: capped ? 'TOP PRIZE!' : total >= base * BIG_WIN ? null : 'FREE SPINS OVER', sub: `in ${round.free.length} free spin${round.free.length === 1 ? '' : 's'}${capped ? ' · the round’s limit of 10,000× the bet' : ''}` });
      }
    } catch (e) {
      if (!(e instanceof Gone)) throw e;
      return { spun: true, bet: cost, total, feature: round.triggered }; // the screen was left: unmount has paid what was owed
    }

    // the round's close
    owed = 0;
    open = false; // controls.finish below counts the round
    if (total > 0) store.payout(total);
    countUp(winEl, total, 300);
    if (inFree) {
      inFree = false;
      setTrack('candy');
      stage.classList.remove('free');
      options.hidden = false;
      spinsBox.hidden = true;
      tipEl.textContent = TIPS.base[0];
    }
    showBanner(false);
    if (total === 0) {
      line.textContent = 'No win this spin.';
      sfx('lose');
    } else if (isQuietWin(total, cost)) line.textContent = quietLine(total, cost);
    else line.textContent = `Paid ${fmt(total)}${round.triggered ? ` from ${round.free.length} free spins` : ''}.`;
    controls.finish({ auto });
    // a test can set window.__gdfRounds = [] to record each round's stake and pay; off by default
    if (Array.isArray(window.__gdfRounds)) window.__gdfRounds.push({ cost, total, triggered: round.triggered, freeSpins: round.free.length, before, after: store.getState().balance });
    busy = false;
    controls.busy(false);
    paint();
    return { spun: true, bet: cost, total, feature: round.triggered };
  }

  function spin({ auto = false } = {}) {
    if (!loaded) return { spun: false }; // Space before the sweets have arrived
    return playRound({ auto });
  }

  async function buy() {
    if (busy || controls.isAuto() || ante || !loaded) return;
    const cost = M.costOf(bet(), { buy: true });
    const lollies = () => h('div', { class: 'gdf-buy-lollies', 'aria-hidden': 'true' }, [0, 1, 2, 3].map((i) => h('span', { class: 'gdf-buy-lolly', style: `--i: ${i}` }, symImg(M.LOLLY, '72px'))));
    const head = () => h('p', { class: 'gdf-buy-head' }, h('strong', { text: String(M.FREE_SPINS) }), ' free spins');
    // The balance does not cover this bet's free spins: the card says so before anything is bought, and offers the highest bet whose
    // free spins it does cover. It only sets the bet; buying is still the player's next press. (It used to offer the purchase and then
    // fail with a toast.)
    const have = store.getState().balance;
    if (have < cost) {
      let fit = -1;
      for (let i = 0; i < BETS.length; i++) if (M.costOf(BETS[i], { buy: true }) <= have) fit = i;
      const least = M.costOf(BETS[0], { buy: true });
      const choice = await modal({
        title: 'Buy the free spins',
        className: 'gdf-modal',
        body: h(
          'div',
          { class: 'gdf-buy-body short' },
          lollies(),
          head(),
          h('p', { class: 'gdf-buy-cost' }, h('strong', { text: fmt(cost) }), h('span', { text: `You have ${fmt(have)}` })),
          h('p', {
            class: 'gdf-buy-how',
            text: fit >= 0 ? `That is 100 times your bet of ${fmt(bet())}. At a bet of ${fmt(BETS[fit])} the free spins cost ${fmt(M.costOf(BETS[fit], { buy: true }))}.` : `That is 100 times your bet of ${fmt(bet())}. At the lowest bet the free spins cost ${fmt(least)}.`,
          }),
        ),
        actions: fit >= 0 ? [{ label: `Set bet to ${fmt(BETS[fit])}`, value: 'lower', primary: true }, { label: 'Close', value: false, subtle: true }] : [{ label: 'Close', value: false, primary: true }],
      });
      if (choice === 'lower' && !dead && !busy && !controls.isAuto()) {
        betIdx = fit;
        sfx('click');
        paint();
        line.textContent = `Bet set to ${fmt(bet())}: the free spins now cost ${fmt(M.costOf(bet(), { buy: true }))}.`;
      }
      return;
    }
    // the site's dialog (focus trap, Escape, focus back on the Buy button) dressed as one of the game's candy cards: css/gumdropfalls.css, ".gdf-modal"
    const ok = await modal({
      title: 'Buy the free spins',
      className: 'gdf-modal',
      body: h(
        'div',
        { class: 'gdf-buy-body' },
        lollies(),
        head(),
        h('p', { class: 'gdf-buy-cost' }, h('strong', { text: fmt(cost) }), h('span', { text: `100 times your bet of ${fmt(bet())}` })),
        h('p', { class: 'gdf-buy-how', text: `The next spin lands four lollipops and starts the ${M.FREE_SPINS} free spins.` }),
        h('p', { class: 'honest', text: `It is the same game at a higher price: on average a bought round pays back about ₿${pct} of every ₿100 it costs, ${boost ? 'but' : 'and'} most rounds pay back less than they cost.` }),
      ),
      actions: [{ label: `Buy for ${fmt(cost)}`, value: true, primary: true }, { label: 'Cancel', value: false, subtle: true }],
    });
    if (ok && !dead) playRound({ buy: true });
  }

  // ------------------------------------------------------------------------------------------
  // the paytable
  // ------------------------------------------------------------------------------------------
  function showPaytable() {
    const money = (hundredths) => fmt(units(hundredths));
    // the table carries its roles itself: on a phone its rows are laid out as two lines (name over the three pays, css/gumdropfalls.css),
    // and a table whose display is changed can lose them
    const rows = M.SYMBOLS.map((_, s) => h('tr', { role: 'row' }, h('td', { role: 'cell' }, symImg(s, '44px')), h('td', { role: 'rowheader', text: M.LABELS[s] }), ...model.pays[s].map((p) => h('td', { role: 'cell', text: money(p) }))));
    modal({
      title: `${title} paytable`,
      className: 'wide gdf-modal', // the same candy card as the Buy dialog (css/gumdropfalls.css)
      body: h(
        'div',
        { class: 'paytable gdf-paytable' },
        h('table', { role: 'table' }, h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, h('th', { role: 'columnheader' }), h('th', { role: 'columnheader', text: 'Symbol' }), ...M.TIER_LABELS.map((t) => h('th', { role: 'columnheader', text: t })))), h('tbody', { role: 'rowgroup' }, rows)),
        // the words sit in their own column beside the table in a wide window (css/gumdropfalls.css, .gdf-pt-notes)
        h(
          'div',
          { class: 'gdf-pt-notes' },
          h('p', { class: 'muted', text: `Amounts are for your bet of ${fmt(bet())}. A symbol pays when 8 or more of it are anywhere on the grid. Paying symbols burst, the ones above fall, new ones drop in, and the grid pays again until nothing new pays.` }),
          h('p', { class: 'muted gdf-pt-special' }, symImg(M.LOLLY, '44px'), h('span', { text: `Lollipops never burst. 4, 5 or 6 in view when a spin’s cascade ends pay ${money(model.lollyPays[4])}, ${money(model.lollyPays[5])} or ${money(model.lollyPays[6])}, and on a paid spin they start ${M.FREE_SPINS} free spins. In the free spins, 3 or more add ${M.EXTRA_SPINS} spins.` })),
          h('p', { class: 'muted gdf-pt-special' }, symImg(M.BOMB, '44px'), h('span', { text: `Candy bombs land only in the free spins, each with a multiplier from ${M.BOMB_VALUES[0]}× to ${M.BOMB_VALUES[M.BOMB_VALUES.length - 1].toLocaleString('en-US')}×. When a free spin’s cascade ends, the bombs in view add up and multiply that spin’s cascade win. A spin with no win leaves them unused.` })),
          h('p', { class: 'muted', text: `Ante bet: the spin costs 1.25 times the bet and the free spins come twice as often; wins are still counted on the bet. Buy free spins: for 100 times the bet, the next spin lands four lollipops. A round pays at most 10,000 times the bet.` }),
          boost ? h('p', { class: 'muted', text: 'This is the player-favored version of Gumdrop Falls: the same grid and rules, with every line of the paytable about 6% higher.' }) : null,
          h('p', { class: 'honest', text: `Long-run return is about ${pct}% on the spin, the ante bet and the bought free spins alike: on average the machine ${average} wagered. Most of what it pays comes in rare big rounds, so any one session swings far from that${boost ? ', and most sessions end behind' : ''}.` }),
        ),
      ),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const offSpace = onSpace(() => (skip ? skip() : controls.press()));

  /** Pays what a running show still owes (the player left, or closed the page, before it ended). */
  // A losing round is closed too: its stake is already taken, so it must count as a round (owed is 0, so nothing is paid).
  const settle = () => {
    if (!open) return;
    const amount = owed;
    owed = 0;
    open = false;
    if (amount > 0) store.payout(amount);
    store.finishRound({ fast: store.turboOn(), auto: controls.isAuto() });
  };
  // a page brought back from the back/forward cache after that would finish the show and pay it again, so it is loaded fresh
  let stale = false;
  const onHide = (e) => {
    stale ||= open;
    settle();
    if (e.persisted && stale) store.freeze(); // the show still running on a restored page must not pay again before the reload lands
  };
  const onShow = (e) => {
    if (e.persisted && stale) location.reload();
  };
  window.addEventListener('pagehide', onHide);
  window.addEventListener('pageshow', onShow);

  // the first screen: a grid with no win on it
  {
    let rec;
    do rec = M.playSpin(randInt, 'base', true, model);
    while (rec.steps.length || rec.lollies >= 3);
    showGrid(rec.start);
  }

  // ------------------------------------------------------------------------------------------
  // the loading moment
  // ------------------------------------------------------------------------------------------
  // On a slow connection the sweets' pictures used to pop in one by one over several seconds, with SPIN already live. The grid now
  // waits out of sight until every sweet's picture (all eleven, at the size this screen draws them), the frame and the logo have
  // decoded, behind a candy bar that fills as they arrive; SPIN, Space and Buy wait with it. A picture that fails counts as arrived,
  // and after 8 seconds the grid shows whatever has come, so a lost picture never locks the game. On a fast connection the wait is a
  // fraction of a second and the bar is never seen (it fades in after 0.35 s).
  {
    const loadBar = h('i');
    const loader = h('div', { class: 'gdf-loader', role: 'status' }, h('span', { text: 'Unwrapping the sweets…' }), h('div', { class: 'gdf-loader-bar', 'aria-hidden': 'true' }, loadBar));
    frame.append(loader);
    stage.classList.add('loading');
    const pics = [...M.NAMES.map((_, kind) => symImg(kind)), logoImg, Object.assign(new Image(), { src: `${DIR}/frame-1560.webp` })];
    let got = 0;
    const reveal = () => {
      if (loaded || dead) return;
      loaded = true;
      clearTimeout(giveUp);
      timers.delete(giveUp);
      loader.remove();
      stage.classList.remove('loading');
      stage.classList.add('revealed');
      controls.refresh();
      paint();
    };
    const giveUp = setTimeout(reveal, 8000);
    timers.add(giveUp);
    const arrived = (im) =>
      Promise.resolve()
        .then(() => im.decode())
        .catch(() => {})
        .then(() => {
          got++;
          loadBar.style.width = `${Math.round((got / pics.length) * 100)}%`;
        });
    Promise.all(pics.map(arrived)).then(reveal);
  }
  paint();

  root.append(
    h(
      'section',
      { class: 'game gumdropfalls' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { class: 'sr', text: title }), h('span', { class: 'muted small gdf-head-note', text: `${boost ? 'Player-favored cascade slot' : 'Cascade slot'} · ${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      stage,
      h('p', { class: 'hint', text: 'Space to spin. Eight or more of a kind pay anywhere, wins burst and the grid refills, and four lollipops start ten free spins with multiplier bombs. The return is about ' + pct + '% on average; most of it comes in rare big rounds.' }),
    ),
  );

  return {
    unmount() {
      dead = true;
      settle();
      skip?.();
      for (const t of timers) clearTimeout(t);
      timers.clear();
      clearInterval(tipTimer);
      autoWatch.disconnect();
    logWatch.disconnect();
      controls.destroy();
      unsubBalance();
      fx.destroy();
      offSpace();
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('pageshow', onShow);
    },
  };
}
