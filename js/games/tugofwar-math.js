// Tug of War: two teams, Red and Blue, each roll a die in each of four rounds (6^8 = 1,679,616 equally likely sets of rolls). In a round the flag moves by Red's roll minus Blue's, towards Red when
// positive. After four rounds the flag is anywhere from 20 steps towards Blue to 20 towards Red; how far it is from the middle, in eleven bands, pays: 0, 1, 2, 3, 4, 5, 6 to 7, 8 to 9, 10 to 11,
// 12 to 13 and 14 or more away happen in 135,954 / 266,576 / 251,176 / 227,376 / 197,626 / 164,768 / 232,192 / 124,352 / 54,576 / 19,030 / 5,990 sets. Pays are multiples of the stake (stake
// back inside), exact over all sets (tools/simulate-tugofwar.mjs). Pure functions only, so the simulator runs the same code as the game.
export const ROUNDS = 4;
export const SETS = 1679616;
/** The eleven bands of the flag's distance from the middle as text. */
export const BANDS = ['Dead center', '1 away', '2 away', '3 away', '4 away', '5 away', '6 to 7 away', '8 to 9 away', '10 to 11 away', '12 to 13 away', '14 or more away'];

/** Sets by band, counted in tools/simulate-tugofwar.mjs. */
export const COUNTS = [135954, 266576, 251176, 227376, 197626, 164768, 232192, 124352, 54576, 19030, 5990];
/** Pay (a multiple of the stake) by band, dead centre first. 96.0000%: the counts times these pays add up to 1,612,431.36 = 0.96 x 1,679,616. */
export const PAYS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1, 1.58, 2.5, 6.06, 42.14];
/** The Boost: 8 to 9, 10 to 11, 12 to 13 and 14 or more away pay 1.68x, 3.01x, 9.12x and 42.52x, for a 102.0000% return (124,352 x 0.1 + 54,576 x 0.51 + 19,030 x 3.06 + 5,990 x 0.38 = 100,776.96 more). */
export const BOOST_PAYS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1, 1.68, 3.01, 9.12, 42.52];
/** The Wild table: the same 96% return, but a dead-centre flag pays nothing and the money moves to the other bands. */
export const WILD_PAYS = [0, 0.2, 0.6, 0.7, 0.9, 1, 1.3, 2.03, 3, 3.54, 20.24];
/** The Boost's Wild table: the same +0.1, +0.51, +3.06 and +0.38 on the last four bands, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0.2, 0.6, 0.7, 0.9, 1, 1.3, 2.13, 3.51, 6.6, 20.62];

/** The rolls of a set number n (0 to 1,679,615): for each round, Red's roll then Blue's, each 1 to 6. */
export function rollsOf(n) {
  const rounds = [];
  for (let i = 0; i < ROUNDS; i++) { const red = (n % 6) + 1; n = Math.floor(n / 6); const blue = (n % 6) + 1; n = Math.floor(n / 6); rounds.push([red, blue]); }
  return rounds;
}
/** The flag after each round (starting at 0, positive towards Red) and its final place. */
export function pull(rounds) {
  const flag = [0];
  for (const [r, b] of rounds) flag.push(flag[flag.length - 1] + r - b);
  return { flag, end: flag[flag.length - 1] };
}
/** The band (0 to 10) of a flag place. */
export const bandOf = (end) => { const d = Math.abs(end); return d <= 5 ? d : d <= 7 ? 6 : d <= 9 ? 7 : d <= 11 ? 8 : d <= 13 ? 9 : 10; };

/** Units returned for a stake in units (whole ₿) and a set number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[bandOf(pull(rollsOf(n)).end)]);
