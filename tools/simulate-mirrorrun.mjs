// Exact check of Mirror Run: enumerates all 3^7 = 2,187 strings of seven symbols from three and adds up what the length of the longest mirror run (palindromic stretch) pays. The game finds
// it by expanding around every centre. Independent checks: (1) the longest palindromic substring is found again by a dynamic-programming table (pal[i][j] is true when the ends match and the inside
// is a palindrome) on every string, with the same leftmost start; (2) the strings whose whole length is a mirror number 3^ceil(7/2) = 81; (3) the strings with longest run 1 (no ABA and no AA in
// them) number 3 x 2 = 6, since each symbol must differ from the two before it; (4) the counts are 6, 120, 750, 522, 552, 156, 81. The rule and the pays come from js/games/mirrorrun-math.js,
// the code the game runs.
import { LENGTH, STRINGS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allStrings, longestMirror, returnFor } from '../js/games/mirrorrun-math.js';

const dpLongest = (s) => {
  const n = s.length;
  const pal = Array.from({ length: n }, () => new Array(n).fill(false));
  let best = { length: 1, start: 0 };
  for (let len = 1; len <= n; len++) for (let i = 0; i + len <= n; i++) {
    const j = i + len - 1;
    pal[i][j] = s[i] === s[j] && (len <= 2 || pal[i + 1][j - 1]);
    if (pal[i][j] && (len > best.length || (len === best.length && i < best.start))) best = { length: len, start: i };
  }
  return best;
};
const count = Array(LENGTH + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, dpOk = true;
for (const s of allStrings()) {
  n++;
  const m = longestMirror(s);
  const d = dpLongest(s);
  if (m.length !== d.length || m.start !== d.start) dpOk = false;
  count[m.length]++;
  back += returnFor(100, s);
  boostBack += returnFor(100, s, BOOST_PAYS);
  wildBack += returnFor(100, s, WILD_PAYS);
  boostWildBack += returnFor(100, s, BOOST_WILD_PAYS);
}
const okCount = n === STRINGS && count.every((c, i) => c === COUNTS[i]) && count[7] === 3 ** Math.ceil(LENGTH / 2) && count[1] === 3 * 2;
console.log(`strings: ${n}; by longest mirror run 1..7: ${count.slice(1).join(', ')} (${okCount ? 'match: 81 whole mirrors, 6 with none longer than 1' : 'MISMATCH'}); the dynamic-programming table agrees on every string: ${dpOk ? 'yes' : 'NO'}`);
console.log(`Mirror Run return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} strings; pays ${PAYS.slice(1).join(', ')})`);
console.log(`Mirror Run Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.slice(1).join(', ')})`);
console.log(`Mirror Run Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.slice(1).join(', ')})`);
console.log(`Mirror Run Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.slice(1).join(', ')})`);
if (!okCount || !dpOk || back !== STRINGS * 96 || boostBack !== STRINGS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
