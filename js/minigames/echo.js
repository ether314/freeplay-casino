// Gem Echo: watch the gems light up, then tap them back in the same order. Each round adds one gem.
// Every gem you get right scores its round number, so a perfect game of eight rounds scores PERFECT.
// A wrong tap ends the game. Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, bestLabel, newBestHeading } from './frame.js';
import * as cue from './cue.js';

const ID = 'echo';
const ROUNDS = 8;
const COLOURS = ['ruby', 'emerald', 'topaz', 'amethyst'];
const SHOW_MS = 450; // how long each gem stays lit while the sequence plays
const GAP_MS = 150; // the gap between two gems
const TAP_MS = 160; // how long a tapped gem stays lit

/** The most a perfect game can score: round k has k gems, each worth k. */
export const PERFECT = Array.from({ length: ROUNDS }, (_, i) => (i + 1) * (i + 1)).reduce((a, b) => a + b, 0);

export function mount(root, ctx) {
  const fr = frame({
    title: 'Gem Echo',
    timeLabel: 'Round',
    rules: 'Watch the gems light up, then tap them back in the same order. Each round adds one gem. Every gem you get right scores its round number. A wrong tap ends the game; eight rounds finish it. With the keyboard, Tab to a gem and press Enter.',
  });
  fr.el.classList.toggle('calm', !!store.getState().settings.reducedEffects);
  root.append(fr.el);
  fr.best.textContent = bestLabel(store.getState().arcade.best[ID] ?? 0, PERFECT);
  fr.time.textContent = `1 of ${ROUNDS}`;
  fr.score.textContent = `0 of ${PERFECT}`;

  const status = h('p', { class: 'ge-status', 'aria-live': 'polite', text: '' });
  const pads = COLOURS.map((name, i) => h('button', { class: `ge-pad ge-${name}`, 'data-i': String(i), 'aria-label': `${name} gem`, onclick: () => press(i) }));
  fr.board.append(status, h('div', { class: 'ge-grid' }, pads));

  let seq = [];
  let round = 0;
  let pos = 0;
  let score = 0;
  let phase = 'idle'; // idle | show | input | done
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  function startRound() {
    round += 1;
    seq.push(Math.floor(Math.random() * COLOURS.length));
    pos = 0;
    phase = 'show';
    status.textContent = `Round ${round} of ${ROUNDS}: watch`;
    fr.time.textContent = `${round} of ${ROUNDS}`;
    fr.score.textContent = `${score} of ${PERFECT}`;
    showFrom(0);
  }

  function showFrom(i) {
    if (phase !== 'show') return;
    if (i >= seq.length) {
      phase = 'input';
      status.textContent = `Round ${round}: your turn. Tap the gems back in order.`;
      return;
    }
    pads[seq[i]].classList.add('on');
    later(() => {
      pads[seq[i]].classList.remove('on');
      later(() => showFrom(i + 1), GAP_MS);
    }, SHOW_MS);
  }

  function press(i) {
    if (phase !== 'input') return;
    pads[i].classList.add('on');
    later(() => pads[i].classList.remove('on'), TAP_MS);
    if (i !== seq[pos]) {
      cue.lose();
      return end(false);
    }
    score += round;
    cue.tap();
    fr.score.textContent = `${score} of ${PERFECT}`;
    pos += 1;
    if (pos === seq.length) {
      phase = 'show'; // no taps until the next sequence is shown
      store.addLifetime('echoRounds', 1); // lifetime Gem Echo rounds cleared over all games
      if (round === ROUNDS) return end(true);
      cue.hit();
      status.textContent = `Round ${round} cleared. The next round starts in a moment.`;
      later(startRound, 800);
    }
  }

  function end(won) {
    phase = 'done';
    clearTimers();
    pads.forEach((p) => p.classList.remove('on'));
    const xp = 10 + Math.min(40, Math.floor(score / 10));
    const r = store.recordArcade(ID, score, xp);
    if (score === PERFECT) store.addLifetime('perfects', 1); // lifetime perfect games
    cue.finish(won);
    if (r.newBest && score > 0) cue.best();
    fr.best.textContent = bestLabel(r.best, PERFECT);
    status.textContent = won ? 'All eight rounds cleared.' : `Wrong gem in round ${round}.`;
    const heading = won ? (score === PERFECT ? 'Perfect echo' : 'All eight rounds') : r.newBest && score > 0 ? newBestHeading(r, score) : 'Game over';
    const text = won ? `You finished all ${ROUNDS} rounds: ${score} points and ${xp} XP.` : `You reached round ${round} of ${ROUNDS}: ${score} points and ${xp} XP.`;
    fr.show(heading, text, [
      { label: 'Play again', primary: true, onClick: start },
      { label: 'Lobby', onClick: () => (location.hash = '#/') },
    ]);
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    clearTimers();
    seq = [];
    round = 0;
    score = 0;
    fr.hide();
    startRound();
  }

  fr.show('Gem Echo', 'Watch the gems light up, then tap them back in the same order. Each round adds one gem.', [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      phase = 'done';
      clearTimers();
    },
  };
}

/** Tile art for the lobby: four gems, one of them lit. */
export const art = () =>
  h('div', { class: 'art art-echo' }, h('div', { class: 'art-rays' }), h('div', { class: 'ge-tile' }, COLOURS.map((c, i) => h('span', { class: `ge-dot ge-${c}${i === 1 ? ' lit' : ''}` }))));
