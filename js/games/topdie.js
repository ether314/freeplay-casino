// Top Die: roll three six-sided dice and predict the highest face (1 to 6). Each pick pays the closest two-decimal multiple to
// a 96% return, so the return is 95.92% to 96.06% depending on the pick. The chances are exact (tools/simulate-topdie.mjs).
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { DICE, FACES, PICKS, MULTIPLES, highestOf, returnFor } from './topdie-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 380;
// Dice are sized inline, because the die styles in css/ belong to the other lanes.
const DIE = 'width:60px;height:60px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:30px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const TOP = DIE + 'outline:3px solid #e0a92a;outline-offset:2px;background:#fff6c8;';
const BLANK = 'width:60px;height:60px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';

/** The base game: predict the highest of three dice, each pick paying its closest two-decimal multiple to 96%. */
export function mount(root, ctx) {
  return mountTopDie(root, ctx, {
    multiples: MULTIPLES,
    title: 'Top Die',
    subtitle: 'Three dice · predict the highest · 96% return',
    note: 'Roll three six-sided dice and pick the highest face you expect (1 to 6). The chance that the highest is 1 is 1 in 216; 6 is 91 in 216. Each pick pays the closest two-decimal multiple to a 96% return, so every pick returns between 95.93% and 96.06%.',
  });
}

/** Shared by Top Die (96%) and its player-favored variant: same dice and rule, different pays and labels. */
export function mountTopDie(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let pick = -1; // -1 = no face chosen yet
  const offSpace = onSpace(() => roll());
  const payOf = (k) => Number((multiples[k] - 1).toFixed(2));

  const dice = Array.from({ length: DICE }, () => h('div', { class: 'td-die', style: BLANK, text: '?' }));
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost td-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': `Highest ${k}`, onclick: () => choose(k) }, `Highest ${k} `, h('span', { class: 'td-odds', text: `${payOf(k)} to 1` })));
  const message = h('div', { class: 'dice-message', text: 'Pick the highest face, set your stake, then roll.' });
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
    message.textContent = `Highest ${k} chosen. Set your stake, then roll.`;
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
    if (pick < 0) return toast('Pick a face first.');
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

    const rolls = Array.from({ length: DICE }, () => randInt(FACES) + 1);
    const top = highestOf(rolls);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const ret = returnFor(stake, chosen, top, multiples);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    for (let i = 0; i < DICE; i++) {
      if (!reducedMotion()) {
        for (let t = 0; t < 2; t++) {
          dice[i].textContent = String(randInt(FACES) + 1);
          await sleepHere(ROLL_MS / 3, () => !dead);
        }
      }
      dice[i].setAttribute('style', rolls[i] === top ? TOP : DIE);
      dice[i].textContent = String(rolls[i]);
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
    }

    const won = ret > 0;
    owed.pay();
    const label = rolls.join(' · ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. The highest is ${top}, not ${chosen}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. The highest is ${top}, as you picked. You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('TOP DIE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game topdie' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'td-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'td-dice', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0' }, dice),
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
