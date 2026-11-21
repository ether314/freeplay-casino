// Pick a Box: six sealed boxes. Each hides a multiple of the stake, shuffled when you deal, so every box is equally
// likely to hold each prize. The multiples below add up to 5.76 over six boxes: a 96% return.
// Pure functions only, so tools/simulate-pickbox.mjs can check every arrangement.

export const BOXES = 6;
export const PRIZES = [0, 0, 0, 0.96, 1.92, 2.88]; // multiples of the stake
// Player-favoured variant: every prize scaled by 1.02 / 0.96, so the six boxes add up to 6.12 (a 102% return).
export const BOOST_PRIZES = [0, 0, 0, 1.02, 2.04, 3.06];

/** Units paid for a stake and a prize multiple. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, mult) => Math.round(stake * mult);
