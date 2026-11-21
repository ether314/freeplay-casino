// Plinko math, shared by the browser and tools/simulate-arcade.mjs. No DOM in here.
//
// The ball makes one fair left/right choice at every row of pegs, so the slot it lands in is Binomial(rows, 1/2).
// The multiplier tables below are the whole house edge: exact return = sum of P(slot) x multiplier, and the checker
// recomputes it from these same tables. Only Low and Medium risk exist on purpose: High risk is almost all busts.

export const ROWS = [8, 12];
export const RISKS = ['low', 'medium'];

// Multiplier of your bet for each landing slot, left to right (symmetric).
export const TABLES = {
  '8-low': [5.6, 2.1, 1.1, 1.0, 0.4, 1.0, 1.1, 2.1, 5.6],
  '8-medium': [10, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 10],
  '12-low': [10, 3, 1.6, 1.4, 1.0, 1.0, 0.5, 1.0, 1.0, 1.4, 1.6, 3, 10],
  '12-medium': [25, 10, 4, 1.8, 1.1, 0.6, 0.3, 0.6, 1.1, 1.8, 4, 10, 25],
};

export const table = (rows, risk) => TABLES[`${rows}-${risk}`];

/** P(slot k) for k = 0..rows, as exact integers over 2^rows: [counts, denominator]. */
export function weights(rows) {
  let row = [1];
  for (let i = 0; i < rows; i++) row = row.map((v, k) => v + (row[k - 1] || 0)).concat(1);
  return { counts: row, denom: 2 ** rows };
}

/** Exact return to player for one table, as a fraction of the bet (0.96 = 96%). */
export function rtp(rows, risk) {
  const { counts, denom } = weights(rows);
  return table(rows, risk).reduce((sum, m, k) => sum + (counts[k] * m) / denom, 0);
}

/** Share of drops that return MORE than the bet. */
export function winShare(rows, risk) {
  const { counts, denom } = weights(rows);
  return table(rows, risk).reduce((sum, m, k) => sum + (m > 1 ? counts[k] / denom : 0), 0);
}

/** Draws a whole drop up front: the left/right choice at each peg row, and where that lands. */
export function drop(rows, risk, bet, randInt) {
  const path = Array.from({ length: rows }, () => randInt(2));
  const slot = path.reduce((a, b) => a + b, 0);
  const mult = table(rows, risk)[slot];
  return { rows, risk, path, slot, mult, total: Math.round(bet * mult) };
}
