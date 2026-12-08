// Pack Rip return check. Two parts, both with the rules from js/games/packrip-math.js, the code the game runs:
//   1. exact: expectation adds across the five slots, so each tier's return is an integer count of millionths of the stake
//      (1020000 = 102.0000%). No sampling is involved.
//   2. play: millions of packs from a seeded generator, the return measured against the exact figure. A tier passes when the
//      measured return is within 4.5 standard errors of the exact one (a seeded run is repeatable, so this never flakes).
// Usage: node tools/simulate-packrip.mjs [packsPerTier]      default 4,000,000 per tier; exits 1 on any failure.
import { chanceTotalAtLeast, medianTotal, bandChances } from '../js/games/packrip-math.js';
import { TIERS, RARITIES, SLOTS, WEIGHT_TOTAL, TARGET_RETURN, weightsOk, returnMillionths, drawPack, packTotal, returnFor, chanceAtLeastOne, oneIn } from '../js/games/packrip-math.js';

const N = Number(process.argv[2]) || 4_000_000;
let fail = 0;

// xorshift32, seeded, uniform integers by rejection so there is no modulo bias
function rng(seed) {
  let x = seed >>> 0 || 1;
  const next = () => {
    x ^= x << 13; x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5; x >>>= 0;
    return x;
  };
  return (n) => {
    const limit = 0x100000000 - (0x100000000 % n);
    let v;
    do v = next(); while (v >= limit);
    return v % n;
  };
}

console.log(`Pack Rip: ${SLOTS} cards a pack, weights out of ${WEIGHT_TOTAL}, ${N.toLocaleString('en-US')} packs per tier\n`);
for (const tier of TIERS) {
  if (!weightsOk(tier)) { console.log(`${tier.name}: FAIL, a slot's weights do not add up to ${WEIGHT_TOTAL}`); fail++; continue; }
  const exactM = returnMillionths(tier);
  const exact = exactM / 1e6;
  const randInt = rng(0x9e3779b9 ^ tier.stake);
  let sum = 0, sumSq = 0, paid = 0;
  const seen = RARITIES.map(() => 0); // packs holding at least one card of each rarity
  for (let i = 0; i < N; i++) {
    const pack = drawPack(tier, randInt);
    const t = packTotal(pack) / 100; // in stakes
    sum += t; sumSq += t * t;
    paid += returnFor(tier.stake, pack); // in cents, rounded as the game pays
    const has = new Set(pack);
    for (const r of has) seen[r]++;
  }
  const mean = sum / N;
  // the Paytable's "at least the stake" and "at least 5 times" chances, exact against played
  const back = { stake: 0, five: 0 };
  {
    const r2 = rng(0x51ed270b ^ tier.stake);
    for (let i = 0; i < N; i++) { const x = packTotal(drawPack(tier, r2)); if (x >= 100) back.stake++; if (x >= 500) back.five++; }
  }
  {
    // the median: the exact one must split the played packs about in half
    const r3 = rng(0x7f4a7c15 ^ tier.stake), med = medianTotal(tier);
    let below = 0;
    for (let i = 0; i < N; i++) if (packTotal(drawPack(tier, r3)) <= med) below++;
    const okM = below / N >= 0.5 - 0.005;
    if (!okM) fail++;
    console.log(`  median pack x${(med / 100).toFixed(2)}: ${(below / N * 100).toFixed(1)}% of played packs at or below it  ${okM ? 'ok' : 'FAIL'}`);
  }
  {
    const bc = bandChances(tier), tot = bc.reduce((a, b) => a + b, 0);
    const okB = Math.abs(tot - 1) < 1e-9 && Math.abs(bc.slice(3).reduce((a, b) => a + b, 0) - chanceTotalAtLeast(tier, 100)) < 1e-9;
    if (!okB) fail++;
    console.log(`  spread bands add to ${(tot * 100).toFixed(4)}% and agree with the at-least-stake chance  ${okB ? 'ok' : 'FAIL'}`);
  }
  for (const [k, at] of [['stake', 100], ['five', 500]]) {
    const exactP = chanceTotalAtLeast(tier, at), seenP = back[k] / N, seP = Math.sqrt(exactP * (1 - exactP) / N);
    const okP = Math.abs(seenP - exactP) <= 4.5 * seP + 1e-12;
    if (!okP) fail++;
    console.log(`  chance of at least ${at / 100}x the stake: exact ${(exactP * 100).toFixed(3)}%  played ${(seenP * 100).toFixed(3)}%  ${okP ? 'ok' : 'FAIL'}`);
  }
  const se = Math.sqrt((sumSq / N - mean * mean) / N);
  const z = (mean - exact) / se;
  const roundedMean = paid / (N * tier.stake);
  const ok = exactM === Math.round(TARGET_RETURN * 1e6) && Math.abs(z) <= 4.5 && Math.abs(roundedMean - exact) <= 5 * se + 1e-9;
  if (!ok) fail++;
  console.log(`${tier.name} (stake ${tier.stake / 100}): exact ${(exact * 100).toFixed(4)}%  played ${(mean * 100).toFixed(4)}% ± ${(se * 100).toFixed(4)}  z ${z.toFixed(2)}  paid-in-cents ${(roundedMean * 100).toFixed(4)}%  ${ok ? 'ok' : 'FAIL'}`);
  console.log('  packs holding at least one: ' + RARITIES.map((r, i) => `${r.name} ${chanceAtLeastOne(tier, i) > 0.5 ? (chanceAtLeastOne(tier, i) * 100).toFixed(1) + '%' : '1 in ' + oneIn(chanceAtLeastOne(tier, i))} (played ${seen[i] / N > 0.5 ? ((seen[i] / N) * 100).toFixed(1) + '%' : '1 in ' + (seen[i] ? Math.round(N / seen[i]) : '∞')})`).join(', '));
}
// the Binder's rarity-complete rule, on a binder holding every epic but one
import { CREATURES, creaturesOf, completesRarity } from '../js/games/packrip-cards.js';
{
  const epics = creaturesOf(3);
  const binder = {};
  epics.slice(1).forEach((c) => (binder[c.id] = 1));
  const ok = completesRarity(binder, epics[0]) && !completesRarity(binder, epics[1]) && !completesRarity(binder, creaturesOf(2)[0]) && CREATURES.length === 81;
  if (!ok) fail++;
  console.log(`Binder completion rule: ${ok ? 'ok' : 'FAIL'}`);
}
console.log(fail ? `\n${fail} tier(s) FAILED` : '\nevery tier returns exactly 102.0000%');
process.exit(fail ? 1 : 0);
