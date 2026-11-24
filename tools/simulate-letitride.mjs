// Exact check of Let It Ride under the suggested strategy in js/games/letitride-math.js. Every deal is enumerated: three player
// cards as a set (C(52,3) = 22,100), then the two community cards in order from the 49 left (49 × 48), 51,979,200 deals in all.
// The return is the units paid back over the three bets wagered, a withdrawn bet returning its stake. A seeded Monte Carlo run
// cross-checks the enumeration within four standard errors.
// Usage: node tools/simulate-letitride.mjs
import { PAY, BOOST_PAY, BETS, handPay, ridesFirst, ridesSecond, returnUnits } from '../js/games/letitride-math.js';

const DECK = Array.from({ length: 52 }, (_, i) => i);
let deals = 0;
let units = 0;
let firstStays = 0;
let secondStays = 0;
// Pair deals, by how many bets stayed (1 to 3): the pair pay is the only pay the boost changes, so its return is linear in it.
const pairStays = [0, 0, 0, 0];
let nonPairUnits = 0;
const byPay = Object.fromEntries(Object.keys(PAY).map((k) => [k, 0]));
const payOfKey = new Map(Object.entries(PAY).map(([k, v]) => [v, k]));

for (let a = 0; a < 52; a++)
  for (let b = a + 1; b < 52; b++)
    for (let c = b + 1; c < 52; c++) {
      const three = [a, b, c];
      const first = ridesFirst(three);
      const rest = DECK.filter((x) => x !== a && x !== b && x !== c);
      for (const d of rest)
        for (const e of rest) {
          if (e === d) continue;
          const four = [a, b, c, d];
          const second = ridesSecond(four);
          const pay = handPay([a, b, c, d, e]);
          const u = returnUnits(pay, first, second);
          units += u;
          if (pay === PAY.PAIR) pairStays[(first ? 1 : 0) + (second ? 1 : 0) + 1]++;
          else nonPairUnits += u;
          deals++;
          if (first) firstStays++;
          if (second) secondStays++;
          byPay[payOfKey.get(pay)]++;
        }
    }

const exact = units / (deals * BETS);
const expectedDeals = (52 * 51 * 50) / 6 * 49 * 48;
if (deals !== expectedDeals) {
  console.error(`MISMATCH: enumerated ${deals} deals, expected ${expectedDeals}`);
  process.exit(1);
}

// Monte Carlo cross-check with a seeded generator, so the output is the same on every run.
let seed = 20261124;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const N = 2_000_000;
let sampleUnits = 0;
let sampleSq = 0;
for (let i = 0; i < N; i++) {
  const deck = [...DECK];
  for (let k = 0; k < 5; k++) {
    const j = k + Math.floor(rand() * (52 - k));
    [deck[k], deck[j]] = [deck[j], deck[k]];
  }
  const dealt = deck.slice(0, 5);
  const u = returnUnits(handPay(dealt), ridesFirst(dealt.slice(0, 3)), ridesSecond(dealt.slice(0, 4))) / BETS;
  sampleUnits += u;
  sampleSq += u * u;
}
const sampleMean = sampleUnits / N;
const sampleSe = Math.sqrt((sampleSq / N - sampleMean * sampleMean) / N);
if (Math.abs(sampleMean - exact) > 4 * sampleSe) {
  console.error(`MISMATCH: Monte Carlo ${sampleMean} differs from ${exact} by more than 4 standard errors (${4 * sampleSe})`);
  process.exit(1);
}

// The boost changes only the pair pay. Each pair deal returns (stays × (pay + 1)) + (withdrawals × 1), so the return is linear in the
// pair pay: R(p) = R(1) + (p - 1) × K / (3 × deals), where K is the number of bets staying across all pair deals.
const K = pairStays.reduce((sum, n, k) => sum + k * n, 0);
const R = (p) => (nonPairUnits + pairStays.reduce((sum, n, k) => sum + n * (k * (p + 1) + (BETS - k)), 0)) / (BETS * deals);
if (Math.abs(R(PAY.PAIR) - exact) > 1e-12) {
  console.error(`MISMATCH: the linear form gives ${R(PAY.PAIR)} at the base pay, the direct sum gives ${exact}`);
  process.exit(1);
}
const wantedPair = 1 + (1.02 - exact) * BETS * deals / K;
const candidates = [Math.floor(wantedPair * 100) / 100, Math.ceil(wantedPair * 100) / 100];
const boostPair = candidates.reduce((best, p) => (Math.abs(R(p) - 1.02) < Math.abs(R(best) - 1.02) ? p : best));
if (BOOST_PAY.PAIR !== boostPair) {
  console.error(`MISMATCH: the boost pair pay should be ${boostPair} (return ${(R(boostPair) * 100).toFixed(4)}%), but the game uses ${BOOST_PAY.PAIR}`);
  process.exit(1);
}

const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`Deals: ${deals} (every three-card set, then every ordered pair of community cards)`);
console.log(`Let It Ride, suggested strategy: return ${pct(exact)} over the three bets`);
console.log(`Let It Ride: the first bet stays on ${pct(firstStays / deals)} of deals, the second on ${pct(secondStays / deals)}`);
console.log(`Let It Ride Monte Carlo, ${N} deals: ${pct(sampleMean)}, within 4 standard errors of the exact figure`);
for (const [k, n] of Object.entries(byPay)) console.log(`  ${k.padEnd(14)} ${pct(n / deals)} of deals`);
console.log(`Let It Ride Boost, pair of tens or better pays ${boostPair} to 1: return ${pct(R(boostPair))}`);
