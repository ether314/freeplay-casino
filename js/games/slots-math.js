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
// High volatility: most of the return sits in the rare 4- and 5-of-a-kind and wild prizes; cherry and lemon no longer pay on 3.
// Exact return to player: 99.0000%, checked by enumerating every reel stop (see the commit that set it).
export const PAYTABLE = {
  cherry:  { 3: 0, 4: 20, 5: 87 },
  lemon:   { 3: 0, 4: 20, 5: 87 },
  grape:   { 3: 2, 4: 36, 5: 154 },
  bell:    { 3: 3, 4: 67, 5: 348 },
  bar:     { 3: 5, 4: 133, 5: 697 },
  seven:   { 3: 8, 4: 215, 5: 1537 },
  diamond: { 3: 12, 4: 389, 5: 3075 },
  crown:   { 3: 25, 4: 871, 5: 25718 },
};

// Boosted variant: every payout scaled by 1.02 / 0.99, so the exact return is 102% (player-favoured).
// Crown five-of-a-kind is solved after rounding to the cent. See tools/simulate-slots-exact.mjs.
export const BOOST_PAYTABLE = {
  cherry:  { 3: 0, 4: 20.61, 5: 89.64 },
  lemon:   { 3: 0, 4: 20.61, 5: 89.64 },
  grape:   { 3: 2.06, 4: 37.09, 5: 158.67 },
  bell:    { 3: 3.09, 4: 69.03, 5: 358.55 },
  bar:     { 3: 5.15, 4: 137.03, 5: 718.12 },
  seven:   { 3: 8.24, 4: 221.52, 5: 1583.58 },
  diamond: { 3: 12.36, 4: 400.79, 5: 3168.18 },
  crown:   { 3: 25.76, 4: 897.39, 5: 26550.79 },
};
export const BOOST_SCATTER_PAY = { 3: 2.06, 4: 12.36, 5: 61.82 };

// Scatter pays anywhere on the grid, as a multiple of the TOTAL bet.
export const SCATTER_PAY = { 3: 2, 4: 12, 5: 60 };

const COUNTS = { cherry: 7, lemon: 7, grape: 6, bell: 5, bar: 4, seven: 3, diamond: 2, star: 2, crown: 2 };

function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function makeStrip(seed) {
  const strip = [];
  for (const sym of SYMBOLS) for (let i = 0; i < COUNTS[sym]; i++) strip.push(sym);
  const rnd = lcg(seed);
  for (let i = strip.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [strip[i], strip[j]] = [strip[j], strip[i]];
  }
  return strip;
}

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

/** Evaluate a grid. Returns { total, wins: [{ type, symbol, count, amount, line?, cells }] } */
export function evaluate(grid, totalBet, pay = PAYTABLE, scatterPay = SCATTER_PAY) {
  const lineBet = totalBet / LINES;
  const wins = [];
  let total = 0;

  PAYLINES.forEach((rows, li) => {
    const syms = rows.map((row, reel) => grid[reel][row]);

    let wildCount = 0;
    while (wildCount < 5 && syms[wildCount] === WILD) wildCount++;
    const wildPay = pay[WILD][wildCount] || 0;

    const target = syms.find((s) => s !== WILD);
    let count = 0;
    let symPay = 0;
    if (target && target !== SCATTER) {
      while (count < 5 && (syms[count] === target || syms[count] === WILD)) count++;
      symPay = pay[target]?.[count] || 0; // symbols with no paytable entry (e.g. bonus coins) pay nothing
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
    const amount = scatterPay[Math.min(5, scatterCells.length)] * totalBet;
    wins.push({ type: 'scatter', symbol: SCATTER, count: scatterCells.length, amount, cells: scatterCells });
    total += amount;
  }

  return { total, wins };
}
