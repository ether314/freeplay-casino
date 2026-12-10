// Exact check of Bead String: enumerates all 2^12 = 4,096 strings of twelve two-colored beads, finds each necklace's period and whether it has a mirror axis, and adds up what the pair pays.
// Independent checks: (1) strings with exact period d: sum over e | d of mu(d/e) 2^e (Moebius inversion), giving 2, 2, 6, 12, 54 and 4,020 for d = 1, 2, 3, 4, 6, 12, in exact integers; (2) the dihedral
// orbit method, written separately from the axis test: a necklace has a mirror exactly when its orbit under the 24 turns and flips has the same number of different strings as its orbit under
// the 12 turns alone (the flips add nothing new); (3) the six reflections through two beads fix 2^7 = 128 strings each and the six through two gaps fix 2^6 = 64 each, checked by counting;
// (4) the eight counts are 3,048, 972, 42, 12, 12, 6, 2, 2 and add up to 2^12. The rule and the pays come from js/games/beadstring-math.js, the code the game runs.
import { BEADS, STRINGS, BANDS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, beadsOf, outcomeOf, returnFor } from '../js/games/beadstring-math.js';

const count = Array(BANDS.length).fill(0);
const byPeriod = {};
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, orbitOk = true;
const toNum = (b) => b.reduce((acc, v, i) => acc | (v << i), 0);
const fixedBy = Array(BEADS).fill(0);
for (let id = 0; id < STRINGS; id++) {
  n++;
  const o = outcomeOf(id);
  count[o.band]++;
  byPeriod[o.period] = (byPeriod[o.period] || 0) + 1;
  // dihedral orbit method
  const b = beadsOf(id);
  const turns = new Set(), all = new Set();
  for (let r = 0; r < BEADS; r++) {
    turns.add(toNum(b.map((_, i) => b[(i + r) % BEADS])));
    all.add(toNum(b.map((_, i) => b[(i + r) % BEADS])));
    all.add(toNum(b.map((_, i) => b[((r - i) % BEADS + BEADS) % BEADS])));
  }
  if ((all.size === turns.size) !== o.mirror) orbitOk = false;
  for (const r of o.mirrors) fixedBy[r]++;
  back += returnFor(100, id, PAYS);
  boostBack += returnFor(100, id, BOOST_PAYS);
  wildBack += returnFor(100, id, WILD_PAYS);
  boostWildBack += returnFor(100, id, BOOST_WILD_PAYS);
}
// Moebius
const mu = (k) => { let r = 1, m = k; for (let p = 2; p <= m; p++) { if (m % p === 0) { m /= p; if (m % p === 0) return 0; r = -r; } } return r; };
const exactPeriod = (d) => { let s = 0; for (let e = 1; e <= d; e++) if (d % e === 0) s += mu(d / e) * 2 ** e; return s; };
const moebiusOk = [1, 2, 3, 4, 6, 12].every((d) => exactPeriod(d) === byPeriod[d]) && exactPeriod(12) === 4020;
// each reflection fixes 2^7 (axis through two beads, r even) or 2^6 (through two gaps, r odd) strings
const reflOk = fixedBy.every((c, r) => c === (r % 2 === 0 ? 128 : 64));
const okCount = n === STRINGS && count.every((c, i) => c === COUNTS[i]) && moebiusOk && orbitOk && reflOk && count.reduce((a, b) => a + b) === STRINGS;
console.log(`strings: ${n}; by outcome ${BANDS.map(([p, m]) => p + (m ? 'm' : '-')).join(' ')}: ${count.join(', ')} (${okCount ? 'match the Moebius period counts, the dihedral orbit test and 128 / 64 strings per reflection' : 'MISMATCH'})`);
console.log(`Bead String return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} strings; pays ${PAYS.join(', ')})`);
console.log(`Bead String Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_PAYS.join(', ')})`);
console.log(`Bead String Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Bead String Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (!okCount || back !== STRINGS * 96 || boostBack !== STRINGS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
