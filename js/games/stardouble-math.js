// Star Double: three reels, one payline, 20-stop strips. The star is wild (it stands in for any symbol), and a winning line
// that contains a star pays double. Three stars pay the top prize (not doubled again). A blank breaks the line.
// Pure functions only, so tools/simulate-stardouble.mjs can enumerate all 8,000 reel stops.
export const STRIP = ['star', 'seven', ...Array(2).fill('bar'), ...Array(3).fill('bell'), ...Array(4).fill('cherry'), ...Array(9).fill(null)];
export const STOPS = STRIP.length; // 20

// Profit multiple for three of a kind by symbol, and for three stars. A line with a star pays double.
export const PAY = { seven: 173, bar: 35, bell: 17, cherry: 9, star: 345 };
export const DOUBLE = 2;

/** Profit multiple for a line of three symbols (null = blank). */
export function profitFor(row, pay = PAY) {
  if (row.includes(null)) return 0;
  const hasStar = row.includes('star');
  const set = [...new Set(row.filter((s) => s !== 'star'))];
  let base = 0;
  if (set.length === 0) return pay.star;
  if (set.length === 1) base = pay[set[0]];
  if (base === 0) return 0;
  return hasStar ? base * DOUBLE : base;
}

/** Units returned for a stake and a line. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, row, pay = PAY) => {
  const p = profitFor(row, pay);
  return p === 0 ? 0 : Math.round(stake * (p + 1));
};
