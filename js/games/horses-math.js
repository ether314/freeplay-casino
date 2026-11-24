// Horse Race: back one of six horses. Each horse has a one-in-six chance to win; a win pays 5.76 times the stake, so the return
// is (1/6) × 5.76 = 96.0000%, exact. Player-favoured variant: 6.12 times the stake back (5.12 of it profit), for (1/6) × 6.12 = 102.0000%, exact. Pure functions only,
// so tools/simulate-horses.mjs can check every horse.
export const HORSES = 6;
export const MULTIPLE = 5.76;
export const BOOST_MULTIPLE = 6.12;

/** Units returned on a win for a stake, at the given multiple (the base game's by default). Whole cents for whole-token stakes. */
export const returnFor = (stake, multiple = MULTIPLE) => Math.round(stake * multiple);
