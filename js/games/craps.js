// Craps, pass line only: one bet, resolved in one press. The rules are in craps-rules.js and the odds are checked in
// tools/simulate-craps.mjs (the return is 98.59%). The whole round is decided first, then each roll is shown in turn.
import { h, sleepHere, fmt, toast, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { playRound, PASS_LINE_RETURN } from './craps-rules.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 420; // the dice tumble for this long
const PAUSE_MS = 560; // then the next roll is read out
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

function dieEl() {
  const pips = Array.from({ length: 9 }, () => h('i', { class: 'pip' }));
  return { el: h('div', { class: 'craps-die', 'aria-hidden': 'true' }, pips), pips };
}
const showFace = (d, face) => d.pips.forEach((p, i) => p.classList.toggle('on', PIPS[face].includes(i + 1)));

const BASE_NOTE = 'A 7 or 11 on the come-out wins; 2, 3 or 12 loses. Any other total becomes the point: roll it again before a 7 to win. Pass line pays 1 to 1, a return of 98.59% on average.';

export function mount(root, ctx) {
  return mountCraps(root, ctx, { payout: PASS_LINE_RETURN, title: 'Craps', subtitle: 'Pass line · 98.6% return', note: BASE_NOTE });
}

/** One pass-line bet at a time. `payout` is the total multiple a win returns, stake included: 2 on the base, 2.07 on the boost. */
export function mountCraps(root, ctx, { payout, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => shoot());

  const dice = [dieEl(), dieEl()];
  const log = h('div', { class: 'craps-log', role: 'log', 'aria-live': 'polite' });
  const message = h('div', { class: 'dice-message', text: 'Place a pass line bet, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => shoot() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    rollBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  function addLog(text, kind = '') {
    log.append(h('span', { class: 'craps-step ' + kind, text }));
  }

  function setDice(a, b) {
    showFace(dice[0], a);
    showFace(dice[1], b);
  }

  async function shoot() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    log.replaceChildren();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';

    const res = playRound(() => [randInt(6) + 1, randInt(6) + 1]);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = res.result === 'win';
    const ret = won ? stake * payout : 0;
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < res.rolls.length; i++) {
      const [a, b] = res.rolls[i];
      const total = a + b;
      dice.forEach((d) => d.el.classList.add('rolling'));
      sfx('dice');
      await sleepHere(ROLL_MS, () => !dead);
      dice.forEach((d) => d.el.classList.remove('rolling'));
      setDice(a, b);
      if (i === 0) {
        if (res.point === null) addLog(`Come-out ${total}${total === 7 || total === 11 ? ': natural' : ': craps'}`, total === 7 || total === 11 ? 'win' : 'lose');
        else {
          addLog(`Come-out ${total}: point is ${total}`, 'point');
          sfx('chime');
        }
      } else if (total === res.point) addLog(`${total}: point made`, 'win');
      else if (total === 7) addLog('7: seven out', 'lose');
      else addLog(`${total}`);
      if (i < res.rolls.length - 1) await sleepHere(PAUSE_MS, () => !dead);
    }

    owed.pay();
    if (won) {
      sfx('cashout');
      if (ret >= stake * 5) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('PASS LINE', ret - stake);
      }
    } else sfx('lose');
    message.className = 'dice-message ' + (won ? 'win' : 'lose');
    message.textContent = won
      ? `${res.point === null ? 'The pass line wins on the come-out.' : `Point ${res.point} made.`} You win ${fmt(ret - stake)}.`
      : `${res.point === null ? 'Craps on the come-out.' : 'Seven out before the point.'} Not this time.`;
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game craps' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'felt craps-felt' }, h('div', { class: 'craps-dice' }, dice.map((d) => d.el)), message, log),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'PASS LINE' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  setDice(1, 1);
  return {
    unmount() {
      dead = true;
      owed.close();
      offSpace();
    },
  };
}
