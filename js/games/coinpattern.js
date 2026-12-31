// Coin Pattern: pick one of the eight ways three coins can fall in order. If the three flips match your pattern exactly, it pays
// 6.68 to 1 on the stake. Return 96.00%, exact over every pattern (tools/simulate-coinpattern.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { COINS, PAY, patternOf, patternName, returnFor } from './coinpattern-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FLIP_MS = 420;
// Coins are sized inline, because the coin styles in css/ belong to the other lanes.
const COIN = 'width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;border:0;';
const HEADS = COIN + 'background:radial-gradient(circle at 35% 30%,#fff6c8,#e0a92a 60%,#8a5a0a);color:#4a2e00;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const TAILS = COIN + 'background:radial-gradient(circle at 35% 30%,#f3f3f7,#9a9aa8 60%,#4a4a58);color:#20202a;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const BLANK = COIN + 'background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';

/** The base game: the exact pattern of three coins pays 6.68 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountCoinPattern(root, ctx, {
    pay: PAY,
    title: 'Coin Pattern',
    subtitle: 'Three coins · 96% return',
    note: 'Pick one of the eight ways three coins can fall, in order (heads or tails for each coin). Three fair coins are flipped; if they match your pattern exactly, it pays 6.68 to 1 on your stake, with the stake back. Anything else loses. Each pattern has a chance of 1 in 8, and the return is 96.00% on average.',
  });
}

/** Shared by Coin Pattern (96%) and its player-favored variant: same coins and rule, different pay and labels. */
export function mountCoinPattern(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let pick = -1; // -1 = no pattern chosen yet
  const offSpace = onSpace(() => flip());

  const coins = Array.from({ length: COINS }, () => h('div', { class: 'cp-coin', style: BLANK, text: '?' }));
  const pickBtns = Array.from({ length: 1 << COINS }, (_, p) => h('button', { class: 'btn btn-ghost cp-pick', 'aria-label': `Pattern ${patternName(p)}`, 'aria-pressed': 'false', text: patternName(p), onclick: () => choose(p) }));
  const message = h('div', { class: 'dice-message', text: 'Pick a pattern, set your stake, then flip.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const flipBtn = h('button', { class: 'btn btn-primary big', text: 'Flip', disabled: true, onclick: () => flip() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function choose(p) {
    if (busy) return;
    pick = p;
    pickBtns.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === p));
      b.classList.toggle('btn-primary', i === p);
    });
    message.className = 'dice-message';
    message.textContent = `Pattern ${patternName(p)} chosen. Set your stake, then flip.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    flipBtn.disabled = busy || bet < MIN_BET || pick < 0;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function flip() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (pick < 0) return toast('Pick a pattern first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Flipping…';
    coins.forEach((c) => {
      c.setAttribute('style', BLANK);
      c.textContent = '?';
    });
    const flips = Array.from({ length: COINS }, () => randInt(2) === 1); // true = tails
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const got = patternOf(flips);
    const won = got === chosen;
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < COINS; i++) {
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
    owed.pay();
    const label = flips.map((x) => (x ? 'T' : 'H')).join(' · ');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Not ${patternName(chosen)}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. Matched ${patternName(chosen)}! You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('COIN PATTERN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game coinpattern' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'cp-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      h('div', { class: 'cp-coins', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0' }, coins),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Your pattern in order · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Anything else · lose' })),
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
