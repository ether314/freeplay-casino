// Exact check of Nim Heaps: enumerates all 7^3 = 343 positions of three heaps of 1 to 7 sticks and adds up what the band of the game's winning move pays. The game finds winning
// moves with the nim-sum rule (js/games/nimheaps-math.js). Independent check: a brute-force search of the whole game. A position is lost for the player to move if every move leads
// to a position that is won for the other player (taking the last stick wins), computed by memoized recursion over all positions with up to 7 sticks a heap; a move is winning
// when it leads to a lost position. The set of winning moves found that way must equal the nim-sum rule's on every position, and so must the smallest one. The rule and the
// pays come from js/games/nimheaps-math.js, the code the game runs.
import { POSITIONS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allPositions, winningMoves, bestMove, bandOf, returnFor } from '../js/games/nimheaps-math.js';

const memo = new Map();
const lostFor = (h) => { // true when the player to move loses with best play (normal play: taking the last stick wins)
  const s = [...h].sort((a, b) => a - b);
  const k = s.join();
  if (memo.has(k)) return memo.get(k);
  let lost = true;
  if (s.every((x) => x === 0)) lost = true; // no sticks: the player to move has already lost, the other took the last stick
  else outer: for (let i = 0; i < s.length; i++) for (let take = 1; take <= s[i]; take++) {
    const t = s.slice();
    t[i] -= take;
    if (lostFor(t)) { lost = false; break outer; }
  }
  memo.set(k, lost);
  return lost;
};
const count = Array(8).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, searchOk = true;
for (const p of allPositions()) {
  n++;
  const brute = [];
  p.forEach((x, heap) => { for (let take = 1; take <= x; take++) { const t = p.slice(); t[heap] -= take; if (lostFor(t)) brute.push({ heap, take }); } });
  const rule = winningMoves(p);
  const key = (m) => `${m.heap}:${m.take}`;
  if (brute.map(key).sort().join() !== rule.map(key).sort().join()) searchOk = false;
  if (lostFor(p) !== (rule.length === 0)) searchOk = false;
  const m = bestMove(p);
  if (m && m.take !== Math.min(...brute.map((x) => x.take))) searchOk = false;
  count[bandOf(p)]++;
  back += returnFor(100, p);
  boostBack += returnFor(100, p, BOOST_PAYS);
  wildBack += returnFor(100, p, WILD_PAYS);
  boostWildBack += returnFor(100, p, BOOST_WILD_PAYS);
}
const okCount = n === POSITIONS && count.every((c, i) => c === COUNTS[i]) && COUNTS.reduce((a, b) => a + b) === POSITIONS;
console.log(`positions: ${n}; by band (lost, then smallest winning move takes 1..7): ${count.join(', ')} (${okCount ? 'match' : 'MISMATCH'}); the game-tree search finds the same winning moves and lost positions as the nim-sum rule: ${searchOk ? 'yes' : 'NO'}`);
console.log(`Nim Heaps return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} positions; pays ${PAYS.join(', ')})`);
console.log(`Nim Heaps Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Nim Heaps Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Nim Heaps Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !searchOk || back !== 32928 || boostBack !== 34986 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
