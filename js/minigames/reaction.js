// Quick Draw: five rounds. The stage waits, then turns green. Tap as soon as it does.
// Tapping early restarts that round. Score = 600 minus your average reaction in milliseconds (never below 0).
// Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame, newBestHeading } from './frame.js';
import * as cue from './cue.js';

const ID = 'reaction';
const ROUNDS = 5;
const CEIL = 600;
const FLOOR_MS = 100; // a tap this soon after the green was on its way before it: it counts as early

export const scoreFor = (avgMs) => Math.max(0, Math.round(CEIL - avgMs));

export function mount(root, ctx) {
  const fr = frame({
    title: 'Quick Draw',
    timeLabel: 'Round',
    rules: 'Wait for the green. Tap as soon as it shows. Tapping early, or within a tenth of a second of the green, restarts that round. Five rounds; a quick average scores higher. With the keyboard, Tab to the pad and press Enter.',
  });
  fr.el.classList.toggle('calm', !!store.getState().settings.reducedEffects);
  root.append(fr.el);
  // The best with its average, as the Arcade table names it: "515 (about 85 ms)". The score is CEIL minus the average.
  const bestText = (n) => (n > 0 ? `${n} (about ${CEIL - n} ms)` : String(n));
  fr.best.textContent = bestText(store.getState().arcade.best[ID] ?? 0);
  fr.time.textContent = `1 of ${ROUNDS}`;

  const pad = h('button', { class: 'qd-pad', 'aria-label': 'Reaction pad', onpointerdown: onTap, onclick: (e) => { if (e.detail === 0) onTap(e); } });
  const label = h('span', { class: 'qd-label', text: '' });
  pad.append(label);
  fr.board.append(pad);

  let times = [];
  let phase = 'idle'; // idle | wait | go | done
  let goAt = 0;
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function setPad(state, text) {
    pad.className = 'qd-pad ' + state;
    label.textContent = text;
  }

  function startRound() {
    phase = 'wait';
    // The round is named on the pad: round 1 is the first one played, counted from the rounds already timed.
    setPad('wait', `Round ${times.length + 1} of ${ROUNDS}. Wait for green…`);
    fr.time.textContent = `${times.length + 1} of ${ROUNDS}`;
    fr.score.textContent = String(scoreFor(avg()));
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

  function onTap(e) {
    if (e && e.button) return;
    if (phase === 'wait' || (phase === 'go' && performance.now() - goAt < FLOOR_MS)) {
      // Too early: restart this round.
      phase = 'wait';
      timers.forEach(clearTimeout);
      timers = [];
      cue.lose();
    setPad('early', 'Too early. Wait for green…');
      later(startRound, 700);
      return;
    }
    if (phase !== 'go') return;
    const ms = performance.now() - goAt;
    times.push(ms);
    store.addLifetime('taps', 1); // lifetime timed taps over all rounds
    cue.hit();
    setPad('hit', `${Math.round(ms)} ms`);
    fr.score.textContent = String(scoreFor(avg()));
    phase = 'idle';
    if (times.length === ROUNDS) {
      later(finish, 700);
    } else {
      later(startRound, 900);
    }
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    timers.forEach(clearTimeout);
    timers = [];
    times = [];
    fr.hide();
    fr.score.textContent = '0';
    startRound();
  }

  function finish() {
    phase = 'done';
    const score = scoreFor(avg());
    const xp = 10 + Math.min(40, Math.floor(score / 10));
    const r = store.recordArcade(ID, score, xp);
    store.addLifetime('reactionGames', 1); // lifetime Quick Draw games finished
    cue.finish(score > 0);
    if (r.newBest && score > 0) cue.best();
    fr.best.textContent = bestText(r.best);
    setPad('idle', 'Done');
    const heading = r.newBest && score > 0 ? newBestHeading(r, score) : 'Quick Draw';
    fr.show(heading, `Average ${Math.round(avg())} ms over ${ROUNDS} rounds: ${score} points and ${xp} XP.`, [
      { label: 'Play again', primary: true, onClick: start },
      { label: 'Lobby', onClick: () => (location.hash = '#/') },
    ]);
  }

  // No label until a round starts: the start screen's text sits over the pad, so a label there would show through it.
  setPad('idle', '');
  fr.show('Quick Draw', 'Five rounds. Wait for the green, then tap as fast as you can.', [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      phase = 'done';
      timers.forEach(clearTimeout);
    },
  };
}

/** Tile art for the lobby: a green signal light. */
export const art = () => h('div', { class: 'art art-reaction' }, h('div', { class: 'art-rays' }), h('div', { class: 'qd-tile' }, h('span', { class: 'qd-light' })));
