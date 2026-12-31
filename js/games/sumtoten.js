// Sum to Ten: roll a six-sided die until your rolls add up to 10 or more, and predict how many rolls that takes (2, 3, 4, or
// 5 or more). Each pick pays the closest two-decimal multiple to 96%, so the return is 95.79% to 96.11% by pick.
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { FACES, TARGET, PICKS, MULTIPLES, bucketOf, returnFor } from './sumtoten-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 340;
const MAX_ROLLS = TARGET; // every roll is at least 1, so the total reaches 10 by the tenth roll at the latest
// Dice are sized inline, because the die styles in css/ belong to the other lanes.
const DIE = 'width:50px;height:50px;border-radius:10px;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const LAST = DIE + 'outline:3px solid #e0a92a;outline-offset:2px;background:#fff6c8;';
const BLANK = 'width:50px;height:50px;border-radius:10px;display:grid;place-items:center;font-family:var(--display);font-size:20px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';

/** The base game: each pick pays the closest two-decimal multiple to a 96% return. */
export function mount(root, ctx) {
  return mountSumToTen(root, ctx, {
    multiples: MULTIPLES,
    title: 'Sum to Ten',
    subtitle: 'Roll until 10 · predict the rolls · 96% return',
    note: 'Roll a six-sided die until your rolls add up to 10 or more, then pick how many rolls that takes: 2, 3, 4, or 5 or more. The chances are 1/6, 11/24, 5/18 and 7/72. Each pick pays the closest two-decimal multiple to a 96% return, so every pick returns between 95.79% and 96.11%.',
  });
}

/** Shared by Sum to Ten (96%) and its player-favored variant: same dice and rule, different pays and labels. */
export function mountSumToTen(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let pick = -1;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => roll());
  const labelOf = (k) => (k === 5 ? '5+' : String(k));
  const payOf = (k) => Number((multiples[k] - 1).toFixed(2));

  const dice = Array.from({ length: MAX_ROLLS }, () => h('div', { class: 'st-die', style: BLANK, text: '?' }));
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost st-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': `${labelOf(k)} rolls`, text: `${labelOf(k)} rolls · ${payOf(k)} to 1`, onclick: () => choose(k) }));
  const total = h('div', { class: 'st-total', text: 'Total: 0' });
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
      b.setAttribute('aria-pressed', String(PICKS[i] === k));
      b.classList.toggle('btn-primary', PICKS[i] === k);
    });
    message.className = 'dice-message';
    message.textContent = `${labelOf(k)} rolls chosen. Set your stake, then roll.`;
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
    if (pick < 0) return toast('Pick how many rolls first.');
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
    total.textContent = 'Total: 0';

    // Roll until the running total reaches the target, all before the dice tumble. The count is the number of rolls it took.
    const rolls = [];
    let sum = 0;
    while (sum < TARGET) {
      const face = randInt(FACES) + 1;
      rolls.push(face);
      sum += face;
    }
    const count = rolls.length;
    const ret = returnFor(stake, chosen, count, multiples);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });

    let running = 0;
    for (const [i, face] of rolls.entries()) {
      running += face;
      // one dice-cup effect per throw, not a tick per frame of the count; skipped under reduced motion and Turbo
      if (!reducedMotion() && !store.turboOn()) sfx('dice');
      if (!reducedMotion()) {
        for (let t = 0; t < 2; t++) {
          dice[i].textContent = String(randInt(FACES) + 1);
          await sleepHere(ROLL_MS / 3, () => !dead);
          if (dead) return;
        }
      }
      dice[i].setAttribute('style', running >= TARGET ? LAST : DIE);
      dice[i].textContent = String(face);
      total.textContent = `Total: ${running}`;
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
      if (dead) return;
    }

    const won = ret > 0;
    owed.pay();
    const label = rolls.join(' + ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label} = ${sum}. It took ${count} ${count === 1 ? 'roll' : 'rolls'}, not ${labelOf(chosen)}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label} = ${sum}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label} = ${sum}. It took ${count} ${count === 1 ? 'roll' : 'rolls'}, as you picked. You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('SUM TO TEN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game sumtoten' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'st-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'st-dice', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, dice),
      total,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      owed.close();
    },
  };
}
