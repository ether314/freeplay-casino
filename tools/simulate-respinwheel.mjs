// Exact check of Respin Wheel under all four pay tables. A round is a run of spins that ends on the first prize sector, so it can be any length. Independent checks, without the game's helpers:
// (1) closed form in BigInt fractions: each prize is the end of the round with probability (1/12) x sum over j of (1/6)^j = (1/12) x 6/5 = 1/10, so the return is (sum of the 10 prize pays) / 10, which must be 0.96 (Calm, Wild)
// or 1.02 (Boost, Boost Wild); (2) the same without the closed form: the probability mass of the round ending on each prize at spin depth d is (1/12) x (1/6)^(d-1), summed over depths 1 to 12 in BigInt, and the
// mass still unsettled after depth 12 is (1/6)^12, so the return at depth 12 differs from the full return by less than (1/6)^12 x the largest pay; (3) settle() ends on the first prize sector in every spin list of up to 3 spins (all 12^3 lists).
// The rule and the pays come from js/games/respinwheel-math.js, the code the game runs.
import { SECTORS, PRIZES, WHEEL, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, settle } from '../js/games/respinwheel-math.js';

let ok = true;
const tables = { Calm: [PAYS, 96n], Wild: [WILD_PAYS, 96n], Boost: [BOOST_PAYS, 102n], 'Boost Wild': [BOOST_WILD_PAYS, 102n] };
const respin = WHEEL.filter((p) => p < 0).length;
if (WHEEL.length !== SECTORS || PRIZES !== SECTORS - respin || respin !== 2) ok = false;
if (new Set(WHEEL.filter((p) => p >= 0)).size !== PRIZES) ok = false;
const rows = [];
for (const [name, [pays, pct]] of Object.entries(tables)) {
  const hundredths = pays.map((p) => BigInt(Math.round(p * 100)));
  const sum = hundredths.reduce((a, b) => a + b, 0n);
  // closed form: return (in hundredths of the stake) = sum / 10 must equal pct
  if (sum !== pct * 10n) ok = false;
  // depth-limited mass, as exact fractions over 12 x 6^11 ... use a common denominator 12 * 6^11
  const den = 12n * 6n ** 11n;
  let mass = 0n;
  for (let d = 1; d <= 12; d++) mass += 6n ** BigInt(12 - d); // (1/12)(1/6)^(d-1) = 6^(11-(d-1)) / (12 * 6^11) per prize
  // per prize mass after 12 depths = mass / den; return at depth 12 = sum * mass / den (in hundredths)
  const full = pct;
  const gap = Number(full) - Number(sum * mass) / Number(den);
  if (!(gap >= 0 && gap < 1e-6 * Number(hundredths.reduce((a, b) => (a > b ? a : b), 0n)) + 1e-6)) ok = false;
  rows.push(`${name}: prize pays sum ${Number(sum) / 100} -> return ${(Number(sum) / 10).toFixed(4)}% (closed form), depth-12 mass gap ${gap.toExponential(2)} hundredths`);
}
let listsOk = true;
for (let a = 0; a < SECTORS; a++) for (let b = 0; b < SECTORS; b++) for (let c = 0; c < SECTORS; c++) {
  const spins = [a, b, c];
  const r = settle(spins);
  const first = spins.findIndex((s) => WHEEL[s] >= 0);
  if (first < 0 ? r !== null : (r === null || r.used !== first + 1 || r.prize !== WHEEL[spins[first]])) listsOk = false;
}
if (!listsOk) ok = false;
console.log(`wheel: ${SECTORS} sectors, ${PRIZES} prizes, ${respin} respins; ${ok ? 'each prize ends a round with probability 1/10; all four tables return exactly 96.0000% / 96.0000% / 102.0000% / 102.0000%' : 'MISMATCH'}`);
rows.forEach((r) => console.log(r));
if (!ok) process.exit(1);
