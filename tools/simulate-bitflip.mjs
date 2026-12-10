// Exact check of Bit Flip Lights: enumerates all 9^4 = 6,561 lists of four presses on a 3x3 grid of lights (a press flips the cell and its four neighbors) and adds up what the number of
// lights on at the end pays. Independent checks: (1) an exact XOR convolution: the number of press lists ending in each of the 512 light patterns is the inverse Walsh-Hadamard transform
// of F(s)^4, where F(s) is the sum over the 9 cells of (-1)^popcount(s & mask(cell)) (the transform of one press), in exact integers, and it matches the enumeration pattern by pattern;
// (2) the order of presses does not matter: every list gives the same pattern as the same list sorted; (3) pressing a cell twice cancels, so the lists with two equal presses end as
// the other two presses alone; (4) 9 lights on never happens in four presses; (5) the counts are 225, 96, 192, 1,024, 1,920, 1,424, 848, 736, 96. The rule and the pays come from
// js/games/bitflip-math.js, the code the game runs.
import { CELLS, PRESSES, LISTS, MASKS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allLists, run, popcount, returnFor } from '../js/games/bitflip-math.js';

const count = Array(CELLS + 1).fill(0);
const byPattern = new Array(512).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, orderOk = true, cancelOk = true;
for (const l of allLists()) {
  n++;
  const r = run(l);
  count[r.lit]++;
  byPattern[r.mask]++;
  if (run([...l].sort((a, b) => a - b)).mask !== r.mask) orderOk = false;
  if (l[0] === l[1] && run(l.slice(2)).mask !== r.mask) cancelOk = false;
  back += returnFor(100, l, PAYS);
  boostBack += returnFor(100, l, BOOST_PAYS);
  wildBack += returnFor(100, l, WILD_PAYS);
  boostWildBack += returnFor(100, l, BOOST_WILD_PAYS);
}
// exact XOR convolution by the Walsh-Hadamard transform, in BigInt
const F = Array.from({ length: 512 }, (_, s) => MASKS.reduce((acc, m) => acc + (popcount(s & m) % 2 ? -1 : 1), 0));
const G = F.map((f) => BigInt(f) ** BigInt(PRESSES));
const inv = Array.from({ length: 512 }, (_, t) => G.reduce((acc, g, s) => acc + (popcount(s & t) % 2 ? -g : g), 0n) / 512n);
const whOk = inv.every((v, t) => Number(v) === byPattern[t]);
const okCount = n === LISTS && count.every((c, i) => c === COUNTS[i]) && count[9] === 0 && whOk && orderOk && cancelOk && count.reduce((a, b) => a + b) === LISTS;
console.log(`press lists: ${n}; by lights on 0..9: ${count.join(', ')} (${okCount ? 'match; the Walsh-Hadamard count agrees on all 512 patterns, order does not matter, repeated presses cancel' : 'MISMATCH'})`);
console.log(`Bit Flip Lights return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} lists; pays by lights on 0 to 8: ${PAYS.slice(0, 9).join(', ')})`);
console.log(`Bit Flip Lights Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.slice(0, 9).join(', ')})`);
console.log(`Bit Flip Lights Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(0, 9).join(', ')})`);
console.log(`Bit Flip Lights Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(0, 9).join(', ')})`);
if (!okCount || back !== LISTS * 96 || boostBack !== LISTS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
