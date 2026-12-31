// Two From the Bag: a bag holds two red and four blue balls, and two are drawn without replacement. Pick no red, one red or both
// red. The draw is decided when the roll starts and shown one ball at a time. The chances are 6/15, 8/15 and 1/15
// (tools/simulate-twobag.mjs), and each pick pays the closest two-decimal multiple to 96%.
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { PICKS, MULTIPLES, drawBalls, redCount, returnFor } from './twobag-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 420;
// Balls are sized inline, because the ball styles in css/ belong to the other lanes.
const BALL = 'width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-family:var(--display);font-size:20px;font-weight:700;border:0;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const RED = BALL + 'background:radial-gradient(circle at 35% 30%,#ff9a8a,#c4281c);color:#fff;';
const BLUE = BALL + 'background:radial-gradient(circle at 35% 30%,#9cc2ff,#1d4fb8);color:#fff;';
const BLANK = BALL + 'background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';
const LABEL = { none: 'No red', one: 'One red', both: 'Both red' };
const NAME = { red: 'red', blue: 'blue' };

/** The base game: each pick pays the closest two-decimal multiple to a 96% return (exact for every pick). */
export function mount(root, ctx) {
  return mountTwoBag(root, ctx, {
    multiples: MULTIPLES,
    title: 'Two From the Bag',
    subtitle: 'Six balls, two red · 96% return',
    note: 'A bag holds two red and four blue balls. Two are drawn without replacement. Pick no red, one red or both red. The chances are 6 in 15, 8 in 15 and 1 in 15. Each pick returns 96% on average: no red 2.4 times the stake, one red 1.8 times, both red 14.4 times.',
  });
}

/** Shared by Two From the Bag (96%) and its player-favored variant: same bag and draw, different pays and notes. */
export function mountTwoBag(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let pick = null;
  const offSpace = onSpace(() => roll());

  const balls = [0, 1].map((i) => h('div', { class: 'tb-ball', style: BLANK, text: '?', 'aria-label': `Ball ${i + 1}` }));
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost tb-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': LABEL[k], text: `${LABEL[k]} · returns ${multiples[k]}×`, onclick: () => choose(k) }));
  const message = h('div', { class: 'dice-message', text: 'Pick no red, one red or both red, set your stake, then draw.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Draw', disabled: true, onclick: () => roll() });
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
    message.textContent = `${LABEL[k]} chosen. Set your stake, then draw.`;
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
    message.textContent = 'Drawing…';
    balls.forEach((b) => {
      b.setAttribute('style', BLANK);
      b.textContent = '?';
    });

    // The draw is decided now and shown one ball at a time.
    const drawn = drawBalls(randInt);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const ret = returnFor(stake, chosen, drawn, multiples);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect for the draw, not a tick per frame of the shake; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    if (!reducedMotion()) {
      for (let t = 0; t < 2; t++) {
        await sleepHere(ROLL_MS / 3, () => !dead);
      }
    }
    for (let i = 0; i < drawn.length; i++) {
      const red = drawn[i] === 'red';
      balls[i].setAttribute('style', red ? RED : BLUE);
      balls[i].textContent = red ? 'R' : 'B';
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
    }

    const reds = redCount(drawn);
    const won = ret > 0;
    owed.pay();
    const countText = reds === 0 ? 'no red' : reds === 1 ? 'one red' : 'both red';
    const label = `Drawn ${NAME[drawn[0]]} and ${NAME[drawn[1]]}, ${countText}`;
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Not this time.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}, as you picked. You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('TWO FROM THE BAG', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game twobag' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'tb-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'tb-balls', style: 'display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin:14px 0' }, balls),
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
