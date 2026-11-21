// Gem Swap: match three gems in a row or column. Pure rules, no DOM, so tools/check-swap.mjs can test them in Node.
// Boards are flat arrays of length ROWS * COLS, indexed row * COLS + col. Each cell holds a gem kind 0 to KINDS - 1.
export const ROWS = 6;
export const COLS = 6;
export const KINDS = 5;

export const at = (r, c) => r * COLS + c;
export const rowOf = (i) => Math.floor(i / COLS);
export const colOf = (i) => i % COLS;

/** A board with no ready-made matches: each new gem avoids completing a run of three. `rand(n)` gives an int in [0, n). */
export function makeBoard(rand) {
  const b = new Array(ROWS * COLS).fill(-1);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = at(r, c);
      let k;
      do {
        k = rand(KINDS);
      } while ((c >= 2 && b[i - 1] === k && b[i - 2] === k) || (r >= 2 && b[i - COLS] === k && b[i - 2 * COLS] === k));
      b[i] = k;
    }
  return b;
}

/** Every cell that sits in a run of three or more, across or down. Returns a sorted array of cell indices. */
export function findMatches(b) {
  const hit = new Set();
  for (let r = 0; r < ROWS; r++) {
    let run = 1;
    for (let c = 1; c <= COLS; c++) {
      const same = c < COLS && b[at(r, c)] >= 0 && b[at(r, c)] === b[at(r, c - 1)];
      if (same) run++;
      else {
        if (run >= 3) for (let k = c - run; k < c; k++) hit.add(at(r, k));
        run = 1;
      }
    }
  }
  for (let c = 0; c < COLS; c++) {
    let run = 1;
    for (let r = 1; r <= ROWS; r++) {
      const same = r < ROWS && b[at(r, c)] >= 0 && b[at(r, c)] === b[at(r - 1, c)];
      if (same) run++;
      else {
        if (run >= 3) for (let k = r - run; k < r; k++) hit.add(at(k, c));
        run = 1;
      }
    }
  }
  return [...hit].sort((x, y) => x - y);
}

export const adjacent = (a, b) => (rowOf(a) === rowOf(b) && Math.abs(colOf(a) - colOf(b)) === 1) || (colOf(a) === colOf(b) && Math.abs(rowOf(a) - rowOf(b)) === 1);

export function swapped(b, a, c) {
  const n = b.slice();
  n[a] = b[c];
  n[c] = b[a];
  return n;
}

/** A swap is legal only if it is between neighbours and it makes at least one match. */
export const isValidSwap = (b, a, c) => adjacent(a, c) && findMatches(swapped(b, a, c)).length > 0;

/** Every legal swap, as [a, c] pairs with a < c. */
export function validSwaps(b) {
  const out = [];
  for (let i = 0; i < ROWS * COLS; i++)
    for (const j of [i + 1, i + COLS]) {
      if (j >= ROWS * COLS || (j === i + 1 && colOf(j) === 0)) continue;
      if (isValidSwap(b, i, j)) out.push([i, j]);
    }
  return out;
}

/** Removes the given cells, lets the gems above fall, and fills the top of each column with new random gems. */
export function clearAndFall(b, cells, rand) {
  const gone = new Set(cells);
  const n = new Array(ROWS * COLS).fill(-1);
  for (let c = 0; c < COLS; c++) {
    const kept = [];
    for (let r = ROWS - 1; r >= 0; r--) if (!gone.has(at(r, c))) kept.push(b[at(r, c)]);
    for (let r = ROWS - 1, k = 0; r >= 0; r--, k++) n[at(r, c)] = k < kept.length ? kept[k] : rand(KINDS);
  }
  return n;
}

/**
 * Clears every match, drops and refills, and repeats until the board is quiet. Returns the final board and the steps. Each step
 * is one clear: `cells` (the gems that went), `cascade` (counting from 1; scoring multiplies by it), and `after` (the board
 * once the gems have fallen and been refilled). The table replays these exact boards, so what is shown is what was computed.
 */
export function resolve(b, rand) {
  let board = b;
  const steps = [];
  let cascade = 0;
  for (;;) {
    const cells = findMatches(board);
    if (cells.length === 0) break;
    cascade++;
    board = clearAndFall(board, cells, rand);
    steps.push({ cells, cascade, after: board });
  }
  return { board, steps };
}

/** Points for one clear: ten per gem, multiplied by how far down the cascade it is. */
export const pointsFor = (cells, cascade) => cells.length * 10 * cascade;
