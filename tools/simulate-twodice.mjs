// Exact check of Two Dice Total: enumerates all 36 rolls and every total a player can bet on.
// Payouts come from js/games/twodice-math.js, the same code the game runs. Stake of 100 units ($1.00).
import { TOTALS, ways, returnFor, BOOST_NUM } from '../js/games/twodice-math.js';

const STAKE = 100;
let rolls = 0;
const counts = new Map();
for (let a = 1; a <= 6; a++)
  for (let b = 1; b <= 6; b++) {
    rolls++;
    counts.set(a + b, (counts.get(a + b) || 0) + 1);
  }
let rtpSum = 0;
console.log('total  ways  pays (units returned on $1.00)  chance');
for (const t of TOTALS) {
  const n = counts.get(t) || 0;
  if (n !== ways(t)) throw new Error(`ways mismatch at ${t}`);
  const ret = returnFor(STAKE, t);
  // Expected return for a bet on t: each roll that makes t returns `ret`; the others return 0.
  rtpSum += (n * ret) / rolls;
  console.log(`${String(t).padStart(5)}  ${String(n).padStart(4)}  ${String(ret).padStart(6)}  (${(ret / 100).toFixed(2)}×)  ${((n / rolls) * 100).toFixed(2)}%`);
}
// A player chooses one total, so the return for each total is its own value. The table gives the same 96% for each call.
const worst = Math.min(...TOTALS.map((t) => (ways(t) * returnFor(STAKE, t)) / rolls / STAKE));
const best = Math.max(...TOTALS.map((t) => (ways(t) * returnFor(STAKE, t)) / rolls / STAKE));
console.log(`return per total: lowest ${(worst * 100).toFixed(4)}%, highest ${(best * 100).toFixed(4)}% (target 96%, rounded down to whole cents)`);

// Player-favoured variant: the same totals on the boosted numerator. Each total's return is ways/36 × payout (stake 100).
const boostReturns = TOTALS.map((t) => (ways(t) * returnFor(100, t, BOOST_NUM)) / rolls / STAKE * 100);
console.log(`Two Dice Total Boost return per total: lowest ${Math.min(...boostReturns).toFixed(4)}%, highest ${Math.max(...boostReturns).toFixed(4)}% (target 102%, rounded down to whole cents)`);
