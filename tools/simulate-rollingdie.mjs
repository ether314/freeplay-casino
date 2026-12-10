// Exact check of Rolling Die: enumerates all 4^6 = 4,096 lists of six rolls (north, south, west, east) of a die and adds up what the distance of the total of the six top faces from 21 pays.
// Independent checks: (1) the die as a rotation, not as a list of faces: the die's orientation is a 3x3 rotation matrix acting on the vectors of its faces; each roll multiplies by a
// quarter-turn matrix about the east-west or north-south axis, and the top face is the face whose vector points up. A dynamic program over the 24 orientations and the running total, in exact BigInt, gives
// the same counts for every total from 9 to 33; (2) the distribution of totals is symmetric about 21 (a total s and 42 - s occur equally often: flipping every face to its opposite maps one to the other);
// (3) the mean total is 21 exactly (sum of totals / 4,096 = 21); (4) the nine band counts are 364, 756, 698, 598, 528, 392, 510, 214, 36 and add up to 4^6. The rule and the pays come from
// js/games/rollingdie-math.js, the code the game runs.
import { ROLLS, LISTS, MEAN, BANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, dirsOf, play, bandOf, returnFor } from '../js/games/rollingdie-math.js';

const count = Array(BANDS.length).fill(0);
const bySum = {};
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, totalSum = 0;
for (let id = 0; id < LISTS; id++) {
  n++;
  const g = play(dirsOf(id));
  bySum[g.sum] = (bySum[g.sum] || 0) + 1;
  count[bandOf(g.sum)]++;
  totalSum += g.sum;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// rotation matrices acting on the die's orientation: the die's own axes are x (east-west, faces 3 and 4), y (north-south, faces 2 and 5) and z (top-bottom, faces 1 and 6)
const mul = (A, B) => A.map((row, i) => B[0].map((_, j) => row.reduce((s, _, k) => s + A[i][k] * B[k][j], 0)));
const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
// the four quarter turns: north and south tip the die about the east-west axis, west and east about the north-south axis
const RN = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; // rotation taking the world vector +y to -z... applied to the die's orientation below
const RS = [[1, 0, 0], [0, 0, -1], [0, 1, 0]];
const RW = [[0, 0, -1], [0, 1, 0], [1, 0, 0]];
const RE = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];
const ROTS = [RN, RS, RW, RE];
// orientation matrix M: column c holds where the die's own axis c points in the world; the face on top is the one whose axis points straight up (row 2).
const topOf = (M) => {
  // the die's faces: +x face 3, -x face 4, +y face 2, -y face 5, +z face 1, -z face 6 (in the die's own frame)
  const faceFor = (axis, sign) => [[sign > 0 ? 3 : 4], [sign > 0 ? 2 : 5], [sign > 0 ? 1 : 6]][axis][0];
  for (let axis = 0; axis < 3; axis++) { const v = M[2][axis]; if (v === 1) return faceFor(axis, 1); if (v === -1) return faceFor(axis, -1); }
  return 0;
};
const key = (M) => M.flat().join(',');
let dp = new Map([[key(I) + '|0', { M: I, sum: 0, c: 1n }]]);
for (let r = 0; r < ROLLS; r++) {
  const nx = new Map();
  for (const { M, sum, c } of dp.values()) for (const R of ROTS) {
    const M2 = mul(R, M);
    const s2 = sum + topOf(M2);
    const k = key(M2) + '|' + s2;
    const e = nx.get(k); if (e) e.c += c; else nx.set(k, { M: M2, sum: s2, c });
  }
  dp = nx;
}
const dpBySum = {};
for (const { sum, c } of dp.values()) dpBySum[sum] = (dpBySum[sum] || 0n) + c;
const dpOk = Object.keys(bySum).length === Object.keys(dpBySum).length && Object.entries(bySum).every(([s, c]) => dpBySum[s] === BigInt(c));
const symOk = Object.entries(bySum).every(([s, c]) => bySum[42 - Number(s)] === c);
const meanOk = totalSum === MEAN * LISTS;
const okCount = n === LISTS && count.every((c, i) => c === COUNTS[i]) && dpOk && symOk && meanOk && count.reduce((a, b) => a + b) === LISTS;
console.log(`lists: ${n}; by distance of the total from 21 (${BANDS.join(' | ')}): ${count.join(', ')} (${okCount ? 'match the rotation-matrix dynamic program for every total 9 to 33; symmetric about 21; mean total exactly 21' : 'MISMATCH'})`);
console.log(`Rolling Die return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} lists; pays ${PAYS.join(', ')})`);
console.log(`Rolling Die Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Rolling Die Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Rolling Die Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== LISTS * 96 || boostBack !== LISTS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
