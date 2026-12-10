// Code Breaker: a secret code of three pegs, each one of four colors (1 to 4, also a shape), and a guess of three pegs are both drawn at random, each peg on its own (4^3 = 64
// codes each, so 4,096 equally likely pairs, repeats allowed). The guess is scored the way the old code-breaking games do: a black mark for every peg of the guess that has the right
// color in the right place, and then a white mark for every remaining peg of the guess that has a color found among the secret's remaining pegs (each secret peg is used at most
// once). The marks pay by outcome: of the 16 pairs of black and white marks, only nine can happen (two black and one white cannot). Pairs by outcome (blacks, whites):
// 0/0 420, 0/1 720, 0/2 540, 0/3 48, 1/0 1,008, 1/1 576, 1/2 144, 2/0 576, 3/0 64 (the guess cracked the code). The pay is a multiple of the stake (stake back inside it). Exact
// over all 4,096 pairs (tools/simulate-codebreaker.mjs). Pure functions only, so the simulator runs the same code as the game.
export const PEGS = 3;
export const COLORS = 4;
export const PAIRS = 4096;

/** The nine outcomes, as [blacks, whites], in pay order. */
export const OUTCOMES = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2], [2, 0], [3, 0]];
export const LABELS = ['No marks', '1 white', '2 white', '3 white', '1 black', '1 black, 1 white', '1 black, 2 white', '2 black', '3 black (cracked)'];
/** Pairs by outcome, counted in tools/simulate-codebreaker.mjs. */
export const COUNTS = [420, 720, 540, 48, 1008, 576, 144, 576, 64];
/** Pay (a multiple of the stake) by outcome. 96.0000%: 420 x 0.2 + 720 x 0.4 + 540 x 0.6 + 48 x 5.12 + 1,008 x 0.3 + 576 x 0.5 + 144 x 2 + 576 x 1 + 64 x 24 = 3,932.16 = 0.96 x 4,096. */
export const PAYS = [0.2, 0.4, 0.6, 5.12, 0.3, 0.5, 2, 1, 24];
/** The Boost: three whites and a cracked code pay 8.32 and 25.44, for a 102.0000% return (48 x 3.2 + 64 x 1.44 = 245.76 more). */
export const BOOST_PAYS = [0.2, 0.4, 0.6, 8.32, 0.3, 0.5, 2, 1, 25.44];
/** The Wild table: the same 96% return, but no marks, one white and one black (2,148 pairs in 4,096) pay nothing and the money moves to the rest. */
export const WILD_PAYS = [0, 0, 0.52, 2.47, 0, 0.8, 2, 1.5, 30];
/** The Boost's Wild table: the same +3.2 and +1.44, for an exact 102.0000%. */
export const BOOST_WILD_PAYS = [0, 0, 0.52, 5.67, 0, 0.8, 2, 1.5, 31.44];

/** Score a guess against a secret (arrays of three colors 0..3): { black, white }. */
export function score(secret, guess) {
  let black = 0;
  const left = [];
  const used = new Array(PEGS).fill(false);
  guess.forEach((g, i) => { if (g === secret[i]) { black++; used[i] = true; } });
  secret.forEach((s, i) => { if (!used[i]) left.push(s); });
  let white = 0;
  guess.forEach((g, i) => {
    if (g === secret[i]) return;
    const k = left.indexOf(g);
    if (k >= 0) { white++; left.splice(k, 1); }
  });
  return { black, white };
}

/** The outcome index 0..8 of a score. */
export const outcomeOf = ({ black, white }) => OUTCOMES.findIndex(([b, w]) => b === black && w === white);

/** Units returned for a stake in units (whole ₿), a secret and a guess. Whole cents for whole-₿ stakes. */
export const returnFor = (stake, secret, guess, pays = PAYS) => Math.round(stake * pays[outcomeOf(score(secret, guess))]);

/** The code with number n (0..63), as three colors, first peg first. */
export const codeFromNumber = (n) => [n % 4, Math.floor(n / 4) % 4, Math.floor(n / 16) % 4];

/** Every pair of a secret and a guess. */
export function* allPairs() {
  for (let s = 0; s < 64; s++) for (let g = 0; g < 64; g++) yield [codeFromNumber(s), codeFromNumber(g)];
}
