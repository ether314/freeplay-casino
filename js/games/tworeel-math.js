// Twin Reels: two reels, one payline, 10-stop strips. Two matching symbols pay by symbol; a blank breaks the line.
// Pure functions only, so tools/simulate-tworeel.mjs can enumerate all 100 reel stops.
export const STRIP = ['seven', 'bar', 'bell', 'bell', 'cherry', 'cherry', 'cherry', null, null, null];
export const STOPS = STRIP.length; // 10
export const PAY = { seven: 36, bar: 16, bell: 5, cherry: 1 }; // profit multiples for a matching pair
// Player-favoured: a 102% return. Each winning stop adds (profit + 1), and these add to 102 over the 100 stops.
export const BOOST_PAY = { seven: 38, bar: 18, bell: 5.5, cherry: 1 };

/** Profit multiple for two reel symbols (null = blank). */
export function profitFor(row, pay = PAY) {
  const [a, b] = row;
  if (a && a === b) return pay[a];
  return 0;
}

/** Units returned for a stake and a line. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, row, pay = PAY) => {
  const p = profitFor(row, pay);
  return p === 0 ? 0 : Math.round(stake * (p + 1));
};
