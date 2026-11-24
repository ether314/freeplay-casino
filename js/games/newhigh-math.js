// New High: three six-sided dice are rolled and shown, then a fourth. The fourth die beats the high if it shows more than the
// highest of the first three; a tie does not beat it. The chance is 25/144 (tools/simulate-newhigh.mjs checks it over all 1,296
// rolls). Each pick pays the closest two-decimal multiple to a 96% return, so the return is 95.86% to 96.01% by pick.
export const FACES = 6;
export const PICKS = ['beats', 'not'];

/** The chance that the fourth die beats the highest of the first three. */
export function chanceBeats() {
  let beats = 0;
  for (let a = 1; a <= FACES; a++)
    for (let b = 1; b <= FACES; b++)
      for (let c = 1; c <= FACES; c++)
        for (let d = 1; d <= FACES; d++) if (d > Math.max(a, b, c)) beats++;
  return beats / FACES ** 4;
}

/** The multiple (stake included) each pick returns on the base: the closest two-decimal multiple to 96%. */
export const MULTIPLES = { beats: 5.53, not: 1.16 };
/** The boost: the closest two-decimal multiple to 102% for each pick. */
export const BOOST_MULTIPLES = { beats: 5.88, not: 1.23 };

/** The highest of the first three dice beaten by the fourth? */
export const beatsHigh = (rolls) => rolls[3] > Math.max(rolls[0], rolls[1], rolls[2]);

/** The stake back plus its multiple when the pick is right; 0 otherwise. */
export function returnFor(stake, pick, beats, multiples = MULTIPLES) {
  const right = pick === 'beats' ? beats : !beats;
  return right ? Math.round(stake * multiples[pick]) : 0;
}
