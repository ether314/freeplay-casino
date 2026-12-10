// Slide Puzzle: five numbered tiles and a blank on a board of two rows and three columns. A move slides a tile next to the blank into the blank. The puzzle is solved when the
// tiles read 1 2 3 on the top row and 4 5 on the bottom row, with the blank in the last place. Half of the 720 ways to place the six pieces can be solved, and the game deals
// one of those 360 solvable arrangements at random (all equally likely), then solves it the shortest way, showing every slide. The fewest moves, 0 to 21, pay by band: a
// nearly solved board (0 to 3 moves) and a very hard one (20 or 21 moves) are the rarest and pay most. The pay is a multiple of the stake (stake back inside it).
// Arrangements by fewest moves 0..21: 1, 2, 3, 5, 6, 7, 10, 12, 12, 16, 23, 25, 28, 39, 44, 40, 29, 21, 18, 12, 6, 1. Exact over all 360 arrangements
// (tools/simulate-slidepuzzle.mjs). Pure functions only, so the simulator runs the same code as the game.
export const COLS = 3;
export const CELLS = 6;
export const POSITIONS = 360;
export const MAX_MOVES = 21;

/** The six pay bands by fewest moves: 0 to 3, 4 to 7, 8 to 11, 12 to 15, 16 to 19, 20 to 21. Arrangements in each: 11, 35, 76, 151, 80, 7. */
export const BAND_LABELS = ['0 to 3 moves', '4 to 7 moves', '8 to 11 moves', '12 to 15 moves', '16 to 19 moves', '20 or 21 moves'];
export const COUNTS = [11, 35, 76, 151, 80, 7];
/** Pay (a multiple of the stake) by band. 96.0000%: 11 x 2.3 + 35 x 0.6 + 76 x 0.4 + 151 x 0.5 + 80 x 1 + 7 x 16.2 = 345.6 = 0.96 x 360. */
export const PAYS = [2.3, 0.6, 0.4, 0.5, 1, 16.2];
/** The Boost: the two ends pay 2.45 and 19.05, for a 102.0000% return (11 x 0.15 + 7 x 2.85 = 21.6 more). */
export const BOOST_PAYS = [2.45, 0.6, 0.4, 0.5, 1, 19.05];
/** The Wild table: the same 96% return, but 8 to 15 moves (227 arrangements in 360) pay nothing and the money moves to the other bands. */
export const WILD_PAYS = [2, 0.5, 0, 0, 1, 32.3];
/** The Boost's Wild table: the same +0.15 and +2.85, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [2.15, 0.5, 0, 0, 1, 35.15];

export const GOAL = [1, 2, 3, 4, 5, 0];
const key = (s) => s.join('');
// the squares next to each square: 0 1 2 on the top row, 3 4 5 on the bottom row
const NEXT = [[1, 3], [0, 2, 4], [1, 5], [0, 4], [1, 3, 5], [2, 4]];

/** The board after sliding the tile on square `from` into the blank (a new array). */
export function slide(board, from) {
  const z = board.indexOf(0);
  const t = board.slice();
  t[z] = t[from];
  t[from] = 0;
  return t;
}

// every solvable arrangement's fewest moves, by a breadth-first search outward from the solved board (a slide undoes itself, so the search can run backwards)
const DIST = new Map([[key(GOAL), 0]]);
const STATES = [GOAL];
{
  let frontier = [GOAL];
  while (frontier.length) {
    const next = [];
    for (const s of frontier) for (const j of NEXT[s.indexOf(0)]) {
      const t = slide(s, j);
      if (!DIST.has(key(t))) { DIST.set(key(t), DIST.get(key(s)) + 1); next.push(t); STATES.push(t); }
    }
    frontier = next;
  }
}

/** All 360 solvable arrangements (each an array of six, 0 for the blank), found by the search. */
export const allStates = () => STATES.map((s) => s.slice());

/** The fewest moves that solve a board (undefined for an unsolvable one). */
export const movesFor = (board) => DIST.get(key(board));

/** A shortest sequence of slides, each the square whose tile moves into the blank. */
export function solve(board) {
  const out = [];
  let s = board.slice();
  while (movesFor(s) > 0) {
    for (const j of NEXT[s.indexOf(0)]) {
      const t = slide(s, j);
      if (movesFor(t) === movesFor(s) - 1) { out.push(j); s = t; break; }
    }
  }
  return out;
}

/** The pay band of a move count: 0 to 3, 4 to 7, 8 to 11, 12 to 15, 16 to 19, 20 to 21. */
export const bandOf = (moves) => Math.min(5, Math.floor(moves / 4));

/** Units returned for a stake in units (whole ₿) and a board. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, board, pays = PAYS) => Math.round(stake * pays[bandOf(movesFor(board))]);
