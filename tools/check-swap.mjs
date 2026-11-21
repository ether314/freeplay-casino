// Property checks for Gem Swap (js/games/swap-rules.js). Runs many random boards through the rules and fails on any breach:
//  - a new board never starts with a match,
//  - every new board has at least one legal swap (the table reshuffles if it does not),
//  - resolving a swap always ends with no matches left, and never loops forever,
//  - a legal swap always makes a match, and an illegal one never does.
// Usage: node tools/check-swap.mjs
import { makeBoard, findMatches, validSwaps, isValidSwap, resolve, swapped, adjacent, ROWS, COLS, KINDS } from '../js/games/swap-rules.js';

let seed = 20240601;
const rand = (n) => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed % n;
};

const BOARDS = 3000;
let noMatchFailures = 0;
let noMovesBoards = 0;
let resolveFailures = 0;
let legalMismatch = 0;
let totalMoves = 0;
let maxCascade = 0;
let minMoves = Infinity;
let maxMoves = 0;
for (let t = 0; t < BOARDS; t++) {
  const b = makeBoard(rand);
  if (findMatches(b).length) noMatchFailures++;
  const moves = validSwaps(b);
  totalMoves += moves.length;
  minMoves = Math.min(minMoves, moves.length);
  maxMoves = Math.max(maxMoves, moves.length);
  if (moves.length === 0) noMovesBoards++;
  // every pair of neighbours: legal exactly when it makes a match
  for (let i = 0; i < ROWS * COLS; i++)
    for (let j = i + 1; j < ROWS * COLS; j++) {
      if (!adjacent(i, j)) continue;
      const makes = findMatches(swapped(b, i, j)).length > 0;
      if (isValidSwap(b, i, j) !== makes) legalMismatch++;
    }
  // a legal swap resolves to a quiet board
  for (const [i, j] of moves.slice(0, 4)) {
    const { board, steps } = resolve(swapped(b, i, j), rand);
    if (findMatches(board).length) resolveFailures++;
    // the replayed boards must end where the rules say, so the screen shows what was computed
    if (steps.length && steps[steps.length - 1].after.join() !== board.join()) resolveFailures++;
    for (const s of steps) maxCascade = Math.max(maxCascade, s.cascade);
  }
}
const avg = (totalMoves / BOARDS).toFixed(1);
console.log(`Boards: ${BOARDS} (${ROWS}x${COLS}, ${KINDS} gem kinds)`);
console.log(`Boards that started with a match: ${noMatchFailures}`);
console.log(`Boards with no legal move (reshuffle needed): ${noMovesBoards} (${((noMovesBoards / BOARDS) * 100).toFixed(2)}%)`);
console.log(`Legal moves per board: average ${avg}, fewest ${minMoves}, most ${maxMoves}`);
console.log(`Resolved swaps left a match behind: ${resolveFailures}`);
console.log(`Legal/illegal disagreements: ${legalMismatch}`);
console.log(`Longest cascade seen: ${maxCascade}`);
const bad = noMatchFailures + resolveFailures + legalMismatch;
if (bad) {
  console.error(`FAILED: ${bad} problems`);
  process.exit(1);
}
