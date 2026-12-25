// Pick a Box: six sealed boxes, each hiding a multiple of the stake (0×, 0.96×, 1.92× or 2.88×). The prizes are shuffled
// when you deal, so the pick only reveals a result that was already decided. Checked in tools/simulate-pickbox.mjs: 96%.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { BOXES, PRIZES, BOOST_PRIZES, returnFor } from './pickbox-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const REVEAL_MS = 120;

/** Shared by Pick a Box (96%) and Pick a Box Boost (102%): same screen, different prize list and labels. */
export function mountBox(root, ctx, { prizes: prizeList, title, subtitle, pays, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let prizes = null; // shuffled prizes for the current deal, or null between rounds
  let stakeOut = 0;
  let dead = false;
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => deal());

  const boxes = Array.from({ length: BOXES }, (_, i) => h('button', { class: 'sc-cell pb-box', 'aria-label': `Box ${i + 1}`, disabled: true, onclick: () => pick(i) }, h('span', { class: 'sc-symbol', text: '?' })));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, deal, then open one box.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const label = (m) => (m === 0 ? 'Empty' : `${m.toFixed(2)}×`);

  function setBet(v) {
    if (busy || prizes) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    const picking = prizes !== null;
    dealBtn.disabled = busy || picking || bet < MIN_BET;
    clearBtn.disabled = busy || picking || bet === 0;
    halfBtn.disabled = busy || picking || bet < MIN_BET * 2;
    dblBtn.disabled = busy || picking || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy || picking));
    boxes.forEach((b) => (b.disabled = !picking || busy || b.dataset.open === '1'));
  }

  async function deal() {
    if (busy || prizes) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    stakeOut = bet;
    prizes = shuffle([...prizeList]);
    owe(stakeOut); // no box is open yet: leaving gives the stake back
    boxes.forEach((b) => {
      delete b.dataset.open;
      b.replaceChildren(h('span', { class: 'sc-symbol', text: '?' }));
    });
    sfx('chip');
    message.className = 'dice-message';
    message.textContent = 'Choose a box.';
    paint();
  }

  async function pick(i) {
    if (!prizes || busy) return;
    busy = true;
    const stake = stakeOut;
    paint();
    const mult = prizes[i];
    const ret = returnFor(stake, mult);
    owe(ret);
    // Open the chosen box first, then the rest, so the reveal reads as one sequence.
    const order = [i, ...boxes.map((_, j) => j).filter((j) => j !== i)];
    for (const j of order) {
      boxes[j].dataset.open = '1';
      boxes[j].replaceChildren(h('span', { class: 'sc-symbol' + (prizes[j] > 0 ? ' pb-hit' : ' pb-miss'), text: label(prizes[j]) }));
      if (j === i && !reducedMotion()) await sleepHere(REVEAL_MS * 3, () => !dead);
      else if (!reducedMotion()) await sleepHere(REVEAL_MS, () => !dead);
      if (dead) return;
    }
    owed.pay();
    prizes = null;
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'Empty box. Not this time.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${label(mult)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `${label(mult)}! You win ${fmt(ret - stake)}.`;
      if (mult >= 2.88) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('TOP BOX', ret - stake);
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
      { class: 'game pickbox' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'sc-grid pb-grid' }, boxes),
      message,
      h('div', { class: 'ck-pays' }, pays.map((t) => h('span', { class: 'ck-pay', text: t }))),
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn),
      ),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      owed.close();
    },
  };
}

export function mount(root, ctx) {
  return mountBox(root, ctx, {
    prizes: PRIZES,
    title: 'Pick a Box',
    subtitle: 'Instant win · 96% return',
    pays: ['2.88× · 1 box in 6', '1.92× · 1 in 6', '0.96× · 1 in 6', 'Empty · 3 in 6'],
    note: 'Six boxes; three are empty. Each box holds the prize shown when you open it, and the prizes are shuffled when you deal. The return is 96% on average.',
  });
}
