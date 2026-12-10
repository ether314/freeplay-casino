// Rolling Die: a die starts with the 1 on top, the 2 facing north and the 3 facing east. It is rolled six times, each roll one square north, south, west or east chosen at random (4^6 = 4,096
// equally likely roll lists). After each roll the number on top is noted; the six numbers are added. The total, 9 to 33, is spread around 21 (the mean of six rolls at 3.5); how far it is from 21
// pays, in nine bands: 0, 1, 2, 3, 4, 5, 6 to 7, 8 to 9 and 10 to 12 away, which happen in 364 / 756 / 698 / 598 / 528 / 392 / 510 / 214 / 36 lists. Pays are multiples of the stake (stake back inside),
// exact over all lists (tools/simulate-rollingdie.mjs). Pure functions only, so the simulator runs the same code as the game.
export const ROLLS = 6;
export const LISTS = 4096;
export const MEAN = 21;
export const DIRS = ['N', 'S', 'W', 'E'];
/** The nine bands of the distance from 21 as text. */
export const BANDS = ['0 away', '1 away', '2 away', '3 away', '4 away', '5 away', '6 to 7 away', '8 to 9 away', '10 to 12 away'];

/** Lists by band, counted in tools/simulate-rollingdie.mjs. */
export const COUNTS = [364, 756, 698, 598, 528, 392, 510, 214, 36];
/** Pay (a multiple of the stake) by band. 96.0000%: 364 x 0.4 + 756 x 0.5 + 698 x 0.6 + 598 x 0.7 + 528 x 0.8 + 392 x 1.2 + 510 x 1.5 + 214 x 3.04 + 36 x 7.3 = 3,932.16 = 0.96 x 4,096. */
export const PAYS = [0.4, 0.5, 0.6, 0.7, 0.8, 1.2, 1.5, 3.04, 7.3];
/** The Boost: 6 to 7, 8 to 9 and 10 to 12 away pay 1.55x, 3.25x and 12.17x, for a 102.0000% return (510 x 0.05 + 214 x 0.21 + 36 x 4.87 = 245.76 more). */
export const BOOST_PAYS = [0.4, 0.5, 0.6, 0.7, 0.8, 1.2, 1.55, 3.25, 12.17];
/** The Wild table: the same 96% return, but a total 0 or 1 from 21 (1,120 lists in 4,096) pays nothing and the money moves to the other bands. */
export const WILD_PAYS = [0, 0, 0.6, 0.7, 1, 1.5, 2, 3.02, 8.68];
/** The Boost's Wild table: the same +0.05, +0.21 and +4.87 on the last three bands, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0.6, 0.7, 1, 1.5, 2.05, 3.23, 13.55];

/** The die as [top, bottom, north, south, east, west]. */
export const START = [1, 6, 2, 5, 3, 4];
/** Roll a die one square in direction d (0 N, 1 S, 2 W, 3 E). */
export function roll([t, b, n, s, e, w], d) {
  switch (d) {
    case 0: return [s, n, t, b, e, w]; // north: the south face comes up
    case 1: return [n, s, b, t, e, w];
    case 2: return [e, w, n, s, b, t]; // west: the east face comes up
    default: return [w, e, n, s, t, b];
  }
}
/** Play a roll list (an array of ROLLS directions 0 to 3): the die after each roll (starting state included), the tops and their total. */
export function play(dirs) {
  const dice = [START];
  for (const d of dirs) dice.push(roll(dice[dice.length - 1], d));
  const tops = dice.slice(1).map((s) => s[0]);
  return { dice, tops, sum: tops.reduce((a, b) => a + b, 0) };
}
/** The band (0 to 8) of a total. */
export const bandOf = (sum) => { const d = Math.abs(sum - MEAN); return d <= 5 ? d : d <= 7 ? 6 : d <= 9 ? 7 : 8; };

/** The directions of a list number n (0 to 4,095): two bits per roll. */
export const dirsOf = (n) => Array.from({ length: ROLLS }, (_, i) => (n >> (2 * i)) & 3);

/** Units returned for a stake in units (whole ₿) and a list number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[bandOf(play(dirsOf(n)).sum)]);
