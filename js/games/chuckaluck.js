// Chuck-a-luck: bet on a number from 1 to 6, then three dice are rolled. The pays are in chuck-rules.js, and the odds and return
// are checked in tools/simulate-chuck.mjs: 96.0000% exactly. The boost is chuckaluck-boost.js, the same screen with other pays.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PROFIT, returnFor } from './chuck-rules.js';
import { owedRound } from './owed.js';

export { PROFIT, returnFor };
const CHIPS = [100, 500, 1000, 5000];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const ROLL_MS = 900;

/** The base game: the usual pays, 96% exactly. */
export function mount(root, ctx) {
  return mountChuck(root, ctx, {
    profit: PROFIT,
    title: 'Chuck-a-luck',
    subtitle: 'Three dice · 96% return',
    hint: 'Pick a number from 1 to 6. Roll three dice. Each die that shows your number is a match. The return is 96% on average.',
  });
}

/** Shared by Chuck-a-luck (96%) and its player-favored variant: the same dice and matches, with the pays from `profit`. */
// the name 'Chuck-a-luck' is one unbreakable run (css .game-head .nobr), so its plain hyphens stay in the text and the title
// breaks only at the space before 'Boost' (at 320 px it used to break as 'Chuck-a-' and 'luck Boost')
function titleNodes(title) {
  const sp = title.indexOf(' ');
  if (sp < 0) return [h('span', { class: 'nobr', text: title })];
  return [h('span', { class: 'nobr', text: title.slice(0, sp) }), title.slice(sp)];
}
export function mountChuck(root, ctx, { profit, title, subtitle, hint }) {
  const { store } = ctx;
  let bet = 500;
  let pick = 1;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => roll());
  const payLabel = (k) => `${Number(profit[k].toFixed(2))}:1`;

  const diceEls = [0, 1, 2].map(() => h('div', { class: 'ck-die', text: FACES[0] }));
  const message = h('div', { class: 'dice-message', text: 'Pick a number, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const pickBtns = [1, 2, 3, 4, 5, 6].map((n) => h('button', { class: 'ck-num' + (n === pick ? ' on' : ''), 'aria-pressed': String(n === pick), text: String(n), onclick: () => setPick(n) }));
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const payRow = h('div', { class: 'ck-pays' }, [['1 match', payLabel(1)], ['2 matches', payLabel(2)], ['3 matches', payLabel(3)]].map(([a, b]) => h('span', { class: 'ck-pay', text: `${a}\u00a0· ${b}` })));

  function setPick(n) {
    if (busy) return;
    pick = n;
    pickBtns.forEach((b, i) => {
      const on = i + 1 === n;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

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
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    const faces = [randInt(6) + 1, randInt(6) + 1, randInt(6) + 1];
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const matches = faces.filter((f) => f === pick).length;
    const ret = returnFor(stake, matches, profit);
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
    resultGlow(root, ret, stake);
    if (matches === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${faces.join(' · ')}. No ${pick}s. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${faces.join(' · ')}. ${matches} match${matches > 1 ? 'es' : ''}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${faces.join(' · ')}. ${matches} match${matches > 1 ? 'es' : ''}! You win ${fmt(ret - stake)}.`;
      if (matches === 3) {
        coinShower(90);
        if (ret >= 10 * stake) winBanner('TRIPLE', ret - stake);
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
      { class: 'game chuck' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', {}, ...titleNodes(title)), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, diceEls), message),
      h('div', { class: 'ck-picks' }, h('span', { class: 'label', text: 'YOUR NUMBER' }), pickBtns),
      payRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn)),
      h('p', { class: 'hint', text: hint }),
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
