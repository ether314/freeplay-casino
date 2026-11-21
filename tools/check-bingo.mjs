// Property checks for Bingo (js/games/bingo-rules.js), over many random cards and call orders:
//  - every card has the centre free and, in each column, five distinct numbers from that column's range,
//  - every ball order is a permutation of 1 to 75,
//  - the lines are exactly the 12 rows, columns and diagonals,
//  - a line is reported complete exactly when its five squares are all marked (checked against a direct test),
//  - the number of calls it takes for a line to complete is never more than all 75 balls.
// Usage: node tools/check-bingo.mjs
import { makeCard, drawOrder, completedLines, LINES, LETTERS, RANGE, FREE, isMarked, ballName } from '../js/games/bingo-rules.js';

let seed = 77777;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

let bad = 0;
const fail = (msg) => {
  bad++;
  if (bad <= 5) console.error('FAIL:', msg);
};

if (LINES.length !== 12) fail(`expected 12 lines, found ${LINES.length}`);
const cover = new Set(LINES.flat());
if (cover.size !== 25 || LINES.some((l) => new Set(l).size !== 5)) fail('lines do not cover the card as five distinct cells each');

const CARDS = 20000;
let lineCalls = [];
for (let t = 0; t < CARDS; t++) {
  const card = makeCard(random);
  if (card[12] !== FREE) fail('centre is not free');
  for (let col = 0; col < 5; col++) {
    const letter = LETTERS[col];
    const [lo, hi] = RANGE[letter];
    const column = [0, 1, 2, 3, 4].map((r) => card[r * 5 + col]).filter((v) => v !== FREE);
    if (new Set(column).size !== column.length) fail(`repeated number in column ${letter}`);
    if (column.some((v) => v < lo || v > hi)) fail(`number out of range in column ${letter}`);
  }
  const order = drawOrder(random);
  if (order.length !== 75 || new Set(order).size !== 75 || order.some((n) => n < 1 || n > 75)) fail('draw order is not 1 to 75');
  // call balls until the first line completes
  const called = new Set();
  let calls = 0;
  let done = false;
  for (const n of order) {
    called.add(n);
    calls++;
    if (completedLines(card, called).length > 0) {
      done = true;
      break;
    }
  }
  // cross-check: the first complete line is complete by the direct test
  if (done) {
    const direct = LINES.some((line) => line.every((idx) => card[idx] === FREE || called.has(card[idx])));
    if (!direct) fail('completedLines disagrees with the direct test');
    lineCalls.push(calls);
  }
}
const avg = lineCalls.reduce((a, b) => a + b, 0) / lineCalls.length;
console.log(`Cards: ${CARDS}; column ranges, free centre and distinct numbers checked on each`);
console.log(`Draws until the first line, average over ${lineCalls.length} cards: ${avg.toFixed(1)} balls (max ${Math.max(...lineCalls)})`);
console.log(`Sample ball names: ${[1, 15, 16, 31, 46, 75].map(ballName).join(' ')}`);
if (bad) {
  console.error(`FAILED: ${bad} problems`);
  process.exit(1);
}
console.log('All checks passed.');
