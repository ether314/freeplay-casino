// Switch Grid: a 4 by 4 grid of lights, each on or off. Pressing a light toggles it and the lights directly above, below, left and right of it. The grid is
// scrambled the way real puzzles are made: start with every light off and press a random set of the 16 lights (each of the 65,536 sets equally likely). That gives
// 4,096 different boards, each equally likely (every solvable board comes from exactly 16 press sets). Every such board can be cleared again by pressing some
// lights, and the game plays the shortest way. The fewest presses, 0 to 7, decides the pay, as a multiple of the stake (stake back inside it). Boards by fewest
// presses 0..7: 1, 16, 120, 560, 1387, 1440, 540, 32 (out of 4,096). Exact over all 65,536 press sets (tools/simulate-switchgrid.mjs). Pure functions only.
export const SIZE = 4;
export const CELLS = SIZE * SIZE;
export const PRESS_SETS = 1 << CELLS; // 65,536
export const BOARDS = 4096;

/** Pay (a multiple of the stake) by fewest presses 0..7. An already dark board (0 presses) is 1 board in 4,096. */
export const PAYS = [176.06, 40, 5, 1, 0.3, 0.25, 1, 20];
/** The Boost: an already dark board pays 421.82, for a 102% return. */
export const BOOST_PAYS = [421.82, 40, 5, 1, 0.3, 0.25, 1, 20];
/** The Wild table: the same 96% return, but 4 and 5 presses (2,827 boards in 4,096) pay nothing and the money moves to the rest.
 * 1 x 382.16 + 16 x 50 + 120 x 7 + 560 x 1.5 + 540 x 0.5 + 32 x 25 = 3,932.16 = 0.96 x 4,096, exact (tools/simulate-switchgrid.mjs). */
export const WILD_PAYS = [382.16, 50, 7, 1.5, 0, 0, 0.5, 25];
/** The Boost's Wild table: the same +245.76 on a dark board as the Calm Boost, so 627.92 for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [627.92, 50, 7, 1.5, 0, 0, 0.5, 25];

/** The lights toggled by pressing cell i (itself and its neighbors above, below, left and right), as a bit mask over the 16 cells. */
export const EFFECT = Array.from({ length: CELLS }, (_, i) => {
  const r = i >> 2, c = i & 3;
  let m = 1 << i;
  if (r > 0) m |= 1 << (i - SIZE);
  if (r < SIZE - 1) m |= 1 << (i + SIZE);
  if (c > 0) m |= 1 << (i - 1);
  if (c < SIZE - 1) m |= 1 << (i + 1);
  return m;
});

const popcount = (x) => { let n = 0; while (x) { x &= x - 1; n++; } return n; };

/** The board (bit i set = light i is on) produced by pressing the cells in `presses` (a bit mask) on a dark grid. */
export function boardAfter(presses) {
  let b = 0;
  for (let i = 0; i < CELLS; i++) if (presses >> i & 1) b ^= EFFECT[i];
  return b;
}

let SOLVE = null;
/** For every solvable board: the press set with the fewest presses (smallest mask on a tie). Built once, from all 65,536 press sets. */
function table() {
  if (SOLVE) return SOLVE;
  SOLVE = new Map();
  for (let p = 0; p < PRESS_SETS; p++) {
    const b = boardAfter(p);
    const n = popcount(p);
    const cur = SOLVE.get(b);
    if (!cur || n < cur.count) SOLVE.set(b, { mask: p, count: n });
  }
  return SOLVE;
}

/** The shortest solution of a board: { mask, count, cells } (cells in ascending order), or null for an unsolvable board. */
export function solve(board) {
  const s = table().get(board);
  if (!s) return null;
  const cells = [];
  for (let i = 0; i < CELLS; i++) if (s.mask >> i & 1) cells.push(i);
  return { mask: s.mask, count: s.count, cells };
}

/** Units returned for a stake in units (whole ₿) and a dealt press set. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, presses, pays = PAYS) => Math.round(stake * pays[solve(boardAfter(presses)).count]);
