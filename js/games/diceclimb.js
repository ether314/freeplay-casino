// Dice Climb: pick how many safe rolls you will make (1 to 5). A 1 or a 2 busts; 3\u00a0to\u00a06 are safe. Win when the first k rolls
// are all safe. Each pick pays the closest two-decimal multiple to 96%, and every pick returns exactly 96% (tools/simulate-diceclimb.mjs).
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { FACES, PICKS, MULTIPLES, isSafe, returnFor } from './diceclimb-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 380;
// Dice are sized inline, because the die styles in css/ belong to the other lanes.
const DIE = 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:28px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const BUST = DIE + 'outline:3px solid #c1202f;outline-offset:2px;background:#ffd6d6;';
const BLANK = 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';

/** The base game: each pick pays the exact 96% multiple for its number of safe rolls. */
export function mount(root, ctx) {
  return mountDiceClimb(root, ctx, {
    multiples: MULTIPLES,
    title: 'Dice Climb',
    subtitle: 'Safe rolls · a 1 or 2 busts · 96% return',
    note: 'Pick how many safe rolls you will make, from 1 to 5. Roll a six-sided die: a 1 or a 2 busts the climb, and 3\u00a0to\u00a06 are safe. If your number of safe rolls comes up before a bust, you win. The chance of k safe rolls is (2/3) to the power k, and each pick pays exactly 96% on average.',
  });
}

/** Shared by Dice Climb (96%) and its player-favored variant: same dice and rule, different pays and labels. */
export function mountDiceClimb(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let pick = -1;
  const offSpace = onSpace(() => roll());
  const payOf = (k) => Number((multiples[k] - 1).toFixed(2));

  const dice = Array.from({ length: PICKS[PICKS.length - 1] }, () => h('div', { class: 'dc-die', style: BLANK, text: '?' }));
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost dc-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': `${k} safe rolls`, text: `${k} safe · ${payOf(k)} to 1`, onclick: () => choose(k) }));
  const message = h('div', { class: 'dice-message', text: 'Pick how many safe rolls, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Roll', disabled: true, onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function choose(k) {
    if (busy) return;
    pick = k;
    pickBtns.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(PICKS[i] === k));
      b.classList.toggle('btn-primary', PICKS[i] === k);
    });
    message.className = 'dice-message';
    message.textContent = `${k} safe ${k === 1 ? 'roll' : 'rolls'} chosen. Set your stake, then roll.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    rollBtn.disabled = busy || bet < MIN_BET || pick < 0;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (pick < 0) return toast('Pick a number of safe rolls first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    dice.forEach((d) => {
      d.setAttribute('style', BLANK);
      d.textContent = '?';
    });

    // Every roll is drawn now and shown one die at a time: the climb ends at the first bust, or after the chosen number of safe rolls.
    const faces = Array.from({ length: chosen }, () => randInt(FACES) + 1);
    const bustAt = faces.findIndex((f) => !isSafe(f));
    const won = bustAt < 0;
    const ret = returnFor(stake, chosen, won, multiples);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    const shown = [];
    for (let i = 0; i < chosen; i++) {
      const face = faces[i];
      if (!reducedMotion()) {
        for (let t = 0; t < 2; t++) {
          dice[i].textContent = String(randInt(FACES) + 1);
          await sleepHere(ROLL_MS / 3, () => !dead);
        }
      }
      shown.push(face);
      dice[i].setAttribute('style', isSafe(face) ? DIE : BUST);
      dice[i].textContent = String(face);
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
      if (!isSafe(face)) break;
    }

    owed.pay();
    const label = shown.join(' · ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. A ${shown[bustAt]} busts the climb on roll ${bustAt + 1}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. All ${chosen} ${chosen === 1 ? 'roll was' : 'rolls were'} safe, as you picked. You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('DICE CLIMB', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game diceclimb' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'dc-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'dc-dice', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0' }, dice),
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      owed.close();
      offSpace();
    },
  };
}
