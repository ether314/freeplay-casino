// Dice Race: you and the house take turns rolling a six-sided die, and each side's rolls add up. You roll first. The first side
// whose total reaches TARGET wins. Because you roll first and win as soon as you reach it, a race always has a winner: there
// are no ties. Pick the winner: you, or the house. tools/simulate-dicerace.mjs computes the chance two ways and cross-checks it.
export const TARGET = 10;
export const FACES = 6;

/** The chance that you reach TARGET first, by recursion over the two totals (you roll first). */
export function chanceYouWin() {
  const memo = new Map();
  const youTurn = (a, b) => {
    const key = `${a},${b}`;
    if (memo.has(key)) return memo.get(key);
    let p = 0;
    for (let x = 1; x <= FACES; x++) {
      const a2 = a + x;
      p += (a2 >= TARGET ? 1 : houseTurn(a2, b)) / FACES;
    }
    memo.set(key, p);
    return p;
  };
  const houseTurn = (a, b) => {
    let p = 0;
    for (let y = 1; y <= FACES; y++) {
      const b2 = b + y;
      if (b2 < TARGET) p += youTurn(a, b2) / FACES; // the house reaching TARGET means you lose, which adds nothing
    }
    return p;
  };
  return youTurn(0, 0);
}
export const CHANCE_YOU = chanceYouWin();
export const CHANCE_HOUSE = 1 - CHANCE_YOU;

/** The multiple (stake included) each pick returns on the base: the closest two-decimal multiple to 96% for that pick. */
export const MULTIPLES = { you: 1.45, house: 2.83 };
/** The boost: the closest two-decimal multiple to 102% for each pick. */
export const BOOST_MULTIPLES = { you: 1.54, house: 3.01 };

/**
 * Plays one race. `roll()` returns a face 1 to 6. Returns the steps in order ({ side, face, total }) and whether you won.
 */
export function playRace(roll) {
  const steps = [];
  let you = 0;
  let house = 0;
  for (;;) {
    const a = roll();
    you += a;
    steps.push({ side: 'you', face: a, total: you });
    if (you >= TARGET) return { steps, youWon: true };
    const b = roll();
    house += b;
    steps.push({ side: 'house', face: b, total: house });
    if (house >= TARGET) return { steps, youWon: false };
  }
}

/** The stake back plus its multiple when the pick (`'you'` or `'house'`) wins; 0 otherwise. */
export function returnFor(stake, pick, youWon, multiples = MULTIPLES) {
  const won = pick === 'you' ? youWon : !youWon;
  return won ? Math.round(stake * multiples[pick]) : 0;
}
