// Shut the Box: after each roll, close open tiles that add up to it; the game ends when nothing does, and a low total left open pays. The stake is taken
// at Play and the dice are drawn as the game goes. A player who leaves mid-game has it finished by the plain rule (close the largest tile that fits), so
// the stake is never lost. Rules and pays are in shutbox-math.js; tools/simulate-shutbox.mjs solves the return.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace, isModalOpen } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine, isTurbo } from './playmode.js';
import { owedRound } from './owed.js';
import { ALL, PAYS, tilesOf, sumOf, diceFor, options, plainPick, returnFor, payFor, solve, best } from './shutbox-math.js';

const CHIPS = [100, 500, 1000, 5000];
const times = (p) => p.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×';
const bands = (pays) => pays.map((r, i) => ({ ...r, label: r.max === 0 ? 'Box shut' : `${pays[i - 1].max + 1} to ${r.max} left` }));
/** The pips of a face, as cells of a 3 by 3 grid. */
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const throwDice = (n) => Array.from({ length: n }, () => 1 + randInt(6));
const total = (dice) => dice.reduce((a, b) => a + b, 0);

export function mount(root, ctx) {
  return mountShutBox(root, ctx, {
    pays: PAYS,
    title: 'Shut the Box',
    subtitle: 'Roll and shut · 96% return with best play',
    note: 'Nine tiles stand open. After each roll, close open tiles that add up to it: two dice, or one once the open tiles add to 6 or less. The game ends when nothing fits. Shutting the whole box pays 5.5× your stake, finishing with 1 to 4 left open pays 2.5×, and 5 to 7 pays 0.75× (stake included). With best play the return is 96.00%; always closing the largest tile returns 93.20%. If you leave mid-game, it is finished by that largest-tile\u00a0rule.',
  });
}

/** Shared with Shut the Box Boost: the same box with other pays and labels. */
export function mountShutBox(root, ctx, { pays, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let dead = false;
  let playing = false;
  let mask = ALL;
  let dice = null; // the roll waiting for a choice, or the last one, which fit nothing
  let stake = 0;
  let turn = 0;
  let values = null; // the solver's table, built the first time the best move is wanted
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const tiles = Array.from({ length: 9 }, (_, i) => h('div', { class: 'sbx-tile', 'data-tile': String(i + 1) }, h('b', { text: String(i + 1) })));
  const diceEl = h('div', { class: 'sbx-dice' });
  const openEl = h('div', { class: 'sbx-open' });
  const stage = h('div', { class: 'sbx-stage' }, h('div', { class: 'sbx-tiles', role: 'img' }, tiles), h('div', { class: 'sbx-mid' }, diceEl, openEl));
  const payEls = bands(pays).map((r) => h('div', { class: 'sbx-pay' }, h('span', { text: r.label }), h('b', { text: times(r.pay) })));
  const payRow = h('div', { class: 'sbx-pays kit', 'aria-label': 'Pays' }, payEls);
  const message = h('div', { class: 'dice-message', role: 'status', text: 'Set your stake, then press Play.' });
  const pickGrid = h('div', { class: 'sbx-picks', role: 'group', 'aria-label': 'Tiles to close' });
  const hintBox = h('input', { type: 'checkbox', onchange: () => markBest() });
  const choose = h('div', { class: 'sbx-choose kit', hidden: true }, h('label', { class: 'sbx-hint' }, hintBox, h('span', { text: 'Mark the best move' })), pickGrid);

  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const playBtn = h('button', { class: 'btn btn-primary big sbx-go', type: 'button', text: 'Play', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));
  const panel = h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), playBtn));

  function setBet(v) {
    if (playing) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    playBtn.disabled = playing || bet < MIN_BET;
    clearBtn.disabled = bet === 0;
    halfBtn.disabled = bet < MIN_BET * 2;
    dblBtn.disabled = bet === 0;
    panel.hidden = playing;
    choose.hidden = !playing;
  }

  function paintBox() {
    tiles.forEach((t, i) => { t.classList.toggle('shut', !(mask & (1 << i))); t.classList.remove('pick'); });
    stage.querySelector('.sbx-tiles').setAttribute('aria-label', mask ? `Open tiles: ${tilesOf(mask).join(', ')}` : 'The box is shut');
    openEl.textContent = mask ? `Open ${sumOf(mask)}` : 'Box shut!';
  }

  function paintDice(faces, rolling = false) {
    diceEl.replaceChildren(...faces.map((f) => h('div', { class: 'sbx-die' + (rolling ? ' rolling' : ''), role: 'img', 'aria-label': `Die showing ${f}` }, Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[f].includes(i) ? 'on' : '' })))));
  }

  /** Lights the tiles a group would close. */
  const preview = (sub) => tiles.forEach((t, i) => t.classList.toggle('pick', !!(sub & (1 << i))));

  function markBest() {
    pickGrid.querySelectorAll('button').forEach((b) => b.classList.remove('best'));
    if (!hintBox.checked || !dice || !pickGrid.firstChild) return;
    values ||= solve(pays);
    const { pick } = best(values, mask, total(dice), pays);
    pickGrid.querySelector(`[data-mask="${pick}"]`)?.classList.add('best');
  }

  /** Plays the game out from here by the plain rule and returns the tiles left. */
  function finishPlain() {
    let m = mask;
    let roll = dice;
    while (m) {
      const pick = plainPick(m, total(roll || (roll = throwDice(diceFor(m)))));
      if (!pick) break;
      m &= ~pick;
      roll = null;
    }
    return m;
  }

  function deal() {
    if (playing || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    playing = true;
    stake = bet;
    mask = ALL;
    dice = null;
    turn += 1;
    let settled = null;
    owed.set(() => {
      const left = finishPlain();
      const ret = returnFor(stake, sumOf(left), pays);
      if (ret > 0) store.payout(ret);
      store.finishRound();
      settled = { left, ret };
    });
    stage.classList.remove('done');
    payEls.forEach((e) => e.classList.remove('hit'));
    paint();
    paintBox();
    roll(turn, () => settled);
  }

  async function roll(at, settled) {
    pickGrid.replaceChildren();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    // the dice are drawn before the animation, so leaving while they tumble finishes on this roll
    dice = throwDice(diceFor(mask));
    const sum = total(dice);
    const quick = reducedMotion();
    if (!quick) {
      sfx('tick');
      paintDice(dice.map(() => 1 + randInt(6)), true);
      await sleepHere(isTurbo() ? 180 : 420, () => !dead);
      if (dead || at !== turn) return;
    }
    paintDice(dice);
    const subs = options(mask, sum).sort((a, b) => tilesOf(a).length - tilesOf(b).length || b - a);
    if (!subs.length) {
      message.textContent = `You rolled ${sum}. Nothing fits.`;
      if (!quick) await sleepHere(700, () => !dead);
      if (dead || at !== turn) return;
      return end(sum, settled);
    }
    message.textContent = `You rolled ${sum}. Close tiles that add to ${sum}.`;
    pickGrid.replaceChildren(...subs.map((sub) => {
      const b = h('button', { class: 'sbx-pick', type: 'button', 'data-mask': String(sub), 'aria-label': 'Close ' + tilesOf(sub).join(' and '), text: tilesOf(sub).reverse().join(tilesOf(sub).length > 2 ? '+' : ' + '), onclick: () => take(sub, at, settled) });
      b.addEventListener('pointerenter', () => preview(sub));
      b.addEventListener('focus', () => preview(sub));
      b.addEventListener('pointerleave', () => preview(0));
      b.addEventListener('blur', () => preview(0));
      return b;
    }));
    markBest();
    if (!isModalOpen()) pickGrid.firstChild.focus({ preventScroll: true }); // an open dialog (the reality check) keeps the keys
  }

  function take(sub, at, settled) {
    if (!playing || at !== turn || !dice || !options(mask, total(dice)).includes(sub)) return;
    mask &= ~sub;
    dice = null;
    sfx('card');
    paintBox();
    pickGrid.replaceChildren();
    if (!mask) return end(0, settled);
    roll(at, settled);
  }

  function end(sum, settled) {
    owed.pay();
    const { ret } = settled();
    const left = sumOf(mask);
    playing = false;
    stage.classList.add('done');
    stage.dataset.left = String(left);
    stage.dataset.mask = String(mask);
    const band = pays.findIndex((r) => left <= r.max);
    if (band >= 0) payEls[band].classList.add('hit');
    const text = left ? `Rolled ${sum}, nothing fits: ${left} left` : 'You shut the box';
    message.className = 'dice-message';
    if (ret <= 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${text}. No win.`;
    } else if (ret === stake) {
      sfx('click');
      message.textContent = `${text}. Your stake comes back.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.textContent = `${text}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win', left === 0 ? 2 : 1);
      message.className = 'dice-message win';
      message.textContent = `${text}. You win ${fmt(ret - stake)}.`;
      if (left === 0) {
        coinShower(70);
        winBanner('SHUT THE BOX', ret - stake);
      }
    }
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    if (!isModalOpen()) playBtn.focus({ preventScroll: true });
  }

  paintBox();
  paintDice([3, 4]);
  paint();
  root.append(
    h(
      'section',
      { class: 'game shutbox' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      stage,
      payRow,
      message,
      choose,
      panel,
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
