// Shared layout for the arcade mini-games: header, score line, a stage, and an overlay for start and results.
import { h } from '../ui.js';
import { takePickXp } from '../store.js';

const stat = (label, val) => h('div', { class: 'mg-stat' }, h('span', { text: label }), val);

/** Builds the frame. The game draws into `board`; `show()` puts a message over the stage. */
export function frame({ title, rules, timeLabel = 'Time' }) {
  const score = h('strong', { class: 'mg-score', text: '0' });
  const time = h('strong', { class: 'mg-time', text: '' });
  const best = h('strong', { class: 'mg-best', text: '0' });
  const board = h('div', { class: 'mg-board' });
  const overlay = h('div', { class: 'mg-overlay', tabindex: '-1', role: 'group' });
  const stage = h('div', { class: 'mg-stage' }, board, overlay);
  const el = h(
    'section',
    { class: 'mg', 'aria-label': title },
    h('header', { class: 'mg-head' }, h('a', { class: 'mg-back', href: '#/', text: '← Lobby' }), h('h2', { text: title, role: 'heading', 'aria-level': '1' })),
    h('div', { class: 'mg-hud' }, stat('Score', score), stat(timeLabel, time), stat('Best', best)),
    stage,
    h('p', { class: 'mg-rules muted small', text: rules }),
  );
  const show = (heading, text, buttons) => {
    const pick = takePickXp(); // a pick play's bonus, shown once on its result
    overlay.replaceChildren(
      h('h3', { text: heading }),
      h('p', { text }),
      ...(pick ? [h('p', { class: 'mg-pick muted small', text: `Today's pick: +${pick} XP.` })] : []),
      h(
        'div',
        { class: 'mg-actions' },
        buttons.map((b) => h('button', { class: 'btn ' + (b.primary ? 'btn-primary' : 'btn-ghost'), text: b.label, onclick: b.onClick })),
      ),
    );
    // the board under the card cannot be used, so it cannot be tabbed to either; focus that was on it moves to the card
    // (not to a button: a key still being tapped must not start the next game)
    const fromBoard = board.contains(document.activeElement);
    overlay.setAttribute('aria-label', heading);
    overlay.hidden = false;
    board.inert = true;
    if (fromBoard) overlay.focus({ preventScroll: true });
  };
  const hide = () => {
    overlay.hidden = true;
    board.inert = false;
  };
  return { el, board, stage, score, time, best, show, hide };
}

/** The best label in a game's header: "120" when there is no known perfect, "120 of 150" when there is. */
export const bestLabel = (best, perfect) => (perfect ? `${best} of ${perfect}` : String(best));

/** The heading after a new best: "New best, +12" when it beat the old best by 12. `r` is what recordArcade returned. */
export const newBestHeading = (r, score) => `New best, +${score - r.previous}`;

/** The line that names the daily pick's bonus on a result: " Today's pick: +10 XP." when this play paid it, else nothing. `r` is recordArcade's result. */
