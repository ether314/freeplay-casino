// Three Doors: a prize is behind one of three doors. The player picks a door; the host then opens one of the other two doors, always one without the prize; the player may stay or switch to the
// last closed door. The prize is worth a stake multiple, and the pay for a win is set for each choice so that BOTH choices return the same 96%: staying wins in 1 of 3 cases, so it pays 2.88x; switching wins
// in 2 of 3, so it pays 1.44x. The 18 equally likely cases are prize door (3) x first pick (3) x the host's choice when two doors are empty (2; it matters only when the pick has the prize). Pays are multiples
// of the stake (stake back inside), exact over all cases (tools/simulate-threedoors.mjs). Pure functions only.
export const CASES = 18;
/** Pay for a win, by the choice: 0 = stay, 1 = switch. 96.0000%: 6 x 2.88 = 12 x 1.44 = 17.28 = 0.96 x 18. */
export const PAYS = [2.88, 1.44];
/** 102.0000%: 6 x 3.06 = 12 x 1.53 = 18.36 = 1.02 x 18. */
export const BOOST_PAYS = [3.06, 1.53];
export const CHOICES = ['Stay', 'Switch'];
/** A case number 0 to 17: prize door = floor(n / 6), first pick = floor(n / 2) % 3, tie bit = n % 2. */
export const prizeOf = (n) => Math.floor(n / 6);
export const tieOf = (n) => n % 2;
/** The door the host opens for a case and the player's first pick: never the pick, never the prize (the tie bit chooses between two empty doors). */
export function openedFor(n, pick) {
  const prize = prizeOf(n);
  const options = [0, 1, 2].filter((d) => d !== pick && d !== prize);
  return options[tieOf(n) % options.length];
}
/** The door the player ends on, and whether it holds the prize. */
export function playOut(n, pick, choice) {
  const opened = openedFor(n, pick);
  const finalDoor = choice === 1 ? [0, 1, 2].find((d) => d !== pick && d !== opened) : pick;
  return { opened, finalDoor, win: finalDoor === prizeOf(n) };
}
/** Units returned for a stake, a case, the first pick and the choice (0 stay, 1 switch). */
export const returnFor = (stake, n, pick, choice, pays = PAYS) => (playOut(n, pick, choice).win ? Math.round(stake * pays[choice]) : 0);
