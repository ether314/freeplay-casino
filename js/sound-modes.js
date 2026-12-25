// Sound modes (art lane, 2026-12-14; the owner: "make tons of new sounds based on different modes of the game like jackpot ... the music is just too
// monotonous"). One loop for a whole evening gets old, so the music follows how the play is going. This file watches the rounds the store records
// and the sounds the games already ask for, and asks js/audio.js to play a mode's loop over the screen's own (setMode); the screen's loop comes back
// when the mode ends, and a new screen ends any mode (setTrack). No game calls anything here: a game is covered without being listed.
//
//   jackpot     a win of 60 times the stake or more (a bigger fanfare at 100x): 16 to 20 seconds
//   bigwin      a win of 10 times the stake or more: 9 seconds (12 from 30x, with a mega-win stinger)
//   bonusrush   a game asks for the bonus sound (`bonus`): 14 seconds
//   suspense    a game asks for the tension sound: as long as it says, at least 2 seconds
//   highroller  a stake of 25 or more, or a fifth of the purse: while the stakes stay high
//   hotstreak   three wins in a row: until the next loss
//   lowkey      six losses in a row: until the next win, a slower loop that does not rub it in
//
// Screens that direct their own music (Gumdrop Falls' tumble and free-spin loops, the Vault Rush machines' Hold and Win loop) are left alone. The Gem Rush machines and Girls keep
// a tune for the whole visit, so the modes apply there (the first version of this file skipped them by mistake).
import { getSession, getState, levelFor, subscribe } from './store.js';
import { duckMusicFor, effectState, getMode, onSfx, setMode, sfx } from './audio.js';

const OWN = /^(gumdropfalls|vaultrush)(boost)?$/; // the two that change their own loop (Gumdrop's tumble and free-spin loops, the vault's Hold and Win loop in js/fx.js)
const PRIORITY = { jackpot: 6, bigwin: 5, bonusrush: 5, suspense: 4, highroller: 3, hotstreak: 2, lowkey: 1 };
const HIGH_STAKE = 2500; // 25.00 in cents

const routeId = () => location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || '';
let timed = null; // { name, until } a mode that lasts a while
let steady = null; // a mode that lasts while its condition does (high stakes, a streak)
let timer = 0;
let wins = 0;
let losses = 0;
let seen = null;
let queued = false;
let started = false;
let leaving = false; // true while the route changes: what the old screen pays as it unmounts raises no flourish on the next one

function choose() {
  const now = performance.now();
  if (timed && timed.until <= now) timed = null;
  let best = null;
  for (const m of [timed && timed.name, steady]) if (m && (!best || PRIORITY[m] > PRIORITY[best])) best = m;
  return best;
}
function apply() {
  clearTimeout(timer);
  if (OWN.test(routeId())) return;
  const mode = choose();
  if (mode !== getMode()) setMode(mode);
  if (timed) timer = setTimeout(apply, Math.max(50, timed.until - performance.now() + 20));
}
function hold(name, ms) {
  const until = performance.now() + ms;
  if (!timed || PRIORITY[name] >= PRIORITY[timed.name] || timed.until < until) timed = { name, until };
  apply();
}
// how long a stinger lasts, so the music steps back under all of it (js/fx.js already steps it back for the first two seconds of a win)
const STINGER_MS = { jackpot: [0, 3000, 3800], megawin: [2200] };
const pendingStingers = new Set(); // the handles of stingers and level-up flourishes still waiting to play: a screen left cancels them
function later(name, tier, ms) {
  const id = setTimeout(() => {
    pendingStingers.delete(id);
    if (OWN.test(routeId())) return;
    sfx(name, tier);
    const len = STINGER_MS[name]?.[tier];
    if (len) duckMusicFor(len);
  }, ms);
  pendingStingers.add(id);
}
// the level-up flourish, after ms; while an effect the engine ranks above it (a megawin or jackpot stinger) still plays, it waits
function flourish(ms) {
  const id = setTimeout(() => {
    pendingStingers.delete(id);
    const now = effectState();
    if (now && now.priority > 3) flourish(now.left * 1000 + 50); // 3 is the flourish's own rank in js/audio.js
    else sfx('levelup');
  }, ms);
  pendingStingers.add(id);
}
function cancelStingers() {
  for (const id of pendingStingers) clearTimeout(id);
  pendingStingers.clear();
}

function settle() {
  queued = false;
  const now = getSession();
  const stake = now.wagered - seen.wagered;
  const ret = now.won - seen.won;
  seen = now;
  if (OWN.test(routeId()) || stake <= 0) return;
  const ratio = ret / stake;

  // streaks: a win beats the stake, a loss falls short of it, an even return changes nothing
  const wasHot = wins >= 3;
  const wasLow = losses >= 6;
  if (ret > stake) { wins++; losses = 0; }
  else if (ret < stake) { losses++; wins = 0; }
  if (wins >= 3) {
    if (!wasHot) later('streakup', 0, 700);
    steady = 'hotstreak';
  } else if (losses >= 6) {
    if (!wasLow) later('lowkeyin', 0, 400);
    steady = 'lowkey';
  } else {
    if (wasHot && ret < stake) later('streakend', 0, 300);
    if (steady === 'hotstreak' || steady === 'lowkey') steady = null;
  }

  // high stakes: a large stake, or a fifth of what the purse held before the round
  const purseBefore = getState().balance - (ret - stake);
  const high = stake >= HIGH_STAKE || (stake >= 500 && purseBefore > 0 && stake >= purseBefore * 0.2);
  if (high) {
    if (steady !== 'highroller' && !(timed && PRIORITY[timed.name] >= PRIORITY.highroller)) later('highrollin', 0, 250);
    if (steady !== 'hotstreak' || PRIORITY.highroller > PRIORITY.hotstreak) steady = 'highroller';
  } else if (steady === 'highroller') {
    steady = wins >= 3 ? 'hotstreak' : losses >= 6 ? 'lowkey' : null;
  }

  // the size of the win
  if (ratio >= 100) { hold('jackpot', 20000); later('jackpot', 2, 1200); }
  else if (ratio >= 60) { hold('jackpot', 16000); later('jackpot', 1, 1200); }
  else if (ratio >= 30) { hold('bigwin', 12000); later('megawin', 0, 1200); }
  else if (ratio >= 10) hold('bigwin', 9000);
  else apply();
}

export function startSoundModes() {
  if (started) return;
  started = true;
  seen = getSession();
  // a round's payout can land just after the round closes, so the check waits a moment (js/fx.js does the same)
  subscribe(() => {
    if (queued || getSession().rounds === seen.rounds) return;
    queued = true;
    setTimeout(settle, 60);
  });
  // a new level: the level-up flourish, after any win fanfare that comes with it (the toast is js/features/achievements.js's)
  let level = levelFor(getState().xp);
  subscribe((_, remote) => {
    const now = levelFor(getState().xp);
    // a level reached in another tab sounds there; one reached by leaving a round stays silent (the card or toast is unaffected)
    // not later(): the flourish also plays on the screens whose music this file leaves alone
    if (now > level && !remote && !leaving) flourish(2600);
    level = now;
  });
  onSfx((name, arg) => {
    // the big-win banner (js/fx.js) rolls its amount up: a run of rising ticks while it counts
    if (name === 'big') setTimeout(() => sfx('countup', 14), 450);
    if (OWN.test(routeId())) return;
    if (name === 'bonus') hold('bonusrush', 14000);
    else if (name === 'tension') hold('suspense', Math.max(2000, Math.min(8000, Number(arg) || 2500)));
  });
  addEventListener('hashchange', () => {
    // js/main.js adds its router's listener after this one, so the old screen unmounts (and pays its round) while this is set
    leaving = true;
    setTimeout(() => { leaving = false; });
    // a new screen starts from its own loop: js/main.js's setTrack ends any mode
    timed = null;
    steady = null;
    clearTimeout(timer);
    cancelStingers(); // a win's fanfare or a level-up flourish belongs to the screen it was earned on
    seen = getSession();
  });
}
