// Longest Run: flip four fair coins. Pay by the longest run of heads: a run of two returns 1.2×, three returns 3×, four
// returns 3.36× the stake (stake included). No run of two, or a run that is only one head, loses. Of the 16 flips, 5 have a
// longest run of two, 2 have three and 1 has four, so the return is (5 × 1.2 + 2 × 3 + 1 × 3.36) / 16 = 96.00%, exact.
// Pure functions only, so tools/simulate-longestrun.mjs can enumerate all 16 flips.
export const FLIPS = 4;
export const RETURN = { 2: 1.2, 3: 3, 4: 3.36 }; // returned multiple by the longest run of heads
// Player-favoured variant: 5 × 1.3 + 2 × 3.2 + 1 × 3.42 = 16.32, so the return is 16.32 / 16 = 102.00% exactly.
export const BOOST_RETURN = { 2: 1.3, 3: 3.2, 4: 3.42 };

/** The longest run of heads in a list of flips (true = heads). */
export function longestRun(flips) {
  let best = 0;
  let run = 0;
  for (const heads of flips) {
    run = heads ? run + 1 : 0;
    if (run > best) best = run;
  }
  return best;
}

/** Units returned for a stake and a longest run. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, run, table = RETURN) => Math.round(stake * (table[run] ?? 0));
