// Triple Seven: a three-reel slot, one payline. Each reel is a 20-stop strip. Pure functions only, so
// tools/simulate-triple.mjs can enumerate all 8,000 reel stops.

export const SYMBOLS = ['seven', 'bar', 'bell', 'cherry'];
// Each strip has 20 stops: seven 1, bar 2, bell 3, cherry 4, blank (null) 10.
export const STRIP = ['seven', ...Array(2).fill('bar'), ...Array(3).fill('bell'), ...Array(4).fill('cherry'), ...Array(10).fill(null)];
export const STOPS = STRIP.length; // 20

// Profit multiple per win (the stake comes back as well). Three of a kind pays by symbol; a lone cherry on the first
// reel pays 3:1 when the row is not three cherries.
export const PAY = { seven: 200, bar: 25, bell: 15, cherry: 10, firstCherry: 3 };
// Player-favoured variant: a richer cherry and bell, for a 102.05% return (see rtpFor).
export const BOOST_PAY = { seven: 200, bar: 25, bell: 16, cherry: 17, firstCherry: 3 };

/** Profit multiple for three symbols (null = blank). Returns 0 for a losing row. */
export function profitFor(row, pay = PAY) {
  const [a, b, c] = row;
  if (a && a === b && b === c) return pay[a];
  if (a === 'cherry') return pay.firstCherry;
  return 0;
}

/** Units returned for a stake on a row. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, row, pay = PAY) => {
  const p = profitFor(row, pay);
  return p === 0 ? 0 : Math.round(stake * (p + 1));
};

/** Exact return of a paytable over all reel stops (a fraction, e.g. 0.961125). */
export function rtpFor(pay = PAY) {
  let back = 0;
  for (const a of STRIP) for (const b of STRIP) for (const c of STRIP) back += returnFor(1, [a, b, c], pay);
  return back / STOPS ** 3;
}
