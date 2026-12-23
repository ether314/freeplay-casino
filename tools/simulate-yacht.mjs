// The return of Yacht with best play. (1) Exact fractions: every position solved with whole numbers (BigInt, scaled by 6^15), trying all 32 holds of
// every hand. (2) The game's own floating-point solve() agrees. (3) 2,000,000 rounds played with bestHold() come within four standard errors. It also
// prints two simple ways of playing. Rules and pays: js/games/yacht-math.js.
import { PAYS, BOOST_PAYS, payOf, handOf, solve, bestHold, SETS, keyOf } from '../js/games/yacht-math.js';

let ok = true;
const fail = (m) => { ok = false; console.log('MISMATCH: ' + m); };
const FIVE = SETS[5].map((s) => s.dice);
const INDEX = new Map(FIVE.map((d, i) => [d.join(''), i]));
const holdsOf = FIVE.map((dice) => {
  const seen = new Set();
  for (let m = 0; m < 32; m++) seen.add(dice.filter((_, i) => m & (1 << i)).join(''));
  return [...seen];
});
const outcomes = new Map();
for (let k = 0; k <= 5; k++) for (const h of SETS[k]) outcomes.set(h.dice.join(''), SETS[5 - k].map((r) => [INDEX.get(keyOf([...h.dice, ...r.dice])), BigInt(Math.round(r.ways))]));

const SCALE = 6n ** 15n;
/** The exact return (hundredths of the stake x SCALE); `rule` picks one hold, or null takes the best. */
function exact(pays, rule) {
  let next = FIVE.map((d) => BigInt(Math.round(payOf(d, pays) * 100)) * SCALE);
  const value = (key) => {
    let v = 0n;
    for (const [hand, ways] of outcomes.get(key)) v += ways * next[hand];
    const den = 6n ** BigInt(5 - key.length);
    if (v % den !== 0n) fail('a division lost a digit');
    return v / den;
  };
  for (let r = 1; r <= 2; r++) {
    const memo = new Map();
    const get = (key) => memo.get(key) ?? memo.set(key, value(key)).get(key);
    next = FIVE.map((d, i) => (rule ? get(rule(d)) : holdsOf[i].reduce((top, key) => { const v = get(key); return v > top ? v : top; }, -1n)));
  }
  return value('');
}
const percent = (x) => Number((x * 1000000n) / (100n * SCALE)) / 10000;
/** A simple way to play: keep a straight or five alike whole, else keep the biggest group (the higher face on a tie). */
const biggestGroup = (dice) => {
  if (handOf(dice) === 'straight' || handOf(dice) === 'yacht') return keyOf(dice);
  const count = (f) => dice.filter((d) => d === f).length;
  const face = [6, 5, 4, 3, 2, 1].reduce((a, f) => (count(f) > count(a) ? f : a), 6);
  return String(face).repeat(count(face));
};

let seed = 20261223;
const die = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return 1 + Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * 6); };
const N = 2000000;

for (const [name, pays] of [['Yacht', PAYS], ['Yacht Boost', BOOST_PAYS]]) {
  const bestExact = percent(exact(pays, null));
  const solved = solve(pays);
  if (Math.abs(solved.start * 100 - bestExact) > 0.001) fail(`${name}: solve() gives ${(solved.start * 100).toFixed(4)}%, exact ${bestExact}%`);
  const memo = [null, new Map(), new Map()];
  let sum = 0, squares = 0, yachts = 0;
  for (let n = 0; n < N; n++) {
    const dice = [die(), die(), die(), die(), die()];
    for (let left = 2; left >= 1; left--) {
      dice.sort((a, b) => a - b);
      const key = dice.join('');
      let holds = memo[left].get(key);
      if (!holds) memo[left].set(key, (holds = bestHold(solved, dice, left)));
      for (let i = 0; i < 5; i++) if (!holds[i]) dice[i] = die();
    }
    const pay = payOf(dice, pays);
    sum += pay;
    squares += pay * pay;
    if (dice.every((d) => d === dice[0])) yachts++;
  }
  const mean = sum / N;
  const se = Math.sqrt((squares / N - mean * mean) / N);
  if (Math.abs(mean - bestExact / 100) > 4 * se) fail(`${name}: ${N} rounds ${(mean * 100).toFixed(3)}%, exact ${bestExact}%`);
  console.log(`${name}: Yacht ${pays.yacht}×, four of a kind ${pays.four}×, straight ${pays.straight}×, full house ${pays.full}×; ${bestExact.toFixed(4)}% with best play, ${percent(exact(pays, biggestGroup)).toFixed(4)}% keeping the biggest group, ${percent(exact(pays, () => '')).toFixed(4)}% never holding; five alike in ${((yachts / N) * 100).toFixed(2)}% of rounds`);
}
console.log(`yacht: ${ok ? 'exact fractions, the game’s solver and ' + N.toLocaleString('en-US') + ' played rounds agree' : 'CHECKS FAILED'}`);
if (!ok) process.exit(1);
