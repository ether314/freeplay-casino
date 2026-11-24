// Crown Wild Triple: three reels, one payline, 20-stop strips. The crown is wild: it stands in for any symbol. A line pays
// when every non-wild symbol on it is the same (three of a kind, with wilds filling in). A blank breaks the line. Three crowns
// pay the top prize. Pure functions only, so tools/simulate-wildtriple.mjs can enumerate all 8,000 reel stops.
export const STRIP = ['crown', 'seven', ...Array(2).fill('bar'), ...Array(3).fill('bell'), ...Array(4).fill('cherry'), ...Array(9).fill(null)];
export const STOPS = STRIP.length; // 20

// Profit multiple (the stake comes back as well) for three of a kind by symbol, and for three crowns.
export const PAY = { seven: 270, bar: 54, bell: 27, cherry: 14, crown: 720 };
// The boost: three cherries pay 17.94 to 1 instead of 14 (the closest two-decimal pay to 102%; tools/simulate-wildtriple.mjs).
// Cherries are the most common win (124 of 8,000 stops), so the change is the one a player sees most. Other single pays also reach 102%,
// but each is hit less often (bars 72.77, bells 34.75, sevens 339.71, three crowns 1,208 exactly), so they would change less of the play.
export const BOOST_CHERRY = 17.94;
export const BOOST_PAY = { ...PAY, cherry: BOOST_CHERRY };

/** Profit multiple for three reel symbols (null = blank). Wilds match any symbol. */
export function profitFor(row, pay = PAY) {
  if (row.includes(null)) return 0;
  const set = [...new Set(row.filter((s) => s !== 'crown'))];
  if (set.length === 0) return pay.crown;
  if (set.length === 1) return pay[set[0]];
  return 0;
}

/** Units returned for a stake and a line. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, row, pay = PAY) => {
  const p = profitFor(row, pay);
  return p === 0 ? 0 : Math.round(stake * (p + 1));
};
