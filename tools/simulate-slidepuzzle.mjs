// Exact check of Slide Puzzle: enumerates all 360 solvable arrangements of the 2 by 3 sliding puzzle and adds up what the fewest moves to solve each pays. The game finds the
// fewest moves with a breadth-first search outward from the solved board; here three independent checks: (1) a parity test: an arrangement of the tiles can be solved exactly
// when it has an even number of inversions (pairs of tiles in the wrong order, the blank not counted), true for 360 of the 720 arrangements, and those are exactly the ones the search
// reached; (2) each arrangement's fewest moves are found again by IDA* with the Manhattan-distance heuristic; (3) the game's own solution is replayed slide by slide and must
// reach the solved board in exactly that many slides, each a legal slide. Known fact: the hardest arrangements need 21 moves. The rule and the pays come from
// js/games/slidepuzzle-math.js, the code the game runs.
import { POSITIONS, MAX_MOVES, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, GOAL, allStates, movesFor, solve, slide, bandOf, returnFor } from '../js/games/slidepuzzle-math.js';

const key = (s) => s.join('');
const inversions = (s) => { const t = s.filter((x) => x); let n = 0; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (t[i] > t[j]) n++; return n; };
const NEXT = [[1, 3], [0, 2, 4], [1, 5], [0, 4], [1, 3, 5], [2, 4]];
const manhattan = (s) => { let d = 0; s.forEach((tile, i) => { if (!tile) return; const g = tile - 1; d += Math.abs(Math.floor(i / 3) - Math.floor(g / 3)) + Math.abs((i % 3) - (g % 3)); }); return d; };
const ida = (start) => {
  let bound = manhattan(start);
  for (;;) {
    let next = Infinity;
    const go = (s, g, prev) => {
      const f = g + manhattan(s);
      if (f > bound) { next = Math.min(next, f); return false; }
      if (key(s) === key(GOAL)) return true;
      for (const j of NEXT[s.indexOf(0)]) { if (j === prev) continue; if (go(slide(s, j), g + 1, s.indexOf(0))) return true; }
      return false;
    };
    if (go(start, 0, -1)) return bound;
    bound = next;
  }
};
// (1) all 720 arrangements, the solvable ones by parity
const perms = [];
const a = [0, 1, 2, 3, 4, 5];
(function go(k) { if (k === 6) { perms.push(a.slice()); return; } for (let i = k; i < 6; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; } })(0);
const even = new Set(perms.filter((p) => inversions(p) % 2 === 0).map(key));
const found = new Set(allStates().map(key));
const parityOk = perms.length === 720 && even.size === POSITIONS && found.size === POSITIONS && [...found].every((k) => even.has(k));

const byMoves = Array(MAX_MOVES + 1).fill(0), byBand = Array(6).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, idaOk = true, replayOk = true;
for (const s of allStates()) {
  n++;
  const m = movesFor(s);
  if (ida(s) !== m) idaOk = false;
  let cur = s.slice();
  const plan = solve(s);
  for (const j of plan) { if (!NEXT[cur.indexOf(0)].includes(j)) replayOk = false; cur = slide(cur, j); }
  if (plan.length !== m || key(cur) !== key(GOAL)) replayOk = false;
  byMoves[m]++;
  byBand[bandOf(m)]++;
  back += returnFor(100, s);
  boostBack += returnFor(100, s, BOOST_PAYS);
  wildBack += returnFor(100, s, WILD_PAYS);
  boostWildBack += returnFor(100, s, BOOST_WILD_PAYS);
}
const expect = [1, 2, 3, 5, 6, 7, 10, 12, 12, 16, 23, 25, 28, 39, 44, 40, 29, 21, 18, 12, 6, 1];
const okCount = n === POSITIONS && byMoves.every((c, i) => c === expect[i]) && byBand.every((c, i) => c === COUNTS[i]) && byMoves[MAX_MOVES] > 0;
console.log(`arrangements: ${n}; by fewest moves 0..21: ${byMoves.join(', ')} (${okCount ? 'match, the hardest need 21' : 'MISMATCH'}); by band ${byBand.join(', ')}; solvable by parity (even inversions) = reached by the search: ${parityOk ? 'yes' : 'NO'}; IDA* with Manhattan distance agrees: ${idaOk ? 'yes' : 'NO'}; the played solution is legal and shortest: ${replayOk ? 'yes' : 'NO'}`);
console.log(`Slide Puzzle return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} arrangements; pays ${PAYS.join(', ')})`);
console.log(`Slide Puzzle Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Slide Puzzle Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Slide Puzzle Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !parityOk || !idaOk || !replayOk || back !== 34560 || boostBack !== 36720 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
