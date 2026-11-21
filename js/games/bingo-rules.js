// Bingo: a 5x5 card and 75 balls. Pure rules, no DOM, shared by the table and tools/check-bingo.mjs. Free play: no prizes.
// Columns: B 1-15, I 16-30, N 31-45, G 46-60, O 61-75. The centre square is free. A line is five squares in a row, a column
// or a diagonal. A square counts as marked when it is free or its number has been called.

export const LETTERS = ['B', 'I', 'N', 'G', 'O'];
export const RANGE = { B: [1, 15], I: [16, 30], N: [31, 45], G: [46, 60], O: [61, 75] };
export const FREE = 'free';

/** Shuffles 0 .. n-1 in place (Fisher-Yates). `random()` gives a number in [0, 1). */
function shuffle(arr, random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** A card as 25 cells (row-major). Each column holds five distinct numbers from its own range; the centre is FREE. */
export function makeCard(random) {
  const cells = new Array(25);
  LETTERS.forEach((letter, col) => {
    const [lo, hi] = RANGE[letter];
    const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    shuffle(pool, random);
    for (let row = 0; row < 5; row++) cells[row * 5 + col] = pool[row];
  });
  cells[12] = FREE;
  return cells;
}

/** All 75 balls in a random order. */
export const drawOrder = (random) => shuffle(Array.from({ length: 75 }, (_, i) => i + 1), random);

/** The twelve winning lines, as arrays of the 5 cell indices each. */
export const LINES = (() => {
  const out = [];
  for (let r = 0; r < 5; r++) out.push([0, 1, 2, 3, 4].map((c) => r * 5 + c));
  for (let c = 0; c < 5; c++) out.push([0, 1, 2, 3, 4].map((r) => r * 5 + c));
  out.push([0, 1, 2, 3, 4].map((i) => i * 6));
  out.push([0, 1, 2, 3, 4].map((i) => i * 4 + 4));
  return out;
})();

export const isMarked = (cell, called) => cell === FREE || called.has(cell);

/** The indices of the lines that are complete for these called numbers. */
export const completedLines = (card, called) => LINES.map((line, i) => (line.every((idx) => isMarked(card[idx], called)) ? i : -1)).filter((i) => i >= 0);

/** The letter and number of a ball, for example 'N34'. */
export const ballName = (n) => `${LETTERS[Math.floor((n - 1) / 15)]}${n}`;
