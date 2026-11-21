// Pure slot math, shared by the browser game and tools/simulate-slots.mjs (no DOM in here).
// 5 reels x 3 rows, 10 fixed paylines, wild + scatter. Pays left to right.

export const SYMBOLS = ['cherry', 'lemon', 'grape', 'bell', 'bar', 'seven', 'diamond', 'star', 'crown'];
export const WILD = 'crown';
export const SCATTER = 'star';
export const LINES = 10;

// Row index (0 = top) hit on each of the 5 reels, per payline.
export const PAYLINES = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [0, 1, 0, 1, 0],
];

// Multiplier of the per-line bet for 3 / 4 / 5 of a kind.
export const PAYTABLE = {
  cherry:  { 3: 5, 4: 15, 5: 50 },
  lemon:   { 3: 5, 4: 15, 5: 50 },
  grape:   { 3: 8, 4: 25, 5: 75 },
  bell:    { 3: 12, 4: 38, 5: 125 },
  bar:     { 3: 20, 4: 60, 5: 200 },
  seven:   { 3: 30, 4: 125, 5: 500 },
  diamond: { 3: 50, 4: 200, 5: 1000 },
  crown:   { 3: 75, 4: 375, 5: 2000 },
};

// Scatter pays anywhere on the grid, as a multiple of the TOTAL bet.
export const SCATTER_PAY = { 3: 3, 4: 15, 5: 75 };

const COUNTS = { cherry: 7, lemon: 7, grape: 6, bell: 5, bar: 4, seven: 3, diamond: 2, star: 2, crown: 2 };

function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/** A shuffled reel strip with the given symbol counts. Deterministic for a seed, so the browser and the simulator agree. */
export function makeStripFrom(counts, seed) {
  const strip = [];
  for (const sym of SYMBOLS) for (let i = 0; i < (counts[sym] || 0); i++) strip.push(sym);
  const rnd = lcg(seed);
  for (let i = strip.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [strip[i], strip[j]] = [strip[j], strip[i]];
  }
  return strip;
}
const makeStrip = (seed) => makeStripFrom(COUNTS, seed);

// Fixed, deterministic reel strips (same in the browser and in the simulator).
export const STRIPS = [11, 23, 37, 41, 59].map(makeStrip);
export const STRIP_LENGTH = STRIPS[0].length;

/** stops: 5 strip indexes -> grid[reel][row] of symbol names (3 consecutive symbols per reel). */
export function gridAt(stops) {
  return stops.map((stop, r) => {
    const s = STRIPS[r];
    const n = s.length;
    return [s[stop % n], s[(stop + 1) % n], s[(stop + 2) % n]];
  });
}

/**
 * Evaluate a grid. Returns { total, wins: [{ type, symbol, count, amount, line?, cells }] }.
 * opts.paytable / opts.scatterPay let another machine reuse this evaluator with its own numbers
 * (the defaults are Vault Rush's, which share this file).
 */
export function evaluate(grid, totalBet, opts = {}) {
  const paytable = opts.paytable || PAYTABLE;
  const scatterPay = opts.scatterPay || SCATTER_PAY;
  const lineBet = totalBet / LINES;
  const wins = [];
  let total = 0;

  PAYLINES.forEach((rows, li) => {
    const syms = rows.map((row, reel) => grid[reel][row]);

    let wildCount = 0;
    while (wildCount < 5 && syms[wildCount] === WILD) wildCount++;
    const wildPay = paytable[WILD][wildCount] || 0;

    const target = syms.find((s) => s !== WILD);
    let count = 0;
    let symPay = 0;
    if (target && target !== SCATTER) {
      while (count < 5 && (syms[count] === target || syms[count] === WILD)) count++;
      symPay = paytable[target]?.[count] || 0; // symbols with no paytable entry (e.g. bonus coins) pay nothing
    }

    if (!wildPay && !symPay) return;
    const useWild = wildPay >= symPay;
    const symbol = useWild ? WILD : target;
    const n = useWild ? wildCount : count;
    const amount = (useWild ? wildPay : symPay) * lineBet;
    wins.push({
      type: 'line',
      line: li,
      symbol,
      count: n,
      amount,
      cells: rows.slice(0, n).map((row, reel) => [reel, row]),
    });
    total += amount;
  });

  const scatterCells = [];
  grid.forEach((col, reel) => col.forEach((s, row) => { if (s === SCATTER) scatterCells.push([reel, row]); }));
  if (scatterCells.length >= 3) {
    const amount = (scatterPay[Math.min(5, scatterCells.length)] || 0) * totalBet;
    wins.push({ type: 'scatter', symbol: SCATTER, count: scatterCells.length, amount, cells: scatterCells });
    total += amount;
  }

  return { total, wins };
}
