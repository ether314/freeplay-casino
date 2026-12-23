// Gem Echo: watch the gems light up, then tap them back in the same order. Each round adds one gem.
// Every gem you get right scores its round number, so a perfect game of eight rounds scores PERFECT.
// A wrong tap ends the game. Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, bestLabel, newBestHeading, numberKeys } from './frame.js';
import * as cue from './cue.js';

const ID = 'echo';
const ROUNDS = 8;
const COLOURS = ['ruby', 'emerald', 'topaz', 'amethyst'];
const SHOW_MS = 450; // how long each gem stays lit while the sequence plays
const GAP_MS = 150; // the gap between two gems
const TAP_MS = 160; // how long a tapped gem stays lit
const LEAD_MS = 600; // "watch" is up for a beat before the first gem lights
const REVEAL_MS = 1300; // after a wrong tap, how long the right gem is shown before the result card

/** The most a perfect game can score: round k has k gems, each worth k. */
export const PERFECT = Array.from({ length: ROUNDS }, (_, i) => (i + 1) * (i + 1)).reduce((a, b) => a + b, 0);

/** How many gems the longest sequence repeated in full had, read from a best score: rounds 1 to k cleared are worth
 * 1 + 4 + ... + k * k, and a broken round adds less than the next square. */
export function longestRun(best) {
  let k = 0;
  for (let sum = 1; k < ROUNDS && best >= sum; sum += (k + 1) * (k + 1)) k += 1;
  return k;
}

export function mount(root, ctx) {
  const fr = frame({
    title: 'Gem Echo',
    timeLabel: 'Round',
    rules: 'Watch the gems light up, then tap them back in the same order. Each round adds one gem. Every gem you get right scores its round number. A wrong tap ends the game; eight rounds finish it. With the keyboard, keys 1 to 4 play the gems, or Tab to a gem and press Enter.',
  });
  fr.el.classList.toggle('calm', !!store.getState().settings.reducedEffects);
  root.append(fr.el);
  // the best with the longest run it holds, on a line of its own, as Lockpick names its guesses
  const showBest = (n) => {
    const run = longestRun(n);
    fr.best.replaceChildren(bestLabel(n, PERFECT), ...(run ? [' ', h('small', { text: `(${run} ${run === 1 ? 'gem' : 'gems'})` })] : []));
  };
  showBest(store.getState().arcade.best[ID] ?? 0);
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
  let replay = false; // a pause broke into the sequence, so it plays again from the start
  let timers = [];
  const later = (fn, ms) => timers.push(fr.later(fn, ms));
  const clearTimers = () => {
    timers.forEach(fr.clock.cancel);
    timers = [];
  };
  let showing = false; // the sequence is on its way (not the wait for the next round)

  function startRound() {
    round += 1;
    seq.push(Math.floor(Math.random() * COLOURS.length));
    pos = 0;
    phase = 'show';
    showing = true;
    status.textContent = `Round ${round} of ${ROUNDS}: watch`;
    fr.time.textContent = `${round} of ${ROUNDS}`;
    fr.score.textContent = `${score} of ${PERFECT}`;
    fr.say(sequenceText());
    later(() => showFrom(0), LEAD_MS);
  }

  // The sequence in words, for a screen reader: the lights and notes alone do not name a gem.
  const sequenceText = () => `Round ${round}: ${seq.map((i) => COLOURS[i]).join(', ')}.`;

  function showFrom(i) {
    if (phase !== 'show') return;
    if (i >= seq.length) {
      phase = 'input';
      showing = false;
      status.textContent = `Round ${round}: your turn. Tap the gems back in order.`;
      return;
    }
    pads[seq[i]].classList.add('on');
    cue.note(seq[i]);
    later(() => {
      pads[seq[i]].classList.remove('on');
      later(() => showFrom(i + 1), GAP_MS);
    }, SHOW_MS);
  }

  fr.clock.onPause(() => {
    if (!showing) return;
    showing = false;
    replay = true;
    clearTimers();
    pads.forEach((p) => p.classList.remove('on'));
  });
  fr.clock.onResume(() => {
    if (!replay) return;
    replay = false;
    showing = true;
    later(() => showFrom(0), 500);
  });

  function press(i) {
    if (phase !== 'input' || fr.clock.paused) return;
    pads[i].classList.add('on');
    later(() => pads[i].classList.remove('on'), TAP_MS);
    if (i !== seq[pos]) {
      cue.lose();
      return end(false, i);
    }
    score += round;
    cue.note(i);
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

  // From the card of a broken round: it steps aside while the whole sequence plays once more, the answer marks put away
  // and put back after. Nothing is scored and no gem takes a tap.
  function showAgain() {
    const back = fr.peek();
    const marks = pads.map((p) => ['on', 'answer', 'wrong'].filter((c) => p.classList.contains(c)));
    pads.forEach((p) => p.classList.remove('on', 'answer', 'wrong'));
    const said = status.textContent;
    status.textContent = 'The sequence, once more.';
    fr.say(sequenceText());
    const step = (i) => {
      if (i >= seq.length) {
        marks.forEach((m, k) => m.length && pads[k].classList.add(...m));
        status.textContent = said;
        return back();
      }
      pads[seq[i]].classList.add('on');
      cue.note(seq[i]);
      later(() => {
        pads[seq[i]].classList.remove('on');
        later(() => step(i + 1), i + 1 < seq.length ? GAP_MS : LEAD_MS);
      }, SHOW_MS);
    };
    later(() => step(0), LEAD_MS);
  }

  function end(won, tapped) {
    phase = 'done';
    showing = false;
    clearTimers();
    pads.forEach((p) => p.classList.remove('on'));
    if (!won) {
      // show what was wanted: the right gem lit and ringed, the one tapped crossed out
      pads[seq[pos]].classList.add('on', 'answer');
      pads[tapped].classList.add('wrong');
    }
    const xp = 10 + Math.min(40, Math.floor(score / 10));
    const r = store.recordArcade(ID, score, xp);
    if (score === PERFECT) store.addLifetime('perfects', 1); // lifetime perfect games
    cue.finish(won);
    if (r.newBest && score > 0) cue.best();
    showBest(r.best);
    status.textContent = won ? 'All eight rounds cleared.' : `Wrong gem in round ${round}.`;
    const heading = won ? (score === PERFECT ? 'Perfect echo' : 'All eight rounds') : r.newBest && score > 0 ? newBestHeading(r, score) : 'Game over';
    const run = longestRun(r.best);
    const longest = !won && run ? ` Longest run so far: ${run} ${run === 1 ? 'gem' : 'gems'}.` : '';
    const text = won ? `You finished all ${ROUNDS} rounds: ${score} points and ${xp} XP.` : `You reached round ${round} of ${ROUNDS}: ${score} points and ${xp} XP.${longest}`;
    const card = () =>
      fr.show(heading, text, [
        { label: 'Play again', primary: true, onClick: start },
        ...(won ? [] : [{ label: 'Show again', onClick: showAgain }]),
        { label: 'Lobby', onClick: () => (location.hash = '#/') },
      ]);
    if (won) card();
    else later(card, REVEAL_MS);
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    clearTimers();
    // only the marks that are there: taking a class off a pad that lacks it still reports the pad as changed
    pads.filter((p) => p.matches('.answer, .wrong')).forEach((p) => p.classList.remove('on', 'answer', 'wrong'));
    seq = [];
    round = 0;
    score = 0;
    fr.hide();
    startRound();
  }

  const held = longestRun(store.getState().arcade.best[ID] || 0);
  fr.show('Gem Echo', 'Watch the gems light up, then tap them back in the same order. Each round adds one gem.' + (held ? ` Your longest run: ${held} ${held === 1 ? 'gem' : 'gems'}.` : ''), [{ label: 'Start', primary: true, onClick: start }]);

  const dropKeys = numberKeys(COLOURS.length, press);
  return {
    unmount() {
      phase = 'done';
      dropKeys();
      fr.dispose();
    },
  };
}

/** Tile art for the lobby: four gems, one of them lit. */
export const art = () =>
  h('div', { class: 'art art-echo' }, h('div', { class: 'art-rays' }), h('div', { class: 'ge-tile' }, COLOURS.map((c, i) => h('span', { class: `ge-dot ge-${c}${i === 1 ? ' lit' : ''}` }))));
