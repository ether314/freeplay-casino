// Scratch Card: buy a card and scratch a 3×3 grid. The prize tier is drawn when you buy. Tier weights are out of 1000; each tier's
// mult is the total returned per stake (0 = a losing card). The base prizes add up to 96%: 0.707×0 + 0.180×1.5 + 0.080×3 +
// 0.030×10 + 0.003×50 = 0.96. Player-favoured variant: 1.58, 3.21, 10.65 and 53.1, which add up to exactly 102%
// (0.180×1.58 + 0.080×3.21 + 0.030×10.65 + 0.003×53.1 = 1.02). Pure functions only.
export const TIERS = [
  { weight: 707, mult: 0, symbol: null },
  { weight: 180, mult: 1.5, symbol: 'star' },
  { weight: 80, mult: 3, symbol: 'bell' },
  { weight: 30, mult: 10, symbol: 'seven' },
  { weight: 3, mult: 50, symbol: 'diamond' },
];
export const BOOST_TIERS = [
  { weight: 707, mult: 0, symbol: null },
  { weight: 180, mult: 1.58, symbol: 'star' },
  { weight: 80, mult: 3.21, symbol: 'bell' },
  { weight: 30, mult: 10.65, symbol: 'seven' },
  { weight: 3, mult: 53.1, symbol: 'diamond' },
];

/** Expected return of a tier table, as a fraction of the stake. */
export const rtpOf = (tiers) => tiers.reduce((a, t) => a + (t.weight / 1000) * t.mult, 0);
export const RTP = rtpOf(TIERS);
export const BOOST_RTP = rtpOf(BOOST_TIERS);

/** Tier index for a draw of 0..999, from the tier table given. */
export const tierFor = (draw, tiers = TIERS) => {
  let acc = 0;
  for (let i = 0; i < tiers.length; i++) {
    acc += tiers[i].weight;
    if (draw < acc) return i;
  }
  return tiers.length - 1;
};
