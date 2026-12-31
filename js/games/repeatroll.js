// Repeat Roll: roll a six-sided die until a face comes up for the second time, and pick how many rolls that takes (2\u00a0to\u00a07).
// The count is exact: the chances are 1/6, 5/18, 5/18, 5/27, 25/324 and 5/324 (tools/simulate-repeatroll.mjs). Each pick pays
// the closest two-decimal multiple to a 96% return, so the return is 95.93% to 96.11% depending on the pick.
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { FACES, COUNTS, MULTIPLES, returnFor } from './repeatroll-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 380;
// Dice are sized inline, because the die styles in css/ belong to the other lanes.
const DIE = 'width:52px;height:52px;border-radius:10px;display:grid;place-items:center;font-family:var(--display);font-size:26px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const REPEAT = DIE + 'outline:3px solid #e0a92a;outline-offset:2px;background:#fff6c8;';
const BLANK = 'width:52px;height:52px;border-radius:10px;display:grid;place-items:center;font-family:var(--display);font-size:22px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';

/** The base game: pick a count from 2\u00a0to\u00a07, each paying its closest two-decimal multiple to 96%. */
export function mount(root, ctx) {
  return mountRepeatRoll(root, ctx, {
    multiples: MULTIPLES,
    title: 'Repeat Roll',
    subtitle: 'Roll until a face repeats · 96% return',
    note: 'Roll a six-sided die until a face comes up for the second time, then pick how many rolls that takes (2\u00a0to\u00a07). The chances are 1/6, 5/18, 5/18, 5/27, 25/324 and 5/324. Each pick pays the closest two-decimal multiple to a 96% return, so every pick returns between 95.93% and 96.11%.',
  });
}

/** Shared by Repeat Roll (96%) and its player-favored variant: same dice and rule, different pays and labels. */
export function mountRepeatRoll(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let pick = -1; // -1 = no count chosen yet
  const offSpace = onSpace(() => roll());
  const payOf = (k) => (multiples[k] - 1).toFixed(2).replace(/0$/, '');

  const dice = Array.from({ length: 7 }, () => h('div', { class: 'rr-die', style: BLANK, text: '?' }));
  const pickBtns = COUNTS.map((k) => h('button', { class: 'btn btn-ghost rr-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': `${k} rolls`, text: `${k} rolls\u00a0· ${Number(payOf(k))} to 1`, onclick: () => choose(k) }));
  const message = h('div', { class: 'dice-message', text: 'Pick how many rolls it takes, set your stake, then roll.' });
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
      b.setAttribute('aria-pressed', String(COUNTS[i] === k));
      b.classList.toggle('btn-primary', COUNTS[i] === k);
    });
    message.className = 'dice-message';
    message.textContent = `${k} rolls chosen. Set your stake, then roll.`;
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
    if (pick < 0) return toast('Pick a count first.');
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

    // Roll until a face comes up for the second time. The count is the roll it happens on.
    const rolls = [];
    let repeatAt = -1;
    while (repeatAt < 0) {
      const face = randInt(FACES) + 1;
      const i = rolls.length;
      rolls.push(face);
      if (rolls.indexOf(face) < i) repeatAt = i;
    }
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const count = rolls.length;
    const ret = returnFor(stake, chosen, count, multiples);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < rolls.length; i++) {
      const face = rolls[i];
      const isRepeat = rolls.indexOf(face) < i;
      // one dice-cup effect per throw, not a tick per frame of the count; skipped under reduced motion and Turbo
      if (!reducedMotion() && !store.turboOn()) sfx('dice');
      if (!reducedMotion()) {
        for (let t = 0; t < 2; t++) {
          dice[i].textContent = String(randInt(FACES) + 1);
          await sleepHere(ROLL_MS / 3, () => !dead);
        }
      }
      dice[i].setAttribute('style', isRepeat ? REPEAT : DIE);
      dice[i].textContent = String(face);
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
    }

    const won = count === chosen;
    owed.pay();
    const label = rolls.join(' · ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. The repeat came on roll ${count}, not ${chosen}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. The repeat came on roll ${count}, as you picked. You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('REPEAT ROLL', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game repeatroll' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'rr-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'rr-dice', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0' }, dice),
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
