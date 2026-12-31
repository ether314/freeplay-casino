// Dice Race: you and the house take turns rolling a die, and each side's rolls add up. You roll first, and the first total to
// reach 10 wins. Pick the winner. The race is decided when it starts, then shown roll by roll. The chances are exact
// (tools/simulate-dicerace.mjs): you win 66.09% of races, and each pick pays the closest two-decimal multiple to 96%.
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { FACES, TARGET, MULTIPLES, playRace, returnFor } from './dicerace-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 360;
// Dice and the track are sized inline, because the styles in css/ belong to the other lanes.
const DIE = 'width:56px;height:56px;border-radius:10px;display:grid;place-items:center;font-family:var(--display);font-size:26px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const BLANK = 'width:56px;height:56px;border-radius:10px;display:grid;place-items:center;font-family:var(--display);font-size:22px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';
const PICKS = ['you', 'house'];

/** The base game: pick the winner of the race, each pick paying the closest two-decimal multiple to a 96% return. */
export function mount(root, ctx) {
  return mountDiceRace(root, ctx, {
    multiples: MULTIPLES,
    title: 'Dice Race',
    subtitle: 'You vs the house · first to 10 · 96% return',
    note: 'You and the house take turns rolling a die, and each side adds up its rolls. You roll first. The first total to reach 10 wins the race. Pick the winner. You win 66.09% of races; each pick pays the closest two-decimal multiple to a 96% return, so every pick returns between 95.83% and 95.97%.',
  });
}

/** Shared by Dice Race (96%) and its player-favored variant: same race and rule, different pays and labels. */
export function mountDiceRace(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let pick = null; // 'you' or 'house'
  const offSpace = onSpace(() => race());
  const labelOf = (k) => (k === 'you' ? 'You win' : 'House wins');
  const payOf = (k) => Number((multiples[k] - 1).toFixed(2));

  const lane = (name) => {
    const fill = h('div', { class: 'dr-fill' });
    fill.style.width = '0%';
    const total = h('span', { class: 'dr-total', text: '0' });
    return { row: h('div', { class: 'dr-lane' }, h('span', { class: 'dr-name', text: name }), h('div', { class: 'dr-track' }, fill), total), fill, total };
  };
  const lanes = { you: lane('You'), house: lane('House') };
  const die = h('div', { class: 'dr-die', style: BLANK, text: '?' });
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost dr-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': labelOf(k), text: `${labelOf(k)} · ${payOf(k)} to 1`, onclick: () => choose(k) }));
  const message = h('div', { class: 'dice-message', text: 'Pick who reaches 10 first, set your stake, then race.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const raceBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Race', disabled: true, onclick: () => race() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function reset() {
    for (const k of PICKS) {
      lanes[k].fill.style.width = '0%';
      lanes[k].total.textContent = '0';
    }
    die.setAttribute('style', BLANK);
    die.textContent = '?';
  }

  function choose(k) {
    if (busy) return;
    pick = k;
    pickBtns.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(PICKS[i] === k));
      b.classList.toggle('btn-primary', PICKS[i] === k);
    });
    message.className = 'dice-message';
    message.textContent = `${labelOf(k)} chosen. Set your stake, then race.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    raceBtn.disabled = busy || bet < MIN_BET || pick === null;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function race() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (pick === null) return toast('Pick who wins first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Racing…';
    reset();

    const result = playRace(() => randInt(FACES) + 1);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const ret = returnFor(stake, chosen, result.youWon, multiples);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice effect for the race, not a tick per die roll step; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    for (const step of result.steps) {
      if (!reducedMotion()) {
        for (let t = 0; t < 2; t++) {
          die.textContent = String(randInt(FACES) + 1);
          await sleepHere(ROLL_MS / 3, () => !dead);
        }
      }
      die.setAttribute('style', DIE);
      die.textContent = String(step.face);
      const l = lanes[step.side];
      l.total.textContent = String(step.total);
      l.fill.style.width = `${Math.min(100, (step.total / TARGET) * 100)}%`;
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
    }

    const winner = result.youWon ? 'you' : 'house';
    owed.pay();
    const word = winner === 'you' ? 'You' : 'The house';
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${word} reached ${TARGET} first. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${word} reached ${TARGET} first. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${word} reached ${TARGET} first, as you picked. You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('DICE RACE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game dicerace' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'dr-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'dr-race', style: 'display:flex;flex-direction:column;gap:8px;max-width:340px;margin:14px auto' }, lanes.you.row, lanes.house.row),
      h('div', { class: 'dr-dice', style: 'display:flex;justify-content:center;margin:10px 0' }, die),
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), raceBtn)),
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
