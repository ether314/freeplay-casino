// Subset Sum: six numbers, each from 1 to 9, are drawn on its own (9^6 = 531,441 equally likely draws, repeats allowed). The target is 10. A subset is any choice of some of the six
// numbers (the numbers are told apart by their place, so two equal numbers are two different tiles), and it hits when its numbers add up to exactly 10. The number of subsets that hit,
// 0 to 15, pays by band: 0, 1, 2, 3, 4, 5, 6, 7 to 9, and 10 or more. Draws by band: 46,134, 72,696, 105,135, 126,560, 100,095, 43,638, 27,967, 8,460, 756. The pay is a multiple of
// the stake (stake back inside it). Exact over all 531,441 draws (tools/simulate-subsetsum.mjs). Pure functions only, so the simulator runs the same code as the game.
export const NUMBERS = 6;
export const MAX = 9;
export const TARGET = 10;
export const DRAWS = 531441;

export const BAND_LABELS = ['0 subsets', '1 subset', '2 subsets', '3 subsets', '4 subsets', '5 subsets', '6 subsets', '7 to 9 subsets', '10 or more subsets'];
/** Draws by band, counted in tools/simulate-subsetsum.mjs. */
export const COUNTS = [46134, 72696, 105135, 126560, 100095, 43638, 27967, 8460, 756];
/** Pay (a multiple of the stake) by band. 96.0000%: 510,183.36 = 0.96 x 531,441 over the nine counts. */
export const PAYS = [0.2, 0.4, 0.5, 0.7, 1, 1.95, 3.04, 4.04, 34.83];
/** The Boost: bands 6, 7 to 9 and 10 or more pay 3.22, 4.14 and 69.23, for a 102.0000% return (27,967 x 0.18 + 8,460 x 0.1 + 756 x 34.4 = 31,886.46 more). */
export const BOOST_PAYS = [0.2, 0.4, 0.5, 0.7, 1, 1.95, 3.22, 4.14, 69.23];
/** The Wild table: the same 96% return, but 0, 1 or 2 hitting subsets (223,965 draws in 531,441) pay nothing and the money moves to the other bands. */
export const WILD_PAYS = [0, 0, 0, 0.4, 1, 2.5, 4, 4.32, 134.86];
/** The Boost's Wild table: the same +0.18, +0.1 and +34.4, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0, 0.4, 1, 2.5, 4.18, 4.42, 169.26];

/** The subsets (as lists of places 0 to 5) of a draw (an array of six numbers) whose numbers add to the target, in order of their place mask. */
export function hits(nums) {
  const out = [];
  for (let mask = 1; mask < 1 << NUMBERS; mask++) {
    let s = 0;
    const places = [];
    for (let i = 0; i < NUMBERS; i++) if (mask >> i & 1) { s += nums[i]; places.push(i); }
    if (s === TARGET) out.push(places);
  }
  return out;
}

export const countFor = (nums) => hits(nums).length;

/** The pay band of a hit count: 0 to 6 as themselves, 7 to 9 is band 7, 10 or more is band 8. */
export const bandOf = (k) => (k <= 6 ? k : k <= 9 ? 7 : 8);

/** Units returned for a stake in units (whole ₿) and a draw. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, nums, pays = PAYS) => Math.round(stake * pays[bandOf(countFor(nums))]);

/** Every draw, as arrays of six numbers 1 to 9. */
export function* allDraws() {
  for (let n = 0; n < DRAWS; n++) {
    const a = [];
    let m = n;
    for (let i = 0; i < NUMBERS; i++) { a.push(1 + (m % 9)); m = Math.floor(m / 9); }
    yield a;
  }
}
