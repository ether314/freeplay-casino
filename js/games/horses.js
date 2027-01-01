// Horse Race: back one of six horses. Each horse has a 1-in-6 chance to win; a winning bet returns 5.76 times the stake.
// Return: (1/6) × 5.76 = 96.0000%, checked in tools/simulate-horses.mjs. Shares the screen with Horse Race Boost (5.12 times).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { HORSES, MULTIPLE, returnFor } from './horses-math.js';
import { owedRound } from './owed.js';

const COLOURS = ['#ff5d6c', '#ffd24a', '#22d283', '#7be8ff', '#b07aff', '#ff9ac8'];
const CHIPS = [100, 500, 1000, 5000];
const RACE_MS = 3200;

/** The base game: a win pays 5.76 times the stake, a 96% return. */
export function mount(root, ctx) {
  return mountHorses(root, ctx, {
    multiple: MULTIPLE,
    title: 'Horse Race',
    subtitle: 'Six horses · 96% return',
    note: 'Each horse has a one-in-six chance. A winning bet returns 5.76 times the stake, so the return is 96% on average.',
  });
}

/** Shared by Horse Race (96%) and its player-favored variant: same race and rule, different multiple and labels. */
export function mountHorses(root, ctx, { multiple, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let pick = 0;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => race());

  const lanes = COLOURS.map((c, i) => {
    const horse = h('div', { class: 'hr-horse', style: `background:${c}` }, h('span', { class: 'hr-cloth', style: `box-shadow: 0 0 0 2px ${c}`, text: String(i + 1) }));
    const lane = h('div', { class: 'hr-lane' + (i === pick ? ' mine' : '') }, horse);
    return { lane, horse };
  });
  const track = h('div', { class: 'hr-track' }, lanes.map((l) => l.lane));
  const message = h('div', { class: 'dice-message', text: 'Back a horse, set your stake, then race.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const pickBtns = COLOURS.map((c, i) => h('button', { class: 'hr-pick' + (i === pick ? ' on' : ''), 'aria-pressed': String(i === pick), text: String(i + 1), style: `--c:${c}`, onclick: () => setPick(i) }));
  const raceBtn = h('button', { class: 'btn btn-primary big', text: 'Race', onclick: () => race() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setPick(i) {
    if (busy) return;
    pick = i;
    pickBtns.forEach((b, k) => {
      b.classList.toggle('on', k === i);
      b.setAttribute('aria-pressed', String(k === i));
    });
    lanes.forEach((l, k) => l.lane.classList.toggle('mine', k === i));
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    raceBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function race() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'They’re off…';
    const winner = randInt(HORSES);
    sfx('spin');
    // back to the start line: the last race's finish stays on screen until now
    lanes.forEach((l) => {
      l.horse.style.transition = 'none';
      l.horse.style.left = '4px';
      l.lane.classList.remove('winner');
      l.lane.querySelectorAll('.hr-rosette').forEach((r) => r.remove());
    });
    void track.offsetWidth; // the reset is laid out before the run, or the horses would slide from the old finish
    // each horse runs to its own finish; the winner is decided before the race starts
    lanes.forEach((l, i) => {
      const dist = i === winner ? 0.92 : 0.6 + (((i * 37) % 23) / 100);
      // move the horse across its lane: left is a share of the lane, less the horse's width (--hr-horse-w, set by css/horses.css
      // where the horses are the large ones; 38px elsewhere)
      l.horse.style.transition = reducedMotion() ? 'none' : `left ${RACE_MS}ms cubic-bezier(.25,.6,.3,1)`;
      requestAnimationFrame(() => (l.horse.style.left = `calc(4px + ${dist} * (100% - var(--hr-horse-w, 38px)))`));
    });
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = winner === pick;
    const ret = won ? returnFor(stake, multiple) : 0;
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) await sleepHere(RACE_MS + 150, () => !dead);
    else await sleepHere(50, () => !dead);

    if (dead) return;
    owed.pay();
    resultGlow(root, ret, stake);
    lanes.forEach((l, i) => l.lane.classList.toggle('winner', i === winner));
    lanes[winner].lane.append(h('span', { class: 'hr-rosette', 'aria-hidden': 'true' })); // the winning lane's rosette (css/horses.css)
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `Horse ${winner + 1} wins. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Horse ${winner + 1} wins. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Horse ${winner + 1} wins! You win ${fmt(ret - stake)}.`;
      if (ret >= stake * 5) {
        coinShower(70);
        if (ret >= 10 * stake) winBanner('PHOTO FINISH', ret - stake);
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
      { class: 'game horses' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'hr-screen' }, track, message),
      h('div', { class: 'hr-picks' }, h('span', { class: 'label', text: 'YOUR HORSE' }), pickBtns),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), raceBtn)),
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
