// Ladder: start a climb, then climb a rung (4 in 5 to hold) or cash out. Cash out after any rung to keep its multiplier;
// a failed rung loses the stake. Multipliers and the exact return are in ladder-math.js and tools/simulate-ladder.mjs.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RUNGS, P_HOLD, multiplierAt, returnFor, TARGET, BOOST_TARGET } from './ladder-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RUNG_MS = 420;

/** Shared by Ladder (96%) and Ladder Boost (102%): same climb, different cash-out multipliers and labels. */
export function mountLadder(root, ctx, { target, title, subtitle, note, p = P_HOLD, rungs = RUNGS }) {
  const { store } = ctx;
  const HOLD_PER_1000 = Math.round(p * 1000);
  // A multiplier to the cent, as a cash-out pays it: 0.96 / 0.8^3 is 1.8749999..., which toFixed alone shows as 1.87, but a stake of 1 pays 1.88.
  const multLabel = (k) => (Math.floor(multiplierAt(k, target, p) * 100 + 1e-9) / 100).toFixed(2); // rounded down: never more than is paid
  let bet = 500;
  let busy = false;
  let climbing = null; // { stake, rungs } while a climb is live
  let dead = false;
  const owed = owedRound(); // what a live climb still owes (js/games/owed.js)
  const offSpace = onSpace(() => (climbing ? cashOut() : start()));

  const rungEls = Array.from({ length: rungs }, (_, i) => h('div', { class: 'ck-num lad-rung', style: 'width:100%;min-height:44px;display:flex;justify-content:space-between;align-items:center;padding:0 14px', 'aria-label': `Rung ${i + 1}` }, h('span', { text: `Rung ${i + 1}` }), h('strong', { text: `${multLabel(i + 1)}×` })));
  const ladderEl = h('div', { class: 'lad-ladder', style: 'display:grid;gap:8px;width:min(340px,100%);margin:0 auto' }, rungEls.slice().reverse());
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then start the climb.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const startBtn = h('button', { class: 'btn btn-primary big', text: 'Start', onclick: () => start() });
  const climbBtn = h('button', { class: 'btn btn-primary big', text: 'Climb', disabled: true, onclick: () => climb() });
  const cashBtn = h('button', { class: 'btn btn-ghost', text: 'Cash out', disabled: true, onclick: () => cashOut() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy || climbing) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paintRungs() {
    rungEls.forEach((el, i) => {
      const reached = climbing && i < climbing.rungs;
      el.classList.toggle('on', !!reached);
      el.style.opacity = climbing && i >= climbing.rungs ? '0.45' : '1';
      el.style.outline = reached ? '2px solid #ffe27a' : '';
    });
  }

  function paint() {
    startBtn.disabled = busy || !!climbing || bet < MIN_BET;
    climbBtn.disabled = busy || !climbing || climbing.rungs >= rungs;
    cashBtn.disabled = busy || !climbing || climbing.rungs === 0;
    clearBtn.disabled = busy || !!climbing || bet === 0;
    halfBtn.disabled = busy || !!climbing || bet < MIN_BET * 2;
    dblBtn.disabled = busy || !!climbing || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy || !!climbing));
    paintRungs();
  }

  // Owed while a climb is on: the stake before the first rung, then the cash-out of the rungs held (nothing once a rung gives way).
  // Paying ends the climb, so a page brought back from the browser's cache cannot climb a paid one on.
  function owe(ret) {
    owed.set(() => {
      climbing = null;
      busy = false;
      if (ret > 0) store.payout(ret);
      store.finishRound();
      paint();
    });
  }

  function start() {
    if (busy || climbing) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    climbing = { stake: bet, rungs: 0 };
    owe(bet);
    message.className = 'dice-message';
    message.textContent = 'Climb a rung, or cash out now.';
    sfx('chip');
    paint();
  }

  async function climb() {
    if (busy || !climbing) return;
    busy = true;
    paint();
    const run = climbing;
    const held = randInt(1000) < HOLD_PER_1000; // the chance to hold a rung is p
    owe(held ? returnFor(run.stake, run.rungs + 1, target, p) : 0); // drawn: leaving mid-rung pays it
    if (!reducedMotion()) await sleepHere(RUNG_MS / 2, () => !dead);
    if (dead || climbing !== run) return; // left, and paid, while the rung was tried
    if (!held) return lose();
    climbing.rungs++;
    sfx('tick');
    message.textContent = `Rung ${climbing.rungs} held: ${multLabel(climbing.rungs)}×.`;
    busy = false;
    if (climbing.rungs === rungs) return settle(climbing.rungs, true); // the top rung cashes out itself
    paint();
  }

  function lose() {
    const { stake, rungs: reached } = climbing;
    owed.pay(); // nothing comes back: this only counts the round
    sfx('lose');
    message.className = 'dice-message lose';
    message.textContent = `The ladder gave way on rung ${reached + 1}. Not this time.`;
    climbing = null;
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function cashOut() {
    if (busy || !climbing || climbing.rungs === 0) return;
    settle(climbing.rungs, false);
  }

  function settle(k, top) {
    const stake = climbing.stake;
    const ret = returnFor(stake, k, target, p);
    owed.pay(); // the cash-out owed since rung k held
    climbing = null;
    busy = false;
    if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Cashed out after ${k} rung${k > 1 ? 's' : ''}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${top ? 'Top of the ladder' : `Cashed out after ${k} rung${k > 1 ? 's' : ''}`}! You win ${fmt(ret - stake)}.`;
      if (top) {
        coinShower(90);
        if (ret >= 10 * stake) winBanner('TOP RUNG', ret - stake);
      }
    }
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game ladder' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      ladderEl,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), startBtn), h('div', { class: 'dice-bet-tools', style: 'justify-content:center;margin-top:10px' }, climbBtn, cashBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      owed.close(); // a live climb is cashed out (no rung yet: the stake comes back)
    },
  };
}

export function mount(root, ctx) {
  return mountLadder(root, ctx, {
    target: TARGET,
    title: 'Ladder',
    subtitle: 'Climb 5 rungs · 96% return',
    note: 'Each rung holds 4 times in 5. Cash out after any rung to keep its multiplier; a failed rung loses the stake. Cashing out at any rung returns about 96% on average.',
  });
}
