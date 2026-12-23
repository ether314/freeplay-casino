// Lockpick: crack a three-digit code in at most ten guesses. After each guess every digit says whether the real digit is
// higher, lower or right, so the code can always be found by halving. Solving with n guesses scores (11 - n) × 10: a first
// guess is worth 100, a tenth 10. Running out of guesses scores nothing.
// Points and XP only. Nothing here touches the dollar-token balance.
import * as store from '../store.js';
import { h } from '../ui.js';
import { frame } from './frame.js';
import * as cue from './cue.js';
import { resultGlow, chipBurst } from '../fx.js';

const ID = 'lockpick';
const DIGITS = 3;
const MAX_GUESSES = 10;

/** Points for cracking the code with `guesses` guesses (1 to 10). */
export const crackScore = (guesses) => (11 - guesses) * 10;
/** The hint for one digit: is the real digit higher than the guess, lower, or right? */
export const hintFor = (real, guess) => (real > guess ? 'higher' : real < guess ? 'lower' : 'right');

// Each past guess is three small tiles, a digit and a mark; the key under the status says what the marks mean.
const MARKS = { higher: '▲', lower: '▼', right: '✓' };
const markTile = (hint, digit) => h('span', { class: 'lp-mark ' + hint }, digit === null ? MARKS[hint] : `${digit}\u2009${MARKS[hint]}`);

export function mount(root, ctx) {
  const fr = frame({
    title: 'Lockpick',
    timeLabel: 'Guesses',
    rules: 'Crack the three-digit code in ten guesses or fewer. After each guess, every digit says whether the real one is higher, lower or right. A quick crack scores the most. With the keyboard, Tab to a digit and use the arrow keys, then Tab to Try and press Enter.',
  });
  fr.el.classList.toggle('calm', !!store.getState().settings.reducedEffects);
  root.append(fr.el);
  // The best with its guesses, as the Arcade table names it: "80 (3 guesses)". A score is (11 - guesses) x 10.
  // The guesses go on a second line of their own, or the value runs out of its box.
  const showBest = (n) => {
    const by = n > 0 && n % 10 === 0 ? 11 - n / 10 : 0;
    fr.best.replaceChildren(String(n), ...(by ? [' ', h('small', { text: `(${by} ${by === 1 ? 'guess' : 'guesses'})` })] : []));
  };
  showBest(store.getState().arcade.best[ID] ?? 0);
  fr.time.textContent = '';

  const digits = Array.from({ length: DIGITS }, (_, i) => {
    const sel = h('select', { class: 'lp-digit', 'aria-label': `Digit ${i + 1}` }, Array.from({ length: 10 }, (_, d) => h('option', { value: String(d), text: String(d) })));
    sel.value = '5';
    sel.addEventListener('change', () => mark(sel, i));
    return sel;
  });
  // A digit a guess found right keeps its mark while it shows that value; changing it takes the mark off.
  function mark(sel, i) {
    const right = sel.dataset.right === sel.value;
    sel.classList.toggle('right', right);
    sel.setAttribute('aria-label', `Digit ${i + 1}${right ? ', right' : ''}`);
  }
  const tryBtn = h('button', { class: 'btn btn-primary lp-try', text: 'Try this code', onclick: guess });
  const status = h('p', { class: 'lp-status', 'aria-live': 'polite', text: '' });
  const history = h('ol', { class: 'lp-history', 'aria-label': 'Your guesses' });
  const key = h('p', { class: 'lp-key', 'aria-hidden': 'true', hidden: true }, Object.entries({ higher: 'higher', lower: 'lower', right: 'right' }).map(([hint, words]) => h('span', {}, markTile(hint, null), ` ${words}`)));
  fr.board.append(h('div', { class: 'lp-row' }, digits, tryBtn), status, key, history);

  let code = [];
  let guesses = 0;
  // The HUD's Time stat is the count of guesses left, a bare number under its "Guesses" label, as Gem Dig shows its digs. The words
  // "guesses left" made the value run out of its box at phone widths (about 21 px over at 390 px).
  const guessesLeft = () => String(MAX_GUESSES - guesses);
  let live = false;

  function newCode() {
    code = Array.from({ length: DIGITS }, () => Math.floor(Math.random() * 10));
  }

  function guess() {
    if (!live) return;
    const g = digits.map((d) => Number(d.value));
    const hints = g.map((v, i) => hintFor(code[i], v));
    guesses += 1;
    store.addLifetime('guesses', 1); // lifetime guesses made over all rounds
    const text = hints.map((hint, i) => `${['first', 'second', 'third'][i]} ${hint}`).join(', ');
    const line = `${g.join(' ')}: ${text}`;
    history.append(h('li', {}, h('span', { class: 'lp-marks', 'aria-hidden': 'true' }, hints.map((hint, i) => markTile(hint, g[i]))), h('span', { class: 'sr-only', text: line })));
    key.hidden = false;
    history.scrollTop = history.scrollHeight; // the newest hint is the one to read
    hints.forEach((hint, i) => {
      if (hint === 'right') digits[i].dataset.right = digits[i].value;
      mark(digits[i], i);
    });
    fr.time.textContent = guessesLeft();
    if (hints.every((x) => x === 'right')) return end(true);
    cue.tap();
    if (guesses >= MAX_GUESSES) return end(false);
    status.textContent = `Guess ${guesses} of ${MAX_GUESSES}. ${MAX_GUESSES - guesses} left.`;
    fr.say(`${line}.`);
  }

  function end(cracked) {
    if (cracked) { resultGlow(root, 2, 1); chipBurst(root); } // the code opens: the view glows and the coins fly (item 190; free play, no money)
    live = false;
    tryBtn.disabled = true;
    const points = cracked ? crackScore(guesses) : 0;
    const xp = 10 + Math.min(40, Math.floor(points / 10));
    const r = store.recordArcade(ID, points, xp);
    if (cracked) store.addLifetime('cracks', 1); // lifetime codes cracked over all rounds
    store.addLifetime('lockpickGames', 1); // lifetime Lockpick games finished
    cue.finish(cracked);
    if (r.newBest && points > 0) cue.best();
    showBest(r.best);
    fr.score.textContent = `${points} of 100`;
    status.textContent = cracked ? `Cracked in ${guesses} ${guesses === 1 ? 'guess' : 'guesses'}.` : `Out of guesses. The code was ${code.join(' ')}.`;
    const won = guesses === 1 ? 'First-guess crack!' : 'Cracked';
    const left = MAX_GUESSES - guesses;
    const spare = left ? ` ${left} ${left === 1 ? 'guess' : 'guesses'} to spare.` : ' The very last guess.';
    fr.show(cracked ? won : 'Out of guesses', cracked ? `The code opened after ${guesses} ${guesses === 1 ? 'guess' : 'guesses'}: ${points} points and ${xp} XP.${spare}` : `The code was ${code.join(' ')}. No points this time, and ${xp} XP for playing.`, [
      { label: 'Play again', primary: true, onClick: start },
      { label: 'Lobby', onClick: () => (location.hash = '#/') },
    ]);
  }

  function start() {
    if (!ctx.ensurePlayable()) return;
    newCode();
    guesses = 0;
    live = true;
    tryBtn.disabled = false;
    history.replaceChildren();
    key.hidden = true;
    digits.forEach((sel, i) => {
      delete sel.dataset.right;
      mark(sel, i);
    });
    digits.forEach((d) => (d.value = '5'));
    fr.hide();
    fr.score.textContent = '0 of 100';
    status.textContent = `Guess 1 of ${MAX_GUESSES}.`;
    fr.time.textContent = guessesLeft();
  }

  // a crack in n guesses scores (11 - n) x 10, so the best score names the fewest guesses
  const top = store.getState().arcade.best[ID] || 0;
  const fewest = top > 0 ? MAX_GUESSES + 1 - top / 10 : 0;
  fr.show('Lockpick', 'Crack a three-digit code in ten guesses or fewer. Every digit tells you whether the real one is higher, lower or right.' + (fewest ? ` Your quickest crack: ${fewest} ${fewest === 1 ? 'guess' : 'guesses'}.` : ''), [{ label: 'Start', primary: true, onClick: start }]);

  return {
    unmount() {
      live = false;
      fr.dispose();
    },
  };
}

/** Tile art for the lobby: a dial and three locked digits. */
export const art = () =>
  h('div', { class: 'art art-lockpick' }, h('div', { class: 'art-rays' }), h('div', { class: 'lp-tile' }, h('span', { text: '4' }), h('span', { text: '7' }), h('span', { text: '2' })));
