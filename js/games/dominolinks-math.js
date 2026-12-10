// Domino Links: five dominoes are dealt in a row, each with two ends, each end one of three colors (3^10 = 59,049 equally likely deals). Where the right end of one domino has the same color as the
// left end of the next, the two are linked. The game counts the links (0 to 4) and the longest chain of links in a row. The pair (longest chain, links) pays; the seven outcomes
// 0/0, 1/1, 1/2, 2/2, 2/3, 3/3 and 4/4 happen in 11,664 / 23,328 / 8,748 / 8,748 / 2,916 / 2,916 / 729 deals. Pays are multiples of the stake (stake back inside), exact over all deals
// (tools/simulate-dominolinks.mjs). Pure functions only, so the simulator runs the same code as the game.
export const DOMINOES = 5;
export const COLORS = 3;
export const DEALS = 59049;
/** The seven outcomes [longest chain, links], in order. */
export const BANDS = [[0, 0], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [4, 4]];

/** Deals by outcome (BANDS order), counted in tools/simulate-dominolinks.mjs. */
export const COUNTS = [11664, 23328, 8748, 8748, 2916, 2916, 729];
/** Pay (a multiple of the stake) by outcome. 96.0000%: 11,664 x 0.4 + 23,328 x 0.5 + 8,748 x 0.8 + 8,748 x 1 + 2,916 x 2 + 2,916 x 3 + 729 x 13.76 = 56,687.04 = 0.96 x 59,049. */
export const PAYS = [0.4, 0.5, 0.8, 1, 2, 3, 13.76];
/** The Boost: 2/3, 3/3 and 4/4 pay 2.2x, 3.2x and 17.02x, for a 102.0000% return (2,916 x 0.2 + 2,916 x 0.2 + 729 x 3.26 = 3,542.94 more). */
export const BOOST_PAYS = [0.4, 0.5, 0.8, 1, 2.2, 3.2, 17.02];
/** The Wild table: the same 96% return, but no links, or one link (34,992 deals in 59,049) pays nothing and the money moves to the longer chains. */
export const WILD_PAYS = [0, 0, 1.5, 2, 3, 4, 7.76];
/** The Boost's Wild table: the same +0.2, +0.2 and +3.26 on 2/3, 3/3 and 4/4, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 1.5, 2, 3.2, 4.2, 11.02];

/** The deal from a number n (0 to 59,048): five dominoes, each [left, right] with colors 0 to 2. */
export function dealOf(n) {
  const d = [];
  for (let i = 0; i < DOMINOES; i++) { const l = n % 3; n = Math.floor(n / 3); const r = n % 3; n = Math.floor(n / 3); d.push([l, r]); }
  return d;
}
/** Which of the 4 joins are links (true where the right end of domino i matches the left end of domino i + 1). */
export const linksOf = (deal) => deal.slice(0, -1).map((d, i) => d[1] === deal[i + 1][0]);
/** The longest chain of links in a row. */
export const chainOf = (links) => { let best = 0, run = 0; for (const l of links) { run = l ? run + 1 : 0; best = Math.max(best, run); } return best; };
/** The outcome of a deal: its links, the number of links, the longest chain and the BANDS index. */
export function outcomeOf(n) {
  const deal = dealOf(n);
  const links = linksOf(deal);
  const count = links.filter(Boolean).length;
  const chain = chainOf(links);
  return { deal, links, count, chain, band: BANDS.findIndex(([c, k]) => c === chain && k === count) };
}

/** Units returned for a stake in units (whole ₿) and a deal number. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[outcomeOf(n).band]);
