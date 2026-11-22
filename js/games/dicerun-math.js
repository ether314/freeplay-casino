// Dice Run: roll three dice. Three consecutive values in any order (24 of the 216 rolls: 1-2-3, 2-3-4, 3-4-5 or 4-5-6)
// pays 7.64:1 (the stake back too). Anything else loses. The return is 24/216 × 8.64 = 96.00%, exact.
// Pure functions only, so tools/simulate-dicerun.mjs can enumerate all 216 rolls.
export const PAY = 7.64;
// Player-favoured variant: a run pays 8.18:1, for a 102.00% return: 24/216 × 9.18.
export const BOOST_PAY = 8.18;

/** True when the three dice are three consecutive values, in any order. */
export const isRun = (a, b, c) => {
  const [x, y, z] = [a, b, c].sort((p, q) => p - q);
  return y === x + 1 && z === y + 1;
};

/** Units returned for a stake and a result. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, won, pay = PAY) => (won ? Math.round(stake * (1 + pay)) : 0);
