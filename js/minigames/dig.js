// Gem Dig: three gems are hidden in a 5 × 5 field. Dig a cell: a gem scores 30 points, and an empty cell shows how many
// gems touch it, at the cost of one of your twelve digs. The round ends when the digs run out or the three gems are found; the gems left are then shown.
// Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, bestLabel, arrowGrid, preload } from './frame.js';
import * as cue from './cue.js';
import { FIELDS, FIELD_NAME, digScore, fieldPerfect, gemsTouching, placeGemsIn } from './dig-field.js';

const ID = 'dig';
// The field's size, gems and digs come from dig-field.js (the classic field is on screen; the hard field waits for the audit).
const FIELD = FIELDS[FIELD_NAME];
const SIZE = FIELD.size;
const CELLS = SIZE * SIZE;
const GEMS = FIELD.gems;
const DIGS = FIELD.digs;
const REVEAL_MS = 1300; // how long the field stays up, with the missed gems shown, before the result card
const FOUND_MS = 700; // the same after the last gem is found

export { digScore };
/** The most a game can score: every gem in the field found. */
export const PERFECT = fieldPerfect(FIELD);

/** The gems of the field on screen, at random. */
export function placeGems(rand = Math.random) {
  return placeGemsIn(FIELD, rand);
}

export function mount(root, ctx) {
  preload(['assets/pieces/gem-diamond.webp', 'assets/gemdig/diamond.webp', 'assets/gemdig/plates.webp']);
  const fr = frame({
    title: 'Gem Dig',
    timeLabel: 'Digs left',
    rules: 'Three gems are hidden in a 5 × 5 field. Dig a cell: a gem scores 30 points, and an empty cell shows how many gems touch it, sides and corners. You have twelve digs. With the keyboard, the arrow keys move between cells; Tab to a cell and press Enter.',
  });
  root.append(fr.el);
  fr.best.textContent = bestLabel(store.getState().arcade.best[ID] ?? 0, PERFECT);
  fr.time.textContent = '';

  const status = h('p', { class: 'gd-status', 'aria-live': 'polite', text: '' });
  const cellName = (i) => `Cell ${Math.floor(i / SIZE) + 1}, ${(i % SIZE) + 1}`;
  const cells = Array.from({ length: CELLS }, (_, i) => h('button', { class: 'gd-cell', 'aria-label': cellName(i), onclick: () => dig(i) }));
  const field = h('div', { class: 'gd-grid' }, cells);
  fr.board.append(status, field);
  arrowGrid(field, SIZE);

  let gems = new Set();
  let digs = 0;
  // The HUD's Time stat is the digs left, as a bare count under its label; the status line gives the same count in words.
  const digsLeft = () => String(DIGS - digs);
  let found = 0;
  let live = false;
  let cardTimer = 0;

  function dig(i) {
    if (!live || cells[i].disabled || fr.clock.paused) return;
    const fromBoard = fr.board.contains(document.activeElement); // noted before the cell is disabled and drops focus
    cells[i].disabled = true;
    digs += 1;
    let heard = ''; // what this dig showed, said before the counts
    if (gems.has(i)) {
      found += 1;
      cells[i].classList.add('gd-found');
      // The gem itself, the same sprite Whack-a-Gem and Gem Pairs use (REVIEW: art lane, 2026-11-25).
      cells[i].append(h('img', { class: 'gd-gem', src: 'assets/pieces/gem-diamond.webp', alt: '', draggable: 'false' }));
      heard = 'A gem. ';
      cells[i].setAttribute('aria-label', `${cellName(i)}: a gem`);
    } else {
      cells[i].classList.add('gd-empty');
      const near = gemsTouching(FIELD, gems, i);
      cells[i].append(h('span', { class: near ? 'gd-hint' : 'gd-hint gd-hint-none', 'aria-hidden': 'true', text: String(near) }));
      heard = `${near} ${near === 1 ? 'gem touches' : 'gems touch'} that cell. `;
      cells[i].setAttribute('aria-label', `${cellName(i)}: empty, ${near} ${near === 1 ? 'gem touches' : 'gems touch'} it`);
      cue.miss();
    }
    fr.score.textContent = `${digScore(found)} of ${PERFECT}`;
    status.textContent = `${heard}${DIGS - digs} ${DIGS - digs === 1 ? 'dig' : 'digs'} left. ${GEMS - found} ${GEMS - found === 1 ? 'gem' : 'gems'} to find.`;
    fr.time.textContent = digsLeft();
    if (found === GEMS || digs === DIGS) return end(fromBoard);
    // a dug cell is disabled and would drop the focus: it moves on to the next cell still to dig, for the keyboard
    if (fromBoard) (cells.slice(i + 1).find((c) => !c.disabled) || cells.find((c) => !c.disabled))?.focus({ preventScroll: true });
  }

  function end(fromBoard) {
    live = false;
    cells.forEach((c) => (c.disabled = true));
    gems.forEach((i) => {
      if (!cells[i].classList.contains('gd-found')) {
        cells[i].classList.add('gd-missed');
        cells[i].setAttribute('aria-label', `${cellName(i)}: a gem was here`);
      }
    });
    const points = digScore(found);
    const xp = 10 + Math.min(40, Math.floor(points / 10));
    const r = store.recordArcade(ID, points, xp);
    if (points === PERFECT) store.addLifetime('perfects', 1); // lifetime perfect games
    if (found === GEMS) store.addLifetime('digFull', 1); // fields with all their gems found
    store.addLifetime('gems', found); // lifetime gems found over all rounds
    fr.best.textContent = bestLabel(r.best, PERFECT);
    fr.score.textContent = `${points} of ${PERFECT}`;
    status.textContent = found === GEMS ? 'All three gems found.' : `${found} of ${GEMS} found. The rest are shown.`;
    cue.finish(points > 0);
    if (r.newBest && points > 0) cue.best();
    const all = found === GEMS;
    const spare = DIGS - digs;
    const toSpare = all && spare ? ` ${spare} ${spare === 1 ? 'dig' : 'digs'} to spare.` : '';
    const text = `You found ${found} of ${GEMS} gems in ${digs} ${digs === 1 ? 'dig' : 'digs'}: ${points} points and ${xp} XP.${toSpare}`;
    cardTimer = fr.later(
      () =>
        fr.show(all ? 'All three gems' : 'Dig over', text, [
          { label: 'Play again', primary: true, onClick: start },
          { label: 'Lobby', onClick: () => (location.hash = '#/') },
        ], { fromBoard }),
      all ? FOUND_MS : REVEAL_MS,
    );
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    fr.clock.cancel(cardTimer);
    gems = placeGems();
    digs = 0;
    found = 0;
    live = true;
    cells.forEach((c, i) => {
      c.disabled = false;
      c.className = 'gd-cell';
      c.replaceChildren();
      c.setAttribute('aria-label', cellName(i));
    });
    fr.hide();
    fr.score.textContent = `0 of ${PERFECT}`;
    status.textContent = `${DIGS} digs. ${GEMS} gems to find.`;
    fr.time.textContent = digsLeft();
  }

  status.textContent = `${DIGS} digs. ${GEMS} gems hidden in the field.`;
  fr.time.textContent = digsLeft();
  const full = store.getState().stats.digFull || 0;
  fr.show('Gem Dig', 'Dig for three hidden gems with twelve digs. An empty cell shows how many gems touch it, corners included.' + (full ? ` All three found ${full === 1 ? 'once' : `${full} times`} on record.` : ''), [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      live = false;
      fr.dispose();
    },
  };
}

/** Tile art for the lobby: a field of cells with the three gems uncovered (the copy says three). */
export const art = () =>
  h('div', { class: 'art art-dig' }, h('div', { class: 'art-rays' }), h('div', { class: 'gd-tile' }, Array.from({ length: 9 }, (_, i) => h('span', { class: [0, 4, 8].includes(i) ? 'gd-tile-gem' : '' }))));
