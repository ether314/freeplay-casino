// Exact check of Baccarat (punto banco) with an endless deck. It walks every possible sequence of cards the hand can
// draw (with its probability), using the same rules as js/games/baccarat-rules.js, and adds up the return per bet.
// Then it plays a million hands with Math.random through the same code, as a cross-check on the enumeration.
//
// Usage: node tools/simulate-baccarat.mjs
import { play, RETURN, BOOST_RETURN, PUSH_RETURN } from '../js/games/baccarat-rules.js';

// Each card: rank 1..13 with probability 1/13. The rules only use the value, so value 0 has weight 4/13 (ten and faces).
const WEIGHT = [4, 1, 1, 1, 1, 1, 1, 1, 1, 1]; // index = value 0..9 => weight out of 13 (4 + 9 = 13)
const NEED = Symbol('need');

const pct = (x) => (x * 100).toFixed(4) + '%';

// Exact distribution over winners: each draw the hand needs is a branch; a finished hand is a leaf.
const exact = { player: 0, banker: 0, tie: 0 };
let leaves = 0;
function walk(seq, prob) {
  let k = 0;
  let result;
  try {
    result = play(() => {
      if (k < seq.length) return seq[k++];
      throw NEED;
    });
  } catch (e) {
    if (e !== NEED) throw e;
    for (let v = 0; v <= 9; v++) if (WEIGHT[v]) walk([...seq, v], prob * (WEIGHT[v] / 13));
    return;
  }
  exact[result.winner] += prob;
  leaves++;
}
walk([], 1);

const total = exact.player + exact.banker + exact.tie;
console.log(`Hands enumerated: ${leaves.toLocaleString('en-US')} leaves, probability total ${total.toFixed(12)}`);
console.log(`Player wins ${pct(exact.player)}, Banker wins ${pct(exact.banker)}, Tie ${pct(exact.tie)}`);

const rtp = {
  player: exact.player * RETURN.player + exact.tie * PUSH_RETURN,
  banker: exact.banker * RETURN.banker + exact.tie * PUSH_RETURN,
  tie: exact.tie * RETURN.tie,
};
console.log(`Return, Player bet (1:1, a tie pushes):     ${pct(rtp.player)}`);
console.log(`Return, Banker bet (0.95:1, a tie pushes):  ${pct(rtp.banker)}`);
console.log(`Return, Tie bet (8:1):                      ${pct(rtp.tie)}`);

const boost = {
  player: exact.player * BOOST_RETURN.player + exact.tie * PUSH_RETURN,
  banker: exact.banker * BOOST_RETURN.banker + exact.tie * PUSH_RETURN,
  tie: exact.tie * BOOST_RETURN.tie,
};
console.log(`Boost return, Player bet (1.07:1, a tie pushes): ${pct(boost.player)}`);
console.log(`Boost return, Banker bet (1.02:1, a tie pushes): ${pct(boost.banker)}`);
console.log(`Boost return, Tie bet (9.69:1):                  ${pct(boost.tie)}`);

// Monte Carlo through the same rules: a cross-check that the rules code does what the enumeration assumes.
const N = 1_000_000;
const sim = { player: 0, banker: 0, tie: 0 };
const randomValue = () => {
  const r = Math.floor(Math.random() * 13) + 1;
  return r >= 10 ? 0 : r;
};
for (let i = 0; i < N; i++) sim[play(randomValue).winner]++;
const simP = sim.player / N, simB = sim.banker / N, simT = sim.tie / N;
const maxDiff = Math.max(Math.abs(simP - exact.player), Math.abs(simB - exact.banker), Math.abs(simT - exact.tie));
console.log(`Monte Carlo (${N.toLocaleString('en-US')} hands): Player ${pct(simP)}, Banker ${pct(simB)}, Tie ${pct(simT)}`);
console.log(`Largest gap from the exact odds: ${(maxDiff * 100).toFixed(3)} points (expect under 0.2)`);
if (maxDiff > 0.002) {
  console.error('MISMATCH: the simulation disagrees with the enumeration');
  process.exit(1);
}
