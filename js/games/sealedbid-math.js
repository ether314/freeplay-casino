// Sealed Bid: the house seals a rank from a six-rank deck (ranks 1 to 6, each equally likely) and the player bids a rank. A higher bid wins, an equal bid is a tie that returns the stake, a lower bid loses.
// A bid of b beats the house in b - 1 of the 6 ranks and ties in 1. A win pays (0.96 - 1/6) x 6 / (b - 1) = 4.76 / (b - 1) on the stake, which is an exact hundredth only for bids 2 (4.76x), 3 (2.38x) and 5 (1.19x);
// bids 4 (1.5867x) and 6 (0.952x, under the stake) are not offered, and bid 1 can only tie or lose. Each offered bid returns exactly 96.0000%: (b - 1)/6 x 4.76/(b - 1) + 1/6 = 0.96.
// Boost: (1.02 - 1/6) x 6 / (b - 1) = 5.12 / (b - 1): 5.12x, 2.56x and 1.28x, 102.0000%. Pays are multiples of the stake (stake back inside a win), a tie returns exactly the stake, exact over the 6 house ranks
// for every bid (tools/simulate-sealedbid.mjs). Pure functions only.
export const RANKS = 6;
/** The bids on offer, as ranks (1 to 6). */
export const BIDS = [2, 3, 5];
/** Pay for a win by bid. */
export const PAYS = [4.76, 2.38, 1.19];
/** Boost, 102.0000%. */
export const BOOST_PAYS = [5.12, 2.56, 1.28];
/** The house rank (1 to 6) of outcome n (0 to 5). */
export const houseOf = (n) => n + 1;
/** The result of a bid (an index into BIDS) against outcome n: 'win', 'tie' or 'lose'. */
export const resultOf = (bid, n) => { const b = BIDS[bid], h = houseOf(n); return b > h ? 'win' : b === h ? 'tie' : 'lose'; };
/** Units returned for a stake, the bid and the outcome: a win pays the table, a tie the stake. */
export const returnFor = (stake, bid, n, pays = PAYS) => { const r = resultOf(bid, n); return r === 'win' ? Math.round(stake * pays[bid]) : r === 'tie' ? stake : 0; };
