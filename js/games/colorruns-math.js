// Color Runs: seven gems in a row, each one of three colors, every gem drawn on its own. A run is a block of neighbouring gems of one color, so the
// number of runs is one more than the number of places where the color changes. Fewer runs pay more: one run is the whole row in one color.
// The pay is a multiple of the stake (stake back inside it). The return is the exact average over all 3^7 = 2,187 equally likely rows
// (tools/simulate-colorruns.mjs). Pure functions only, so the simulator runs the same code as the game.
export const COLORS = 3;
export const LENGTH = 7;
export const ROWS = COLORS ** LENGTH;

/** Pay (a multiple of the stake) by number of runs, index 1 to 7 (index 0 unused). One run is 3 rows in 2,187 (1 in 729). */
export const PAYS = [0, 180.64, 10, 3, 0.8, 0.3, 0.1, 0];
/** The Boost: one run pays 224.38 (the other pays are unchanged), for a 102.0000% return. */
export const BOOST_PAYS = [0, 224.38, 10, 3, 0.8, 0.3, 0.1, 0];

/** The number of runs in a row (an array of color indexes). */
export function runs(row) {
  let n = 1;
  for (let i = 1; i < row.length; i++) if (row[i] !== row[i - 1]) n++;
  return n;
}

/** The runs as [start, end] index pairs, for drawing. */
export function runSpans(row) {
  const spans = [];
  let start = 0;
  for (let i = 1; i <= row.length; i++) {
    if (i === row.length || row[i] !== row[i - 1]) { spans.push([start, i - 1]); start = i; }
  }
  return spans;
}

/** Units returned for a stake in units (whole ₿) and a row. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, row, pays = PAYS) => Math.round(stake * pays[runs(row)]);

/** The row with number n (0 .. 3^7 - 1) as seven color indexes. */
export function rowFromNumber(n) {
  const a = [];
  for (let i = 0; i < LENGTH; i++) { a.push(n % COLORS); n = Math.floor(n / COLORS); }
  return a;
}
