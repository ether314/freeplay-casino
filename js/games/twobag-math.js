// Two From the Bag: a bag holds two red and four blue balls, and two are drawn without replacement. Pick no red, one red or
// both red. The chances are 6/15, 8/15 and 1/15 (tools/simulate-twobag.mjs enumerates all 30 ordered draws). On the base every
// pay is exact at 96%. On the boost, the one-red pay is the closest two-decimal multiple to 102%, since 102% is not exact there.
export const BAG = ['red', 'red', 'blue', 'blue', 'blue', 'blue'];
export const DRAW = 2;
export const PICKS = ['none', 'one', 'both'];
/** How many red balls each pick needs. */
export const WANT = { none: 0, one: 1, both: 2 };

/** The multiple (stake included) each pick returns on the base: exact at 96%. */
export const MULTIPLES = { none: 2.4, one: 1.8, both: 14.4 };
/** The boost: the closest two-decimal multiple to 102% for each pick (exact for none and both). */
export const BOOST_MULTIPLES = { none: 2.55, one: 1.91, both: 15.3 };

/**
 * Shuffles the bag with a Fisher-Yates pass, using randInt(n), which returns 0 to n - 1, and takes the first DRAW balls.
 * Every draw of two different balls is equally likely.
 */
export function drawBalls(randInt) {
  const bag = [...BAG];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag.slice(0, DRAW);
}

export const redCount = (balls) => balls.filter((b) => b === 'red').length;

/** The stake back plus its multiple when the pick's red count comes up; 0 otherwise. */
export function returnFor(stake, pick, balls, multiples = MULTIPLES) {
  return redCount(balls) === WANT[pick] ? Math.round(stake * multiples[pick]) : 0;
}
