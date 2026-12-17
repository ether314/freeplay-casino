// Bracket Pick: four players in a knockout bracket, Ruby, Sky, Moss and Sun. Match 1 is Ruby against Sky, decided by a die: Ruby wins on 1 to 4, Sky on 5 or 6 (4 in 6 for Ruby). Match 2 is Moss against Sun, decided by a coin.
// The final is decided by a coin: heads for the winner of match 1, tails for the winner of match 2. That is 6 x 2 x 2 = 24 equally likely outcomes, numbered n = die (0 to 5) + 6 x coin 2 + 12 x final coin.
// Ruby wins 8 of the 24, Sky 4, Moss 6 and Sun 6. The player chooses the champion before the matches are played. A player who wins w of 24 pays 23.04 / w: 2.88x for Ruby, 5.76x for Sky and 3.84x for Moss and Sun, an exact
// hundredth each, and every choice returns exactly 96.0000%. Pays are multiples of the stake (stake back inside), exact over the 24 outcomes for each choice (tools/simulate-bracketpick.mjs). Pure functions only.
export const OUTCOMES = 24;
export const PLAYERS = 4;
export const NAMES = ['Ruby', 'Sky', 'Moss', 'Sun'];
/** Outcomes in which each player is the champion: 8, 4, 6, 6, counted in tools/simulate-bracketpick.mjs. */
export const COUNTS = [8, 4, 6, 6];
/** Pay for a win by player. 96.0000%: w / 24 x 23.04 / w = 0.96. */
export const PAYS = [2.88, 5.76, 3.84, 3.84];
/** Boost, 102.0000%: 24.48 / w = 3.06, 6.12, 4.08, 4.08. */
export const BOOST_PAYS = [3.06, 6.12, 4.08, 4.08];
/** The three results of an outcome: who won match 1 (0 or 1), match 2 (2 or 3) and the final (the champion). */
export const playOf = (n) => {
  const die = n % 6, coin = Math.floor(n / 6) % 2, fin = Math.floor(n / 12);
  const m1 = die < 4 ? 0 : 1;
  const m2 = coin === 0 ? 2 : 3;
  return { die, coin, fin, m1, m2, champion: fin === 0 ? m1 : m2 };
};
/** The champion of an outcome. */
export const championOf = (n) => playOf(n).champion;
/** Units returned for a stake, the outcome and the player chosen. */
export const returnFor = (stake, n, pick, pays = PAYS) => (championOf(n) === pick ? Math.round(stake * pays[pick]) : 0);
