// New High: three dice are rolled and shown, then a fourth. Bet whether the fourth beats the high (more than the highest of the
// first three; a tie does not). The outcome is decided when the roll starts and shown one die at a time. The chance is 25/144
// (tools/simulate-newhigh.mjs), and each pick pays the closest two-decimal multiple to 96%.
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { FACES, PICKS, MULTIPLES, beatsHigh, returnFor } from './newhigh-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 420;
// Dice are sized inline, because the die styles in css/ belong to the other lanes.
const DIE = 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:28px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const FOURTH = DIE + 'outline:3px solid #e0a92a;outline-offset:2px;background:#fff6c8;';
const BLANK = 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';
const LABEL = { beats: 'Fourth beats the high', not: 'Fourth does not beat it' };

/** The base game: each pick pays the closest two-decimal multiple to a 96% return. */
export function mount(root, ctx) {
  return mountNewHigh(root, ctx, {
    multiples: MULTIPLES,
    title: 'New High',
    subtitle: 'Three dice, then a fourth · 96% return',
    note: 'Three dice are shown, then a fourth. Pick whether the fourth beats the high: it must show more than the highest of the first three, and a tie does not beat it. The chance that it beats the high is 25 in 144. Each pick pays the closest two-decimal multiple to a 96% return, so the return is between 95.86% and 96.01%.',
  });
}

/** Shared by New High (96%) and its player-favored variant: same dice and rule, different pays and labels. */
export function mountNewHigh(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let pick = null;
  const offSpace = onSpace(() => roll());
  const payOf = (k) => Number((multiples[k] - 1).toFixed(2));

  const dice = Array.from({ length: 4 }, (_, i) => h('div', { class: 'nh-die', style: BLANK, text: i === 3 ? '?' : '·', 'aria-label': i === 3 ? 'Fourth die' : `Die ${i + 1}` }));
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost nh-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': LABEL[k], text: `${LABEL[k]} · ${payOf(k)} to 1`, onclick: () => choose(k) }));
  const message = h('div', { class: 'dice-message', text: 'Pick whether the fourth die beats the high, set your stake, then roll.' });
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
    message.textContent = `${LABEL[k]} chosen. Set your stake, then roll.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    rollBtn.disabled = busy || bet < MIN_BET || pick === null;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (pick === null) return toast('Pick a side first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    dice.forEach((d, i) => {
      d.setAttribute('style', BLANK);
      d.textContent = i === 3 ? '?' : '·';
    });

    const rolls = Array.from({ length: 4 }, () => randInt(FACES) + 1);
    const beats = beatsHigh(rolls);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const ret = returnFor(stake, chosen, beats, multiples);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    for (let i = 0; i < 4; i++) {
      if (!reducedMotion()) {
        for (let t = 0; t < 2; t++) {
          dice[i].textContent = String(randInt(FACES) + 1);
          await sleepHere(ROLL_MS / 3, () => !dead);
        }
      }
      dice[i].setAttribute('style', i === 3 ? FOURTH : DIE);
      dice[i].textContent = String(rolls[i]);
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
    }

    const won = ret > 0;
    owed.pay();
    const top = Math.max(rolls[0], rolls[1], rolls[2]);
    const label = `${rolls[0]} · ${rolls[1]} · ${rolls[2]} (high ${top}), then ${rolls[3]}`;
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. ${beats ? 'The fourth beat the high' : 'The fourth did not beat the high'}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. ${beats ? 'The fourth beat the high' : 'The fourth did not beat the high'}, as you picked. You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('NEW HIGH', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game newhigh' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'nh-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'nh-dice', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0' }, dice),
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
