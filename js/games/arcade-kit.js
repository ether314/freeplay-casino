// Shared shell for the arcade games (Plinko, Fortune Wheel, Gem Scratch).
//
// Every round goes the same way: take the stake, DRAW the whole outcome, replay it as an animation, pay it, then wait
// out a minimum round time. There is no autoplay and no Turbo here on purpose: a round takes at least 5 seconds
// (the research's floor for non-slot casino games), and a win that pays no more than the stake gets no fanfare.
import { h, fmt, countUp, isModalOpen, modal, toast } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { buildStage } from './slotkit.js';
import { isQuietWin, quietLine } from './playmode.js';

export const MIN_ROUND_MS = 5000;
// Not shortened by "reduce motion": the minimum round time is a safeguard, not an animation.
const hold = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * spec: {
 *   title, tagline, theme, playLabel, bets, betIdx, hint
 *   board        the game's own element (canvas, card, ...)
 *   tools        optional element between the message line and the HUD (options, odds line)
 *   draw(bet)    decides the whole round: returns { total, ... }
 *   animate(outcome, { bet, kit, alive })   replays it; resolves when the round has played out
 *   describe(outcome)  short lead-in for the result line, e.g. "Landed on 2×"
 *   help()       body of the "How it pays" dialog (an element)
 *   lock(on)     optional: disable the game's own options while a round is running
 *   destroy()    optional cleanup
 * }
 */
export function mountArcade(root, ctx, spec) {
  const { store } = ctx;
  const bets = spec.bets;
  let betIdx = spec.betIdx ?? 1;
  let busy = false;
  let leaving = false;
  let owed = 0; // winnings that are decided but not yet paid out

  const betEl = h('span', { class: 'bet-amount', text: fmt(bets[betIdx]) });
  const winEl = h('span', { class: 'win-amount', text: fmt(0) });
  const playBtn = h('button', { class: 'btn-spin', text: spec.playLabel, onclick: () => play() });

  function setBet(delta) {
    if (busy) return;
    betIdx = Math.max(0, Math.min(bets.length - 1, betIdx + delta));
    betEl.textContent = fmt(bets[betIdx]);
    spec.onBet?.(bets[betIdx]);
  }

  const kit = buildStage({ title: spec.title, tagline: spec.tagline, theme: spec.theme, bare: true, reelsEl: spec.board, winEl, betEl, spinBtn: playBtn, bump: setBet, store, tools: spec.tools || null });
  kit.winLines.setAttribute('role', 'status');
  kit.winLines.setAttribute('aria-live', 'polite');

  function pay() {
    if (owed > 0) {
      const amount = owed;
      owed = 0;
      store.payout(amount);
    }
  }

  function present(o, bet) {
    const lead = spec.describe ? spec.describe(o) + ' · ' : '';
    if (o.total <= 0) {
      kit.winLines.textContent = lead + 'No return this round.';
      return;
    }
    if (isQuietWin(o.total, bet)) {
      kit.winLines.textContent = lead + quietLine(o.total, bet); // pays no more than the stake: no fanfare
      return;
    }
    kit.winLines.textContent = lead + `You won ${fmt(o.total)}`;
    kit.cabinet.classList.add('winning');
    sfx('win', 2);
    const x = o.total / bet;
    if (x >= 10) {
      coinShower(x >= 30 ? 150 : 90);
      winBanner(x >= 30 ? 'MEGA WIN' : 'BIG WIN', o.total);
    }
  }

  async function play() {
    if (busy || leaving) return;
    if (!ctx.ensurePlayable()) return;
    const bet = bets[betIdx];
    if (!store.placeBet(bet)) {
      toast('Not enough dollar tokens for that bet. Lower it.');
      return;
    }
    busy = true;
    playBtn.disabled = true;
    playBtn.textContent = '…';
    spec.lock?.(true);
    const t0 = performance.now();
    kit.cabinet.classList.remove('winning');
    countUp(winEl, 0, 200);
    kit.winLines.textContent = spec.playing || 'Good luck…';

    const outcome = spec.draw(bet); // decided before anything moves; leaving mid-round still pays it
    owed = outcome.total;
    try {
      await spec.animate(outcome, { bet, kit, alive: () => !leaving });
    } catch {
      /* the player left mid-round */
    }
    if (!leaving) {
      pay();
      countUp(winEl, outcome.total, 700);
      present(outcome, bet);
    }
    store.finishRound();

    // Minimum round time: the button counts down instead of coming back at once.
    const end = t0 + MIN_ROUND_MS;
    while (!leaving) {
      const left = end - performance.now();
      if (left <= 0) break;
      playBtn.textContent = String(Math.ceil(left / 1000));
      await hold(Math.min(250, left));
    }
    if (leaving) return;
    busy = false;
    playBtn.disabled = false;
    playBtn.textContent = spec.playLabel;
    spec.lock?.(false);
  }

  function showHelp() {
    modal({ title: spec.title + ': how it pays', className: 'wide', body: spec.help(), actions: [{ label: 'Close', value: true, primary: true }] });
  }

  const onKey = (e) => {
    if (e.code === 'Space' && e.target === document.body && !isModalOpen()) {
      e.preventDefault();
      if (!e.repeat) play();
    }
  };
  document.addEventListener('keydown', onKey);

  root.append(
    h(
      'section',
      { class: 'game arcade ' + spec.theme },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { class: 'sr', text: spec.title }), h('button', { class: 'link', text: 'How it pays', onclick: showHelp })),
      kit.stage,
      h('p', { class: 'hint', text: spec.hint }),
    ),
  );

  return {
    unmount() {
      leaving = true;
      pay(); // anything already decided is paid on the way out
      kit.destroy();
      document.removeEventListener('keydown', onKey);
      spec.destroy?.();
    },
  };
}
