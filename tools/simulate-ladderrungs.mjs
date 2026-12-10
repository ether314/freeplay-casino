// Exact check of Ladder Rungs: enumerates all 6^5 = 7,776 rolls of five dice in order, finds the longest climb (a run of side-by-side dice, each higher than the one before) and adds up what each roll pays.
// Independent checks: (1) the counts agree with a dynamic program over the five positions (state: last face, current climb, longest climb) in BigInt, which never looks at a roll; (2) the number of rolls
// with a longest climb of at most k agrees with a transfer count of sequences whose every rising run is shorter than k + 1; (3) the lit dice are one rising run of the longest length (none when there is no
// climb). The rule and the pays come from js/games/ladderrungs-math.js, the code the game runs.
import { ROLLS, HANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, LENGTHS, handOf, climbOf, rollOf, scoringAt, returnFor } from '../js/games/ladderrungs-math.js';

const count = Array(HANDS.length).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, litOk = true;
for (let id = 0; id < ROLLS; id++) {
  n++;
  const d = rollOf(id);
  const h = handOf(d);
  count[h]++;
  const lit = scoringAt(d);
  { const lit2 = lit; const c = climbOf(d); if (lit2.length !== (c.len < 2 ? 0 : c.len) || lit2.some((p, j) => p !== c.start + j || (j > 0 && d[p] <= d[p - 1]))) litOk = false; }
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// DP: ways[last][cur][best] after each position.
let st = new Map();
const key = (l, c, b) => `${l},${c},${b}`;
for (let f = 1; f <= 6; f++) st.set(key(f, 1, 1), 1n);
for (let pos = 1; pos < 5; pos++) {
  const nx = new Map();
  for (const [k, v] of st) {
    const [l, c, b] = k.split(',').map(Number);
    for (let f = 1; f <= 6; f++) {
      const c2 = f > l ? c + 1 : 1;
      const k2 = key(f, c2, Math.max(b, c2));
      nx.set(k2, (nx.get(k2) || 0n) + v);
    }
  }
  st = nx;
}
const dp = {};
for (const [k, v] of st) { const b = Number(k.split(',')[2]); dp[b] = (dp[b] || 0n) + v; }
// transfer count of sequences whose every rising run has length at most m
const atMost = (m) => {
  let s2 = new Map();
  for (let f = 1; f <= 6; f++) s2.set(`${f},1`, 1n);
  for (let pos = 1; pos < 5; pos++) {
    const n2 = new Map();
    for (const [k, v] of s2) {
      const [l, c] = k.split(',').map(Number);
      for (let f = 1; f <= 6; f++) {
        const c2 = f > l ? c + 1 : 1;
        if (c2 > m) continue;
        n2.set(`${f},${c2}`, (n2.get(`${f},${c2}`) || 0n) + v);
      }
    }
    s2 = n2;
  }
  return [...s2.values()].reduce((a2, b2) => a2 + b2, 0n);
};
const mnOk = LENGTHS.every((len, i) => dp[len] === BigInt(COUNTS[i]) && atMost(len) - (len > 1 ? atMost(len - 1) : 0n) === BigInt(COUNTS[i]));
const okCount = n === ROLLS && count.every((c, i) => c === COUNTS[i]) && mnOk && litOk && count.reduce((a, b) => a + b) === ROLLS;
console.log(`rolls: ${n}; by longest climb (${HANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the dynamic program and the run-length transfer count; the lit dice are the longest climb' : 'MISMATCH'})`);
console.log(`Ladder Rungs return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rolls; pays ${PAYS.join(', ')})`);
console.log(`Ladder Rungs Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Ladder Rungs Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Ladder Rungs Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== ROLLS * 96 || boostBack !== ROLLS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
