// Gem Rush math: the 10-line grid from slots-math.js with Gem Rush's own reel strips and paytable,
// plus the Star Free Spins trigger (see freespins-math.js). No DOM in here.
// Return and feature odds are checked with tools/simulate-slots.mjs.
import { SYMBOLS, WILD, SCATTER, LINES, PAYLINES, makeStripFrom, evaluate as evaluateWith } from './slots-math.js';

export { SYMBOLS, WILD, SCATTER, LINES, PAYLINES };

// Multiplier of the per-line bet for 3 / 4 / 5 of a kind.
export const PAYTABLE = {
  cherry:  { 3: 3, 4: 12, 5: 40 },
  lemon:   { 3: 3, 4: 12, 5: 40 },
  grape:   { 3: 5, 4: 20, 5: 60 },
  bell:    { 3: 9, 4: 30, 5: 100 },
  bar:     { 3: 15, 4: 48, 5: 160 },
  seven:   { 3: 23, 4: 100, 5: 400 },
  diamond: { 3: 40, 4: 160, 5: 800 },
  crown:   { 3: 60, 4: 300, 5: 1600 },
};

// Stars pay anywhere as a multiple of the TOTAL bet, and 3 or more also start Free Spins.
export const SCATTER_PAY = { 3: 2, 4: 10, 5: 50 };

// Stars per reel. Few enough that 3+ stars (the Free Spins trigger) lands about once in 95 spins.
const STARS = [1, 2, 1, 2, 1];
const BASE = { cherry: 7, lemon: 7, grape: 6, bell: 5, bar: 4, seven: 3, diamond: 2, crown: 2 };
const counts = (stars) => ({ ...BASE, cherry: BASE.cherry + (2 - stars), star: stars }); // every strip keeps 38 stops

export const STRIPS = [11, 23, 37, 41, 59].map((seed, r) => makeStripFrom(counts(STARS[r]), seed));
export const STRIP_LENGTH = STRIPS[0].length;

/** stops: 5 strip indexes -> grid[reel][row] of symbol names (3 consecutive symbols per reel). */
export function gridAt(stops) {
  return stops.map((stop, r) => {
    const s = STRIPS[r];
    const n = s.length;
    return [s[stop % n], s[(stop + 1) % n], s[(stop + 2) % n]];
  });
}

export const evaluate = (grid, totalBet) => evaluateWith(grid, totalBet, { paytable: PAYTABLE, scatterPay: SCATTER_PAY });

export const starCells = (grid) => {
  const cells = [];
  grid.forEach((col, reel) => col.forEach((s, row) => { if (s === SCATTER) cells.push([reel, row]); }));
  return cells;
};
export const starCount = (grid) => starCells(grid).length;
