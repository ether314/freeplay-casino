// Quick Draw: five rounds. The stage waits, then turns green. Tap as soon as it does.
// Tapping early restarts that round, and so does a tap within 100 ms of the green, which no one can react to.
// Score = 600 minus your average reaction in milliseconds (never below 0).
// Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, newBestHeading, onPress } from './frame.js';
import * as cue from './cue.js';

const ID = 'reaction';
const ROUNDS = 5;
const CEIL = 600;
const FLOOR_MS = 100; // faster than this is a guess, not a reaction

export const scoreFor = (avgMs) => Math.max(0, Math.round(CEIL - avgMs));

export function mount(root, ctx) {
  const fr = frame({
    title: 'Quick Draw',
    timeLabel: 'Round',
    rules: 'Wait for the green. Tap as soon as it shows. Tapping early, or within a tenth of a second of the green, restarts that round. Five rounds; a quick average scores higher. With the keyboard, Tab to the pad and press Enter. Switch away and the round you are on starts over.',
  });
  fr.el.classList.toggle('calm', !!store.getState().settings.reducedEffects);
  root.append(fr.el);
  // The best with its average, as the Arcade table names it: "515 (about 85 ms)". The score is CEIL minus the average.
  // The average goes on a second line of its own, or the value runs out of its box.
  const showBest = (n) => fr.best.replaceChildren(String(n), ...(n > 0 ? [' ', h('small', { text: `(about ${CEIL - n} ms)` })] : []));
  showBest(store.getState().arcade.best[ID] ?? 0);
  fr.time.textContent = `1 of ${ROUNDS}`;

  const pad = h('button', { class: 'qd-pad', 'aria-label': 'Reaction pad', ...onPress(onTap) });
  const label = h('span', { class: 'qd-label', text: '' });
  pad.append(label);
  fr.board.append(pad);

  let times = [];
  let phase = 'idle'; // idle | wait | go | held | done
  let goAt = 0;
  let pending = 0; // the one timer a round waits on
  const later = (fn, ms) => {
    fr.clock.cancel(pending);
    pending = fr.later(fn, ms);
  };

  function setPad(state, text) {
    pad.className = 'qd-pad ' + state;
    label.textContent = text;
    fr.say(text); // the pad's own name stays "Reaction pad", so its words are said from the game's voice
  }

  function startRound() {
    phase = 'wait';
    // The round is named on the pad: round 1 is the first one played, counted from the rounds already timed.
    setPad('wait', `Round ${times.length + 1} of ${ROUNDS}. Wait for green…`);
    fr.time.textContent = `${times.length + 1} of ${ROUNDS}`;
    fr.score.textContent = times.length ? String(scoreFor(avg())) : '0';
    later(
      () => {
        if (phase !== 'wait') return;
        phase = 'go';
        goAt = performance.now();
        setPad('go', 'TAP!');
      },
      1200 + Math.random() * 2800,
    );
  }

  const avg = () => (times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0);

  // Too early: restart this round. The buzz is the feel layer's (js/fx.js watches the pad turn `early`).
  function early() {
    phase = 'wait';
    setPad('early', 'Too early. Wait for green…');
    later(startRound, 700);
  }

  function onTap() {
    if (fr.clock.paused) return;
    if (phase === 'wait') return early();
    if (phase !== 'go') return;
    const ms = performance.now() - goAt;
    if (ms < FLOOR_MS) return early();
    times.push(ms);
    store.addLifetime('taps', 1); // lifetime timed taps over all rounds
    store.noteTap(ms);
    setPad('hit', `${Math.round(ms)} ms`);
    fr.score.textContent = String(scoreFor(avg()));
    phase = 'idle';
    if (times.length === ROUNDS) {
      later(finish, 700);
    } else {
      later(startRound, 900);
    }
  }

  // A wait or a green that the player could not see does not count: that round starts again.
  fr.clock.onPause(() => {
    if (phase !== 'wait' && phase !== 'go') return;
    fr.clock.cancel(pending);
    phase = 'held';
    setPad('wait', 'Paused');
  });
  fr.clock.onResume(() => {
    if (phase === 'held') startRound();
  });

  function start() {
    if (!ctx.ensurePlayable()) return;
    fr.clock.clear();
    times = [];
    fr.hide();
    fr.score.textContent = '0';
    startRound();
  }

  // The five times as bars under the result's words: a slower tap is a taller bar, the quickest is marked.
  function bars() {
    const whole = times.map((t) => Math.round(t));
    const [quick, slow] = [Math.min(...whole), Math.max(...whole)];
    return h('div', { class: 'qd-bars', role: 'img', 'aria-label': `Your times: ${whole.join(', ')} ms. Quickest ${quick} ms.` },
      whole.map((ms) => h('span', { class: ms === quick ? 'quick' : '' }, h('i', { style: `height:${Math.max(4, Math.round((ms / slow) * 26))}px` }), h('small', { text: String(ms) }))));
  }

  function finish() {
    phase = 'done';
    const score = scoreFor(avg());
    const xp = 10 + Math.min(40, Math.floor(score / 10));
    const before = store.getState().arcade.recent?.[ID]?.at(-1); // the last round's points, read before this one joins them
    const r = store.recordArcade(ID, score, xp);
    store.addLifetime('reactionGames', 1); // lifetime Quick Draw games finished
    cue.finish(score > 0);
    if (r.newBest && score > 0) cue.best();
    showBest(r.best);
    setPad('idle', ''); // the result card sits over the pad, so a word left on it would show through
    const heading = !score ? `Under ${CEIL} ms scores` : r.newBest ? newBestHeading(r, score) : 'Quick Draw';
    const tip = score ? '' : ' Tap as soon as the pad turns green.';
    const by = score - before;
    const change = before === undefined || !score ? '' : by ? ` ${Math.abs(by)} ${Math.abs(by) === 1 ? 'point' : 'points'} ${by > 0 ? 'more' : 'fewer'} than last time.` : ' The same as last time.';
    fr.show(heading, `Average ${Math.round(avg())} ms over ${ROUNDS} rounds: ${score} points and ${xp} XP.${change}${tip}`, [
      { label: 'Play again', primary: true, onClick: start },
      { label: 'Lobby', onClick: () => (location.hash = '#/') },
    ], { extra: bars() });
  }

  // No label until a round starts: the start screen's text sits over the pad, so a label there would show through it.
  setPad('idle', '');
  // the quickest tap is kept from 2026-12-23: left out where the best score's average (600 minus it) was quicker than it
  const { stats, arcade } = store.getState();
  const best = arcade.best[ID] || 0;
  const quickest = stats.quickest && (!best || stats.quickest <= 601 - best) ? stats.quickest : 0;
  fr.show('Quick Draw', 'Five rounds. Wait for the green, then tap as fast as you can.' + (quickest ? ` Quickest tap on record: ${quickest} ms.` : ''), [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      phase = 'done';
      fr.dispose();
    },
  };
}

/** Tile art for the lobby: a green signal light. */
export const art = () => h('div', { class: 'art art-reaction' }, h('div', { class: 'art-rays' }), h('div', { class: 'qd-tile' }, h('span', { class: 'qd-light' })));
