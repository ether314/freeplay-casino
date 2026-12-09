// Exact check of Symmetry Grid: enumerates all 2^9 = 512 equally likely light/dark patterns of a 3x3 grid, finds which of the six moves (quarter turn, half turn, two
// straight mirrors, two diagonal mirrors) leave each pattern unchanged, and adds up what each band pays. Also checks the symmetry counts by Burnside's lemma (the number
// of patterns fixed by a move is 2^(number of cell cycles of that move)) and that no pattern falls outside the six bands. The rule and the pays come from
// js/games/symmetrygrid-math.js.
import { OUTCOMES, BAND_LABELS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, MOVES, N, allOutcomes, symmetries, bandOf, returnFor } from '../js/games/symmetrygrid-math.js';

const count = Array(BAND_LABELS.length).fill(0);
const fixedBy = Object.fromEntries(MOVES.map((m) => [m.id, 0]));
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, stray = 0;
for (const g of allOutcomes()) {
  n++;
  const b = bandOf(g);
  if (b < 0) { stray++; continue; }
  count[b]++;
  for (const id of symmetries(g)) fixedBy[id]++;
  back += returnFor(100, g);
  boostBack += returnFor(100, g, BOOST_PAYS);
  wildBack += returnFor(100, g, WILD_PAYS);
  boostWildBack += returnFor(100, g, BOOST_WILD_PAYS);
}
// Burnside: a pattern is fixed by a move exactly when every cell cycle of the move is one colour, so 2^cycles patterns are fixed
const cycles = (m) => {
  const seen = new Set();
  let k = 0;
  for (let i = 0; i < N * N; i++) {
    if (seen.has(i)) continue;
    k++;
    let r = Math.floor(i / N), c = i % N, j = i;
    while (!seen.has(j)) { seen.add(j); [r, c] = m.map(r, c); j = r * N + c; }
  }
  return k;
};
const burnside = MOVES.every((m) => fixedBy[m.id] === 2 ** cycles(m));
console.log(`patterns: ${n}; by band (${BAND_LABELS.join(' / ')}): ${count.join(', ')}; pays ${PAYS.join(', ')}`);
console.log(`patterns fixed by each move: ${MOVES.map((m) => m.id + ' ' + fixedBy[m.id]).join(', ')} (Burnside check ${burnside ? 'passes' : 'FAILS'}); stray patterns: ${stray}`);
console.log(`Symmetry Grid return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} patterns)`);
console.log(`Symmetry Grid Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; all eight pay ${BOOST_PAYS[5]}x)`);
console.log(`Symmetry Grid Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${WILD_PAYS.join(', ')})`);
console.log(`Symmetry Grid Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${BOOST_WILD_PAYS.join(', ')})`);
if (n !== OUTCOMES || stray || !burnside) process.exit(1);
