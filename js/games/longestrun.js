// Longest Run: flip four coins; the longest run of heads pays 1.2× for two, 3× for three, 3.36× for four. Return 96.00%,
// exact over all 16 flips (tools/simulate-longestrun.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { FLIPS, RETURN, longestRun, returnFor } from './longestrun-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const FLIP_MS = 420;
// Coins are sized inline, because the coin styles in css/ belong to the other lanes.
const COIN = 'width:72px;height:72px;border-radius:50%;display:grid;place-items:center;font-family:var(--display);font-size:26px;font-weight:700;border:0;';
const HEADS = COIN + 'background:radial-gradient(circle at 35% 30%,#fff6c8,#e0a92a 60%,#8a5a0a);color:#4a2e00;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const TAILS = COIN + 'background:radial-gradient(circle at 35% 30%,#f3f3f7,#9a9aa8 60%,#4a4a58);color:#20202a;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const BLANK = COIN + 'background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';

/** The base game: a run of two pays 1.2×, a 96% return. */
export function mount(root, ctx) {
  return mountLongestRun(root, ctx, {
    table: RETURN,
    title: 'Longest Run',
    subtitle: 'Four coins · 96% return',
    note: 'Four fair coins are flipped. The longest run of heads pays: two in a row 1.2 times the stake, three 3 times, four 3.36 times. No run of two, or a single head, loses. The return is 96.00% on average.',
  });
}

/** Shared by Longest Run (96%) and any player-favored variant: same coins and rule, different pays and labels. */
export function mountLongestRun(root, ctx, { table, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => flip());

  const coins = Array.from({ length: FLIPS }, () => h('div', { class: 'lr-coin', style: BLANK, text: '?' }));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then flip. The longest run of heads pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const flipBtn = h('button', { class: 'btn btn-primary big', text: 'Flip', onclick: () => flip() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    flipBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function flip() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Flipping…';
    const heads = Array.from({ length: FLIPS }, () => randInt(2) === 1);
    coins.forEach((c) => c.replaceChildren());
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const run = longestRun(heads);
    const ret = returnFor(stake, run, table);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < FLIPS; i++) {
      if (!store.turboOn() && (!reducedMotion() || i === 0)) sfx('flip'); // one flip as each coin's reveal starts; with reduced motion, one for the round
      if (!reducedMotion()) {
        for (let t = 0; t < 4; t++) {
          coins[i].textContent = randInt(2) ? 'H' : 'T';
          await sleepHere(FLIP_MS / 8, () => !dead);
        }
      }
      coins[i].setAttribute('style', heads[i] ? HEADS : TAILS);
      coins[i].textContent = heads[i] ? 'H' : 'T';
    }
    // Light up the longest run so the result is easy to read.
    let best = 0;
    let at = 0;
    let cur = 0;
    let curStart = 0;
    heads.forEach((x, i) => {
      if (x) {
        if (cur === 0) curStart = i;
        cur++;
        if (cur > best) { best = cur; at = curStart; }
      } else cur = 0;
    });
    coins.forEach((c, i) => c.classList.toggle('lr-best', run > 0 && i >= at && i < at + best));
    if (dead) return;
    owed.pay();
    const label = heads.map((x) => (x ? 'H' : 'T')).join(' ');
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. Longest run ${run}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label}. Longest run ${run}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. Longest run ${run}! You win ${fmt(ret - stake)}.`;
      if (run >= 4) {
        coinShower(120);
        if (ret >= 10 * stake) winBanner('FOUR IN A ROW', ret - stake);
      } else {
        coinShower(30);
      }
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  const paying = Object.keys(table).sort((a, b) => b - a);
  root.append(
    h(
      'section',
      { class: 'game longestrun' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'lr-coins', style: 'display:flex;gap:12px;justify-content:center;margin:18px 0' }, coins),
      message,
      h('div', { class: 'ck-pays' }, paying.map((r) => h('span', { class: 'ck-pay', text: `${r} in a row · ${table[r]}×` })), h('span', { class: 'ck-pay', text: 'No run of two · lose' })),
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
