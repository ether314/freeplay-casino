// Tower Moves: four disks of different sizes sit on three pegs, each disk placed on its own on a random peg (3^4 = 81 equally likely arrangements; on each peg
// the disks are stacked with the biggest at the bottom, so every arrangement is a legal position). The game then solves the puzzle the shortest way: move one disk at a time to
// the top of another peg, never putting a bigger disk on a smaller one, until all four are stacked on the right-hand peg. The fewest moves needed, 0 to 15, pays
// by band: a tower that is already built (0 moves, 1 arrangement) is the rarest and pays most. The pay is a multiple of the stake (stake back inside it).
// Arrangements by fewest moves 0..15: 1, 2, 2, 4, 2, 4, 4, 8, 2, 4, 4, 8, 4, 8, 8, 16 (each is 2 to the power of the number of 1 bits in the move count).
// Exact over all 81 arrangements (tools/simulate-towermoves.mjs). Pure functions only, so the simulator runs the same code as the game.
export const DISKS = 4;
export const PEGS = 3;
export const GOAL = 2;
export const STATES = 81;

/** The five pay bands by fewest moves: 0, 1 to 3, 4 to 7, 8 to 11, 12 to 15. Arrangements in each: 1, 8, 18, 18, 36. */
export const BAND_LABELS = ['0 moves (already built)', '1 to 3 moves', '4 to 7 moves', '8 to 11 moves', '12 to 15 moves'];
export const COUNTS = [1, 8, 18, 18, 36];
/** Pay (a multiple of the stake) by band. 96.0000%: 25.16 + 8 x 0.5 + 18 x 0.3 + 18 x 0.4 + 36 x 1 = 77.76 = 0.96 x 81. */
export const PAYS = [25.16, 0.5, 0.3, 0.4, 1];
/** The Boost: an already built tower pays 30.02, for a 102.0000% return (4.86 more on the one arrangement). */
export const BOOST_PAYS = [30.02, 0.5, 0.3, 0.4, 1];
/** The Wild table: the same 96% return, but 1 to 7 moves (26 arrangements in 81) pay nothing and the money moves to the other bands. */
export const WILD_PAYS = [14.76, 0, 0, 0.5, 1.5];
/** The Boost's Wild table: the same +4.86 on an already built tower, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [19.62, 0, 0, 0.5, 1.5];

/** The fewest moves, found by the recursion on the biggest disk: `state[i]` is the peg of disk i (0 the smallest) and the target is peg `to`. If the biggest disk
 * is already on the target peg, only the smaller disks matter; otherwise the smaller disks must first all get onto the third peg, then the biggest disk moves, then
 * the 2^(n-1) - 1 moves of a whole tower from the third peg onto it. */
export function distance(state, to = GOAL, n = state.length) {
  if (n === 0) return 0;
  const big = n - 1;
  if (state[big] === to) return distance(state, to, n - 1);
  const via = 3 - state[big] - to; // the third peg: the pegs 0 + 1 + 2 add to 3
  return distance(state, via, n - 1) + 1 + (2 ** (n - 1) - 1);
}

/** The moves of a shortest solution, each { disk, from, to }, found by the same recursion. */
export function solve(state) {
  const cur = state.slice();
  const moves = [];
  const move = (disk, to) => { moves.push({ disk, from: cur[disk], to }); cur[disk] = to; };
  const tower = (n, from, to) => { // n smallest disks all on `from`, moved onto `to`
    if (n === 0) return;
    tower(n - 1, from, 3 - from - to);
    move(n - 1, to);
    tower(n - 1, 3 - from - to, to);
  };
  const go = (n, to) => {
    if (n === 0) return;
    const big = n - 1;
    if (cur[big] === to) { go(n - 1, to); return; }
    const via = 3 - cur[big] - to;
    go(n - 1, via);
    move(big, to);
    tower(n - 1, via, to);
  };
  go(state.length, GOAL);
  return moves;
}

/** The pay band of a move count: 0, 1 to 3, 4 to 7, 8 to 11, 12 to 15. */
export const bandOf = (moves) => (moves === 0 ? 0 : moves <= 3 ? 1 : moves <= 7 ? 2 : moves <= 11 ? 3 : 4);

/** Units returned for a stake in units (whole ₿) and an arrangement. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, state, pays = PAYS) => Math.round(stake * pays[bandOf(distance(state))]);

/** Every arrangement of the four disks on the three pegs, as arrays of pegs (disk 0 first). */
export function* allStates() {
  for (let n = 0; n < STATES; n++) yield [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9) % 3, Math.floor(n / 27) % 3];
}
