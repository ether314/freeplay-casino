// Stars on the Arcade cards: a best score earns one, two or three. They are a way to see how a best stands; they pay
// nothing, unlock nothing and are worked out from the saved best each time the page is drawn. Pure.
export const STARS = {
  whack: [10, 30, 100],
  stack: [5, 10, 25],
  memory: [60, 100, 120], // 120 is eight attempts, no misses
  reaction: [200, 300, 400], // the score is 600 minus the average in milliseconds
  catch: [40, 100, 150],
  echo: [14, 55, 204], // three rounds, five rounds, all eight
  strike: [60, 100, 135], // 150 is perfect
  lockpick: [10, 50, 80], // any crack, six guesses, three guesses
  dig: [30, 60, 90], // one, two, three gems
};

/** How many stars a best score has earned in a game: 0 to 3. A game never played has none. */
export const starsFor = (id, best) => (best == null ? 0 : (STARS[id] || []).filter((n) => best >= n).length);

/** The score that earns the next star, or null when all three are in. */
export const nextStarAt = (id, best) => (STARS[id] || []).find((n) => best == null || best < n) ?? null;
