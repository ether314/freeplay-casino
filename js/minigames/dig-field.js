// Gem Dig's fields: how big the grid is, how many gems hide in it, and how many digs a player gets. Pure: no DOM, so the rules
// can be checked in Node (tools/playtest/progress-check.cjs). Players get the classic field. The hard field (7 × 7, five gems,
// twenty digs) is built and checked here but is not on screen yet: it waits for the layout audit (docs/lanes/features.md,
// "Hard field"). Switching FIELD_NAME to 'hard' is the one change that puts it on screen.

export const FIELDS = {
  classic: { size: 5, gems: 3, digs: 12 },
  hard: { size: 7, gems: 5, digs: 20 },
};
export const FIELD_NAME = 'classic';
export const GEM_POINTS = 30;

/** Points for finding `found` gems. */
export const digScore = (found) => found * GEM_POINTS;

/** The most a field can score: every gem found. */
export const fieldPerfect = (field) => digScore(field.gems);

/** `field.gems` different cells of the field, chosen with `rand`, as cell indexes (row by row from the top left). */
export function placeGemsIn(field, rand = Math.random) {
  const cells = field.size * field.size;
  const gems = new Set();
  while (gems.size < field.gems) gems.add(Math.floor(rand() * cells));
  return gems;
}

/** How many of the gems are in the cells around cell `i`, sides and corners (the cell itself is not counted). */
export function gemsTouching(field, gems, i) {
  const at = (c) => [Math.floor(c / field.size), c % field.size];
  const [row, col] = at(i);
  return [...gems].filter((g) => g !== i && Math.abs(at(g)[0] - row) <= 1 && Math.abs(at(g)[1] - col) <= 1).length;
}
