// Symmetry Grid: a 3x3 grid of cells, each light or dark and drawn on its own (all 2^9 = 512 patterns equally likely). The game tests the pattern against six moves of the
// square: a quarter turn, a half turn, a left-right mirror, an up-down mirror and the two diagonal mirrors. The set of moves that leave the pattern looking the same decides
// the pay, as a multiple of the stake (stake back inside it): most patterns have no symmetry and pay little, one mirror line pays a little more, and the rare fully
// symmetric patterns pay most. Exact over all 512 patterns (tools/simulate-symmetrygrid.mjs). Pure functions only, so the simulator runs the same code as the game.
export const N = 3;
export const CELLS = 9;
export const OUTCOMES = 512;

/** The six moves, each mapping a (row, column) cell to the cell its contents move to. */
export const MOVES = [
  { id: 'turn90', label: 'Quarter turn', map: (r, c) => [c, N - 1 - r] },
  { id: 'turn180', label: 'Half turn', map: (r, c) => [N - 1 - r, N - 1 - c] },
  { id: 'mirrorlr', label: 'Mirror left-right', map: (r, c) => [r, N - 1 - c] },
  { id: 'mirrorud', label: 'Mirror up-down', map: (r, c) => [N - 1 - r, c] },
  { id: 'diag', label: 'Mirror on the main diagonal', map: (r, c) => [c, r] },
  { id: 'anti', label: 'Mirror on the other diagonal', map: (r, c) => [N - 1 - c, N - 1 - r] },
];

/** The six bands, in order. */
export const BAND_LABELS = ['No symmetry', 'One mirror line', 'Half turn only', 'Two diagonal mirrors', 'Two straight mirrors', 'All eight'];
/** Pay (a multiple of the stake) by band. Return 96.0000%. */
export const PAYS = [0.2, 1, 3, 6, 6, 15.24];
/** The Boost: all eight symmetries pay 19.08x instead of 15.24x, for a 102% return. */
export const BOOST_PAYS = [0.2, 1, 3, 6, 6, 19.08];
/** The Wild table (the player's choice, 2026-12-09): the same 96.0000% return with the money moved to the symmetric patterns. No symmetry pays nothing (more than half of the deals); one mirror line pays 0.5x, a half turn 5x, two diagonals or two straight mirrors 12x and all eight 20.44x. */
export const WILD_PAYS = [0, 0.5, 5, 12, 12, 20.44];
/** The Boost's Wild table: the same 102.0000% return, all eight pay 24.28x. */
export const BOOST_WILD_PAYS = [0, 0.5, 5, 12, 12, 24.28];

/** The ids of the moves that leave a grid (nine values, row by row) looking the same. */
export function symmetries(grid) {
  return MOVES.filter((m) => {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const [a, b] = m.map(r, c);
      if (grid[r * N + c] !== grid[a * N + b]) return false;
    }
    return true;
  }).map((m) => m.id);
}

/** The band (0..5) of a grid, from the set of moves that leave it unchanged. */
export function bandOf(grid) {
  const s = symmetries(grid);
  const has = (id) => s.includes(id);
  if (s.length === 0) return 0;
  if (has('turn90')) return 5; // a quarter turn forces every mirror and the half turn on a 3x3 grid
  if (s.length === 1) return has('turn180') ? 2 : 1;
  if (has('turn180') && has('diag') && has('anti')) return 3;
  if (has('turn180') && has('mirrorlr') && has('mirrorud')) return 4;
  return -1; // not reachable on a 3x3 grid: the simulator checks that no pattern lands here
}

/** Units returned for a stake in units (whole ₿) and a grid. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, grid, pays = PAYS) => Math.round(stake * pays[bandOf(grid)]);

/** Every pattern of nine cells, each as an array of nine values 0 (light) or 1 (dark). */
export function* allOutcomes() {
  for (let n = 0; n < OUTCOMES; n++) yield Array.from({ length: CELLS }, (_, i) => (n >> i) & 1);
}
