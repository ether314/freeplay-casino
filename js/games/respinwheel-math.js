// Respin Wheel: a wheel of 12 sectors, 10 of them prizes and 2 marked "Respin". After Deal the wheel spins; on a prize sector the round pays it, on a Respin sector the wheel spins again, free, until it stops on a prize.
// Each spin is one of 12 equally likely sectors, so the prize sector the round ends on is each of the 10 prizes with probability (1/12) / (1 - 2/12) = 1/10: the respins change only how long the round lasts, never the prizes' chances.
// The prize pays (the stake is inside): Calm 0, 1.0, 0, 0.4, 2.0, 0, 0.4, 4.2, 0, 1.6 (sum 9.6, return 9.6 / 10 = 96.0000%); Wild 0, 0, 1.2, 0, 0, 0, 2.4, 0, 0, 6.0 (sum 9.6); Boost: the 4.2 becomes 4.8 (sum 10.2, 102.0000%)
// and Wild's 6.0 becomes 6.6 (sum 10.2). Pays are multiples of the stake, exact: tools/simulate-respinwheel.mjs checks the closed form in BigInt fractions and the mass of every spin depth up to 12. Pure functions only.
export const SECTORS = 12;
export const PRIZES = 10;
/** The wheel, sector by sector: a prize index 0 to 9, or -1 for Respin (sectors 3 and 9). */
export const WHEEL = [0, 1, 2, -1, 3, 4, 5, 6, 7, -1, 8, 9];
export const PAYS = [0, 1, 0, 0.4, 2, 0, 0.4, 4.2, 0, 1.6];
export const BOOST_PAYS = [0, 1, 0, 0.4, 2, 0, 0.4, 4.8, 0, 1.6];
export const WILD_PAYS = [0, 0, 1.2, 0, 0, 0, 2.4, 0, 0, 6];
export const BOOST_WILD_PAYS = [0, 0, 1.2, 0, 0, 0, 2.4, 0, 0, 6.6];
/** The prize a sector holds (-1 for a respin). */
export const prizeOf = (sector) => WHEEL[sector];
/** Play a round from a list of spins (sectors 0 to 11): the prize it ends on, and the spins used, or null if the list ends on a respin. */
export const settle = (spins) => {
  for (let i = 0; i < spins.length; i++) if (WHEEL[spins[i]] >= 0) return { prize: WHEEL[spins[i]], used: i + 1 };
  return null;
};
/** Units returned for a stake, the prize index and the pay table. */
export const returnFor = (stake, prize, pays = PAYS) => Math.round(stake * pays[prize]);
