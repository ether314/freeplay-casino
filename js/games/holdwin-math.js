// "Vault Rush" math (pure, no DOM): a 5x3 line slot with bonus coins that can trigger a
// Hold & Win respin feature. Shared by the game and tools/simulate-holdwin.mjs.
import { evaluate } from './slots-math.js';

export { evaluate };
export const COIN = 'coin';
const SYMBOLS = ['cherry', 'lemon', 'grape', 'bell', 'bar', 'seven', 'diamond', 'crown', 'coin'];
const COUNTS = { cherry: 6, lemon: 6, grape: 5, bell: 4, bar: 4, seven: 3, diamond: 2, crown: 2, coin: 6 };

export const TRIGGER = 6; // coins on screen that start Hold & Win
export const CELLS = 15; // 5 reels x 3 rows
export const START_RESPINS = 3;
export const RESPIN_PER_10000 = 900; // chance a still-empty cell lands a coin on each respin
export const GRAND = 257;
/** The boost multiplies every coin and the grand prize by this (js/games/vault3d.js uses it for the boosted machine). */
export const BOOST_SCALE = 1.0314; // x total bet for filling all 15 cells (before a variant's scale)

// Coin values as a multiple of the TOTAL bet (round amounts, so a ₿5 bet shows ₿2.50, ₿5, ₿10 ...); w = weight.
export const COIN_TABLE = [
  { mult: 0.5, w: 300 },
  { mult: 1, w: 280 },
  { mult: 2, w: 200 },
  { mult: 3, w: 100 },
  { mult: 5, w: 60 },
  { mult: 10, w: 30 },
  { mult: 20, w: 20, jackpot: 'MINI' },
  { mult: 50, w: 8, jackpot: 'MINOR' },
  { mult: 150, w: 2, jackpot: 'MAJOR' },
];
const TOTAL_W = COIN_TABLE.reduce((a, c) => a + c.w, 0);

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
export const STRIPS = [101, 113, 127, 131, 149].map(makeStrip);
export const STRIP_LENGTH = STRIPS[0].length;

export function gridAt(stops) {
  return stops.map((stop, r) => {
    const s = STRIPS[r];
    const n = s.length;
    return [s[stop % n], s[(stop + 1) % n], s[(stop + 2) % n]];
  });
}

/** Cell index (row * 5 + reel) of every coin on the grid. */
export function coinCells(grid) {
  const out = [];
  for (let row = 0; row < 3; row++) for (let reel = 0; reel < 5; reel++) if (grid[reel][row] === COIN) out.push(row * 5 + reel);
  return out;
}

/** rand(n) must return a uniform integer in [0, n). */
export function pickCoin(rand, scale = 1) {
  let r = rand(TOTAL_W);
  for (const c of COIN_TABLE) {
    if ((r -= c.w) < 0) return { mult: c.mult * scale, jackpot: c.jackpot || null };
  }
  return { mult: COIN_TABLE[0].mult * scale, jackpot: null };
}

/**
 * Play the whole Hold & Win feature up front so the UI can animate it step by step.
 * startCells: array(15) of null | coin. Returns { steps, cells, totalMult, grand }.
 */
export function runBonus(startCells, rand, scale = 1) {
  const cells = startCells.slice();
  let respins = START_RESPINS;
  let filled = cells.filter(Boolean).length;
  const steps = [];
  while (respins > 0 && filled < CELLS) {
    respins--;
    const landed = [];
    for (let i = 0; i < CELLS; i++) {
      if (!cells[i] && rand(10000) < RESPIN_PER_10000) {
        cells[i] = pickCoin(rand, scale);
        landed.push(i);
      }
    }
    if (landed.length) respins = START_RESPINS;
    filled += landed.length;
    steps.push({ landed, respins });
  }
  const grand = filled === CELLS;
  const totalMult = cells.reduce((a, c) => a + (c ? c.mult : 0), 0) + (grand ? GRAND * scale : 0);
  return { steps, cells, totalMult, grand };
}
