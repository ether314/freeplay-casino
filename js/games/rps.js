// Rock, Paper, Scissors against the house: you pick a hand, the house picks one at random. A win pays 0.88 to 1 on your
// stake, a tie returns the stake, a loss loses it. Return 96.00%, exact over the nine pairs of hands (tools/simulate-rps.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, NAMES, SYMBOLS, outcomeOf, returnFor } from './rps-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const SHAKE_MS = 600;

/** The base game: a win pays 0.88 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountRps(root, ctx, {
    pay: PAY,
    title: 'Rock Paper Scissors',
    subtitle: 'Against the house · 96% return',
    note: 'Pick rock, paper or scissors. The house picks one at random. Rock beats scissors, scissors beats paper, paper beats rock. A win pays 0.88 to 1 on your stake; a tie gives the stake back; a loss loses the stake. The return is 96.00% on average.',
  });
}

/** Shared by Rock Paper Scissors (96%) and its player-favored variant: same hands and rule, different pay and labels. */
export function mountRps(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let mine = -1; // -1 = no hand chosen yet
  const offSpace = onSpace(() => play());

  const handBtns = NAMES.map((name, i) => h('button', { class: 'btn btn-ghost rps-hand', 'aria-label': name, 'aria-pressed': 'false', onclick: () => choose(i) }, h('span', { class: 'rps-sym', 'data-hand': String(i), 'aria-hidden': 'true', text: SYMBOLS[i] }), ` ${name}`));
  const mineEl = h('div', { class: 'ck-die', text: '?' });
  const theirsEl = h('div', { class: 'ck-die', text: '?' });
  const message = h('div', { class: 'dice-message', text: 'Pick a hand, set your stake, then play.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const playBtn = h('button', { class: 'btn btn-primary big', text: 'Play', disabled: true, onclick: () => play() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function choose(i) {
    if (busy) return;
    mine = i;
    handBtns.forEach((b, j) => {
      b.setAttribute('aria-pressed', String(j === i));
      b.classList.toggle('btn-primary', j === i);
    });
    message.className = 'dice-message';
    message.textContent = `${NAMES[i]} chosen. Set your stake, then play.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    playBtn.disabled = busy || bet < MIN_BET || mine < 0;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    handBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function play() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (mine < 0) return toast('Pick a hand first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const pick = mine;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Shaking…';
    mineEl.textContent = SYMBOLS[pick];
    mineEl.dataset.hand = pick; // the art lane's sheet (css/rpsskin.css) draws the rendered stone, sheet or scissors
    const theirs = randInt(3);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const result = outcomeOf(pick, theirs);
    const ret = returnFor(stake, result, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) {
      for (let i = 0; i < 6; i++) {
        const shaken = randInt(3);
        theirsEl.textContent = SYMBOLS[shaken];
        theirsEl.dataset.hand = shaken;
        sfx('tick');
        await sleepHere(SHAKE_MS / 6, () => !dead);
      }
    }
    theirsEl.textContent = SYMBOLS[theirs];
    theirsEl.dataset.hand = theirs;
    owed.pay();
    const label = `${NAMES[pick]} against ${NAMES[theirs]}`;
    if (result === 'push') {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. A tie. Stake back.`;
    } else if (result === 'lose') {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. The house wins. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. You win ${fmt(ret - stake)}.`;
      coinShower(40);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game rps' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'rps-hands', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, handBtns),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, [mineEl, theirsEl]), message),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Win · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Tie · stake back' }), h('span', { class: 'ck-pay', text: 'Lose · the stake' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), playBtn)),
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
