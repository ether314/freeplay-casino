// Pick Three of Ten: choose three numbers from 1 to 10, then three are drawn. Two of yours among the drawn pay 4:1; all three
// pay 9.2:1. The return is 96% (exact over all 14,400 pick-and-draw pairs, tools/simulate-pickthree.mjs).
import { h, fmt, sleep, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, matches, returnFor } from './pickthree-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const NUMS = Array.from({ length: 10 }, (_, i) => i + 1);
const DRAW_MS = 260;

/** The base game: two match 4:1, three match 9.2:1, a 96% return. */
export function mount(root, ctx) {
  return mountPickThree(root, ctx, {
    pay: PAY,
    title: 'Pick Three of Ten',
    subtitle: '96% return',
    note: 'Pick three numbers from 1 to 10. Three numbers are drawn; two of yours among them pay 4 to 1, and all three pay 9.2 to 1. The return is 96% on average.',
  });
}

/** Shared by Pick Three of Ten (96%) and its player-favored variant: same numbers and draw, different pays and labels. */
export function mountPickThree(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let picks = [];
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => draw());

  const numBtns = NUMS.map((n) => h('button', { class: 'ck-num', 'aria-label': `Number ${n}`, 'aria-pressed': 'false', text: String(n), onclick: () => toggle(n) }));
  const drawnEls = [0, 1, 2].map(() => h('div', { class: 'ck-die', style: 'width:72px;height:72px;font-size:34px;display:grid;place-items:center', text: '?' }));
  const message = h('div', { class: 'dice-message', text: 'Pick three numbers, set your stake, then draw.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const drawBtn = h('button', { class: 'btn btn-primary big', text: 'Draw', disabled: true, onclick: () => draw() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function toggle(n) {
    if (busy) return;
    if (picks.includes(n)) picks = picks.filter((x) => x !== n);
    else if (picks.length < 3) picks = [...picks, n].sort((a, b) => a - b);
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    numBtns.forEach((b, i) => {
      const on = picks.includes(NUMS[i]);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.disabled = busy;
    });
    drawBtn.disabled = busy || picks.length !== 3 || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function draw() {
    if (busy) return;
    if (picks.length !== 3) return toast('Pick three numbers first.');
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const mine = picks.slice();
    paint();
    message.className = 'dice-message';
    message.textContent = 'Drawing…';
    const drawn = shuffle(NUMS.slice()).slice(0, 3);
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const k = matches(mine, drawn);
    const ret = returnFor(stake, k, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (let i = 0; i < 3; i++) {
      if (!reducedMotion()) await sleep(DRAW_MS);
      drawnEls[i].textContent = String(drawn[i]);
      sfx('tick');
    }
    owed.pay();
    if (k === 0 || k === 1) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${k} match${k === 1 ? '' : 'es'}. Two or more to win. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${k} matches. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${k} matches${k === 3 ? ' — all three!' : ''}! You win ${fmt(ret - stake)}.`;
      if (k === 3) {
        coinShower(90);
        if (ret >= 10 * stake) winBanner('ALL THREE', ret - stake);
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
      { class: 'game pickthree' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-screen' }, h('div', { class: 'ck-dice' }, drawnEls), message),
      h('div', { class: 'ck-picks', style: 'max-width:340px;margin:0 auto' }, numBtns),
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Two match · ${pay[2]}:1` }), h('span', { class: 'ck-pay', text: `Three match · ${pay[3]}:1` })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), drawBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      owed.close();
      offSpace();
    },
  };
}
