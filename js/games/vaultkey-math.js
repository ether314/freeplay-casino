// Vault Key: a two-step reveal. Four face-down cards hide one key. Pick a card: a lock loses; the key opens the vault, where
// three doors hide returns of 1.92×, 3.84× and 5.76× the stake (in a random order). Pick a door to claim its return.
// A quarter of rounds find the key and the doors average 3.84×, so the return is 0.25 × 3.84 = 96.00%, exact.
// Pure functions only, so tools/simulate-vaultkey.mjs can enumerate every case.
export const CARDS = 4;
export const DOORS = 3;
export const PRIZES = [1.92, 3.84, 5.76]; // returned multiples behind the vault doors (stake included)
// Player-favoured variant: 2.04×, 4.08× and 6.12×, which average 4.08×, so the return is 0.25 × 4.08 = 102.00% exactly.
export const BOOST_PRIZES = [2.04, 4.08, 6.12];

/** Returned multiple for a key position, the card picked, how the prizes sit behind the doors and the door picked. */
export const outcomeMultiple = (keyAt, pick, layout, doorPick) => (pick === keyAt ? layout[doorPick] : 0);

/** Units returned for a stake and a returned multiple. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, multiple) => Math.round(stake * multiple);

/** Every ordering of the prizes behind the doors. */
export function layouts(items = PRIZES) {
  if (items.length <= 1) return [items.slice()];
  const out = [];
  items.forEach((item, i) => {
    const rest = items.slice(0, i).concat(items.slice(i + 1));
    for (const tail of layouts(rest)) out.push([item, ...tail]);
  });
  return out;
}
