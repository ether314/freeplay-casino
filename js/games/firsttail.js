// First Tail: pick the flip on which the first tail lands. Up to six fair coins are flipped, stopping at the first tail. A
// pick of flip n wins 0.96 × 2^n − 1 to 1 on the stake, so every pick returns 96.00%, exact (tools/simulate-firsttail.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { FLIPS, PAY, firstTailOf, returnFor } from './firsttail-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FLIP_MS = 420;
// Coins are sized inline, because the coin styles in css/ belong to the other lanes.
const COIN = 'width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-family:var(--display);font-size:22px;font-weight:700;border:0;';
const HEADS = COIN + 'background:radial-gradient(circle at 35% 30%,#fff6c8,#e0a92a 60%,#8a5a0a);color:#4a2e00;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const TAILS = COIN + 'background:radial-gradient(circle at 35% 30%,#f3f3f7,#9a9aa8 60%,#4a4a58);color:#20202a;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const BLANK = COIN + 'background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';

/** The base game: a pick of flip n returns 96%. */
export function mount(root, ctx) {
  return mountFirstTail(root, ctx, {
    pay: PAY,
    title: 'First Tail',
    subtitle: 'Six coins · 96% return',
    note: 'Pick the flip on which the first tail lands, 1 to 6. Up to six fair coins are flipped, stopping at the first tail. If it lands on your flip you win, paying 0.92 to 1 for flip one, 2.84 to 1 for flip two, and so on, doubling the odds each time: flip six pays 60.44 to 1. Each pick returns 96.00% on average.',
  });
}

/** Shared by First Tail (96%) and its player-favored variant: same coins and rule, different pays and labels. */
export function mountFirstTail(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let pick = 0; // 0 = no flip chosen yet
  const offSpace = onSpace(() => flip());

  const coins = Array.from({ length: FLIPS }, () => h('div', { class: 'ft-coin', style: BLANK, text: '?' }));
  const pickBtns = Array.from({ length: FLIPS }, (_, i) => h('button', { class: 'btn btn-ghost ft-pick', 'aria-label': `First tail on flip ${i + 1}`, 'aria-pressed': 'false', text: String(i + 1), onclick: () => choose(i + 1) }));
  const message = h('div', { class: 'dice-message', text: 'Pick a flip, set your stake, then flip.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const flipBtn = h('button', { class: 'btn btn-primary big', text: 'Flip', disabled: true, onclick: () => flip() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function choose(n) {
    if (busy) return;
    pick = n;
    pickBtns.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i + 1 === n));
      b.classList.toggle('btn-primary', i + 1 === n);
    });
    message.className = 'dice-message';
    message.textContent = `First tail on flip ${n} chosen. Set your stake, then flip.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    flipBtn.disabled = busy || bet < MIN_BET || pick < 1;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function flip() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (pick < 1) return toast('Pick a flip first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Flipping…';
    const flips = Array.from({ length: FLIPS }, () => randInt(2) === 1); // true = tails
    const first = firstTailOf(flips);
    const shown = first === 0 ? FLIPS : first;
    coins.forEach((c) => {
      c.setAttribute('style', BLANK);
      c.textContent = '?';
    });
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = first === chosen;
    const ret = returnFor(stake, won, pay[chosen]);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < shown; i++) {
      if (!store.turboOn() && (!reducedMotion() || i === 0)) sfx('flip'); // one flip as each coin's reveal starts; with reduced motion, one for the round
      if (!reducedMotion()) {
        for (let t = 0; t < 3; t++) {
          coins[i].textContent = randInt(2) ? 'H' : 'T';
          await sleepHere(FLIP_MS / 4, () => !dead);
        }
      }
      coins[i].setAttribute('style', flips[i] ? TAILS : HEADS);
      coins[i].textContent = flips[i] ? 'T' : 'H';
    }
    for (let i = shown; i < FLIPS; i++) coins[i].textContent = '–';
    if (dead) return;
    owed.pay();
    const label = flips.slice(0, shown).map((x) => (x ? 'T' : 'H')).join(' ');
    if (first === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. No tail in six flips. Not this time.`;
    } else if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. First tail on flip ${first}, not ${chosen}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. First tail on flip ${first}! You win ${fmt(ret - stake)}.`;
      coinShower(first === FLIPS ? 120 : 60);
      if (ret >= 10 * stake) winBanner('FIRST TAIL', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game firsttail' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ft-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'ft-coins', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, coins),
      message,
      h('div', { class: 'ck-pays' }, Array.from({ length: FLIPS }, (_, i) => h('span', { class: 'ck-pay', text: `Flip ${i + 1} · ${pay[i + 1]}:1` }))),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), flipBtn)),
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
