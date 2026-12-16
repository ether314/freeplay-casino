// Twin Wheels: two wheels are spun after the player picks a bet from a menu of six. The red wheel has 3 sectors (1 to 3) and the blue wheel 4 (1 to 4): 3 x 4 = 12 equally likely outcomes, numbered n = red - 1 + 3 x (blue - 1).
// The menu (the winning outcomes of each bet are counted in tools/simulate-twinwheels.mjs): Corner, red 3 and blue 4 (1 of 12); A pair, both wheels the same number (3 of 12); Sum five (3 of 12); Red three (4 of 12);
// Blue even (6 of 12); Sum odd (6 of 12). A bet that wins in w of 12 pays 11.52 / w (11.52x, 3.84x, 3.84x, 2.88x, 1.92x, 1.92x), exact hundredths, so every bet returns exactly 96.0000% (Boost 12.24 / w: 12.24x, 4.08x, 4.08x,
// 3.06x, 2.04x, 2.04x, 102.0000%). Pays are multiples of the stake (stake back inside), exact over the 12 outcomes for every bet (tools/simulate-twinwheels.mjs). Pure functions only.
export const OUTCOMES = 12;
export const BETS = [
  { name: 'Corner', note: 'red 3, blue 4', test: (r, b) => r === 3 && b === 4 },
  { name: 'A pair', note: 'same number', test: (r, b) => r === b },
  { name: 'Sum five', note: 'red + blue = 5', test: (r, b) => r + b === 5 },
  { name: 'Red three', note: 'red shows 3', test: (r) => r === 3 },
  { name: 'Blue even', note: 'blue 2 or 4', test: (r, b) => b % 2 === 0 },
  { name: 'Sum odd', note: 'red + blue odd', test: (r, b) => (r + b) % 2 === 1 },
];
/** Winning outcomes of each bet: 1, 3, 3, 4, 6, 6, counted in tools/simulate-twinwheels.mjs. */
export const COUNTS = [1, 3, 3, 4, 6, 6];
/** Pay for a win by bet. 96.0000%: w / 12 x 11.52 / w = 0.96. */
export const PAYS = [11.52, 3.84, 3.84, 2.88, 1.92, 1.92];
/** Boost, 102.0000%: 12.24 / w. */
export const BOOST_PAYS = [12.24, 4.08, 4.08, 3.06, 2.04, 2.04];
/** The red (1 to 3) and blue (1 to 4) wheel of an outcome. */
export const wheelsOf = (n) => ({ red: (n % 3) + 1, blue: Math.floor(n / 3) + 1 });
/** Whether a bet wins for an outcome. */
export const wins = (n, bet) => { const { red, blue } = wheelsOf(n); return BETS[bet].test(red, blue); };
/** Units returned for a stake, the outcome and the bet. */
export const returnFor = (stake, n, bet, pays = PAYS) => (wins(n, bet) ? Math.round(stake * pays[bet]) : 0);
