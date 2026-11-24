// Exact check of Crown Wild Triple: enumerates all 20 × 20 × 20 = 8,000 reel stops on one payline.
// The strips, wild rule and paytable come from js/games/wildtriple-math.js, the same code the game runs.
// The base returns 95.9000%. The boost changes only the three-cherries pay: it is the two-decimal pay whose return is closest to 102%,
// and the game must use that pay.
import { STRIP, STOPS, PAY, BOOST_PAY, returnFor, profitFor } from '../js/games/wildtriple-math.js';

const n = STOPS ** 3;
/** Returns the summed units over all stops for a pay table (stake 100) and the winning-stop count. */
function totals(pay) {
  let back = 0;
  let wins = 0;
  for (const a of STRIP)
    for (const b of STRIP)
      for (const c of STRIP) {
        const row = [a, b, c];
        if (profitFor(row, pay) > 0) wins++;
        back += returnFor(100, row, pay); // stake of 100 units
      }
  return { ret: back / 100 / n, wins };
}

const base = totals(PAY);
if (Math.abs(base.ret - 0.959) > 1e-12) {
  console.error(`MISMATCH: base return ${base.ret}, expected 95.9000%`);
  process.exit(1);
}

// The boost pay: the two-decimal three-cherries pay whose return is closest to 102%.
let best = null;
for (let cents = 1700; cents <= 1900; cents++) {
  const pay = cents / 100;
  const r = totals({ ...PAY, cherry: pay }).ret;
  if (best === null || Math.abs(r - 1.02) < Math.abs(best.r - 1.02)) best = { pay, r };
}
if (BOOST_PAY.cherry !== best.pay) {
  console.error(`MISMATCH: the boost cherry pay should be ${best.pay}, but the game uses ${BOOST_PAY.cherry}`);
  process.exit(1);
}
const boost = totals(BOOST_PAY);

const pct = (x) => (x * 100).toFixed(4) + '%';
console.log(`reel stops: ${n} (${STOPS} per reel); winning stops ${base.wins} (${((base.wins / n) * 100).toFixed(3)}%)`);
console.log(`Crown Wild Triple return: ${pct(base.ret)}  (pays ${JSON.stringify(PAY)})`);
console.log(`Crown Wild Triple Boost, three cherries ${BOOST_PAY.cherry} to 1: return ${pct(boost.ret)}`);
