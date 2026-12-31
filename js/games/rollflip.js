// Roll and Flip: a die is rolled, and that many coins are flipped. Pick all heads, or at least one tail. The outcome is decided
// when the roll starts and shown one step at a time. The chance of all heads is 21/128 (tools/simulate-rollflip.mjs), and each
// pick pays the closest two-decimal multiple to 96%.
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { DIE_FACES, PICKS, MULTIPLES, allHeads, returnFor } from './rollflip-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 420;
// Dice and coins are sized inline, because the die styles in css/ belong to the other lanes.
const DIE = 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:28px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const BLANK = 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';
const COIN = 'width:50px;height:50px;border-radius:50%;display:grid;place-items:center;font-family:var(--display);font-size:20px;font-weight:700;border:0;box-shadow:0 5px 12px rgba(0,0,0,.4);';
const HEADS = COIN + 'background:radial-gradient(circle at 35% 30%,#fff6c8,#e0a92a);color:#3b2a00;';
const TAILS = COIN + 'background:radial-gradient(circle at 35% 30%,#f4f4f8,#8f94a8);color:#1b1630;';
const COIN_BLANK = COIN + 'background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';
const LABEL = { heads: 'All heads', tails: 'At least one tail' };

/** The base game: each pick pays the closest two-decimal multiple to a 96% return. */
export function mount(root, ctx) {
  return mountRollFlip(root, ctx, {
    multiples: MULTIPLES,
    title: 'Roll and Flip',
    subtitle: 'Roll a die, flip that many coins · 96% return',
    note: 'A die is rolled, and that many coins are flipped. Pick all heads, which wins when every coin lands heads, or at least one tail. The chance of all heads is 21 in 128. Each pick pays the closest two-decimal multiple to a 96% return, so the return is 95.98% on all heads and 96.13% on at least one tail.',
  });
}

/** Shared by Roll and Flip (96%) and its player-favored variant: same die and coins, different pays and notes. */
export function mountRollFlip(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let pick = null;
  const offSpace = onSpace(() => roll());

  const die = h('div', { class: 'rf-die', style: BLANK, text: '·', 'aria-label': 'Die' });
  const coins = Array.from({ length: DIE_FACES }, (_, i) => h('div', { class: 'rf-coin', style: COIN_BLANK, text: '·', 'aria-label': `Coin ${i + 1}` }));
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost rf-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': LABEL[k], text: `${LABEL[k]} · returns ${multiples[k]}×`, onclick: () => choose(k) }));
  const message = h('div', { class: 'dice-message', text: 'Pick all heads or at least one tail, set your stake, then roll.' });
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
    die.setAttribute('style', BLANK);
    die.textContent = '·';
    coins.forEach((c) => {
      c.setAttribute('style', COIN_BLANK);
      c.textContent = '·';
    });

    // The die sets the number of coins, and each coin is an independent flip (true for heads).
    const n = randInt(DIE_FACES) + 1;
    const flips = Array.from({ length: n }, () => randInt(2) === 0);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const ret = returnFor(stake, chosen, flips, multiples);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect for the throw, not a tick per frame of the count; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    if (!reducedMotion()) {
      for (let t = 0; t < 2; t++) {
        die.textContent = String(randInt(DIE_FACES) + 1);
        await sleepHere(ROLL_MS / 3, () => !dead);
      }
    }
    die.setAttribute('style', DIE);
    die.textContent = String(n);
    sfx('flip');
    await sleepHere(ROLL_MS / 2, () => !dead);
    for (let i = 0; i < n; i++) {
      coins[i].setAttribute('style', flips[i] ? HEADS : TAILS);
      coins[i].textContent = flips[i] ? 'H' : 'T';
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
    }

    const won = ret > 0;
    owed.pay();
    const label = `The die shows ${n}: ${flips.map((f) => (f ? 'H' : 'T')).join(' ')}`;
    const outcome = allHeads(flips) ? 'All heads.' : 'At least one tail.';
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. ${outcome} Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. ${outcome} You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('ROLL AND FLIP', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game rollflip' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'rf-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'rf-table', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center;margin:14px 0' }, die, h('div', { class: 'rf-coins', style: 'display:flex;flex-wrap:wrap;gap:6px;justify-content:center' }, coins)),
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
