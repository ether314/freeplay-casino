// Exact check of Chain Reaction: enumerates all 3^8 = 6,561 rows of eight cells in three colors, pops the leftmost run of three or more repeatedly (the cells either side close up), and adds up
// what the number of cells popped pays. Independent checks: (1) every row is popped again by a regular expression on the row as a string, /(.)\1{2,}/ (the leftmost match is the leftmost
// run), and must give the same left-over string and count; (2) the rows with nothing popped are the ternary strings of length 8 with no run of three, counted by the recurrence a(n) = 2(a(n-1) +
// a(n-2)): 3, 9, 24, 66, 180, 492, 1,344, 3,672; (3) 1 or 2 cells popped never happens; (4) a row of one color pops all 8, as do rows like AABBBAAA, and the order matters (the same row popped
// right-run-first leaves 2), which is why the game fixes leftmost-first; (5) the counts are 3,672, 1,608, 510, 156, 390, 168, 57. The rule and the pays come from js/games/chainreact-math.js.
import { CELLS, ROWS, COUNTS, PAYS, BOOST_PAYS, WILD_PAYS, BOOST_WILD_PAYS, allRows, collapse, returnFor } from '../js/games/chainreact-math.js';

const reCollapse = (row) => {
  let s = row.join('');
  for (let m = s.match(/(.)\1{2,}/); m; m = s.match(/(.)\1{2,}/)) s = s.slice(0, m.index) + s.slice(m.index + m[0].length);
  return s;
};
const count = Array(CELLS + 1).fill(0);
let n = 0, back = 0, boostBack = 0, wildBack = 0, boostWildBack = 0, reOk = true;
for (const row of allRows()) {
  n++;
  const c = collapse(row);
  if (c.left.join('') !== reCollapse(row)) reOk = false;
  count[c.cleared]++;
  back += returnFor(100, row, PAYS);
  boostBack += returnFor(100, row, BOOST_PAYS);
  wildBack += returnFor(100, row, WILD_PAYS);
  boostWildBack += returnFor(100, row, BOOST_WILD_PAYS);
}
let a = [1, 3]; // a(0) = 1, a(1) = 3 (strings of length 0 and 1 with no run of three)
for (let k = 2; k <= 8; k++) a[k] = k === 2 ? 9 : 2 * (a[k - 1] + a[k - 2]);
const order = collapse([0, 0, 1, 1, 1, 0, 0, 0]).cleared; // leftmost first: BBB, then AAAAA: 8
const wrongOrder = collapse([0, 0, 1, 1, 1]).left.length; // the right AAA popped first leaves AABBB: the BBB pops and 2 cells are left (not 0)
const okCount = n === ROWS && count.every((c, i) => c === COUNTS[i]) && count[1] === 0 && count[2] === 0 && count[0] === a[8] && collapse(Array(8).fill(0)).cleared === 8 && order === 8 && wrongOrder === 2 && count.reduce((x, y) => x + y) === ROWS;
console.log(`rows: ${n}; by cells popped 0..8: ${count.join(', ')} (${okCount ? 'match: 3,672 rows pop nothing = the recurrence value ' + a[8] + '; 1 and 2 never happen; the order matters' : 'MISMATCH'}); the regular-expression pop agrees on every row: ${reOk ? 'yes' : 'NO'}`);
console.log(`Chain Reaction return: ${((back / 100 / n) * 100).toFixed(4)}%  (exact over all ${n} rows; pays by cells popped 0, 3 to 8: ${[0, 3, 4, 5, 6, 7, 8].map((i) => PAYS[i]).join(', ')})`);
console.log(`Chain Reaction Boost return: ${((boostBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${[0, 3, 4, 5, 6, 7, 8].map((i) => BOOST_PAYS[i]).join(', ')})`);
console.log(`Chain Reaction Wild return: ${((wildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${[0, 3, 4, 5, 6, 7, 8].map((i) => WILD_PAYS[i]).join(', ')})`);
console.log(`Chain Reaction Boost Wild return: ${((boostWildBack / 100 / n) * 100).toFixed(4)}%  (exact; pays ${[0, 3, 4, 5, 6, 7, 8].map((i) => BOOST_WILD_PAYS[i]).join(', ')})`);
if (!okCount || !reOk || back !== ROWS * 96 || boostBack !== ROWS * 102 || wildBack !== back || boostWildBack !== boostBack) process.exit(1);
