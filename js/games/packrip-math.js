// Pack Rip: pure rules and odds, no DOM, so tools/simulate-packrip.mjs can prove the return with the same code the game runs.
//
// A pack holds five cards. Each slot draws a rarity from its own weight table (weights out of 10,000), then one creature of that
// rarity at random (cosmetic: every card of a rarity pays the same). The pack pays the stake times the SUM of its five cards'
// multiples. The cards are shown rarest last, which does not change the sum.
//
// Multiples are whole hundredths of the stake, weights are whole ten-thousandths, so the exact return is an integer
// count of millionths and every tier returns exactly 102.0000% (see returnMillionths).
export const SLOTS = 5;
export const WEIGHT_TOTAL = 10000;

/** Rarity order, rarest last. `x` is the pay in hundredths of the stake (5 = 0.05 times the stake). */
export const RARITIES = [
  { id: 'common', name: 'Common', x: 5 },
  { id: 'uncommon', name: 'Uncommon', x: 12 },
  { id: 'rare', name: 'Rare', x: 35 },
  { id: 'epic', name: 'Epic', x: 150 },
  { id: 'legend', name: 'Legend', x: 800 },
  { id: 'mythic', name: 'Mythic', x: 10000 },
];

// Weights per slot, in rarity order [common, uncommon, rare, epic, legend, mythic]. Slots 1 to 3 are the pack's body, slot 4 never
// holds a common, slot 5 (the "rare slot") never holds a common or an uncommon.
export const TIERS = [
  {
    id: 'sprout',
    name: 'Sprout Pack',
    stake: 100, // ₿1.00
    blurb: 'Gentle odds',
    slots: [
      [8791, 1103, 100, 6, 0, 0],
      [8791, 1103, 100, 6, 0, 0],
      [8791, 1103, 100, 6, 0, 0],
      [0, 3846, 6006, 140, 8, 0],
      [0, 0, 8899, 1000, 100, 1],
    ],
  },
  {
    id: 'ember',
    name: 'Ember Pack',
    stake: 500, // ₿5.00
    blurb: 'Bolder odds',
    slots: [
      [8554, 1308, 130, 8, 0, 0],
      [8554, 1308, 130, 8, 0, 0],
      [8554, 1308, 130, 8, 0, 0],
      [0, 6516, 3249, 220, 15, 0],
      [0, 0, 9127, 700, 170, 3],
    ],
  },
  {
    id: 'prism',
    name: 'Prism Pack',
    stake: 2500, // ₿25.00
    blurb: 'Chase the top card',
    slots: [
      [9020, 904, 70, 6, 0, 0],
      [9020, 904, 70, 6, 0, 0],
      [9020, 904, 70, 6, 0, 0],
      [0, 4478, 5400, 110, 12, 0],
      [0, 0, 9422, 450, 120, 8],
    ],
  },
];

export const TARGET_RETURN = 1.02;

export const tierById = (id) => TIERS.find((t) => t.id === id) || TIERS[0];

/** Draw one rarity index from a slot's weight row; `randInt(n)` returns a uniform integer 0..n-1. */
export function drawRarity(weights, randInt) {
  let r = randInt(WEIGHT_TOTAL);
  for (let i = 0; i < weights.length; i++) {
    if (r < weights[i]) return i;
    r -= weights[i];
  }
  throw new Error('weights do not add up to ' + WEIGHT_TOTAL);
}

/** The five rarity indexes of a pack, sorted so the rarest comes last (a stable order, ties keep their slot order). */
export function drawPack(tier, randInt) {
  return tier.slots.map((w) => drawRarity(w, randInt)).sort((a, b) => a - b);
}

/** The pack's total in hundredths of the stake. */
export const packTotal = (rarities) => rarities.reduce((sum, r) => sum + RARITIES[r].x, 0);

/** Units returned for a stake in units (a whole number of ₿1.00) and a drawn pack. Whole cents for whole-dollar stakes. */
export const returnFor = (stake, rarities) => Math.round((stake * packTotal(rarities)) / 100);

/** Exact expected return of a tier, in millionths of the stake (1020000 is 102%). Expectation adds across slots, so no enumeration is needed. */
export function returnMillionths(tier) {
  let total = 0;
  for (const w of tier.slots) w.forEach((wt, i) => (total += wt * RARITIES[i].x));
  return total;
}

/** Exact check that every slot's weights add up to 10,000. */
export const weightsOk = (tier) => tier.slots.length === SLOTS && tier.slots.every((w) => w.length === RARITIES.length && w.reduce((a, b) => a + b, 0) === WEIGHT_TOTAL);

/** The chance (0..1) that a pack holds at least one card of this rarity index. */
export function chanceAtLeastOne(tier, rarity) {
  return 1 - tier.slots.reduce((p, w) => p * (1 - w[rarity] / WEIGHT_TOTAL), 1);
}

/** One in N packs, as a rounded whole number, for the Paytable. */
export const oneIn = (p) => (p > 0 ? Math.round(1 / p) : Infinity);

/** The exact distribution of a pack's total (in hundredths of the stake) for a tier: a Map from total to probability, from convolving the five slots. */
export function totalDistribution(tier) {
  let dist = new Map([[0, 1]]);
  for (const w of tier.slots) {
    const next = new Map();
    for (const [sum, p] of dist) w.forEach((wt, i) => { if (wt) next.set(sum + RARITIES[i].x, (next.get(sum + RARITIES[i].x) || 0) + (p * wt) / WEIGHT_TOTAL); });
    dist = next;
  }
  return dist;
}

/** The exact chance (0..1) that a pack's total is at least `hundredths` of the stake (100 is the stake back). */
export function chanceTotalAtLeast(tier, hundredths) {
  let p = 0;
  for (const [sum, pr] of totalDistribution(tier)) if (sum >= hundredths) p += pr;
  return p;
}

/** The median pack total in hundredths of the stake: the smallest total T with at least half of all packs at T or below. */
export function medianTotal(tier) {
  let acc = 0;
  for (const [sum, pr] of [...totalDistribution(tier)].sort((a, b) => a[0] - b[0])) {
    acc += pr;
    if (acc >= 0.5) return sum;
  }
  return 0;
}

/** Total-pay bands for the Paytable's spread, in hundredths of the stake: [from, to) and a label. */
export const BANDS = [
  { from: 0, to: 25, label: 'Under ×0.25' },
  { from: 25, to: 50, label: '×0.25 to ×0.5' },
  { from: 50, to: 100, label: '×0.5 to ×1' },
  { from: 100, to: 200, label: '×1 to ×2' },
  { from: 200, to: 500, label: '×2 to ×5' },
  { from: 500, to: 2000, label: '×5 to ×20' },
  { from: 2000, to: Infinity, label: '×20 and up' },
];

/** The exact chance of each band for a tier; the chances add to 1. */
export function bandChances(tier) {
  const dist = totalDistribution(tier);
  return BANDS.map((b) => {
    let p = 0;
    for (const [sum, pr] of dist) if (sum >= b.from && sum < b.to) p += pr;
    return p;
  });
}
