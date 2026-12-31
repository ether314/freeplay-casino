// Six Symbols: pick one of six symbols, roll three dice with a symbol on each face. Each die showing your symbol pays 1.08:1.
// The return is 96.13% on average (exact, tools/simulate-symbols.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SYMBOLS, PER_MATCH, matches, returnFor } from './symbols-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 900;
const symImg = (name, size = '72%') => h('img', { src: `assets/symbols/${name}.svg`, alt: name, draggable: 'false', style: `width:${size};height:${size}` });

/** Shared by Six Symbols (96%) and Six Symbols Boost (102%): same dice, different payout per match and labels. */
export function mountSymbols(root, ctx, { perMatch, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let pick = 0;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => roll());

  const dice = [0, 1, 2].map(() => h('div', { class: 'ck-die', style: 'width:92px;height:92px;display:grid;place-items:center' }, symImg('cherry', '70%')));
  const message = h('div', { class: 'dice-message', text: 'Pick a symbol, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const pickBtns = SYMBOLS.map((name, i) =>
    h('button', { class: 'ck-num' + (i === pick ? ' on' : ''), 'aria-label': name, 'aria-pressed': String(i === pick), onclick: () => setPick(i) }, symImg(name, '70%')),
  );
  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setPick(i) {
    if (busy) return;
    pick = i;
    pickBtns.forEach((b, j) => {
      b.classList.toggle('on', j === i);
      b.setAttribute('aria-pressed', String(j === i));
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
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    const faces = [randInt(6), randInt(6), randInt(6)];
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const k = matches(pick, faces);
    const ret = returnFor(stake, k, perMatch);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    // one dice-cup effect per roll, not a tick per frame; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    if (!reducedMotion()) {
      for (let i = 0; i < 8; i++) {
        dice.forEach((d) => d.replaceChildren(symImg(SYMBOLS[randInt(6)], '70%')));
        await sleepHere(ROLL_MS / 8, () => !dead);
      }
    }
    faces.forEach((f, i) => dice[i].replaceChildren(symImg(SYMBOLS[f], '70%')));
    owed.pay();
    const name = SYMBOLS[pick];
    if (k === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `No ${name}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${k} ${name}${k > 1 ? 's' : ''}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${k} ${name}${k > 1 ? 's' : ''}! You win ${fmt(ret - stake)}.`;
      if (k === 3) {
        coinShower(70);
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
      { class: 'game symbols' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, dice), message),
      h('div', { class: 'ck-picks' }, h('span', { class: 'label', text: 'YOUR SYMBOL' }), pickBtns),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Each match · ${perMatch}:1` }), h('span', { class: 'ck-pay', text: 'No match · lose' })),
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

export function mount(root, ctx) {
  return mountSymbols(root, ctx, {
    perMatch: PER_MATCH,
    title: 'Six Symbols',
    subtitle: 'Three dice · 96.13% return',
    note: 'Three dice, six symbols. Each die showing your symbol pays 1.08 to 1 on your stake, and the stake comes back. The return is 96.13% on average.',
  });
}
