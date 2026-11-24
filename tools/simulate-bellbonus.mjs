// Exact check of Bell Bonus. The base spin enumerates all 8,000 reel stops. Three bells trigger one free spin on the same
// reels, which pays the same as a base spin and cannot retrigger, so each bell stop adds one more full pass of the reels.
// Expected return per spin = (S + B × S / 8000) / 8000, where S is the summed payout over all stops and B the bell stops.
// The boost changes only the lone first-reel cherry pay; its two-decimal pay is the one closest to 102%, and the game must use it.
// The rules come from js/games/bellbonus-math.js, the same code the game runs.
import { STRIP, STOPS, PAY, BOOST_PAY, returnFor, isBellTrigger } from '../js/games/bellbonus-math.js';

const n = STOPS ** 3;
/** Returns the base and free-spin-included return per spin, over every reel stop, for a pay table. */
function returnsFor(pays) {
  let S = 0; // units returned over all base stops, for a stake of 100 units
  let B = 0; // stops with three bells
  for (const a of STRIP)
    for (const b of STRIP)
      for (const c of STRIP) {
        const row = [a, b, c];
        S += returnFor(100, row, pays);
        if (isBellTrigger(row)) B++;
      }
  const base = S / 100 / n;
  return { base, withFree: (S + (B * S) / n) / 100 / n, B };
}

const base = returnsFor(PAY);
if (Math.abs(base.base - 0.9570) > 0.0001 || Math.abs(base.withFree - 0.960275) > 1e-6) {
  console.error(`MISMATCH: base return ${base.withFree}, expected 96.0275%`);
  process.exit(1);
}

// The boost pay: the two-decimal first-cherry pay whose return (free spin included) is closest to 102%.
let best = null;
for (let cents = 350; cents <= 370; cents++) {
  const pay = cents / 100;
  const r = returnsFor({ ...PAY, firstCherry: pay }).withFree;
  if (best === null || Math.abs(r - 1.02) < Math.abs(best.r - 1.02)) best = { pay, r };
}
if (BOOST_PAY.firstCherry !== best.pay) {
  console.error(`MISMATCH: the boost first-cherry pay should be ${best.pay}, but the game uses ${BOOST_PAY.firstCherry}`);
  process.exit(1);
}
const boost = returnsFor(BOOST_PAY);

const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`reel stops ${n}; bell triggers ${base.B} (${((base.B / n) * 100).toFixed(4)}%)`);
console.log(`base return ${pct(base.base)}; with the free spin ${pct(base.withFree)}`);
console.log(`Bell Bonus Boost, lone first-reel cherry ${BOOST_PAY.firstCherry} to 1: return ${pct(boost.withFree)} with the free spin`);
