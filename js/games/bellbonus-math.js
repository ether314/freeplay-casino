// Bell Bonus: three reels, one payline, the same 20-stop strips as Triple Seven. Three of a kind pays by symbol (sevens,
// bars, cherries) and a lone cherry on the first reel pays. Three bells pay nothing, but they trigger one free spin on the
// same reels; the free spin pays as normal and cannot trigger another. Pure functions only, so tools/simulate-bellbonus.mjs
// checks every reel stop.
export const STRIP = ['seven', ...Array(2).fill('bar'), ...Array(3).fill('bell'), ...Array(4).fill('cherry'), ...Array(10).fill(null)];
export const STOPS = STRIP.length; // 20

export const PAY = { seven: 200, bar: 25, cherry: 10, firstCherry: 3.26 }; // profit multiples; the stake comes back too
// The boost: a lone first-reel cherry pays 3.57 to 1 instead of 3.26 (the closest two-decimal pay to 102%; tools/simulate-bellbonus.mjs).
export const BOOST_FIRST_CHERRY = 3.57;
export const BOOST_PAY = { ...PAY, firstCherry: BOOST_FIRST_CHERRY };

/** Profit multiple for a spin's line (no bell payout; bells trigger the free spin instead). */
export function profitFor(row, pays = PAY) {
  const [a, b, c] = row;
  if (a && a === b && b === c && a !== 'bell') return pays[a];
  if (a === 'cherry') return pays.firstCherry;
  return 0;
}

/** True when three bells land, which triggers the free spin. */
export const isBellTrigger = (row) => row.every((s) => s === 'bell');

/** Units returned for a stake on a line. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, row, pays = PAY) => {
  const p = profitFor(row, pays);
  return p === 0 ? 0 : Math.round(stake * (p + 1));
};
