// Star Pair: ten face-down tiles hide three stars. You pick two. Both stars return 6× the stake, one star returns 1.2× and
// no star loses. The return is (3 × 6 + 21 × 1.2) / 45 = 96.00%, exact over all 45 pairs and 120 star layouts.
// Pure functions only, so tools/simulate-starpair.mjs can enumerate every case.
export const TILES = 10;
export const STARS = 3;
export const RETURN = [0, 1.2, 6]; // returned multiple by stars among the two picks: 0, 1 or 2
// Player-favoured variant: both stars return 6.9×, for (3 × 6.9 + 21 × 1.2) / 45 = 102.00% exactly.
export const BOOST_RETURN = [0, 1.2, 6.9];

/** Stars among the two picked tiles. */
export const starsIn = (starSet, picks) => picks.filter((p) => starSet.includes(p)).length;

/** Units returned for a stake and a count of stars picked (0, 1 or 2). Whole cents for whole-dollar stakes. */
export const returnFor = (stake, stars, table = RETURN) => Math.round(stake * table[stars]);
