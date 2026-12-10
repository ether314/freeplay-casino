// Exact check of Tower Moves: enumerates all 3^4 = 81 arrangements of four disks on three pegs and adds up what the fewest moves to build the tower on the right-hand
// peg pays. The fewest moves come from the recursion in js/games/towermoves-math.js; two independent checks: (1) a breadth-first search over the 81 arrangements,
// moving one top disk at a time onto a peg where it is smaller than the top disk (or onto an empty peg), from the finished tower, must give the same distance for
// every arrangement; (2) the solution the game plays (`solve`) must be a legal sequence of exactly that many moves ending in the finished tower. Known fact: the number
// of arrangements at distance d is 2 to the power of the number of 1 bits of d. The rule and the pays come from js/games/towermoves-math.js, the code the game runs.
import { DISKS, GOAL, STATES, COUNTS, BAND_LABELS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allStates, distance, solve, bandOf, returnFor } from '../js/games/towermoves-math.js';

// (1) breadth-first search from the finished tower
const key = (s) => s.join('');
const bfs = new Map([[key(Array(DISKS).fill(GOAL)), 0]]);
let frontier = [Array(DISKS).fill(GOAL)];
while (frontier.length) {
  const next = [];
  for (const s of frontier) {
    const top = [null, null, null];
    for (let d = DISKS - 1; d >= 0; d--) top[s[d]] = d; // the smallest disk on each peg is on top
    for (let from = 0; from < 3; from++) {
      const disk = top[from];
      if (disk === null) continue;
      for (let to = 0; to < 3; to++) {
        if (to === from || (top[to] !== null && top[to] < disk)) continue;
        const t = s.slice();
        t[disk] = to;
        if (!bfs.has(key(t))) { bfs.set(key(t), bfs.get(key(s)) + 1); next.push(t); }
      }
    }
  }
  frontier = next;
}
const byMoves = Array(16).fill(0), byBand = Array(5).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, bfsOk = true, solveOk = true;
for (const s of allStates()) {
  n++;
  const d = distance(s);
  if (bfs.get(key(s)) !== d) bfsOk = false;
  // (2) replay the game's solution move by move
  const cur = s.slice();
  const moves = solve(s);
  for (const m of moves) {
    const onFrom = cur.map((p, i) => (p === m.from ? i : -1)).filter((i) => i >= 0);
    const onTo = cur.map((p, i) => (p === m.to ? i : -1)).filter((i) => i >= 0);
    if (cur[m.disk] !== m.from || Math.min(...onFrom) !== m.disk || (onTo.length && Math.min(...onTo) < m.disk)) solveOk = false;
    cur[m.disk] = m.to;
  }
  if (moves.length !== d || !cur.every((p) => p === GOAL)) solveOk = false;
  byMoves[d]++;
  byBand[bandOf(d)]++;
  back += returnFor(100, s);
  boostBack += returnFor(100, s, BOOST_PAYS);
  wildBack += returnFor(100, s, WILD_PAYS);
  boostWildBack += returnFor(100, s, BOOST_WILD_PAYS);
}
const popcount = (x) => x.toString(2).split('1').length - 1;
const okCount = n === STATES && byMoves.every((c, d) => c === 2 ** popcount(d)) && byBand.every((c, i) => c === COUNTS[i]) && bfs.size === STATES;
console.log(`arrangements: ${n}; by fewest moves 0..15: ${byMoves.join(', ')} (${okCount ? 'each is 2^popcount(d)' : 'MISMATCH'}); by band ${BAND_LABELS.map((l, i) => byBand[i]).join(', ')}; breadth-first search agrees: ${bfsOk ? 'yes' : 'NO'}; the played solution is legal and shortest: ${solveOk ? 'yes' : 'NO'}`);
console.log(`Tower Moves return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} arrangements; pays ${PAYS.join(', ')})`);
console.log(`Tower Moves Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Tower Moves Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Tower Moves Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || !bfsOk || !solveOk || back !== 7776 || boostBack !== 8262 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
