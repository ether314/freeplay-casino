// Urn Draw: an urn holds six balls, three red (balls 0 to 2), two blue (3 and 4) and one gold (5). Three are drawn one after another without putting any back: 6 x 5 x 4 = 120 equally likely ordered draws.
// The colors drawn pay: three red (6 draws), two red and a blue (36), two red and the gold (18), two blue and a red (18), one of each color (36) or two blue and the gold (6). A draw is its number
// 36a + 6b + c for balls a, b, c (all different). Pays are multiples of the stake (stake back inside), exact over all draws (tools/simulate-urndraw.mjs). Pure functions only.
export const DICE = 3;
export const ROLLS = 216;
export const BALLS = ['R', 'R', 'R', 'B', 'B', 'G'];
export const COLORS = ['red', 'red', 'red', 'blue', 'blue', 'gold'];
/** The bands, in the order of COUNTS and the pay tables. */
export const HANDS = ['Three red', 'Two red, a blue', 'Two red, the gold', 'Two blue, a red', 'One of each', 'Two blue, the gold'];
/** Ordered draws by colors drawn, counted in tools/simulate-urndraw.mjs. */
export const COUNTS = [6, 36, 18, 18, 36, 6];
/** 96.0000%: 6 x 3 + 36 x 0.3 + 18 x 0.8 + 18 x 0.8 + 36 x 0.5 + 6 x 6.6 = 115.2 = 0.96 x 120. */
export const PAYS = [3, 0.3, 0.8, 0.8, 0.5, 6.6];
/** 102.0000%: 0.4 more on three red and 0.8 more on two blue and the gold (2.4 + 4.8 = 7.2 more). */
export const BOOST_PAYS = [3.4, 0.3, 0.8, 0.8, 0.5, 7.4];
/** Wild, 96.0000%: two red and a blue (36 draws in 120) pays nothing. */
export const WILD_PAYS = [3, 0, 1, 1, 0.9, 4.8];
/** Boost Wild, 102.0000%: the same increments. */
export const BOOST_WILD_PAYS = [3.4, 0, 1, 1, 0.9, 5.6];

/** The three balls of a draw number (0 to 215): [a, b, c], or null when two balls are the same (not a real draw). */
export const rollOf = (n) => { const a = Math.floor(n / 36), b = Math.floor(n / 6) % 6, c = n % 6; return a === b || b === c || a === c ? null : [a, b, c]; };
export const drawNumber = ([a, b, c]) => a * 36 + b * 6 + c;
const colorCounts = (d) => { const k = { R: 0, B: 0, G: 0 }; for (const x of d) k[BALLS[x]]++; return k; };
/** The band of a draw (array of three balls). */
export function handOf(d) {
  const k = colorCounts(d);
  if (k.R === 3) return 0;
  if (k.R === 2) return k.B === 1 ? 1 : 2;
  if (k.B === 2) return k.G === 1 ? 5 : 3;
  return 4;
}
/** Positions to light: the gold ball if drawn, else the balls that share a color with another. */
export function scoringAt(d) {
  const g = d.findIndex((x) => BALLS[x] === 'G');
  if (g >= 0) return [g];
  return d.map((x, i) => (d.filter((y) => BALLS[y] === BALLS[x]).length >= 2 ? i : -1)).filter((i) => i >= 0);
}
export const returnFor = (stake, n, pays = PAYS) => Math.round(stake * pays[handOf(rollOf(n))]);
