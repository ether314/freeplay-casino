// Tile Flip: eight face-down tiles hold four symbols, two tiles of each. The player flips any three. If two of the three flipped tiles show the
// same symbol, that pair pays by its symbol (as a multiple of the stake, stake back inside it); otherwise the stake is lost. At most one pair can
// show in three tiles. Each symbol's pair shows in 6 of the 56 equally likely three-tile picks, so the return is the sum of the four pays times
// 6/56. Which tiles the player picks cannot matter: the arrangement behind them is shuffled, so every pick is equally likely. Exact in
// tools/simulate-tileflip.mjs, which enumerates every pick, and every arrangement as well. Pure functions only.
export const SYMBOLS = ['star', 'crown', 'gem', 'coin'];
export const PAYS = [5, 2, 1.2, 0.76]; // sum 8.96, so the return is 8.96 x 6/56 = 96%
export const BOOST_PAYS = [5.5, 2.1, 1.2, 0.72]; // sum 9.52, so the return is 102%
/** The Wild table: the same sum, 8.96, so the same 96%, but a pair of coins pays nothing and the money moves to the star and crown pairs. */
export const WILD_PAYS = [6, 2.2, 0.76, 0]; // sum 8.96
/** The Boost's Wild table: the same sum, 9.52, so the same 102%. */
export const BOOST_WILD_PAYS = [6.5, 2.3, 0.72, 0]; // sum 9.52
export const TILES = 8;
export const PICK = 3;
/** The canonical arrangement: tiles 0 and 1 are symbol 0, tiles 2 and 3 symbol 1, and so on. The game shuffles it each round. */
export const ARRANGEMENT = [0, 0, 1, 1, 2, 2, 3, 3];

/** The symbol index of the pair among the flipped symbols (an array of three symbol indexes), or -1. */
export function pairOf(flipped) {
  for (let i = 0; i < flipped.length; i++) for (let j = i + 1; j < flipped.length; j++) if (flipped[i] === flipped[j]) return flipped[i];
  return -1;
}

/** Units returned for a stake in units (whole ₿) and three flipped symbols. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, flipped, pays = PAYS) => {
  const s = pairOf(flipped);
  return s < 0 ? 0 : Math.round(stake * pays[s]);
};
