// Four Doors: a prize is behind one of four doors. The player picks a door; the host then opens two of the other three doors, both without the prize; the player may stay or switch to the last closed door.
// Staying wins 1 time in 4 and pays 3.84x; switching wins 3 times in 4 and pays 1.28x: both choices return 96.0000%. The 48 equally likely cases are prize door (4) x first pick (4) x a three-way tie choice
// (3; it matters only when the pick has the prize, when the host must leave one of the three empty doors closed). Pays are multiples of the stake (stake back inside), exact over all cases
// (tools/simulate-fourdoors.mjs). Pure functions only.
export const DOORS = 4;
export const CASES = 48;
/** Pay for a win, by the choice: 0 = stay, 1 = switch. 96.0000%: 12 x 3.84 = 36 x 1.28 = 46.08 = 0.96 x 48. */
export const PAYS = [3.84, 1.28];
/** 102.0000%: 12 x 4.08 = 36 x 1.36 = 48.96 = 1.02 x 48. */
export const BOOST_PAYS = [4.08, 1.36];
export const CHOICES = ['Stay', 'Switch'];
/** A case number 0 to 47: prize door = floor(n / 12); the tie choice is n % 3. */
export const prizeOf = (n) => Math.floor(n / 12);
export const tieOf = (n) => n % 3;
const doorsOtherThan = (list) => [0, 1, 2, 3].filter((d) => !list.includes(d));
/** The two doors the host opens: never the pick, never the prize; when the pick has the prize, the tie choice picks which empty door stays closed. */
export function openedFor(n, pick) {
  const prize = prizeOf(n);
  if (pick === prize) {
    const empties = doorsOtherThan([pick]);
    const keep = empties[tieOf(n)];
    return empties.filter((d) => d !== keep);
  }
  return doorsOtherThan([pick, prize]);
}
/** The door the player ends on, and whether it holds the prize. */
export function playOut(n, pick, choice) {
  const opened = openedFor(n, pick);
  const finalDoor = choice === 1 ? doorsOtherThan([pick, ...opened])[0] : pick;
  return { opened, finalDoor, win: finalDoor === prizeOf(n) };
}
export const returnFor = (stake, n, pick, choice, pays = PAYS) => (playOut(n, pick, choice).win ? Math.round(stake * pays[choice]) : 0);
