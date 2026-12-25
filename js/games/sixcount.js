// Six Count: roll four dice and bet on sixes. One six pays 0.2:1, two 1.62:1, three 9:1, four 50:1; no six loses.
// The return is 95.99% on average (exact over all 1,296 rolls, tools/simulate-sixcount.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, sixes, returnFor } from './sixcount-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** The base game: one six pays 0.2 to 1, two 1.62 to 1, three 9 to 1 and four 50 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountSixCount(root, ctx, {
    pay: PAY,
    title: 'Six Count',
    subtitle: 'Four dice · 95.99% return',
    note: 'Four dice. Each six pays on the count: one six 0.2 to 1, two 1.62 to 1, three 9 to 1, four 50 to 1, and no six loses. The return is 95.99% on average.',
  });
}

/** Shared by Six Count (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountSixCount(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => roll());

  const diceEls = [0, 1, 2, 3].map(() => h('div', { class: 'ck-die', style: 'width:76px;height:76px;font-size:56px' }, FACES[0]));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then roll four dice.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payRows = [1, 2, 3, 4].map((k) => h('span', { class: 'ck-pay', text: `${k} six${k > 1 ? 'es' : ''} · ${pay[k]}:1` }));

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

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    const faces = [randInt(6) + 1, randInt(6) + 1, randInt(6) + 1, randInt(6) + 1];
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const k = sixes(faces);
    const ret = returnFor(stake, k, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    if (!reducedMotion()) {
      for (let i = 0; i < 8; i++) {
        diceEls.forEach((d) => (d.textContent = FACES[randInt(6)]));
        await sleepHere(ROLL_MS / 8, () => !dead);
      }
    }
    faces.forEach((f, i) => (diceEls[i].textContent = FACES[f - 1]));
    owed.pay();
    if (k === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No sixes. Not this time.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${k} six${k > 1 ? 'es' : ''}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${k} six${k > 1 ? 'es' : ''}! You win ${fmt(ret - stake)}.`;
      if (k >= 3) {
        coinShower(80);
        if (ret >= 10 * stake) winBanner(k === 4 ? 'FOUR SIXES' : 'THREE SIXES', ret - stake);
      }
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game sixcount' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice', style: 'gap:10px' }, diceEls), message),
      h('div', { class: 'ck-pays' }, payRows),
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
