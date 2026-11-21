// Lucky Five: five reels, three paylines (top, middle and bottom rows). Each reel is a 20-stop strip. A line pays from the
// left: three or more of one symbol in a row. Each line takes the full bet, so a spin costs three bets.
// Pure functions only, so tools/simulate-lucky5.mjs can enumerate all 20^5 = 3,200,000 reel stops.

export const REELS = 5;
export const ROWS = 3;

// 20 stops per strip: diamond 1, seven 1, bar 2, bell 3, grape 3, lemon 4, cherry 4, star 2 (no blanks).
export const STRIP = [
  'diamond', 'seven', ...Array(2).fill('bar'), ...Array(3).fill('bell'), ...Array(3).fill('grape'),
  ...Array(4).fill('lemon'), ...Array(4).fill('cherry'), ...Array(2).fill('star'),
];
export const STOPS = STRIP.length; // 20

// Profit multiple for a run of 3, 4 or 5 of one symbol from the left on a line. The stake comes back as well.
export const PAY = {
  diamond: [200, 600, 2000],
  seven: [120, 400, 1200],
  bar: [80, 240, 800],
  bell: [37, 120, 400],
  grape: [30, 80, 240],
  lemon: [20, 50, 150],
  cherry: [20, 40, 100],
  star: [10, 30, 60],
};

// Player-favoured paytable: the lemon three-of-a-kind raised from 20 to 29, a 101.9506% return (tools/simulate-lucky5.mjs).
export const BOOST_PAY = { ...PAY, lemon: [29, 50, 150] };

/** Profit multiple for one payline of five symbols. A run must start on the first reel. */
export function linePay(symbols, PAY_TABLE = PAY) {
  const first = symbols[0];
  let run = 1;
  while (run < symbols.length && symbols[run] === first) run++;
  if (run < 3) return 0;
  return PAY_TABLE[first][run - 3];
}

/** The three payline symbol rows for reel stops, row 0 = top. Reel i shows STRIP[(stop + row) % STOPS]. */
export function lines(stops) {
  return [0, 1, 2].map((row) => stops.map((s, i) => STRIP[(s + row) % STOPS]));
}

/** Total profit multiple over the three lines (each line pays its own bet). */
export function spinProfit(stops, pay = PAY) {
  return lines(stops).reduce((a, l) => a + linePay(l, pay), 0);
}

/** Units paid for one line: the line's bet back plus its profit. */
export const lineReturn = (bet, p) => (p === 0 ? 0 : bet * (p + 1));
