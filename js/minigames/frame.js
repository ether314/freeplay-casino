// Shared layout for the arcade mini-games: header, score line, a stage, and an overlay for start and results.
import { h, isModalOpen } from '../ui.js';
import { needStyle } from '../style-on-demand.js';
import * as store from '../store.js';
import { STARS, nextStarAt, starsFor } from '../features/medals.js';
import { ACHIEVEMENTS, PLAYS_AT, achievementProgress, nextInGroup } from '../features/achievements.js';

// A tap this soon after Start is the second half of a double tap, not a move.
const GUARD_MS = 300;
// How long a round with something moving holds still after the player comes back to it.
const READY_MS = 900;

// Timeouts that wait while the player cannot see the round: a hidden tab, or a dialog over the page. Each waiting job
// keeps the time it had left. A game with its own animation loop or clock hooks onPause and onResume.
function pausableClock() {
  const jobs = new Map(); // id -> { fn, left, at, handle }
  const pausers = [];
  const resumers = [];
  let seq = 0;
  let paused = false;
  const arm = (id) => {
    const job = jobs.get(id);
    job.at = performance.now();
    job.handle = setTimeout(() => {
      jobs.delete(id);
      job.fn();
    }, job.left);
  };
  return {
    later(fn, ms) {
      const id = ++seq;
      jobs.set(id, { fn, left: ms });
      if (!paused) arm(id);
      return id;
    },
    cancel(id) {
      const job = jobs.get(id);
      if (!job) return;
      clearTimeout(job.handle);
      jobs.delete(id);
    },
    clear() {
      jobs.forEach((job) => clearTimeout(job.handle));
      jobs.clear();
    },
    pause() {
      if (paused) return;
      paused = true;
      const now = performance.now();
      jobs.forEach((job) => {
        clearTimeout(job.handle);
        job.left = Math.max(0, job.left - (now - job.at));
      });
      pausers.forEach((fn) => fn());
    },
    resume() {
      if (!paused) return;
      paused = false;
      [...jobs.keys()].forEach(arm);
      resumers.forEach((fn) => fn());
    },
    get paused() {
      return paused;
    },
    /** Whether anything would move on its own: an animation loop of the game's, or a timer still waiting. */
    get moving() {
      return pausers.length > 0 || jobs.size > 0;
    },
    onPause: (fn) => pausers.push(fn),
    onResume: (fn) => resumers.push(fn),
  };
}

// Pictures a round will need, asked for when its game opens: the first gem must not appear blank, or not at all on a
// dropped connection. They are held, so the browser keeps them for the round.
const held = new Map();
// each game's skin stylesheet, the same one js/card-skin.js asks for by the board's class
const SKINS = { whack: 'whack', catch: 'catch', stack: 'stack', memory: 'gempairs', echo: 'gemecho', lockpick: 'lockpick', strike: 'strike', reaction: 'reaction', dig: 'gemdig' };
const PICTURE_WAIT_MS = 12000; // after this Start opens anyway: a picture that never comes must not close the game
// The games whose start and result cards show their rendered cover (assets/tables/cover-<id>.webp) above the title.
const COVERED = new Set(['catch', 'echo', 'memory', 'lockpick', 'strike', 'whack', 'reaction', 'stack', 'dig']);
export function preload(sources) {
  for (const src of sources) {
    if (held.has(src)) continue;
    const img = new Image();
    img.src = src;
    held.set(src, img);
  }
}

const stat = (label, val) => h('div', { class: 'mg-stat' }, h('span', { text: label }), val);

/** Handlers for a control where the moment matters: it acts when the finger or the key goes down, not on release. A click
 * with no pointer or key behind it (assistive technology) still acts. */
export const onPress = (act) => ({
  onpointerdown: (e) => {
    if (!e.button) act(e);
  },
  onkeydown: (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) act(e);
  },
  onkeyup: (e) => {
    if (e.key === ' ') e.preventDefault();
  },
  onclick: (e) => {
    if (e.detail === 0) act(e);
  },
});

// After a round, the result card shows where the player stands: the level bar and the next arcade goal.
function standing(id, starsBefore) {
  const st = store.getState();
  // how the best score now stands in stars, and the score the next one takes
  const got = starsFor(id, st.arcade.best[id]);
  const atNext = nextStarAt(id, st.arcade.best[id]);
  const stars = STARS[id]
    ? h('p', { class: 'mg-stars small' },
        h('span', { class: 'mg-star-row', 'aria-hidden': 'true' }, [1, 2, 3].map((n) => h('i', { class: n <= got ? 'on' : '', text: '\u2605' }))),
        atNext === null ? (starsBefore < 3 ? 'Third star! All 3 stars.' : 'All 3 stars.') : `${got} of 3 stars. Next at ${atNext} ${id === 'stack' ? 'slabs' : 'points'}.`)
    : null;
  const level = store.levelFor(st.xp);
  const from = store.xpForLevel(level);
  const to = store.xpForLevel(level + 1);
  const bar = h('i');
  bar.style.width = `${Math.min(100, Math.round(((st.xp - from) / (to - from)) * 100))}%`;
  // this game's own goal first; once it has none left, the next in the arcade, then any
  const next = ACHIEVEMENTS.find((a) => PLAYS_AT[a.id] === id && !st.achievements[a.id])
    ?? nextInGroup(st.achievements, 'Arcade') ?? ACHIEVEMENTS.find((a) => !st.achievements[a.id]);
  const fraction = next ? achievementProgress(next.id, st) : null;
  return h(
    'div',
    { class: 'mg-standing' },
    h('p', { class: 'mg-level small', text: `Level ${level} \u00b7 ${to - st.xp} XP to level ${level + 1}` }),
    h('span', { class: 'mg-xp', 'aria-hidden': 'true' }, bar),
    stars,
    next ? h('p', { class: 'mg-next small', text: `Next: ${next.name}. ${next.text}${fraction ? ` ${fraction.text}.` : ''}` }) : null,
  );
}

// The games whose score is a running total, so passing the best can be said while the round is still going. Gem Pairs
// counts down, Quick Draw is an average and Lockpick scores only at the end.
const CHASED = ['whack', 'stack', 'catch', 'echo', 'strike', 'dig'];

/** For a round that beat a best from an earlier day: "That beats 90, your best since Feb 20." Otherwise null. */
function beatLine(before, now) {
  if (!(before.best > 0 && now > before.best) || !before.on || before.on === store.today()) return null;
  const day = new Date(`${before.on}T12:00:00`);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const since = day.toDateString() === yesterday.toDateString() ? 'yesterday' : day.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `That beats ${before.best.toLocaleString('en-US')}, your best since ${since}.`;
}

/** Builds the frame. The game draws into `board`; `show()` puts a message over the stage. */
// The screen a mini-game was opened from, so its way back goes there: Arcade, or else the lobby.
let cameFrom = '';
if (typeof window !== 'undefined') window.addEventListener('hashchange', (e) => { cameFrom = new URL(e.oldURL).hash; });

export function frame({ title, rules, timeLabel = 'Time' }) {
  const fromArcade = cameFrom === '#/arcade';
  const id = location.hash.replace(/^#\//, ''); // the game this frame is for, as its route names it
  store.takePickXp(); // a pick bonus left over from a round whose card never showed belongs to that round, not to this one
  import('../fx.js').then((fx) => fx.loadWinArt()); // a perfect round or a third star throws coins: have them before it ends
  const score = h('strong', { class: 'mg-score', text: '0' });
  const time = h('strong', { class: 'mg-time', text: '' });
  const best = h('strong', { class: 'mg-best', text: '0' });
  const board = h('div', { class: 'mg-board' });
  const overlay = h('div', { class: 'mg-overlay', tabindex: '-1', role: 'group' });
  const ready = h('p', { class: 'mg-ready', 'aria-hidden': 'true', hidden: true, text: 'Get ready…' });
  const stage = h('div', { class: 'mg-stage' }, board, overlay, ready);
  // Start waits for the board's pictures: on a slow connection a round would otherwise run on a blank board and be lost.
  const holdForPictures = (button) => {
    if (!button || typeof Image !== 'function') return;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Getting the pictures…';
    const open = () => {
      clearTimeout(cap);
      button.disabled = false;
      button.textContent = label;
    };
    const cap = setTimeout(open, PICTURE_WAIT_MS);
    // The skin's stylesheet first: it names pictures, and a board must not change its look in the middle of a round.
    const sheet = SKINS[id] ? needStyle(`css/${SKINS[id]}skin.css`) : Promise.resolve();
    sheet.then(() => {
      const urls = new Set(held.keys()); // what preload() asked for, and below what the board already shows
      for (const part of [board, ...board.querySelectorAll('*')]) {
        if (part.tagName === 'IMG' && part.getAttribute('src')) urls.add(part.src);
        for (const pseudo of [null, '::before', '::after']) {
          for (const found of getComputedStyle(part, pseudo).backgroundImage.matchAll(/url\("([^"]+)"\)/g)) urls.add(found[1]);
        }
      }
      const waiting = [...urls].map((url) => Object.assign(new Image(), { src: url })).filter((img) => !img.complete);
      return Promise.all(waiting.map((img) => img.decode().catch(() => {}))); // a picture that fails does not hold the game
    }).then(open, open);
  };
  // With large text a card can be taller than the board, and its button is then out of sight below an inner scroll. The
  // board grows to hold it instead; a card that fits changes nothing.
  const fitCard = () => {
    stage.style.minHeight = '';
    if (!overlay.hidden && overlay.scrollHeight > overlay.clientHeight + 1) stage.style.minHeight = `${overlay.scrollHeight + stage.offsetHeight - stage.clientHeight}px`;
  };
  const cardSize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => requestAnimationFrame(fitCard)) : null;
  cardSize?.observe(overlay);
  // what a screen reader is told: a round's result, and what a game says while it runs. The card alone is silent unless the
  // focus happens to move to it.
  const voice = h('p', { class: 'sr-only mg-voice', role: 'status' });
  // the same words again (a second bomb at the same score, "Show again") would not be announced: a trailing space makes them new
  const say = (text) => { voice.textContent = text && voice.textContent === text ? `${text}\u00a0` : text; };
  // While this round's score is above the saved best, the Score box says so (and once, aloud). It steps back if the score
  // drops under the best again (a bomb in Whack-a-Gem).
  const scoreStat = stat('Score', score);
  const passed = h('p', { class: 'sr-only mg-passed', role: 'status' });
  let toBeat = 0;
  const lead = (on) => {
    scoreStat.classList.toggle('mg-ahead', on);
    scoreStat.querySelector('span').textContent = on ? 'New best' : 'Score';
  };
  new MutationObserver(() => {
    const on = toBeat > 0 && parseInt(score.textContent, 10) > toBeat;
    lead(on);
    if (on && !passed.textContent) passed.textContent = 'Past your best.';
  }).observe(score, { childList: true, characterData: true, subtree: true });
  const el = h(
    'section',
    { class: 'mg', 'aria-label': title },
    h('header', { class: 'mg-head' }, h('a', { class: 'mg-back', href: fromArcade ? '#/arcade' : '#/', text: fromArcade ? '← Arcade' : '← Lobby' }), h('h2', { text: title, role: 'heading', 'aria-level': '1' })),
    h('div', { class: 'mg-hud' }, scoreStat, stat(timeLabel, time), stat('Best', best)),
    stage,
    h('p', { class: 'mg-rules muted small', text: rules }),
    voice,
    passed,
  );
  // A round waits while the tab is hidden or a dialog (the reality check, Your numbers, a paytable) is over the page.
  const clock = pausableClock();
  let beat = 0;
  const checkAway = () => {
    if (document.hidden || isModalOpen()) {
      clearTimeout(beat);
      beat = 0;
      ready.hidden = true;
      clock.pause();
      return;
    }
    if (!clock.paused || beat) return;
    // a round on screen with something moving comes back after a beat, so the player is not caught mid-action
    if (!(played && overlay.hidden && clock.moving)) return clock.resume();
    ready.hidden = false;
    say('Get ready.');
    beat = setTimeout(() => {
      beat = 0;
      ready.hidden = true;
      clock.resume();
    }, READY_MS);
  };
  document.addEventListener('visibilitychange', checkAway);
  const watcher = new MutationObserver(checkAway);
  watcher.observe(document.body, { childList: true });
  checkAway();
  // "Fewer flashes and shakes" (Your numbers, or another tab) applies to the game that is open, not only to the next one.
  const calm = () => el.classList.toggle('calm', !!store.getState().settings.reducedEffects);
  calm();
  const offCalm = store.subscribe(calm);
  const dispose = () => {
    cardSize?.disconnect();
    offCalm();
    document.removeEventListener('visibilitychange', checkAway);
    watcher.disconnect();
    clearTimeout(beat);
    clock.clear();
  };

  let played = false; // a round has started, so the next card is a result
  let starsBefore = 0; // the stars the best score had when that round started
  let hadBefore = new Set(); // the achievements unlocked by then
  let bestBefore = { best: 0, on: null }; // and the best itself, with the day it was set

  // A held Enter or Space must not press the board over and over.
  board.addEventListener('keydown', (e) => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  }, true);
  // Right after Start, a pointer press is swallowed before any game sees it. The keyboard is not held back.
  let guardUntil = 0;
  const guard = (e) => {
    // by the event's own time: a busy page may handle the second tap late, and it is still the second tap
    if (e.timeStamp >= guardUntil || (e.type === 'click' && e.detail === 0)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  stage.addEventListener('pointerdown', guard, true);
  stage.addEventListener('click', guard, true);

  const show = (heading, text, buttons, { fromBoard, extra } = {}) => {
    // coins fly once, on the result of the round that earned the third star (Gem Pairs throws its own on every clear)
    const thirdStar = played && starsBefore < 3 && starsFor(id, store.getState().arcade.best[id]) === 3;
    // (the effects are loaded when needed: this module is also read by the Node checks, which have no page for them)
    if (thirdStar && id !== 'memory' && !store.getState().settings.reducedEffects) import('../fx.js').then((fx) => fx.chipBurst(stage, 14));
    const pick = store.takePickXp(); // a pick play's bonus, shown once on its result
    const beat = played ? beatLine(bestBefore, store.getState().arcade.best[id]) : null;
    // with pop-ups quiet, the card is the only place a new achievement is named
    const earned = played && store.getState().settings.quietToasts ? ACHIEVEMENTS.filter((a) => store.getState().achievements[a.id] && !hadBefore.has(a.id)) : [];
    const unlocked = earned.length ? `Unlocked: ${earned.map((a) => `${a.name} (+${a.xp} XP)`).join(', ')}.` : '';
    overlay.replaceChildren(
      // the game's own rendered cover above its title (decorative: the heading names the game)
      ...(COVERED.has(id) ? [h('img', { class: 'mg-cover', src: `assets/tables/cover-${id}.webp`, alt: '', width: '510', height: '312', decoding: 'async' })] : []),
      h('h3', { class: COVERED.has(id) ? 'mg-title' : null, text: heading }), // null: a game without a cover keeps its old title
      h('p', { text }),
      ...(beat ? [h('p', { class: 'mg-beat small', text: beat })] : []),
      ...(extra ? [extra] : []), // a game's own picture of the round, under its words
      ...(pick ? [h('p', { class: 'mg-pick muted small', text: `Today's pick: +${pick} XP.` })] : []),
      ...(unlocked ? [h('p', { class: 'mg-unlocked small', text: unlocked })] : []),
      ...(played ? [standing(id, starsBefore)] : []),
      h(
        'div',
        { class: 'mg-actions' },
        // every game's card names the lobby as the way out; opened from Arcade, that button leads back there
        buttons.map((b) => (fromArcade && b.label === 'Lobby' ? { label: 'Arcade', onClick: () => (location.hash = '#/arcade') } : b))
          .map((b) => h('button', { class: 'btn ' + (b.primary ? 'btn-primary' : 'btn-ghost'), text: b.label, onclick: b.onClick })),
      ),
    );
    // the board under the card cannot be used, so it cannot be tabbed to either; focus that was on it moves to the card
    // (not to a button: a key still being tapped must not start the next game)
    // A game that disables its board before the card shows says where focus was (`fromBoard`).
    const onBoard = board.contains(document.activeElement) || (!!fromBoard && document.activeElement === document.body);
    // a result card takes focus from the board and is read by its name, then the voice says the heading: not both the same
    overlay.setAttribute('aria-label', played ? 'Round result' : heading);
    overlay.hidden = false;
    board.inert = true;
    for (const part of overlay.children) cardSize?.observe(part);
    if (!played) holdForPictures(overlay.querySelector('.mg-actions .btn-primary'));
    if (onBoard) overlay.focus({ preventScroll: true });
    if (played) say(`${heading}. ${text}${beat ? ` ${beat}` : ''}${unlocked ? ` ${unlocked}` : ''}`); // not the start card: it is read where it stands
  };
  // On a small phone the foot of the board (the basket, the base slab) can start below the screen, or its top under the
  // header, and a game field takes the swipe that would scroll to it. So the page moves just enough to show the board,
  // keeping its top below the header.
  const bringIntoView = () => {
    const rect = stage.getBoundingClientRect();
    const header = Math.max(0, document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0);
    const above = rect.top - header - 4; // how far the board's top is below the header
    if (above >= 0 && rect.bottom <= window.innerHeight) return;
    window.scrollBy({ top: above < 0 ? above : Math.min(rect.bottom - window.innerHeight + 4, above), behavior: 'instant' });
  };
  // Start was pressed on the card: focus goes on to the board's first control, so the keyboard carries straight on.
  const hide = () => {
    const fromCard = overlay.contains(document.activeElement);
    overlay.hidden = true;
    stage.style.minHeight = ''; // at once: a game measures its board as the round starts
    board.inert = false;
    say('');
    played = true;
    starsBefore = starsFor(id, store.getState().arcade.best[id]);
    hadBefore = new Set(Object.keys(store.getState().achievements));
    bestBefore = { best: store.getState().arcade.best[id] ?? 0, on: store.getState().arcade.bestOn?.[id] ?? null };
    toBeat = CHASED.includes(id) ? bestBefore.best : 0;
    passed.textContent = '';
    lead(false);
    guardUntil = performance.now() + GUARD_MS;
    bringIntoView();
    if (!fromCard) return;
    const first = board.matches('[tabindex]') ? board : board.querySelector('button:not(:disabled), select, [tabindex="0"]');
    (first || board).focus({ preventScroll: true });
  };
  // The result card steps aside so the board can show something (it stays unusable), then comes back as it was, with the
  // focus where it had been. Returns the call that brings it back.
  const peek = () => {
    const held = overlay.contains(document.activeElement) ? document.activeElement : null;
    overlay.dataset.peek = ''; // js/fx.js leaves a card that only steps aside alone: no round starts or ends
    overlay.hidden = true;
    return () => {
      overlay.hidden = false;
      queueMicrotask(() => delete overlay.dataset.peek); // after the watcher has seen the card come back
      held?.focus({ preventScroll: true });
    };
  };
  return { el, board, stage, score, time, best, show, hide, peek, say, clock, later: clock.later, dispose };
}

/** Number keys for a game's board: `act(n)` gets 0 for the 1 key, and so on up to `count`. The number pad counts as it
 *  is laid out (7 8 9 on top) when `pad` is set. Held keys, chords, typing in a field and open dialogs are left alone.
 *  Returns the call that takes the keys away again. */
export function numberKeys(count, act, { pad = false } = {}) {
  const onKey = (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isModalOpen() || e.target.closest?.('input, select, textarea')) return;
    const m = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (!m) return;
    let n = Number(m[2]) - 1;
    if (pad && m[1] === 'Numpad') n = (2 - Math.floor(n / 3)) * 3 + (n % 3);
    if (n < count) {
      e.preventDefault();
      act(n);
    }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

/** Arrow keys move the focus over a board's grid of buttons, `cols` to a row; a button that is disabled is passed over,
 *  and the edge of a row or of the board is where it stops. */
export function arrowGrid(grid, cols) {
  grid.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    if (!step || e.ctrlKey || e.metaKey || e.altKey) return;
    const all = [...grid.querySelectorAll('button')];
    let i = all.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault(); // the page does not scroll under a board being walked
    const row = Math.floor(i / cols);
    for (i += step; i >= 0 && i < all.length; i += step) {
      if (Math.abs(step) === 1 && Math.floor(i / cols) !== row) return;
      if (!all[i].disabled) return all[i].focus();
    }
  });
}

/** The best label in a game's header: "120" when there is no known perfect, "120 of 150" when there is. */
export const bestLabel = (best, perfect) => (perfect ? `${best} of ${perfect}` : String(best));

/** The heading after a new best: "New best, +12" when it beat the old best by 12, or "First score" on a first play, when
 * there is nothing to beat. `r` is what recordArcade returned. */
export const newBestHeading = (r, score) => (r.first ? 'First score' : `New best, +${score - r.previous}`);

/** The line that names the daily pick's bonus on a result: " Today's pick: +10 XP." when this play paid it, else nothing. `r` is recordArcade's result. */
